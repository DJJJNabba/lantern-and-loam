/**
 * Local player controller (runs every frame on every client, for `game.player` only):
 * movement (acceleration, terrain speed, brisk on paths, tiredness, `speed` stat, bump-and-slide around people),
 * the predictable aim rule (aim.ts) + marker state, the prompt system update, hotbar (keys, wheel, triggers, gamepad
 * radial), the tool swing state machine (press -> wind-up -> impact sends `player.use` -> recover; hold to charge;
 * hold to repeat along the facing line), interact, walk warps, touch (tap on release: walk / use / interact, walk
 * adjacent first; drag from the hotbar onto the world; pinch zoom), footsteps + footprints. Results come back
 * through state.
 */
import type { Game } from '@/core/game';
import { ActionError } from '@/core/net';
import type { ItemDef } from '@/core/schema/item';
import { TILE, type TilePos, type Vec2 } from '@/core/types';
import type { Entity, IMap } from '@/core/world';
import type { PlayerActions } from './actions';
import { reachTo, toolKindOf } from './actions';
import { chargeArea, facingToward, feetTile, frontTile, pointerTile, stickTile } from './aim';
import { animDuration, eventTime, resolveAnim } from './anim';
import { Footprints } from './footprints';
import { emitFx, sfx } from './items';
import { swingPose, swingRate, type PlayerLocal, type Swing } from './kinds';
import { CONFIRM_SPILL } from './pickup';
import type { Player } from './player';
import { bumpAndSlide, facingOf, footsteps, inArea, isPath, pinchOf, reportHighlight, zoomBounds } from './motion';
import { Radial, RADIAL_HOLD } from './radial';
import { REACH_PX, type PlayersService } from './service';
import { HOTBAR_SIZE } from './stores';

export { frontTile } from './aim';
export { facingOf, isInteractable, reportHighlight, zoomBounds } from './motion';

/** Walking speed in px/s before terrain and buffs. */
export const WALK_SPEED = 84;
/** Extra speed on paths after a short stretch of walking (brisk stride). */
export const BRISK = 1.12;
/**
 * Velocity approach rates (1/s, frame-rate independent: k = 1 - e^(-rate*dt)). qa-feel tuning, "snappy but soft":
 * 90 % of full speed in ~100 ms, under 10 % in ~75 ms after release, at rest by ~90 ms (STOP_EPS), ~3 px glide.
 */
const ACCEL = 23;
const DECEL = 30;
/** Below this speed (px/s) with no input the player is at rest (0.1 px/frame: invisible creep otherwise). */
const STOP_EPS = 6;
const SWING_IMPACT = 0.12;
/** Minimum swing length: hold-to-repeat cadence ~3.3 swings/s for light tools (qa-feel). */
const SWING_TOTAL = 0.3;
const CHARGE_STEP = 0.5;
/** Seconds Use must stay held on a chargeable tool before the swing becomes a charge (shorter than the impact). */
const HOLD_TO_CHARGE = 0.1;
const ITEM_COOLDOWN = 0.25;
/** Touch: a press shorter than this, moving less than TAP_SLOP UI px, is a tap. */
const TAP_TIME = 0.4;
const TAP_SLOP = 12;
/** Tools that repeat while Use is held. */
const REPEATABLE = new Set(['hoe', 'watering_can', 'sickle', 'axe', 'pickaxe', 'weapon']);
/** Swung tools that swish through the air on the wind-up. */
const SWISH = new Set(['hoe', 'sickle', 'axe', 'pickaxe']);

interface Pending { kind: 'use' | 'interact'; tx: number; ty: number; slot?: number }
interface ActiveSwing extends Swing { sent: boolean; target: TilePos; point: Vec2; repeat: boolean }
export type MarkerState = 'ok' | 'no' | 'neutral';

/** Kernel Input extras (not on the IInput contract). */
interface InputExtras {
  readonly touches?: readonly { id: number; ui: Vec2; world: Vec2; phase: string; primary: boolean; claimed: boolean; startUi: Vec2; age: number }[];
  readPads?(): { buttons: readonly number[]; axes: readonly number[] }[];
}
interface UiExtras {
  readonly touchControls?: { labels: { use: string | null; useOk: boolean; interact: string | null } };
  readonly activeKey?: string | null;
  readonly touchLayout?: { hotbar: { x: number; y: number; w: number; h: number } };
}

