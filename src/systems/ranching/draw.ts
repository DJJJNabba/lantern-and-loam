/**
 * Ranching drawing (every client, cosmetic only):
 *  - animal entities: `animal.<sp>` / `animal.<sp>.baby` sheets (anims idle/walk/eat/sleep/happy, `<anim>.<dir>` or
 *    `<anim>`; left mirrors right) when baked, else a small hand-built stand-in from tinted texel rects so the
 *    yard is never empty while the art lands. Ducks in water sit low inside a ripple; goats hop; babies are smaller.
 *  - products waiting on nests / trays (`ranch.product` objects): the item icon with a soft bob.
 *  - koi pond: fish shadows circling with ripples; silkhouse: moths fluttering over the trays; open/closed hatches.
 */
import type { Game } from '@/core/game';
import type { IRenderer, SpriteCmd } from '@/core/render';
import type { RGB } from '@/core/types';
import type { Entity, IMap, WorldObject } from '@/core/world';
import { Rects, whiteTexel } from '@/systems/building/site-draw';
import type { RanchCore } from './core';

const TILE = 16;

// ------------------------------------------------------------------------------------------------ stand-in bodies

type R = [number, number, number, number, number];   // x (from centre, facing right), y (from feet, up = negative), w, h, colour index
interface Body { colors: RGB[]; parts: R[]; head: R[]; legs: R[] }
const BODIES: Record<string, Body> = {
  hen: {
    colors: [[0.74, 0.4, 0.2], [0.55, 0.27, 0.13], [0.86, 0.2, 0.16], [0.95, 0.72, 0.2], [0.12, 0.08, 0.06]],
    parts: [[-5, -9, 9, 6, 0], [-6, -10, 3, 4, 1], [-4, -5, 7, 2, 1]],
    head: [[2, -13, 4, 4, 0], [3, -14, 2, 1, 2], [6, -12, 2, 1, 3], [4, -12, 1, 1, 4]],
    legs: [[-2, -3, 1, 3, 3], [1, -3, 1, 3, 3]],
  },
  duck: {
    colors: [[0.93, 0.91, 0.86], [0.55, 0.4, 0.26], [0.95, 0.55, 0.15], [0.75, 0.72, 0.66], [0.1, 0.08, 0.06]],
    parts: [[-6, -8, 11, 6, 0], [-7, -9, 3, 3, 3], [-4, -4, 8, 1, 3]],
    head: [[2, -13, 4, 5, 1], [6, -11, 3, 2, 2], [4, -12, 1, 1, 4]],
    legs: [[-2, -2, 2, 2, 2], [1, -2, 2, 2, 2]],
  },
  angora_rabbit: {
    colors: [[0.96, 0.95, 0.92], [0.82, 0.8, 0.78], [0.95, 0.62, 0.66], [0.15, 0.1, 0.1]],
    parts: [[-6, -9, 11, 8, 0], [-7, -7, 2, 4, 1], [-5, -10, 8, 2, 0], [-4, -2, 8, 2, 1]],
    head: [[2, -12, 5, 5, 0], [2, -17, 2, 5, 0], [4, -16, 1, 4, 2], [6, -10, 1, 1, 2], [5, -11, 1, 1, 3]],
    legs: [],
  },
  goat: {
    colors: [[0.94, 0.92, 0.86], [0.78, 0.75, 0.68], [0.55, 0.52, 0.48], [0.85, 0.6, 0.2], [0.12, 0.1, 0.08]],
    parts: [[-7, -13, 13, 7, 0], [-8, -12, 2, 3, 1], [-6, -7, 11, 1, 1]],
    head: [[5, -17, 4, 6, 0], [5, -19, 1, 3, 2], [7, -19, 1, 2, 2], [8, -15, 1, 1, 3], [6, -11, 2, 2, 1]],
    legs: [[-6, -6, 2, 6, 1], [-2, -6, 2, 6, 1], [2, -6, 2, 6, 1], [4, -6, 2, 6, 1]],
  },
  shaggy_cow: {
    colors: [[0.66, 0.34, 0.18], [0.5, 0.24, 0.12], [0.84, 0.6, 0.4], [0.88, 0.85, 0.75], [0.1, 0.06, 0.04]],
    parts: [[-10, -15, 18, 9, 0], [-11, -14, 2, 5, 1], [-9, -7, 16, 2, 1], [-8, -16, 12, 2, 1]],
    head: [[7, -18, 6, 7, 0], [7, -19, 6, 3, 1], [12, -14, 2, 3, 2], [6, -20, 2, 1, 3], [12, -20, 2, 1, 3]],
    legs: [[-8, -6, 3, 6, 1], [-3, -6, 3, 6, 1], [2, -6, 3, 6, 1], [5, -6, 3, 6, 1]],
  },
};

