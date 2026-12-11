/** Public entry of the fx module. See README.md. */
import type { Game } from '@/core/game';
import type { PlayerId, Unsub } from '@/core/types';
import { FxService, type FxMirrorMsg, type FxQuality } from './fx';

export { FxService, type FxMirrorMsg, type FxQuality } from './fx';
export { EASINGS, ease, easing, type EaseFn } from './easing';
export { validatePreset, compilePreset, sampleCurve, SHAPE_SPRITE, type PresetDef, type Range, type FxLayer, type FxShape } from './preset';
export { BUILTIN_PRESETS, HELPER_PRESETS } from './presets';
export { ParticleSystem, type ParticleHost, type DrawTarget } from './particles';
export { Tweener } from './tween';
export { PopSet, type PopState } from './pop';
export { FloatTextLayer } from './text';
export { ItemFlyLayer } from './fly';

const services = new WeakMap<object, FxService>();

/** Called by the provider (and dev pages) to associate a service with a game object. */
export function attachFx(game: object, fx: FxService): void { services.set(game, fx); }

/** Extra fx API beyond IFx: the multiplayer seam, hitstop time scale, quality, diagnostics. */
export interface FxExt {
  /** Called for world-positioned emit/text/itemFly made on the authority (not for calls flagged `local`). */
  onEmit(fn: (msg: FxMirrorMsg) => void): Unsub;
  /** Replay a mirrored message on this client (never re-mirrored; ignored if it is for another map). */
  applyRemote(msg: FxMirrorMsg): void;
  /** Fired locally when an itemFly reaches its player (HUD can bump the slot). */
  onFlyArrive(fn: (playerId: PlayerId, item: string) => void): Unsub;
  /** 0 during a hitstop, else 1. Multiply visual animation deltas by this to join the freeze. */
  readonly timeScale: number;
  /** Fallback shake offset (world px) when there is no camera with shake(). */
  readonly shakeOffset: { readonly x: number; readonly y: number };
  setQuality(q: FxQuality): void;
  readonly stats: { live: number; budget: number; low: boolean; texts: number; flies: number };
  /** The service itself (dev pages, tests). Undefined when no fx provider ran. */
  readonly service: FxService | undefined;
}

const NOOP: FxExt = {
  onEmit: () => () => {}, applyRemote: () => {}, onFlyArrive: () => () => {}, timeScale: 1, shakeOffset: { x: 0, y: 0 },
  setQuality: () => {}, stats: { live: 0, budget: 0, low: false, texts: 0, flies: 0 }, service: undefined,
};

/** Access the fx extension API for a game. Safe when the fx provider is absent (returns a no-op). */
export function fxExt(game: Game | object | null | undefined): FxExt {
  const s = game ? services.get(game) : undefined;
  if (!s) return NOOP;
  return {
    onEmit: (fn) => s.onEmit(fn),
    applyRemote: (m) => s.applyRemote(m),
    onFlyArrive: (fn) => s.onFlyArrive(fn),
    get timeScale() { return s.timeScale; },
    shakeOffset: s.shakeOffset,
    setQuality: (q) => { s.quality = q; },
    get stats() { return { live: s.particles.live, budget: s.particles.budget, low: s.particles.low, texts: s.texts.count, flies: s.flies.count }; },
    service: s,
  };
}
