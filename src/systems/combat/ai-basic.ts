/**
 * Ground archetypes (depths.md §10.1): wander, chase, hop, charge. Each brain is a small state machine driven by
 * `Mon.ai.st`; every damaging step goes `windup` (≥ telegraph, replicated marker) → `attack` → `recover`.
 */
import { DEG, angDiff } from './geom';
import { spawnZone } from './hazards';
import {
  type Brain, type Mon, aggroFor, aimAround, distTo, findTarget, flag, inLight, knock, moveBy, num, radiusOf, setState, startWindup,
  steer, strikeCircle, strikeSegment, targetPlayer, telegraphOf, wanderPoint,
} from './monster';
import { effectsOf, fightersOn, sfx } from './runtime';

/** Common: idle wandering around home, returning when leashed. */
function wanderAbout(m: Mon, dt: number, speedMul = 0.5, radius = 40): void {
  const ai = m.ai;
  ai.wander.t -= dt;
  if (ai.wander.t <= 0) { const p = wanderPoint(m, radius); ai.wander = { x: p.x, y: p.y, t: m.rt.game.rng.range(1.5, 3.5) }; }
  if (distTo(m, ai.wander.x, ai.wander.y) > 3) steer(m, ai.wander.x, ai.wander.y, m.def.speed * speedMul, dt);
}

function meleeReach(m: Mon): number { return radiusOf(m.e) + 10; }

function endAttack(m: Mon): void { m.ai.cd = num(m.p, 'cooldown', 1.5); }

// ---------------------------------------------------------------------- wander
export const wander: Brain = {
  tick(m, dt) {
    const { ai, e } = m;
    const tgt = ai.st === 'idle' || ai.st === 'wander' ? findTarget(m) : targetPlayer(m);
    ai.cd -= dt;
    if (m.p.trail === 'slow' && (ai.st === 'idle' || ai.st === 'wander') && !m.flying) {
      ai.n.trail = (ai.n.trail ?? 0) + dt;
      if (ai.n.trail > 0.6 && Math.hypot(e.vx, e.vy) > 2) {
        ai.n.trail = 0;
        spawnZone(m.rt, e.mapId, e.x, e.y - 2, { z: 'slime', r: 7, act: num(m.p, 'trailLife', 6), v: num(m.p, 'trailSlow', 0.6) });
      }
    }
    switch (ai.st) {
      case 'windup':
        if (tgt) e.facing = e.x < tgt.entity.x ? 'right' : 'left';
        if (ai.t >= ai.windupLen) { setState(m, 'attack'); ai.n.sx = e.x; ai.n.sy = e.y; }
        return;
      case 'attack': {
        const k = Math.min(1, ai.t / 0.15);
        const lx = ai.lock.x - e.x, ly = ai.lock.y - e.y, ld = Math.hypot(lx, ly) || 1;
        if (k < 1) moveBy(m, (lx / ld) * 60 * dt, (ly / ld) * 60 * dt);
        strikeCircle(m, e.x, e.y - e.h / 2, meleeReach(m));
        if (ai.t >= 0.25) setState(m, 'recover');
        return;
      }
      case 'recover':
        if (ai.t >= 0.5) { endAttack(m); setState(m, 'idle'); }
        return;
      default: {
        e.vx = 0; e.vy = 0;
        if (tgt) {
          const d = distTo(m, tgt.entity.x, tgt.entity.y);
          if (d > meleeReach(m) - 2) steer(m, tgt.entity.x, tgt.entity.y, m.def.speed, dt);
          if (d <= meleeReach(m) + 4 && ai.cd <= 0) {
            startWindup(m, telegraphOf(m), { mk: 'circle', x: e.x, y: e.y - e.h / 2, r: meleeReach(m) });
            ai.lock = { x: tgt.entity.x, y: tgt.entity.y, ang: 0, d: 0 };
          }
        } else wanderAbout(m, dt);
      }
    }
  },
  onHit(m, by) {
    if (flag(m.p, 'bounceWhenHit') && by) {
      const dx = m.e.x - by.entity.x, dy = m.e.y - by.entity.y, d = Math.hypot(dx, dy) || 1;
      knock(m, dx / d, dy / d, 28);
    }
  },
};