function drawStandIn(R: Rects, e: Entity, sp: string, act: string, t: number, baby: boolean, sortY: number, z: number, low: number): void {
  const b = BODIES[sp] ?? BODIES.hen!;
  const flip = e.facing === 'left' ? -1 : 1;
  const sc = baby ? 0.65 : 1;
  const walking = act === 'walk';
  const bob = walking ? (Math.floor(t * 8) % 2) : 0;
  const sleep = act === 'sleep';
  const eat = act === 'eat';
  const put = (p: R, dx: number, dy: number) => {
    const x = flip > 0 ? p[0] : -(p[0] + p[2]);
    R.rect(Math.round(e.x + (x + dx) * sc), Math.round(e.y - z + low + (p[1] + dy) * sc), Math.max(1, Math.round(p[2] * sc)), Math.max(1, Math.round(p[3] * sc)), b.colors[p[4]]!, { sortY });
  };
  if (!sleep && low === 0) for (const [i, p] of b.legs.entries()) put(p, 0, walking && i % 2 === bob ? -1 : 0);
  const dy = sleep ? 3 : -bob;
  for (const p of b.parts) put(p, 0, dy);
  const hx = eat ? 2 : 0, hy = eat ? 5 + (Math.floor(t * 6) % 2) : sleep ? 4 : 0;
  for (const p of b.head) put(p, hx, dy + hy);
}

// ------------------------------------------------------------------------------------------------ sprite sheets

const animCache = new Map<string, { anim: string | null; flip: boolean }>();
function resolveAnim(game: Game, sheet: string, act: string, facing: string): { anim: string | null; flip: boolean } {
  const key = `${sheet}|${act}|${facing}`;
  let r = animCache.get(key);
  if (r) return r;
  const S = game.sprites;
  const has = (n: string) => !!S.anim(sheet, n);
  r = { anim: null, flip: false };
  const acts = act === 'swim' ? ['swim', 'idle'] : act === 'happy' ? ['happy', 'idle'] : [act, 'idle'];
  outer: for (const a of acts) {
    for (const n of [`${a}.${facing}`, `${a}_${facing}`]) if (has(n)) { r.anim = n; break outer; }
    if (facing === 'left') for (const n of [`${a}.right`, `${a}_right`]) if (has(n)) { r.anim = n; r.flip = true; break outer; }
    if (has(a)) { r.anim = a; r.flip = facing === 'left'; break; }
  }
  animCache.set(key, r);
  return r;
}

const cmd: SpriteCmd = { sprite: '', x: 0, y: 0 };

/** Draw one animal entity (EntityKind.draw). */
export function drawAnimal(game: Game, e: Entity, r: IRenderer): void {
  const sp = String(e.data.sp ?? 'hen');
  const baby = e.data.baby === true;
  const act = String(e.data.act ?? 'idle');
  const t = e.animTime;
  const swim = act === 'swim';
  let z = 0;
  if (act === 'happy') z = Math.abs(Math.sin(t * 9)) * 4;
  else if (sp === 'goat' && act === 'idle' && (t % 3.4) < 0.36) z = Math.sin(((t % 3.4) / 0.36) * Math.PI) * 5;
  else if (sp === 'angora_rabbit' && act === 'walk') z = Math.abs(Math.sin(t * 10)) * 2.5;
  const low = swim ? 4 : 0;
  const f = whiteTexel(game.sprites);
  const R = f ? new Rects(r, f) : null;
  if (swim && R) {
    const k = (Math.sin(t * 3) + 1) / 2;
    const w = 14 + Math.round(k * 4);
    R.rect(Math.round(e.x - w / 2), Math.round(e.y + 1), w, 1, [0.85, 0.95, 1], { alpha: 0.55 - k * 0.3, layer: 'detail' });
    R.rect(Math.round(e.x - w / 2 + 2), Math.round(e.y - 1), w - 4, 1, [0.85, 0.95, 1], { alpha: 0.35, layer: 'detail' });
  }
  const sheet = baby && game.sprites.has(`animal.${sp}.baby`) ? `animal.${sp}.baby` : `animal.${sp}`;
  if (game.sprites.has(sheet)) {
    const a = resolveAnim(game, sheet, act, e.facing);
    const fr = a.anim ? game.sprites.animFrame(sheet, a.anim, t) : game.sprites.frame(sheet, 0);
    cmd.sprite = fr; cmd.frame = 0; cmd.x = e.x; cmd.y = e.y + low; cmd.layer = 'sorted'; cmd.sortY = e.y; cmd.flipX = a.flip;
    cmd.shadow = swim ? 'none' : 'blob'; cmd.z = z; cmd.alpha = 1; cmd.tint = undefined; cmd.lit = undefined; cmd.outline = null;
    cmd.scaleX = baby && sheet === `animal.${sp}` ? 0.7 : 1; cmd.scaleY = cmd.scaleX;
    r.sprite(cmd);
    return;
  }
  if (!R) return;
  if (!swim) R.rect(Math.round(e.x - 6), Math.round(e.y - 1), 12, 2, [0, 0, 0], { alpha: 0.22, layer: 'detail' });
  drawStandIn(R, e, sp, act, t, baby, e.y, z, low);
}

