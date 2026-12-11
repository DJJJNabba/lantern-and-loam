import { describe, expect, it } from 'vitest';
import type { AtlasData, Frame, PaletteData } from '@/core/art';
import { stableOrder } from './batch';
import { FrameResolver } from './frames';
import { BUILTIN, buildAtlasLayers, buildPaletteLut } from './palette-lut';
import { InstanceList } from './batch';
import { setPageMap, writeInstance } from './writer';
import { cullLights } from './lights';
import { autoQualityStep, BENCH_FRAMES, benchmarkLevel, type AutoQualityState } from './quality';
import { skyReflection } from './post-passes';
import { DEFAULT_ATMOSPHERE } from './atmosphere-default';
import { Renderer } from './renderer';
import { pickUiScale, pickWorldScale } from './scale';

describe('scale policy', () => {
  it('picks the world scale whose view height is closest to 270 (desktop) / 220 (touch), min 2', () => {
    expect(pickWorldScale(1080, false)).toBe(4);
    expect(pickWorldScale(1440, false)).toBe(5);
    expect(pickWorldScale(2160, false)).toBe(8);
    expect(pickWorldScale(720, false)).toBe(3);
    expect(pickWorldScale(1170, true)).toBe(5);
    expect(pickWorldScale(300, false)).toBe(2);
  });
  it('picks the largest UI scale fitting 400x216, capped on mouse devices to keep height >= 270', () => {
    expect(pickUiScale(1920, 1080, false)).toBe(4);
    expect(pickUiScale(2532, 1170, true)).toBe(5);
    expect(pickUiScale(1280, 720, false)).toBe(2);
    expect(pickUiScale(1280, 720, true)).toBe(3);
    expect(pickUiScale(300, 200, false)).toBe(1);
  });
});

describe('stableOrder', () => {
  it('sorts ascending and keeps submission order for equal keys', () => {
    const keys = new Float64Array([5, 1, 5, -3, 1, 5.02]);
    const out = Array.from(stableOrder(keys, 6, new Int32Array(1)));
    expect(out).toEqual([3, 1, 4, 0, 2, 5]);
  });
  it('handles NaN keys and large counts without throwing', () => {
    const n = 20000;
    const keys = new Float64Array(n);
    for (let i = 0; i < n; i++) keys[i] = (i * 7919) % 101;
    keys[3] = NaN;
    const out = stableOrder(keys, n, new Int32Array(4));
    for (let i = 1; i < n; i++) {
      const a = keys[out[i - 1]], b = keys[out[i]];
      if (Number.isFinite(a) && Number.isFinite(b)) expect(a <= b).toBe(true);
    }
  });
});

const palette = (): PaletteData => {
  const rgba = new Uint8Array(256 * 4).fill(10);
  const emissive = new Uint8Array(256);
  emissive[5] = 200;
  const lit = new Uint8Array(rgba); lit[5 * 4] = 250;
  return { size: 8, rgba, emissive, names: {}, rows: [{ id: 'base', rgba, emissive }, { id: 'windows.lit', rgba: lit, emissive }] };
};

describe('palette LUT and atlas layers', () => {
  it('builds one row per palette row with emissive in alpha', () => {
    const lut = buildPaletteLut(palette());
    expect(lut.rows).toBe(2);
    expect(lut.index.get('windows.lit')).toBe(1);
    expect(lut.data[5 * 4 + 3]).toBe(200);
    expect(lut.data[1024 + 5 * 4]).toBe(250);
  });
  it('survives a missing palette', () => {
    const lut = buildPaletteLut(undefined);
    expect(lut.rows).toBe(1);
    expect(Array.from(lut.data.slice(4, 7))).toEqual([255, 255, 255]);
  });
  it('packs small pages and the built-in block into shared layers', () => {
    const atlas = { pages: [{ w: 2, h: 1, idx: new Uint8Array([0, 7]), alpha: new Uint8Array([255, 128]) }] };
    const l = buildAtlasLayers(atlas);
    expect(l.layers).toBe(1);                       // page + built-in share one layer
    expect(l.builtinLayer).toBe(1);                 // virtual page index of the built-in block
    expect(l.w).toBe(BUILTIN.minSize);
    const at = (page: number, x: number, y: number): number => {
      const L = l.map[page * 3]!, ox = l.map[page * 3 + 1]!, oy = l.map[page * 3 + 2]!;
      return (L * l.w * l.h + (y + oy) * l.w + x + ox) * 2;
    };
    expect([l.data[at(0, 0, 0)], l.data[at(0, 0, 0) + 1], l.data[at(0, 1, 0)], l.data[at(0, 1, 0) + 1]]).toEqual([0, 0, 7, 128]);
    expect(l.data[at(1, BUILTIN.white.x, BUILTIN.white.y)]).toBe(1); // white block
  });
  it('does not pad every page to a full layer (boot atlas + runtime pages)', () => {
    const page = (w: number, h: number) => ({ w, h, idx: new Uint8Array(w * h).fill(3) });
    const l = buildAtlasLayers({ pages: [page(2048, 2036), page(2048, 2048), page(2048, 536), page(256, 128), page(512, 512)] });
    expect(l.w).toBe(2048); expect(l.h).toBe(2048);
    expect(l.layers).toBe(3);                       // was 6 layers (48 MB) before packing
    expect(l.bytes).toBe(2048 * 2048 * 2 * 3);
    // packed pages never overlap (incl. the gap)
    const rects = Array.from({ length: 6 }, (_, i) => ({ L: l.map[i * 3]!, x: l.map[i * 3 + 1]!, y: l.map[i * 3 + 2]!, w: [2048, 2048, 2048, 256, 512, 24][i]!, h: [2036, 2048, 536, 128, 512, 16][i]! }));
    for (const a of rects) for (const b of rects) {
      if (a === b || a.L !== b.L) continue;
      expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y).toBe(true);
    }
  });
  it('the instance writer remaps frames to their packed layer + offset', () => {
    const list = new InstanceList(4);
    setPageMap(new Int32Array([2, 100, 40]));
    writeInstance(list, 0, { sprite: 'a', index: 0, page: 0, x: 5, y: 6, w: 8, h: 8, ax: 0, ay: 0 }, 0, 0, 0, 0, 0, 0, 1, 1, 0, 1, 0, 0, undefined, 0, 0, 0, 0, null);
    expect([list.data[4], list.data[5], list.data[23]]).toEqual([105, 46, 2]);
    setPageMap(null);
  });
});