export class Controller {
  private vel = { x: 0, y: 0 };
  private swing: ActiveSwing | null = null;
  private cooldown = 0;
  private path: TilePos[] | null = null;
  private pending: Pending | null = null;
  private stuck = 0;
  private lastDist = Infinity;
  private warpKey: string | null = null;
  private travelling = false;
  private zoomAcc = 1;
  private tap: { t: TilePos; age: number } | null = null;
  private sleepToastShown = false;
  private touchPress: { t: number; x: number; y: number } | null = null;
  private hbDrag: { slot: number; id: number; out: boolean; world: Vec2; ui: Vec2 } | null = null;
  private repeatFrom: { tile: TilePos; at: TilePos } | null = null;
  private brisk = 0;
  private rbHeld = 0;
  private stickAim: TilePos | null = null;
  private stickAimT = 0;
  private wasExhausted = false;
  private poseLocked = false;
  readonly radial = new Radial();
  readonly footprints: Footprints;
  /** Current aim tile (also mirrored into `player.aim`). */
  target: TilePos | null = null;
  markerVisible = false;
  /** Whether the held item can act on the target (marker style). */
  marker: MarkerState = 'neutral';
  /** Tiles a charging swing will hit (preview), or null. */
  chargePreview: TilePos[] | null = null;
  /** The item being dragged from the hotbar onto the world (touch), for the ghost icon. */
  get dragging(): { item: string; world: Vec2 } | null {
    const d = this.hbDrag;
    if (!d || !d.out) return null;
    const st = this.svc.local.inventory.get(d.slot);
    return st ? { item: st.id, world: d.world } : null;
  }

  constructor(private readonly svc: PlayersService, private readonly actions: PlayerActions) {
    this.footprints = new Footprints(svc.game);
    svc.hooks.onBed = (uid) => this.askBed(uid);
    svc.hooks.onCollapse = () => {
      const g = this.game as Partial<Game>;
      try { g.fx?.flash([0, 0, 0, 0.85], 1.2); } catch { /* fx optional */ }
      this.cancelSwing();
      this.path = null;
    };
    svc.game.events.on('session:end', () => this.reset());
  }

  private get game(): Game { return this.svc.game; }

  /** Drop all local control state (quit to title). */
  reset(): void {
    this.cancelSwing();
    this.vel = { x: 0, y: 0 }; this.path = null; this.pending = null; this.tap = null; this.touchPress = null; this.hbDrag = null;
    this.repeatFrom = null; this.travelling = false; this.warpKey = null; this.target = null; this.markerVisible = false;
    this.radial.open = false; this.rbHeld = 0; this.poseLocked = false; this.chargePreview = null;
    this.svc.prompts.reset();
  }

