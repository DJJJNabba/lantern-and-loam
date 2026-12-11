/**
 * Wild creatures (LOCAL cosmetics): herons in the paddies and at the Tarn that take off when approached, frogs that
 * hop into the water, fish shadows near banks that scatter from footsteps, squirrels at tree trunks, a fox glimpsed
 * at the forest edge at dawn that melts away, serow silhouettes on the High Pasture rocks, and Hollis's owl with her
 * owlets at the owl tree in Cedarhush after dusk. Sheets: src/art/wildlife (`wild.*`).
 */
import type { Game } from '@/core/game';
import { TILE } from '@/core/types';
import type { IMap } from '@/core/world';
import { isBankWater, isShoreLand, newCritter, randomTileInView, type Critter, type SpeciesDef } from './critters';
import { fx, hash01, localPos, minutes, sfx } from './util';

const day = (g: Game): boolean => { const m = minutes(g); return m >= 380 && m < 1140; };
const fair = (g: Game): boolean => { const w = g.clock.weather; return w !== 'rain' && w !== 'storm' && w !== 'snow'; };
const season = (g: Game): string => g.clock.season;
const has = (g: Game, id: string): boolean => { try { return g.sprites.has(id); } catch { return false; } };
const frame = (g: Game, id: string, anim: string, t: number) => g.sprites.animFrame(id, anim, t);

// ----------------------------------------------------------------------------------------------------- heron
export const HERON: SpeciesDef = {
  sp: 'heron', cap: 2, every: [6, 12],
  when: (g, m) => ['paddies', 'mirror_tarn', 'kettlewick'].includes(m.id) && day(g) && g.clock.weather !== 'storm' && season(g) !== 'winter',
  spawn(g, m, out, room) {
    if (m.id === 'kettlewick' && Math.random() < 0.6) return;   // rarer in the village
    for (let i = 0; i < 20 && room > 0; i++) {
      const t = randomTileInView(g, m, 2);
      if (!t || !isBankWater(m, t.tx, t.ty)) continue;
      const x = t.tx * TILE + 8, y = t.ty * TILE + 12;
      const me = localPos(g);
      if (me && Math.hypot(me.x - x, me.y - y) < 90) continue;
      const c = newCritter('heron', x, y, 'stand');
      c.next = 3 + Math.random() * 6;
      out.push(c); room--;
      return;
    }
  },
  update(c, dt, g, m, near) {
    c.t += dt;
    if (c.st === 'fly') {
      c.x += c.vx * dt; c.z += c.vz * dt; c.vz = Math.max(18, c.vz - 10 * dt);
      if (c.z > 120) c.alpha -= dt * 1.5;
      return;
    }
    if (c.st === 'takeoff') { if (c.t > 0.45) { c.st = 'fly'; c.t = 0; c.vx = c.facing * 46; c.vz = 34; } return; }
    if (near < 4 * TILE) {
      c.st = 'takeoff'; c.t = 0;
      sfx(g, ['bird.heron'], { x: c.x, y: c.y, mapId: m.id, local: true, volume: 0.55, throttle: 400 });
      sfx(g, ['res.flutter'], { x: c.x, y: c.y, mapId: m.id, local: true, volume: 0.45 });
      fx(g, 'splash', c.x, c.y, { count: 4, scale: 0.6, mapId: m.id, local: true });
      return;
    }
    c.next -= dt;
    if (c.next <= 0) {
      c.next = 4 + Math.random() * 8;
      if (Math.random() < 0.35) c.facing = c.facing === 1 ? -1 : 1;
      else if (Math.random() < 0.5) { c.st = 'step'; c.t = 0; }
      else fx(g, 'ripple', c.x + c.facing * 6, c.y, { count: 1, scale: 0.5, mapId: m.id, local: true });   // a stab at a fish
    }
    if (c.st === 'step') {
      const nx = c.x + c.facing * 8 * dt;
      if (m.isWater(Math.floor(nx / TILE), Math.floor((c.y - 4) / TILE))) c.x = nx;
      if (c.t > 1) c.st = 'stand';
    }
  },
  draw(c, cmd, g) {
    if (!has(g, 'wild.heron')) return false;
    const dir = c.facing < 0 ? 'left' : 'right';
    const anim = c.st === 'fly' ? `fly.${dir}` : c.st === 'takeoff' ? `takeoff.${dir}` : c.st === 'step' ? `step.${dir}` : `stand.${dir}`;
    cmd.sprite = frame(g, 'wild.heron', anim, c.t);
    cmd.layer = c.z > 30 ? 'overhead' : 'sorted';
    return true;
  },
};

