/**
 * Farm life (LOCAL cosmetics): small birds landing on fences and scare-chime posts, butterflies over flowering crops,
 * bees commuting in little lines between hives and flowers, and a crow that hops around freshly sown, unguarded
 * seeds at dawn (the visual side of the farming system's crow rule: it never takes anything itself).
 */
import type { Game } from '@/core/game';
import { TILE } from '@/core/types';
import type { IMap, WorldObject } from '@/core/world';
import { newCritter, randomTileInView, type SpeciesDef } from './critters';
import { fx, localPos, minutes, sfx } from './util';

const fair = (g: Game): boolean => { const w = g.clock.weather; return w !== 'rain' && w !== 'storm' && w !== 'snow'; };
const warm = (g: Game): boolean => g.clock.season === 'spring' || g.clock.season === 'summer' || (g.clock.season === 'autumn' && g.clock.day < 10);
const has = (g: Game, id: string): boolean => { try { return g.sprites.has(id); } catch { return false; } };

/** Objects inside the camera rect matching a predicate (cheap: objectsIn over the view). */
function objectsInView(g: Game, m: IMap, pred: (o: WorldObject) => boolean, pad = 1): WorldObject[] {
  let b;
  try { b = g.camera.bounds; } catch { return []; }
  const area = { x: Math.floor(b.x / TILE) - pad, y: Math.floor(b.y / TILE) - pad, w: Math.ceil(b.w / TILE) + pad * 2, h: Math.ceil(b.h / TILE) + pad * 2 };
  return m.objectsIn(area).filter(pred);
}

const isPerch = (g: Game) => (o: WorldObject): boolean => {
  const d = g.world.objectDef(o.type);
  return o.type.startsWith('fence.') || d.behavior === 'scare_chime' || d.behavior === 'mailbox' || d.behavior === 'sign'
    || /scarecrow|chime|mailbox|signpost|tool_rack|well|post/.test(o.type);
};

/** Where a bird's feet go on top of an object: its sprite height (fences ~11 px, posts taller). */
function perchHeight(g: Game, o: WorldObject): number {
  const d = g.world.objectDef(o.type);
  try {
    const f = g.sprites.frame(d.sprite ?? `obj.${d.id}`, 0);
    if (f && f.h > 4) return Math.min(40, f.ay - 3);
  } catch { /* */ }
  return o.type.startsWith('fence.') ? 11 : 20;
}

const isFlowering = (g: Game) => (o: WorldObject): boolean => {
  const d = g.world.objectDef(o.type);
  if (d.behavior !== 'crop' || typeof o.state.crop !== 'string' || o.state.dead) return false;
  return typeof o.state.days === 'number' && o.state.days >= 2;
};

