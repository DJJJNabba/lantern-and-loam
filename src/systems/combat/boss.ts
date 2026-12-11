/**
 * Boss runner (`ai: 'boss'`): dormant → intro → cycle the three BOSS_SCRIPTS attacks (windup → active → recover,
 * per-attack cooldowns) → phase 2 at `phaseAt` → defeat (or calm). Each boss's attacks are implemented below.
 */
import { BOSS_SCRIPTS, type BossAttack, type BossScript } from '@/content/monsters/depths_bosses';
import type { IPlayer } from '@/core/player';
import { TILE } from '@/core/types';
import { DEG, isFreeTile, lineOfSight } from './geom';
import { spawnProj, spawnZone } from './hazards';
import {
  type Brain, type Mon, distTo, findTarget, lanternLit, moveBy, setState, startWindup, steer, str, strikeCircle, strikeSector,
  strikeSegment, targetPlayer,
} from './monster';
import { fightersOn, monstersOn, sfx } from './runtime';

interface BossImpl {
  /** Positioning between attacks. */
  move(m: Mon, dt: number, tgt: IPlayer | null): void;
  /** Start the telegraph of an attack (must call startWindup). */
  windup(m: Mon, a: BossAttack, tgt: IPlayer | null): void;
  /** While the attack is live (`t` = seconds into the active window). Return a length to override `a.active`. */
  active(m: Mon, a: BossAttack, t: number, dt: number): void;
  activeLen?(m: Mon, a: BossAttack): number;
  recover?(m: Mon, a: BossAttack, t: number, dt: number): void;
  can?(m: Mon, a: BossAttack): boolean;
  hidden?(m: Mon): boolean;
  phase2?(m: Mon): void;
  /** Always (after intro). */
  tick?(m: Mon, dt: number): void;
}

const B = (m: Mon) => m.ai.boss!;
const ex = (m: Mon) => B(m).extra;
const body = (m: Mon) => ({ x: m.e.x, y: m.e.y - m.e.h / 2 });
const angTo = (m: Mon, t: IPlayer | null) => (t ? Math.atan2(t.entity.y - 6 - body(m).y, t.entity.x - m.e.x) : Math.PI / 2);
const phase2 = (m: Mon) => B(m).phase >= 2;

export function scriptOf(m: Mon): BossScript | undefined { return BOSS_SCRIPTS[str(m.p, 'script', m.def.id)]; }

/** A free point at distance r from (x, y), for adds and hazards. */
function freePoint(m: Mon, x: number, y: number, r: number): { x: number; y: number } {
  const rng = m.rt.game.rng;
  for (let i = 0; i < 10; i++) {
    const a = rng.range(0, Math.PI * 2), d = rng.range(r * 0.6, r);
    const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
    if (isFreeTile(m.map, Math.floor(px / TILE), Math.floor((py - 1) / TILE))) return { x: px, y: py };
  }
  return { x, y };
}

function approach(m: Mon, tgt: IPlayer | null, dt: number, keep: number, speedMul = 1): void {
  if (!tgt) { if (distTo(m, m.ai.home.x, m.ai.home.y) > 8) steer(m, m.ai.home.x, m.ai.home.y, m.def.speed * 0.6, dt); return; }
  if (distTo(m, tgt.entity.x, tgt.entity.y) > keep) steer(m, tgt.entity.x, tgt.entity.y, m.def.speed * speedMul, dt);
  m.e.facing = tgt.entity.x < m.e.x ? 'left' : 'right';
}

function adds(m: Mon): number {
  const ids = new Set(B(m).adds);
  return monstersOn(m.rt.game, m.e.mapId).filter((e) => ids.has(e.id)).length;
}
function spawnAdd(m: Mon, id: string, x: number, y: number): void {
  const e = m.rt.spawnMonster?.(m.e.mapId, id, x, y, { awake: true });
  if (e) B(m).adds.push(e.id);
}