// ----------------------------------------------------------------------------------------------------- frog
export const FROG: SpeciesDef = {
  sp: 'frog', cap: 3, every: [4, 8],
  when: (g, m) => ['paddies', 'mirror_tarn', 'kettlewick', 'farm', 'cedarhush', 'steamrest'].includes(m.id) && (season(g) === 'spring' || season(g) === 'summer') && minutes(g) >= 420 && minutes(g) < 1320,
  spawn(g, m, out, room) {
    for (let i = 0; i < 24 && room > 0; i++) {
      const t = randomTileInView(g, m, 0);
      if (!t || !isShoreLand(m, t.tx, t.ty)) continue;
      const c = newCritter('frog', t.tx * TILE + 4 + Math.random() * 8, t.ty * TILE + 10 + Math.random() * 4, 'idle');
      const me = localPos(g);
      if (me && Math.hypot(me.x - c.x, me.y - c.y) < 56) continue;
      // which way is the water?
      const left = m.isWater(t.tx - 1, t.ty), right = m.isWater(t.tx + 1, t.ty);
      c.facing = left && !right ? -1 : right && !left ? 1 : c.facing;
      c.next = 5 + Math.random() * 8;
      out.push(c); room--;
      return;
    }
  },
  update(c, dt, g, m, near) {
    c.t += dt;
    if (c.st === 'hop') {
      c.x += c.facing * 34 * dt; c.y += c.vy * dt;
      c.z = Math.sin(Math.min(1, c.t / 0.4) * Math.PI) * 5;
      if (c.t >= 0.4) {
        c.z = 0;
        if (m.isWater(Math.floor(c.x / TILE), Math.floor((c.y - 2) / TILE))) {
          fx(g, 'splash', c.x, c.y, { count: 3, scale: 0.5, mapId: m.id, local: true });
          sfx(g, ['splash.small'], { x: c.x, y: c.y, mapId: m.id, local: true, volume: 0.35, vary: 0.2 });
          c.dead = true; return;
        }
        c.st = near < 3 * TILE ? 'hop' : 'idle'; c.t = 0;
      }
      return;
    }
    if (near < 3 * TILE) {
      c.st = 'hop'; c.t = 0;
      // hop toward the nearest water
      const tx = Math.floor(c.x / TILE), ty = Math.floor((c.y - 2) / TILE);
      if (m.isWater(tx - 1, ty)) c.facing = -1; else if (m.isWater(tx + 1, ty)) c.facing = 1;
      c.vy = m.isWater(tx, ty + 1) ? 26 : m.isWater(tx, ty - 1) ? -26 : 0;
      return;
    }
    c.next -= dt;
    if (c.next <= 0) {
      c.next = 6 + Math.random() * 10;
      const m2 = minutes(g);
      if (m2 > 1080 || Math.random() < 0.3) sfx(g, ['animal.frog'], { x: c.x, y: c.y, mapId: m.id, local: true, volume: 0.35, vary: 0.25, throttle: 700 });
    }
  },
  draw(c, cmd, g) {
    if (!has(g, 'wild.frog')) return false;
    const dir = c.facing < 0 ? 'left' : 'right';
    cmd.sprite = frame(g, 'wild.frog', c.st === 'hop' ? `hop.${dir}` : `idle.${dir}`, c.t);
    return true;
  },
};