// ---------------------------------------------------------------------- chase
export const chase: Brain = {
  tick(m, dt) {
    const { ai, e } = m;
    ai.cd -= dt;
    const tgt = ai.st === 'windup' || ai.st === 'attack' ? targetPlayer(m) : findTarget(m);
    let speed = m.def.speed;
    if (num(m.p, 'meltsNearLight', 0) > 0) {
      ai.n.lit = inLight(m, e.x, e.y) ? (ai.n.lit ?? 0) + dt : 0;
      if (ai.n.lit >= num(m.p, 'meltsNearLight', 1.5)) speed *= num(m.p, 'slowsWhenLit', 0.6);
    }
    const lunge = num(m.p, 'lunge', 24);
    switch (ai.st) {
      case 'windup':
        if (ai.t >= ai.windupLen) { setState(m, 'attack'); ai.n.sx = e.x; ai.n.sy = e.y; ai.n.go = 0; }
        return;
      case 'attack': {
        const v = lunge / 0.2;
        if (ai.n.go < lunge) {
          const px = e.x, py = e.y;
          const blocked = moveBy(m, Math.cos(ai.lock.ang) * v * dt, Math.sin(ai.lock.ang) * v * dt);
          ai.n.go += v * dt;
          strikeSegment(m, px, py - e.h / 2, e.x, e.y - e.h / 2, radiusOf(e) + 2);
          if (blocked) ai.n.go = lunge;
        }
        if (ai.t >= 0.25) setState(m, 'recover');
        return;
      }
      case 'recover':
        if (ai.t >= 0.45) { endAttack(m); setState(m, tgt ? 'chase' : 'idle'); }
        return;
      default: {
        if (!tgt) {
          ai.n.circ = 0;
          if (ai.st !== 'idle') setState(m, 'idle');
          if (distTo(m, ai.home.x, ai.home.y) > 12) steer(m, ai.home.x, ai.home.y, speed * 0.6, dt); else wanderAbout(m, dt, 0.3, 24);
          return;
        }
        if (ai.st !== 'chase') setState(m, 'chase');
        const tx = tgt.entity.x, ty = tgt.entity.y;
        const d = distTo(m, tx, ty);
        if (flag(m.p, 'circles') && (ai.n.circ ?? 0) < 1.6 && d < 80) {
          ai.n.circ = (ai.n.circ ?? 0) + dt;
          const a = Math.atan2(e.y - ty, e.x - tx) + 1.6 * dt;
          steer(m, tx + Math.cos(a) * 44, ty + Math.sin(a) * 44, speed, dt);
          return;
        }
        if (d > lunge + 8) steer(m, tx, ty, speed, dt);
        if (d <= lunge + 14 && ai.cd <= 0) {
          ai.n.circ = 0;
          const ang = Math.atan2(ty - 6 - (e.y - e.h / 2), tx - e.x);
          startWindup(m, telegraphOf(m), { mk: 'line', x: e.x, y: e.y - e.h / 2, ang, r: lunge + 8 });
        }
      }
    }
  },
};

