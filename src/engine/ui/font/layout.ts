/**
 * Text layout: markup -> positioned glyphs and icons, with word wrap, long-word breaking, alignment,
 * kerning, line height and typewriter reveal. Pure; no drawing.
 *
 * Wrapping is always computed for the whole text, so lines never jump while `reveal` grows.
 * Reveal counts glyphs, spaces and icons (one unit each); markup, colours and marks never count.
 */
import type { Font, LayoutItem, LayoutLine, LayoutOptions, TextLayout, TextMark } from './types';
import { parseMarkup } from './markup';
import { FontRegistry, fonts as defaultFonts, glyphFor } from './registry';

type Atom =
  | { k: 'g'; ch: string; frame: number; adv: number; left: number; ink: number; bold: boolean; color?: string; index: number; brk: boolean }
  | { k: 'icon'; sprite: string; size: number; adv: number; index: number }
  | { k: 'sp'; adv: number; index: number; nb: boolean }
  | { k: 'br' }
  | { k: 'mark'; name: string; arg?: string; index: number };

/** Characters after which a line may break (besides spaces). */
const BREAK_AFTER = new Set(['-', '–', '—', '/']);

function atomize(text: string, font: Font, opts: LayoutOptions, iconSize: number): { atoms: Atom[]; total: number } {
  const m = font.metrics;
  const boldExtra = m.bold ?? 1;
  const atoms: Atom[] = [];
  let index = 0;
  const pushText = (s: string, color: string | undefined, bold: boolean) => {
    for (const ch of s) {
      if (ch === '\n') { atoms.push({ k: 'br' }); continue; }
      if (ch === ' ' || ch === ' ' || ch === '\t') {
        atoms.push({ k: 'sp', adv: ch === '\t' ? m.space * 4 : m.space, index: index++, nb: ch === ' ' });
        continue;
      }
      const g = glyphFor(m, ch);
      if (!g) { atoms.push({ k: 'sp', adv: m.space, index: index++, nb: true }); continue; }
      atoms.push({
        k: 'g', ch, frame: bold && m.boldOffset !== undefined ? g.frame + m.boldOffset : g.frame, adv: g.advance + (bold ? boldExtra : 0), left: g.left ?? 0,
        ink: g.w + (bold ? boldExtra : 0), bold, color, index: index++, brk: BREAK_AFTER.has(ch),
      });
    }
  };
  for (const n of parseMarkup(text)) {
    const forceBold = !!opts.bold;
    if (n.t === 'text') pushText(n.s, n.color, n.bold || forceBold);
    else if (n.t === 'br') atoms.push({ k: 'br' });
    else if (n.t === 'icon') atoms.push({ k: 'icon', sprite: n.id, size: iconSize, adv: iconSize + (m.tracking ?? 1), index: index++ });
    else {
      const r = opts.resolve?.(n.name, n.arg);
      if (typeof r === 'string') pushText(r, n.color, n.bold || forceBold);
      else atoms.push({ k: 'mark', name: n.name, arg: n.arg, index });
    }
  }
  return { atoms, total: index };
}

interface Placed { a: Atom; x: number }