// ----------------------------------------------------------------------------------------------------- fish shadows
export const FISH: SpeciesDef = {
  sp: 'fish', cap: 4, every: [3, 6],
  when: (g, m) => day(g) && fair(g) && g.clock.weather !== 'mist' && ['kettlewick', 'mirror_tarn', 'farm', 'paddies', 'cedarhush', 'steamrest'].includes(m.id),
  spawn(g, m, out, room) {
    for (let i = 0; i < 24 && room > 0; i++) {
      const t = randomTileInView(g, m, 0);
      if (!t || !m.isWater(t.tx, t.ty) || !isBankWater(m, t.tx, t.ty)) continue;
      const c = newCritter('fish', t.tx * TILE + 8, t.ty * TILE + 8, 'swim');
      c.a = Math.random() < 0.6 ? 0 : Math.random() < 0.8 ? 1 : 2;   // small / medium / large
      c.vx = c.facing * (4 + Math.random() * 5);
      c.alpha = 0.05;
      out.push(c); room--;
      if (Math.random() < 0.5) return;
    }
  },
  update(c, dt, g, m, near) {
    c.t += dt;
    if (c.st === 'scatter') { c.x += c.vx * dt; c.y += c.vy * dt; c.alpha -= dt * 1.4; return; }
    c.alpha = Math.min(0.55, c.alpha + dt * 0.4);
    if (near < 2.6 * TILE) {
      c.st = 'scatter';
      const me = localPos(g);
      const dx = c.x - (me?.x ?? c.x - 1), dy = c.y - (me?.y ?? c.y);
      const n = Math.max(1, Math.hypot(dx, dy));
      c.vx = (dx / n) * 90; c.vy = (dy / n) * 60; c.facing = c.vx < 0 ? -1 : 1;
      if (Math.random() < 0.5) fx(g, 'ripple', c.x, c.y, { count: 1, scale: 0.5, mapId: m.id, local: true });
      return;
    }
    const nx = c.x + c.vx * dt, ny = c.y + Math.sin(c.t * 0.9 + c.hx) * 3 * dt;
    if (m.isWater(Math.floor(nx / TILE), Math.floor(ny / TILE)) && Math.hypot(nx - c.hx, ny - c.hy) < 48) { c.x = nx; c.y = ny; }
    else { c.vx = -c.vx; c.facing = c.vx < 0 ? -1 : 1; }
    if (c.t > 25 + c.hx % 10) c.st = 'scatter';
  },
  draw(c, cmd, g) {
    if (!has(g, 'wild.fish_shadow')) return false;
    cmd.sprite = frame(g, 'wild.fish_shadow', ['small', 'medium', 'large'][c.a] ?? 'small', c.t * (c.st === 'scatter' ? 3 : 1));
    cmd.flipX = c.facing < 0; cmd.layer = 'water'; cmd.shadow = 'none';
    return true;
  },
};

// ----------------------------------------------------------------------------------------------------- squirrel
export const SQUIRREL: SpeciesDef = {
  sp: 'squirrel', cap: 2, every: [7, 13],
  when: (g, m) => ['cedarhush', 'farm', 'kettlewick', 'hollow_stair', 'high_pasture'].includes(m.id) && day(g) && fair(g) && season(g) !== 'winter',
  spawn(g, m, out, room) {
    const trees = m.objectsOf('tree');
    if (!trees.length) return;
    for (let i = 0; i < 12 && room > 0; i++) {
      const o = trees[Math.floor(Math.random() * trees.length)];
      if (o.state.stump || (typeof o.state.stage === 'number' && o.state.stage < 3)) continue;
      const x = o.tx * TILE + 8 + (Math.random() < 0.5 ? -7 : 7), y = o.ty * TILE + 15;
      const b = randomTileInView(g, m, 0);
      if (!b) return;
      const v = g.camera.bounds;
      if (x < v.x || x > v.x + v.w || y < v.y || y > v.y + v.h) continue;
      const me = localPos(g);
      if (me && Math.hypot(me.x - x, me.y - y) < 64) continue;
      const c = newCritter('squirrel', x, y, 'idle');
      c.facing = x < o.tx * TILE + 8 ? -1 : 1; c.next = 3 + Math.random() * 4;
      out.push(c); room--;
      return;
    }
  },
  update(c, dt, g, m, near) {
    c.t += dt;
    if (c.st === 'up') { c.z += 40 * dt; c.alpha -= dt * 1.6; return; }
    if (near < 3.2 * TILE) {
      c.st = 'up'; c.t = 0;
      sfx(g, ['res.rustle'], { x: c.x, y: c.y, mapId: m.id, local: true, volume: 0.3 });
      return;
    }
    c.next -= dt;
    if (c.st === 'run') {
      c.x += c.facing * 30 * dt;
      if (c.t > 0.6) { c.st = 'idle'; c.t = 0; }
      return;
    }
    if (c.next <= 0) {
      c.next = 3 + Math.random() * 5;
      if (Math.random() < 0.4) { c.st = 'run'; c.t = 0; c.facing = c.facing === 1 ? -1 : 1; }
      else if (Math.random() < 0.5) { c.st = 'up'; c.t = 0; }
    }
  },
  draw(c, cmd, g) {
    if (!has(g, 'wild.squirrel')) return false;
    const dir = c.facing < 0 ? 'left' : 'right';
    cmd.sprite = frame(g, 'wild.squirrel', c.st === 'idle' ? `idle.${dir}` : `scamper.${dir}`, c.t);
    if (c.st === 'up') cmd.shadow = 'none';
    return true;
  },
};

