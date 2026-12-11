/**
 * A UiDraw wrapper that offsets everything by (ox, oy) and multiplies alpha — used for screen open/close animation
 * and HUD fades. Reuses option objects (no per-call garbage) and never throws.
 */
import type { Frame } from '@/core/art';
import type { UiDraw } from '@/core/render';
import type { RGB, RGBA } from '@/core/types';

type SpriteOpts = NonNullable<Parameters<UiDraw['sprite']>[3]>;
type NineOpts = NonNullable<Parameters<UiDraw['nine']>[5]>;

export class TransformDraw implements UiDraw {
  ox = 0;
  oy = 0;
  alpha = 1;
  private readonly so: SpriteOpts = {};
  private readonly no: NineOpts = {};
  private readonly col: [number, number, number, number] = [0, 0, 0, 0];
  /** Clip depth pushed through this wrapper (popped automatically by `resetClips`). */
  clipDepth = 0;

  constructor(public base: UiDraw) {}

  get w(): number { return this.base.w; }
  get h(): number { return this.base.h; }

  set(ox: number, oy: number, alpha: number): this { this.ox = Math.round(ox); this.oy = Math.round(oy); this.alpha = alpha; return this; }

  sprite(sprite: string | Frame, x: number, y: number, opts?: SpriteOpts): void {
    const a = (opts?.alpha ?? 1) * this.alpha;
    if (a <= 0.001) return;
    const o = this.so;
    o.frame = opts?.frame; o.tint = opts?.tint; o.pal = opts?.pal; o.flipX = opts?.flipX;
    o.scale = opts?.scale; o.scaleX = opts?.scaleX; o.scaleY = opts?.scaleY; o.rot = opts?.rot;
    o.topLeft = opts?.topLeft ?? true; o.flash = opts?.flash; o.alpha = a;
    try { this.base.sprite(sprite, x + this.ox, y + this.oy, o); } catch { /* never throw in draw */ }
  }

  nine(sprite: string, x: number, y: number, w: number, h: number, opts?: NineOpts): void {
    const a = (opts?.alpha ?? 1) * this.alpha;
    if (a <= 0.001 || w <= 0 || h <= 0) return;
    const o = this.no;
    o.tint = opts?.tint as RGB | undefined; o.pal = opts?.pal; o.alpha = a;
    try { this.base.nine(sprite, x + this.ox, y + this.oy, w, h, o); } catch { /* ignore */ }
  }

  rect(x: number, y: number, w: number, h: number, color: RGBA): void {
    const a = color[3] * this.alpha;
    if (a <= 0.001 || w <= 0 || h <= 0) return;
    const c = this.col;
    c[0] = color[0]; c[1] = color[1]; c[2] = color[2]; c[3] = a;
    try { this.base.rect(x + this.ox, y + this.oy, w, h, c); } catch { /* ignore */ }
  }

  pushClip(x: number, y: number, w: number, h: number): void {
    this.clipDepth++;
    try { this.base.pushClip(x + this.ox, y + this.oy, w, h); } catch { /* ignore */ }
  }

  popClip(): void {
    if (this.clipDepth <= 0) return;
    this.clipDepth--;
    try { this.base.popClip(); } catch { /* ignore */ }
  }

  /** Pop any clips a screen forgot to pop (keeps later layers unclipped). */
  resetClips(): void { while (this.clipDepth > 0) this.popClip(); }
}
