/**
 * Soil rendering (world draw hook, every client): dual-grid `soil.tilled` with `soil.tilled.wet` over the watered
 * part, `soil.paddy_bund` banks around paddies and `soil.fert.*` speckles. Tile flags are cached per map revision
 * (a typed array, rebuilt only when the map changes); the per-frame loop allocates nothing.
 */
import type { SpriteCmd } from '@/core/render';
import { TILE } from '@/core/types';
import type { IMap } from '@/core/world';
import type { Rect } from '@/core/types';
import type { IRenderer } from '@/core/render';
import type { Farm } from './farm';
import { SOIL_LAYER, type SoilTile } from './types';

const TILLED = 1, WET = 2, PADDY = 4;
/** Fertilizer overlay codes (stored in the upper bits): 1..3 quality tier, 4..5 speed, 6..7 retain, 8 mist. */
const FERT_SPRITES: readonly [string, number][] = [
  ['', 0], ['soil.fert.quality', 0], ['soil.fert.quality', 1], ['soil.fert.quality', 2], ['soil.fert.speed', 0],
  ['soil.fert.speed', 1], ['soil.fert.retain', 0], ['soil.fert.retain', 1], ['soil.fert.mist', 0],
];

interface Cache { rev: number; w: number; h: number; flags: Uint8Array; fert: Uint8Array; any: boolean }

/** Pure: corner mask of the dual-grid display cell (i, j) for tiles where `has` is true (TL=1 TR=2 BL=4 BR=8). */
export function cellMask(has: (tx: number, ty: number) => boolean, i: number, j: number): number {
  return (has(i - 1, j - 1) ? 1 : 0) | (has(i, j - 1) ? 2 : 0) | (has(i - 1, j) ? 4 : 0) | (has(i, j) ? 8 : 0);
}

const hash = (x: number, y: number): number => {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + 0x51ed) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
};

export class SoilPainter {
  private readonly caches = new Map<string, Cache>();
  private readonly cmd: SpriteCmd = { sprite: '', x: 0, y: 0, layer: 'ground' };
  private has: { tilled: boolean; wet: boolean; bund: boolean } | null = null;

  constructor(private readonly farm: Farm) {}

  private cache(map: IMap): Cache {
    const rev = this.farm.rev(map.id);
    let c = this.caches.get(map.id);
    if (c && c.rev === rev && c.w === map.width && c.h === map.height) return c;
    const n = map.width * map.height;
    if (!c || c.w !== map.width || c.h !== map.height) c = { rev, w: map.width, h: map.height, flags: new Uint8Array(n), fert: new Uint8Array(n), any: false };
    else { c.flags.fill(0); c.fert.fill(0); c.rev = rev; }
    let any = false;
    for (const { tx, ty, value } of map.tiles<SoilTile>(SOIL_LAYER)) {
      if (!value || !value.tilled || !map.inBounds(tx, ty)) continue;
      const i = ty * map.width + tx;
      c.flags[i] |= TILLED | (value.watered ? WET : 0);
      c.fert[i] = this.fertCode(value.fert);
      any = true;
    }
    for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) {
      if (map.terrainAt(x, y) === 'paddy') { c.flags[y * map.width + x] |= PADDY; any = true; }
    }
    c.any = any;
    this.caches.set(map.id, c);
    return c;
  }

  private fertCode(id: string | undefined): number {
    if (!id) return 0;
    const e = this.farm.item(id)?.effect;
    if (!e) return 0;
    const v = e.value ?? 1;
    if (e.id === 'quality') return Math.max(1, Math.min(3, Math.round(v)));
    if (e.id === 'speed') return v >= 0.2 ? 5 : 4;
    if (e.id === 'retain') return v >= 0.6 ? 7 : 6;
    if (e.id === 'mist') return 8;
    return 0;
  }

  draw(map: IMap, r: IRenderer, vis: Rect): void {
    const c = this.cache(map);
    if (!c.any) return;
    const s = this.farm.game.sprites;
    if (!this.has) this.has = { tilled: !!s?.has('soil.tilled'), wet: !!s?.has('soil.tilled.wet'), bund: !!s?.has('soil.paddy_bund') };
    const { w, h, flags } = c;
    const at = (x: number, y: number, bit: number): boolean => x >= 0 && y >= 0 && x < w && y < h && (flags[y * w + x]! & bit) !== 0;
    const cmd = this.cmd;
    const x0 = Math.max(0, Math.floor(vis.x) - 1), y0 = Math.max(0, Math.floor(vis.y) - 1);
    const x1 = Math.min(w, Math.ceil(vis.x + vis.w) + 1), y1 = Math.min(h, Math.ceil(vis.y + vis.h) + 1);
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const tl = at(i - 1, j - 1, TILLED), tr = at(i, j - 1, TILLED), bl = at(i - 1, j, TILLED), br = at(i, j, TILLED);
      const pm = (at(i - 1, j - 1, PADDY) ? 1 : 0) | (at(i, j - 1, PADDY) ? 2 : 0) | (at(i - 1, j, PADDY) ? 4 : 0) | (at(i, j, PADDY) ? 8 : 0);
      const px = i * TILE - TILE / 2, py = j * TILE - TILE / 2;
      const hv = hash(i, j);
      if (tl || tr || bl || br) {
        const m = (tl ? 1 : 0) | (tr ? 2 : 0) | (bl ? 4 : 0) | (br ? 8 : 0);
        const wm = (tl && at(i - 1, j - 1, WET) ? 1 : 0) | (tr && at(i, j - 1, WET) ? 2 : 0) | (bl && at(i - 1, j, WET) ? 4 : 0) | (br && at(i, j, WET) ? 8 : 0);
        const v = hv % 3;
        cmd.layer = 'ground'; cmd.x = px; cmd.y = py; cmd.pal = undefined;
        if (wm !== m) {
          cmd.sprite = 'soil.tilled'; cmd.frame = v * 16 + m;
          r.sprite(cmd);
        }
        if (wm) {
          if (this.has.wet) { cmd.sprite = 'soil.tilled.wet'; cmd.frame = v * 16 + wm; }
          else { cmd.sprite = 'soil.tilled'; cmd.frame = v * 16 + wm; cmd.pal = 'wet'; }
          r.sprite(cmd);
          cmd.pal = undefined;
        }
      }
      if (pm && pm !== 15 && this.has.bund) {
        cmd.layer = 'ground'; cmd.sprite = 'soil.paddy_bund'; cmd.frame = (hv >>> 4) % 2 * 16 + pm; cmd.x = px; cmd.y = py; cmd.pal = undefined;
        r.sprite(cmd);
      }
    }
    // fertilizer speckles, top-left anchored per tile
    for (let y = Math.max(0, y0); y < y1; y++) for (let x = Math.max(0, x0); x < x1; x++) {
      const f = c.fert[y * w + x]!;
      if (!f) continue;
      const [id, frame] = FERT_SPRITES[f]!;
      cmd.layer = 'ground'; cmd.sprite = id; cmd.frame = frame; cmd.x = x * TILE; cmd.y = y * TILE; cmd.pal = (flags[y * w + x]! & WET) ? 'wet' : undefined;
      r.sprite(cmd);
      cmd.pal = undefined;
    }
  }
}
