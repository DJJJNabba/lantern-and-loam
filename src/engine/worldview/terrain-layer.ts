/**
 * Terrain drawing for one map: precomputes the dual-grid cell layers, wall frames and art per terrain once (rebuilt on
 * terrain ops / atlas changes), then submits only the visible cells each frame with no allocations.
 */
import type { Frame } from '@/core/art';
import type { IRenderer, SpriteCmd } from '@/core/render';
import type { TerrainDef } from '@/core/schema/world';
import type { RGB } from '@/core/types';
import { TILE } from '@/core/types';
import type { IMap } from '@/core/world';
import { buildUnder, cellCorners, dualLayers, gridFrame, hash2, interiorWallFrame, modeOf, TileMode, wallFrame, type TerrainGrid } from './autotile';
import { resolveTerrainArt, singleFrame, type ArtQuery, type TerrainArt } from './terrain-art';

const VOID: TerrainDef = { id: 'void', kind: 'void', priority: 0, autotile: 'single' };

export class TerrainLayer {
  map: IMap | null = null;
  w = 0;
  h = 0;
  /** Terrain index per tile, local to this layer. */
  tile = new Int32Array(0);
  defs: TerrainDef[] = [];
  arts: TerrainArt[] = [];
  private under = new Int32Array(0);
  private cellN = new Uint8Array(0);
  private cellT = new Int32Array(0);
  private cellM = new Uint8Array(0);
  private cellW = new Int32Array(0);
  /** Water corner mask per cell (shore frames). */
  private cellWM = new Uint8Array(0);
  /** Second (deeper) water terrain in a mixed-water cell and its corner mask TL1 TR2 BL4 BR8 (soft deep/shallow blend). */
  private cellW2 = new Int32Array(0);
  private cellWK = new Uint8Array(0);
  /** Precomputed frame of wall / single (crossing, floor) tiles, -1 for other tiles. */
  private wallF = new Int32Array(0);
  private artsFor: unknown = null;
  dirty = true;
  /** Count of sprite commands submitted by the last draw. */
  submitted = 0;
  private readonly cmd: SpriteCmd = { sprite: '', x: 0, y: 0, alpha: 1 };
  private readonly flatCmd: SpriteCmd = { sprite: '', x: 0, y: 0, layer: 'ground', pal: 0, scaleX: 1, scaleY: 1 };
  private readonly corners = new Int32Array(4);
  private readonly lt = new Int32Array(4);
  private readonly lm = new Uint8Array(4);
  private readonly water = { t: -1, m: 0 };

  constructor(private readonly defOf: (id: string) => TerrainDef | undefined) {}

  /** (Re)build caches if the map changed, terrain changed, or the art query (atlas) changed. */
  sync(map: IMap, artKey: unknown, q: ArtQuery): void {
    if (map !== this.map || this.dirty) this.rebuildGrid(map);
    if (artKey !== this.artsFor) { this.artsFor = artKey; this.arts = this.defs.map((d) => resolveTerrainArt(d, q)); this.rebuildWalls(); }
  }

