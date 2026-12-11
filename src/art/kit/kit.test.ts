import { describe, expect, it } from 'vitest';
import type { BakedSprite } from '@/core/art';
import {
  MISSING_ID, Mask, PixelCanvas, ascii, asciiSprite, bakeAtlas, dualInside, outline, pal, palette, sheet, sprite, tileset, wallSet,
} from '.';

describe('ascii', () => {
  it('parses rows with a legend; dot/space are transparent', () => {
    const c = ascii(['.ab', 'b. '], { a: 'grass.3', b: 'ink.0' });
    expect(c.w).toBe(3);
    expect(c.h).toBe(2);
    expect([...c.idx]).toEqual([0, pal('grass.3'), pal('ink.0'), pal('ink.0'), 0, 0]);
  });
  it('accepts an indented template string', () => {
    const c = ascii(`
      .x.
      xxx
    `, { x: 'wood.2' });
    expect([c.w, c.h]).toEqual([3, 2]);
    expect(c.get(1, 0)).toBe(pal('wood.2'));
  });
  it('rejects unknown characters and ragged rows with a position', () => {
    expect(() => ascii(['.q'], {})).toThrow(/row 0, col 1/);
    expect(() => ascii(['..', '.'], { '.': 0 })).toThrow(/row 1/);
    expect(() => ascii(['a'], { a: 'nope.9' })).toThrow(/unknown colour/);
  });
  it('asciiSprite bakes frames and validates sizes', () => {
    const s = asciiSprite({ id: 'test.a', frames: [['ab'], ['ba']], legend: { a: 'ink.0', b: 'white' } }).bake();
    expect(s.frames).toHaveLength(2);
    expect(s.anchor).toEqual([1, 1]);
    expect(() => asciiSprite({ id: 'test.b', frames: [['ab'], ['abc']], legend: { a: 'ink.0', b: 'white', c: 'white' } }).bake()).toThrow();
  });
});

describe('canvas + passes', () => {
  it('draws symmetric ellipses', () => {
    const c = new PixelCanvas(16, 16).ellipse(8, 8, 8, 8, 'stone.3');
    for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) expect(c.get(x, y)).toBe(c.get(15 - x, y));
  });
  it('outline grows the silhouette with the darkest step of the neighbouring ramp', () => {
    const c = new PixelCanvas(5, 5).rect(1, 1, 3, 3, 'wood.3');
    outline(c);
    expect(c.get(0, 2)).toBe(pal('wood.0'));
    expect(c.get(2, 4)).toBe(pal('wood.0'));
    expect(c.get(0, 0)).toBe(0); // 4-neighbour: corners stay open
  });
  it('mask distance and flip', () => {
    const m = Mask.rect(7, 7, 1, 1, 5, 5);
    const d = m.distance();
    expect(d[3 * 7 + 3]).toBeCloseTo(3);
    expect(Mask.rect(4, 1, 0, 0, 1, 1).flipX().has(3, 0)).toBe(true);
  });
  it('rejects bad sprite ids', () => {
    expect(() => sprite({ id: 'Bad Id', w: 1, h: 1, draw: () => {} })).toThrow();
    expect(() => sprite({ id: 'tree.oak@winter', w: 1, h: 1, draw: () => {} })).not.toThrow();
  });
});

describe('dual-grid tileset', () => {
  const edge = { amp: 0.42, scale: 6, seed: 5 };
  it('neighbouring display tiles agree along shared edges (no seams)', () => {
    for (let a = 0; a < 16; a++)
      for (let b = 0; b < 16; b++) {
        // horizontal neighbours: A's right corners (TR=2, BR=8) == B's left corners (TL=1, BL=4)
        if (((a & 2) ? 1 : 0) === ((b & 1) ? 1 : 0) && ((a & 8) ? 1 : 0) === ((b & 4) ? 1 : 0))
          for (let y = 0; y < 16; y++)
            for (let k = 0; k < 3; k++) {
              expect(dualInside(a, 16 + k, y, edge)).toBe(dualInside(b, k, y, edge));
              expect(dualInside(b, -1 - k, y, edge)).toBe(dualInside(a, 15 - k, y, edge));
            }
        // vertical neighbours: A's bottom corners (BL=4, BR=8) == B's top corners (TL=1, TR=2)
        if (((a & 4) ? 1 : 0) === ((b & 1) ? 1 : 0) && ((a & 8) ? 1 : 0) === ((b & 2) ? 1 : 0))
          for (let x = 0; x < 16; x++)
            for (let k = 0; k < 3; k++) expect(dualInside(a, x, 16 + k, edge)).toBe(dualInside(b, x, k, edge));
      }
  });
  it('bakes 16 frames per variant; mask 0 empty, mask 15 full', () => {
    const t = tileset({ id: 'test.dirt', variants: 2, fill: (c) => c.rect(0, 0, 16, 16, 'earth.3'), edge }).bake();
    expect(t.frames).toHaveLength(32);
    expect(t.frames[0].idx.every((v) => v === 0)).toBe(true);
    expect(t.frames[15].idx.every((v) => v !== 0)).toBe(true);
    expect(t.meta).toMatchObject({ autotile: 'dual', variants: 2 });
  });
  it('wallSet slices strips into rows x (left, mids, right, single)', () => {
    const w = wallSet({ id: 'test.wall', rows: 2, mids: 3, draw: (c) => c.rect(0, 0, c.w, c.h, 'stone.2') }).bake();
    expect(w.frames).toHaveLength(2 * 6);
    expect(w.meta).toMatchObject({ wall: { rows: 2, mids: 3 } });
  });
});

