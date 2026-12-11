/**
 * The world camera (`game.camera`, ICamera): smooth follow with look-ahead, clamped to the map (small maps are
 * centred), cutscene pans, screen shake (off with the reduce-motion setting), and a free dev camera (move input)
 * while there is no local player entity. Pure state + `update(dt, ...)`: no DOM, unit-testable.
 */
import type { CameraState } from '@/core/render';
import type { PlayerId, Rect } from '@/core/types';
import type { Entity, ICamera } from '@/core/world';

/** Centre of a view `view` px wide on a map `size` px wide, clamped so the view stays inside (or centred if smaller). */
export function clampAxis(center: number, view: number, size: number): number {
  if (size <= view) return size / 2;
  const h = view / 2;
  return center < h ? h : center > size - h ? size - h : center;
}

/** Exponential smoothing factor for a rate (1/s) over dt. */
export const smooth = (rate: number, dt: number): number => 1 - Math.exp(-rate * Math.max(0, dt));

export interface CameraEnv {
  /** View size in world px. */
  viewW: number;
  viewH: number;
  /** Map size in world px (0 = unbounded). */
  mapW: number;
  mapH: number;
  /** Entity to follow when no explicit target was set (the local player), or null. */
  local: Entity | null;
  /** Free-camera input (-1..1) used when nothing is followed. */
  moveX: number;
  moveY: number;
  reduceMotion: boolean;
}

export const FOLLOW_RATE = 7;
/** Look-ahead (px at walking speed) and how fast it re-aims (1/s). qa-feel: 18 px @ 2.5/s swam for ~1.2 s after
 * every stop or reversal; 16 px @ 4/s settles in ~0.7 s and still leads the walk. */
export const LOOK_AHEAD = 16;
const LOOK_RATE = 4;
/** Camera centres a little above the feet so the body sits in the middle. */
export const FOLLOW_DY = -12;
const FREE_SPEED = 220;

export class Camera implements ICamera {
  x = 0;
  y = 0;
  private target: Entity | null = null;
  private explicit = false;
  private snapNext = true;
  private lx = 0;
  private ly = 0;
  private lastEx = NaN;
  private lastEy = NaN;
  private vx = 0;
  private vy = 0;
  private pan: { fx: number; fy: number; tx: number; ty: number; t: number; dur: number; done: () => void } | null = null;
  private hold = false;
  private shakeAmp = 0;
  private shakeLeft = 0;
  private shakeDur = 0;
  private time = 0;
  private readonly rect: Rect = { x: 0, y: 0, w: 0, h: 0 };
  private readonly state: CameraState = { x: 0, y: 0, ox: 0, oy: 0 };
  /** True while the free dev camera is driving (no follow target). */
  free = false;
  /**
   * Pixel-stable follow (default on): the state handed to the renderer is shifted so the followed entity's RENDERED
   * pixel (sprites snap to whole world px) keeps a constant screen offset. See `frameState`.
   */
  pixelLock = true;
  private fol: Entity | null = null;
  private folX = 0;
  private folY = 0;
  private envW = 0;
  private envH = 0;
  private mapW = 0;
  private mapH = 0;
  playersOn?: (mapId: string) => PlayerId[];

  get bounds(): Rect { return this.rect; }

  follow(e: Entity | null, opts?: { snap?: boolean }): void {
    this.target = e;
    this.explicit = !!e;
    this.pan = null;
    this.hold = false;
    if (opts?.snap) this.snapNext = true;
  }

  /** Snap (no smoothing) on the next update - after map changes and teleports. */
  snap(): void { this.snapNext = true; }

  /** Place the camera (free camera / tools). */
  jump(x: number, y: number): void { this.x = x; this.y = y; this.lx = 0; this.ly = 0; }

  panTo(x: number, y: number, seconds: number): Promise<void> {
    this.pan?.done();
    return new Promise((resolve) => {
      this.pan = { fx: this.x, fy: this.y, tx: x, ty: y, t: 0, dur: Math.max(0, seconds), done: resolve };
      this.hold = true;
    });
  }

  shake(intensity: number, seconds = 0.3): void {
    if (!(intensity > 0) || !(seconds > 0)) return;
    if (intensity >= this.shakeAmp * (this.shakeLeft / Math.max(1e-6, this.shakeDur))) {
      this.shakeAmp = Math.min(12, intensity); this.shakeLeft = seconds; this.shakeDur = seconds;
    }
  }

  /** The followed entity this frame (explicit target, else the local player). */
  followed(env: CameraEnv): Entity | null { return this.explicit ? this.target : env.local; }