describe('light budget', () => {
  const pack = (ls: [number, number, number, number][]): Float32Array => {
    const d = new Float32Array(ls.length * 8);
    ls.forEach(([x, y, r, i], k) => d.set([x, y, r, r * 1.3, 1, 0.7, 0.4, i], k * 8));
    return d;
  };
  it('merges overlapping lights, then keeps the nearest within the budget', () => {
    const ls: [number, number, number, number][] = [];
    for (let i = 0; i < 40; i++) ls.push([i * 60, 0, 40, 1], [i * 60 + 4, 2, 40, 1]);   // 40 pairs: each pair merges
    for (let i = 0; i < 30; i++) ls.push([5000 + i * 70, 3000, 30, 1]);                 // far away
    const d = pack(ls);
    const n = cullLights(d, ls.length, 64, 0, 0);
    expect(n).toBe(64);
    const xs = Array.from({ length: n }, (_, k) => d[k * 8]!);
    expect(xs.filter((x) => x < 2500).length).toBe(40);   // every merged pair kept (all nearer than the far group)
    expect(d[0 * 8 + 7]).toBeGreaterThan(1);              // merged intensity
    expect(d[(n - 1) * 8 + 7]).toBeLessThan(0.5);          // the tail fades instead of popping
  });
  it('leaves scenes within budget untouched', () => {
    const d = pack([[0, 0, 10, 1], [1, 0, 10, 1]]);
    expect(cullLights(d, 2, 64, 0, 0)).toBe(2);
    expect(d[0]).toBe(0);
  });
});

describe('auto quality', () => {
  const s0: AutoQualityState = { level: 0, slowFor: 0, goodFor: 0, recoverNeed: 5, restoredAt: -1e9 };
  const run = (s: AutoQualityState, ms: number, seconds: number, t0: number): AutoQualityState => {
    let st = s;
    for (let t = 0; t < seconds; t += 1 / 30) st = autoQualityStep(st, ms, 1 / 30, t0 + t);
    return st;
  };
  it('drops to the low path after 3 s of slow frames and restores after a stable recovery', () => {
    let s = run(s0, 34, 2.5, 0);
    expect(s.level).toBe(0);
    s = run(s, 34, 1, 2.5);
    expect(s.level).toBe(1);
    s = run(s, 16.7, 4, 4);
    expect(s.level).toBe(1);
    s = run(s, 16.7, 1.5, 8);
    expect(s.level).toBe(0);
    // relapse right after the restore: next recovery waits twice as long
    s = run(s, 34, 3.2, 10);
    expect(s.level).toBe(1);
    expect(s.recoverNeed).toBe(10);
  });
  it('mid frame times neither degrade nor restore', () => {
    const s = run({ ...s0, level: 1 }, 22, 30, 0);
    expect(s.level).toBe(1);
  });
});

