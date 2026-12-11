/**
 * UiDraw implementation: screen-space sprites, nine-slices, rects and a nested clip stack in UI virtual px.
 * Commands are batched; the renderer flushes them after the world (or on a microtask when drawn outside a frame).
 */
import type { Frame } from '@/core/art';
import type { UiDraw } from '@/core/render';
import type { RGB, RGBA } from '@/core/types';
import { F_REPEAT, InstanceList } from './batch';
import type { FrameResolver } from './frames';
import { writeInstance } from './writer';

export interface UiSegment { start: number; clip: [number, number, number, number] | null }

export interface UiHost {
  readonly frames: FrameResolver;
  readonly uiView: { w: number; h: number; scale: number };
  /** Called whenever a command is queued (lets the renderer schedule a flush). */
  uiTouched(): void;
}

const MAGENTA: RGB = [1, 0.25, 0.9];

export class UiBatch implements UiDraw {
  readonly list = new InstanceList(512);
  segments: UiSegment[] = [{ start: 0, clip: null }];
  private clips: [number, number, number, number][] = [];

  constructor(private host: UiHost) {}

  get w(): number { return this.host.uiView.w; }
  get h(): number { return this.host.uiView.h; }

  reset(): void {
    this.list.reset();
    this.segments.length = 0;
    this.segments.push({ start: 0, clip: this.clips.length ? this.clips[this.clips.length - 1] : null });
  }

  sprite(sprite: string | Frame, x: number, y: number, opts?: { frame?: number; alpha?: number; tint?: RGB; pal?: string | number; flipX?: boolean; scale?: number; scaleX?: number; scaleY?: number; rot?: number; topLeft?: boolean; flash?: number }): void {
    const fr = this.host.frames;
    const f = fr.resolve(sprite, opts?.frame ?? 0);
    const s = opts?.scale ?? 1;
    let sx = (opts?.scaleX ?? 1) * s;
    const sy = (opts?.scaleY ?? 1) * s;
    const topLeft = opts?.topLeft ?? true;
    let ax = topLeft ? 0 : f.ax, ay = topLeft ? 0 : f.ay;
    let px = x;
    if (opts?.flipX) {
      sx = -sx;
      // Keep the top-left placement when flipping: mirror around the frame's far edge.
      if (topLeft) { ax = f.w; px = x; }
    }
    const row = fr.palRow(opts?.pal);
    const tint = f === fr.placeholder ? MAGENTA : opts?.tint;
    writeInstance(this.list, 0, f, px, y, 0, 0, ax, ay, sx, sy, opts?.rot ?? 0, opts?.alpha ?? 1, opts?.flash ?? 0, 0, tint, 0, row, row, 0, null);
    this.host.uiTouched();
  }

  nine(sprite: string, x: number, y: number, w: number, h: number, opts?: { alpha?: number; tint?: RGB; pal?: string | number }): void {
    const fr = this.host.frames;
    const f = fr.resolve(sprite, 0);
    const sl = f.meta?.slice;
    const row = fr.palRow(opts?.pal);
    const alpha = opts?.alpha ?? 1;
    if (!sl || f === fr.placeholder) {
      // No slice data: stretch (still never crash).
      writeInstance(this.list, 0, f, x, y, 0, 0, 0, 0, w / f.w, h / f.h, 0, alpha, 0, 0, f === fr.placeholder ? MAGENTA : opts?.tint, 0, row, row, 0, null);
      this.host.uiTouched();
      return;
    }
    let [l, t, r, b] = sl;
    // Shrink borders proportionally when the target is smaller than the borders.
    if (l + r > w) { const k = w / Math.max(1, l + r); l = Math.floor(l * k); r = Math.floor(r * k); }
    if (t + b > h) { const k = h / Math.max(1, t + b); t = Math.floor(t * k); b = Math.floor(b * k); }
    const sl0 = sl[0], st0 = sl[1], sr0 = sl[2], sb0 = sl[3];
    const srcX = [0, sl0, f.w - sr0], srcW = [l, f.w - sl0 - sr0, r];
    const srcY = [0, st0, f.h - sb0], srcH = [t, f.h - st0 - sb0, b];
    const dstX = [x, x + l, x + w - r], dstW = [l, w - l - r, r];
    const dstY = [y, y + t, y + h - b], dstH = [t, h - t - b, b];
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < 3; i++) {
        const sw = srcW[i], sh = srcH[j], dw = dstW[i], dh = dstH[j];
        if (sw <= 0 || sh <= 0 || dw <= 0 || dh <= 0) continue;
        // Corner pieces are drawn 1:1, edges and centre tile (F_REPEAT, sx/sy = quad size).
        const stretch = i === 1 || j === 1;
        writeInstance(this.list, 0, f, dstX[i], dstY[j], 0, 0, 0, 0, stretch ? dw : 1, stretch ? dh : 1, 0, alpha, 0, 0, opts?.tint, stretch ? F_REPEAT : 0, row, row, 0, null,
          f.x + srcX[i], f.y + srcY[j], sw, sh);
      }
    }
    this.host.uiTouched();
  }

  rect(x: number, y: number, w: number, h: number, color: RGBA): void {
    if (w <= 0 || h <= 0 || color[3] <= 0) return;
    const f = this.host.frames.white;
    writeInstance(this.list, 0, f, x, y, 0, 0, 0, 0, w / f.w, h / f.h, 0, color[3], 0, 0, color as unknown as RGB, 0, 0, 0, 0, null);
    this.host.uiTouched();
  }

  pushClip(x: number, y: number, w: number, h: number): void {
    let c: [number, number, number, number] = [x, y, Math.max(0, w), Math.max(0, h)];
    const top = this.clips[this.clips.length - 1];
    if (top) {
      const x0 = Math.max(c[0], top[0]), y0 = Math.max(c[1], top[1]);
      const x1 = Math.min(c[0] + c[2], top[0] + top[2]), y1 = Math.min(c[1] + c[3], top[1] + top[3]);
      c = [x0, y0, Math.max(0, x1 - x0), Math.max(0, y1 - y0)];
    }
    this.clips.push(c);
    this.segment(c);
  }

  popClip(): void {
    this.clips.pop();
    this.segment(this.clips.length ? this.clips[this.clips.length - 1] : null);
  }

  private segment(clip: [number, number, number, number] | null): void {
    const last = this.segments[this.segments.length - 1];
    if (last.start === this.list.count) last.clip = clip;
    else this.segments.push({ start: this.list.count, clip });
  }
}
