/**
 * Trailer shot API (runs IN THE GAME PAGE, imported by tools/trailer/runtime.ts).
 * A shot stages the real game, then is stepped frame by frame under a virtual clock and filmed through the
 * post-processing camera. See tools/trailer/README.md.
 */
import type { Game } from '@/core/game';
import type { Kernel } from '@/kernel/kernel';

export const FPS = 60;

/** Everything the cinematic post pass can do, per frame. All optional when returned from `look()`. */
export interface Look {
  /** Post zoom (>= 1) and the crop centre in frame fractions (0..1). The crop is kept inside the frame. */
  zoom: number;
  cx: number;
  cy: number;
  /** Roll in radians (a few hundredths at most). */
  roll: number;
  /** Organic camera drift: 0 = locked off, 1 = subtle hand-held breathing (needs zoom >= 1.03). */
  drift: number;
  exposure: number;
  contrast: number;
  saturation: number;
  /** Overall colour multiplier and split-tone multipliers for shadows / highlights. */
  tint: [number, number, number];
  shadows: [number, number, number];
  highlights: [number, number, number];
  /** Cinematic glow added on top of the game's own bloom. */
  bloom: number;
  bloomThreshold: number;
  /** Horizontal anamorphic streaks from bright lights. */
  streak: number;
  /** God rays: strength and the light position in frame fractions. */
  rays: number;
  raysX: number;
  raysY: number;
  /** Tilt-shift miniature blur: strength, focus line (0..1 from the top) and the sharp half-height. */
  tilt: number;
  tiltFocus: number;
  tiltRange: number;
  /** Whole-frame defocus 0..1 (rack focus). */
  blur: number;
  /** Chromatic aberration at the edges. */
  ca: number;
  vignette: number;
  grain: number;
  /** Letterbox bars: 0 = full 16:9, 1 = 2.39:1. */
  bars: number;
  /** Fade towards a colour (0..1) and an additive flash. */
  fade: number;
  fadeColor: [number, number, number];
  flash: number;
  flashColor: [number, number, number];
  /** Extra directional blur, in frame fractions per frame (whip pans). */
  motionX: number;
  motionY: number;
  /**
   * Device inset: 0 = full frame; 1 = the picture sits inside a phone-like rounded bezel of size `deviceScale`
   * (fraction of the frame height) over a blurred, darkened copy of itself. Animate 0 -> 1 to shrink into a phone.
   */
  device: number;
  deviceScale: number;
  /** Centre of the device inset in frame fractions (default 0.5, 0.5). */
  deviceX: number;
  deviceY: number;
}

export const DEFAULT_LOOK: Look = {
  zoom: 1, cx: 0.5, cy: 0.5, roll: 0, drift: 0,
  exposure: 1, contrast: 1.04, saturation: 1.06,
  tint: [1, 1, 1], shadows: [0.97, 1.0, 1.045], highlights: [1.03, 1.0, 0.965],
  bloom: 0.3, bloomThreshold: 0.74, streak: 0.1,
  rays: 0, raysX: 0.5, raysY: 0.2,
  tilt: 0, tiltFocus: 0.55, tiltRange: 0.22,
  blur: 0, ca: 0.0005, vignette: 0.26, grain: 0.03, bars: 0,
  fade: 0, fadeColor: [0, 0, 0], flash: 0, flashColor: [1, 0.96, 0.86],
  motionX: 0, motionY: 0, device: 0, deviceScale: 0.62, deviceX: 0.5, deviceY: 0.5,
};

/** Recorded game sound, replayed offline by the audio renderer so picture and sound stay frame-locked. */
export interface SfxCue { f: number; id: string; volume?: number; pitch?: number; x?: number; y?: number; lx: number; ly: number }

export interface Ctx {
  game: Game;
  kernel: Kernel;
  /** Frames this take will capture. */
  frames: number;
  /** Run a debug console command (`game.debug.run`). */
  cmd(line: string): unknown;
  /** Real-time wait (setup only). */
  wait(seconds: number): Promise<void>;
  /** Wait (real time) until fn() is truthy; rejects after `timeout` seconds. */
  until(fn: () => unknown, timeout?: number): Promise<void>;
  /** Advance the frozen game by `seconds` of virtual time without filming (pre-roll, time skips). */
  advance(seconds: number): void;
  /** The world camera (world px). hold(x, y) detaches it from the player; then assign x/y freely each frame. */
  cam: { x: number; y: number; hold(x?: number, y?: number): void; followPlayer(snap?: boolean): void; readonly held: boolean };
  /** Set the world zoom: device px per world px on the 3840x2160 canvas. 8 = normal (480x270 view), 4 = wide (960x540), 2 = aerial. */
  worldScale(scale: number): void;
  /** Virtual input for the local player. */
  move(x: number, y: number): void;
  press(action: string): void;   // down this frame, up the next
  hold(action: string, down: boolean): void;
  /** Game frames simulated per filmed frame (integer >= 1). 1 = real time; 4 = four times faster (time-lapse). */
  speed: number;
  /** Mark a moment for the editor/sound (shows up in the take's event list): t.mark('impact'). */
  mark(name: string): void;
  /** Free-form state shared between setup() and frame(). */
  s: Record<string, unknown>;
}

export interface Shot {
  id: string;
  /** Debug URL params for the page (ARCHITECTURE §7), e.g. 'map=farm&spot=start&time=0630&weather=mist&freeze=1&hud=0'. */
  params: string;
  /** Default length in seconds when rendered alone (the edit decides the real length). */
  seconds: number;
  /** World zoom, see Ctx.worldScale. Default 8. */
  worldScale?: number;
  /** Ambience beds for this shot's soundtrack, e.g. { 'birds.spring': 0.8, stream: 0.4 }. */
  ambience?: Record<string, number>;
  /** Real-time staging before the clock is frozen. */
  setup?(t: Ctx): Promise<void> | void;
  /** Seconds of virtual time simulated (not filmed) after freezing, to let things settle. Default 0.5. */
  preroll?: number;
  /** Called before each filmed frame is simulated. i = frame index, s = seconds into the take. */
  frame?(t: Ctx, i: number, s: number): void;
  /** Cinematic look for this frame; merged over DEFAULT_LOOK. */
  look?(t: Ctx, i: number, s: number): Partial<Look>;
}

export const defineShot = (s: Shot): Shot => s;

// ---- small animation helpers for shot authors
export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const ease = {
  linear: (t: number): number => clamp01(t),
  in: (t: number): number => { t = clamp01(t); return t * t * t; },
  out: (t: number): number => { t = 1 - clamp01(t); return 1 - t * t * t; },
  inOut: (t: number): number => { t = clamp01(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
  /** Gentle S-curve for long camera moves. */
  smooth: (t: number): number => { t = clamp01(t); return t * t * (3 - 2 * t); },
  smoother: (t: number): number => { t = clamp01(t); return t * t * t * (t * (t * 6 - 15) + 10); },
  outBack: (t: number): number => { t = clamp01(t) - 1; return 1 + 2.2 * t * t * t + 1.2 * t * t; },
};
/** Keyframe interpolation: keys are [time, value] pairs sorted by time; eased between neighbours. */
export function key(t: number, keys: [number, number][], e: (t: number) => number = ease.smooth): number {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) { const a = keys[i - 1], b = keys[i]; return lerp(a[1], b[1], e((t - a[0]) / Math.max(1e-9, b[0] - a[0]))); }
  }
  return keys[keys.length - 1][1];
}
