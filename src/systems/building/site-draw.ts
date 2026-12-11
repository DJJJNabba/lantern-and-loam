/**
 * Construction sites, drawn from existing sprites (no scaffold art exists yet): a pale "blueprint" of the finished
 * building that firms up as the days pass, a timber frame of poles, beams and braces, two canvas tarps, a ladder,
 * the wood pile / crate stack yard props and — by day — Ilka hammering away (`char.ilka`, `use.<dir>`), with dust
 * puffs and hammer taps (local cosmetics). The same frame wraps a building that is being upgraded.
 * Poles/tarps are a 1x1 white atlas texel scaled and tinted (same trick as the world-basics placement plate).
 */
import type { Game } from '@/core/game';
import type { Frame, ISpriteStore } from '@/core/art';
import { PAL_WHITE } from '@/core/art';
import type { IRenderer, Layer, SpriteCmd } from '@/core/render';
import type { RGB } from '@/core/types';
import type { IMap, WorldObject } from '@/core/world';
import type { BuildingCore } from './core';
import { buildingDef, objectIdOf } from './data';

const TILE = 16;
const texels = new WeakMap<object, Frame | null>();

/** A 1x1 opaque white texel of the atlas, cached per atlas. */
export function whiteTexel(sprites: ISpriteStore | undefined): Frame | null {
  const atlas = sprites?.atlas;
  if (!atlas) return null;
  if (texels.has(atlas)) return texels.get(atlas)!;
  let found: Frame | null = null;
  outer: for (let p = 0; p < atlas.pages.length; p++) {
    const img = atlas.pages[p]!;
    for (let i = 0; i < img.idx.length; i++) {
      if (img.idx[i] !== PAL_WHITE || (img.alpha && img.alpha[i] !== 255)) continue;
      found = { sprite: 'building.texel', index: 0, page: p, x: i % img.w, y: Math.floor(i / img.w), w: 1, h: 1, ax: 0, ay: 0 };
      break outer;
    }
  }
  texels.set(atlas, found);
  return found;
}

/** Draws tinted rectangles in world px with the white texel. */
export class Rects {
  private readonly cmd: SpriteCmd = { sprite: '', x: 0, y: 0 };
  constructor(private readonly r: IRenderer, private readonly f: Frame) {}
  rect(x: number, y: number, w: number, h: number, tint: RGB, o: { alpha?: number; layer?: Layer; sortY?: number; rot?: number; lit?: boolean } = {}): void {
    const c = this.cmd;
    c.sprite = this.f; c.frame = 0; c.x = x; c.y = y; c.scaleX = w; c.scaleY = h; c.tint = tint; c.alpha = o.alpha ?? 1;
    c.layer = o.layer ?? 'sorted'; c.sortY = o.sortY ?? y + h; c.rot = o.rot ?? 0; c.lit = o.lit ?? true; c.shadow = 'none';
    c.flipX = false; c.outline = null; c.z = 0;
    this.r.sprite(c);
  }
}

const WOOD: RGB = [0.62, 0.43, 0.25];
const WOOD_DARK: RGB = [0.42, 0.28, 0.17];
const TARP: RGB = [0.88, 0.82, 0.64];
const TARP_SHADE: RGB = [0.7, 0.62, 0.46];
const BLUEPRINT: RGB = [0.66, 0.78, 1];

export interface SiteSpec { tx: number; ty: number; w: number; h: number; sprite: string | null; progress: number; seed: number; overlay: boolean }

/** Sites on a map: construction objects and buildings being upgraded (cached per map version). */
export function sitesOn(game: Game, core: BuildingCore, map: IMap): SiteSpec[] {
  const out: SiteSpec[] = [];
  const job = core.s.job;
  const today = game.clock.dayIndex;
  const prog = (start: number, ready: number) => Math.max(0, Math.min(1, (today - start + 0.5) / Math.max(1, ready - start)));
  for (const o of map.objectsOf('construction_site')) {
    const id = typeof o.state.building === 'string' ? o.state.building : '';
    const def = buildingDef(game, id);
    if (!def) continue;
    const start = typeof o.state.start === 'number' ? o.state.start : today, ready = typeof o.state.ready === 'number' ? o.state.ready : today + 1;
    out.push({ tx: o.tx, ty: o.ty, w: def.size[0], h: def.size[1], sprite: objectIdOf(def), progress: prog(start, ready), seed: o.uid, overlay: false });
  }
  if (job && job.kind === 'upgrade' && job.map === map.id) {
    const o = core.objectOfJob(job);
    const def = o ? game.world.objectDef(o.type) : null;
    if (o && def) { const [w, h] = def.size ?? [1, 1]; out.push({ tx: o.tx, ty: o.ty, w, h, sprite: null, progress: prog(job.start, job.ready), seed: o.uid, overlay: true }); }
  }
  return out;
}