// ------------------------------------------------------------------------------------------------ world draw hook

const KOI: RGB[] = [[0.98, 0.52, 0.18], [0.97, 0.95, 0.9], [0.95, 0.35, 0.15], [0.98, 0.75, 0.3]];
const MOTH: RGB = [0.95, 0.93, 0.84];

function hash(n: number): number { let x = (n * 2654435761) >>> 0; x ^= x >>> 15; return (x % 1000) / 1000; }

/** Products, koi, moths and hatches on the map being drawn. */
export function ranchDrawHook(game: Game, core: RanchCore) {
  return (map: IMap, r: IRenderer): void => {
    const f = whiteTexel(game.sprites);
    const R = f ? new Rects(r, f) : null;
    const t = game.now;
    // products laid in this interior
    for (const o of map.objectsOf('animal_product')) drawProduct(game, r, o, t);
    if (!R) return;
    const bid = core.bidOfMap(map.id);
    const homes = core.homes();
    for (const h of homes) {
      if (h.map !== map.id) continue;
      if (h.kind === 'pond') drawKoi(game, r, R, h.tx, h.ty, core.animalsIn(h.bid).length, (core.s.floor[h.bid] ?? []).length, t);
      if ((h.kind === 'coop' || h.kind === 'barn') && h.door) drawHatch(R, h, core.hatchOpen(h.bid));
    }
    if (bid) {
      const h = core.home(bid);
      if (h?.kind === 'silkhouse') drawMoths(R, map, core.animalsIn(bid).length, t, game.clock.minutes);
    }
  };
}

function drawProduct(game: Game, r: IRenderer, o: WorldObject, t: number): void {
  const id = `item.${String(o.state.item ?? '')}`;
  if (!game.sprites.has(id)) return;
  const fr = game.sprites.frame(id);
  const lift = typeof o.state.lift === 'number' ? o.state.lift : 0;
  const sc = 0.75;
  const cx = o.tx * TILE + 8, by = o.ty * TILE + 14 - lift + Math.round(Math.sin(t * 2.4 + o.uid) * 0.6);
  r.sprite({ sprite: fr, x: Math.round(cx - (fr.w / 2 - fr.ax) * sc), y: Math.round(by - (fr.h - fr.ay) * sc), scaleX: sc, scaleY: sc, layer: 'sorted', sortY: o.ty * TILE + 15, shadow: 'none' });
}

