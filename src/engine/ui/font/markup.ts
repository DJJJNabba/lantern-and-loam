/**
 * Text markup parser.
 *
 *   {c:amber.2}...{/c}   colour (palette name or #rrggbb); nests
 *   {b}...{/b}           bold (faux bold); nests
 *   {i:item.turnip}      inline icon (a 16x16 sprite, scaled to the line height)
 *   {e:happy} {player} {farm} {anything:arg}
 *                        tokens handed to the caller's resolver (see layoutText)
 *   \n                   line break
 *   {{                   a literal '{'
 *
 * Unclosed tags close at the end of the text; stray closers are ignored. A '{' that does not start a valid tag
 * (e.g. "{ oops") is kept as text.
 */
import type { MarkupNode } from './types';

const TAG = /^\{(\/?)([a-zA-Z_][\w-]*)(?::([^{}]*))?\}/;

export function parseMarkup(text: string): MarkupNode[] {
  const out: MarkupNode[] = [];
  const colors: string[] = [];
  let bold = 0;
  let buf = '';
  const style = () => ({ color: colors.length ? colors[colors.length - 1] : undefined, bold: bold > 0 });
  const flush = () => {
    if (!buf) return;
    const st = style();
    const last = out[out.length - 1];
    if (last && last.t === 'text' && last.color === st.color && last.bold === st.bold) last.s += buf;
    else out.push({ t: 'text', s: buf, ...st });
    buf = '';
  };

  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (ch === '\n') { flush(); out.push({ t: 'br' }); i++; continue; }
    if (ch === '\r') { i++; continue; }
    if (ch === '{') {
      if (text[i + 1] === '{') { buf += '{'; i += 2; continue; }
      const m = TAG.exec(text.slice(i, i + 200));
      if (m) {
        const [raw, close, name, arg] = m;
        i += raw.length;
        if (close) {
          if (name === 'c') { flush(); colors.pop(); continue; }
          if (name === 'b') { flush(); if (bold > 0) bold--; continue; }
          continue; // unknown closer: ignore
        }
        if (name === 'c' && arg !== undefined) { flush(); colors.push(arg.trim()); continue; }
        if (name === 'b' && arg === undefined) { flush(); bold++; continue; }
        if (name === 'i' && arg) { flush(); out.push({ t: 'icon', id: arg.trim(), ...style() }); continue; }
        flush();
        const node: MarkupNode = { t: 'token', name, raw, ...style() };
        if (arg !== undefined) node.arg = arg;
        out.push(node);
        continue;
      }
    }
    buf += ch;
    i++;
  }
  flush();
  return out;
}

/** Plain text with all markup removed and tokens dropped (for accessibility / logs / search). */
export function stripMarkup(text: string): string {
  return parseMarkup(text).map((n) => (n.t === 'text' ? n.s : n.t === 'br' ? '\n' : '')).join('');
}
