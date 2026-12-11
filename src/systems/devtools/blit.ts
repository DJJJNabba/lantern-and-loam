/** Indexed-image → RGBA helpers for dev viewers (the in-game sprite panel and dev/tools/sprites.html). */
import type { IndexedImage, PaletteData } from '@/core/art';

/** RGBA table (256*4) of a palette row by id or index; row 0 / base when unknown. */
export function paletteRow(pal: PaletteData, row: string | number = 0): Uint8Array {
  const r = typeof row === 'number' ? pal.rows[row] : pal.rows.find((x) => x.id === row);
  return (r ?? pal.rows[0])?.rgba ?? pal.rgba;
}

/** Copy a w×h region of an indexed image (at sx,sy) into a new ImageData using a palette row. Index 0 = transparent. */
export function indexedToImageData(img: IndexedImage, rgba: Uint8Array, sx = 0, sy = 0, w = img.w, h = img.h): ImageData {
  const out = new ImageData(Math.max(1, w), Math.max(1, h));
  const d = out.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const si = (sy + y) * img.w + sx + x;
      const i = img.idx[si];
      if (!i) continue;
      const o = (y * w + x) * 4;
      d[o] = rgba[i * 4]; d[o + 1] = rgba[i * 4 + 1]; d[o + 2] = rgba[i * 4 + 2];
      d[o + 3] = img.alpha ? img.alpha[si] : 255;
    }
  }
  return out;
}

/** Draw ImageData scaled with nearest-neighbour onto a 2D context. */
export function drawScaled(ctx: CanvasRenderingContext2D, data: ImageData, dx: number, dy: number, scale: number): void {
  const tmp = document.createElement('canvas');
  tmp.width = data.width; tmp.height = data.height;
  tmp.getContext('2d')!.putImageData(data, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(tmp, dx, dy, data.width * scale, data.height * scale);
}
