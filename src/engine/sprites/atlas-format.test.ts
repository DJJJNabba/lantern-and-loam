import { describe, expect, it } from 'vitest';
import { deflateSync, inflateSync } from 'node:zlib';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { AtlasData, BakedSprite } from '@/core/art';
import { bakeAtlas, sheet, sprite } from '@/art/kit';
import { palette } from '@/art/palette';
import { artHash, artSources } from './art-sources';
import { hashArtSources } from './art-hash';
import { ATLAS_FORMAT, decodePage, encodePage, fromManifest, streamInflate, toManifest, type AtlasManifest } from './atlas-format';
import { bakeItems, flattenModules, loadSources, mergeBaked } from './bake-core';
import { loadAtlas } from './provider';

const deflate = (d: Uint8Array) => new Uint8Array(deflateSync(d));
const inflate = (d: Uint8Array) => new Uint8Array(inflateSync(d));

function sample(): BakedSprite[] {
  const glass = sprite({ id: 'obj.glass', w: 6, h: 6, draw: (c) => c.rect(0, 0, 6, 6, 'sky.2') }).bake();
  glass.frames[0].alpha = new Uint8Array(36).map((_, i) => (i % 3 ? 128 : 255));
  return [
    sprite({ id: 'tree.oak', w: 8, h: 12, meta: { seasonal: true, sway: 2, shadow: 'cast' }, draw: (c) => c.rect(1, 1, 6, 10, 'leaf.3') }).bake(),
    sprite({ id: 'tree.oak@winter', w: 8, h: 12, draw: (c) => c.rect(1, 1, 6, 10, 'snow.2') }).bake(),
    sheet({ id: 'char.x', w: 4, h: 4, frames: 3, anims: { walk: { frames: [0, 1, 2], fps: 8, events: { 2: 'step' } }, once: { frames: [2, 0], fps: 1, loop: false } }, draw: (c, f) => c.set(f, 0, 'ink.0') }).bake(),
    sprite({ id: 'ui.panel', w: 10, h: 10, anchor: 'tl', meta: { slice: [3, 3, 3, 3] }, draw: (c) => c.rect(0, 0, 10, 10, 'paper.3') }).bake(),
    glass,
  ];
}

async function roundTrip(atlas: AtlasData, hash = 'h'): Promise<AtlasData> {
  const m = JSON.parse(JSON.stringify(toManifest(atlas, { hash, modules: ['/src/art/a.art.ts'] }))) as AtlasManifest;
  const pages = await Promise.all(atlas.pages.map(async (p) => decodePage(await encodePage(p, deflate), inflate)));
  return fromManifest(m, pages);
}

describe('prebaked atlas format', () => {
  it('round-trips frames, order, anims, meta, alpha pages and palette exactly', async () => {
    const atlas = bakeAtlas(sample(), palette);
    const back = await roundTrip(atlas);
    expect([...back.sprites.keys()]).toEqual([...atlas.sprites.keys()]);
    expect(back.sprites).toEqual(atlas.sprites);
    expect(back.anims).toEqual(atlas.anims);
    expect(back.palette).toEqual(atlas.palette);
    expect(back.pages.length).toBe(atlas.pages.length);
    back.pages.forEach((p, i) => {
      expect(p.w).toBe(atlas.pages[i].w);
      expect(Buffer.compare(Buffer.from(p.idx), Buffer.from(atlas.pages[i].idx))).toBe(0);
      expect(!!p.alpha).toBe(!!atlas.pages[i].alpha);
      if (p.alpha) expect(Buffer.compare(Buffer.from(p.alpha), Buffer.from(atlas.pages[i].alpha!))).toBe(0);
    });
    // frames of one sprite share one meta object, like a live bake
    const oak = back.sprites.get('tree.oak')!;
    expect(oak[0].meta).toEqual({ seasonal: true, sway: 2, shadow: 'cast' });
  });

  it('decodes with the browser DecompressionStream path', async () => {
    const atlas = bakeAtlas(sample(), palette);
    const inflateStream = streamInflate();
    expect(inflateStream).not.toBeNull();
    const page = await decodePage(await encodePage(atlas.pages[0], deflate), inflateStream!);
    expect(Buffer.compare(Buffer.from(page.idx), Buffer.from(atlas.pages[0].idx))).toBe(0);
  });

  it('rejects other formats and corrupt pages', async () => {
    const atlas = bakeAtlas(sample(), palette);
    const m = toManifest(atlas, { hash: 'h', modules: [] });
    expect(() => fromManifest({ ...m, format: ATLAS_FORMAT + 1 }, atlas.pages)).toThrow(/format/);
    await expect(decodePage(new Uint8Array(20), inflate)).rejects.toThrow(/not an atlas page/);
  });

  it('sharded bakes merge back into the same order as one bake', async () => {
    const mods = [['/src/art/b.art.ts', { default: sample().slice(0, 2).map((b) => ({ id: b.id, bake: () => b })) }], ['/src/art/a.art.ts', { default: sample().slice(2).map((b) => ({ id: b.id, bake: () => b })) }]] as const;
    const items = flattenModules(mods);
    const whole = mergeBaked([await bakeItems(items, { sliceMs: 0 })]);
    const parts = await Promise.all([0, 1, 2].map((k) => bakeItems(items, { shard: [k, 3], sliceMs: 0 })));
    expect(mergeBaked(parts).map((b) => b.id)).toEqual(whole.map((b) => b.id));
    expect(whole[0].id).toBe('char.x'); // a.art.ts sorts first
  });
});