  private rebuildGrid(map: IMap): void {
    this.map = map; this.dirty = false;
    const w = (this.w = map.width), h = (this.h = map.height);
    const ids = new Map<string, number>();
    const defs: TerrainDef[] = [];
    if (this.tile.length !== w * h) this.tile = new Int32Array(w * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const id = map.terrainAt(x, y);
        let i = ids.get(id);
        if (i === undefined) { i = defs.length; ids.set(id, i); defs.push((map.terrainDef?.(x, y)) ?? this.defOf(id) ?? { ...VOID, id, kind: 'ground', autotile: 'dual', priority: 1 }); }
        this.tile[y * w + x] = i;
      }
    // keep previously resolved art if the terrain set is unchanged
    const same = defs.length === this.defs.length && defs.every((d, i) => d.id === this.defs[i]?.id);
    this.defs = defs;
    if (!same) this.artsFor = null;
    const g = this.grid();
    this.under = buildUnder(g, this.under);
    const n = (w + 1) * (h + 1);
    if (this.cellN.length !== n) {
      this.cellN = new Uint8Array(n); this.cellT = new Int32Array(n * 4); this.cellM = new Uint8Array(n * 4); this.cellW = new Int32Array(n);
      this.cellWM = new Uint8Array(n); this.cellW2 = new Int32Array(n); this.cellWK = new Uint8Array(n);
    }
    const def = (t: number): TerrainDef => defs[t] ?? VOID;
    for (let j = 0; j <= h; j++)
      for (let i = 0; i <= w; i++) {
        const c = j * (w + 1) + i;
        cellCorners(this.under, w, h, i, j, this.corners);
        const k = dualLayers(this.corners, def, this.lt, this.lm, this.water);
        this.cellN[c] = k;
        this.cellW[c] = this.water.t;
        this.cellWM[c] = this.water.m;
        // deep/shallow mix: the other water terrain present in the corners (lowest priority wins), by corner count
        let w2 = -1, k2 = 0;
        if (this.water.t >= 0) {
          for (let q = 0; q < 4; q++) {
            const t = this.corners[q];
            if (t < 0 || t === this.water.t || modeOf(def(t)) !== TileMode.Water) continue;
            if (w2 < 0 || def(t).priority < def(w2).priority) { w2 = t; k2 = 0; }
          }
          // corner mask (TL1 TR2 BL4 BR8) of the second water set
          if (w2 >= 0) for (let q = 0; q < 4; q++) if (this.corners[q] === w2) k2 |= 1 << q;
        }
        this.cellW2[c] = w2; this.cellWK[c] = k2;
        for (let q = 0; q < k; q++) { this.cellT[c * 4 + q] = this.lt[q]; this.cellM[c * 4 + q] = this.lm[q]; }
      }
    if (this.artsFor) this.rebuildWalls();
  }

  private grid(): TerrainGrid {
    const { w, h, tile, defs } = this;
    return { w, h, at: (x, y) => tile[y * w + x], def: (t) => defs[t] ?? VOID };
  }

  private rebuildWalls(): void {
    const { w, h, tile } = this;
    if (this.wallF.length !== w * h) this.wallF = new Int32Array(w * h);
    const g = this.grid();
    for (let i = 0; i < w * h; i++) {
      const a = this.arts[tile[i]];
      const x = i % w, y = Math.floor(i / w);
      if (a && a.kind === 'wall') this.wallF[i] = a.cap !== undefined ? interiorWallFrame(g, x, y, { ...a.wall, cap: a.cap }) : wallFrame(g, x, y, a.wall);
      else if (a && a.kind === 'single' && (a.mode === TileMode.Single || a.mode === TileMode.None)) {
        this.wallF[i] = a.grid ? gridFrame(g, x, y, a.grid) : singleFrame(a, a.variants > 1 ? hash2(x, y, 3) % a.variants : 0);
      } else this.wallF[i] = -1;
    }
  }

  /** Mark dirty after a terrain op on this map. */
  invalidate(): void { this.dirty = true; }

  /**
   * Submit visible terrain. Tile range is inclusive and clamped. `white` = a solid white frame (flat fallbacks), or
   * null to skip flat tiles.
   */
  /** Frame lookup (the sprite store's `frame`): enables the per-quadrant deep/shallow blend. */
  frameOf: ((id: string, index: number) => Frame) | null = null;
  private readonly quads = new WeakMap<Frame, Frame[]>();
  /** Sub-blocks per cell side for the deep/shallow blend (4 = 4x4 px blocks, 2 = 8x8). */
  blendDiv = 4;
  /** Block k (row-major, `blendDiv`² of them) of a 16x16 water frame, as its own Frame (cached). */
  private quadrant(f: Frame, k: number): Frame {
    let a = this.quads.get(f);
    const n = this.blendDiv, s = 16 / n;
    if (!a || a.length !== n * n) {
      a = Array.from({ length: n * n }, (_, i) => ({ ...f, x: f.x + (i % n) * s, y: f.y + Math.floor(i / n) * s, w: s, h: s, ax: 0, ay: 0 }));
      this.quads.set(f, a);
    }
    return a[k]!;
  }