  update(dt: number): void {
    const game = this.game;
    this.markerVisible = false;
    this.chargePreview = null;
    this.footprints.time += dt;
    if (!this.svc.ready || !game.world) { this.publishTouch(null); return; }
    const p = this.svc.local;
    const e = this.svc.worldEntityOf(p.id);
    if (!e) { this.publishTouch(null); return; }
    const L = e.local as PlayerLocal;
    const input = game.input;
    const ui = (game as Partial<Game>).ui;
    const asleep = p.asleep;
    const pose = p.pose;
    this.syncPoseLock(p, !!pose?.lock);
    const blocked = !!ui?.blocking || asleep || this.travelling || p.lockReasons().some((r) => r !== 'swing');
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (this.tap) { this.tap.age += dt; if (this.tap.age > 3) this.tap = null; }

    if (asleep) {
      if (!this.sleepToastShown && this.svc.all().length > 1) { this.sleepToastShown = true; this.toast('Sleeping... waiting for everyone to turn in.'); }
    } else this.sleepToastShown = false;
    this.exhaustionNotice(p);

    // ---- hotbar (keys, wheel, triggers, gamepad radial)
    if (!blocked && input) this.hotbarInput(dt, p);
    else { this.radial.open = false; this.rbHeld = 0; }

    // ---- swing state machine
    if (this.swing) this.stepSwing(dt, p, e);
    L.swing = this.swing ?? undefined;

    // ---- movement
    const rawMove = !blocked && input && !this.radial.open ? input.move() : { x: 0, y: 0 };
    const mlen = Math.hypot(rawMove.x, rawMove.y);
    if (mlen > 0.15) { this.path = null; this.pending = null; this.tap = null; } // the stick takes over: aim in front again
    let want: Vec2 = mlen > 0.15 ? rawMove : { x: 0, y: 0 };
    if (!blocked && mlen <= 0.15 && this.path) want = this.followPath(dt, e);
    const swingLocks = this.swing && !(this.swing.repeat && this.swing.sent && !this.swing.charging);
    if (swingLocks || blocked) want = { x: 0, y: 0 };
    const speed = this.speedOf(p, e, dt, Math.hypot(want.x, want.y) > 0.1);
    const tvx = want.x * speed, tvy = want.y * speed;
    const k = 1 - Math.exp(-Math.max(0, dt) * (want.x || want.y ? ACCEL : DECEL));
    this.vel.x += (tvx - this.vel.x) * k;
    this.vel.y += (tvy - this.vel.y) * k;
    if (!want.x && !want.y && Math.hypot(this.vel.x, this.vel.y) < STOP_EPS) { this.vel.x = 0; this.vel.y = 0; }
    let moved = { x: 0, y: 0 };
    if (this.vel.x || this.vel.y) {
      const wx = this.vel.x * dt, wy = this.vel.y * dt;
      moved = game.world.move(e, wx, wy);
      const blockedFrac = Math.hypot(wx, wy) > 0.01 ? 1 - Math.hypot(moved.x, moved.y) / Math.hypot(wx, wy) : 0;
      if (blockedFrac > 0.6 && (want.x || want.y)) {
        const slide = bumpAndSlide(this.game, e, want, speed * dt);
        if (slide) moved = { x: moved.x + slide.x, y: moved.y + slide.y };
      }
      if (dt > 0) {
        if (Math.abs(moved.x) < Math.abs(wx) * 0.5) this.vel.x = moved.x / dt;
        if (Math.abs(moved.y) < Math.abs(wy) * 0.5) this.vel.y = moved.y / dt;
      }
    }
    e.vx = this.vel.x; e.vy = this.vel.y;
    // while Use is held for a repeating tool the facing stays put: strafe to work a row (hoe / water a line)
    const strafing = !!this.repeatFrom && !!input?.down('use');
    if ((want.x || want.y) && !this.swing && !strafing) e.facing = facingOf(want, e.facing);
    const actual = dt > 0 ? Math.hypot(moved.x, moved.y) / dt : 0;
    L.moving = actual > 8;

    // ---- warps, footsteps
    const map = game.world.map(e.mapId);
    if (!blocked) this.checkWalkWarps(map, e, L.moving);
    if (L.moving) footsteps(this.game, dt, map, e, L); else L.stepT = 0;

    // ---- aim target, prompts, marker
    this.target = this.computeTarget(e, dt);
    p.aim = this.target;
    const promptOn = !blocked && !asleep && !this.swing;
    this.svc.prompts.update(p, map, this.target, promptOn && !(game.ui?.blocking ?? false));
    const use = this.svc.prompts.use;
    this.marker = !use ? 'neutral' : use.ok ? 'ok' : 'no';
    const touchMode = input?.mode === 'touch';
    this.markerVisible = !blocked && !asleep && (!touchMode || !!this.tap || !!this.swing || !!this.svc.prompts.current);
    if (this.swing?.charging && (this.swing.charge ?? 0) > 0) this.chargePreview = chargeArea(this.swing.kind, this.swing.target, this.swing.dir, this.swing.charge ?? 0);
    reportHighlight(game, this.markerVisible ? { mapId: e.mapId, ...this.target } : null);
    this.publishTouch(blocked || asleep ? null : p);

    // ---- buttons + taps
    if (!blocked && input && !this.swing) {
      if (input.pressed('use')) this.beginUse(p, e, false);
      else if (input.pressed('interact')) this.doInteract(e, this.target);
      else if (input.down('use')) this.maybeRepeat(p, e);
      else this.repeatFrom = null;
    }
    if (!blocked && input?.isTouch) this.touchInput(p, e);
    else { this.touchPress = null; this.hbDrag = null; }
    this.handlePinch(game);
  }

  // ------------------------------------------------------------------ pose lock
  private syncPoseLock(p: Player, lock: boolean): void {
    if (lock === this.poseLocked) return;
    this.poseLocked = lock;
    if (lock) { p.lock('pose'); this.cancelSwing(); this.path = null; this.vel = { x: 0, y: 0 }; }
    else p.clearLock('pose');
  }

  // ------------------------------------------------------------------ hotbar
  private hotbarInput(dt: number, p: Player): void {
    const input = this.game.input;
    const pick = input.hotbarPick();
    if (pick >= 0 && pick < HOTBAR_SIZE) { this.selectHotbar(pick); return; }
    const pad = input.mode === 'gamepad';
    if (pad) {
      // RB: tap = next slot, hold = radial quick-select (pick with either stick, release to choose)
      if (input.down('hotbar_next')) {
        this.rbHeld += dt;
        if (this.rbHeld >= RADIAL_HOLD && !this.radial.open) { this.radial.open = true; this.radial.age = 0; this.radial.pick = -1; sfx(this.game, 'ui.open', { local: true, volume: 0.4 }); }
        if (this.radial.open) {
          this.radial.age += dt;
          const v = this.rightStick() ?? input.move();
          const s = Radial.slotFor(v);
          if (s >= 0 && s !== this.radial.pick) { this.radial.pick = s; sfx(this.game, 'ui.hover', { local: true, volume: 0.35 }); }
        }
        return;
      }
      if (this.rbHeld > 0) {
        const wasRadial = this.radial.open;
        this.rbHeld = 0;
        this.radial.open = false;
        if (wasRadial) { if (this.radial.pick >= 0) this.selectHotbar(this.radial.pick); }
        else this.selectHotbar((p.hotbar + 1) % HOTBAR_SIZE);
        return;
      }
      if (input.pressed('hotbar_prev') || input.pressed('tab_prev')) this.selectHotbar((p.hotbar + HOTBAR_SIZE - 1) % HOTBAR_SIZE);
      else if (input.pressed('tab_next')) this.selectHotbar((p.hotbar + 1) % HOTBAR_SIZE);
      return;
    }
    this.rbHeld = 0; this.radial.open = false;
    if (input.pressed('hotbar_next')) this.selectHotbar((p.hotbar + 1) % HOTBAR_SIZE);
    else if (input.pressed('hotbar_prev')) this.selectHotbar((p.hotbar + HOTBAR_SIZE - 1) % HOTBAR_SIZE);
  }

