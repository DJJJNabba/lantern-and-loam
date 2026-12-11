/**
 * Entity kinds owned by the player service:
 *  - 'player' (netMove 'owner'): avatar body drawn from the player's baked look (`char.player.<id>`), every §9 anim
 *    with fallbacks, the held tool swinging around the hand (pinned at the icon's GRIP pixel), carried items overhead
 *    with a bob, poses from `players.setPose` (sit, sleep in bed, cheer, hurt, custom anims), eating, exhaustion
 *    (droopy idle + sweat), a bump squash when walking into someone, `glow` gear light, and "Give" between players.
 *    Remote avatars infer walking from position deltas and swings from `avatar.act`.
 *  - 'drop' (an item on the ground): hop arc + bob (all clients), magnet + pickup into the nearest player with room
 *    (authority).
 */
import type { Frame, ISpriteStore } from '@/core/art';
import type { Game } from '@/core/game';
import type { IRenderer } from '@/core/render';
import type { LightSpec } from '@/core/schema/common';
import type { ToolKind } from '@/core/schema/item';
import type { Dir, ItemStack, Quality } from '@/core/types';
import type { Entity, EntityKind } from '@/core/world';
import { animFrameIndex, playerSheet, resolveAnim, type Pose, type ResolvedAnim } from './anim';
import { emitFx, sfx } from './items';
import type { PlayersService } from './service';

/** Local (never replicated) per-entity scratch of a player avatar. */
export interface PlayerLocal {
  /** Set by the controller for the local avatar. */
  moving?: boolean;
  swing?: Swing;
  /** Remote inference. */
  lx?: number; ly?: number; speed?: number; actSeq?: number;
  pose?: Pose | string; dir?: Dir; sheet?: string; resolved?: ResolvedAnim;
  /** Footstep beat clock (controller) + the anim time footsteps last looked at (walk cadence follows speed). */
  stepT?: number;
  stepAt?: number;
  /** Pose override bookkeeping: seq seen + seconds since. */
  poseSeq?: number; poseT?: number;
  /** Eating: seconds left + item. */
  eatT?: number; eatItem?: string | null;
  /** Bump squash (walked into someone), seconds left. */
  bump?: number;
  /** Sweat drip timer (exhausted). */
  sweat?: number;
  /** Seconds the held item has been out (bob phase). */
  heldT?: number;
}

export interface Swing {
  /** Seconds since the press. */
  t: number;
  /** Seconds to impact and total duration. */
  impact: number;
  dur: number;
  item: string | null;
  kind: ToolKind | null;
  dir: Dir;
  charging?: boolean;
  charge?: number;
  /** A chargeable tool's swing that has not turned into a charge yet (it does once Use is held HOLD_TO_CHARGE s). */
  chargeable?: boolean;
}

/** Swing arc of the held icon, in degrees of the tool head direction (0 = right, 90 = down), from -> to. */
const ARC: Record<Dir, [number, number]> = { right: [-100, 40], left: [-80, -220], down: [-120, 75], up: [40, -100] };
const WATER_ARC: Record<Dir, [number, number]> = { right: [-30, 30], left: [-150, -210], down: [20, 70], up: [-60, -110] };
const CAST_ARC: Record<Dir, [number, number]> = { right: [-150, -30], left: [-30, -150], down: [-120, -60], up: [-60, -120] };
const HAND: Record<Dir, [number, number]> = { down: [5, -10], up: [-5, -13], left: [-4, -11], right: [4, -11] };
/** Default grip pixel of 16x16 tool/weapon icons (src/art/items/depths/README.md). */
const DEFAULT_GRIP: [number, number] = [3, 12];
const EAT_TIME = 0.9;
const BUMP_TIME = 0.18;

const anchored = new WeakMap<Frame, Map<string, Frame>>();
/** A copy of a frame with a different anchor (rotate tools around the handle, centre icons on the ground). */
export function withAnchor(f: Frame, ax: number, ay: number): Frame {
  let m = anchored.get(f);
  if (!m) { m = new Map(); anchored.set(f, m); }
  const k = `${ax},${ay}`;
  let c = m.get(k);
  if (!c) { c = { ...f, ax, ay }; m.set(k, c); }
  return c;
}

export function itemSprite(game: Game, id: string): string {
  return game.content?.items?.find(id)?.sprite ?? `item.${id}`;
}

function spritesOf(game: Game): ISpriteStore | undefined { return (game as Partial<Game>).sprites; }

