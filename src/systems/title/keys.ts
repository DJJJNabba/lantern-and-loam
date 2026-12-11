/** Key rebinding helpers (pure): which actions are rebindable, key labels, keyboard-code replacement, conflicts. */
import type { InputAction } from '@/core/services';

export const REBINDABLE: readonly { action: InputAction; label: string }[] = [
  { action: 'up', label: 'Walk up' }, { action: 'down', label: 'Walk down' }, { action: 'left', label: 'Walk left' },
  { action: 'right', label: 'Walk right' }, { action: 'use', label: 'Use tool' }, { action: 'interact', label: 'Interact' },
  { action: 'menu', label: 'Menu' }, { action: 'cancel', label: 'Back' }, { action: 'journal', label: 'Journal' },
  { action: 'map', label: 'Map' }, { action: 'hotbar_next', label: 'Next item' }, { action: 'hotbar_prev', label: 'Previous item' },
  { action: 'chat', label: 'Quick chat' }, { action: 'emote', label: 'Emotes' },
];

/** Keyboard codes (as opposed to mouse / wheel / gamepad / stick). */
export const isKeyCode = (c: string): boolean => !/^(Mouse|Wheel|Pad|Stick)/.test(c);

const LABELS: Record<string, string> = {
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Mouse0: 'Left click', Mouse1: 'Middle click', Mouse2: 'Right click',
  Space: 'Space', Escape: 'Esc', Enter: 'Enter', Tab: 'Tab', BracketLeft: '[', BracketRight: ']', Backquote: '`', WheelUp: 'Wheel up',
  WheelDown: 'Wheel down', ShiftLeft: 'Shift', ShiftRight: 'R Shift', ControlLeft: 'Ctrl', ControlRight: 'R Ctrl', AltLeft: 'Alt',
  Backspace: 'Backspace', PageUp: 'PgUp', PageDown: 'PgDn', Minus: '-', Equal: '=', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'",
};

export function keyName(code: string): string {
  if (LABELS[code]) return LABELS[code];
  const m = /^(?:Key|Digit|Numpad)(.+)$/.exec(code);
  return m ? m[1] : code;
}

/** Replace an action's keyboard keys with `code`, keeping its mouse/pad/stick codes. */
export function withKey(codes: readonly string[], code: string): string[] {
  return [code, ...codes.filter((c) => !isKeyCode(c) && c !== code)];
}

/** Keyboard keys bound to more than one of the given actions. `allowed` pairs (e.g. defaults that share) are ignored. */
export function findConflicts(binds: Readonly<Record<string, readonly string[]>>, actions: readonly string[], allowed: ReadonlySet<string> = new Set()): Map<string, string[]> {
  const byCode = new Map<string, string[]>();
  for (const a of actions) for (const c of binds[a] ?? []) {
    if (!isKeyCode(c)) continue;
    const l = byCode.get(c) ?? [];
    if (!l.includes(a)) l.push(a);
    byCode.set(c, l);
  }
  const out = new Map<string, string[]>();
  for (const [c, l] of byCode) {
    if (l.length < 2) continue;
    if (allowed.has([...l].sort().join('+'))) continue;
    out.set(c, l);
  }
  return out;
}
