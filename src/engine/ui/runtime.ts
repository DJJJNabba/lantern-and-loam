/**
 * What a UiFrame needs from the Ui runtime (implemented by `Ui` in ui.ts). Split out so frame/widgets/dialogue can be
 * tested and read without the whole runtime.
 */
import type { ItemStack, Rect } from '@/core/types';
import type { TextLayout, TokenResolver } from '@/engine/ui/font';
import type { TextOpts } from '@/core/ui';
import type { DragMachine } from './drag';
import type { UiInput } from './input-snap';
import type { Layer } from './layer';
import type { ScrollState } from './scroll';
import type { Skin } from './skin';

export const HIT_FOCUS = 1;
export const HIT_SFX = 2;
export const HIT_SLOT = 4;
export const HIT_SCROLL = 8;
export const HIT_BLOCK = 16;

export interface HitRec {
  key: string;
  id: string;
  layer: Layer | null;
  x: number; y: number; w: number; h: number;
  flags: number;
  scroll: ScrollState | null;
}

export interface UiRuntime {
  readonly inp: UiInput;
  readonly drag: DragMachine;
  readonly skin: Skin;
  readonly frameNo: number;
  /** Topmost widget under the pointer (from the previous frame's hit list). */
  readonly hotKey: string | null;
  /** Widget the pointer was pressed on (until release). */
  activeKey: string | null;
  /** The press already produced an alt-click (long-press) / became a drag or scroll: no click on release. */
  suppressClick: boolean;
  /** Touch: widget whose tooltip is shown after a long-press. */
  tipKey: string | null;
  /** Scroll region that receives the wheel this frame. */
  readonly wheelTarget: string | null;
  readonly focusVisible: boolean;
  /** Widget that had focus when the keyboard/pad confirm went down (its release clicks only that widget). */
  confirmKey: string | null;
  scrollCandidate: ScrollState | null;
  scrollPressY: number;
  /** Text input editing state. */
  readonly editKey: string | null;
  editBegin(key: string, value: string, r: Rect, max: number): void;
  /** Settings `reduceMotion` (no pulsing / bobbing). Optional. */
  readonly reduceMotion?: boolean;
  /** Touch only: arm a text field under a finger so its lift opens the native input inside the gesture (optional). */
  editArm?(key: string, value: string, r: Rect, max: number): void;
  editEnd(): void;
  editValue(): string;
  addHit(key: string, id: string, layer: Layer | null, x: number, y: number, w: number, h: number, flags: number, scroll: ScrollState | null): void;
  layout(text: string, opts: TextOpts | undefined): TextLayout;
  readonly resolveToken: TokenResolver;
  setTooltip(layer: Layer, text: string): void;
  sfx(id: string, volume?: number): void;
  closeLayer(layer: Layer, result: unknown): void;
  itemIcon(id: string): string;
  itemTip(stack: ItemStack): string;
  spriteSize(id: string): { w: number; h: number };
  hasSprite(id: string): boolean;
  readonly safe: Rect;
  /** Register a rect tooltips must not cover this frame (screen titles: `font: 'title'` / scaled text). */
  addAvoid?(x: number, y: number, w: number, h: number): void;
}