/** Fish shadows circling in a koi pond (5x4 footprint), ripples, a glint when something waits in the basket. */
function drawKoi(game: Game, r: IRenderer, R: Rects, tx: number, ty: number, n: number, waiting: number, t: number): void {
  const sheet = game.sprites.has('animal.koi') ? 'animal.koi' : null;
  const anim = sheet ? (['swim.right', 'swim', 'walk.right', 'idle.right', 'idle'].find((a) => game.sprites.anim(sheet, a)) ?? null) : null;
  const cx = (tx + 2.5) * TILE, cy = (ty + 2.2) * TILE, rx = 22, ry = 10;
  const sortY = (ty + 4) * TILE + 0.5;
  const count = Math.max(n, 0);
  for (let i = 0; i < count; i++) {
    const ph = hash(i + 1) * Math.PI * 2, sp = 0.35 + hash(i + 7) * 0.3, rr = 0.45 + hash(i + 13) * 0.5;
    const a = t * sp + ph, dir = i % 2 ? 1 : -1;
    const x = cx + Math.cos(a * dir) * rx * rr, y = cy + Math.sin(a * dir) * ry * rr;
    const vx = -Math.sin(a * dir) * dir;
    const col = KOI[i % KOI.length]!;
    const fx = vx > 0 ? 1 : -1;
    R.rect(Math.round(x - 3), Math.round(y + 2), 7, 2, [0.1, 0.2, 0.3], { alpha: 0.25, sortY });             // shadow
    if (sheet) {
      const fr = anim ? game.sprites.animFrame(sheet, anim, t + i * 0.3) : game.sprites.frame(sheet, 0);
      r.sprite({ sprite: fr, x: Math.round(x), y: Math.round(y + 2), scaleX: 0.7, scaleY: 0.7, layer: 'sorted', sortY, flipX: fx < 0, alpha: 0.85, shadow: 'none', tint: [0.9, 0.96, 1] });
      continue;
    }
    R.rect(Math.round(x - 3), Math.round(y - 1), 6, 2, col, { alpha: 0.85, sortY });
    R.rect(Math.round(x - 3 - fx * 2 + (fx < 0 ? 6 : 0)), Math.round(y - 1 + (Math.floor(t * 6 + i) % 2)), 2, 2, col, { alpha: 0.7, sortY });   // tail flick
    if (i % 2 === 0) R.rect(Math.round(x - 1), Math.round(y - 1), 2, 1, [0.98, 0.97, 0.94], { alpha: 0.9, sortY });
  }
  for (let k = 0; k < 2; k++) {
    const ph = (t * 0.5 + k * 0.5) % 1;
    const w = Math.round(4 + ph * 14);
    const x = cx + (k ? 10 : -12), y = cy + (k ? 3 : -2);
    R.rect(Math.round(x - w / 2), Math.round(y), w, 1, [0.9, 0.97, 1], { alpha: 0.5 * (1 - ph), sortY });
  }
  if (waiting) {
    const tw = (Math.sin(t * 5) + 1) / 2;
    R.rect(Math.round(cx + 14), Math.round(cy - 8), 2, 2, [1, 0.95, 0.8], { alpha: 0.6 + 0.4 * tw, sortY, lit: false });
  }
}

/** Little animal hatch beside the door: a dark opening with a ramp, or shut boards. */
function drawHatch(R: Rects, h: { tx: number; ty: number; def: { size: [number, number] }; door: { tx: number; ty: number } | null }, open: boolean): void {
  if (!h.door) return;
  const mid = h.tx + h.def.size[0] / 2;
  const hx = h.door.tx + (h.door.tx + 0.5 >= mid ? -2 : 2);
  const x = hx * TILE + 4, y = (h.ty + h.def.size[1]) * TILE - 9;
  const sortY = (h.ty + h.def.size[1]) * TILE + 0.3;
  if (open) {
    R.rect(x, y, 8, 8, [0.1, 0.07, 0.06], { sortY });
    R.rect(x - 1, y + 7, 10, 2, [0.62, 0.45, 0.28], { sortY });
    R.rect(x, y + 9, 8, 2, [0.55, 0.38, 0.22], { sortY });
  } else {
    R.rect(x, y, 8, 8, [0.58, 0.4, 0.24], { sortY });
    R.rect(x, y + 2, 8, 1, [0.4, 0.27, 0.16], { sortY });
    R.rect(x, y + 5, 8, 1, [0.4, 0.27, 0.16], { sortY });
  }
  R.rect(x - 1, y - 1, 10, 1, [0.35, 0.23, 0.14], { sortY });
}

/** Moths drifting over the silkhouse trays (by day; they settle at night). */
function drawMoths(R: Rects, map: IMap, n: number, t: number, minutes: number): void {
  const awake = minutes >= 7 * 60 && minutes < 21 * 60;
  for (let i = 0; i < n; i++) {
    const s = map.spot(`slot.${i + 1}`);
    if (!s) continue;
    const bx = s.tx * TILE + 8, by = s.ty * TILE - 6;
    for (let k = 0; k < 2; k++) {
      const ph = hash(i * 3 + k) * 6.28;
      const x = bx + (awake ? Math.sin(t * 1.3 + ph) * 6 : (k ? 3 : -3));
      const y = by - (awake ? 6 + Math.sin(t * 2.1 + ph) * 4 : 0);
      const flap = awake && Math.floor(t * 12 + ph) % 2 === 0;
      R.rect(Math.round(x - (flap ? 2 : 1)), Math.round(y), flap ? 4 : 2, 1, MOTH, { sortY: s.ty * TILE + 15 });
      R.rect(Math.round(x), Math.round(y), 1, 2, [0.75, 0.7, 0.6], { sortY: s.ty * TILE + 15 });
    }
  }
}
