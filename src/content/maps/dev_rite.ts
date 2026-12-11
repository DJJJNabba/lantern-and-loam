/**
 * `dev.rite` — rites + cutscenes test ground (owner: rites). A great lantern (Lantern of Loam art, bound to the
 * sample rite `dev_furrow` through `state.rite`) in a ring of flat stones with its offering stone, a small field
 * (spot `boon.dev_furrow`: the awakening pans here), and a Ninefold Ring of nine witness lanterns round a stone post.
 *   ?map=dev.rite      npx vite-node tools/map-preview.ts -- dev.rite --spots --out .scratch/rites/map.png
 * Zones: `path_west` (walk-and-talk demo trigger), `field` (night apparition demo trigger).
 */
import type { MapDef } from '@/core/schema/world';
import type { MapBuildCtx, MapBuilder } from '@/core/world';

const has = (ctx: MapBuildCtx, id: string): boolean => !!ctx.game?.content?.objects?.has(id);
const obj = (m: MapBuilder, ctx: MapBuildCtx, id: string, tx: number, ty: number, state?: Record<string, string>): void => {
  if (has(ctx, id)) m.object(id, tx, ty, state);
};

const RING = ['loam', 'leaf', 'stream', 'grove', 'hearth', 'stone', 'herd', 'craft', 'moon'];

export default {
  id: 'dev.rite',
  name: 'Rite Test Ground',
  kind: 'outdoor',
  region: 'farm',
  width: 40,
  height: 26,
  build(m, ctx) {
    m.fill('grass');
    m.patches('grass_lush', { x: 0, y: 0, w: 40, h: 26 }, { scale: 5, threshold: 0.55, on: ['grass'] });
    // the lantern's ring of flat stones
    m.ellipse('path_stone', 14, 9, 3.6, 2.8);
    // paths: west entrance -> lantern -> the ring
    m.path('dirt', [[0, 15], [8, 15], [14, 13]], 2, 0.4);
    m.path('path_stone', [[18, 11], [26, 12], [30, 12]], 1, 0.3);
    // the field (boon target) and a spring pool
    m.rect('dirt', 3, 18, 10, 5);
    m.ellipse('water_spring', 22, 4, 3, 2);
    // the Ninefold Ring round a post
    m.ellipse('path_cobble', 31, 13, 5, 4);

    // great lantern (2x1) + offering stone (2x1) beside it
    obj(m, ctx, 'struct.lantern_loam', 13, 8, { rite: 'dev_furrow' });
    obj(m, ctx, 'struct.offering_stone', 13, 11, { rite: 'dev_furrow' });
    // witness lanterns in a circle
    RING.forEach((id, i) => {
      const a = -Math.PI / 2 + (i / RING.length) * Math.PI * 2;
      obj(m, ctx, `struct.ring_${id}`, Math.round(31 + Math.cos(a) * 4), Math.round(13 + Math.sin(a) * 3));
    });
    obj(m, ctx, 'struct.marker_nine', 31, 13);

    // dressing
    const cedar = ctx.game?.sprites?.has('tree.cedar') ? 'tree.cedar' : 'ref.tree.cedar';
    for (const [x, y] of [[2, 3], [6, 1], [36, 3], [38, 22], [26, 23], [18, 24], [1, 9]] as const) m.decor(cedar, x, y);
    obj(m, ctx, 'node.boulder', 21, 19);
    m.scatterDecor(['decor.flower_white', 'decor.flower_yellow', 'decor.tuft'], { x: 0, y: 0, w: 40, h: 26 }, { density: 0.05, on: ['grass', 'grass_lush'], sway: 1 });
    m.scatterDecor('decor.pebble', { x: 0, y: 0, w: 40, h: 26 }, { density: 0.08, on: ['path_stone', 'dirt'], layer: 'detail' });

    m.spot('default', 14, 15, 'up');
    m.spot('lantern', 14, 13, 'up');
    m.spot('west', 1, 15, 'right');
    m.spot('field', 8, 20, 'up');
    m.spot('ring', 31, 17, 'up');
    m.spot('boon.dev_furrow', 8, 20);
    m.spot('apparition', 6, 19, 'right');
    m.zone('path_west', { x: 0, y: 13, w: 3, h: 5 });
    m.zone('field', { x: 3, y: 18, w: 10, h: 5 });
  },
} satisfies MapDef;