describe('dusk sky on water', () => {
  it('reflects the sky (fog) colour at dawn/dusk only, outdoors, faded by rain', () => {
    const base = { ...DEFAULT_ATMOSPHERE, fogColor: [0.92, 0.7, 0.72] as [number, number, number] };
    expect(skyReflection({ ...base, shadowLength: 0.45 })[0]).toBe(0);
    const dusk = [...skyReflection({ ...base, shadowLength: 2.6 })];
    expect(dusk[0]).toBeGreaterThan(0.05);
    expect(skyReflection({ ...base, shadowLength: 2.6, rain: 1 })[0]).toBeLessThan(dusk[0]! * 0.5);
    expect(skyReflection({ ...base, shadowLength: 2.6, indoor: true })[0]).toBe(0);
  });
});

describe('FrameResolver', () => {
  const frame = (sprite: string, seasonal = false): Frame => ({ sprite, index: 0, page: 0, x: 0, y: 0, w: 8, h: 8, ax: 4, ay: 8, meta: { seasonal } });
  const atlas = (): AtlasData => ({
    pages: [], anims: new Map(), palette: palette(),
    sprites: new Map([['tree', [frame('tree', true)]], ['tree@winter', [frame('tree@winter', true)]], ['rock', [frame('rock')]]]),
  });
  it('resolves ids, seasonal variants and falls back to a placeholder', () => {
    const fr = new FrameResolver();
    fr.setAtlas(atlas(), new Map([['base', 0]]), 1, 3);
    expect(fr.resolve('rock').sprite).toBe('rock');
    expect(fr.resolve('rock', 99).sprite).toBe('rock');
    fr.setSeasonRow('season.winter');
    expect(fr.resolve('tree').sprite).toBe('tree@winter');
    fr.setSeasonRow('season.summer');
    expect(fr.resolve('tree').sprite).toBe('tree');
    const p = fr.resolve('nope');
    expect(p).toBe(fr.placeholder);
    expect(p.page).toBe(3);
    expect([...fr.missing]).toEqual(['nope']);
    expect(fr.palRow('unknown')).toBe(0);
    expect(fr.palRow(7)).toBe(0);
  });
});

describe('Renderer without WebGL', () => {
  const fakeCanvas = () => {
    const c = {
      width: 1920, height: 1080, clientWidth: 0, clientHeight: 0,
      getContext: () => null,
      addEventListener: () => {}, removeEventListener: () => {},
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 1920, height: 1080 }),
    };
    return c as unknown as HTMLCanvasElement;
  };
  it('accepts a whole frame, never throws, and maps coordinates', () => {
    const r = new Renderer(fakeCanvas(), { touch: false });
    expect(r.error).toBeTruthy();
    expect(r.view.scale).toBe(4);
    expect(r.uiView).toEqual({ w: 480, h: 270, scale: 4 });
    r.begin({ x: 100, y: 50 }, undefined as never);
    r.sprite({ sprite: 'does.not.exist', x: 100, y: 50, shadow: 'cast' });
    r.sprite({ sprite: 'x', x: NaN, y: 0 });
    r.light({ x: 100, y: 50, radius: 40, color: [1, 1, 1] });
    r.overlay({ sprite: 'x', x: 1, y: 1 });
    r.ui.nine('nope', 0, 0, 10, 10);
    r.ui.pushClip(0, 0, 10, 10); r.ui.rect(0, 0, 5, 5, [1, 0, 0, 1]); r.ui.popClip();
    r.end();
    expect(r.missing()).toContain('does.not.exist');
    const w = r.screenToWorld(960, 540);
    expect(w.x).toBeCloseTo(100, 5);
    expect(w.y).toBeCloseTo(50, 5);
    const u = r.worldToUi(100, 50);
    expect(u.x).toBeCloseTo(240, 5);
    expect(u.y).toBeCloseTo(135, 5);
    expect(r.screenToUi(960, 540)).toEqual({ x: 240, y: 135 });
  });
  it('honours fixed scales and the touch policy', () => {
    const r = new Renderer(fakeCanvas(), { touch: true });
    expect(r.view.scale).toBe(5);
    r.setScale(3, 2);
    expect(r.view.scale).toBe(3);
    expect(r.uiView.scale).toBe(2);
    r.setQuality({ bloom: false, auto: false });
    expect(r.quality.bloom).toBe(false);
  });
});

describe('auto quality benchmark (session start)', () => {
  const frames = (ms: number) => Array.from({ length: BENCH_FRAMES }, (_, i) => (i < 8 ? 200 : ms));
  it('picks the level from the median frame interval within ~1 s of frames', () => {
    expect(benchmarkLevel(frames(16.7), 0)).toBe(0);
    expect(benchmarkLevel(frames(33), 0)).toBe(1);
    expect(benchmarkLevel(frames(70), 0)).toBe(2);
  });
  it('never raises quality and ignores too few samples', () => {
    expect(benchmarkLevel(frames(10), 2)).toBe(2);
    expect(benchmarkLevel([40, 40, 40], 0)).toBe(0);
  });
});