  // ------------------------------------------------------------------ swing
  private beginUse(p: Player, e: Entity, fromRepeat: boolean, target?: TilePos): void {
    const held = p.held;
    const t = target ?? this.target ?? frontTile(e);
    if (!held) { if (!fromRepeat) this.doInteract(e, t); return; }
    const def = this.game.content?.items?.find(held.id);
    const kind = toolKindOf(this.game, held.id);
    this.faceToward(e, t);
    if (kind) {
      if (kind !== 'weapon' && p.energy <= 0) { this.toast('You are too tired. Rest a while.'); return; }
      const sheet = (e.local as PlayerLocal).sheet ?? e.sprite;
      const r = resolveAnim((this.game as Partial<Game>).sprites, sheet, swingPose(kind), e.facing);
      const own = !!r.anim?.startsWith(swingPose(kind));
      // the body anim plays `swingRate` x faster (kinds.animate): 2 wind-up frames -> impact at ~128 ms, not 167
      const rate = swingRate(kind);
      const impact = own ? (eventTime(r.def, 'impact') ?? SWING_IMPACT * rate) / rate : SWING_IMPACT;
      const dur = Math.max(SWING_TOTAL, own ? animDuration(r.def) / rate : 0);
      // feel debt 3: a chargeable tool starts its ordinary wind-up at once; only holding Use for HOLD_TO_CHARGE s turns
      // it into a charge (a quick tap lands like any swing instead of waiting for the release + a full wind-up)
      const chargeable = !fromRepeat && (def?.tool?.charge ?? 0) > 0 && kind !== 'fishing_rod' && kind !== 'weapon';
      const charging = !fromRepeat && (def?.tool?.charge ?? 0) > 0 && !chargeable;
      this.swing = { t: 0, impact, dur, item: held.id, kind, dir: e.facing, charging, chargeable, charge: 0, sent: false, target: t, point: this.pointFor(t), repeat: fromRepeat || REPEATABLE.has(kind) };
      p.lock('swing');
      if (kind === 'weapon') sfx(this.game, [`weapon.${def?.tags?.find((t) => t.startsWith('weapon.'))?.slice(7) ?? 'blade'}`, 'combat.swing'], { local: true, vary: 0.1, volume: 0.7 });
      // a soft swish on the wind-up of swung tools: a swing into thin air is heard, a hit layers its impact on top
      else if (!charging && SWISH.has(kind)) sfx(this.game, 'tool.swing', { local: true, vary: 0.12, volume: 0.32, pitch: kind === 'sickle' ? 1.15 : kind === 'hoe' ? 0.95 : 0.85 });
      this.game.input?.vibrate(8);
      return;
    }
    if (fromRepeat) return;
    if (this.cooldown > 0) return;
    this.cooldown = ITEM_COOLDOWN;
    if (def?.edible && !def.places && !def.plants) { this.confirmEat(def, t); return; }
    this.sendUse(t, 0);
  }

