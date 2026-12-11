/**
 * Minimal software implementation of UiDraw over an RGBA buffer, for previews and tests (no DOM, no GPU).
 * Sprites come from a map of baked sprites; palette indices map through `palette` (PAL_WHITE = white).
 */
import type { BakedSprite, Frame } from '@/core/art';
import type { UiDraw } from '@/core/render';
import type { RGB, RGBA } from '@/core/types';

export type SoftPalette = (idx: number) => RGBA;

export class SoftCanvas implements UiDraw {
  readonly rgba: Uint8ClampedArray;
  private clips: [number, number, number, number][] = [];
  /** Sprite ids that were drawn but missing (drawn as magenta boxes). */
  readonly missing = new Set<string>();
  calls = 0;

  constructor(readonly w: number, readonly h: number, private sprites: Map<string, BakedSprite>, private palette: SoftPalette) {
    this.rgba = new Uint8ClampedArray(w * h * 4);
  }

  private clip(): [number, number, number, number] {
    return this.clips.length ? this.clips[this.clips.length - 1] : [0, 0, this.w, this.h];
  }

  private blend(x: number, y: number, r: number, g: number, b: number, a: number): void {
    const [cx, cy, cw, ch] = this.clip();
    if (x < cx || y < cy || x >= cx + cw || y >= cy + ch || a <= 0) return;
    const i = (y * this.w + x) * 4, d = this.rgba;
    const da = d[i + 3] / 255, oa = a + da * (1 - a);
    if (oa <= 0) return;
    d[i] = (r * 255 * a + d[i] * da * (1 - a)) / oa;
    d[i + 1] = (g * 255 * a + d[i + 1] * da * (1 - a)) / oa;
    d[i + 2] = (b * 255 * a + d[i + 2] * da * (1 - a)) / oa;
    d[i + 3] = oa * 255;
  }

  rect(x: number, y: number, w: number, h: number, c: RGBA): void {
    this.calls++;
    const x0 = Math.round(x), y0 = Math.round(y);
    for (let yy = y0; yy < y0 + Math.round(h); yy++) for (let xx = x0; xx < x0 + Math.round(w); xx++) this.blend(xx, yy, c[0], c[1], c[2], c[3]);
  }

  sprite(sprite: string | Frame, x: number, y: number, opts: { frame?: number; alpha?: number; tint?: RGB; scale?: number; scaleX?: number; scaleY?: number; topLeft?: boolean; flipX?: boolean } = {}): void {
    this.calls++;
    const id = typeof sprite === 'string' ? sprite : sprite.sprite;
    const frameIdx = typeof sprite === 'string' ? opts.frame ?? 0 : sprite.index;
    const s = this.sprites.get(id);
    const sx = (opts.scaleX ?? 1) * (opts.scale ?? 1), sy = (opts.scaleY ?? 1) * (opts.scale ?? 1);
    if (!s || !s.frames[frameIdx]) {
      this.missing.add(id);
      this.rect(x, y, 16 * sx, 16 * sy, [1, 0, 1, 0.6]);
      return;
    }
    const f = s.frames[frameIdx];
    const ax = opts.topLeft === false ? s.anchor[0] * sx : 0, ay = opts.topLeft === false ? s.anchor[1] * sy : 0;
    const dw = Math.max(1, Math.round(f.w * sx)), dh = Math.max(1, Math.round(f.h * sy));
    const x0 = Math.round(x - ax), y0 = Math.round(y - ay);
    const t = opts.tint ?? [1, 1, 1], al = opts.alpha ?? 1;
    for (let dy = 0; dy < dh; dy++) {
      const py = Math.min(f.h - 1, Math.floor(dy / sy));
      for (let dx = 0; dx < dw; dx++) {
        let px = Math.min(f.w - 1, Math.floor(dx / sx));
        if (opts.flipX) px = f.w - 1 - px;
        const p = py * f.w + px, idx = f.idx[p];
        if (!idx) continue;
        const c = this.palette(idx);
        const a = (f.alpha ? f.alpha[p] / 255 : 1) * c[3] * al;
        this.blend(x0 + dx, y0 + dy, c[0] * t[0], c[1] * t[1], c[2] * t[2], a);
      }
    }
  }

  nine(sprite: string, x: number, y: number, w: number, h: number): void {
    this.sprite(sprite, x, y, { scaleX: w / 16, scaleY: h / 16 });
  }

  pushClip(x: number, y: number, w: number, h: number): void {
    const [cx, cy, cw, ch] = this.clip();
    const x0 = Math.max(cx, x), y0 = Math.max(cy, y);
    this.clips.push([x0, y0, Math.max(0, Math.min(cx + cw, x + w) - x0), Math.max(0, Math.min(cy + ch, y + h) - y0)]);
  }

  popClip(): void { this.clips.pop(); }

  fill(c: RGBA): void { this.rect(0, 0, this.w, this.h, c); }
}
