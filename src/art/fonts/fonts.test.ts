import { describe, expect, it } from 'vitest';
import { PAL_WHITE } from '@/core/art';
import type { BakedSprite } from '@/core/art';
import type { FontMetrics } from '@/engine/ui/font/types';
import body from './body.art';
import small from './small.art';
import title from './title.art';
import { autoKernPair, parseGrids } from './glyph-grid';

const bake = (s: typeof body): BakedSprite => s[0].bake();
const metrics = (b: BakedSprite) => b.meta!.font as FontMetrics;
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => String.fromCharCode(a + i));
const UPPER = range(65, 90), LOWER = range(97, 122), DIGITS = range(48, 57);
const BASIC = [...'.,:;!?\'"-()/&+'];

describe.each([
  ['font.body', body, [...range(33, 126), ...'“”‘’–—…•°×♥★←→↑↓éàüñö']],
  ['font.small', small, [...UPPER, ...LOWER, ...DIGITS, ...BASIC, '×']],
  ['font.title', title, [...UPPER, ...LOWER, ...DIGITS, ...BASIC]],
] as const)('%s', (id, src, required) => {
  const b = bake(src);
  const m = metrics(b);

  it('has the id, top-left anchor and font metrics', () => {
    expect(b.id).toBe(id);
    expect(b.anchor).toEqual([0, 0]);
    expect(m.lineHeight).toBeGreaterThanOrEqual(m.baseline);
    expect(m.space).toBeGreaterThan(0);
  });

  it('covers the required characters', () => {
    const missing = required.filter((c) => !m.glyphs[c]);
    expect(missing).toEqual([]);
  });

  it('frames are cell-sized, drawn only in PAL_WHITE, glyphs fit their cell', () => {
    for (const f of b.frames) {
      expect([f.w, f.h]).toEqual([m.cellW, m.cellH]);
      for (const v of f.idx) expect(v === 0 || v === PAL_WHITE).toBe(true);
    }
    for (const [ch, g] of Object.entries(m.glyphs)) {
      expect(g.frame, ch).toBeLessThan(b.frames.length);
      expect(g.advance, ch).toBeGreaterThan(0);
      expect(g.w, ch).toBeLessThanOrEqual(m.cellW);
      const ink = b.frames[g.frame].idx.some((v) => v !== 0);
      expect(ink, `glyph ${ch} has ink`).toBe(true);
    }
  });

  it('caps sit on the baseline (no ink in the baseline row for H)', () => {
    const f = b.frames[m.glyphs.H.frame];
    const row = (y: number) => Array.from(f.idx.slice(y * f.w, (y + 1) * f.w)).some((v) => v);
    expect(row(m.baseline - 1)).toBe(true);
    expect(row(m.baseline)).toBe(false);
  });

  it('has bold variants', () => {
    expect(m.boldOffset).toBeDefined();
    expect(b.frames.length).toBeGreaterThanOrEqual(m.boldOffset! * 2);
  });
});

describe('kerning', () => {
  const kb = metrics(bake(body)).kerning!;
  const kt = metrics(bake(title)).kerning!;
  it('tightens classic pairs', () => {
    // body A and V have straight sides that would touch, so AV is (correctly) not kerned there
    for (const p of ['To', 'r.', 'Ty', 'LT', 'Ya', 'P.']) expect(kb[p], p).toBeLessThan(0);
    for (const p of ['AV', 'To', 'Ta']) expect(kt[p], p).toBeLessThan(0);
  });
  it('autoKernPair keeps one pixel of air and never loosens', () => {
    const [a, b] = parseGrids('A B\n#. .#\n#. .#', 2);
    expect(autoKernPair(a, b, 3, 0, 0, 5)).toBe(-2); // a ink col 0, b ink col 1 at pen 3 -> can move 2 left
    const [c, d] = parseGrids('C D\n.# #.\n.# #.', 2);
    expect(autoKernPair(c, d, 3, 0, 0, 5)).toBe(0);
  });
});

describe('parseGrids validation', () => {
  it('rejects ragged rows and duplicates', () => {
    expect(() => parseGrids('A B\n#. #', 1)).not.toThrow(); // widths may differ between glyphs
    expect(() => parseGrids('A\n#.\n#', 2)).toThrow(/wide/);
    expect(() => parseGrids('A B\n#.', 1)).toThrow(/cells/);
    expect(() => parseGrids('A\n#\n\nA\n#', 1)).toThrow(/duplicate/);
  });
});
