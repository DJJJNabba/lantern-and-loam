/**
 * Ambient emitters driven by art meta: chimney smoke (`meta.smoke` = [[dx, dy], ...] px from the anchor), steam
 * (`meta.steam`), and hot-spring steam over visible `water_spring` tiles. Cosmetic and local (`local: true`, never
 * mirrored), throttled by a stateless time-slot test (no per-object state, no allocation), only for points on screen,
 * and only when `game.fx` exists. Rates are per mouth.
 */
import type { Game } from '@/core/game';
import type { Rect } from '@/core/types';

/** Seconds between puffs per mouth. */
export const SMOKE_EVERY = 0.42;
export const STEAM_EVERY = 0.3;
export const SPRING_EVERY = 0.12;

/** True once per `every` seconds for a given phase: the slot index changed between t - dt and t. */
export function slotTick(t: number, dt: number, every: number, phase: number): boolean {
  if (dt <= 0 || every <= 0) return false;
  return Math.floor((t + phase) / every) !== Math.floor((t - dt + phase) / every);
}

const OPTS = { local: true, count: 1 } as { local: boolean; count: number; z?: number };

export class Emitters {
  /** Visual clock (scaled by the fx time scale) and its last step. */
  t = 0;
  dt = 0;
  /** Camera rect (world px) for the on-screen test. */
  view: Rect = { x: 0, y: 0, w: 0, h: 0 };
  emitted = 0;

  constructor(private readonly game: Game) {}

  private fx(): Game['fx'] | null {
    const f = (this.game as Partial<Game>).fx;
    return f && typeof f.emit === 'function' ? f : null;
  }

  private onScreen(x: number, y: number): boolean {
    const v = this.view;
    return x > v.x - 16 && x < v.x + v.w + 16 && y > v.y - 24 && y < v.y + v.h + 48;
  }

  /** Emit for every mouth in `points` (meta array of [dx, dy]) of a sprite anchored at (x, y). */
  mouths(points: unknown, x: number, y: number, preset: 'smoke' | 'steam', key: number): void {
    if (!Array.isArray(points) || this.dt <= 0) return;
    const fx = this.fx();
    if (!fx) return;
    const every = preset === 'smoke' ? SMOKE_EVERY : STEAM_EVERY;
    for (let i = 0; i < points.length; i++) {
      const p = points[i] as unknown;
      if (!Array.isArray(p) || p.length < 2) continue;
      const px = x + Number(p[0]), py = y + Number(p[1]);
      if (!Number.isFinite(px) || !Number.isFinite(py) || !this.onScreen(px, py)) continue;
      if (!slotTick(this.t, this.dt, every, ((key * 37 + i * 11) % 97) / 97 * every)) continue;
      try { fx.emit(preset, px, py, OPTS); this.emitted++; } catch { /* preset missing */ }
    }
  }

  /** Hot-spring steam: a few random probes into the visible tiles per slot; `isSpring(tx, ty)` filters. */
  springs(isSpring: (tx: number, ty: number) => boolean, tx0: number, ty0: number, tx1: number, ty1: number): void {
    if (this.dt <= 0 || !slotTick(this.t, this.dt, SPRING_EVERY, 0)) return;
    const fx = this.fx();
    if (!fx) return;
    const w = tx1 - tx0 + 1, h = ty1 - ty0 + 1;
    if (w <= 0 || h <= 0) return;
    for (let k = 0; k < 8; k++) {
      const tx = tx0 + Math.floor(Math.random() * w), ty = ty0 + Math.floor(Math.random() * h);
      if (!isSpring(tx, ty)) continue;
      try { fx.emit('steam', tx * 16 + 2 + Math.random() * 12, ty * 16 + 4 + Math.random() * 10, OPTS); this.emitted++; } catch { /* */ }
      return;
    }
  }
}
