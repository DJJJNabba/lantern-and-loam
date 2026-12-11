/**
 * Client side of combat (every client, every frame, for the LOCAL player only unless noted):
 *  - shapes the player controller's swing for weapons (family timing, blade combo, mallet hold-to-charge, hides the
 *    generic tool icon so draw.ts swings the weapon from its grip pixel) and sends `combat.swing` at impact;
 *  - predicted hit juice (hit-stop, screen kick), unarmed jabs at monsters;
 *  - dodge-step (double-tap a direction, or the touch button) with i-frames on the authority (`combat.dodge`);
 *  - reactions to the `combat.fx` signal: knockback + red flash when hurt, hook pulls, remote swings, boss beats.
 * Players move on their own client, so knockback/pull/dodge displacement happens here.
 */
import type { Game } from '@/core/game';
import { DIR_VEC, type Dir } from '@/core/types';
import type { Entity } from '@/core/world';
import { kernelOf } from '@/kernel';
import { COMBAT } from '@/content/monsters/_combat';
import { COMBO_WINDOW, FEEL, MALLET_CHARGE_TIME, impactTime, resolveWeapon, swingPeriod } from './formulas';
import { FACING_ANGLE, angDiff, bodyOf, radiusOf } from './geom';
import { swingHits } from './hits';
import { type DrawSwing, type FxMsg, type Runtime, effectsOf, fx, sfx } from './runtime';
import type { SwingArgs, SwingResult } from './types';

/** Monster states that cannot be hit (data-only check usable on guests). */
const HIDDEN_ST = new Set(['die', 'calm', 'hidden', 'dig', 'faded', 'roost', 'intro', 'phase', 'disguised']);

interface CtrlSwing { t: number; impact: number; dur: number; item: string | null; kind: string | null; dir: Dir; charging?: boolean; charge?: number; point?: { x: number; y: number } }

export interface LocalDeps {
  swing: (a: SwingArgs) => Promise<SwingResult>;
  dodge: (a: { dx: number; dy: number }) => Promise<unknown>;
}

function blocked(game: Game): boolean {
  const ui = (game as Partial<Game>).ui;
  return !!ui?.blocking;
}

export function localUpdate(rt: Runtime, deps: LocalDeps, dt: number): void {
  const game = rt.game;
  const c = rt.client;
  if (!game.world || !game.players) return;
  let p;
  try { p = game.player; } catch { return; }
  const e = p?.entity;
  if (!e || e.id < 0 || !game.world.entity(e.id)) return;

  c.realNow += kernelOf(game)?.loop?.realDt ?? dt;
  // ---- restore slow-mo after a victory beat (real time)
  if (c.slowUntil && c.realNow >= c.slowUntil) {
    c.slowUntil = 0;
    const k = kernelOf(game); if (k && k.timeScale < 1) k.timeScale = 1;
  }
  if (c.cameraBack && c.realNow >= c.cameraBack) {
    c.cameraBack = 0;
    try { game.camera.follow(e); } catch { /* optional */ }
  }

  stepSwing(rt, deps, dt, e);
  stepDodge(rt, deps, dt, e);
  stepPush(rt, dt, e);
  // remote swings: hide the generic tool icon while our own weapon art swings
  for (const o of game.world.map(e.mapId).entities) {
    if (o.kind !== 'player') continue;
    const cs = (o.local as { cswing?: DrawSwing }).cswing;
    const ps = (o.local as { swing?: CtrlSwing }).swing;
    if (cs && o !== e) {
      cs.t += dt;
      if (ps && ps.kind === 'weapon') ps.item = null;
      if (cs.t > cs.dur + 0.2) delete (o.local as { cswing?: DrawSwing }).cswing;
    }
    const bl = o.local as { cblink?: number };
    if (bl.cblink) bl.cblink = Math.max(0, bl.cblink - dt);
  }
  // heartbeat when low
  const frac = p.maxHealth > 0 ? p.health / p.maxHealth : 1;
  c.heartbeat = frac <= 0.25 && p.health > 0 ? c.heartbeat + dt : 0;
  c.hurtFlash = Math.max(0, c.hurtFlash - dt);
}

