// B7 - the harvest: the farmer sweeps along a ripe row picking one crop every half-beat (pops, items arcing in, the
// rising pitch ladder, quality sparkles), the camera tracking alongside; at f216 it pulls back to the whole plot in
// golden light; a cheer at the end; the camera is still travelling right for the edit's whip-pan.
import { hold, useAt } from '@/systems/farming/scenario-kit';
import { defineShot, ease, key, type Ctx } from '../shot';
import { noHighlight, seedRandom } from './b1_dawn';
import { clearPlot } from './b4_till';

const T = 16;
const PATH_Y = 45;                       // the farmer walks this row, facing the harvest row below
const ROW_Y = 46;                        // the harvest row
const X0 = 46, X1 = 65;                  // harvest row x 46..65 (the farmer picks 46..59; the rest waits for the reveal)
const FIRST = 18, EVERY = 18, LAST = 234; // harvest frames: 18, 36, ... 234 (13 crops)
const CHEER = 252;
// the rest of the plot, ripe for the reveal: [row, x0, x1, seeds]
const BEDS: [number, number, number, string][] = [
  [43, 49, 65, 'poppy_seeds'], [44, 49, 65, 'scallion_seeds'], [47, 46, 65, 'mustard_greens_seeds'],
];

type E = { x: number; y: number; facing: string };
const ent = (t: Ctx): E => t.game.player.entity as unknown as E;
const harvestCol = (n: number): number => X0 + n;   // nth harvest (0-based) picks this column
const xAt = (i: number): number => (harvestCol(0) + (i - FIRST) / EVERY) * T + 8; // where the farmer should be

export default defineShot({
  id: 'b7_harvest',
  params: 'map=farm&tx=46&ty=45&time=1720&season=spring&day=12&weather=clear&freeze=1&hud=0&marker=0',
  seconds: 4.8,
  worldScale: 8,
  ambience: { 'birds.spring': 0.5, 'wind.gentle': 0.3 },
  async setup(t) {
    clearPlot(t);
    const g = t.game;
    const f = g.systems.get('farming') as unknown as { till(m: string, x: number, y: number): void; growAll(m: string, n: number): void };
    const map = g.world.map('farm') as unknown as { objectAt(x: number, y: number): unknown; isFree(x: number, y: number): boolean };
    const ok = (x: number, y: number): boolean => !map.objectAt(x, y) && map.isFree(x, y);
    for (let x = X0; x <= X1; x++) f.till('farm', x, ROW_Y);
    for (const [y, a, b] of BEDS) for (let x = a; x <= b; x++) if (ok(x, y)) f.till('farm', x, y);
    // rich loam under the harvest row: quality crops (sparkles)
    await hold(g, 'rich_loam', 20);
    for (let x = X0; x <= X1; x++) await useAt(g, x, ROW_Y, 'down');
    await hold(g, 'radish_seeds', 20);
    for (let x = X0; x <= X1; x++) await useAt(g, x, ROW_Y, 'down');
    for (const [y, a, b, seeds] of BEDS) {
      await hold(g, seeds, 20);
      for (let x = a; x <= b; x++) if (ok(x, y) || (map as unknown as { objectAt(x: number, y: number): { type: string } | null }).objectAt(x, y) === null) await useAt(g, x, y, y < PATH_Y ? 'up' : 'down');
    }
    t.cmd('farm ripe');
    t.cmd('xp farming 100000');   // a seasoned farmer: no level-up fanfare mid-row
    // the "First harvest!" celebration belongs to another day: pick one radish off-camera first, let it play out
    await g.net.call('player.interact', { tx: X1, ty: ROW_Y, facing: 'down' }).catch(() => undefined);
    await t.wait(3);
    // empty hands
    const inv = g.player.inventory as unknown as { slots: unknown[] };
    const free = inv.slots.slice(0, 12).findIndex((s) => !s);
    if (free >= 0) await g.net.call('player.hotbar', { slot: free });
    g.world.teleport(g.player.entity, 'farm', xAt(-10), PATH_Y * T + 14, 'right');
    t.cam.hold(xAt(0) + 30, PATH_Y * T + 4);
    await t.wait(0.3);
    noHighlight(t);
    seedRandom(17);
  },
  preroll: 0.25,
  frame(t, i) {
    const e = ent(t);
    t.s.n = t.s.n ?? 0;
    // walk right at the harvest pace (never releasing the stick: no double-tap dodge), steering onto the schedule
    if (i < CHEER - 6) {
      const want = xAt(i + 1);
      const mag = Math.max(0.62, Math.min(1, (want - e.x) / 1.3 + 0.67));
      t.move(mag, 0);
    } else t.move(0, 0);
    if (i >= FIRST && i <= LAST && (i - FIRST) % EVERY === 0) {
      const n = (i - FIRST) / EVERY;
      void t.game.net.call('player.interact', { tx: harvestCol(n), ty: ROW_Y, facing: 'down' }).catch(() => undefined);
      t.mark('harvest');
    }
    if (i === CHEER) {
      e.facing = 'down';
      t.cmd('pose cheer 1400');
      t.mark('cheer');
    }
    // camera: alongside the farmer, accelerating a little; keeps travelling right to the end (whip-pan out)
    // tracking at the farmer's pace until f196, then a Hermite ease into the reveal that never stops moving right
    const A = 196, B = 287, v0 = T / EVERY, v1 = 0.3;
    if (i <= A) t.cam.x = xAt(i) + 16;
    else {
      const x0 = xAt(A) + 16, x1 = x0 + (B - A) * (v0 + v1) / 2, d = B - A, u = Math.min(1, (i - A) / d);
      const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
      t.cam.x = h00 * x0 + h10 * d * v0 + h01 * x1 + h11 * d * v1 + Math.max(0, i - B) * v1;
    }
    t.cam.y = PATH_Y * T + key(i, [[0, -12], [200, -12], [264, -16]]);   // beds low in frame: the title card sits above
  },
  look(t, i) {
    const z = key(i, [[0, 1.32], [200, 1.36], [264, 1.0]], ease.inOut);
    return {
      zoom: z, cx: 0.5, cy: 0.52, drift: 1,
      bloom: 0.4, streak: 0.14, rays: 0.25, raysX: 0.05, raysY: 0.0, vignette: 0.3,
      tint: [1.04, 1.0, 0.94], tilt: 0.3, tiltFocus: 0.55, tiltRange: 0.28,
    };
  },
});