  private stepSwing(dt: number, p: Player, e: Entity): void {
    const s = this.swing!;
    const input = this.game.input;
    const held = !!input && input.down('use');
    s.t += dt;
    if (s.chargeable && !s.sent) {
      if (!held) s.chargeable = false; // a tap: carry on as a plain swing
      else if (s.t >= HOLD_TO_CHARGE) { s.chargeable = false; s.charging = true; }
    }
    if (s.charging) {
      const max = this.game.content?.items?.find(s.item ?? '')?.tool?.charge ?? 0;
      const lvl = Math.min(max, Math.floor(s.t / CHARGE_STEP));
      if (lvl !== s.charge) {
        s.charge = lvl;
        // rising charge: a pitched tick per level, the "full" chime + a glint at the top level
        if (lvl > 0 && lvl >= max) {
          sfx(this.game, 'tool.charge.full', { local: true, volume: 0.8 });
          emitFx(this.game, 'sparkle', e.x, e.y - 24, { count: 5, local: true, mapId: e.mapId });
        } else if (lvl > 0) sfx(this.game, 'tool.charge', { local: true, pitch: 1 + lvl * 0.12 });
        if (lvl > 0) this.game.input?.vibrate(6 + lvl * 4);
      }
      // moving while holding at level 0 = walk-and-repeat instead of charging
      const mv = input?.move();
      if (lvl === 0 && mv && Math.hypot(mv.x, mv.y) > 0.3) { s.charging = false; s.t = 0; s.repeat = true; return; }
      if (!held) this.releaseCharge();
      return;
    }
    // Impact: on the anim's 'impact' event / after ~120 ms
    if (!s.sent && s.t >= s.impact) {
      s.sent = true;
      // a repeat swing re-aims at the tile in front at impact (the player may have walked on)
      if (s.repeat && s.charge === 0) { s.target = this.target ?? frontTile(e); s.point = this.pointFor(s.target); }
      this.sendUse(s.target, s.charge ?? 0, s.point);
      this.repeatFrom = { tile: s.target, at: feetTile(e) };
      // a charged release lands with weight: a short freeze and a kick that grows with the level (local juice)
      const lvl = s.charge ?? 0;
      if (lvl > 0 && s.kind !== 'weapon' && s.kind !== 'fishing_rod') {
        const fx = (this.game as Partial<Game>).fx;
        try { fx?.hitstop(40 + lvl * 8); fx?.shake(0.6 + lvl * 0.4, 0.14); } catch { /* fx optional */ }
        this.game.input?.vibrate(14 + lvl * 6);
      }
    }
    if (s.t >= s.dur) {
      const again = s.repeat && (s.charge ?? 0) === 0 && held;
      this.cancelSwing();
      if (!again) this.repeatFrom = null;
      else this.maybeRepeat(p, e);
    }
  }

  /** Use is still held after a repeatable swing: swing again once the aim has moved on to a new tile. */
  private maybeRepeat(p: Player, e: Entity): void {
    const from = this.repeatFrom;
    if (!from) return;
    const kind = toolKindOf(this.game, p.held?.id);
    if (!kind || !REPEATABLE.has(kind) || p.energy <= 0) return;
    // never hammer the same tile while standing still: wait until the aim moves on
    const next = frontTile(e);
    if (next.tx === from.tile.tx && next.ty === from.tile.ty) return;
    this.beginUse(p, e, true, next);
  }

  private releaseCharge(): void {
    const s = this.swing;
    if (!s?.charging) return;
    s.charging = false;
    s.repeat = (s.charge ?? 0) === 0 && s.repeat;
    s.t = 0;
  }

  private cancelSwing(): void {
    if (this.swing) this.svc.local.clearLock('swing');
    this.swing = null;
  }

  private sendUse(t: TilePos, charge: number, point?: Vec2): void {
    const e = this.svc.worldEntityOf(this.svc.localId());
    const pt = point ?? this.pointFor(t);
    this.actions.use({ tx: t.tx, ty: t.ty, px: pt.x, py: pt.y, facing: e?.facing, charge, ...(e ? { bx: Math.round(e.x), by: Math.round(e.y) } : {}) }).catch((err) => this.refused(err, t));
  }

  private doInteract(e: Entity, t: TilePos): void {
    if (this.cooldown > 0) return;
    this.cooldown = ITEM_COOLDOWN;
    this.faceToward(e, t);
    const pt = this.pointFor(t);
    this.actions.interact({ tx: t.tx, ty: t.ty, px: pt.x, py: pt.y, facing: e.facing, bx: Math.round(e.x), by: Math.round(e.y) }).catch((err) => this.refused(err, t));
  }

  private confirmEat(def: ItemDef, t: TilePos): void {
    const ui = (this.game as Partial<Game>).ui;
    const verb = def.edible?.drink ? 'Drink' : 'Eat';
    if (!ui) { this.sendUse(t, 0); return; }
    // Food held on a machine / villager that takes it: Use loads / offers it — ask "Eat?" only when nothing claims it.
    if (this.claimedUse(t)) { this.sendUse(t, 0); return; }
    ui.ask(`${verb} the ${def.name}?`, [verb, 'Not now']).then((i) => { if (i === 0) this.sendUse(t, 0); }, () => {});
  }

  /** A registered use-check accepts the held item on this tile (see PromptRegistry.claims). */
  private claimedUse(t: TilePos): boolean {
    try {
      const p = this.svc.local;
      const map = this.game.world.map(p.mapId);
      return this.svc.prompts.claims(this.svc.prompts.query(p, map, t));
    } catch { return false; }
  }

  private askBed(uid: number): void {
    const ui = (this.game as Partial<Game>).ui;
    const go = () => { this.actions.sleep({ bed: uid }).catch((err) => this.refused(err)); };
    if (!ui) { go(); return; }
    ui.ask('Go to bed for the night?', ['Sleep', 'Not yet']).then((i) => { if (i === 0) go(); }, () => {});
  }

