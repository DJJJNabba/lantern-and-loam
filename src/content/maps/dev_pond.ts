/**
 * `dev.pond` — the fishing system's test map (owner: fishing). `?map=dev.pond&spot=pond`
 * Seven pools side by side, one per water kind, each with an angler spot on its south bank facing the water:
 *   river · lake · deep (tarn_deep) · pond · spring (hot spring) · cave · paddy.
 * A bamboo fish trap sits at the pond's bank (spot `trap`, facing it); `pond_n` fishes the pond facing down, `pond_w`
 * from the side; spot `wide` frames the whole row. Scenarios: tools/scenario/fish-phase.ts, fish-trap.ts.
 */
import type { MapDef } from '@/core/schema/world';

const POOLS: [string, string][] = [
  ['river', 'water'], ['lake', 'water_lake'], ['deep', 'tarn_deep'], ['pond', 'water_pond'],
  ['spring', 'water_spring'], ['cave', 'cave_water'], ['paddy', 'paddy'],
];

export default {
  id: 'dev.pond',
  name: 'Test Ponds',
  kind: 'outdoor',
  region: 'lake',
  width: 72,
  height: 26,
  build(m) {
    m.fill('grass');
    m.patches('grass_lush', { x: 0, y: 0, w: 72, h: 26 }, { scale: 6, threshold: 0.6 });
    m.path('path_stone', [[1, 19], [70, 19]], 1, 0);
    POOLS.forEach(([name, terrain], i) => {
      const x = 3 + i * 10;
      const rim = name === 'cave' ? 'cave_floor' : name === 'spring' ? 'gravel' : name === 'paddy' ? 'mud' : 'sand';
      m.rect(rim, x - 1, 4, 9, 11);
      if (name === 'river') {
        m.rect(terrain, x, 2, 7, 11);           // a short reach of river running north off the map edge
        m.rect(terrain, x + 1, 0, 5, 2);
      } else m.ellipse(terrain, x + 3, 8, 3.6, 3.6);
      m.spot(name, x + 3, 13, 'up');
    });
    // a trap at the pond bank: west edge of the pond, land to its west
    const px = 3 + 3 * 10;
    m.object('craft.fish_trap', px, 8, { bait: 'loam_worms' });
    m.spot('trap', px - 1, 8, 'right');
    m.spot('pond_n', px + 3, 3, 'down');   // north bank, facing down (arc above the head)
    m.spot('pond_w', px - 1, 10, 'right'); // west bank, side view
    m.spot('wide', 36, 17, 'up');
    m.spot('default', 36, 17, 'up');
    m.scatterDecor(['decor.tuft', 'decor.flower_white'], { x: 0, y: 15, w: 72, h: 11 }, { density: 0.05, on: ['grass', 'grass_lush'], sway: 1 });
  },
} satisfies MapDef;