function heldPoseItem(game: Game, id: string | null): { tool: ToolKind | null; carry: boolean } {
  if (!id) return { tool: null, carry: false };
  const def = game.content?.items?.find(id);
  const tool = def?.tool?.kind ?? (def?.weapon ? 'weapon' : null);
  return { tool, carry: !tool && !!def && def.category !== 'gear' && def.category !== 'charm' };
}

export function swingPose(kind: ToolKind | null): Pose {
  return kind === 'watering_can' ? 'water' : kind === 'fishing_rod' ? 'cast' : 'use';
}

/**
 * Playback rate of the body's swing anim (qa-feel): `use` is 4 frames @ 12 fps with impact on frame 2 (167 ms);
 * at 1.3x the two wind-up frames still read but the impact lands at ~128 ms. Weapons (combat shapes them), the
 * kettle-can pour and the rod cast keep their authored timing.
 */
export function swingRate(kind: ToolKind | null): number {
  return kind === 'hoe' || kind === 'axe' || kind === 'pickaxe' || kind === 'sickle' ? 1.3 : 1;
}

/** Walk anim cadence vs ground speed (qa-feel): 8 fps art x 1.2 at the 84 px/s walk, following the real speed. */
const WALK_CADENCE = 1.2;
const WALK_REF_SPEED = 84;

/** The grip pixel of a held icon (`meta.grip`, default [3, 12] for 16 px icons, scaled for others). */
export function gripOf(f: Frame): [number, number] {
  const g = (f.meta as { grip?: unknown } | undefined)?.grip;
  if (Array.isArray(g) && g.length >= 2 && Number.isFinite(g[0]) && Number.isFinite(g[1])) return [Number(g[0]), Number(g[1])];
  return [Math.round(DEFAULT_GRIP[0] * f.w / 16), Math.round(DEFAULT_GRIP[1] * f.h / 16)];
}