describe('art hash', () => {
  const files = { '/src/art/a.art.ts': 'export default [];\n', '/src/art/kit/x.ts': 'export const x = 1;\n' };
  it('is stable, order-independent and line-ending agnostic', () => {
    const h = hashArtSources(files);
    expect(h).toMatch(/^[0-9a-f]{16}$/);
    expect(hashArtSources({ '/src/art/kit/x.ts': files['/src/art/kit/x.ts'], '/src/art/a.art.ts': files['/src/art/a.art.ts'] })).toBe(h);
    expect(hashArtSources({ 'C:\\repo\\src\\art\\a.art.ts': 'export default [];\r\n', '/src/art/kit/x.ts': 'export const x = 1;\r\n' })).toBe(h);
  });
  it('changes when any art input changes, appears, moves or the format salt changes', () => {
    const h = hashArtSources(files);
    expect(hashArtSources({ ...files, '/src/art/a.art.ts': 'export default [ ];\n' })).not.toBe(h);
    expect(hashArtSources({ ...files, '/src/art/b.art.ts': '' })).not.toBe(h);
    expect(hashArtSources({ '/src/art/z.art.ts': files['/src/art/a.art.ts'], '/src/art/kit/x.ts': files['/src/art/kit/x.ts'] })).not.toBe(h);
    expect(hashArtSources(files, 'atlas-format:2')).not.toBe(h);
  });
  it('covers the real art sources and the atlas format', () => {
    const src = artSources();
    expect(Object.keys(src)).toContain('/src/art/palette.ts');
    expect(Object.keys(src)).toContain('/src/art/kit/atlas.ts');
    expect(Object.keys(src)).toContain('/src/engine/sprites/atlas-format.ts');
    expect(Object.keys(src).some((p) => p.endsWith('.test.ts'))).toBe(false);
    expect(artHash()).toBe(artHash());
  });
});

// ---------------------------------------------------------------- provider decision (fetch stubbed in Node)

function serve(files: Record<string, Uint8Array | string>): () => void {
  const old = globalThis.fetch;
  globalThis.fetch = (async (url: string | URL) => {
    const path = String(url).replace(/^.*?\/atlas\//, '');
    const body = files[path];
    if (body === undefined) return new Response('nope', { status: 404 });
    return new Response(typeof body === 'string' ? body : (body as BlobPart), { status: 200, headers: { 'content-type': typeof body === 'string' ? 'application/json' : 'application/octet-stream' } });
  }) as typeof fetch;
  return () => { globalThis.fetch = old; };
}

describe('loadAtlas: prebaked vs live', () => {
  const loaders = { '/src/art/x.art.ts': async () => ({ default: sample().map((b) => ({ id: b.id, bake: () => b })) }) };

  async function publish(hash: string): Promise<Record<string, Uint8Array | string>> {
    const atlas = bakeAtlas(sample().slice(0, 2), palette); // deliberately different from what loaders bake
    const m = toManifest(atlas, { hash, modules: Object.keys(loaders) });
    const files: Record<string, Uint8Array | string> = { 'manifest.json': JSON.stringify(m) };
    for (let i = 0; i < atlas.pages.length; i++) files[m.pages[i].file] = await encodePage(atlas.pages[i], deflate);
    return files;
  }

  it('uses the prebaked atlas when its hash matches the art sources', async () => {
    const restore = serve(await publish(artHash()));
    try {
      const r = await loadAtlas(loaders);
      expect(r.source).toBe('prebaked');
      expect(r.atlas.sprites.has('char.x')).toBe(false); // the published one, not a live bake
      expect(r.atlas.sprites.has('tree.oak')).toBe(true);
    } finally { restore(); }
  });

  it('bakes live when the hash is stale, the atlas is missing, or atlas=live', async () => {
    for (const files of [await publish('0000000000000000'), {}]) {
      const restore = serve(files);
      try {
        const r = await loadAtlas(loaders);
        expect(r.source).toBe('live-main');
        expect(r.atlas.sprites.has('char.x')).toBe(true);
      } finally { restore(); }
    }
    const restore = serve(await publish(artHash()));
    try { expect((await loadAtlas(loaders, { mode: 'live' })).source).toBe('live-main'); } finally { restore(); }
  });
});

// ---------------------------------------------------------------- the real prebaked atlas vs a live bake of the real art

const ROOT = resolve(import.meta.dirname ?? '.', '../../..');
const MANIFEST = join(ROOT, 'public/atlas/manifest.json');

describe('public/atlas', () => {
  const m = existsSync(MANIFEST) ? (JSON.parse(readFileSync(MANIFEST, 'utf8')) as AtlasManifest) : null;
  const fresh = !!m && m.hash === artHash();
  it.skipIf(!fresh)('is identical to a live bake of the current art (frames, anims, meta, pages)', async () => {
    const pages = await Promise.all(m!.pages.map((p) => decodePage(new Uint8Array(readFileSync(join(ROOT, 'public/atlas', p.file))), inflate)));
    const prebaked = fromManifest(m!, pages);
    const loaders = import.meta.glob('/src/art/**/*.art.ts') as Record<string, () => Promise<unknown>>;
    const live = bakeAtlas(mergeBaked([await bakeItems(await loadSources(loaders), { sliceMs: 0 })]), palette);
    expect([...prebaked.sprites.keys()]).toEqual([...live.sprites.keys()]);
    expect(prebaked.sprites).toEqual(live.sprites);
    expect(prebaked.anims).toEqual(live.anims);
    expect(prebaked.palette).toEqual(live.palette);
    prebaked.pages.forEach((p, i) => expect(Buffer.compare(Buffer.from(p.idx), Buffer.from(live.pages[i].idx))).toBe(0));
  }, 120_000);
});
