import { describe, expect, it } from 'vitest';
import { layoutText, measureText } from './layout';
import { monoRegistry } from './test-fixtures';
import { FontRegistry } from './registry';
import type { GlyphItem, TextLayout } from './types';

const reg = monoRegistry();
const L = (text: string, o: Parameters<typeof layoutText>[1] = {}) => layoutText(text, { font: 'mono', ...o }, reg);
const glyphs = (l: TextLayout) => l.items.filter((i): i is GlyphItem => i.kind === 'glyph');
const lineText = (l: TextLayout) => {
  const out: string[] = [];
  for (const g of glyphs(l)) out[g.line] = (out[g.line] ?? '') + g.ch;
  return out;
};

describe('layoutText basics', () => {
  it('positions glyphs with advance, space width and measures ink', () => {
    const l = L('ab c');
    expect(glyphs(l).map((g) => g.x)).toEqual([0, 4, 10]);
    expect(l.w).toBe(13); // last glyph at 10 + 3 ink
    expect(l.h).toBe(8);
    expect(l.total).toBe(4);
  });

  it('applies pair kerning', () => {
    expect(glyphs(L('AV')).map((g) => g.x)).toEqual([0, 3]);
    expect(glyphs(L('VA')).map((g) => g.x)).toEqual([0, 4]);
  });

  it('hard line breaks and custom line height', () => {
    const l = L('ab\ncd', { lineHeight: 12 });
    expect(glyphs(l).map((g) => [g.ch, g.x, g.y])).toEqual([['a', 0, 2], ['b', 4, 2], ['c', 0, 14], ['d', 4, 14]]); // extra leading split above and below
    expect(l.h).toBe(24);
  });
});

describe('wrapping', () => {
  it('word-wraps at spaces and drops the space at the break', () => {
    // "aaa bbb ccc": words are 11 px of ink; with spaces: aaa(0..11) bbb(14..25) ccc(28..39)
    const l = L('aaa bbb ccc', { wrap: 26 });
    expect(lineText(l)).toEqual(['aaabbb', 'ccc']);
    expect(glyphs(l).filter((g) => g.line === 1)[0].x).toBe(0);
  });

  it('a word that exactly fits stays on the line', () => {
    expect(lineText(L('aaa bbb', { wrap: 25 }))).toEqual(['aaabbb']);
    expect(lineText(L('aaa bbb', { wrap: 24 }))).toEqual(['aaa', 'bbb']);
  });

  it('breaks words longer than the wrap width between characters', () => {
    const l = L('abcdefghij', { wrap: 15 }); // 4 glyphs = 15 px ink
    expect(lineText(l)).toEqual(['abcd', 'efgh', 'ij']);
    expect(l.w).toBeLessThanOrEqual(15);
  });

  it('may break after hyphens', () => {
    expect(lineText(L('tea-house', { wrap: 20 }))).toEqual(['tea-', 'house']);
  });

  it('never exceeds the wrap width for ordinary text', () => {
    const l = L('the quick brown fox jumps over the lazy dog again and again', { wrap: 40 });
    for (const ln of l.lines) expect(ln.w).toBeLessThanOrEqual(40);
    expect(l.lines.length).toBeGreaterThan(3);
  });

  it('non-breaking space keeps words together', () => {
    expect(lineText(L('aa bb cc', { wrap: 20 }))).toEqual(['aa', 'bbcc']);
  });
});

describe('alignment', () => {
  it('centres and right-aligns each line inside the wrap box', () => {
    const c = L('aa bbbb', { wrap: 18, align: 'center' });
    // line 0 "aa" ink 7 -> (18-7)/2 = 5 ; line 1 "bbbb" ink 15 -> 1
    expect(c.lines.map((l) => l.x)).toEqual([5, 1]);
    expect(glyphs(c)[0].x).toBe(5);
    const r = L('aa bbbb', { wrap: 18, align: 'right' });
    expect(r.lines.map((l) => l.x)).toEqual([11, 3]);
  });

  it('without wrap aligns to the widest line', () => {
    const c = L('a\nbbb', { align: 'center' });
    expect(c.lines.map((l) => l.x)).toEqual([4, 0]);
  });
});

describe('markup in layout', () => {
  it('colours and bold reach glyph items; bold widens advance', () => {
    const l = L('a{c:red}b{b}c{/b}{/c}d');
    expect(glyphs(l).map((g) => [g.ch, g.color ?? null, g.bold, g.x])).toEqual([
      ['a', null, false, 0], ['b', 'red', false, 4], ['c', 'red', true, 8], ['d', null, false, 13],
    ]);
  });

  it('icons are sized to the line height and count as one reveal unit', () => {
    const l = L('x{i:item.coin}y');
    const icon = l.items.find((i) => i.kind === 'icon')!;
    expect(icon).toMatchObject({ kind: 'icon', sprite: 'item.coin', x: 4, size: 8, scale: 0.5, index: 1 });
    expect(glyphs(l).map((g) => g.x)).toEqual([0, 13]);
    expect(l.total).toBe(3);
  });

  it('resolves tokens through the resolver; unresolved tokens become marks', () => {
    const l = L('Hi {player}{e:happy}!', { resolve: (n) => (n === 'player' ? 'Bo' : undefined) });
    expect(glyphs(l).map((g) => g.ch).join('')).toBe('HiBo!');
    expect(l.marks).toEqual([{ index: 5, name: 'e', arg: 'happy' }]);
  });

  it('resolver output is plain text, not markup', () => {
    const l = L('{player}', { resolve: () => '{b}x' });
    expect(glyphs(l).map((g) => g.ch).join('')).toBe('{b}x');
  });
});

describe('reveal (typewriter)', () => {
  const text = 'ab {c:red}cd{/c} {i:item.x} ef';
  it('reveals units in order and never splits markup', () => {
    const full = L(text);
    expect(full.total).toBe(10); // a b _ c d _ icon _ e f
  });
  it('keeps positions stable and reports progress', () => {
    const full = L(text, { wrap: 30 });
    const part = L(text, { wrap: 30, reveal: 4 });
    expect(part.items.length).toBe(4 - 1); // a, b, c (space has no item)
    for (const it of part.items) expect(full.items.find((f) => f.index === it.index)).toEqual(it);
    expect(part.shown).toBe(4);
    expect(part.done).toBe(false);
    expect(part.w).toBe(full.w);
    expect(part.h).toBe(full.h);
    const c = part.items.find((i) => i.kind === 'glyph' && i.ch === 'c') as GlyphItem;
    expect(c.color).toBe('red');
    expect(L(text, { reveal: 999 }).done).toBe(true);
    expect(L(text, { reveal: 0 }).items).toEqual([]);
  });
});

describe('measure + registry fallbacks', () => {
  it('measureText ignores reveal', () => {
    expect(measureText('ab', { font: 'mono', reveal: 0 }, reg)).toEqual({ w: 7, h: 8 });
  });
  it('unknown fonts fall back to body from the built-in sources', () => {
    const r = new FontRegistry();
    const l = layoutText('Hello', { font: 'nope' }, r);
    expect(l.font.id).toBe('body');
    expect(l.font.builtin).toBe(true);
    expect(l.items.length).toBe(5);
  });
  it('characters without glyphs fall back (accents stripped, typographic to ASCII, else ?)', () => {
    const l = layoutText('É’一', { font: 'mono' }, reg);
    const m = reg.get('mono').metrics;
    expect(glyphs(l).map((g) => g.frame)).toEqual([m.glyphs.E.frame, m.glyphs["'"].frame, m.glyphs['?'].frame]);
  });
});