// ----------------------------------------------------------------------------------------------------- fox (dawn)
export const FOX: SpeciesDef = {
  sp: 'fox', cap: 1, every: [10, 20],
  when: (g, m) => {
    const t = minutes(g);
    if (!(['cedarhush', 'farm', 'hollow_stair'].includes(m.id) && t >= 330 && t < 450 && g.clock.weather !== 'storm')) return false;
    return hash01(g.clock.dayIndex, m.id.length, 77) < 0.55;           // not every morning
  },
  spawn(g, m, out) {
    const b = g.camera.bounds;
    for (let i = 0; i < 16; i++) {
      // forest edge: a free tile near the left/right edge of the view
      const side = Math.random() < 0.5 ? -1 : 1;
      const x = side < 0 ? b.x + 20 + Math.random() * 30 : b.x + b.w - 20 - Math.random() * 30;
      const y = b.y + 30 + Math.random() * (b.h - 60);
      const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
      if (!m.inBounds(tx, ty) || !m.isFree(tx, ty) || m.isWater(tx, ty)) continue;
      const c = newCritter('fox', x, y, 'trot');
      c.facing = side < 0 ? 1 : -1; c.alpha = 0.05; c.next = 2 + Math.random() * 2;
      out.push(c);
      return;
    }
  },
  update(c, dt, g, m, near) {
    c.t += dt;
    if (c.st === 'melt') { c.alpha -= dt * 0.8; c.x -= c.facing * 26 * dt; return; }
    c.alpha = Math.min(0.92, c.alpha + dt * 0.8);
    if (near < 6 * TILE || c.t > 22) {
      c.st = 'melt'; c.t = 0; c.facing = c.facing === 1 ? -1 : 1;
      if (Math.random() < 0.4) sfx(g, ['rite.fox', 'res.rustle'], { x: c.x, y: c.y, mapId: m.id, local: true, volume: 0.15 });
      return;
    }
    c.next -= dt;
    if (c.st === 'trot') {
      const nx = c.x + c.facing * 24 * dt;
      if (m.isFree(Math.floor(nx / TILE), Math.floor((c.y - 2) / TILE))) c.x = nx; else c.next = 0;
      if (c.next <= 0) { c.st = 'sit'; c.t = 0; c.next = 3 + Math.random() * 3; }
    } else if (c.next <= 0) { c.st = 'trot'; c.next = 2 + Math.random() * 2; }
  },
  draw(c, cmd, g) {
    if (!has(g, 'wild.fox')) return false;
    const dir = c.facing < 0 ? 'left' : 'right';
    cmd.sprite = frame(g, 'wild.fox', c.st === 'sit' ? `stand.${dir}` : `trot.${dir}`, c.t);
    return true;
  },
};