/** Line of telegraphed strike zones (spines, drips). */
function zoneLine(m: Mon, x: number, y: number, ang: number, n: number, step: number, t: number, every: number, r: number, mult = 1): void {
  for (let i = 0; i < n; i++) {
    const at = i * every;
    if (t >= at && t - m.rt.dtLast < at) spawnZone(m.rt, m.e.mapId, x + Math.cos(ang) * step * (i + 1), y + Math.sin(ang) * step * (i + 1),
      { z: 'strike', r, act: 0.2, dmg: m.def.damage * m.dmgMult * mult, src: m.def.id });
  }
}
const at = (m: Mon, t: number, mark: number) => t >= mark && t - m.rt.dtLast < mark;

const IMPLS: Record<string, BossImpl> = {
  // ------------------------------------------------------------------ The Brine Crock
  brine_crock: {
    move(m, dt, tgt) { approach(m, tgt, dt, 36); },
    windup(m, a, tgt) {
      const b = body(m);
      if (a.id === 'lid_slam') { const x = tgt?.entity.x ?? m.e.x, y = tgt?.entity.y ?? m.e.y; startWindup(m, a.windup, { mk: 'circle', x, y: y - 3, r: 40 }); }
      else if (a.id === 'brine_spray') { const ang = angTo(m, tgt); startWindup(m, a.windup, { mk: 'cone', x: b.x, y: b.y, ang, r: 64, arc: phase2(m) ? 150 : 60 }); }
      else startWindup(m, a.windup, { mk: 'ring', x: b.x, y: b.y, r: 30 });
    },
    active(m, a, t, dt) {
      const L = m.ai.lock;
      if (a.id === 'lid_slam') {
        if (t === 0 || at(m, t, 0)) { moveBy(m, L.x - m.e.x, L.y - m.e.y); }
        strikeCircle(m, L.x, L.y - 3, 40, 1, 32);
      } else if (a.id === 'brine_spray') {
        const sweep = phase2(m) ? (t / a.active - 0.5) * 90 * DEG : 0;
        const ang = L.ang + sweep;
        const b = body(m);
        if (Math.floor(t / 0.3) !== Math.floor((t - dt) / 0.3)) m.ai.hitSet = [];
        strikeSector(m, b.x, b.y, ang, 30 * DEG, 64);
        ex(m).spray = (ex(m).spray ?? 0) + dt;
        if (ex(m).spray > 0.25) {
          ex(m).spray = 0;
          const d = m.rt.game.rng.range(24, 60), aa = ang + m.rt.game.rng.range(-0.4, 0.4);
          spawnZone(m.rt, m.e.mapId, b.x + Math.cos(aa) * d, b.y + Math.sin(aa) * d + 6, { z: 'brine', r: 10, act: 5, v: 0.55 });
        }
        m.ai.lock.d = ang;
      } else if (at(m, t, 0) || t === 0) {
        const rng = m.rt.game.rng;
        if (rng.chance(0.5)) { const p = freePoint(m, m.ai.home.x, m.ai.home.y, 90); spawnAdd(m, 'jar_mimic', p.x, p.y); }
        else for (let i = 0; i < 2; i++) { const p = freePoint(m, m.ai.home.x, m.ai.home.y, 90); spawnAdd(m, 'mossling', p.x, p.y); }
        sfx(m.rt.game, 'chest.open', { x: m.e.x, y: m.e.y, mapId: m.e.mapId, pitch: 0.7 });
      }
    },
    recover(m, a, t) {
      if (a.id !== 'lid_slam' || !phase2(m)) return;
      // double slam: a second marked slam 0.6 s after the first
      if (at(m, t, 0) || t === 0) {
        const tgt = targetPlayer(m) ?? findTarget(m);
        const x = tgt?.entity.x ?? m.e.x, y = tgt?.entity.y ?? m.e.y;
        m.ai.lock = { x, y, ang: 0, d: 0 };
        m.ai.hitSet = [];
        m.rt.game.world.patchEntity(m.e, { mk: 'circle', tx: Math.round(x), ty: Math.round(y - 3), mr: 40, wu: 0.6, mq: ((m.e.data.mq as number) ?? 0) + 1 });
        ex(m).slam2 = 1;
      }
      if (ex(m).slam2 && t >= 0.6) {
        ex(m).slam2 = 0;
        moveBy(m, m.ai.lock.x - m.e.x, m.ai.lock.y - m.e.y);
        m.ai.lastStrikeWindup = 0.6;
        strikeCircle(m, m.ai.lock.x, m.ai.lock.y - 3, 40, 1, 32);
        m.rt.game.world.patchEntity(m.e, { mk: undefined, slam: ((m.e.data.slam as number) ?? 0) + 1 });
      }
    },
    can(m, a) { return a.id !== 'call_the_jars' || adds(m) < 3; },
  },

  // ------------------------------------------------------------------ Old Gutterwhisker
  old_gutterwhisker: {
    move(m, dt, tgt) {
      if (phase2(m)) { approach(m, tgt, dt, 40, 70 / m.def.speed); return; }
      if (tgt && distTo(m, m.ai.home.x, m.ai.home.y) < 64) approach(m, tgt, dt, 44, 0.6);
      else steer(m, m.ai.home.x, m.ai.home.y, m.def.speed * 0.6, dt);
    },
    windup(m, a, tgt) {
      const b = body(m), ang = angTo(m, tgt);
      if (a.id === 'whisker_sweep') startWindup(m, a.windup, { mk: 'arc', x: b.x, y: b.y, ang, r: 56, arc: 180 });
      else if (a.id === 'spit_volley') startWindup(m, a.windup, { mk: 'fan', x: b.x, y: b.y, ang, r: 96, arc: 3 });
      else { const x = tgt?.entity.x ?? m.e.x, y = tgt?.entity.y ?? m.e.y; startWindup(m, a.windup, { mk: 'circle', x, y: y - 3, r: 48 }); }
    },
    active(m, a, t) {
      const L = m.ai.lock, b = body(m);
      if (a.id === 'whisker_sweep') strikeSector(m, b.x, b.y, L.ang, 90 * DEG, 56);
      else if (a.id === 'spit_volley') {
        for (let i = 0; i < 3; i++) if (at(m, t, i * 0.25) || (i === 0 && t === 0)) {
          const aa = L.ang + (i - 1) * 20 * DEG;
          spawnProj(m.rt, m.e.mapId, b.x, b.y + 2, { p: 'water_bead', vx: Math.cos(aa) * 120, vy: Math.sin(aa) * 120, dmg: m.def.damage * m.dmgMult * 0.8, src: m.def.id, life: 1.2, burst: 'puddle' });
        }
      } else {
        if (t === 0 || at(m, t, 0)) moveBy(m, L.x - m.e.x, L.y - m.e.y);
        strikeCircle(m, L.x, L.y - 3, 48, 1.1, 36);
      }
    },
    tick(m, dt) {
      if (!phase2(m)) return;
      ex(m).drip = (ex(m).drip ?? 2) - dt;
      if (ex(m).drip <= 0) {
        ex(m).drip = 2.5;
        for (const p of fightersOn(m.rt.game, m.e.mapId)) {
          const q = freePoint(m, p.entity.x, p.entity.y, 24);
          spawnZone(m.rt, m.e.mapId, q.x, q.y, { z: 'strike', r: 13, warn: 0.8, act: 0.2, dmg: m.def.damage * m.dmgMult * 0.7, src: 'dripstone' });
        }
      }
    },
  },

  // ------------------------------------------------------------------ The Unlit Keeper
  unlit_keeper: {
    move(m, dt, tgt) { approach(m, tgt, dt, 40); },
    windup(m, a, tgt) {
      const b = body(m), ang = angTo(m, tgt);
      if (a.id === 'pole_sweep') startWindup(m, a.windup, { mk: 'arc', x: b.x, y: b.y, ang, r: 56, arc: 270 });
      else if (a.id === 'hook_pull') startWindup(m, a.windup, { mk: 'line', x: b.x, y: b.y, ang, r: 96 });
      else { startWindup(m, a.windup, { mk: 'ring', x: b.x, y: b.y, r: 80 }); m.rt.sendFx({ k: 'dim', s: a.windup + 0.6 }, { map: m.e.mapId }); }
    },
    active(m, a, t) {
      const L = m.ai.lock, b = body(m);
      if (a.id === 'pole_sweep') strikeSector(m, b.x, b.y, L.ang, 135 * DEG, 56);
      else if (a.id === 'hook_pull') {
        if (t > 0 && !at(m, t, 0)) return;
        const ax = b.x, ay = b.y, bx = b.x + Math.cos(L.ang) * 96, by = b.y + Math.sin(L.ang) * 96;
        for (const p of fightersOn(m.rt.game, m.e.mapId)) {
          const pb = { x: p.entity.x, y: p.entity.y - 6 };
          const vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy;
          const k = Math.max(0, Math.min(1, ((pb.x - ax) * vx + (pb.y - ay) * vy) / l2));
          if (Math.hypot(ax + vx * k - pb.x, ay + vy * k - pb.y) > 9) continue;
          const fx = b.x + Math.cos(L.ang) * 22, fy = m.e.y + Math.sin(L.ang) * 22;
          m.rt.sendFx({ k: 'pull', pid: p.id, x: fx, y: fy }, { map: m.e.mapId });
          ex(m).kick = 1;
          m.ai.lock = { x: fx, y: fy - 6, ang: L.ang, d: 0 };
          m.rt.game.world.patchEntity(m.e, { mk: 'circle', tx: Math.round(fx), ty: Math.round(fy - 6), mr: 22, wu: 0.5, mq: ((m.e.data.mq as number) ?? 0) + 1 });
        }
      } else if (t === 0 || at(m, t, 0)) {
        for (const o of m.map.objectsOf('vault_lantern')) if (lanternLit(m.rt, o.state)) m.map.patchObject(o, { lit: false, litUntil: 0 });
        for (let i = 0; i < 2; i++) { const p = freePoint(m, m.e.x, m.e.y, 64); spawnAdd(m, 'gloom_wisp', p.x, p.y); }
      }
    },
    recover(m, a, t) {
      const b = body(m);
      if (a.id === 'pole_sweep' && phase2(m)) {
        if (t === 0 || at(m, t, 0)) {
          const ang = angTo(m, targetPlayer(m));
          m.ai.lock.ang = ang; m.ai.hitSet = [];
          m.rt.game.world.patchEntity(m.e, { mk: 'arc', tx: Math.round(b.x), ty: Math.round(b.y), ang: Math.round(ang * 100) / 100, mr: 56, arc: 270, wu: 0.5, mq: ((m.e.data.mq as number) ?? 0) + 1 });
        }
        if (t >= 0.5 && t < 0.85) { m.ai.lastStrikeWindup = 0.5; strikeSector(m, b.x, b.y, m.ai.lock.ang, 135 * DEG, 56); }
        if (at(m, t, 0.85)) m.rt.game.world.patchEntity(m.e, { mk: undefined });
      }
      if (a.id === 'hook_pull' && ex(m).kick && t >= 0.5) {
        ex(m).kick = 0;
        m.ai.hitSet = [];
        m.ai.lastStrikeWindup = 0.5;
        strikeCircle(m, m.ai.lock.x, m.ai.lock.y, 22, 1, 40);
        m.rt.game.world.patchEntity(m.e, { mk: undefined });
      }
    },
    can(m, a) { return a.id !== 'great_douse' || adds(m) < 3; },
    tick(m, dt) {
      if (!phase2(m)) return;
      ex(m).flames = (ex(m).flames ?? 3) - dt;
      if (ex(m).flames <= 0) {
        ex(m).flames = 6;
        const b = body(m);
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + 0.4;
          spawnProj(m.rt, m.e.mapId, b.x + Math.cos(a) * 10, b.y - 6 + Math.sin(a) * 10,
            { p: 'homing_flame', vx: Math.cos(a) * 30, vy: Math.sin(a) * 30, dmg: m.def.damage * m.dmgMult * 0.6, src: m.def.id, life: 6, home: { turn: 1.4, speed: 36 } });
        }
      }
    },
  },

  // ------------------------------------------------------------------ The Fogwright
  fogwright: {
    move(m, dt, tgt) { if (tgt && distTo(m, m.ai.home.x, m.ai.home.y) < 80) approach(m, tgt, dt, 48); else steer(m, m.ai.home.x, m.ai.home.y, m.def.speed, dt); },
    windup(m, a, tgt) {
      const b = body(m), ang = angTo(m, tgt);
      if (a.id === 'fog_breath') startWindup(m, a.windup, { mk: 'cone', x: b.x, y: b.y, ang, r: 120, arc: 120 });
      else if (a.id === 'glass_spines') startWindup(m, a.windup, phase2(m) ? { mk: 'fan', x: b.x, y: b.y, ang, r: 92, arc: 3 } : { mk: 'line', x: b.x, y: b.y, ang, r: 92 });
      else startWindup(m, a.windup, { mk: 'ring', x: b.x, y: b.y, r: 28 });
    },
    active(m, a, t, dt) {
      const L = m.ai.lock, b = body(m);
      if (a.id === 'fog_breath') {
        if (t === 0 || at(m, t, 0)) for (let i = 1; i <= 2; i++) spawnZone(m.rt, m.e.mapId, b.x + Math.cos(L.ang) * 48 * i, b.y + Math.sin(L.ang) * 48 * i, { z: 'fog', r: 44, act: a.active });
      } else if (a.id === 'glass_spines') {
        const lines = phase2(m) ? [-25 * DEG, 0, 25 * DEG] : [0];
        for (const off of lines) zoneLine(m, b.x, m.e.y - 2, L.ang + off, 5, 17, t === 0 ? 0 : t, 0.15, 9, 0.9);
      } else {
        const v = (ex(m).spinV ??= 1);
        if (v === 1 || t === 0) { ex(m).vx = Math.cos(L.ang) * 110; ex(m).vy = Math.sin(L.ang) * 110; ex(m).spinV = 2; }
        const px = m.e.x, py = m.e.y;
        const moved = m.rt.game.world.move(m.e, ex(m).vx * dt, ex(m).vy * dt, { ignoreEntities: true });
        if (Math.abs(moved.x) < Math.abs(ex(m).vx * dt) * 0.5) ex(m).vx = -ex(m).vx;
        if (Math.abs(moved.y) < Math.abs(ex(m).vy * dt) * 0.5) ex(m).vy = -ex(m).vy;
        if (Math.floor(t / 0.8) !== Math.floor((t - dt) / 0.8)) m.ai.hitSet = [];
        strikeSegment(m, px, py - 10, m.e.x, m.e.y - 10, 16);
      }
    },
    recover(m, a) { if (a.id === 'shell_spin') ex(m).spinV = 1; },
    phase2(m) { for (let i = 0; i < 2; i++) { const p = freePoint(m, m.e.x, m.e.y, 48); spawnAdd(m, 'prism_mite', p.x, p.y); } },
  },

  // ------------------------------------------------------------------ Old Kilnback
  old_kilnback: {
    move(m, dt, tgt) { approach(m, tgt, dt, 44); },
    windup(m, a, tgt) {
      const b = body(m), ang = angTo(m, tgt);
      if (a.id === 'kiln_belch') startWindup(m, a.windup, { mk: 'ring', x: b.x, y: b.y - 14, r: 12 });
      else if (a.id === 'stomp_quake') {
        startWindup(m, a.windup, { mk: 'circle', x: m.e.x, y: m.e.y - 4, r: 72 });
        const h = m.ai.home;
        for (const [dx, dy] of [[-88, -56], [88, -56], [-88, 56], [88, 56]]) {
          spawnZone(m.rt, m.e.mapId, h.x + dx, h.y + dy, { z: 'vent', r: 18, warn: a.windup, act: 0.3, dmg: m.def.damage * m.dmgMult * 0.6, src: 'vent', knock: 32 });
        }
      } else startWindup(m, a.windup, { mk: 'line', x: b.x, y: b.y, ang, r: 200 });
    },
    active(m, a, t, dt) {
      const L = m.ai.lock;
      if (a.id === 'kiln_belch') {
        for (let i = 0; i < 5; i++) if (at(m, t, i * 0.24) || (i === 0 && t === 0)) {
          const ps = fightersOn(m.rt.game, m.e.mapId);
          const p = ps.length ? ps[i % ps.length] : null;
          const q = freePoint(m, p?.entity.x ?? m.e.x, p?.entity.y ?? m.e.y, 40);
          spawnProj(m.rt, m.e.mapId, m.e.x, m.e.y - 20, { p: 'coal', dmg: m.def.damage * m.dmgMult * 0.6, src: m.def.id, arc: { tx: q.x, ty: q.y, T: 0.6, puddle: 3, r: 12 } });
        }
      } else if (a.id === 'stomp_quake') strikeCircle(m, m.e.x, m.e.y - 4, 72, 1, 48);
      else {
        if (ex(m).slid) return;
        const px = m.e.x, py = m.e.y;
        const blocked = moveBy(m, Math.cos(L.ang) * 160 * dt, Math.sin(L.ang) * 160 * dt);
        strikeSegment(m, px, py - 12, m.e.x, m.e.y - 12, 16);
        if (phase2(m)) { ex(m).trail = (ex(m).trail ?? 0) + Math.hypot(m.e.x - px, m.e.y - py); if (ex(m).trail > 14) { ex(m).trail = 0; spawnZone(m.rt, m.e.mapId, m.e.x, m.e.y - 2, { z: 'embers', r: 9, act: 3, v: 2 }); } }
        if (blocked) {
          ex(m).slid = 1;
          sfx(m.rt.game, 'tool.pick.break', { x: m.e.x, y: m.e.y, mapId: m.e.mapId, pitch: 0.5 });
          for (const p of fightersOn(m.rt.game, m.e.mapId)) for (let i = 0; i < 2; i++) {
            const q = freePoint(m, p.entity.x, p.entity.y, 40);
            spawnZone(m.rt, m.e.mapId, q.x, q.y, { z: 'strike', r: 12, warn: 0.8, act: 0.2, dmg: m.def.damage * m.dmgMult * 0.6, src: 'rock' });
          }
        }
      }
    },
    recover(m, a) { if (a.id === 'shell_slide') ex(m).slid = 0; },
    phase2(m) { m.dmgMult *= 1.2; m.rt.game.world.patchEntity(m.e, { dm: m.dmgMult }); },
  },

  // ------------------------------------------------------------------ The Delving Dream
  delving_dream: {
    move(m, dt, tgt) {
      if (!tgt) { steer(m, m.ai.home.x, m.ai.home.y, m.def.speed * 0.5, dt); return; }
      ex(m).orb = (ex(m).orb ?? 0) + dt * 0.6;
      steer(m, tgt.entity.x + Math.cos(ex(m).orb) * 64, tgt.entity.y + Math.sin(ex(m).orb) * 48, m.def.speed, dt);
      m.e.facing = tgt.entity.x < m.e.x ? 'left' : 'right';
    },
    windup(m, a, tgt) {
      const b = body(m), ang = angTo(m, tgt);
      if (a.id === 'burrow_dive') { const x = tgt?.entity.x ?? m.e.x, y = tgt?.entity.y ?? m.e.y; startWindup(m, a.windup, { mk: 'ripple', x, y: y - 3, r: 40 }); }
      else if (a.id === 'claw_rake') { ex(m).rake = 0; startWindup(m, a.windup, { mk: 'arc', x: b.x, y: b.y, ang: ang - 30 * DEG, r: 48, arc: 120 }); m.ai.lock.ang = ang - 30 * DEG; }
      else { startWindup(m, a.windup, { mk: 'ring', x: m.ai.home.x, y: m.ai.home.y, r: 24 }); m.rt.sendFx({ k: 'dim', s: a.windup + a.active }, { map: m.e.mapId }); }
    },
    activeLen(m, a) { return a.id === 'claw_rake' ? 1.6 : a.active; },
    active(m, a, t) {
      const L = m.ai.lock, b = body(m);
      if (a.id === 'burrow_dive') {
        if (t === 0 || at(m, t, 0)) moveBy(m, L.x - m.e.x, L.y + 3 - m.e.y);
        strikeCircle(m, L.x, L.y, 40, 1, 36);
      } else if (a.id === 'claw_rake') {
        // three rakes, left-right-left, each with its own 0.5 s paw raise
        const strikes = [0, 0.7, 1.4];
        const k = strikes.findIndex((s) => t >= s && t < s + 0.2);
        if (k >= 0) { if (k > 0) m.ai.lastStrikeWindup = 0.5; strikeSector(m, b.x, b.y, L.ang, 60 * DEG, 48); }
        for (const [i, s] of [[1, 0.2], [2, 0.9]] as const) if (at(m, t, s)) {
          const ang = angTo(m, targetPlayer(m)) + (i === 1 ? 30 : -30) * DEG;
          m.ai.lock.ang = ang; m.ai.hitSet = [];
          m.rt.game.world.patchEntity(m.e, { mk: 'arc', tx: Math.round(b.x), ty: Math.round(b.y), ang: Math.round(ang * 100) / 100, mr: 48, arc: 120, wu: 0.5, mq: ((m.e.data.mq as number) ?? 0) + 1 });
        }
      } else {
        for (const s of [0, 1, 2]) if (at(m, t, s) || (s === 0 && t === 0)) {
          spawnProj(m.rt, m.e.mapId, m.ai.home.x, m.ai.home.y, { p: 'moon_ring', dmg: m.def.damage * m.dmgMult * 0.7, src: m.def.id, ring: { g: 60, max: 170, gap: m.rt.game.rng.range(-Math.PI, Math.PI) } });
        }
      }
    },
    hidden(m) { return m.ai.st === 'windup' && B(m).atk === 'burrow_dive'; },
    phase2(m) {
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        spawnZone(m.rt, m.e.mapId, m.ai.home.x + Math.cos(a) * 96, m.ai.home.y + Math.sin(a) * 72, { z: 'votive', r: 8, act: 99999, v: 1 });
      }
    },
    tick(m, dt) {
      if (!phase2(m)) return;
      for (const z of m.map.entities) {
        if (z.kind !== 'combat.zone' || z.data.z !== 'votive') continue;
        const L = z.local as { relight?: number };
        if (z.data.v !== 1) { L.relight = (L.relight ?? 20) - dt; if (L.relight <= 0) { L.relight = 20; m.rt.game.world.patchEntity(z, { v: 1 }); } continue; }
        const touched = fightersOn(m.rt.game, m.e.mapId).some((p) => Math.hypot(p.entity.x - z.x, p.entity.y - z.y) < 12);
        if (touched && Math.hypot(m.e.x - z.x, m.e.y - z.y) < 64 && m.ai.st !== 'stun') {
          m.rt.game.world.patchEntity(z, { v: 0 });
          setState(m, 'stun', { mk: undefined });
          sfx(m.rt.game, 'lantern.light', { x: z.x, y: z.y, mapId: m.e.mapId });
        }
      }
    },
  },
};