  private refused(err: unknown, t?: TilePos): void {
    if (err instanceof ActionError || (err as { code?: string })?.code) {
      const code = (err as ActionError).code;
      if (code === CONFIRM_SPILL && t) { this.confirmSpill((err as Error).message, t); return; }
      if (code === 'reach' || code === 'bad_args' || code === 'tired') return; // quiet: aim races / already notified
      if ((err as Error).message) this.toast((err as Error).message);
      return;
    }
    this.svc.log('action failed', err);
  }

  /** A non-empty container: ask, then pick it up tipping the contents out (they fly into the bag). */
  private confirmSpill(text: string, t: TilePos): void {
    const ui = (this.game as Partial<Game>).ui;
    if (!ui) return;
    ui.ask(text, ['Tip it out', 'Leave it']).then((i) => {
      if (i === 0) this.actions.pickup({ tx: t.tx, ty: t.ty, spill: true }).catch((err) => this.refused(err));
    }, () => {});
  }

  private selectHotbar(slot: number): void {
    if (slot === this.svc.local.hotbar) return;
    if (this.swing?.charging) this.cancelSwing();
    sfx(this.game, 'ui.tab', { local: true, volume: 0.5 });
    this.actions.hotbar({ slot }).catch((err) => this.refused(err));
  }

  // ------------------------------------------------------------------ aim
  private computeTarget(e: Entity, dt: number): TilePos {
    const input = this.game.input;
    if (this.tap) return this.tap.t;
    if (input?.mode === 'gamepad') {
      const rs = this.radial.open ? null : this.rightStick();
      const t = rs ? stickTile(e, rs) : null;
      if (t && reachTo(e, t.tx, t.ty) <= REACH_PX) { this.stickAim = t; this.stickAimT = 0.5; return t; }
      if (this.stickAim && (this.stickAimT -= dt) > 0 && reachTo(e, this.stickAim.tx, this.stickAim.ty) <= REACH_PX) return this.stickAim;
      this.stickAim = null;
    } else if (input && input.mode === 'kbm' && input.pointer.present) {
      const t = pointerTile(e, input.pointer.world);
      if (t) return t;
    }
    return frontTile(e);
  }

  /** Right stick of the first pad that pushes it (axes 2/3), or null. */
  private rightStick(): Vec2 | null {
    const inp = this.game.input as unknown as InputExtras;
    let pads: ReturnType<NonNullable<InputExtras['readPads']>> = [];
    try { pads = inp.readPads?.() ?? []; } catch { pads = []; }
    for (const pad of pads) {
      const x = pad.axes[2] ?? 0, y = pad.axes[3] ?? 0;
      if (Math.hypot(x, y) > 0.45) return { x, y };
    }
    return null;
  }

  private pointFor(t: TilePos): Vec2 {
    const input = this.game.input;
    const w = input?.pointer?.world;
    if (w && Math.floor(w.x / TILE) === t.tx && Math.floor(w.y / TILE) === t.ty) return { x: w.x, y: w.y };
    return { x: t.tx * TILE + TILE / 2, y: t.ty * TILE + TILE / 2 };
  }

  private faceToward(e: Entity, t: TilePos): void {
    const f = facingToward(e, t);
    if (f) e.facing = f;
  }

  // ------------------------------------------------------------------ touch
  private touchInput(p: Player, e: Entity): void {
    const input = this.game.input;
    const ptr = input.pointer;
    this.hotbarDrag(p, e);
    if (this.hbDrag) { this.touchPress = null; return; }
    if (ptr.pressed && pinchOf(this.game) === 1) this.touchPress = { t: 0, x: ptr.ui.x, y: ptr.ui.y };
    if (this.touchPress) {
      this.touchPress.t += this.game.dt ?? 1 / 60;
      if (Math.hypot(ptr.ui.x - this.touchPress.x, ptr.ui.y - this.touchPress.y) > TAP_SLOP) this.touchPress = null;
    }
    if (ptr.released && this.touchPress) {
      const ok = this.touchPress.t <= TAP_TIME;
      this.touchPress = null;
      if (ok && !this.swing) this.handleTap(p, e, ptr.world);
    }
    if (!ptr.down && !ptr.released) this.touchPress = null;
  }

