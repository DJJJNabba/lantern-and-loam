import { describe, expect, it } from 'vitest';
import { sheet, sprite, MISSING_ID } from '@/art/kit';
import { buildStore } from './provider';

const ok = async () => ({
  default: [
    sprite({ id: 'obj.rock', w: 8, h: 8, draw: (c) => c.rect(0, 0, 8, 8, 'stone.3') }),
    sprite({ id: 'tree.oak', w: 8, h: 8, draw: (c) => c.rect(0, 0, 8, 8, 'leaf.3') }),
    sprite({ id: 'tree.oak@winter', w: 8, h: 8, draw: (c) => c.rect(0, 0, 8, 8, 'snow.2') }),
    sheet({ id: 'char.x', w: 4, h: 4, frames: 3, anims: { walk: { frames: [0, 1, 2], fps: 10 }, once: { frames: [0, 2], fps: 1, loop: false } }, draw: (c, f) => c.set(f, 0, 'ink.0') }),
    { id: 'bad.sprite', bake: () => { throw new Error('boom'); } },
  ],
});

describe('sprite store', () => {
  it('skips failing modules and sprites, records errors, resolves seasons, anims and placeholders', async () => {
    (globalThis as { __errors?: unknown[] }).__errors = [];
    const store = await buildStore({
      '/src/art/good.art.ts': ok,
      '/src/art/broken.art.ts': async () => { throw new Error('syntax'); },
      '/src/art/weird.art.ts': async () => ({ default: 42 }),
    });
    const errs = (globalThis as { __errors?: Array<{ source: string }> }).__errors!;
    expect(errs.map((e) => e.source).sort()).toEqual(['art:/src/art/broken.art.ts', 'art:/src/art/good.art.ts:bad.sprite', 'art:/src/art/weird.art.ts']);

    expect(store.has('obj.rock')).toBe(true);
    expect(store.frame('tree.oak', 0, 'winter').sprite).toBe('tree.oak@winter');
    expect(store.frame('tree.oak', 0, 'summer').sprite).toBe('tree.oak');
    expect(store.frame('nope.thing').sprite).toBe(MISSING_ID);
    store.frame('nope.thing');
    store.frames('also.missing');
    expect(store.missing()).toEqual(['also.missing', 'nope.thing']);

    expect(store.animFrame('char.x', 'walk', 0.25).index).toBe(2);
    expect(store.animFrame('char.x', 'walk', 0.31).index).toBe(0);
    expect(store.animFrame('char.x', 'once', 99).index).toBe(2);
    expect(store.animFrame('char.x', 'nope', 1).index).toBe(0);
    expect(store.frame('char.x', 4).index).toBe(1); // wraps
  });

  it('add() registers sprites after boot on appended pages, replaces by id and notifies onAtlas', async () => {
    const store = await buildStore({ '/src/art/good.art.ts': ok });
    const basePages = store.atlas.pages.length;
    const seen: number[] = [];
    store.onAtlas = (a) => seen.push(a.pages.length);
    expect(store.frame('char.late').sprite).toBe(MISSING_ID);
    expect(store.missing()).toContain('char.late');
    const late = sheet({ id: 'char.late', w: 4, h: 4, frames: 2, anims: { walk: { frames: [0, 1], fps: 2 } }, draw: (c, f) => c.rect(0, 0, 4, 4, f ? 'leaf.3' : 'stone.3') }).bake();
    const atlas = store.add([late]);
    expect(store.has('char.late')).toBe(true);
    expect(store.missing()).not.toContain('char.late');
    expect(atlas.pages.length).toBeGreaterThan(basePages);
    const fr = store.frame('char.late', 1);
    expect(fr.page).toBeGreaterThanOrEqual(basePages);
    // the frame's pixels really live at that page position
    const pg = atlas.pages[fr.page];
    expect(pg.idx[fr.y * pg.w + fr.x]).toBe(late.frames[1].idx[0]);
    expect(store.animFrame('char.late', 'walk', 0.6).index).toBe(1);
    expect(seen).toHaveLength(1);
    // boot sprites untouched
    expect(store.frame('obj.rock').page).toBeLessThan(basePages);
    // replacing the same id keeps one entry and re-packs
    const late2 = sprite({ id: 'char.late', w: 4, h: 4, draw: (c) => c.rect(0, 0, 4, 4, 'ink.0') }).bake();
    store.add([late2]);
    expect(store.frames('char.late')).toHaveLength(1);
    expect(store.anim('char.late', 'walk')).toBeUndefined();
    expect(seen).toHaveLength(2);
    // override a boot sprite, then remove the override
    store.add([sprite({ id: 'obj.rock', w: 2, h: 2, draw: (c) => c.rect(0, 0, 2, 2, 'ink.0') }).bake()]);
    expect(store.frame('obj.rock').w).toBe(2);
    store.remove(['obj.rock']);
    expect(store.frame('obj.rock').w).toBe(8);
    store.remove(['char.late']);
    expect(store.has('char.late')).toBe(false);
    expect(store.atlas.pages.length).toBe(basePages);
  });

  it('bakes the real reference art into one atlas', async () => {
    const loaders = import.meta.glob('/src/art/reference/*.art.ts');
    const store = await buildStore(loaders as Record<string, () => Promise<unknown>>);
    expect(store.has('ref.terrain.grass')).toBe(true);
    expect(store.frames('ref.terrain.grass')).toHaveLength(64);
    expect(store.atlas.pages.every((p) => p.w <= 2048 && p.h <= 2048)).toBe(true);
  });
});