/** Lay out rich text. `registry` defaults to the shared font registry. */
export function layoutText(text: string, opts: LayoutOptions = {}, registry: FontRegistry = defaultFonts): TextLayout {
  const font = registry.get(opts.font ?? 'body');
  const m = font.metrics;
  const lineHeight = Math.max(1, Math.round(opts.lineHeight ?? m.lineHeight));
  const iconSize = Math.max(1, Math.round(opts.iconSize ?? lineHeight));
  const kern = m.kerning ?? {};
  const wrap = opts.wrap && opts.wrap > 0 ? opts.wrap : Infinity;
  const { atoms, total } = atomize(text, font, opts, iconSize);

  // ---- greedy line breaking over "segments" (runs between break opportunities)
  const lines: { items: Placed[]; ink: number }[] = [];
  let cur: Placed[] = [];
  let pen = 0, ink = 0;
  let prevCh: string | null = null;
  let pending: Atom[] = []; // spaces waiting to be placed before the next segment
  const marks: TextMark[] = [];

  const newLine = () => { lines.push({ items: cur, ink }); cur = []; pen = 0; ink = 0; prevCh = null; pending = []; };
  const kernFor = (a: Atom): number => (a.k === 'g' && prevCh !== null ? kern[prevCh + a.ch] ?? 0 : 0);
  const inkRight = (a: Atom, x: number): number => (a.k === 'g' ? x + a.left + a.ink : a.k === 'icon' ? x + a.size : x);

  /** Place an atom at the pen (no wrap checks). */
  const place = (a: Atom) => {
    if (a.k === 'g') {
      pen += kernFor(a);
      cur.push({ a, x: pen });
      ink = Math.max(ink, inkRight(a, pen));
      pen += a.adv; prevCh = a.ch;
    } else if (a.k === 'icon') {
      cur.push({ a, x: pen });
      ink = Math.max(ink, inkRight(a, pen));
      pen += a.adv; prevCh = null;
    } else if (a.k === 'sp') {
      cur.push({ a, x: pen });
      pen += a.adv; prevCh = null;
    } else if (a.k === 'mark') {
      cur.push({ a, x: pen });
    }
  };

  /** Ink right edge if `seg` were placed after the pending spaces, from the current pen. */
  const measureSeg = (seg: Atom[], withPending: boolean): number => {
    let p = pen, pc = prevCh, r = 0;
    if (withPending) for (const s of pending) { if (s.k === 'sp') { p += s.adv; pc = null; } }
    for (const a of seg) {
      if (a.k === 'g') { p += pc !== null ? kern[pc + a.ch] ?? 0 : 0; r = Math.max(r, p + a.left + a.ink); p += a.adv; pc = a.ch; }
      else if (a.k === 'icon') { r = Math.max(r, p + a.size); p += a.adv; pc = null; }
      else if (a.k === 'sp') { p += a.adv; pc = null; }
    }
    return r;
  };

  const hasInk = () => ink > 0;
  const placeSegment = (seg: Atom[]) => {
    // Wrap before the segment if it would overflow (newLine() also drops the pending spaces).
    if (hasInk() && measureSeg(seg, true) > wrap) newLine();
    for (const s of pending) place(s);
    pending = [];
    // Long word: break between characters when it does not fit on an empty line either.
    if (measureSeg(seg, false) > wrap) {
      for (const a of seg) {
        if ((a.k === 'g' || a.k === 'icon') && hasInk() && inkRight(a, pen + kernFor(a)) > wrap) newLine();
        place(a);
      }
    } else for (const a of seg) place(a);
  };

  // Split atoms into units: br | space | segment
  let seg: Atom[] = [];
  const endSeg = () => { if (seg.length) placeSegment(seg); seg = []; };
  for (const a of atoms) {
    if (a.k === 'br') { endSeg(); pending = []; newLine(); continue; }
    if (a.k === 'sp' && !a.nb) { endSeg(); pending.push(a); continue; }
    seg.push(a);
    if (a.k === 'g' && a.brk) endSeg();
  }
  endSeg();
  // Trailing spaces are kept on the last line for reveal continuity but never count as ink.
  for (const s of pending) place(s);
  lines.push({ items: cur, ink });

  // ---- alignment + output
  const maxInk = Math.max(0, ...lines.map((l) => l.ink));
  const box = wrap !== Infinity ? wrap : maxInk;
  const align = opts.align ?? 'left';
  const yOff = Math.max(0, Math.floor((lineHeight - m.lineHeight) / 2));
  const reveal = opts.reveal === undefined ? Infinity : Math.max(0, Math.floor(opts.reveal));
  const items: LayoutItem[] = [];
  const outLines: LayoutLine[] = [];
  lines.forEach((ln, li) => {
    const dx = align === 'center' ? Math.floor((box - ln.ink) / 2) : align === 'right' ? box - ln.ink : 0;
    const top = li * lineHeight;
    outLines.push({ x: dx, w: ln.ink, y: top });
    for (const p of ln.items) {
      const a = p.a;
      if (a.k === 'mark') { marks.push({ index: a.index, name: a.name, ...(a.arg !== undefined ? { arg: a.arg } : {}) }); continue; }
      if (a.k === 'g') {
        if (a.index >= reveal) continue;
        const it: LayoutItem = { kind: 'glyph', ch: a.ch, frame: a.frame, x: dx + p.x + a.left, y: top + yOff, bold: a.bold, index: a.index, line: li };
        if (a.color !== undefined) it.color = a.color;
        items.push(it);
      } else if (a.k === 'icon') {
        if (a.index >= reveal) continue;
        items.push({ kind: 'icon', sprite: a.sprite, x: dx + p.x, y: top + Math.floor((lineHeight - a.size) / 2), size: a.size, scale: a.size / 16, index: a.index, line: li });
      }
    }
  });
  const shown = Math.min(total, reveal);
  return { font, items, lines: outLines, w: maxInk, h: lines.length * lineHeight, lineHeight, total, shown, done: shown >= total, marks };
}

/** Size of rich text without producing draw items you do not need. */
export function measureText(text: string, opts: LayoutOptions = {}, registry: FontRegistry = defaultFonts): { w: number; h: number } {
  const l = layoutText(text, { ...opts, reveal: undefined }, registry);
  return { w: l.w, h: l.h };
}