// ====================================================================== player
export function playerKind(svc: PlayersService): EntityKind {
  return {
    id: 'player',
    netMove: 'owner',
    animate(e, dt, game) {
      const L = e.local as PlayerLocal;
      const owner = String(e.data.owner ?? '');
      const p = owner && svc.known(owner) ? svc.get(owner) : undefined;
      const av = p?.avatarStore.value;
      const local = owner === svc.localId();
      if (!local) {
        const dx = e.x - (L.lx ?? e.x), dy = e.y - (L.ly ?? e.y);
        L.lx = e.x; L.ly = e.y;
        const sp = dt > 0 ? Math.hypot(dx, dy) / dt : 0;
        L.speed = (L.speed ?? 0) * 0.7 + sp * 0.3;
        L.moving = L.speed > 12;
        if (L.swing) { L.swing.t += dt; if (L.swing.t >= L.swing.dur) L.swing = undefined; }
      }
      // replicated actions: remote swings, eating (every client, the local one included)
      const act = av?.act;
      if (act && act.seq !== L.actSeq) {
        if (L.actSeq !== undefined) {
          if (act.kind === 'use' && !local) {
            const h = heldPoseItem(game, act.item);
            if (h.tool) {
              const r = resolveAnim(spritesOf(game), L.sheet ?? e.sprite, swingPose(h.tool), act.facing);
              const rate = swingRate(h.tool);
              const dur = r.def?.frames.length ? Math.max(0.3, r.def.frames.length / (r.def.fps || 1) / rate) : 0.3;
              L.swing = { t: 0, impact: 0.12, dur, item: act.item, kind: h.tool, dir: act.facing };
            }
          } else if (act.kind === 'eat') { L.eatT = EAT_TIME; L.eatItem = act.item; }
        }
        L.actSeq = act.seq;
      }
      if (L.eatT !== undefined) {
        const before = L.eatT;
        L.eatT -= dt;
        // crumbs on two bites (cosmetic, every client)
        for (const at of [0.65, 0.3]) if (before > at && L.eatT <= at) emitFx(game, 'seeds', e.x + (e.facing === 'left' ? -3 : e.facing === 'right' ? 3 : 0), e.y - 17, { count: 3, scale: 0.5, color: 'straw.3', mapId: e.mapId, local: true, z: 4 });
        if (L.eatT <= 0) { L.eatT = undefined; L.eatItem = null; }
      }
      if (L.bump !== undefined) { L.bump -= dt; if (L.bump <= 0) L.bump = undefined; }
      // pose override
      const pose = av?.pose ?? null;
      if (pose) {
        if (pose.seq !== L.poseSeq) { L.poseSeq = pose.seq; L.poseT = 0; }
        else L.poseT = (L.poseT ?? 0) + dt;
      }
      const posed = !!pose && !(typeof pose.ms === 'number' && pose.ms > 0 && (L.poseT ?? 0) * 1000 > pose.ms) && !L.swing;
      const held = heldPoseItem(game, av?.held ?? null);
      let anim: string;
      if (posed) anim = pose!.anim;
      else if (av?.asleep) anim = 'sleep';
      else if (L.swing) anim = L.swing.charging ? (L.swing.kind === 'fishing_rod' ? 'hold' : 'hold') : swingPose(L.swing.kind);
      else if (held.carry || L.eatT !== undefined) anim = L.moving ? 'carrywalk' : 'carry';
      else anim = L.moving ? 'walk' : 'idle';
      if (L.eatT !== undefined && !L.moving) anim = 'carry';
      const dir = (posed ? pose!.dir : undefined) ?? L.swing?.dir ?? e.facing;
      const sprites = spritesOf(game);
      const want = owner ? svc.looks.spriteOf(owner) : e.sprite;
      const sheet = sprites?.has(want) ? want : sprites?.has(e.sprite) ? e.sprite : playerSheet(sprites);
      if (anim !== L.pose || dir !== L.dir || sheet !== L.sheet || !L.resolved) {
        const was = L.resolved?.anim;
        L.resolved = resolveAnim(sprites, sheet, anim, dir);
        // keep the walk cycle phase when only the facing changes
        if (anim !== L.pose || !was || !L.resolved.anim) e.animTime = 0;
        L.pose = anim; L.dir = dir; L.sheet = sheet;
      }
      if (posed && L.poseT === 0) {
        e.animTime = 0;
        if (pose!.emote) e.local.emote = { id: pose!.emote, until: (game.now ?? 0) + (pose!.ms ? pose!.ms / 1000 : 2.5) };
      }
      e.anim = L.resolved.anim ?? anim;
      // exhaustion: a slow, droopy idle and a sweat drop now and then
      const tired = local && p ? (p.energy <= 15 ? 2 : p.energy <= 40 ? 1 : 0) : av?.tired ?? 0;
      const slow = tired && anim === 'idle' ? (tired === 2 ? 0.45 : 0.7) : 1;
      // feet follow the ground: walk cadence scales with the real speed (accel, brisk paths, tired, mud); swings play
      // at their swing rate so the drawn impact frame meets the controller's impact time
      let rate = slow;
      if (anim === 'walk' || anim === 'carrywalk') {
        const sp = local ? Math.hypot(e.vx || 0, e.vy || 0) : L.speed ?? WALK_REF_SPEED;
        rate = WALK_CADENCE * Math.max(0.6, Math.min(1.4, sp / WALK_REF_SPEED));
      } else if (L.swing && !L.swing.charging && !posed) rate = swingRate(L.swing.kind);
      e.animTime += dt * rate;
      if (tired === 2 && !av?.asleep && !posed) {
        L.sweat = (L.sweat ?? 1.5) - dt;
        if (L.sweat <= 0) { L.sweat = 2.6 + Math.random() * 1.5; emitFx(game, 'water', e.x + (Math.random() < 0.5 ? -4 : 4), e.y - 26, { count: 2, scale: 0.45, mapId: e.mapId, local: true, z: 2 }); }
      }
      L.heldT = av?.held ? (L.heldT ?? 0) + dt : 0;
    },
    draw(e, r, game) {
      const L = e.local as PlayerLocal;
      const sprites = spritesOf(game);
      const sheet = L.sheet ?? playerSheet(sprites);
      const res = L.resolved ?? resolveAnim(sprites, sheet, 'idle', e.facing);
      const frame = animFrameIndex(res, e.animTime);
      const owner = String(e.data.owner ?? '');
      const av = owner && svc.known(owner) ? svc.get(owner)?.avatarStore.value : undefined;
      const pose = av?.pose ?? null;
      const posed = !!pose && L.pose === pose.anim;
      const sleeping = L.pose === 'sleep';
      const lying = sleeping && !(res.anim ?? '').startsWith('sleep');
      const bx = posed && typeof pose!.x === 'number' ? pose!.x : e.x;
      const by = posed && typeof pose!.y === 'number' ? pose!.y : e.y;
      const rot = posed && typeof pose!.rot === 'number' ? pose!.rot : lying ? -Math.PI / 2 : undefined;
      const bump = L.bump !== undefined ? Math.sin((1 - L.bump / BUMP_TIME) * Math.PI) : 0;
      const tiredDrop = (av?.tired ?? 0) === 2 && L.pose === 'idle' ? 1 : 0;
      const inBed = posed && typeof pose!.y === 'number';
      const sortY = inBed ? by + 1 : lying ? e.y : undefined;
      const scaleX = bump ? 1 + 0.08 * bump : undefined, scaleY = bump ? 1 - 0.07 * bump : undefined;
      // Through the world view when present: target highlight outline, local.z lift, occlusion silhouette from the
      // exact frame, `local.hidden` honoured (nothing of the player is drawn then).
      const wv = (game as { worldview?: { drawCharacter?(e: unknown, o: Record<string, unknown>): boolean } }).worldview;
      if (wv?.drawCharacter) {
        const drawn = wv.drawCharacter(e, {
          sprite: sheet, frame, dx: bx - e.x, dy: by + tiredDrop - e.y, shadow: inBed ? 'none' : 'blob',
          ...(rot !== undefined ? { rot } : {}), ...(sortY !== undefined ? { sortY } : {}),
          ...(scaleX !== undefined ? { scaleX, scaleY } : {}),
        });
        if (!drawn) return;
      } else {
        r.sprite({
          sprite: sheet, frame, x: bx, y: by + tiredDrop, shadow: inBed ? 'none' : 'blob',
          ...(rot !== undefined ? { rot } : {}), ...(sortY !== undefined ? { sortY } : {}),
          ...(scaleX !== undefined ? { scaleX, scaleY } : {}),
        });
      }
      const hideHeld = sleeping || (posed && (pose!.hideHeld ?? (pose!.anim === 'sit' || pose!.anim === 'sleep')));
      if (L.swing && L.swing.item) drawTool(e, r, game, L.swing);
      else if (L.eatT !== undefined && L.eatItem) drawEating(e, r, game, L.eatItem, L.eatT);
      else if (!hideHeld && av?.held) {
        const held = heldPoseItem(game, av.held);
        if (held.carry) {
          const bob = L.moving ? Math.abs(Math.sin(e.animTime * 10)) * 1.5 : Math.sin((L.heldT ?? 0) * 2.4) > 0.6 ? 1 : 0;
          drawCarried(e, r, game, av.held, bob);
        }
      }
    },
    light(e, game) {
      const owner = String(e.data.owner ?? '');
      if (!owner || !svc.known(owner)) return null;
      const v = svc.effectValue(owner, 'glow');
      if (v === null) return null;
      return glowSpec(v > 0 ? v : 56);
    },
    prompt(e, game, player) {
      const owner = String(e.data.owner ?? '');
      if (!owner || owner === player.id) return null;
      const h = player.held;
      if (!h) return null;
      const def = game.content?.items?.find(h.id);
      if (!def || def.category === 'key' || def.category === 'tool' || def.tool || def.weapon) return null;
      return 'Give';
    },
    onInteract(e, ctx) {
      const owner = String(e.data.owner ?? '');
      if (!owner || owner === ctx.player.id || !svc.known(owner)) return false;
      const to = svc.get(owner);
      const st = ctx.player.held;
      if (!to || !st) return false;
      const def = ctx.game.content?.items?.find(st.id);
      if (!def || def.category === 'key' || def.category === 'tool' || def.tool || def.weapon) return false;
      const room = to.inventory.room(st);
      if (room <= 0) { ctx.player.notify(`${to.name}'s bag is full.`); return true; }
      const qty = Math.min(room, st.qty);
      ctx.player.consumeHeld(qty);
      to.inventory.add({ ...st, qty });
      ctx.game.events.emit('item:gain', { player: to.id, stack: { ...st, qty }, source: 'gift' });
      to.notify(`${ctx.player.name} gave you ${qty > 1 ? `${qty} × ` : ''}${def.name}.`, { icon: st.id, kind: 'item' });
      ctx.player.notify(`You gave ${to.name} ${qty > 1 ? `${qty} × ` : ''}${def.name}.`, { icon: st.id, kind: 'item' });
      try { (ctx.game as Partial<Game>).fx?.itemFly?.(st.id, ctx.player.entity.x, ctx.player.entity.y - 20, to.id, { mapId: e.mapId }); } catch { /* fx optional */ }
      sfx(ctx.game, ['item.pickup'], { x: e.x, y: e.y, mapId: e.mapId, vary: 0.06 });
      return true;
    },
  };
}