// ---------------------------------------------------------------------- hop
export const hop: Brain = {
  tick(m, dt) {
    const { ai, e } = m;
    ai.cd -= dt;
    const tgt = ai.st === 'idle' ? findTarget(m) : targetPlayer(m);
    ai.n.blink = (ai.n.blink ?? 0) + dt;
    const hopDist = num(m.p, 'hopDist', 28), hopTime = num(m.p, 'hopTime', 0.35);
    switch (ai.st) {
      case 'hop': case 'attack': {
        const k = Math.min(1, ai.t / hopTime);
        const tx = ai.n.sx + (ai.lock.x - ai.n.sx) * k, ty = ai.n.sy + (ai.lock.y - ai.n.sy) * k;
        moveBy(m, tx - e.x, ty - e.y);
        if (k >= 1) {
          if (ai.st === 'attack') { strikeCircle(m, e.x, e.y - 3, 11); setState(m, 'recover'); }
          else setState(m, 'idle');
          ai.n.wait = m.rt.game.rng.range(0.35, 0.75);
        }
        return;
      }
      case 'windup':
        if (ai.t >= ai.windupLen) { ai.n.sx = e.x; ai.n.sy = e.y; setState(m, 'attack', { ht: hopTime }); }
        return;
      case 'recover':
        if (ai.t >= 0.4) { endAttack(m); setState(m, 'idle'); }
        return;
      case 'blink':
        if (ai.t >= 0.2) setState(m, 'idle');
        return;
      default: {
        if (ai.t < (ai.n.wait ?? 0.5)) return;
        // blink (pale leveret): step 48 px sideways every few seconds
        if (flag(m.p, 'blink') && tgt) {
          if ((ai.n.blink ?? 0) >= num(m.p, 'blinkCooldown', 3)) {
            ai.n.blink = 0;
            const a = Math.atan2(tgt.entity.y - e.y, tgt.entity.x - e.x) + (m.rt.game.rng.chance(0.5) ? 1 : -1) * Math.PI / 2;
            const bd = num(m.p, 'blinkDist', 48);
            const before = { x: e.x, y: e.y };
            moveBy(m, Math.cos(a) * bd, Math.sin(a) * bd);
            setState(m, 'blink', { bx: Math.round(before.x), by: Math.round(before.y) });
            return;
          }
        }
        ai.n.sx = e.x; ai.n.sy = e.y;
        if (tgt) {
          const d = distTo(m, tgt.entity.x, tgt.entity.y);
          // hop round rocks / walls toward the target (qa-depths QD-03); attack only along a clear line
          const aim = aimAround(m, tgt.entity.x, tgt.entity.y);
          const clear = aim.x === tgt.entity.x && aim.y === tgt.entity.y;
          const a = Math.atan2(aim.y - e.y, aim.x - e.x);
          if (clear && d <= hopDist + 10 && ai.cd <= 0) {
            const reach = Math.min(d, hopDist + 6);
            const lx = e.x + Math.cos(a) * reach, ly = e.y + Math.sin(a) * reach;
            startWindup(m, telegraphOf(m), { mk: 'circle', x: lx, y: ly - 3, r: 11 });
            ai.lock = { x: lx, y: ly, ang: a, d: reach };
            return;
          }
          const step = clear ? Math.min(hopDist, Math.max(8, d - hopDist * 0.6)) : Math.min(hopDist, Math.max(6, Math.hypot(aim.x - e.x, aim.y - e.y)));
          ai.lock = { x: e.x + Math.cos(a) * step, y: e.y + Math.sin(a) * step, ang: a, d: step };
        } else {
          const p = wanderPoint(m, 36);
          const a = Math.atan2(p.y - e.y, p.x - e.x);
          const step = Math.min(hopDist * 0.6, Math.hypot(p.x - e.x, p.y - e.y));
          ai.lock = { x: e.x + Math.cos(a) * step, y: e.y + Math.sin(a) * step, ang: a, d: step };
          ai.n.wait = m.rt.game.rng.range(0.8, 1.8);
        }
        e.facing = Math.cos(ai.lock.ang) >= 0 ? 'right' : 'left';
        setState(m, 'hop', { ht: hopTime });
      }
    }
  },
};

