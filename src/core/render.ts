/**
 * Renderer contract. Owner: orchestrator. The renderer agent (wave 1) may ADD optional members, never rename/remove.
 *
 * Pipeline (WebGL2), per frame:
 *   1. World pass at WORLD scale into low-res targets (albedo + emissive via MRT), layer order:
 *        water -> ground -> detail -> shadow -> sorted (y-sorted) -> overhead -> fx -> glow (additive)
 *   2. Light pass: ambient colour + every submitted light (smooth radial falloff, flicker) + emissive.
 *   3. Composite at device resolution: albedo * light, cloud shadows, bloom of emissive/glow, mist/fog, colour grade, vignette.
 *      Pixel art stays crisp (nearest), light/fog/bloom are smooth (linear). Smooth sub-pixel camera.
 *   4. UI pass at UI scale (unlit, crisp).
 * World scale and UI scale are independent integers (device px per virtual px) so phones get big touch UI.
 */
import type { AtlasData, Frame } from './art';
import type { RGB, RGBA, Vec2 } from './types';

export type Layer = 'water' | 'ground' | 'detail' | 'shadow' | 'sorted' | 'overhead' | 'fx' | 'glow';

export interface SpriteCmd {
  /** Sprite id or a resolved Frame. */
  sprite: string | Frame;
  /** Frame index when `sprite` is an id. Default 0. */
  frame?: number;
  /** World px where the sprite's anchor goes. */
  x: number;
  y: number;
  /** Default 'sorted'. */
  layer?: Layer;
  /** Sort key within 'sorted'/'overhead' (default y). Larger draws later (in front). */
  sortY?: number;
  flipX?: boolean;
  scaleX?: number;
  scaleY?: number;
  /** Radians, around the anchor. */
  rot?: number;
  alpha?: number;
  /** Multiplicative tint. */
  tint?: RGB;
  /** 0..1 mix towards white (hit flash). */
  flash?: number;
  /** Palette row id or index. Default: seasonal row for seasonal sprites, else base. */
  pal?: string | number;
  /** Wind sway amplitude in px at the sprite's top (anchor stays fixed). */
  sway?: number;
  /** Per-instance phase so neighbours do not sway in sync (default from position). */
  swayPhase?: number;
  /** Shadow drawn on the ground under the sprite. 'cast' = sun-projected silhouette (long at dawn/dusk), 'blob' = soft ellipse. */
  shadow?: 'none' | 'blob' | 'cast';
  /** 1px outline highlight colour (interaction target), or null. */
  outline?: RGBA | null;
  /** false = not darkened by lighting. Default true. */
  lit?: boolean;
  /** Height above ground in px: lifts the sprite but not its shadow (jumps, item arcs, flying things). */
  z?: number;
}

export interface LightCmd {
  x: number;
  y: number;
  /** World px. */
  radius: number;
  color: RGB;
  /** Default 1. */
  intensity?: number;
  /** 0..1 flame flicker. */
  flicker?: number;
}

export interface CameraState {
  /** World px at the centre of the view. Fractional values scroll smoothly. */
  x: number;
  y: number;
  /** Extra offset in world px (screen shake). */
  ox?: number;
  oy?: number;
}

/** Everything the atmosphere director controls. All colours 0..1. */
export interface AtmosphereState {
  /** Scene light multiplier before point lights (bright day ~[1,1,1]; night ~[0.30,0.36,0.62]). */
  ambient: RGB;
  /** Direction shadows fall, unit vector in world space, and length as a multiple of sprite height. */
  sunDir: Vec2;
  shadowLength: number;
  /** 0..1 (0 at night / overcast). */
  shadowAlpha: number;
  /** Colour grade. */
  tint: RGB;
  saturation: number;
  contrast: number;
  /** Mist / fog: 0..1 density, colour, drift in px/s. Lights bloom into halos as density rises. */
  fogDensity: number;
  fogColor: RGB;
  fogDrift: Vec2;
  /** Drifting cloud shadows on sunny days: 0..1. */
  cloudShadow: number;
  cloudDrift: Vec2;
  /** Wind strength 0..1 (drives sway) and gustiness. */
  wind: number;
  gust: number;
  /** Bloom strength 0..1. */
  bloom: number;
  vignette: number;
  /** 0..1 lightning flash. */
  flash: number;
  /** Seasonal palette cross-fade: row ids and 0..1 mix from `seasonRow` to `seasonRowNext`. */
  seasonRow: string;
  seasonRowNext?: string;
  seasonMix?: number;
  /** Water look. */
  waterShallow: RGB;
  waterDeep: RGB;
  /** 0..1 sun/moon glints on water. */
  waterSparkle: number;
  /** 0..1 rain ripple density. */
  rain: number;
  /** 0..1: how lit building windows are (uses palette row 'windows.lit'). */
  windowGlow: number;
  /** Indoor maps ignore sky effects (fog, clouds, sun shadows). */
  indoor: boolean;
}