export const bossBrain: Brain = {
  init(m) {
    m.ai.boss = { cds: {}, next: 0, atk: null, phase: Number(m.e.data.ph ?? 1), adds: [], extra: { gap: 0.8 } };
    const sc = scriptOf(m);
    if (sc) for (const a of sc.attacks) m.ai.boss.cds[a.id] = a.id === sc.attacks[0].id ? 0 : a.cooldown * 0.5;
    if (m.e.data.st !== 'dormant') setState(m, 'dormant');
  },
  hidden(m) {
    const st = m.ai.st;
    if (st === 'dormant' || st === 'intro' || st === 'phase') return true;
    const impl = IMPLS[scriptOf(m)?.id ?? ''];
    return !!impl?.hidden?.(m);
  },
  tick(m, dt) {
    const sc = scriptOf(m);
    const impl = sc ? IMPLS[sc.id] : undefined;
    if (!sc || !impl) return;
    const b = B(m), ai = m.ai;
    for (const k of Object.keys(b.cds)) b.cds[k] -= dt;
    switch (ai.st) {
      case 'dormant': {
        const near = fightersOn(m.rt.game, m.e.mapId).some((p) => distTo(m, p.entity.x, p.entity.y) < 150 && lineOfSight(m.map, m.e.x, m.e.y - 8, p.entity.x, p.entity.y - 6));
        if (near) {
          setState(m, 'intro');
          m.rt.sendFx({ k: 'intro', eid: m.e.id, id: m.def.id, name: m.def.name, x: m.e.x, y: m.e.y, echo: !!m.e.data.echo }, { map: m.e.mapId });
          sfx(m.rt.game, 'combat.boss', { x: m.e.x, y: m.e.y, mapId: m.e.mapId });
        }
        return;
      }
      case 'intro': if (ai.t >= 2.6) setState(m, 'idle'); return;
      case 'phase': if (ai.t >= 1.6) { b.extra.gap = 0.6; setState(m, 'idle'); } return;
      case 'stun': if (ai.t >= 3) { b.extra.gap = 0.5; setState(m, 'idle'); } return;
      default: break;
    }
    impl.tick?.(m, dt);
    const atk = sc.attacks.find((a) => a.id === b.atk) ?? null;
    switch (ai.st) {
      case 'windup':
        if (atk && ai.t >= ai.windupLen) { setState(m, 'active', { atk: atk.id }); impl.active(m, atk, 0, dt); }
        return;
      case 'active': {
        if (!atk) { setState(m, 'idle'); return; }
        impl.active(m, atk, ai.t, dt);
        if (ai.t >= (impl.activeLen?.(m, atk) ?? atk.active)) { setState(m, 'recover', { mk: undefined }); impl.recover?.(m, atk, 0, dt); }
        return;
      }
      case 'recover':
        if (atk) impl.recover?.(m, atk, ai.t, dt);
        if (!atk || ai.t >= atk.recover) {
          if (atk) b.cds[atk.id] = atk.cooldown;
          b.atk = null; b.extra.gap = 0.5;
          setState(m, 'idle', { atk: undefined, mk: undefined });
        }
        return;
      default: {
        const tgt = findTarget(m);
        impl.move(m, dt, tgt);
        b.extra.gap -= dt;
        if (b.extra.gap > 0 || !tgt) return;
        for (let i = 0; i < 3; i++) {
          const idx = (b.next + i) % 3;
          const a = sc.attacks[idx];
          if ((b.cds[a.id] ?? 0) > 0 || impl.can?.(m, a) === false) continue;
          b.atk = a.id; b.next = idx + 1;
          impl.windup(m, a, tgt);
          m.rt.game.world.patchEntity(m.e, { atk: a.id });
          return;
        }
      }
    }
  },
};