// ----------------------------------------------------------------------------------------------------- perched birds
export const PERCH: SpeciesDef = {
  sp: 'perch', cap: 3, every: [5, 10],
  when: (g, m) => ['farm', 'paddies', 'kettlewick', 'high_pasture', 'terrace_road'].includes(m.id) && fair(g) && minutes(g) >= 370 && minutes(g) < 1110,
  spawn(g, m, out, room) {
    const posts = objectsInView(g, m, isPerch(g), 0);
    if (!posts.length) return;
    const me = localPos(g);
    for (let i = 0; i < 6 && room > 0; i++) {
      const o = posts[Math.floor(Math.random() * posts.length)];
      const x = o.tx * TILE + 8 + (Math.random() * 6 - 3), y = o.ty * TILE + 15;
      if (me && Math.hypot(me.x - x, me.y - y) < 60) continue;
      if (out.some((c) => c.sp === 'perch' && Math.abs(c.hx - x) < 6 && Math.abs(c.hy - y) < 4)) continue;
      const c = newCritter('perch', x, y, 'arrive');
      c.hx = x; c.hy = y; c.b = perchHeight(g, o);          // perch height above the feet line
      c.z = c.b + 50; c.vz = -40; c.x = x - c.facing * 30;
      c.a = Math.floor(Math.random() * 3);                 // tone
      out.push(c); room--;
    }
  },
  update(c, dt, g, m, near) {
    c.t += dt;
    if (c.st === 'arrive') {
      c.x += (c.hx - c.x) * Math.min(1, dt * 3); c.z = Math.max(c.b, c.z + c.vz * dt);
      if (c.z <= c.b + 0.5) { c.st = 'perch'; c.next = 1 + Math.random() * 2; }
      return;
    }
    if (c.st === 'leave') { c.x += c.vx * dt; c.z += c.vz * dt; if (c.z > c.b + 120) c.dead = true; return; }
    if (near < 3 * TILE || !fair(g)) {
      c.st = 'leave'; c.vx = (Math.random() < 0.5 ? -1 : 1) * 60; c.vz = 50; c.facing = c.vx < 0 ? -1 : 1;
      sfx(g, ['res.flutter'], { x: c.x, y: c.y, mapId: m.id, local: true, volume: 0.35, throttle: 150 });
      return;
    }
    c.next -= dt;
    if (c.next <= 0) {
      c.next = 1.5 + Math.random() * 3;
      if (Math.random() < 0.3) c.facing = c.facing === 1 ? -1 : 1;
      if (Math.random() < 0.12) sfx(g, ['bird.song', 'bird.song.2'], { x: c.x, y: c.y - c.z, mapId: m.id, local: true, volume: 0.3, vary: 0.15, throttle: 2500 });
    }
  },
  draw(c, cmd, g) {
    if (!has(g, 'res.bird')) return false;
    cmd.sprite = 'res.bird';
    cmd.frame = c.st === 'perch' ? (Math.floor(c.t * 2 + c.hx) % 5 === 0 ? 1 : 0) : 3 + (Math.floor(c.t * 14) % 2);
    cmd.flipX = c.facing < 0; cmd.shadow = 'none'; cmd.sortY = c.hy + 1;
    cmd.tint = ([[1, 1, 1], [0.82, 0.86, 1], [1.05, 0.92, 0.8]] as const)[c.a] as [number, number, number];
    cmd.layer = c.z > c.b + 20 ? 'overhead' : 'sorted';
    return true;
  },
};

// ----------------------------------------------------------------------------------------------------- butterflies
export const BUTTERFLY: SpeciesDef = {
  sp: 'butterfly', cap: 4, every: [3, 6],
  when: (g, m) => ['farm', 'kettlewick', 'high_pasture', 'paddies', 'steamrest', 'shrine_ruins'].includes(m.id) && fair(g) && warm(g) && minutes(g) >= 480 && minutes(g) < 1080,
  spawn(g, m, out, room) {
    const crops = objectsInView(g, m, isFlowering(g), 0);
    let x: number, y: number;
    if (crops.length) { const o = crops[Math.floor(Math.random() * crops.length)]; x = o.tx * TILE + 8; y = o.ty * TILE + 12; }
    else {
      const t = randomTileInView(g, m, 0);
      if (!t || !/grass|meadow|flower/.test(m.terrainAt(t.tx, t.ty)) || Math.random() < 0.6) return;
      x = t.tx * TILE + 8; y = t.ty * TILE + 12;
    }
    const c = newCritter('butterfly', x, y, 'fly');
    c.hx = x; c.hy = y; c.z = 8 + Math.random() * 6; c.a = Math.random() < 0.6 ? 0 : 1; c.b = Math.random() * 10;
    out.push(c); void room;
  },
  update(c, dt, g, m, near) {
    c.t += dt;
    if (c.st === 'away') { c.x += c.vx * dt; c.z += 20 * dt; c.alpha -= dt * 0.5; return; }
    if (near < 1.5 * TILE || c.t > 30) { c.st = 'away'; c.vx = (Math.random() < 0.5 ? -1 : 1) * 30; return; }
    c.next -= dt;
    if (c.next <= 0) {                                  // new flower to visit nearby
      c.next = 2 + Math.random() * 3;
      c.hx += (Math.random() * 2 - 1) * 28; c.hy += (Math.random() * 2 - 1) * 16;
    }
    const tx = c.hx + Math.sin(c.t * 1.7 + c.b) * 8, ty = c.hy + Math.cos(c.t * 1.3 + c.b) * 4;
    c.vx = (tx - c.x) * 1.5; c.vy = (ty - c.y) * 1.5;
    c.x += c.vx * dt; c.y += c.vy * dt;
    c.z = 9 + Math.sin(c.t * 4 + c.b) * 3;
    c.facing = c.vx < 0 ? -1 : 1;
  },
  draw(c, cmd, g) {
    if (!has(g, 'living.butterfly')) return false;
    cmd.sprite = 'living.butterfly';
    cmd.frame = c.a * 2 + (Math.floor(c.t * 9 + c.b) % 2);
    cmd.layer = 'sorted'; cmd.sortY = c.y + 2;
    return true;
  },
};