  draw(r: IRenderer, tx0: number, ty0: number, tx1: number, ty1: number, white: Frame | null): void {
    const { w, h } = this;
    let count = 0;
    if (!w || !h) return;
    const x0 = Math.max(0, tx0), y0 = Math.max(0, ty0), x1 = Math.min(w, tx1 + 1), y1 = Math.min(h, ty1 + 1);
    const cmd = this.cmd;
    // ---- dual cells (water under land)
    for (let j = y0; j <= y1; j++)
      for (let i = x0; i <= x1; i++) {
        const c = j * (w + 1) + i;
        const px = i * TILE - TILE / 2, py = j * TILE - TILE / 2;
        const wt = this.cellW[c];
        const hv = hash2(i, j, 7);
        if (wt >= 0) {
          const a = this.arts[wt];
          if (a.kind === 'single') {
            cmd.sprite = a.sprite; cmd.frame = singleFrame(a, a.variants > 1 ? hv % a.variants : 0);
            cmd.x = px; cmd.y = py; cmd.layer = 'water';
            r.sprite(cmd); count++;
            // mixed deep/shallow cell: the deeper set fades in by the share of its corners (no hard square edges)
            const w2 = this.cellW2[c];
            if (w2 >= 0) {
              const a2 = this.arts[w2];
              if (a2.kind === 'single') {
                // per 4x4 block, alpha = the corner mask bilinearly interpolated at the block centre (smoothstepped),
                // so the deep set fades in over ~1 tile in small steps instead of 16 px squares at 25 % steps
                const f2 = singleFrame(a2, a2.variants > 1 ? hv % a2.variants : 0);
                const m = this.cellWK[c];
                const fr = this.frameOf?.(a2.sprite, f2);
                if (!fr || fr.w < 16 || fr.h < 16) {
                  // no frame access (tests / odd art): whole-cell alpha by corner share
                  cmd.sprite = a2.sprite; cmd.frame = f2; cmd.alpha = ((m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1) + ((m >> 3) & 1)) / 4;
                  r.sprite(cmd); count++; cmd.alpha = 1;
                } else {
                  const tl = m & 1, tr = (m >> 1) & 1, bl = (m >> 2) & 1, br = (m >> 3) & 1;
                  const n = this.blendDiv, bs = 16 / n;
                  for (let q = 0; q < n * n; q++) {
                    const qx = q % n, qy = (q - qx) / n;
                    const wx = (qx + 0.5) / n, wy = (qy + 0.5) / n;
                    // bilinear corner mask, eased so the middle of the fade is not a flat 50 % band
                    let al = (tl * (1 - wx) + tr * wx) * (1 - wy) + (bl * (1 - wx) + br * wx) * wy;
                    al = al * al * (3 - 2 * al);
                    if (al <= 0.02) continue;
                    cmd.sprite = this.quadrant(fr, q); cmd.frame = 0;
                    cmd.x = px + qx * bs; cmd.y = py + qy * bs; cmd.alpha = al;
                    r.sprite(cmd); count++;
                  }
                  cmd.alpha = 1; cmd.x = px; cmd.y = py;
                }
              }
            }
          } else if (a.kind === 'flat' && white) { this.flat(r, white, px, py, 15, a.color, 'water'); count++; }
        }
        const n = this.cellN[c];
        for (let k = 0; k < n; k++) {
          const t = this.cellT[c * 4 + k], m = this.cellM[c * 4 + k];
          const a = this.arts[t];
          if (a.kind === 'dual') {
            cmd.sprite = a.sprite; cmd.frame = (a.variants > 1 ? (hv >>> 3) % a.variants : 0) * 16 + m;
            cmd.x = px; cmd.y = py; cmd.layer = 'ground';
            r.sprite(cmd); count++;
          } else if (a.kind === 'flat' && white) count += this.flat(r, white, px, py, m, a.color, 'ground');
        }
        // shore: the water set's edge frame (bank lip, waterline, foam) over the land; ground layer, before the
        // world-grid pass so bridges and stairs stay on top
        const wm = this.cellWM[c];
        if (wt >= 0 && n > 0 && wm !== 15 && wm !== 0) {
          const a = this.arts[wt];
          if (a.kind === 'single' && a.edge) {
            cmd.sprite = a.edge; cmd.frame = (a.variants > 1 ? hv % a.variants : 0) * 16 + wm;
            cmd.x = px; cmd.y = py; cmd.layer = 'ground';
            r.sprite(cmd); count++;
          }
        }
      }
    // ---- world-grid tiles: single terrains (stairs, bridges, floors) and walls
    const xe = Math.min(w - 1, tx1), ye = Math.min(h - 1, ty1);
    for (let ty = y0; ty <= ye; ty++)
      for (let tx = x0; tx <= xe; tx++) {
        const i = ty * w + tx, t = this.tile[i];
        const a = this.arts[t];
        if (!a) continue;
        const mode = a.mode;
        if (mode !== TileMode.Single && mode !== TileMode.Wall && !(mode === TileMode.None && a.kind === 'single')) continue;
        const px = tx * TILE, py = ty * TILE;
        if (a.kind === 'single') {
          cmd.sprite = a.sprite; cmd.frame = this.wallF[i];
          cmd.x = px; cmd.y = py; cmd.layer = 'ground';
          r.sprite(cmd); count++;
        } else if (a.kind === 'wall') {
          cmd.sprite = a.sprite; cmd.frame = this.wallF[i];
          cmd.x = px; cmd.y = py; cmd.layer = 'ground';
          r.sprite(cmd); count++;
        } else if (a.kind === 'flat' && white) {
          if (mode === TileMode.Wall) {
            // cap (top surface) on the first row of a wall band, darker face below
            const top = ty === 0 || this.tile[i - w] !== t;
            if (top) {
              this.rect(r, white, px, py, TILE, 5, a.color, 'ground');
              this.rect(r, white, px, py + 5, TILE, TILE - 5, a.face, 'ground'); count += 2;
            } else { this.rect(r, white, px, py, TILE, TILE, a.face, 'ground'); count++; }
          } else {
            this.rect(r, white, px, py, TILE, TILE, a.color, 'ground'); count++;
            if (a.pattern) {
              // 4 px treads / planks with a dark seam: enough to read as stairs or a walkway
              for (let k = 3; k < TILE; k += 4) { this.rect(r, white, px, py + k, TILE, 1, a.face, 'ground'); count++; }
            }
          }
        }
      }
    this.submitted = count;
  }