const glowCache = new Map<number, LightSpec>();
function glowSpec(radius: number): LightSpec {
  let s = glowCache.get(radius);
  if (!s) { s = { radius, color: [1, 0.82, 0.55], intensity: 0.85, flicker: 0.25, dy: -14, on: 'dark' }; glowCache.set(radius, s); }
  return s;
}

/** Begin a bump squash on an avatar (walked into an NPC). */
export function bumpAvatar(e: Entity): void {
  const L = e.local as PlayerLocal;
  if (L.bump === undefined) L.bump = BUMP_TIME;
}

function drawTool(e: Entity, r: IRenderer, game: Game, s: Swing): void {
  const sprites = spritesOf(game);
  const id = itemSprite(game, s.item!);
  if (!sprites?.has(id)) return;
  const f = sprites.frame(id, 0);
  const arc = (s.kind === 'watering_can' ? WATER_ARC : s.kind === 'fishing_rod' ? CAST_ARC : ARC)[s.dir];
  let phi: number;
  if (s.charging) phi = arc[0] + Math.sin(s.t * 18) * 4 * Math.min(1, (s.charge ?? 0) + 0.3);
  else {
    const k = Math.min(1, s.t / Math.max(0.01, s.impact));
    const ease = k * k * (3 - 2 * k);
    phi = arc[0] + (arc[1] - arc[0]) * ease;
  }
  const rot = ((phi + 45) * Math.PI) / 180;
  const [hx, hy] = HAND[s.dir];
  const [gx, gy] = gripOf(f);
  r.sprite({ sprite: withAnchor(f, gx, gy), x: e.x + hx, y: e.y + hy, rot, sortY: e.y + (s.dir === 'up' ? -0.5 : 0.5) });
}