// ----------------------------------------------------------------------------------------------------- bees
const isHive = (o: WorldObject): boolean => o.type === 'machine.bee_hive' || o.type.includes('bee_skep') || o.type.includes('beehive');

export const BEE: SpeciesDef = {
  sp: 'bee', cap: 6, every: [1.6, 3],
  when: (g, m) => fair(g) && warm(g) && minutes(g) >= 450 && minutes(g) < 1110 && m.def.kind === 'outdoor',
  spawn(g, m, out, room) {
    const hives = objectsInView(g, m, isHive, 2);
    if (!hives.length || room < 2) return;
    const h = hives[Math.floor(Math.random() * hives.length)];
    const hx = h.tx * TILE + 8, hy = h.ty * TILE + 10;
    // a flower or crop within ~8 tiles, else a point on the grass
    const crops = objectsInView(g, m, isFlowering(g), 2).filter((o) => Math.hypot(o.tx - h.tx, o.ty - h.ty) < 9);
    let fx0: number, fy0: number;
    if (crops.length) { const o = crops[Math.floor(Math.random() * crops.length)]; fx0 = o.tx * TILE + 8; fy0 = o.ty * TILE + 8; }
    else { const a = Math.random() * Math.PI * 2; fx0 = hx + Math.cos(a) * 70; fy0 = hy + Math.sin(a) * 40; }
    const n = Math.min(room, 2 + (Math.random() < 0.5 ? 1 : 0));
    const outbound = Math.random() < 0.5;
    for (let i = 0; i < n; i++) {
      const c = newCritter('bee', outbound ? hx : fx0, outbound ? hy : fy0, 'fly');
      c.hx = outbound ? fx0 : hx; c.hy = outbound ? fy0 : hy;   // destination
      c.t = -i * 0.35;                                           // a little line, one behind the other
      c.z = 10; c.b = Math.random() * 6;
      out.push(c);
    }
    if (Math.random() < 0.3) sfx(g, ['animal.bees'], { x: hx, y: hy, mapId: m.id, local: true, volume: 0.25, throttle: 4000 });
  },
  update(c, dt) {
    c.t += dt;
    if (c.t < 0) { c.alpha = 0.5; return; }   // waiting its turn in the line (not drawn yet)
    c.alpha = 1;
    const dx = c.hx - c.x, dy = c.hy - c.y;
    const d = Math.hypot(dx, dy);
    if (d < 3) { c.st = 'hover'; c.next += dt; if (c.next > 1.2) c.dead = true; return; }
    const sp = 34;
    c.x += (dx / d) * sp * dt + Math.sin(c.t * 9 + c.b) * 0.4;
    c.y += (dy / d) * sp * dt + Math.cos(c.t * 7 + c.b) * 0.3;
    c.z = 10 + Math.sin(c.t * 5 + c.b) * 2;
    c.facing = dx < 0 ? -1 : 1;
  },
  draw(c, cmd, g) {
    if (c.t < 0 || !has(g, 'living.bee')) return false;
    cmd.sprite = 'living.bee'; cmd.frame = Math.floor(c.t * 20) % 2; cmd.flipX = c.facing < 0; cmd.shadow = 'none';
    cmd.layer = 'sorted'; cmd.sortY = c.y + 4;
    return true;
  },
};

