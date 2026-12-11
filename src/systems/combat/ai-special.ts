/**
 * Special archetypes (depths.md §10.1): ranged, burrow, swoop, haunt.
 */
import { TILE } from '@/core/types';
import { DEG } from './geom';
import { spawnProj, spawnZone } from './hazards';
import {
  type Brain, type Mon, distTo, findTarget, flag, lanternLit, lightAt, lightsOn, moveBy, num, setState, startWindup, steer,
  str, strikeCircle, strikeSegment, targetPlayer, telegraphOf, wanderPoint,
} from './monster';
import { fightersOn, sfx } from './runtime';

function endAttack(m: Mon): void { m.ai.cd = num(m.p, 'cooldown', 2); }

// ---------------------------------------------------------------------- ranged
export const ranged: Brain = {
  tick(m, dt) {
    const { ai, e, p } = m;
    ai.cd -= dt;
    const tgt = ai.st === 'windup' || ai.st === 'attack' ? targetPlayer(m) : findTarget(m);
    const range = num(p, 'range', 112), keep = num(p, 'keepAway', 48);
    const proj = str(p, 'projectile', 'water_bead');
    switch (ai.st) {
      case 'windup':
        if (ai.t >= ai.windupLen) { fire(m); setState(m, 'attack'); }
        return;
      case 'attack':
        if (ai.t >= 0.2) {
          const shell = num(p, 'hidesInShell', 0);
          if (shell > 0) setState(m, 'shell', { sd: shell });
          else setState(m, 'recover');
        }
        return;
      case 'shell':
        if (ai.t >= num(p, 'hidesInShell', 1)) { endAttack(m); setState(m, 'idle'); }
        return;
      case 'recover':
        if (ai.t >= 0.3) { endAttack(m); setState(m, 'idle'); }
        return;
      default: {
        if (!tgt) {
          if (ai.st === 'flee') setState(m, 'idle');
          if (!flag(p, 'rooted') && distTo(m, ai.home.x, ai.home.y) > 12) steer(m, ai.home.x, ai.home.y, m.def.speed * 0.6, dt);
          return;
        }
        const tx = tgt.entity.x, ty = tgt.entity.y;
        const d = distTo(m, tx, ty);
        const hpShare = Number(e.data.hp) / Math.max(1, Number(e.data.mhp));
        const flees = num(p, 'fleesWhenHurt', 0) > 0 && hpShare < num(p, 'fleesWhenHurt', 0);
        if (!flag(p, 'rooted')) {
          if (flees) {
            if (ai.st !== 'flee') setState(m, 'flee');
            steer(m, tx, ty, m.def.speed * 1.3, dt, { away: true });
            if (d > range) return;
          } else if (d < keep) steer(m, tx, ty, m.def.speed, dt, { away: true });
          else if (d > range * 0.85) steer(m, tx, ty, m.def.speed, dt);
        }
        e.facing = tx < e.x ? 'left' : 'right';
        if (ai.cd <= 0 && d <= range && !flees) {
          const ang = Math.atan2(ty - 6 - (e.y - e.h / 2), tx - e.x);
          const by = e.y - e.h / 2;
          if (proj === 'sound_ring') startWindup(m, telegraphOf(m), { mk: 'ring', x: e.x, y: by, r: 16 });
          else if (flag(p, 'arc')) startWindup(m, telegraphOf(m), { mk: 'circle', x: tx, y: ty - 3, r: 12 });
          else if (num(p, 'fan', 0) > 1) startWindup(m, telegraphOf(m), { mk: 'fan', x: e.x, y: by, ang, r: Math.min(range, 64), arc: num(p, 'fan', 3) });
          else startWindup(m, telegraphOf(m), { mk: 'line', x: e.x, y: by, ang, r: Math.min(range, d + 12) });
          ai.lock = { x: tx, y: ty, ang, d };
        }
      }
    }
  },
};

