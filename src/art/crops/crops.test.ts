import { describe, expect, it } from 'vitest';
import { ALL_CROP_ROWS } from '@/content/crops/_data';
import crops from './crops.art';
import dead from './dead.art';
import soil from '../soil/soil.art';
import { ALL_DEFS } from './defs';
import { frameLayout, type CropRowLike } from './lib/sheet';

describe('crop art', () => {
  const rows = ALL_CROP_ROWS as readonly CropRowLike[];

  it('has a dedicated drawing for every crop row (no generic fallback)', () => {
    const ids = new Set(ALL_DEFS.map((d) => d.id));
    expect(rows.filter((r) => !ids.has(r.id)).map((r) => r.id)).toEqual([]);
  });

  it('bakes crop.<id> with the frame layout of its CropDef', () => {
    for (const row of rows) {
      const src = crops.find((s) => s.id === `crop.${row.id}`);
      expect(src, row.id).toBeDefined();
      const b = src!.bake();
      const L = frameLayout(row);
      expect(b.w).toBe(16);
      expect(b.h).toBe(32);
      expect(b.anchor).toEqual([8, 32]);
      expect(b.frames.length, row.id).toBe(L.frames);
      const meta = b.meta?.crop as { ripe: number; picked?: number; dormant?: number };
      expect(meta.ripe).toBe(row.stages.length);
      expect(meta.picked).toBe((row.regrow ?? row.regrowDays) ? row.stages.length + 1 : undefined);
      if (row.kind === 'bush') expect(meta.dormant).toBe(L.frames - 1);
      // ripe frame differs from the frame before it (the produce is visible)
      const a = b.frames[meta.ripe].idx, p = b.frames[meta.ripe - 1].idx;
      expect(a.some((v, i) => v !== p[i]), row.id).toBe(true);
    }
  });

  it('bakes soil and dead sprites', () => {
    const ids = [...soil, ...dead].map((s) => s.bake()).map((b) => [b.id, b.frames.length]);
    expect(ids).toEqual(expect.arrayContaining([['soil.tilled', 48], ['soil.tilled.wet', 48], ['soil.paddy_bund', 32], ['crop._dead', 2]]));
  });
});