describe('atlas baker', () => {
  const mk = (id: string, w: number, h: number, frames = 1, fill = 'stone.3'): BakedSprite =>
    sheet({ id, w, h, frames, draw: (c, f) => c.rect(0, 0, w, h - (f % 2), fill) }).bake();

  it('packs without overlap, inside the page, with padding, and dedupes identical frames', () => {
    const sprites = [mk('a.big', 200, 120), mk('a.small', 16, 16, 4), mk('a.tall', 30, 300), mk('a.copy', 16, 16, 4), mk('a.huge', 400, 400, 1, 'grass.1'), mk('a.huge2', 300, 300, 1, 'earth.2')];
    for (let i = 0; i < 60; i++) sprites.push(mk(`a.n${i}`, 8 + (i % 7) * 5, 8 + (i % 5) * 9, 1, i % 2 ? 'grass.2' : 'wood.2'));
    const atlas = bakeAtlas(sprites, palette, { maxPage: 512 });
    const rects: Array<{ page: number; x: number; y: number; w: number; h: number; key: string }> = [];
    for (const [id, frames] of atlas.sprites)
      for (const f of frames) {
        const pg = atlas.pages[f.page];
        expect(f.x).toBeGreaterThanOrEqual(1);
        expect(f.y).toBeGreaterThanOrEqual(1);
        expect(f.x + f.w).toBeLessThanOrEqual(pg.w - 1 + 1);
        expect(f.y + f.h).toBeLessThanOrEqual(pg.h);
        expect(pg.w).toBeLessThanOrEqual(512);
        expect(pg.h).toBeLessThanOrEqual(512);
        rects.push({ page: f.page, x: f.x, y: f.y, w: f.w, h: f.h, key: `${id}#${f.index}` });
      }
    // distinct slots never overlap (including the 1 px gap)
    const slots = new Map<string, (typeof rects)[number]>();
    for (const r of rects) slots.set(`${r.page}:${r.x}:${r.y}`, r);
    const list = [...slots.values()];
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j];
        if (a.page !== b.page) continue;
        const sep = a.x + a.w + 1 <= b.x || b.x + b.w + 1 <= a.x || a.y + a.h + 1 <= b.y || b.y + b.h + 1 <= a.y;
        expect(sep, `${a.key} vs ${b.key}`).toBe(true);
      }
    // identical frames share a slot
    const s = atlas.sprites.get('a.small')!, c = atlas.sprites.get('a.copy')!;
    expect([s[0].x, s[0].y]).toEqual([c[0].x, c[0].y]);
    // pixels land where the frame says
    const f = atlas.sprites.get('a.big')![0], pg = atlas.pages[f.page];
    expect(pg.idx[f.y * pg.w + f.x]).toBe(pal('stone.3'));
    expect(atlas.pages.length).toBeGreaterThan(1);
    expect(atlas.sprites.has(MISSING_ID)).toBe(true);
  });

  it('skips duplicate ids (first wins) and warns', () => {
    const warns: string[] = [];
    const atlas = bakeAtlas([mk('d.x', 4, 4), mk('d.x', 8, 8)], palette, { onWarn: (m) => warns.push(m) });
    expect(atlas.sprites.get('d.x')![0].w).toBe(4);
    expect(warns.join()).toMatch(/duplicate/);
  });
});
