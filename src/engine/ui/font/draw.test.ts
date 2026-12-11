import { afterEach, describe, expect, it } from 'vitest';
import { drawRichText, drawText } from './draw';
import { layoutText } from './layout';
import { setColorResolver } from './colors';
import { monoRegistry, recordingDraw } from './test-fixtures';

const reg = monoRegistry();

afterEach(() => setColorResolver(null));

describe('drawText', () => {
  it('draws one tinted sprite per glyph at layout + origin, topLeft', () => {
    const d = recordingDraw();
    drawText(d, layoutText('ab', { font: 'mono' }, reg), 10, 20, { color: '#ff0000' });
    expect(d.calls.map((c) => [c.sprite, c.x, c.y, c.opts.frame])).toEqual([['font.mono', 10, 20, 'a'.charCodeAt(0) - 33], ['font.mono', 14, 20, 'b'.charCodeAt(0) - 33]]);
    expect(d.calls[0].opts).toMatchObject({ tint: [1, 0, 0], alpha: 1, topLeft: true });
  });

  it('uses per-run colours and the pluggable palette resolver', () => {
    setColorResolver((n) => (n === 'leaf.2' ? [0, 1, 0, 1] : undefined));
    const d = recordingDraw();
    drawText(d, layoutText('a{c:leaf.2}b{/c}', { font: 'mono' }, reg), 0, 0, { color: '#0000ff' });
    expect(d.calls.map((c) => c.opts.tint)).toEqual([[0, 0, 1], [0, 1, 0]]);
  });

  it('shadow draws an offset copy first; outline draws 4 copies first', () => {
    const d = recordingDraw();
    drawText(d, layoutText('a', { font: 'mono' }, reg), 5, 5, { color: '#ffffff', shadow: true });
    expect(d.calls.map((c) => [c.x, c.y])).toEqual([[6, 6], [5, 5]]);
    expect((d.calls[0].opts.tint as number[])[0]).toBeLessThan(0.2); // light text gets a dark shadow
    const o = recordingDraw();
    drawText(o, layoutText('a', { font: 'mono' }, reg), 5, 5, { outline: '#102030' });
    expect(o.calls.map((c) => [c.x, c.y])).toEqual([[4, 5], [6, 5], [5, 4], [5, 6], [5, 5]]);
  });

  it('faux bold draws twice when the font has no bold frames', () => {
    const d = recordingDraw();
    drawText(d, layoutText('{b}a{/b}', { font: 'mono' }, reg), 0, 0);
    expect(d.calls.map((c) => c.x)).toEqual([0, 1]);
  });

  it('uses drawn bold frames when the font has them', () => {
    const r = monoRegistry({ boldOffset: 100 });
    const d = recordingDraw();
    drawText(d, layoutText('{b}a{/b}', { font: 'mono' }, r), 0, 0);
    expect(d.calls.map((c) => c.opts.frame)).toEqual(['a'.charCodeAt(0) - 33 + 100]);
  });

  it('icons are drawn untinted at their scale; alpha multiplies', () => {
    const d = recordingDraw();
    drawText(d, layoutText('{i:item.coin}', { font: 'mono' }, reg), 0, 0, { alpha: 0.5 });
    expect(d.calls[0]).toMatchObject({ sprite: 'item.coin', x: 0, y: 0, opts: { scale: 0.5, alpha: 0.5 } });
    expect(d.calls[0].opts.tint).toBeUndefined();
  });

  it('respects reveal and returns the full measured size', () => {
    const d = recordingDraw();
    const r = drawRichText(d, 'abc', 0, 0, { font: 'mono', reveal: 2 }, reg);
    expect(d.calls.length).toBe(2);
    expect(r.w).toBe(11);
  });

  it('draws nothing at alpha 0', () => {
    const d = recordingDraw();
    drawText(d, layoutText('abc', { font: 'mono' }, reg), 0, 0, { alpha: 0 });
    expect(d.calls.length).toBe(0);
  });
});
