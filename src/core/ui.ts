/**
 * UI contract. Owner: orchestrator. The UI toolkit agent may ADD optional members, never rename/remove.
 *
 * The UI is IMMEDIATE-MODE: every frame each open screen's `draw(f)` is called with a UiFrame and re-declares its
 * widgets. Widgets return interaction results directly (`if (f.button(...)) { ... }`). The toolkit handles pointer
 * (mouse AND touch), keyboard/gamepad focus navigation, tooltips, scrolling and open/close animation.
 *
 * LAYOUT RULES
 *  - Coordinates are UI virtual px. `f.w`/`f.h` vary by device. Every screen must fit a 400 x 216 SAFE BOX; use
 *    `f.safe` (a centred rect of at least that size) and never hard-code the full virtual size.
 *  - Touch: no hover. Anything shown on hover (tooltips, item details) must also be reachable by tap/long-press;
 *    interactive targets are at least 18 px; `f.touch` tells you to use the roomier layout.
 *  - Screens read state from stores and call actions; they never mutate game state directly.
 */
import type { ItemStack, Rect, RGBA, Unsub } from './types';
import type { UiDraw } from './render';

export interface TextOpts {
  /** Font id: 'body' (default), 'small', 'title'. */
  font?: string;
  /** Palette colour name ('ink.0', 'paper.4', 'amber.2') or RGBA. */
  color?: string | RGBA;
  align?: 'left' | 'center' | 'right';
  /** Wrap width in px. */
  wrap?: number;
  /** Drop shadow / outline colour for legibility over the world. */
  shadow?: string | RGBA | boolean;
  outline?: string | RGBA | boolean;
  alpha?: number;
  /** Max characters to reveal (typewriter). */
  reveal?: number;
  lineHeight?: number;
  /** (UI toolkit addition) Integer scale for big headings / notices. Measuring ignores it. */
  scale?: number;
}

export interface SlotResult { hovered: boolean; clicked: boolean; altClicked: boolean; dragStart: boolean; dropped: boolean; focused: boolean }

/** Per-frame immediate-mode drawing + widgets, in UI virtual px. */
export interface UiFrame {
  readonly w: number;
  readonly h: number;
  /** Centred safe box (>= 400x216) to lay screens out in. */
  readonly safe: Rect;
  readonly touch: boolean;
  /** Seconds since this screen opened (for intro animation) and frame delta. */
  readonly age: number;
  readonly dt: number;
  /** Raw draw access (sprites, nine-slice, rects, clipping). */
  readonly draw: UiDraw;

  // --- primitives
  /** Draw rich text. Markup: {c:colour}..{/c}, {i:spriteId} inline icon, {b}..{/b} emphasis, \n newlines. Returns the size drawn. */
  text(text: string, x: number, y: number, opts?: TextOpts): { w: number; h: number };
  measure(text: string, opts?: TextOpts): { w: number; h: number };
  /** Themed panel background ('panel' | 'paper' | 'wood' | 'dark' | 'tooltip' | 'slot' ...). */
  panel(r: Rect, style?: string): void;
  sprite(id: string, x: number, y: number, opts?: { frame?: number; scale?: number; alpha?: number; pal?: string | number; center?: boolean; flipX?: boolean }): void;
  /** An item icon with quantity + quality pip. */
  item(stack: ItemStack | null, x: number, y: number, opts?: { scale?: number; alpha?: number; qty?: boolean }): void;
  bar(r: Rect, fraction: number, style?: string): void;

  // --- widgets (ids must be unique within the screen and stable across frames)
  button(id: string, r: Rect, label: string, opts?: { icon?: string; disabled?: boolean; style?: string; tip?: string }): boolean;
  /** Inventory-style slot. Handles hover/focus highlight, tap, long-press/right-click (altClicked) and drag & drop. */
  slot(id: string, r: Rect, stack: ItemStack | null, opts?: { selected?: boolean; disabled?: boolean; ghost?: string; tip?: boolean }): SlotResult;
  checkbox(id: string, r: Rect, label: string, value: boolean): boolean;
  /** Returns the new value. */
  slider(id: string, r: Rect, value: number, min: number, max: number, step?: number): number;
  /** Returns the selected tab index. */
  tabs(id: string, r: Rect, labels: (string | { icon: string; tip?: string })[], selected: number): number;
  /** Returns the edited string (uses a native input overlay on touch). */
  textInput(id: string, r: Rect, value: string, opts?: { placeholder?: string; max?: number }): string;
  /** Scrollable region: draw children between begin/end using the returned y offset. */
  scrollBegin(id: string, r: Rect, contentHeight: number): number;
  scrollEnd(): void;
  /** Invisible hit area: hover/click/focus tracking for custom widgets. */
  hit(id: string, r: Rect, opts?: { focusable?: boolean; tip?: string }): { hovered: boolean; clicked: boolean; altClicked: boolean; down: boolean; focused: boolean };
  /** Show a tooltip this frame (rich text) near the pointer / focused widget. */
  tooltip(text: string): void;
  /** Smoothly animated value keyed by id (hover scale, counters ticking up, bars). */
  anim(id: string, target: number, speed?: number): number;
  /** True if the given widget currently has keyboard/gamepad focus; request default focus. */
  focused(id: string): boolean;
  focus(id: string): void;
  /** Close this screen, resolving `ui.open()` with a result. */
  close(result?: unknown): void;

