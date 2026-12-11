/**
 * LOCAL cosmetic creature engine (every client its own, Math.random, never replicated or saved). A small pool of
 * `Critter`s for the map the local player is viewing, cleared on map change, culled to the camera, capped by a
 * budget that shrinks on touch / low quality. Species behaviour lives in wildlife.ts and farmlife.ts.
 */
import type { Game } from '@/core/game';
import type { SpriteCmd } from '@/core/render';
import { TILE } from '@/core/types';
import type { IMap } from '@/core/world';
import { localPos, quality, view } from './util';

export type Species = 'heron' | 'frog' | 'fish' | 'squirrel' | 'fox' | 'serow' | 'owl' | 'owlet' | 'perch' | 'butterfly' | 'bee' | 'crow';

export interface Critter {
  sp: Species;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** Behaviour state name (species-specific). */
  st: string;
  /** Seconds in this state / timers. */
  t: number;
  next: number;
  facing: 1 | -1;
  alpha: number;
  /** Species extras (home, target, variant ...). */
  a: number;
  b: number;
  hx: number;
  hy: number;
  dead?: boolean;
}

/** Hard budget of live critters (× quality). */
export const BUDGET = 26;

export const newCritter = (sp: Species, x: number, y: number, st = 'idle'): Critter => ({
  sp, x, y, z: 0, vx: 0, vy: 0, vz: 0, st, t: 0, next: 0, facing: Math.random() < 0.5 ? -1 : 1, alpha: 1, a: 0, b: 0, hx: x, hy: y,
});

export interface SpeciesDef {
  sp: Species;
  /** Max alive at once (before quality scaling). */
  cap: number;
  /** Seconds between spawn attempts. */
  every: [number, number];
  /** Can this species appear on this map right now? */
  when(game: Game, map: IMap): boolean;
  /** Try to place new critters (push into `out`). */
  spawn(game: Game, map: IMap, out: Critter[], room: number): void;
  update(c: Critter, dt: number, game: Game, map: IMap, near: number): void;
  draw(c: Critter, cmd: SpriteCmd, game: Game): boolean;
}

/** Random tile inside the camera rect (+pad tiles), or null. */
export function randomTileInView(game: Game, map: IMap, pad = 1): { tx: number; ty: number } | null {
  const b = view(game);
  if (!b) return null;
  const x0 = Math.floor(b.x / TILE) - pad, y0 = Math.floor(b.y / TILE) - pad;
  const w = Math.ceil(b.w / TILE) + pad * 2, h = Math.ceil(b.h / TILE) + pad * 2;
  const tx = x0 + Math.floor(Math.random() * w), ty = y0 + Math.floor(Math.random() * h);
  return map.inBounds(tx, ty) ? { tx, ty } : null;
}

export function isBankWater(map: IMap, tx: number, ty: number): boolean {
  if (!map.inBounds(tx, ty) || !map.isWater(tx, ty)) return false;
  return (map.inBounds(tx + 1, ty) && !map.isWater(tx + 1, ty)) || (map.inBounds(tx - 1, ty) && !map.isWater(tx - 1, ty))
    || (map.inBounds(tx, ty + 1) && !map.isWater(tx, ty + 1)) || (map.inBounds(tx, ty - 1) && !map.isWater(tx, ty - 1));
}

export function isShoreLand(map: IMap, tx: number, ty: number): boolean {
  if (!map.inBounds(tx, ty) || map.isWater(tx, ty) || !map.isFree(tx, ty)) return false;
  return map.isWater(tx + 1, ty) || map.isWater(tx - 1, ty) || map.isWater(tx, ty + 1) || map.isWater(tx, ty - 1);
}

/** Nearest distance (px) from a point to any player on the map. */
export function nearestPlayer(game: Game, mapId: string, x: number, y: number): number {
  let d = Infinity;
  try {
    for (const p of game.players.onMap(mapId)) {
      const e = p.entity;
      if (!e || e.mapId !== mapId) continue;
      const k = Math.hypot(e.x - x, e.y - y);
      if (k < d) d = k;
    }
  } catch {
    const me = localPos(game);
    if (me && me.mapId === mapId) d = Math.hypot(me.x - x, me.y - y);
  }
  return d;
}

