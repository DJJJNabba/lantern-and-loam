/**
 * Art data contracts: indexed-colour sprites, palette, atlas. OWNED BY THE ORCHESTRATOR.
 * The art kit (src/art/kit) produces these; the renderer (src/engine/render) consumes them.
 *
 * ALL game art is palette-indexed. A pixel is (palette index, alpha). Index 0 is always fully transparent.
 * Colours come from the master palette (src/art/palette.ts). Recolours, seasons and tool tiers are "palette rows":
 * alternative 256-entry colour tables the renderer can select (and cross-fade) per sprite at draw time.
 */

/** Reserved palette indices, guaranteed by the master palette. Tintable art (font glyphs, UI masks) is drawn in PAL_WHITE. */
export const PAL_TRANSPARENT = 0;
export const PAL_WHITE = 1;
export const PAL_INK = 2;

export interface IndexedImage {
  w: number;
  h: number;
  /** Palette index per pixel, row-major, length w*h. 0 = transparent. */
  idx: Uint8Array;
  /** Optional per-pixel alpha 0..255 (default: 255 wherever idx != 0). Use sparingly (glass, ghosts, soft UI shadows). */
  alpha?: Uint8Array;
}

export interface AnimDef {
  /** Frame indices into the sprite's frames. */
  frames: number[];
  fps: number;
  /** Default true. */
  loop?: boolean;
  /** Named markers on frame positions (index into `frames`), e.g. { 2: 'impact' } for tool swings / footsteps. */
  events?: Record<number, string>;
}

export interface SpriteMeta {
  /** Uses the current season's palette row by default, and `@<season>` variants if they exist. */
  seasonal?: boolean;
  /** Nine-slice insets [left, top, right, bottom] for UI panels. */
  slice?: [number, number, number, number];
  /** Default wind sway amplitude (px at the top of the sprite). */
  sway?: number;
  /** Default shadow style when drawn in the world. */
  shadow?: 'none' | 'blob' | 'cast';
  /** Free-form extra data (attachment points, hitboxes ...). */
  [k: string]: unknown;
}

/** A fully drawn sprite (one or more equally sized frames). */
export interface BakedSprite {
  /** Dotted id. Conventions: terrain.<id>, obj.<id>, crop.<id>, tree.<id>, item.<id>, char.<id>, portrait.<id>, monster.<id>, animal.<id>, build.<id>, ui.<name>, fx.<name>, font.<id>. Seasonal variant: '<id>@winter'. */
  id: string;
  w: number;
  h: number;
  /** Anchor in px from the frame's top-left. World sprites: bottom-centre ([w/2, h]). Tiles/UI/icons: [0, 0]. */
  anchor: [number, number];
  frames: IndexedImage[];
  anims?: Record<string, AnimDef>;
  meta?: SpriteMeta;
}

/** What an art module default-exports (an array of these). Created with the art kit helpers; baked lazily at boot. */
export interface SpriteSource {
  id: string;
  bake(): BakedSprite;
}

export interface PaletteData {
  /** Number of colours (<= 256). Index 0 is transparent. */
  size: number;
  /** Base colours, size*4 bytes RGBA (row 0). */
  rgba: Uint8Array;
  /** Emissive strength per index 0..255. Emissive pixels ignore darkness and feed bloom (lantern paper, lit windows, fireflies, spirit glow). */
  emissive: Uint8Array;
  /** Ramp/colour name -> index, e.g. 'grass.3', 'amber.2'. */
  names: Record<string, number>;
  /** Alternative colour tables. Row 0 is always the base palette ('base'). */
  rows: PaletteRow[];
}

export interface PaletteRow {
  /** e.g. 'base', 'season.spring', 'season.autumn', 'tier.copper', 'windows.lit', 'dye.indigo'. */
  id: string;
  /** 256*4 bytes RGBA: colour shown for each palette index when this row is active. */
  rgba: Uint8Array;
  /** 256 bytes emissive strength for this row. */
  emissive: Uint8Array;
}

/** One frame's location in an atlas page. */
export interface Frame {
  /** Sprite id this frame belongs to and its frame index. */
  sprite: string;
  index: number;
  page: number;
  x: number;
  y: number;
  w: number;
  h: number;
  ax: number;
  ay: number;
  meta?: SpriteMeta;
}

export interface AtlasData {
  pages: IndexedImage[];
  /** sprite id -> frames (in order). */
  sprites: Map<string, Frame[]>;
  anims: Map<string, Record<string, AnimDef>>;
  palette: PaletteData;
}

/** Runtime sprite lookup (game.sprites). Missing sprites resolve to a visible placeholder and are logged once. */
export interface ISpriteStore {
  has(id: string): boolean;
  /** Frame `index` of sprite `id` (default 0). Resolves `<id>@<season>` first when `season` is given. Never returns undefined. */
  frame(id: string, index?: number, season?: string): Frame;
  frames(id: string): readonly Frame[];
  anim(id: string, anim: string): AnimDef | undefined;
  /** Frame for an animation at time t (seconds). Falls back to frame 0. */
  animFrame(id: string, anim: string, t: number): Frame;
  /** Ids of all sprites that were requested but missing (for the validator). */
  missing(): string[];
  readonly atlas: AtlasData;
  /** Register sprites after boot (player avatars); re-packs runtime pages and refreshes the renderer. */
  add?(baked: readonly BakedSprite[]): unknown;
  remove?(ids: readonly string[]): unknown;
}