  private flat(r: IRenderer, white: Frame, px: number, py: number, m: number, col: RGB, layer: 'ground' | 'water'): number {
    if (m === 15) { this.rect(r, white, px, py, TILE, TILE, col, layer); return 1; }
    let n = 0;
    const H = TILE / 2;
    if (m & 1) { this.rect(r, white, px, py, H, H, col, layer); n++; }
    if (m & 2) { this.rect(r, white, px + H, py, H, H, col, layer); n++; }
    if (m & 4) { this.rect(r, white, px, py + H, H, H, col, layer); n++; }
    if (m & 8) { this.rect(r, white, px + H, py + H, H, H, col, layer); n++; }
    return n;
  }

  private rect(r: IRenderer, white: Frame, x: number, y: number, w: number, h: number, col: RGB, layer: 'ground' | 'water'): void {
    const c = this.flatCmd;
    c.sprite = white; c.x = x; c.y = y; c.layer = layer;
    c.scaleX = w / white.w; c.scaleY = h / white.h; c.tint = col;
    r.sprite(c);
  }

  /** Precomputed frame of a wall / single tile (-1 otherwise; for tools/tests). */
  frameAt(tx: number, ty: number): number {
    if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) return -1;
    return this.wallF[ty * this.w + tx];
  }

  /** Terrain def at a tile (null outside). */
  defAt(tx: number, ty: number): TerrainDef | null {
    if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) return null;
    return this.defs[this.tile[ty * this.w + tx]] ?? null;
  }

  /** Mode of the terrain at a tile (for tools/tests). */
  modeAt(tx: number, ty: number): TileMode {
    if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) return TileMode.None;
    return modeOf(this.defs[this.tile[ty * this.w + tx]] ?? VOID);
  }
}