function fire(m: Mon): void {
  const { e, p, ai, rt } = m;
  const proj = str(p, 'projectile', 'water_bead');
  const speed = num(p, 'projectileSpeed', 100);
  const range = num(p, 'range', 112);
  const by = e.y - e.h / 2;
  const dmg = m.def.damage * m.dmgMult;
  sfx(rt.game, 'projectile.launch', { x: e.x, y: e.y, mapId: e.mapId, vary: 0.1 });
  if (proj === 'sound_ring') {
    const gap = rt.game.rng.range(-Math.PI, Math.PI);
    spawnProj(rt, e.mapId, e.x, by, { p: 'sound_ring', dmg, src: m.def.id, ring: { g: num(p, 'ringGrowth', 90), max: range, gap } });
    return;
  }
  if (flag(p, 'arc')) {
    const T = Math.max(0.5, Math.hypot(ai.lock.x - e.x, ai.lock.y - e.y) / speed);
    spawnProj(rt, e.mapId, e.x, e.y, { p: proj, dmg, src: m.def.id, arc: { tx: ai.lock.x, ty: ai.lock.y, T, puddle: num(p, 'puddle', 0) } });
    return;
  }
  const count = Math.max(1, num(p, 'fan', 1));
  for (let i = 0; i < count; i++) {
    const a = ai.lock.ang + (i - (count - 1) / 2) * 20 * DEG;
    spawnProj(rt, e.mapId, e.x + Math.cos(a) * 6, by + 4 + Math.sin(a) * 6, { p: proj, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, dmg, src: m.def.id, life: range / speed });
  }
}

// ---------------------------------------------------------------------- burrow
function mistBanks(m: Mon): { x: number; y: number; r: number }[] {
  return m.map.objectsOf('depths_hazard').filter((o) => o.type === 'depths.mist_bank')
    .map((o) => ({ x: o.tx * TILE + 8, y: o.ty * TILE + 8, r: Number(m.rt.game.world.objectDef(o.type).props?.radius ?? 40) }));
}

export const burrow: Brain = {
  init(m) { m.ai.n.cycle = 0; },
  hidden(m) { return m.ai.st === 'hidden' || m.ai.st === 'dig'; },
  tick(m, dt) {
    const { ai, e, p } = m;
    switch (ai.st) {
      case 'dig':
        if (ai.t >= 0.3) setState(m, 'hidden');
        return;
      case 'hidden': {
        const tgt = findTarget(m);
        if (tgt) steer(m, tgt.entity.x, tgt.entity.y, m.def.speed, dt);
        else if (distTo(m, ai.home.x, ai.home.y) > 10) steer(m, ai.home.x, ai.home.y, m.def.speed * 0.5, dt);
        if (ai.t >= num(p, 'burrowTime', 1.8) && tgt) {
          let tx = tgt.entity.x, ty = tgt.entity.y;
          if (str(p, 'medium', 'soil') === 'mist') {
            const banks = mistBanks(m);
            if (banks.length) {
              const b = banks.reduce((a, c) => (Math.hypot(c.x - tx, c.y - ty) < Math.hypot(a.x - tx, a.y - ty) ? c : a));
              const bd = Math.hypot(b.x - tx, b.y - ty);
              if (bd > b.r + 48) return; // stays in its mist bank until the player comes close
              if (bd > b.r) { const k = b.r / bd; tx = b.x + (tx - b.x) * k; ty = b.y + (ty - b.y) * k; }
            }
          }
          const off = num(p, 'surfaceNearPlayer', 20);
          const a = m.rt.game.rng.range(0, Math.PI * 2), r = m.rt.game.rng.range(0, off * 0.5);
          const ex = tx + Math.cos(a) * r, ey = ty + Math.sin(a) * r;
          moveBy(m, ex - e.x, ey - e.y);
          const arcAng = Math.atan2(ty - e.y, tx - e.x);
          if (flag(p, 'surfaceArc')) startWindup(m, telegraphOf(m), { mk: 'line', x: e.x - Math.cos(arcAng) * 16, y: e.y - Math.sin(arcAng) * 16, ang: arcAng, r: 32 });
          else startWindup(m, telegraphOf(m), { mk: 'ripple', x: e.x, y: e.y - 2, r: 13 });
          ai.lock.ang = arcAng;
        }
        return;
      }
      case 'windup':
        if (ai.t >= ai.windupLen) {
          if (flag(p, 'surfaceArc')) { moveBy(m, -Math.cos(ai.lock.ang) * 16, -Math.sin(ai.lock.ang) * 16); }
          setState(m, 'attack');
          sfx(m.rt.game, 'tool.pick.break', { x: e.x, y: e.y, mapId: e.mapId, pitch: 0.8, volume: 0.6 });
        }
        return;
      case 'attack':
        if (flag(p, 'surfaceArc')) {
          if (ai.t < 0.25) {
            const px = e.x, py = e.y;
            moveBy(m, Math.cos(ai.lock.ang) * 128 * dt, Math.sin(ai.lock.ang) * 128 * dt);
            strikeSegment(m, px, py - 3, e.x, e.y - 3, 10);
          }
        } else strikeCircle(m, e.x, e.y - 3, 13);
        if (ai.t >= 0.3) setState(m, 'surface');
        return;
      case 'surface':
        if (ai.t >= num(p, 'surfaceTime', 1.4)) setState(m, 'dig');
        return;
      default: // idle (spawned surfaced)
        if (findTarget(m)) setState(m, 'dig');
        else if (ai.t > 3) { ai.t = 0; const w = wanderPoint(m, 32); moveBy(m, (w.x - e.x) * 0.3, (w.y - e.y) * 0.3); }
    }
  },
};