function drawCarried(e: Entity, r: IRenderer, game: Game, itemId: string, bob: number): void {
  const sprites = spritesOf(game);
  const id = itemSprite(game, itemId);
  if (!sprites?.has(id)) return;
  const f = sprites.frame(id, 0);
  r.sprite({ sprite: withAnchor(f, f.w / 2, f.h), x: e.x, y: Math.round(e.y - 30 - bob), sortY: e.y + 0.6 });
}

function drawEating(e: Entity, r: IRenderer, game: Game, itemId: string, left: number): void {
  const sprites = spritesOf(game);
  const id = itemSprite(game, itemId);
  if (!sprites?.has(id)) return;
  const f = sprites.frame(id, 0);
  const k = 1 - left / EAT_TIME;
  const bite = Math.abs(Math.sin(k * Math.PI * 3)) * 2;
  const scale = Math.max(0.35, 1 - k * 0.6);
  const dx = e.facing === 'left' ? -4 : e.facing === 'right' ? 4 : 0;
  r.sprite({ sprite: withAnchor(f, f.w / 2, f.h / 2), x: e.x + dx, y: Math.round(e.y - 16 - bite), scaleX: scale, scaleY: scale, sortY: e.y + (e.facing === 'up' ? -0.5 : 0.6) });
}

// ====================================================================== drops
const HOP_T = 0.36;
const HOP_H = 10;
/** Seconds a fresh drop scatters before it can magnetise (qa-feel: 0.45 -> 0.36, pickup lands ~0.5 s after the hit). */
const SCATTER_T = 0.36;
/** Seconds before a manually dropped stack can be picked up again by the player who dropped it. */
export const REPICK_DELAY = 2.5;
const PICKUP_DIST = 7;
const MAGNET_PX = 28;

interface DropLocal { age?: number; pull?: number; z?: number }

export function dropStack(e: Entity): ItemStack {
  const s: ItemStack = { id: String(e.data.item), qty: Number(e.data.qty) || 1 };
  if (typeof e.data.quality === 'number' && e.data.quality > 0) s.quality = e.data.quality as Quality;
  if (e.data.meta && typeof e.data.meta === 'object' && !Array.isArray(e.data.meta)) s.meta = e.data.meta as ItemStack['meta'];
  return s;
}

/** Magnet radius of a player in px: base + `magnet` stat (16 px per point) + `magnet` effect value. */
export function magnetRadius(svc: PlayersService, p: ReturnType<PlayersService['all']>[number]): number {
  const fx = svc.effectValue(p.id, 'magnet');
  return MAGNET_PX + Math.max(0, p.stat('magnet')) * 16 + (fx !== null ? Math.max(16, fx) : 0);
}