/** Screen-space drawing in UI virtual pixels. Text is drawn by the font module through `sprite`. */
export interface UiDraw {
  /** UI virtual size. Every screen must fit inside 400x216 (see ARCHITECTURE: "UI safe box"). */
  readonly w: number;
  readonly h: number;
  sprite(sprite: string | Frame, x: number, y: number, opts?: { frame?: number; alpha?: number; tint?: RGB; pal?: string | number; flipX?: boolean; scale?: number; scaleX?: number; scaleY?: number; rot?: number; /** Ignore the sprite's anchor and place its top-left at x,y. Default true for UI. */ topLeft?: boolean; flash?: number }): void;
  /** Nine-slice a sprite that has meta.slice. */
  nine(sprite: string, x: number, y: number, w: number, h: number, opts?: { alpha?: number; tint?: RGB; pal?: string | number }): void;
  rect(x: number, y: number, w: number, h: number, color: RGBA): void;
  pushClip(x: number, y: number, w: number, h: number): void;
  popClip(): void;
}

export interface RenderQuality {
  bloom: boolean; shadows: boolean; water: boolean; fog: boolean; clouds: boolean;
  /** (renderer addition) Automatic low-quality fallback when frames are slow. Default true. */
  auto?: boolean;
}

export interface IRenderer {
  readonly canvas: HTMLCanvasElement;
  /** Visible world area in world px and device px per world px. */
  readonly view: { w: number; h: number; scale: number };
  /** UI virtual size and device px per UI px. */
  readonly uiView: { w: number; h: number; scale: number };
  readonly ui: UiDraw;
  readonly quality: RenderQuality;
  /** Seconds since start (drives shader animation). */
  readonly time: number;
  readonly stats: {
    drawCalls: number; sprites: number; lights: number;
    /** (renderer addition) Smoothed frame interval in ms, and CPU ms spent between begin() and end(). */
    frameMs?: number; cpuMs?: number;
  };

  /** Upload atlas pages + palette. May be called again when art hot-reloads. */
  setAtlas(atlas: AtlasData): void;
  /** Palette row index by id (0 if unknown). */
  palRow(id: string): number;
  /** 'auto' picks scales from the window, device pixel ratio and touch-vs-mouse (see ARCHITECTURE). */
  setScale(world: number | 'auto', ui: number | 'auto'): void;
  setQuality(q: Partial<RenderQuality>): void;

  begin(camera: CameraState, atmosphere: AtmosphereState): void;
  sprite(cmd: SpriteCmd): void;
  light(cmd: LightCmd): void;
  /** Screen-space sprite in WORLD virtual px, drawn after lighting and before UI (rain streaks, snow, screen wipes). */
  overlay(cmd: SpriteCmd): void;
  end(): void;

  /** Device/CSS px (clientX/Y) -> world px, and world px -> UI virtual px (for bubbles/name tags anchored to world things). */
  screenToWorld(clientX: number, clientY: number): Vec2;
  screenToUi(clientX: number, clientY: number): Vec2;
  worldToUi(x: number, y: number): Vec2;

  // --- optional additions by the renderer agent
  /** Flush queued UI draws now. end() and a microtask after the frame do this automatically. */
  present?(): void;
  /** Force the touch (true) or mouse (false) scale policy; null = detect from the device. */
  setTouch?(touch: boolean | null): void;
  /** Sprite ids requested through the renderer that are not in the atlas. */
  missing?(): string[];
  /** Release GL resources and listeners. */
  destroy?(): void;
}
