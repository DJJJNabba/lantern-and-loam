/**
 * Font + text-layout types. Pure data, no DOM.
 * Metrics live in a font sprite's `meta.font` (see src/art/fonts) and are read by the registry.
 */
import type { RGBA } from '@/core/types';

/** One glyph: which frame of the font sprite to draw, how far to move the pen, and ink extents. */
export interface FontGlyph {
  /** Frame index in the font sprite. */
  frame: number;
  /** Pen advance in px (ink width + tracking, unless overridden). */
  advance: number;
  /** X offset applied when drawing (negative = overhang to the left, e.g. the tail of `j`). Default 0. */
  left?: number;
  /** Ink width in px (columns that contain pixels, counted from the cell's left edge). */
  w: number;
}

/** What `meta.font` holds on a baked `font.<id>` sprite. */
export interface FontMetrics {
  /** Default line pitch in px. */
  lineHeight: number;
  /** Px from the top of a glyph cell to the baseline (the first row below the letters). */
  baseline: number;
  /** Size of every glyph cell (all frames are cellW x cellH, glyph drawn from the top-left). */
  cellW: number;
  cellH: number;
  /** Advance of U+0020 SPACE. */
  space: number;
  /** Default gap between glyphs that is already folded into each `advance`. */
  tracking?: number;
  /** Cap height and x-height in px (informational, used for icon/underline placement). */
  capHeight?: number;
  xHeight?: number;
  /** Extra advance per glyph for faux bold ({b}...{/b}). Default 1. */
  bold?: number;
  /** If set, frame `glyph.frame + boldOffset` is a drawn bold variant; otherwise bold is drawn twice, 1 px apart. */
  boldOffset?: number;
  glyphs: Record<string, FontGlyph>;
  /** Pair kerning: key is the two characters concatenated ("AV"), value is added to the advance (usually negative). */
  kerning?: Record<string, number>;
}

/** A registered font. */
export interface Font {
  /** Short id: 'body' | 'small' | 'title' | ... */
  id: string;
  /** Sprite id that holds the glyph frames ('font.body'). */
  sprite: string;
  metrics: FontMetrics;
  /** True when the metrics came from the built-in sources rather than a baked atlas sprite. */
  builtin?: boolean;
}

export type ColorValue = string | RGBA;

/** Parsed markup. */
export type MarkupNode =
  | { t: 'text'; s: string; color?: string; bold: boolean }
  | { t: 'icon'; id: string; color?: string; bold: boolean }
  | { t: 'br' }
  /** A `{name}` / `{name:arg}` token not handled by the markup itself ({e:happy}, {player}, {farm}, ...). */
  | { t: 'token'; name: string; arg?: string; raw: string; color?: string; bold: boolean };

/**
 * Resolves `{name}` / `{name:arg}` tokens. Return a string to insert it as plain text (no markup parsing),
 * or null/undefined to turn the token into an invisible mark (reported in `TextLayout.marks`, e.g. emotions).
 */
export type TokenResolver = (name: string, arg: string | undefined) => string | null | undefined;

export interface LayoutOptions {
  font?: string;
  align?: 'left' | 'center' | 'right';
  wrap?: number;
  reveal?: number;
  lineHeight?: number;
  /** Default colour for runs without {c:...}; usually left to drawText. */
  color?: ColorValue;
  /** Resolver for {player}, {farm}, {e:...} style tokens. */
  resolve?: TokenResolver;
  /** Inline icon edge in px. Default: the line height. */
  iconSize?: number;
  /** Treat the whole text as {b}. */
  bold?: boolean;
}

export interface GlyphItem {
  kind: 'glyph';
  ch: string;
  frame: number;
  /** Top-left of the glyph cell relative to the layout origin. */
  x: number;
  y: number;
  color?: string;
  bold: boolean;
  /** Reveal index (typewriter order). */
  index: number;
  line: number;
}

export interface IconItem {
  kind: 'icon';
  sprite: string;
  x: number;
  y: number;
  /** Drawn size in px and the scale that gives it (size / 16). */
  size: number;
  scale: number;
  index: number;
  line: number;
}

export type LayoutItem = GlyphItem | IconItem;

export interface LayoutLine {
  /** Left of the line's ink after alignment, its ink width, and its top. */
  x: number;
  w: number;
  y: number;
}

export interface TextMark {
  /** Number of revealable units before this mark (the mark "fires" once reveal >= index). */
  index: number;
  name: string;
  arg?: string;
}

export interface TextLayout {
  font: Font;
  items: LayoutItem[];
  lines: LayoutLine[];
  /** Measured size (ink width of the widest line; lines * lineHeight). Ignores `reveal`. */
  w: number;
  h: number;
  lineHeight: number;
  /** Total revealable units (glyphs, spaces, icons). */
  total: number;
  /** Units revealed (min(reveal, total)). */
  shown: number;
  /** True when every unit is revealed. */
  done: boolean;
  marks: TextMark[];
}

export interface DrawTextOptions {
  /** Colour for runs without {c:...}. Palette name ('ink.0', 'paper.4'), '#rrggbb', or RGBA 0..1. Default 'ink.0'. */
  color?: ColorValue;
  /** 1-px drop shadow (down-right). true = automatic contrast colour. */
  shadow?: ColorValue | boolean;
  /** 1-px 4-direction outline. true = automatic contrast colour. */
  outline?: ColorValue | boolean;
  alpha?: number;
  /** Palette name -> RGBA. Default: the resolver set with setColorResolver(), else the built-in table. */
  resolveColor?: (name: string) => RGBA | undefined;
  /** Integer scale for big headings (glyphs drawn with scale, positions multiplied). Default 1. */
  scale?: number;
  /** Draw only items whose typewriter index is below this (reveal without re-laying out). Default all. */
  reveal?: number;
}
