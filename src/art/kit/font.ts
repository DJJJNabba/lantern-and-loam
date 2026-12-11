/**
 * Tiny 3x5 label font for previews and debug overlays (NOT the game's UI font; that lives in engine/ui).
 * Upper-case only; lower-case input is upper-cased. Advance 4 px, line height 6 px.
 */
const G: Record<string, string> = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
  F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
  K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
  P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
  Z: '111001010100111', '0': '111101101101111', '1': '010110010010111', '2': '110001010100111', '3': '110001010001110',
  '4': '101101111001001', '5': '111100110001110', '6': '011100111101111', '7': '111001010010010', '8': '111101111101111',
  '9': '111101111001110', '.': '000000000000010', ',': '000000000010100', ':': '000010000010000', '-': '000000111000000',
  _: '000000000000111', '@': '010101111100011', '/': '001001010100100', '(': '010100100100010', ')': '010001001001010',
  '#': '101111101111101', '+': '000010111010000', "'": '010010000000000', '!': '010010010000010', '?': '110001010000010',
  '|': '010010010010010', '=': '000111000111000', '*': '000101010101000', '[': '110100100100110', ']': '011001001001011',
  '<': '001010100010001', '>': '100010001010100', '%': '101001010100101', ' ': '000000000000000',
};

export const LABEL_ADVANCE = 4;
export const LABEL_LINE = 6;

/** Width in px of a label. */
export function labelWidth(text: string): number {
  return text.length ? text.length * LABEL_ADVANCE - 1 : 0;
}

/** Visit each lit pixel of a label (top-left at x,y). */
export function forEachLabelPixel(text: string, x: number, y: number, plot: (px: number, py: number) => void): void {
  let cx = x;
  for (const ch of text.toUpperCase()) {
    const g = G[ch] ?? G['?'];
    for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (g[j * 3 + i] === '1') plot(cx + i, y + j);
    cx += LABEL_ADVANCE;
  }
}

/** Truncate a label to fit `maxW` px (adds '.' when cut). */
export function fitLabel(text: string, maxW: number): string {
  const n = Math.floor((maxW + 1) / LABEL_ADVANCE);
  return text.length <= n ? text : text.slice(0, Math.max(0, n - 1)) + '.';
}