// ---------------------------------------------------------------------- charge
export const charge: Brain = {
  tick(m, dt) {
    const { ai, e } = m;
    ai.cd -= dt;
    const players = fightersOn(m.rt.game, e.mapId);
    const near = (r: number, quiet = false) => players.some((p) => {
      if (quiet && effectsOf(m.rt.game, p).has('quiet_step')) return false;
      return Math.hypot(p.entity.x - e.x, p.entity.y - e.y) <= r;
    });
    const chargeDist = num(m.p, 'chargeDist', 72);
    switch (ai.st) {
      case 'disguised':
        if (players.some((p) => Math.hypot(p.entity.x - e.x, p.entity.y - e.y) <= aggroFor(m, p))) wake(m, 0.6);
        return;
      case 'dormant':
        if (near(num(m.p, 'dormantUntilNear', 48))) wake(m, 0.5);
        return;
      case 'sleep':
        if (near(num(m.p, 'wakeRadius', 56), true)) wake(m, 1.0);
        return;
      case 'wake':
        if (ai.t >= (ai.n.wake ?? 0.5)) { ai.cd = Math.max(ai.cd, 0.3); setState(m, 'idle'); }
        return;
      case 'windup':
        if (ai.t >= ai.windupLen) { setState(m, 'attack'); ai.n.go = 0; ai.n.ember = 0; }
        return;
      case 'attack': {
        const v = Math.max(110, m.def.speed * 1.5);
        const px = e.x, py = e.y;
        const blocked = moveBy(m, Math.cos(ai.lock.ang) * v * dt, Math.sin(ai.lock.ang) * v * dt);
        const moved = Math.hypot(e.x - px, e.y - py);
        ai.n.go += moved;
        strikeSegment(m, px, py - e.h / 2, e.x, e.y - e.h / 2, radiusOf(e));
        const embers = num(m.p, 'leavesEmbers', 0);
        if (embers > 0) {
          ai.n.ember += moved;
          if (ai.n.ember >= 12) { ai.n.ember = 0; spawnZone(m.rt, e.mapId, e.x, e.y - 2, { z: 'embers', r: 7, act: embers, v: 2 }); }
        }
        if (blocked && moved < v * dt * 0.4) {
          const stun = num(m.p, 'stunOnWall', 0);
          if (stun > 0) { sfx(m.rt.game, 'tool.pick', { x: e.x, y: e.y, mapId: e.mapId, pitch: 0.6 }); setState(m, 'stun', { sd: stun }); ai.n.stunFor = stun; return; }
          ai.n.go = chargeDist;
        }
        if (ai.n.go >= chargeDist) setState(m, 'recover');
        return;
      }
      case 'stun':
        if (ai.t >= (ai.n.stunFor ?? 1)) { endAttack(m); setState(m, 'idle'); }
        return;
      case 'recover':
        if (ai.t >= num(m.p, 'recover', 1)) { endAttack(m); setState(m, 'idle'); }
        return;
      default: {
        const tgt = findTarget(m);
        if (!tgt) {
          if (distTo(m, ai.home.x, ai.home.y) > 10) steer(m, ai.home.x, ai.home.y, m.def.speed * 0.4, dt);
          else if (flag(m.p, 'sleeps')) setState(m, 'sleep');
          return;
        }
        const tx = tgt.entity.x, ty = tgt.entity.y;
        const d = distTo(m, tx, ty);
        const ang = Math.atan2(ty - e.y, tx - e.x);
        if (flag(m.p, 'sideways') && d < chargeDist + 30) {
          // scuttle sideways, keeping the armoured front toward the player
          ai.n.side = (ai.n.side ?? 1) * (m.rt.game.rng.chance(dt * 0.6) ? -1 : 1);
          const sa = ang + (Math.PI / 2) * ai.n.side;
          const blocked = moveBy(m, Math.cos(sa) * m.def.speed * 0.45 * dt, Math.sin(sa) * m.def.speed * 0.45 * dt);
          if (blocked) ai.n.side = -ai.n.side;
          if (d > 48) moveBy(m, Math.cos(ang) * 10 * dt, Math.sin(ang) * 10 * dt);
          e.facing = Math.abs(Math.cos(ang)) > Math.abs(Math.sin(ang)) ? (Math.cos(ang) > 0 ? 'right' : 'left') : (Math.sin(ang) > 0 ? 'down' : 'up');
        } else if (d > chargeDist * 0.85) steer(m, tx, ty, m.def.speed * 0.45, dt);
        else e.facing = Math.abs(Math.cos(ang)) > Math.abs(Math.sin(ang)) ? (Math.cos(ang) > 0 ? 'right' : 'left') : (Math.sin(ang) > 0 ? 'down' : 'up');
        if (ai.cd <= 0 && d <= chargeDist) {
          startWindup(m, telegraphOf(m), { mk: 'line', x: e.x, y: e.y - e.h / 2, ang, r: chargeDist + radiusOf(e) });
        }
      }
    }
  },
  onHit(m) {
    const st = m.ai.st;
    if (st === 'disguised' || st === 'dormant' || st === 'sleep') wake(m, 0.4);
  },
};

function wake(m: Mon, secs: number): void {
  m.ai.n.wake = secs;
  m.ai.home = { x: m.e.x, y: m.e.y };
  sfx(m.rt.game, m.p.disguise ? 'chest.open' : 'combat.hit', { x: m.e.x, y: m.e.y, mapId: m.e.mapId, pitch: 0.7, volume: 0.6 });
  setState(m, 'wake');
}

/** Facing helpers for armour (front = within 60° of the monster's heading to its target). */
export function hitFromFront(m: Mon, fromX: number, fromY: number): boolean {
  const facing = m.ai.st === 'attack' || m.ai.st === 'windup' ? m.ai.lock.ang : facingAngle(m);
  return Math.abs(angDiff(Math.atan2(fromY - m.e.y, fromX - m.e.x), facing)) < 60 * DEG;
}
export function hitFromBack(m: Mon, fromX: number, fromY: number): boolean {
  const facing = m.ai.st === 'attack' || m.ai.st === 'windup' ? m.ai.lock.ang : facingAngle(m);
  return Math.abs(angDiff(Math.atan2(fromY - m.e.y, fromX - m.e.x), facing)) > 120 * DEG;
}
function facingAngle(m: Mon): number {
  const tgt = targetPlayer(m);
  if (tgt) return Math.atan2(tgt.entity.y - m.e.y, tgt.entity.x - m.e.x);
  return { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[m.e.facing];
}