// ------------------------------------------------------------------ swings
function stepSwing(rt: Runtime, deps: LocalDeps, dt: number, e: Entity): void {
  const game = rt.game;
  const c = rt.client;
  const p = game.player;
  const ctrl = (e.local as { swing?: CtrlSwing }).swing ?? null;
  // a new controller swing: shape it
  if (ctrl && ctrl !== c.ctrlSwing && ctrl.kind && ctrl.kind !== 'watering_can' && ctrl.kind !== 'fishing_rod') {
    c.ctrlSwing = ctrl;
    if (c.cs) { c.lastEnd = game.now; if ((e.local as { cswing?: DrawSwing }).cswing === c.cs) delete (e.local as { cswing?: DrawSwing }).cswing; c.cs = null; }
    const def = ctrl.item ? game.content.items.find(ctrl.item) : undefined;
    const w = resolveWeapon(def);
    const isWeapon = w.family !== 'tool' && w.family !== 'fist';
    const combo = w.family === 'blade' && game.now - c.lastEnd <= COMBO_WINDOW && c.combo < 2 ? c.combo + 1 : 0;
    c.combo = combo;
    const impact = isWeapon ? impactTime(w, combo) : ctrl.impact;
    const dur = isWeapon ? swingPeriod(w, combo) : ctrl.dur;
    const charging = isWeapon && w.family === 'mallet' && (game.input.down('use') || game.input.pointer.down);
    if (isWeapon) {
      ctrl.impact = impact; ctrl.dur = dur; ctrl.item = null;
      if (charging) ctrl.charging = true;
    }
    c.cs = { item: w.item, fam: w.family, t: 0, impact, dur, combo, ang: aimAngle(game, e, ctrl), charge: 0, charging, sent: false, chargeT: 0, own: true, tool: !isWeapon };
    if (isWeapon) (e.local as { cswing?: DrawSwing }).cswing = c.cs;
  }
  // unarmed jab at a monster right in front (empty hands otherwise interact)
  if (!c.cs && !p.held && game.input.pressed('use') && !blocked(game) && !p.locked) {
    const ang = FACING_ANGLE[e.facing];
    const target = game.world.map(e.mapId).entities.find((m) => m.kind === 'monster' && !HIDDEN_ST.has(String(m.data.st))
      && swingHits('fist', COMBAT.unarmed.reach + 6, 0, e.x, e.y - 6, ang, bodyOf(m).x, bodyOf(m).y, radiusOf(m)));
    if (target) {
      game.input.consume('use');
      const w = resolveWeapon(null);
      c.cs = { item: null, fam: 'fist', t: 0, impact: FEEL.fist.impact, dur: swingPeriod(w), combo: 0, ang, charge: 0, charging: false, sent: false, chargeT: 0, own: true, tool: false };
      (e.local as { cswing?: DrawSwing }).cswing = c.cs;
      sfx(game, 'weapon.fist', { local: true, vary: 0.1, volume: 0.6 });
    }
  }
  const cs = c.cs;
  if (!cs) return;
  if (ctrl && ctrl === c.ctrlSwing) {
    cs.charging = !!ctrl.charging;
    if (cs.charging) {
      cs.chargeT += dt;
      cs.charge = Math.min(1, cs.chargeT / MALLET_CHARGE_TIME);
      // mallet fully wound (tools have their own per-level charge cues in the player controller)
      if (!cs.tool && cs.charge >= 1 && cs.chargeT - dt < MALLET_CHARGE_TIME) { sfx(game, 'tool.charge.full', { local: true, volume: 0.8 }); fx(game)?.emit('sparkle', e.x, e.y - 22, { count: 4, local: true, mapId: e.mapId }); }
      cs.t = 0;
    } else cs.t = ctrl.t;
    if (!cs.tool) cs.dur = Math.max(cs.dur, ctrl.dur);
  } else cs.t += dt;
  if (!cs.sent && !cs.charging && cs.t >= cs.impact) {
    cs.sent = true;
    impactLocal(rt, e, cs);
    deps.swing({ ang: cs.ang, combo: cs.combo, charge: cs.charge, x: e.x, y: e.y, item: cs.item }).then((r) => {
      if (r.hits.length && c.realNow - c.predictedAt > 0.3) juice(rt, cs.fam, r.hits.some((h) => h.crit), r.hits.some((h) => h.kill));
    }, () => { /* refused quietly */ });
  }
  if (cs.t >= cs.dur + (cs.tool ? 0 : 0.12)) {
    c.lastEnd = game.now;
    c.cs = null;
    if ((e.local as { cswing?: DrawSwing }).cswing === cs) delete (e.local as { cswing?: DrawSwing }).cswing;
  }
}