const rnd = (r: [number, number]): number => r[0] + Math.random() * (r[1] - r[0]);

export class Critters {
  readonly list: Critter[] = [];
  private mapId = '';
  private spawnT = new Map<Species, number>();
  private cmd: SpriteCmd = { sprite: 'living.px', x: 0, y: 0 };
  private bySp = new Map<Species, SpeciesDef>();
  /** Player feet on the current map this frame (flat x,y pairs; reused). */
  private pxy: number[] = [];
  drawn = 0;

  constructor(private game: Game, private species: readonly SpeciesDef[]) {
    for (const s of species) this.bySp.set(s.sp, s);
  }

  /** Nearest player distance in px, from this frame's cached positions. */
  private near(x: number, y: number): number {
    let d = Infinity;
    const p = this.pxy;
    for (let i = 0; i < p.length; i += 2) { const k = Math.hypot(p[i] - x, p[i + 1] - y); if (k < d) d = k; }
    return d;
  }

  count(sp?: Species): number { let n = 0; for (const c of this.list) if (!sp || c.sp === sp) n++; return n; }

  clear(): void { this.list.length = 0; this.spawnT.clear(); }

  update(dt: number, map: IMap | null): void {
    const g = this.game;
    if (!map) { this.clear(); this.mapId = ''; return; }
    if (map.id !== this.mapId) { this.clear(); this.mapId = map.id; }
    const q = quality(g);
    const budget = Math.floor(BUDGET * q);
    for (const s of this.species) {
      let t = (this.spawnT.get(s.sp) ?? Math.random() * 1.5) - dt;
      if (t <= 0) {
        t = rnd(s.every);
        let ok = false;
        try { ok = s.when(g, map); } catch { ok = false; }
        const cap = Math.max(1, Math.round(s.cap * q));
        const room = Math.min(cap - this.count(s.sp), budget - this.list.length);
        if (ok && room > 0) { try { s.spawn(g, map, this.list, room); } catch (e) { g.debug.log('living', 'spawn failed', s.sp, e); } }
      }
      this.spawnT.set(s.sp, t);
    }
    const b = view(g);
    this.pxy.length = 0;
    try {
      for (const p of g.players.onMap(map.id)) { const e = p.entity; if (e && e.mapId === map.id) this.pxy.push(e.x, e.y); }
    } catch { const me = localPos(g); if (me && me.mapId === map.id) this.pxy.push(me.x, me.y); }
    for (let i = this.list.length - 1; i >= 0; i--) {
      const c = this.list[i];
      const def = this.bySp.get(c.sp);
      if (def) {
        const near = this.near(c.x, c.y);
        try { def.update(c, dt, g, map, near); } catch { c.dead = true; }
      }
      // gone, faded, or far off screen
      if (b && (c.x < b.x - 160 || c.x > b.x + b.w + 160 || c.y < b.y - 160 || c.y > b.y + b.h + 160)) c.dead = true;
      if (c.dead || c.alpha <= 0.01) this.list.splice(i, 1);
    }
  }

  draw(): void {
    const g = this.game;
    this.drawn = 0;
    const r = (g as Partial<Game>).renderer;
    if (!r || !(g as Partial<Game>).sprites) return;
    const b = view(g);
    const c = this.cmd;
    for (const k of this.list) {
      if (b && (k.x < b.x - 32 || k.x > b.x + b.w + 32 || k.y - k.z < b.y - 48 || k.y > b.y + b.h + 48)) continue;
      const def = this.bySp.get(k.sp);
      if (!def) continue;
      c.frame = 0; c.flipX = false; c.scaleX = 1; c.scaleY = 1; c.rot = 0; c.alpha = k.alpha; c.tint = undefined;
      c.z = k.z; c.shadow = 'blob'; c.layer = 'sorted'; c.sortY = k.y; c.lit = true; c.pal = undefined;
      c.x = Math.round(k.x); c.y = Math.round(k.y);
      if (def.draw(k, c, g)) { r.sprite(c); this.drawn++; }
    }
  }
}