/** Phase change check after damage (authority). */
export function checkPhase(m: Mon): void {
  const sc = scriptOf(m);
  const b = m.ai.boss;
  if (!sc || !b || b.phase >= 2) return;
  if (Number(m.e.data.hp) > Number(m.e.data.mhp) * sc.phaseAt) return;
  b.phase = 2;
  b.atk = null;
  setState(m, 'phase', { ph: 2, mk: undefined, atk: undefined });
  m.rt.sendFx({ k: 'phase', eid: m.e.id, name: m.def.name }, { map: m.e.mapId });
  sfx(m.rt.game, 'combat.boss', { x: m.e.x, y: m.e.y, mapId: m.e.mapId, pitch: 1.2 });
  IMPLS[sc.id]?.phase2?.(m);
}

/** Boss-specific damage multiplier for a player hit (lit circles, the kiln door). */
export function bossHitMult(m: Mon, fromBack: boolean): number {
  const sc = scriptOf(m);
  if (!sc) return 1;
  if (sc.id === 'unlit_keeper') {
    for (const o of m.map.objectsOf('vault_lantern')) {
      if (!lanternLit(m.rt, o.state)) continue;
      const r = Number(m.rt.game.world.objectDef(o.type).props?.safeRadius ?? 80);
      if (Math.hypot(o.tx * TILE + 8 - m.e.x, o.ty * TILE + 8 - m.e.y) <= r) return 1.5;
    }
  }
  if (sc.id === 'old_kilnback' && phase2(m) && fromBack) return 2;
  return 1;
}

/** Remove the boss's adds gently (victory). */
export function dismissAdds(m: Mon): number[] { return m.ai.boss?.adds ?? []; }
