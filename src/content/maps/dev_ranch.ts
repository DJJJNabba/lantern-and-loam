/**
 * `dev.ranch` — ranching + building test yard (owner: ranching agent). A cedar-fenced pasture with a Coop (bid
 * `dev.coop`) and a Barn (`dev.barn`), outdoor feed/water troughs, a duck pond with a paddy strip beside it, a gate
 * on the south fence, a Koi Pond (`dev.koi`) outside, and an empty building plot east (`plot.east`) for placement.
 *   ?map=dev.ranch            ?map=dev.ranch&spot=pasture&time=1730       ?scenario=ranch-buy | ranch-day | ranch-build
 * Building objects carry `state.bid`; the building system adopts them on load (doors -> `int.coop:dev.coop` ...).
 */
import type { MapDef } from '@/core/schema/world';

const W = 46, H = 32;

export default {
  id: 'dev.ranch',
  name: 'Ranch Test Yard',
  kind: 'outdoor',
  region: 'farm',
  width: W,
  height: H,
  build(m, ctx) {
    const has = (id: string) => !!ctx?.game?.content?.objects?.has(id);
    const obj = (id: string, x: number, y: number, state?: Record<string, string | number | boolean>) => (has(id) ? m.object(id, x, y, state) : false);
    const decor = (id: string, x: number, y: number) => m.decor(id, x, y, { sway: 1 });

    m.fill('grass');
    m.patches('grass_lush', { x: 0, y: 0, w: W, h: H }, { scale: 6, threshold: 0.5 });
    m.patches('dirt', { x: 4, y: 8, w: 24, h: 4 }, { scale: 2, threshold: 0.7, on: ['grass', 'grass_lush'] });   // worn ground by the doors

    // pond + paddy strip inside the pasture (ducks)
    m.ellipse('water_pond', 9, 17, 3, 2);
    m.rect('paddy', 14, 15, 4, 4);
    m.rect('water', 14, 19, 4, 1);

    // dirt track from the gate down to the south edge, and east to the plot
    m.path('dirt', [[16, 23], [16, 31]], 2, 0);
    m.path('dirt', [[17, 26], [44, 26]], 1, 0.4);

    // fenced pasture x 3..30, y 2..22 with a gate at (16, 22)
    const fx0 = 3, fx1 = 30, fy0 = 2, fy1 = 22;
    for (let x = fx0; x <= fx1; x++) { obj('fence.wood', x, fy0); if (x !== 16) obj('fence.wood', x, fy1); }
    for (let y = fy0 + 1; y < fy1; y++) { obj('fence.wood', fx0, y); obj('fence.wood', fx1, y); }
    obj('gate.wood', 16, fy1, { open: false });

    // buildings (adopted by the building system)
    obj('build.coop', 6, 5, { bid: 'dev.coop' });
    obj('build.barn', 17, 4, { bid: 'dev.barn' });
    obj('build.koi_pond', 34, 4, { bid: 'dev.koi' });

    // yard props
    obj('yard.feed_trough', 25, 10);
    obj('yard.water_trough', 25, 12);
    obj('yard.hay_bale', 27, 6); obj('yard.hay_bale', 28, 6); obj('yard.hay_bale', 27, 7);
    obj('yard.barrel', 15, 6);
    obj('yard.cart', 24, 15);

    // trees + decor around the edges
    for (const [x, y] of [[1, 3], [1, 9], [1, 15], [2, 24], [33, 1], [41, 2], [44, 9], [43, 20], [7, 27], [25, 29], [37, 29]] as const) {
      if (!obj('tree.cedar', x, y)) decor('tree.cedar', x, y);
    }
    for (const [x, y] of [[38, 2], [44, 14], [30, 29]] as const) if (!obj('tree.maple', x, y)) decor('tree.maple', x, y);
    for (const [x, y] of [[6, 16], [12, 18], [11, 15]] as const) decor('decor.reeds', x, y);
    decor('decor.lily_pads', 9, 17); decor('decor.cattails', 7, 19);
    m.scatterDecor(['decor.tuft.a', 'decor.tuft.b', 'decor.clover', 'decor.dandelions'], { x: 0, y: 0, w: W, h: H }, { density: 0.06, on: ['grass', 'grass_lush'], sway: 1 });

    // building plot for placement tests
    m.zone('plot.east', { x: 32, y: 11, w: 12, h: 11 }, { plot: true, use: 'coop or barn' });

    m.spot('default', 16, 24, 'up');
    m.spot('start', 16, 24, 'up');
    m.spot('pasture', 16, 14, 'down');
    m.spot('coop', 10, 9, 'up');
    m.spot('barn', 20, 9, 'up');
    m.spot('koi', 36, 9, 'up');
    m.spot('plot', 37, 16, 'down');
  },
} satisfies MapDef;