  /** Tap on the world (on release): interact / use / walk there (walking adjacent first when needed). */
  handleTap(p: Player, e: Entity, w: Vec2): void {
    const t = { tx: Math.floor(w.x / TILE), ty: Math.floor(w.y / TILE) };
    const map = this.game.world.map(e.mapId);
    if (!map.inBounds(t.tx, t.ty)) return;
    const near = reachTo(e, t.tx, t.ty) <= REACH_PX - 2;
    const q = this.svc.prompts.query(p, map, t);
    const thing = this.svc.prompts.interaction(q);
    if (thing) {
      if (near) { this.tap = { t, age: 0 }; this.doInteract(e, t); }
      else this.walkTo(e, t, { kind: 'interact', ...t });
      return;
    }
    const verb = this.svc.prompts.useVerb(q);
    if (near && p.held) {
      this.tap = { t, age: 0 };
      this.target = t;
      this.beginUse(p, e, false, t);
      return;
    }
    if (verb?.ok && this.setting('touch.tapToUse', false)) { this.walkTo(e, t, { kind: 'use', ...t }); return; }
    if (this.setting('touch.tapToMove', true)) this.walkTo(e, t, null);
  }

  /** Drag an item from the hotbar onto the world: release = select it and use/place/plant there. */
  private hotbarDrag(p: Player, e: Entity): void {
    const inp = this.game.input as unknown as InputExtras;
    const ui = (this.game as Partial<Game>).ui as (Game['ui'] & UiExtras) | undefined;
    const touches = inp.touches;
    if (!touches || !ui) { this.hbDrag = null; return; }
    if (!this.hbDrag) {
      const key = ui.activeKey ?? null;
      const m = key ? /(?:^|[^a-z])hb(\d+)$/.exec(key) : null;
      const prim = touches.find((t) => t.primary && !t.claimed);
      if (!m || !prim || prim.phase === 'end' || prim.phase === 'cancel') return;
      const slot = Number(m[1]);
      if (!(slot >= 0 && slot < HOTBAR_SIZE) || !p.inventory.get(slot)) return;
      this.hbDrag = { slot, id: prim.id, out: false, world: { x: prim.world.x, y: prim.world.y }, ui: { x: prim.ui.x, y: prim.ui.y } };
      return;
    }
    const d = this.hbDrag;
    const t = touches.find((x) => x.id === d.id);
    if (!t) { this.hbDrag = null; return; }
    d.world.x = t.world.x; d.world.y = t.world.y; d.ui.x = t.ui.x; d.ui.y = t.ui.y;
    const hb = ui.touchLayout?.hotbar;
    const outside = !hb || t.ui.y < hb.y - 10;
    if (outside && !d.out) { d.out = true; sfx(this.game, 'ui.pick', { local: true, volume: 0.5 }); }
    if (t.phase === 'cancel') { this.hbDrag = null; return; }
    if (t.phase !== 'end') return;
    this.hbDrag = null;
    if (!d.out || !outside) return;
    const tile = { tx: Math.floor(t.world.x / TILE), ty: Math.floor(t.world.y / TILE) };
    const go = () => {
      if (reachTo(e, tile.tx, tile.ty) <= REACH_PX - 2) { this.tap = { t: tile, age: 0 }; this.target = tile; this.beginUse(p, e, false, tile); }
      else this.walkTo(e, tile, { kind: 'use', ...tile, slot: d.slot });
    };
    if (p.hotbar !== d.slot) this.actions.hotbar({ slot: d.slot }).then(go, (err) => this.refused(err));
    else go();
  }

  private walkTo(e: Entity, t: TilePos, pending: Pending | null): void {
    const from = feetTile(e);
    let path: TilePos[] | null = null;
    try { path = this.game.world.findPath(e.mapId, from, t, { allowAdjacent: true, maxSteps: 4000 }); } catch { path = null; }
    if (!path) return;
    this.path = path;
    this.pending = pending;
    this.stuck = 0;
    this.lastDist = Infinity;
    this.tap = { t, age: 0 };
  }

  private followPath(dt: number, e: Entity): Vec2 {
    const path = this.path!;
    while (path.length) {
      const n = path[0];
      const gx = n.tx * TILE + TILE / 2, gy = n.ty * TILE + TILE - 4;
      const d = Math.hypot(gx - e.x, gy - e.y);
      if (d < 3) { path.shift(); this.lastDist = Infinity; this.stuck = 0; continue; }
      if (d >= this.lastDist - 0.05) this.stuck += dt; else this.stuck = 0;
      this.lastDist = d;
      if (this.stuck > 0.8) { this.path = null; this.pending = null; return { x: 0, y: 0 }; }
      return { x: (gx - e.x) / d, y: (gy - e.y) / d };
    }
    this.path = null;
    const pend = this.pending;
    this.pending = null;
    if (!pend) this.tap = null; // arrived: aim in front again
    if (pend) {
      this.faceToward(e, pend);
      if (reachTo(e, pend.tx, pend.ty) <= REACH_PX) {
        if (pend.kind === 'interact') this.doInteract(e, pend);
        else { this.target = pend; this.tap = { t: pend, age: 0 }; this.beginUse(this.svc.local, e, false, pend); }
      }
    }
    return { x: 0, y: 0 };
  }