/** Aim: toward the mouse/tap point when it is roughly in front, else straight along the facing. */
function aimAngle(game: Game, e: Entity, ctrl: CtrlSwing): number {
  const face = FACING_ANGLE[ctrl.dir ?? e.facing];
  const pt = ctrl.point ?? (game.input.mode === 'kbm' && game.input.pointer.present ? game.input.pointer.world : null);
  if (!pt) return face;
  const dx = pt.x - e.x, dy = pt.y - (e.y - 6);
  if (Math.hypot(dx, dy) < 6) return face;
  const a = Math.atan2(dy, dx);
  const d = angDiff(a, face);
  return Math.abs(d) <= Math.PI / 3 ? a : face + Math.sign(d) * (Math.PI / 3);
}

/** Impact-frame cosmetics on the swinging client + predicted hit juice. */
function impactLocal(rt: Runtime, e: Entity, cs: DrawSwing): void {
  const game = rt.game;
  const c = rt.client;
  const f = FEEL[cs.fam as keyof typeof FEEL] ?? FEEL.fist;
  const reach = resolveWeapon(cs.item ? game.content.items.find(cs.item) : undefined).reach;
  if (cs.fam === 'mallet') {
    const x = e.x + Math.cos(cs.ang) * reach * 0.55, y = e.y + Math.sin(cs.ang) * reach * 0.55;
    fx(game)?.emit('stone', x, y, { count: 6 + Math.round(cs.charge * 6), local: true, mapId: e.mapId });
    fx(game)?.emit('dust', x, y, { count: 5, local: true, mapId: e.mapId });
    fx(game)?.shake(0.8 + cs.charge * 1.4, 0.16);
    sfx(game, 'combat.slam', { local: true, pitch: 1 - cs.charge * 0.2 });
  } else if (cs.fam === 'staff') {
    fx(game)?.emit('dust', e.x + Math.cos(cs.ang) * reach, e.y - 4 + Math.sin(cs.ang) * reach, { count: 3, local: true, mapId: e.mapId, scale: 0.6 });
  }
  // prediction: a visible monster inside the hit shape → freeze now (authority decides the damage)
  const predicted = game.world.map(e.mapId).entities.some((m) => m.kind === 'monster' && !HIDDEN_ST.has(String(m.data.st))
    && swingHits(cs.fam, reach, cs.charge, e.x, e.y - 6, cs.ang, bodyOf(m).x, bodyOf(m).y, radiusOf(m)));
  if (predicted) { c.predictedAt = c.realNow; juice(rt, cs.fam, false, false); }
  void f;
}

function juice(rt: Runtime, fam: string, crit: boolean, kill: boolean): void {
  const game = rt.game;
  const f = FEEL[fam as keyof typeof FEEL] ?? FEEL.fist;
  const ms = Math.min(140, f.hitstop + (crit ? 30 : 0) + (kill ? 35 : 0));
  try { kernelOf(game)?.hitstop(ms); } catch { /* optional */ }
  try { fx(game)?.hitstop(ms); } catch { /* optional */ }
  fx(game)?.shake(f.shake + (crit ? 0.8 : 0) + (kill ? 0.6 : 0), 0.12);
  game.input.vibrate(crit ? 25 : 12);
}

// ------------------------------------------------------------------ dodge
const AXIS: Record<string, Dir> = { '1,0': 'right', '-1,0': 'left', '0,1': 'down', '0,-1': 'up' };