// ----------------------------------------------------------------------------------------------------- crow
const isSeed = (g: Game) => (o: WorldObject): boolean => {
  const d = g.world.objectDef(o.type);
  return d.behavior === 'crop' && typeof o.state.crop === 'string' && !o.state.dead && (typeof o.state.days !== 'number' || o.state.days < 1.5);
};

export const CROW: SpeciesDef = {
  sp: 'crow', cap: 1, every: [12, 22],
  when: (g, m) => m.id === 'farm' && minutes(g) >= 360 && minutes(g) < 600 && g.clock.weather !== 'storm',
  spawn(g, m, out) {
    const seeds = objectsInView(g, m, isSeed(g), 0);
    if (seeds.length < 2) return;
    const near = objectsInView(g, m, (o) => g.world.objectDef(o.type).behavior === 'scare_chime', 6);
    const free = seeds.filter((s) => !near.some((n) => Math.hypot(n.tx - s.tx, n.ty - s.ty) < 7));
    if (!free.length) return;
    const o = free[Math.floor(Math.random() * free.length)];
    const me = localPos(g);
    const x = o.tx * TILE + 8, y = o.ty * TILE + 14;
    if (me && Math.hypot(me.x - x, me.y - y) < 80) return;
    const c = newCritter('crow', x - 40, y, 'arrive');
    c.hx = x; c.hy = y; c.z = 60; c.facing = 1;
    out.push(c);
  },
  update(c, dt, g, m, near) {
    c.t += dt;
    if (c.st === 'arrive') {
      c.x += (c.hx - c.x) * Math.min(1, dt * 2); c.z = Math.max(0, c.z - 50 * dt);
      if (c.z <= 0) { c.st = 'peck'; c.next = 1; sfx(g, ['crow.caw'], { x: c.x, y: c.y, mapId: m.id, local: true, volume: 0.45, vary: 0.1 }); }
      return;
    }
    if (c.st === 'flee') { c.x += c.vx * dt; c.z += 60 * dt; if (c.z > 150) c.dead = true; return; }
    if (near < 4 * TILE || c.t > 40) {
      c.st = 'flee'; c.vx = (Math.random() < 0.5 ? -1 : 1) * 70; c.facing = c.vx < 0 ? -1 : 1;
      sfx(g, ['crow.flee'], { x: c.x, y: c.y, mapId: m.id, local: true, volume: 0.5 });
      fx(g, 'feathers', c.x, c.y - 4, { count: 2, mapId: m.id, local: true });
      return;
    }
    c.next -= dt;
    if (c.st === 'hop') {
      c.x += c.facing * 22 * dt; c.z = Math.sin(Math.min(1, (0.3 - c.next) / 0.3) * Math.PI) * 3;
      if (c.next <= 0) { c.st = 'peck'; c.z = 0; c.next = 0.6 + Math.random(); }
      return;
    }
    if (c.next <= 0) {
      const r = Math.random();
      if (r < 0.4) { c.st = 'hop'; c.next = 0.3; if (Math.abs(c.x - c.hx) > 20) c.facing = c.x > c.hx ? -1 : 1; else if (Math.random() < 0.4) c.facing = c.facing === 1 ? -1 : 1; }
      else { c.st = r < 0.85 ? 'peck' : 'stand'; c.next = 0.5 + Math.random() * 1.2; if (r > 0.93) sfx(g, ['crow.caw'], { x: c.x, y: c.y, mapId: m.id, local: true, volume: 0.35, vary: 0.15, throttle: 3000 }); }
    }
  },
  draw(c, cmd, g) {
    if (!has(g, 'living.crow')) return false;
    cmd.sprite = 'living.crow';
    cmd.frame = c.st === 'arrive' || c.st === 'flee' ? 3 + (Math.floor(c.t * 10) % 2) : c.st === 'hop' ? 2 : c.st === 'peck' ? (Math.floor(c.t * 3) % 2) : 0;
    cmd.flipX = c.facing < 0;
    cmd.layer = c.z > 30 ? 'overhead' : 'sorted';
    return true;
  },
};

export const FARMLIFE: readonly SpeciesDef[] = [PERCH, BUTTERFLY, BEE, CROW];