// ---------------------------------------------------------------------- swoop
export const swoop: Brain = {
  hidden(m) { return m.ai.st === 'roost'; },
  tick(m, dt) {
    const { ai, e, p } = m;
    ai.cd -= dt;
    const dist = num(p, 'swoopDist', 64);
    switch (ai.st) {
      case 'roost':
        if (findTarget(m)) { setState(m, 'drop'); }
        return;
      case 'drop':
        if (ai.t >= 0.5) { ai.cd = Math.max(ai.cd, 0.2); setState(m, 'hover'); }
        return;
      case 'windup':
        if (flag(p, 'chimeBeforeSwoop') && Math.floor(ai.t * 4) !== Math.floor((ai.t - dt) * 4)) sfx(m.rt.game, 'combat.chime', { x: e.x, y: e.y, mapId: e.mapId });
        if (ai.t >= ai.windupLen) { setState(m, 'attack'); ai.n.go = 0; }
        return;
      case 'attack': {
        const v = Math.max(m.def.speed * 2.2, dist / 0.45);
        const px = e.x, py = e.y;
        moveBy(m, Math.cos(ai.lock.ang) * v * dt, Math.sin(ai.lock.ang) * v * dt);
        ai.n.go += v * dt;
        strikeSegment(m, px, py - 8, e.x, e.y - 8, 6);
        if (ai.n.go >= dist) { ai.n.swoops = (ai.n.swoops ?? 0) + 1; setState(m, 'recover'); }
        return;
      }
      case 'recover':
        if (ai.t >= 0.5) {
          ai.cd = num(p, 'cooldown', 1.8);
          if (flag(p, 'roost') && (ai.n.swoops ?? 0) >= 2) { ai.n.swoops = 0; setState(m, 'return'); }
          else setState(m, 'hover');
        }
        return;
      case 'return':
        if (steer(m, ai.home.x, ai.home.y, m.def.speed, dt) < 4) setState(m, 'roost');
        return;
      default: { // hover
        let tgt = findTarget(m);
        if (flag(p, 'drawnToLight')) {
          const lit = lightsOn(m.rt, e.mapId).filter((l) => l.player);
          if (lit.length) {
            const l = lit.reduce((a, c) => (distTo(m, c.x, c.y) < distTo(m, a.x, a.y) ? c : a));
            const lp = m.rt.game.players.get(l.player!);
            if (lp && distTo(m, l.x, l.y) < (m.def.aggro ?? 96) * 1.5) { tgt = lp; ai.tgt = lp.id; }
          }
        }
        if (ai.st !== 'hover') setState(m, 'hover');
        if (!tgt) {
          if (flag(p, 'roost')) { setState(m, 'return'); return; }
          ai.n.orb = (ai.n.orb ?? 0) + dt;
          steer(m, ai.home.x + Math.cos(ai.n.orb) * 20, ai.home.y + Math.sin(ai.n.orb * 1.3) * 12, m.def.speed * 0.5, dt);
          return;
        }
        ai.n.orb = (ai.n.orb ?? m.rt.game.rng.range(0, 6)) + dt * 0.9;
        const tx = tgt.entity.x, ty = tgt.entity.y - 6;
        steer(m, tx + Math.cos(ai.n.orb) * 44, ty + Math.sin(ai.n.orb) * 30, m.def.speed, dt);
        const d = distTo(m, tx, ty);
        if (ai.cd <= 0 && d <= dist * 0.8) {
          const ang = Math.atan2(ty - (e.y - 8), tx - e.x);
          startWindup(m, telegraphOf(m), { mk: 'line', x: e.x, y: e.y - 8, ang, r: dist });
        }
      }
    }
  },
};