function stepDodge(rt: Runtime, deps: LocalDeps, dt: number, e: Entity): void {
  const game = rt.game;
  const c = rt.client;
  const p = game.player;
  c.dodgeCd = Math.max(0, c.dodgeCd - dt);
  // double-tap detection on the movement vector
  const mv = game.input.move();
  const len = Math.hypot(mv.x, mv.y);
  let dir: string | null = null;
  if (len > 0.6) dir = AXIS[Math.abs(mv.x) > Math.abs(mv.y) ? `${Math.sign(mv.x)},0` : `0,${Math.sign(mv.y)}`] ?? null;
  if (dir !== c.tapDir) {
    if (dir && dir === c.lastDir && c.realNow - c.lastRelease < 0.24 && game.input.mode !== 'touch') c.wantDodge = true;
    if (!dir && c.tapDir) { c.lastDir = c.tapDir; c.lastRelease = c.realNow; }
    c.tapDir = dir;
  }
  // A bound `dodge` input action (kernel input v2: key/pad button) dodges at once when the kernel has it.
  try { if ((game.input as unknown as { pressed(a: string): boolean }).pressed('dodge')) c.wantDodge = true; } catch { /* older input: double-tap only */ }
  if (c.dodge) {
    const d = c.dodge;
    const k0 = Math.min(1, d.t / d.dur);
    d.t += dt;
    const k1 = Math.min(1, d.t / d.dur);
    const ease = (k: number) => 1 - (1 - k) * (1 - k);
    const step = (ease(k1) - ease(k0)) * d.dist;
    game.world.move(e, d.dx * step, d.dy * step);
    d.dustT -= dt;
    if (d.dustT <= 0) { d.dustT = 0.035; fx(game)?.emit('dust', e.x, e.y, { count: 2, local: true, mapId: e.mapId, scale: 0.7 }); }
    if (k1 >= 1) { c.dodge = null; p.unlock('combat.dodge'); }
    return;
  }
  if (!c.wantDodge) return;
  c.wantDodge = false;
  if (c.dodgeCd > 0 || blocked(game) || p.asleep || p.health <= 0) return;
  if (c.cs && !c.cs.sent) return;
  let status;
  try { status = rt.status.local.value; } catch { status = null; }
  if (status?.drowsy) { fx(game)?.emit('zzz', e.x, e.y - 24, { local: true, mapId: e.mapId }); return; }
  const light = effectsOf(game, p).has('dodge_light');
  if (!light && p.energy < COMBAT.dodge.energy) { try { game.ui.toast('Too tired to dodge.', { kind: 'info' }); } catch { /* no ui */ } return; }
  let dx = mv.x, dy = mv.y;
  if (Math.hypot(dx, dy) < 0.3) { const v = DIR_VEC[e.facing]; dx = v.x; dy = v.y; }
  const l = Math.hypot(dx, dy) || 1;
  dx /= l; dy /= l;
  c.dodge = { t: 0, dx, dy, dist: COMBAT.dodge.distance * (light ? 1.25 : 1), dur: COMBAT.dodge.duration, dustT: 0 };
  c.dodgeCd = COMBAT.dodge.cooldown + COMBAT.dodge.duration;
  p.lock('combat.dodge');
  (e.local as { cblink?: number }).cblink = COMBAT.dodge.iframes;
  sfx(game, 'player.dodge', { local: true, vary: 0.1 });
  game.input.vibrate(10);
  deps.dodge({ dx, dy }).catch(() => { /* refused: tired */ });
}

/** Ask for a dodge (touch button, scripts). */
export function requestDodge(rt: Runtime): void { rt.client.wantDodge = true; }

// ------------------------------------------------------------------ knockback & pulls
function stepPush(rt: Runtime, dt: number, e: Entity): void {
  const c = rt.client;
  const game = rt.game;
  if (c.kb) {
    const k = Math.max(0, c.kb.t / COMBAT.knockbackTime);
    game.world.move(e, c.kb.vx * k * dt, c.kb.vy * k * dt);
    c.kb.t -= dt;
    if (c.kb.t <= 0) c.kb = null;
  }
  if (c.pull) {
    c.pull.t += dt;
    const k = Math.min(1, c.pull.t / 0.25);
    const tx = c.pull.sx + (c.pull.x - c.pull.sx) * k, ty = c.pull.sy + (c.pull.y - c.pull.sy) * k;
    game.world.move(e, tx - e.x, ty - e.y);
    if (k >= 1) { c.pull = null; game.player.unlock('combat.pull'); }
  }
}

