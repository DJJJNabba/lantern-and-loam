/**
 * Default bindings. Codes are KeyboardEvent.code values ('KeyE', 'ArrowUp', 'Tab'), mouse buttons 'Mouse0' (left) /
 * 'Mouse1' (middle) / 'Mouse2' (right), wheel 'WheelUp' / 'WheelDown', and standard-mapping gamepad buttons 'Pad0'..'Pad16'
 * (0 A, 1 B, 2 X, 3 Y, 4 LB, 5 RB, 6 LT, 7 RT, 8 Back, 9 Start, 12-15 d-pad up/down/left/right), and the left stick
 * pushed past half way 'StickUp' / 'StickDown' / 'StickLeft' / 'StickRight' (for menu navigation).
 */
import type { InputAction } from '@/core/services';

/**
 * Logical actions the kernel feeds: the contract's `InputAction` plus kernel extras not yet in `src/core/services.ts`
 * (`dodge`: combat dodge-step, Space / pad B). Read extras through `kernelOf(game).input` (typed), e.g.
 * `kernelOf(game)?.input.pressed('dodge')`; `game.input.pressed('dodge' as InputAction)` works too.
 */
export type KernelAction = InputAction | 'dodge';

export const INPUT_ACTIONS: readonly KernelAction[] = ['up', 'down', 'left', 'right', 'use', 'interact', 'menu', 'cancel', 'pause',
  'journal', 'map', 'hotbar_next', 'hotbar_prev', 'tab_next', 'tab_prev', 'chat', 'emote', 'debug', 'dodge'];

export const DEFAULT_BINDINGS: Readonly<Record<KernelAction, readonly string[]>> = {
  up: ['KeyW', 'ArrowUp', 'Pad12', 'StickUp'],
  down: ['KeyS', 'ArrowDown', 'Pad13', 'StickDown'],
  left: ['KeyA', 'ArrowLeft', 'Pad14', 'StickLeft'],
  right: ['KeyD', 'ArrowRight', 'Pad15', 'StickRight'],
  use: ['Mouse0', 'KeyC', 'Pad2'],
  interact: ['Mouse2', 'KeyE', 'KeyX', 'Pad0'],
  menu: ['Tab', 'KeyI', 'Pad3'],
  cancel: ['Escape', 'Pad1'],
  pause: ['Escape', 'Pad9'],
  journal: ['KeyJ', 'Pad8'],
  map: ['KeyM'],
  hotbar_next: ['WheelDown', 'Pad5'],
  hotbar_prev: ['WheelUp', 'Pad4'],
  tab_next: ['BracketRight', 'PageDown', 'Pad7'],
  tab_prev: ['BracketLeft', 'PageUp', 'Pad6'],
  chat: ['KeyT', 'Enter'],
  emote: ['KeyY'],
  debug: ['Backquote', 'F1'],
  // Pad B is shared with `cancel`: gameplay should ignore dodge while a screen/dialogue is open (the UI consumes it).
  dodge: ['Space', 'Pad1'],
};

/** Number-row keys -> hotbar slot 0..11. */
export const HOTBAR_KEYS: readonly string[] = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal'];

export function defaultBindings(): Record<KernelAction, string[]> {
  const out = {} as Record<KernelAction, string[]>;
  for (const a of INPUT_ACTIONS) out[a] = DEFAULT_BINDINGS[a].slice();
  return out;
}