export function dropKind(svc: PlayersService): EntityKind {
  return {
    id: 'drop',
    netMove: 'authority',
    simulate(e, dt, game) {
      const L = e.local as DropLocal;
      const age = (L.age = (L.age ?? 0) + dt);
      if (age < SCATTER_T && typeof e.data.vx === 'number') {
        const k = 1 - age / SCATTER_T;
        const vx = Number(e.data.vx) || 0, vy = Number(e.data.vy) || 0;
        if (vx || vy) game.world.move(e, vx * dt * k * 2.5, vy * dt * k * 2.5, { ignoreEntities: true });
        return;
      }
      // settled: drop the scatter velocity so a saved drop does not scatter (or hop) again after a reload (Y-01)
      if (typeof e.data.vx === 'number') { try { game.world.patchEntity(e, { vx: undefined, vy: undefined }); } catch { /* despawned */ } }
      const stack = dropStack(e);
      let best: { p: ReturnType<PlayersService['all']>[number]; d: number; x: number; y: number } | null = null;
      for (const p of svc.onMap(e.mapId)) {
        const pe = svc.worldEntityOf(p.id);
        if (!pe || p.asleep) continue;
        if (e.data.from === p.id && age < REPICK_DELAY) continue;
        const px = pe.x, py = pe.y - 6;
        const d = Math.hypot(px - e.x, py - e.y);
        if (d > magnetRadius(svc, p) || (best && d >= best.d)) continue;
        if (p.inventory.room(stack) <= 0) continue;
        best = { p, d, x: px, y: py };
      }
      if (!best) { L.pull = 0; return; }
      if (best.d <= PICKUP_DIST) { pickup(svc, game, e, best.p, stack); return; }
      // ease in, then accelerate hard: a soft tug that snaps home
      L.pull = (L.pull ?? 0) + dt;
      const speed = Math.min(300, 40 + L.pull * L.pull * 1400);
      const step = Math.min(best.d, speed * dt);
      e.x += ((best.x - e.x) / best.d) * step;
      e.y += ((best.y - e.y) / best.d) * step;
    },
    animate(e, dt) {
      const L = e.local as DropLocal;
      if (e.animTime === 0 && typeof e.data.vx !== 'number') e.animTime = HOP_T * 1.5; // restored / settled drop: no fresh hop
      e.animTime += dt;
      const t = e.animTime;
      // one hop with a small second bounce, then a gentle float
      L.z = t < HOP_T ? 4 * HOP_H * (t / HOP_T) * (1 - t / HOP_T)
        : t < HOP_T * 1.5 ? 4 * HOP_H * 0.25 * ((t - HOP_T) / (HOP_T * 0.5)) * (1 - (t - HOP_T) / (HOP_T * 0.5))
          : 1 + Math.sin((t - HOP_T * 1.5) * 3.4) * 1.2;
    },
    draw(e, r, game) {
      const L = e.local as DropLocal;
      const sprites = spritesOf(game);
      const id = String(e.data.item ?? '');
      const sid = sprites?.has(e.sprite) ? e.sprite : itemSprite(game, id);
      if (!sprites) return;
      const f = sprites.frame(sid, 0);
      r.sprite({ sprite: withAnchor(f, f.w / 2, f.h - 2), x: e.x, y: e.y, z: L.z ?? 0, shadow: 'blob', scaleX: 0.85, scaleY: 0.85 });
    },
    prompt() { return null; },
  };
}

function pickup(svc: PlayersService, game: Game, e: Entity, p: ReturnType<PlayersService['all']>[number], stack: ItemStack): void {
  const left = p.inventory.add(stack);
  const got = stack.qty - left;
  if (got <= 0) return;
  game.events.emit('item:gain', { player: p.id, stack: { ...stack, qty: got }, source: 'pickup' });
  const g = game as Partial<Game>;
  try { g.fx?.itemFly?.(stack.id, e.x, e.y - 4, p.id, { mapId: e.mapId }); } catch { /* fx optional */ }
  try { g.audio?.sfx('item.pickup', { x: e.x, y: e.y, mapId: e.mapId, vary: 0.08, throttle: 40 }); } catch { /* audio optional */ }
  if (left > 0) game.world.patchEntity(e, { qty: left });
  else game.world.despawn(e);
}