// ------------------------------------------------------------------ signal reactions (every client)
export function onFxMsg(rt: Runtime, msg: FxMsg): void {
  const game = rt.game;
  const c = rt.client;
  let localId = '';
  try { localId = game.net.localId; } catch { localId = ''; }
  const me = (() => { try { return game.player; } catch { return null; } })();
  const avatar = (pid: string) => game.players.get(pid)?.entity;
  switch (msg.k) {
    case 'hurt': {
      const e = avatar(msg.pid);
      if (!e) return;
      (e.local as { cblink?: number }).cblink = msg.inv;
      fx(game)?.text(`-${msg.dmg}`, e.x, e.y - 30, { color: [1, 0.42, 0.36, 1], local: true, mapId: e.mapId, rise: 14 });
      if (msg.pid === localId && me) {
        if (msg.kx || msg.ky) c.kb = { vx: (msg.kx / COMBAT.knockbackTime) * 2, vy: (msg.ky / COMBAT.knockbackTime) * 2, t: COMBAT.knockbackTime };
        if (msg.kx || msg.ky) {
          c.hurtFlash = 0.25;
          fx(game)?.shake(1.6, 0.18);
          game.input.vibrate(35);
          sfx(game, 'player.hurt', { local: true, vary: 0.08 });
        }
      }
      return;
    }
    case 'pull': {
      if (msg.pid !== localId || !me) return;
      const e = me.entity;
      c.pull = { x: msg.x, y: msg.y, t: 0, sx: e.x, sy: e.y };
      me.lock('combat.pull');
      sfx(game, 'combat.hook', { local: true });
      return;
    }
    case 'hitfx':
      if (msg.pid === localId && c.realNow - c.predictedAt > 0.3) juice(rt, msg.fam, msg.crit, msg.kill);
      else if (msg.pid === localId && msg.kill) fx(game)?.shake(0.6, 0.1);
      return;
    case 'swing': {
      const e = avatar(msg.pid);
      if (!e || msg.pid === localId) return;
      const def = msg.item ? game.content.items.find(msg.item) : undefined;
      const w = resolveWeapon(def);
      const impact = impactTime(w, msg.combo);
      if (msg.fam === 'tool') return;
      (e.local as { cswing?: DrawSwing }).cswing = { item: msg.item, fam: msg.fam, t: impact * 0.5, impact, dur: swingPeriod(w, msg.combo), combo: msg.combo, ang: msg.ang, charge: msg.charge, charging: false };
      return;
    }
    case 'ember':
      fx(game)?.emit('ember', msg.x, msg.y - 8, { count: 18, local: true });
      fx(game)?.flash([1, 0.6, 0.25, 0.35], 0.3);
      return;
    case 'intro': {
      c.banner = { title: msg.name, sub: msg.echo ? 'an echo stirs' : 'guardian of the Stair', t: 0, life: 3.2 };
      c.letterboxUntil = c.realNow + 2.6;
      try { void game.camera.panTo(msg.x, msg.y - 12, 0.7); c.cameraBack = c.realNow + 2.1; } catch { /* optional */ }
      sfx(game, 'boss.intro', { local: true, volume: 0.8 });
      return;
    }
    case 'phase':
      c.banner = { title: msg.name, sub: 'grows fierce', t: 0, life: 1.8 };
      fx(game)?.shake(2.2, 0.35);
      fx(game)?.flash([1, 1, 1, 0.25], 0.2);
      return;
    case 'victory': {
      c.banner = { title: msg.name, sub: msg.calm ? 'is calmed' : msg.echo ? 'echo fades' : 'is defeated', t: 0, life: 4 };
      const k = kernelOf(game);
      if (k) { k.timeScale = 0.3; c.slowUntil = c.realNow + 1.0; }
      fx(game)?.flash([1, 0.86, 0.5, 0.45], 0.9);
      fx(game)?.emit('sparkle', msg.x, msg.y - 12, { count: 30, local: true });
      fx(game)?.emit('poof', msg.x, msg.y - 8, { count: 20, local: true, scale: 1.6 });
      sfx(game, 'combat.victory', { local: true });
      return;
    }
    case 'dim':
      c.dimUntil = c.realNow + msg.s;
      return;
    default: break;
  }
}