  // --- optional additions by the UI toolkit agent
  /** The item drag in progress (any screen): source slot id (as given to `slot`) and its stack. Still set on the drop frame. */
  readonly drag?: { readonly from: string; readonly stack: ItemStack | null } | null;
  /** Standard close button (`ui.close`, default: top-right of `f.safe`). Clicking it closes the screen. Returns true when clicked. */
  closeButton?(r?: Rect): boolean;
  /** Draw an already laid-out text (font module TextLayout) with the frame's colours/transform. */
  drawLayout?(layout: unknown, x: number, y: number, opts?: { color?: string; alpha?: number; shadow?: boolean | string }): void;
}

export interface UiScreen<Args = unknown> {
  id: string;
  /** modal = blocks player control and lower screens. Default true. */
  modal?: boolean;
  /** Ask the clock to pause while open (solo only). Default false. */
  pause?: boolean;
  /** Dim the world behind. Default true for modal screens. */
  dim?: boolean;
  onOpen?(args: Args): void;
  onClose?(): void;
  update?(dt: number): void;
  draw(f: UiFrame): void;
  /** Back/cancel pressed. Return true if handled; default closes the screen. */
  onBack?(): boolean;
}

/** A persistent HUD element (clock, hotbar, energy bar, quest tracker, buffs, touch controls). */
export interface HudElement {
  id: string;
  /** Draw order. */
  order?: number;
  /** Hidden while a modal screen is open. Default true. */
  hideInMenus?: boolean;
  visible?(): boolean;
  draw(f: UiFrame): void;
}

export interface SayOpts {
  /** One string per page. */
  text: string | string[];
  /** Speaker name and portrait sprite id + emotion frame name. */
  speaker?: string;
  portrait?: string;
  emotion?: string;
  /** If given, shown after the last page; the promise resolves with the chosen index. */
  choices?: string[];
  /** Voice blip sfx id. */
  voice?: string;
}

export interface IUi {
  readonly w: number;
  readonly h: number;
  readonly touch: boolean;
  /** A modal screen or dialogue is open: gameplay input should be ignored. */
  readonly blocking: boolean;

  register(screen: UiScreen<any>): void;
  /** Open a registered screen. Resolves with the screen's close result. */
  open<R = unknown>(id: string, args?: unknown): Promise<R>;
  close(id?: string, result?: unknown): void;
  isOpen(id?: string): boolean;
  readonly top: string | null;

  readonly hud: { add(el: HudElement): Unsub; visible: boolean };

  /** Dialogue box with typewriter text, portrait and optional choices. Resolves with the chosen index (or -1). */
  say(opts: SayOpts | string | string[]): Promise<number>;
  /** Quick question with choices. Resolves with the index, or -1 if cancelled. */
  ask(text: string, choices: string[]): Promise<number>;
  /** Small transient notification stack. */
  toast(text: string, opts?: { icon?: string; kind?: 'info' | 'good' | 'bad' | 'item'; ms?: number }): void;
  /** World-anchored prompt bubble for the local player's current interaction target ("E  Talk"), or null to hide. */
  prompt(text: string | null, worldX?: number, worldY?: number): void;
  /** Resolve a palette colour name to RGBA for custom drawing. */
  color(name: string): RGBA;

  // --- optional additions by the UI toolkit agent
  /** Touch control rects in UI px (stick zone, buttons, reserved hotbar strip) so HUD elements can avoid them. */
  readonly touchLayout?: {
    stickZone: Rect; stick: Rect; use: Rect; interact: Rect; menu: Rect;
    /** Bottom-centre strip kept free for the hotbar. */
    hotbar: Rect;
    /** Every rect the touch controls occupy. */
    reserved: Rect[];
  };
}
