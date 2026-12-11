// B5 - seeds go in (two quick plantings on the beat), then the kettle-can waters three tiles. Same row as b4,
// worked back the other way; a slightly wider frame from the other side.
import { hold } from '@/systems/farming/scenario-kit';
import { defineShot, ease, lerp, type Ctx } from '../shot';
import { noHighlight, seedRandom } from './b1_dawn';
import { COL0, ROW_Y, clearPlot } from './b4_till';

const T = 16;
const STAND_Y = ROW_Y - 1;
// [filmed frame of the effect, tile column, what]
// (walks between them are spaced so no two same-direction steps come within the double-tap dodge window)
const BEATS: [number, number, 'plant' | 'water'][] = [[18, COL0 + 2, 'plant'], [36, COL0 + 1, 'plant'], [54, COL0 + 1, 'water'], [90, COL0 + 2, 'water'], [126, COL0 + 3, 'water']];
const LEAD = { plant: 0, water: 8 };   // press -> effect, measured from the seed.plant / tool.water cues

type E = { x: number; y: number; facing: string };
const ent = (t: Ctx): E => t.game.player.entity as unknown as E;

export default defineShot({
  id: 'b5_water',
  params: 'map=farm&tx=53&ty=44&time=0750&season=spring&day=2&weather=clear&freeze=1&hud=0&marker=0',
  seconds: 2.4,
  worldScale: 9,
  ambience: { 'birds.spring': 0.7, 'wind.gentle': 0.25 },
  async setup(t) {
    clearPlot(t);
    const f = t.game.systems.get('farming') as unknown as { till(m: string, x: number, y: number): void };
    for (let x = COL0; x < COL0 + 4; x++) f.till('farm', x, ROW_Y);
    // the first seed went in just before the cut
    await hold(t.game, 'radish_seeds', 12);
    t.game.world.teleport(t.game.player.entity, 'farm', (COL0 + 3) * T + 8, STAND_Y * T + 14, 'down');
    ent(t).facing = 'down';
    await t.game.net.call('player.use', { tx: COL0 + 3, ty: ROW_Y, facing: 'down' });
    t.game.world.teleport(t.game.player.entity, 'farm', (COL0 + 2) * T + 8, STAND_Y * T + 14, 'down');
    await hold(t.game, 'watering_can_worn');
    await t.wait(0.2);
    await hold(t.game, 'radish_seeds', 12);
    await t.wait(0.3);
    ent(t).facing = 'down';
    t.cam.hold((COL0 + 2) * T + 8, ROW_Y * T - 6);
    noHighlight(t);
    seedRandom(23);
  },
  preroll: 0.5,
  frame(t, i) {
    const e = ent(t);
    const k = BEATS.findIndex(([f, , w]) => i <= f - LEAD[w]);
    const [f, col, what] = k >= 0 ? BEATS[k] : BEATS[BEATS.length - 1];
    const press = f - LEAD[what];
    const tx = col * T + 8;
    if (i === 39) void hold(t.game, 'watering_can_worn');
    if (k >= 0 && i === press) { e.facing = 'down'; t.move(0, 0); t.press('use'); }
    else if (k >= 0 && i < press && i > press - 18 && Math.abs(e.x - tx) > 2.5) t.move(Math.sign(tx - e.x), 0);
    else t.move(0, 0);
    if (k >= 0 && i < press && i >= press - 4) e.facing = 'down';
    if (BEATS.some(([bf]) => bf === i)) t.mark(BEATS.find(([bf]) => bf === i)![2]);
    t.cam.x = (COL0 + 2) * T + 14 - i * 0.12;
    t.cam.y = ROW_Y * T - 2;
  },
  look(t, i) {
    const k = ease.smooth(i / t.frames);
    return { zoom: lerp(1.1, 1.16, k), cx: 0.5, cy: 0.5, drift: 1, bloom: 0.34, rays: 0.18, raysX: 0.95, raysY: -0.05, vignette: 0.32, tint: [1.04, 1.0, 0.95], tilt: 0.35, tiltFocus: 0.52, tiltRange: 0.26 };
  },
});