// ---------------------------------------------------------------------- haunt
export const haunt: Brain = {
  hidden(m) { return m.ai.st === 'faded'; },
  tick(m, dt) {
    const { ai, e, p } = m;
    ai.cd -= dt;
    const tgt = findTarget(m);
    const avoid = flag(p, 'avoidsLight');
    const drift = (tx: number, ty: number, speed: number, ghost: boolean) => {
      const px = e.x, py = e.y;
      const d = steer(m, tx, ty, speed, dt, { ghost: ghost && flag(p, 'phaseThroughWalls'), noPath: true });
      if (avoid && ai.st !== 'faded' && lightAt(m.rt, e.mapId, e.x, e.y - 6)) { e.x = px; e.y = py; }
      if (avoid && ai.st === 'faded') {
        const l = lightAt(m.rt, e.mapId, e.x, e.y - 6);
        if (l && !l.player) { e.x = px; e.y = py; }
      }
      return d;
    };
    if (flag(p, 'snuffsLanterns') && ai.st === 'faded') {
      for (const o of m.map.objectsOf('vault_lantern')) {
        if (!lanternLit(m.rt, o.state)) continue;
        if (Math.hypot(o.tx * TILE + 8 - e.x, o.ty * TILE + 8 - e.y) < 14) m.map.patchObject(o, { lit: false, litUntil: 0 });
      }
    }
    switch (ai.st) {
      case 'faded':
        if (tgt) drift(tgt.entity.x, tgt.entity.y, m.def.speed, true);
        else drift(ai.home.x, ai.home.y, m.def.speed * 0.5, true);
        if (ai.t >= num(p, 'fadeTime', 1.5)) setState(m, 'idle');
        return;
      case 'windup':
        if (ai.t >= ai.windupLen) {
          setState(m, 'attack');
          if (str(p, 'dustCloud', '') === 'drowsy') spawnZone(m.rt, e.mapId, e.x, e.y - 4, { z: 'dust', r: 20, act: 1, v: num(p, 'drowsyFor', 2) });
        }
        return;
      case 'attack':
        strikeCircle(m, e.x, e.y - 8, 16);
        if (ai.t >= 0.25) setState(m, 'recover');
        return;
      case 'recover':
        if (ai.t >= 0.4) { ai.cd = num(p, 'cooldown', 2.4); setState(m, 'idle'); }
        return;
      default: { // visible
        if (ai.t >= num(p, 'visibleTime', 2)) { setState(m, 'faded'); return; }
        if (!tgt) { drift(ai.home.x, ai.home.y, m.def.speed * 0.4, false); return; }
        const d = drift(tgt.entity.x, tgt.entity.y, m.def.speed * 0.55, false);
        if (d <= 24 && ai.cd <= 0) startWindup(m, telegraphOf(m), { mk: 'circle', x: e.x, y: e.y - 8, r: 16 });
      }
    }
  },
};

export { fightersOn };
