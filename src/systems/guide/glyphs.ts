/**
 * Input glyph tokens in hint text: `[use] [interact] [menu] [move] [map] [journal] [cancel] [hotbar] [emote]
 * [tap] [hold] [drag] [pinch] [swipe] [dodge]` become key caps (keyboard, from the live bindings), pad buttons
 * (gamepad) or touch icons (the mini Use/Act/Menu buttons and gesture glyphs from src/art/guide).
 * Also: a tiny wrapping layout for text with inline glyphs, and plain-word substitution for long-form pages.
 */
import type { Game } from '@/core/game';
import type { InputMode } from '@/content/guide/_types';
import type { UiFrame } from '@/core/ui';
import { glyphFor, keyLabel } from '@/engine/ui';

export type GlyphPart = { kind: 'key'; label: string } | { kind: 'pad'; label: string; color: string } | { kind: 'sprite'; id: string; w: number };
export type Seg = { t: 'text'; s: string } | { t: 'glyph'; g: string };

const TOKEN = /\[([a-z_]+)\]/g;

export function tokenize(text: string): Seg[] {
  const out: Seg[] = [];
  let last = 0;
  for (const m of text.matchAll(TOKEN)) {
    if (m.index! > last) out.push({ t: 'text', s: text.slice(last, m.index) });
    out.push({ t: 'glyph', g: m[1] });
    last = m.index! + m[0].length;
  }
  if (last < text.length) out.push({ t: 'text', s: text.slice(last) });
  return out;
}

const SPRITE_W: Record<string, number> = { 'ui.tap': 12 };
const spr = (id: string): GlyphPart => ({ kind: 'sprite', id, w: SPRITE_W[id] ?? (id.includes('.btn_') ? 13 : 12) });

const GESTURES: Record<string, string> = { tap: 'ui.tap', hold: 'guide.glyph.hold', drag: 'guide.glyph.drag', pinch: 'guide.glyph.pinch', swipe: 'guide.glyph.swipe' };

/** Parts that draw one token in an input mode. */
export function glyphParts(game: Game | null, token: string, mode: InputMode): GlyphPart[] {
  if (GESTURES[token]) return [spr(GESTURES[token])];
  const input = game?.input;
  const key = (action: string): GlyphPart => {
    const g = glyphFor(input, action, 'kbm');
    return { kind: 'key', label: g.label };
  };
  const pad = (action: string): GlyphPart => {
    const g = glyphFor(input, action, 'gamepad');
    return { kind: 'pad', label: g.label, color: g.color };
  };
  /** The first keyboard binding (menu = Tab before I). */
  const firstKey = (action: string, dflt: string): GlyphPart => {
    let codes: string[] = [];
    try { codes = (input?.bindings() as Record<string, string[]> | undefined)?.[action] ?? []; } catch { codes = []; }
    const c = codes.find((k) => !k.startsWith('Pad') && !k.startsWith('Stick') && !k.startsWith('Mouse') && !k.startsWith('Wheel'));
    return { kind: 'key', label: c ? keyLabel(c) : dflt };
  };
  if (mode === 'touch') {
    switch (token) {
      case 'use': return [spr('guide.glyph.btn_use')];
      case 'interact': return [spr('guide.glyph.btn_act')];
      case 'menu': case 'map': return [spr('guide.glyph.btn_menu')];
      case 'move': return [spr('guide.glyph.stick')];
      case 'emote': return [spr('guide.glyph.btn_emote')];
      case 'dodge': return [spr('guide.glyph.btn_dodge')];
      default: return [spr('ui.tap')];
    }
  }
  if (mode === 'gamepad') {
    switch (token) {
      case 'move': return [spr('guide.glyph.stick')];
      case 'hotbar': return [{ kind: 'pad', label: 'LB', color: 'stone.3' }, { kind: 'pad', label: 'RB', color: 'stone.3' }];
      case 'map': return [pad('menu')];
      case 'emote': case 'dodge': return [spr('guide.glyph.stick')];
      default: return [pad(token)];
    }
  }
  switch (token) {
    case 'use': return [key('use'), spr('guide.glyph.mouse_l')];
    case 'interact': return [key('interact'), spr('guide.glyph.mouse_r')];
    case 'move': return [{ kind: 'key', label: 'WASD' }];
    case 'hotbar': return [{ kind: 'key', label: '1-0' }, spr('guide.glyph.wheel')];
    case 'dodge': return [{ kind: 'key', label: '2×dir' }];
    case 'menu': return [firstKey('menu', 'Tab')];
    case 'cancel': return [firstKey('cancel', 'Esc')];
    default: return [key(token)];
  }
}

const PART_GAP = 1;
export function partsWidth(f: Pick<UiFrame, 'measure'>, parts: GlyphPart[]): number {
  let w = 0;
  for (const p of parts) {
    w += p.kind === 'sprite' ? p.w : p.kind === 'pad' ? (p.label.length > 1 ? 15 : 11) : Math.max(11, f.measure(p.label, { font: 'small' }).w + 6);
    w += PART_GAP;
  }
  return Math.max(0, w - PART_GAP);
}