  private handlePinch(game: Game): void {
    // M-01: the pinch total accumulates for as long as two free fingers stay down (frames where they rest are
    // ratio 1 and must not reset it); it resets only when a finger lifts.
    const pinch = pinchOf(game);
    if (freeFingers(game) < 2 && pinch === 1) { this.zoomAcc = 1; return; } // fingers lifted (a fed ratio still counts)
    if (pinch === 1) return;
    const r = (game as Partial<Game>).renderer;
    if (!r?.setScale) return;
    this.zoomAcc *= pinch;
    const cur = r.view?.scale ?? 3;
    const [lo, hi] = zoomBounds(r.uiView?.scale);
    let next = cur;
    if (this.zoomAcc > 1.25) next = Math.min(hi, cur + 1);
    else if (this.zoomAcc < 0.8) next = Math.max(lo, cur - 1);
    if (next !== cur) {
      this.zoomAcc = 1;
      // keep the player's Interface size setting (a number or 'auto'): never pin the automatic UI scale
      let ui: number | 'auto' = 'auto';
      try { const v = game.settings?.get<unknown>('ui.scale', 'auto'); if (typeof v === 'number' && v >= 1) ui = v; } catch { ui = 'auto'; }
      try { r.setScale(next, ui); } catch (err) { this.svc.log('setScale failed', err); }
    }
  }

  /** Tell the touch overlay what its buttons do right now. */
  private publishTouch(p: Player | null): void {
    const ui = (this.game as Partial<Game>).ui as (Game['ui'] & UiExtras) | undefined;
    const labels = ui?.touchControls?.labels;
    if (!labels) return;
    const pr = p ? this.svc.prompts : null;
    labels.interact = pr?.current?.text ?? null;
    labels.use = pr?.use?.text ?? null;
    labels.useOk = pr?.use ? pr.use.ok : true;
  }

  // ------------------------------------------------------------------ world feedback
  private speedOf(p: Player, e: Entity, dt: number, walking: boolean): number {
    const w = this.game.world;
    let terrain = 1;
    try { terrain = w.speedAt?.(e.mapId, e.x, e.y) ?? 1; } catch { terrain = 1; }
    // brisk: a short ramp to a quicker stride on paths and boards
    const onPath = walking && isPath(this.game, e);
    this.brisk = onPath ? Math.min(1, this.brisk + dt * 2.5) : Math.max(0, this.brisk - dt * 4);
    const brisk = 1 + (BRISK - 1) * this.brisk;
    const sp = p.stat('speed');
    const buff = 1 + Math.max(-0.5, Math.min(1, sp * 0.05));
    const tired = p.tiredness === 2 ? 0.72 : p.tiredness === 1 ? 0.9 : 1;
    return WALK_SPEED * terrain * brisk * buff * tired;
  }



  private checkWalkWarps(map: IMap, e: Entity, moving: boolean): void {
    const { tx, ty } = feetTile(e);
    const w = map.warps.find((wp) => wp.kind === 'walk' && inArea(wp, tx, ty));
    const key = w ? `${map.id}:${w.area.x},${w.area.y}` : null;
    if (!w) { this.warpKey = null; return; }
    if (key === this.warpKey || !moving) { this.warpKey = key; return; }
    this.warpKey = key;
    if (w.requires && !this.game.flags.has(w.requires)) {
      const ui = (this.game as Partial<Game>).ui;
      const text = w.lockedText ?? 'The way is closed.';
      if (ui) void ui.say(text).catch(() => {}); else this.toast(text);
      return;
    }
    this.travelling = true;
    this.path = null;
    this.vel = { x: 0, y: 0 };
    this.game.world.travel(w.to.map, { spot: w.to.spot, tx: w.to.tx, ty: w.to.ty, facing: w.to.facing }, { transition: 'fade' })
      .catch((err) => this.svc.log('warp travel failed', err))
      .finally(() => { this.travelling = false; this.warpKey = 'arrived'; });
  }


  private exhaustionNotice(p: Player): void {
    const ex = p.tiredness === 2 && !p.asleep;
    if (ex && !this.wasExhausted) this.toast('You are exhausted. Eat something or head to bed.');
    this.wasExhausted = ex;
  }

  private setting<T>(key: string, def: T): T {
    try { return (this.game.settings?.get(key, def) ?? def) as T; } catch { return def; }
  }

  private toast(text: string): void {
    try { (this.game as Partial<Game>).ui?.toast(text, { kind: 'info' }); } catch { /* no ui */ }
  }
}

/** Fingers that are down and not claimed by a control (stick, buttons): the ones that can pinch. */
function freeFingers(game: Game): number {
  const list = (game.input as unknown as { touches?: readonly { phase: string; claimed: boolean }[] }).touches;
  if (!list) return 0;
  let n = 0;
  for (const t of list) if (!t.claimed && t.phase !== 'end' && t.phase !== 'cancel') n++;
  return n;
}