  update(dt: number, env: CameraEnv): void {
    this.time += dt;
    const snap = this.snapNext;
    this.snapNext = false;
    let tx = this.x, ty = this.y;
    const e = this.followed(env);
    this.free = false;
    this.fol = null;
    this.envW = env.viewW; this.envH = env.viewH; this.mapW = env.mapW; this.mapH = env.mapH;
    if (this.pan) {
      const p = this.pan;
      p.t += dt;
      const k = p.dur > 0 ? Math.min(1, p.t / p.dur) : 1;
      const s = k * k * (3 - 2 * k);
      this.x = p.fx + (p.tx - p.fx) * s;
      this.y = p.fy + (p.ty - p.fy) * s;
      if (k >= 1) { this.pan = null; p.done(); }
      this.finish(dt, env, false);
      return;
    }
    if (this.hold) { this.finish(dt, env, false); return; }
    if (e) {
      // velocity from the entity (or its motion between frames), smoothed; teleports snap
      const jumped = !Number.isFinite(this.lastEx) || Math.abs(e.x - this.lastEx) > 64 || Math.abs(e.y - this.lastEy) > 64;
      let vx = e.vx, vy = e.vy;
      if (!vx && !vy && dt > 0 && !jumped) { vx = (e.x - this.lastEx) / dt; vy = (e.y - this.lastEy) / dt; }
      this.lastEx = e.x; this.lastEy = e.y;
      const a = smooth(10, dt);
      this.vx += ((jumped ? 0 : vx) - this.vx) * a;
      this.vy += ((jumped ? 0 : vy) - this.vy) * a;
      const sp = Math.hypot(this.vx, this.vy);
      const want = sp > 8 ? Math.min(1, sp / 80) * LOOK_AHEAD : 0;
      const lxT = sp > 0 ? (this.vx / sp) * want : 0, lyT = sp > 0 ? (this.vy / sp) * want * 0.7 : 0;
      const b = smooth(LOOK_RATE, dt);
      this.lx += (lxT - this.lx) * b;
      this.ly += (lyT - this.ly) * b;
      if (jumped || snap) { this.lx = 0; this.ly = 0; }
      tx = e.x + this.lx;
      ty = e.y + FOLLOW_DY + this.ly;
      if (snap || jumped) { this.x = tx; this.y = ty; }
      else {
        const k = smooth(FOLLOW_RATE, dt);
        this.x += (tx - this.x) * k;
        this.y += (ty - this.y) * k;
      }
      this.fol = e; this.folX = e.x; this.folY = e.y;
    } else {
      this.free = true;
      this.lastEx = NaN;
      this.x += env.moveX * FREE_SPEED * dt;
      this.y += env.moveY * FREE_SPEED * dt;
    }
    this.finish(dt, env, true);
  }

  private finish(dt: number, env: CameraEnv, clamp: boolean): void {
    if (clamp && env.mapW > 0 && env.mapH > 0) {
      this.x = clampAxis(this.x, env.viewW, env.mapW);
      this.y = clampAxis(this.y, env.viewH, env.mapH);
    }
    let ox = 0, oy = 0;
    if (this.shakeLeft > 0) {
      this.shakeLeft = Math.max(0, this.shakeLeft - dt);
      if (!env.reduceMotion) {
        const k = this.shakeAmp * (this.shakeLeft / this.shakeDur);
        const t = this.time * 38;
        ox = Math.round((Math.sin(t) * 0.6 + Math.sin(t * 2.3 + 1.7) * 0.4) * k);
        oy = Math.round((Math.sin(t * 1.3 + 0.5) * 0.6 + Math.sin(t * 2.9 + 3.1) * 0.4) * k);
      }
      if (this.shakeLeft === 0) this.shakeAmp = 0;
    }
    this.state.x = this.x; this.state.y = this.y; this.state.ox = ox; this.state.oy = oy;
    const r = this.rect;
    r.w = env.viewW; r.h = env.viewH; r.x = this.x - env.viewW / 2; r.y = this.y - env.viewH / 2;
  }

  /** Camera state as last computed by `update` (reused object; smooth, not pixel-locked). */
  cameraState(): CameraState { return this.state; }

  /**
   * The state handed to `renderer.begin` (the kernel's camera source). Sprites are drawn at whole world pixels while
   * the camera scrolls in device-pixel steps, so a followed sprite would wobble by one world pixel against the screen.
   * We centre on the followed entity's rendered pixel instead: x = round(e.x) + (smoothCam - e.x). The entity's screen
   * position then depends only on the smooth camera lag (steady while walking, eased smoothly at device-pixel
   * resolution); the world scrolls in whole world pixels in step with it. Uses the entity's position at call time, so
   * movement applied after `update` (controller order) cannot reintroduce the wobble. Pans / free camera: unchanged.
   */
  frameState(): CameraState {
    const s = this.state, e = this.fol;
    if (!this.pixelLock || !e || this.pan || this.hold || !Number.isFinite(e.x) || !Number.isFinite(e.y)) return s;
    let x = Math.round(e.x) + (this.x - this.folX), y = Math.round(e.y) + (this.y - this.folY);
    if (this.mapW > 0 && this.mapH > 0) { x = clampAxis(x, this.envW, this.mapW); y = clampAxis(y, this.envH, this.mapH); }
    s.x = x; s.y = y;
    return s;
  }
}