/** Draw a glyph's parts with their top at y (line height 12). */
export function drawParts(f: UiFrame, game: Game, parts: GlyphPart[], x: number, y: number, alpha = 1): number {
  const d = f.draw;
  const col = (n: string, a = 1) => { const c = game.ui.color(n); return [c[0], c[1], c[2], (c[3] ?? 1) * a * alpha] as [number, number, number, number]; };
  let cx = x;
  for (const p of parts) {
    if (p.kind === 'sprite') {
      f.sprite(p.id, cx, y - (p.w > 12 ? 1 : 0), { alpha });
      cx += p.w;
    } else if (p.kind === 'pad') {
      const w = p.label.length > 1 ? 15 : 11;
      d.rect(cx + 1, y, w - 2, 11, col('ink.0')); d.rect(cx, y + 1, w, 9, col('ink.0'));
      d.rect(cx + 1, y + 1, w - 2, 9, col(p.color)); d.rect(cx + 2, y + 1, w - 4, 1, col('paper.4', 0.35));
      f.text(p.label, cx + Math.floor(w / 2), y + 3, { font: 'small', color: 'paper.4', align: 'center', alpha });
      cx += w;
    } else {
      const w = Math.max(11, f.measure(p.label, { font: 'small' }).w + 6);
      if (game.sprites?.has('ui.key')) d.nine('ui.key', cx, y - 1, w, 13, { alpha });
      else {
        d.rect(cx, y, w, 11, col('ink.0')); d.rect(cx + 1, y + 1, w - 2, 8, col('paper.4')); d.rect(cx + 1, y + 9, w - 2, 1, col('paper.1'));
      }
      f.text(p.label, cx + Math.floor(w / 2), y + 2, { font: 'small', color: 'ink.0', align: 'center', alpha });
      cx += w;
    }
    cx += PART_GAP;
  }
  return cx - x - PART_GAP;
}

/** A laid-out line: text runs and glyphs with x offsets. */
export interface LineItem { x: number; seg: Seg; w: number; parts?: GlyphPart[] }
export interface Layout { lines: LineItem[][]; w: number; h: number }

export const LINE_H = 12;

/** Greedy word wrap of text with glyph tokens to `maxW` px. */
export function layoutHint(f: Pick<UiFrame, 'measure'>, game: Game | null, text: string, mode: InputMode, maxW: number): Layout {
  const lines: LineItem[][] = [[]];
  let x = 0, widest = 0;
  const space = f.measure(' ').w || 3;
  const push = (seg: Seg, w: number, parts?: GlyphPart[]) => {
    const line = lines[lines.length - 1];
    if (line.length && x + w > maxW) { lines.push([]); x = 0; }
    const cur = lines[lines.length - 1];
    if (seg.t === 'text' && !cur.length && seg.s === ' ') return;
    cur.push({ x, seg, w, parts });
    x += w;
    widest = Math.max(widest, x);
  };
  for (const seg of tokenize(text)) {
    if (seg.t === 'glyph') {
      const parts = glyphParts(game, seg.g, mode);
      push(seg, partsWidth(f, parts), parts);
      continue;
    }
    // split into words keeping spaces as separate tokens
    for (const w of seg.s.split(/(\s+)/)) {
      if (!w) continue;
      if (/^\s+$/.test(w)) { if (x > 0) { x += space; } continue; }
      push({ t: 'text', s: w }, f.measure(w).w);
    }
  }
  return { lines, w: widest, h: lines.length * LINE_H };
}

export function drawLayout(f: UiFrame, game: Game, lay: Layout, x: number, y: number, color: string, alpha = 1): void {
  lay.lines.forEach((line, i) => {
    const ly = y + i * LINE_H;
    for (const it of line) {
      if (it.parts) drawParts(f, game, it.parts, x + it.x, ly, alpha);
      else if (it.seg.t === 'text') f.text(it.seg.s, x + it.x, ly + 2, { color, alpha });
    }
  });
}

/** Plain words for a token (handbook paragraphs, where glyph boxes would break the wrap). */
export function tokenWords(game: Game | null, token: string, mode: InputMode): string {
  if (mode === 'touch') {
    const T: Record<string, string> = {
      use: 'the Use button', interact: 'the Act button', menu: 'the Menu button', map: 'the Menu button', move: 'the left-thumb stick',
      hotbar: 'a tap on the hotbar', journal: 'a tap on the task note', tap: 'a tap', hold: 'a long press', drag: 'a drag', pinch: 'a pinch',
      swipe: 'a swipe', emote: 'the speech button', dodge: 'the dodge button', cancel: 'the close seal',
    };
    return T[token] ?? token;
  }
  const label = (a: string, m: InputMode) => glyphFor(game?.input, a, m).label;
  if (mode === 'gamepad') {
    const T: Record<string, string> = { move: 'the left stick', hotbar: 'the bumpers (LB/RB)', map: `${label('menu', 'gamepad')} (Map tab)`, emote: 'the emote wheel' };
    return T[token] ?? `${label(token, 'gamepad')}`;
  }
  const T: Record<string, string> = {
    use: `${label('use', 'kbm')} or left click`, interact: `${label('interact', 'kbm')} or right click`, move: 'WASD or the arrows', menu: 'Tab',
    hotbar: 'the number keys or the wheel', tap: 'a click', hold: 'a long press', drag: 'a drag', pinch: 'the zoom', swipe: 'a swipe',
  };
  return T[token] ?? label(token, 'kbm');
}

/** Replace glyph tokens by plain words. */
export function wordsFor(game: Game | null, text: string, mode: InputMode): string {
  return text.replace(TOKEN, (_m, t: string, at: number) => {
    const w = tokenWords(game, t, mode);
    // sentence start (after markup like {b}): capitalise
    const before = text.slice(0, at).replace(/\{[^}]*\}/g, '').trimEnd();
    return before === '' || /[.!?;:]$/.test(before) ? w.charAt(0).toUpperCase() + w.slice(1) : w;
  });
}

/** Pick the text variant for a mode. */
export function hintText(text: string | { any?: string; kbm?: string; gamepad?: string; touch?: string }, mode: InputMode): string {
  if (typeof text === 'string') return text;
  return text[mode] ?? text.any ?? text.kbm ?? text.touch ?? text.gamepad ?? '';
}