/** Draw one site. `worker` = draw Ilka hammering at the front-left corner. */
export function drawSite(game: Game, r: IRenderer, rects: Rects, s: SiteSpec, worker: boolean): void {
  const x0 = s.tx * TILE, yb = (s.ty + s.h) * TILE, W = s.w * TILE;
  const H = s.h * TILE + 14;
  const top = yb - H;
  const back = s.ty * TILE + 6;        // back row sorts behind the player walking past the front
  // blueprint of the finished building, firming up day by day
  if (s.sprite && game.sprites.has(s.sprite)) {
    r.sprite({ sprite: s.sprite, x: x0 + W / 2, y: yb, layer: 'sorted', sortY: back, alpha: 0.18 + 0.4 * s.progress, tint: BLUEPRINT, lit: true, shadow: 'none' });
  } else if (!s.overlay) {
    rects.rect(x0 + 2, yb - 10, W - 4, 8, [0.55, 0.5, 0.42], { sortY: back, alpha: 0.8 });   // stone footing
  }
  // posts
  const posts = Math.max(3, s.w);
  const step = (W - 6) / (posts - 1);
  for (let i = 0; i < posts; i++) {
    const px = Math.round(x0 + 2 + i * step);
    rects.rect(px, top + 4, 2, H - 4, WOOD_DARK, { sortY: back });                // back row
    rects.rect(px + 1, top + 10, 2, H - 10, WOOD, { sortY: yb - 1 });             // front row
  }
  // beams
  for (const k of [0.32, 0.66]) {
    const y = Math.round(top + 10 + (H - 10) * k);
    rects.rect(x0 + 1, y, W - 2, 2, WOOD, { sortY: yb - 1 });
    rects.rect(x0 + 1, y + 2, W - 2, 1, WOOD_DARK, { sortY: yb - 1 });
  }
  rects.rect(x0, top + 8, W, 3, WOOD, { sortY: yb - 1 });
  // braces (rotated poles)
  const span = Math.min(step, 40);
  for (let i = 0; i < posts - 1; i += 2) {
    const px = x0 + 3 + i * step;
    rects.rect(px, top + 12, 2, Math.hypot(span, H * 0.32) | 0, WOOD_DARK, { sortY: yb - 1, rot: -Math.atan2(span, H * 0.32) });
  }
  // tarps: two hanging canvases with a shaded fold
  const tw = Math.max(18, Math.round(W * 0.34));
  const tarps = [[x0 + 4, 0.38], [x0 + W - tw - 6, 0.52]] as const;
  for (const [tx, hk] of tarps) {
    const th = Math.round((H - 14) * hk);
    rects.rect(tx, top + 11, tw, th, TARP, { sortY: yb - 0.5 });
    rects.rect(tx, top + 11, tw, 2, TARP_SHADE, { sortY: yb - 0.4 });
    rects.rect(tx + Math.round(tw * 0.55), top + 13, 2, th - 2, TARP_SHADE, { sortY: yb - 0.4, alpha: 0.7 });
    rects.rect(tx, top + 11 + th, tw, 1, TARP_SHADE, { sortY: yb - 0.4 });
  }
  // ladder against the front
  const lx = x0 + W - 14;
  rects.rect(lx, top + 6, 1, H - 6, WOOD, { sortY: yb });
  rects.rect(lx + 6, top + 6, 1, H - 6, WOOD, { sortY: yb });
  for (let y = top + 10; y < yb - 2; y += 6) rects.rect(lx, y, 7, 1, WOOD_DARK, { sortY: yb });
  // yard props
  if (!s.overlay) {
    if (game.sprites.has('obj.yard.wood_pile')) r.sprite({ sprite: 'obj.yard.wood_pile', x: x0 - 6, y: yb + 4, layer: 'sorted', sortY: yb + 4, shadow: 'blob' });
    if (game.sprites.has('obj.yard.crate_stack')) r.sprite({ sprite: 'obj.yard.crate_stack', x: x0 + W + 6, y: yb + 2, layer: 'sorted', sortY: yb + 2, shadow: 'blob' });
  }
  if (worker) drawWorker(game, r, x0 + 10, yb + 6);
}

/** Ilka at work: her sheet's `use.right` (else idle) with a small bob; dust + hammer taps are emitted by the system. */
function drawWorker(game: Game, r: IRenderer, x: number, y: number): void {
  const sheet = game.sprites.has('char.ilka') ? 'char.ilka' : null;
  if (!sheet) return;
  const t = game.now;
  const anim = game.sprites.anim(sheet, 'use.right') ? 'use.right' : game.sprites.anim(sheet, 'use.up') ? 'use.up' : 'idle.down';
  const f = game.sprites.animFrame(sheet, anim, (t % 1.6) < 1 ? t : 0);
  r.sprite({ sprite: f, x, y, layer: 'sorted', sortY: y, shadow: 'blob' });
}

/** Is the work cosmetic visible now (by day, not in a storm)? */
export function workHours(game: Game): boolean {
  const m = game.clock.minutes;
  return m >= 9 * 60 && m < 17 * 60 && game.clock.weather !== 'storm';
}

export function siteWorkerAt(s: SiteSpec): { x: number; y: number } { return { x: s.tx * TILE + 10, y: (s.ty + s.h) * TILE + 6 }; }

/** Objects (WorldObject) that are construction sites. */
export const isSite = (o: WorldObject): boolean => o.type.startsWith('site.');