// ----------------------------------------------------------------------------------------------------- serow
export const SEROW: SpeciesDef = {
  sp: 'serow', cap: 2, every: [8, 16],
  when: (g, m) => m.id === 'high_pasture' && minutes(g) >= 400 && minutes(g) < 1110 && g.clock.weather !== 'storm',
  spawn(g, m, out, room) {
    for (let i = 0; i < 30 && room > 0; i++) {
      const t = randomTileInView(g, m, 1);
      if (!t) return;
      const ter = m.terrainAt(t.tx, t.ty);
      if (!/rock|cliff|scree|boulder|stone/.test(ter) || !m.isFree(t.tx, t.ty)) continue;
      const me = localPos(g);
      const x = t.tx * TILE + 8, y = t.ty * TILE + 14;
      if (me && Math.hypot(me.x - x, me.y - y) < 120) continue;
      const c = newCritter('serow', x, y, 'stand');
      c.next = 4 + Math.random() * 6;
      out.push(c); room--;
      return;
    }
  },
  update(c, dt, g, m, near) {
    c.t += dt;
    if (c.st === 'bound') { c.x += c.facing * 60 * dt; c.alpha -= dt * 0.7; return; }
    if (near < 6 * TILE) { c.st = 'bound'; c.t = 0; sfx(g, ['build.stone'], { x: c.x, y: c.y, mapId: m.id, local: true, volume: 0.25 }); return; }
    c.next -= dt;
    if (c.next <= 0) { c.next = 4 + Math.random() * 6; if (Math.random() < 0.5) c.facing = c.facing === 1 ? -1 : 1; }
  },
  draw(c, cmd, g) {
    if (!has(g, 'wild.serow')) return false;
    const dir = c.facing < 0 ? 'left' : 'right';
    cmd.sprite = frame(g, 'wild.serow', c.st === 'bound' ? `bound.${dir}` : `stand.${dir}`, c.t);
    cmd.tint = [0.55, 0.55, 0.65];         // read as a silhouette against the rocks
    return true;
  },
};

// ----------------------------------------------------------------------------------------------------- owl (Cedarhush, dusk)
const owlWhen = (g: Game, m: IMap): boolean => m.id === 'cedarhush' && (minutes(g) >= 1110 || minutes(g) < 330) && !!m.spot('owl_tree');

export const OWL: SpeciesDef = {
  sp: 'owl', cap: 1, every: [2, 3],
  when: owlWhen,
  spawn(g, m, out) {
    const s = m.spot('owl_tree')!;
    const c = newCritter('owl', s.tx * TILE + 8, s.ty * TILE - 2, 'perch');
    c.z = 30; c.alpha = 0.05;
    out.push(c);
  },
  update(c, dt, g, m, near) {
    c.t += dt;
    c.alpha = owlWhen(g, m) ? Math.min(1, c.alpha + dt * 0.5) : c.alpha - dt * 0.5;
    c.next -= dt;
    if (c.next <= 0) {
      c.next = 14 + Math.random() * 16;
      if (near < 16 * TILE) sfx(g, ['bird.owl'], { x: c.x, y: c.y - 30, mapId: m.id, local: true, volume: 0.5, vary: 0.05 });
      c.st = c.st === 'perch' ? 'turn' : 'perch'; c.t = 0;
    }
  },
  draw(c, cmd, g) {
    if (!has(g, 'wild.owl')) return false;
    cmd.sprite = frame(g, 'wild.owl', c.st === 'turn' ? 'turn' : 'perch', c.t);
    cmd.shadow = 'none'; cmd.layer = 'overhead'; cmd.sortY = c.y + 2;
    return true;
  },
};

export const OWLET: SpeciesDef = {
  sp: 'owlet', cap: 2, every: [3, 4],
  when: owlWhen,
  spawn(g, m, out, room) {
    const s = m.spot('owl_tree')!;
    for (let i = 0; i < room; i++) {
      const c = newCritter('owlet', s.tx * TILE + 8 + (i ? 9 : -8), s.ty * TILE - 2, 'perch');
      c.z = 20 + i * 4; c.alpha = 0.05; c.t = Math.random();
      out.push(c);
    }
  },
  update(c, dt, g, m) {
    c.t += dt;
    c.alpha = owlWhen(g, m) ? Math.min(1, c.alpha + dt * 0.5) : c.alpha - dt * 0.5;
    c.next -= dt;
    if (c.next <= 0) { c.next = 3 + Math.random() * 5; c.st = c.st === 'perch' ? 'turn' : 'perch'; c.t = 0; }
  },
  draw(c, cmd, g) {
    if (!has(g, 'wild.owlet')) return false;
    cmd.sprite = frame(g, 'wild.owlet', c.st === 'turn' ? 'turn' : 'perch', c.t);
    cmd.shadow = 'none'; cmd.layer = 'overhead'; cmd.sortY = c.y + 2;
    return true;
  },
};

export const WILDLIFE: readonly SpeciesDef[] = [HERON, FROG, FISH, SQUIRREL, FOX, SEROW, OWL, OWLET];
export type { Critter };
