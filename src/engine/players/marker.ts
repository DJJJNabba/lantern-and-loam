/**
 * Soft tile marker for the local aim target, drawn through `world.addDrawHook`. Uses a `fx.tile_marker` /
 * `ui.target` sprite when the atlas has one, otherwise draws corner brackets from a single white atlas texel
 * (palette index 1 is guaranteed white) stretched with scaleX/scaleY.
 */
import type { AtlasData, Frame, ISpriteStore } from '@/core/art';
import { PAL_WHITE } from '@/core/art';
import type { Game } from '@/core/game';
import type { IRenderer } from '@/core/render';
import { TILE, type TilePos } from '@/core/types';

const px = new WeakMap<AtlasData, Frame | null>();

/** A 1x1 frame of a fully opaque white texel somewhere in the atlas (cached per atlas), or null. */
export function whiteTexel(sprites: ISpriteStore | undefined): Frame | null {
  const atlas = sprites?.atlas;
  if (!atlas) return null;
  if (px.has(atlas)) return px.get(atlas)!;
  let found: Frame | null = null;
  outer: for (let p = 0; p < atlas.pages.length; p++) {
    const img = atlas.pages[p];
    for (let i = 0; i < img.idx.length; i++) {
      if (img.idx[i] !== PAL_WHITE || (img.alpha && img.alpha[i] !== 255)) continue;
      found = { sprite: 'players.texel', index: 0, page: p, x: i % img.w, y: Math.floor(i / img.w), w: 1, h: 1, ax: 0, ay: 0 };
      break outer;
    }
  }
  px.set(atlas, found);
  return found;
}

const MARKER_SPRITES = ['fx.tile_marker', 'ui.target'];

const TINT_OK = [1, 0.97, 0.88] as const;
const TINT_NO = [1, 0.5, 0.42] as const;
const TINT_AREA = [1, 0.9, 0.55] as const;

/**
 * Draw a soft bracket marker around a tile. `style`: 'ok' / 'neutral' = warm brackets, 'no' = the held item cannot
 * act there (smaller, reddish, no fill, a small cross).
 */
export function drawTileMarker(game: Game, r: IRenderer, t: TilePos, pulse: number, style: 'ok' | 'no' | 'neutral' = 'ok'): void {
  const sprites = (game as Partial<Game>).sprites;
  if (style !== 'no') {
    for (const id of MARKER_SPRITES) {
      if (sprites?.has(id)) {
        r.sprite({ sprite: id, x: t.tx * TILE, y: t.ty * TILE, layer: 'detail', alpha: 0.55 + 0.25 * pulse, lit: false });
        return;
      }
    }
  }
  const f = whiteTexel(sprites);
  if (!f) return;
  const no = style === 'no';
  const x0 = t.tx * TILE, y0 = t.ty * TILE, L = no ? 3 : 4, a = no ? 0.5 : 0.45 + 0.25 * pulse;
  const tint = no ? TINT_NO : TINT_OK;
  const bar = (x: number, y: number, w: number, h: number) =>
    r.sprite({ sprite: f, x, y, scaleX: w, scaleY: h, layer: 'detail', alpha: a, tint, lit: false });
  // corner brackets (1 px thick), inset by 0 px
  bar(x0, y0, L, 1); bar(x0, y0, 1, L);
  bar(x0 + TILE - L, y0, L, 1); bar(x0 + TILE - 1, y0, 1, L);
  bar(x0, y0 + TILE - 1, L, 1); bar(x0, y0 + TILE - L, 1, L);
  bar(x0 + TILE - L, y0 + TILE - 1, L, 1); bar(x0 + TILE - 1, y0 + TILE - L, 1, L);
  if (no) {
    // a small cross in the middle: "nothing to do here"
    for (let i = -2; i <= 2; i++) {
      bar(x0 + 7 + i, y0 + 7 + i, 1, 1);
      bar(x0 + 7 + i, y0 + 7 - i, 1, 1);
    }
    return;
  }
  // faint fill
  r.sprite({ sprite: f, x: x0 + 1, y: y0 + 1, scaleX: TILE - 2, scaleY: TILE - 2, layer: 'detail', alpha: 0.08 + 0.04 * pulse, tint, lit: false });
}

/** Charge preview: a soft fill over every tile a charged swing will cover. */
export function drawAreaPreview(game: Game, r: IRenderer, tiles: readonly TilePos[], pulse: number): void {
  const f = whiteTexel((game as Partial<Game>).sprites);
  if (!f) return;
  for (const t of tiles) {
    r.sprite({ sprite: f, x: t.tx * TILE + 1, y: t.ty * TILE + 1, scaleX: TILE - 2, scaleY: TILE - 2, layer: 'detail', alpha: 0.16 + 0.08 * pulse, tint: TINT_AREA, lit: false });
    r.sprite({ sprite: f, x: t.tx * TILE + 1, y: t.ty * TILE + TILE - 2, scaleX: TILE - 2, scaleY: 1, layer: 'detail', alpha: 0.35, tint: TINT_AREA, lit: false });
  }
}
