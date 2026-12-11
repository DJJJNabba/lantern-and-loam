// B4 - first work: the farmer tills a row with the hoe, four swings, each impact on a beat. Golden early light.
import { hold } from '@/systems/farming/scenario-kit';
import { defineShot, ease, lerp, type Ctx } from '../shot';
import { noHighlight, seedRandom } from './b1_dawn';

const T = 16;
export const ROW_Y = 45;          // the row being tilled (b5 plants + waters the same tiles)
export const COL0 = 51;           // first tile of the row
const STAND_Y = ROW_Y - 1;        // the farmer works from the row above, facing down (towards camera)
const IMPACT = [18, 54, 90, 126]; // filmed frames of the hoe impacts (on the half-beats)
const LEAD = 8;                   // press -> impact (measured: tool.hoe cue)

type E = { x: number; y: number; facing: string };
const ent = (t: Ctx): E => t.game.player.entity as unknown as E;

/** Clear the weeds/stumps/stones off the yard plot (x 47..63, y 41..47) so the soil can be worked. */
export function clearPlot(t: Ctx): void {
  const m = t.game.world.map('farm') as unknown as { objectsIn(r: { x: number; y: number; w: number; h: number }): { type: string }[]; removeObject(o: unknown): void };
  for (const o of m.objectsIn({ x: 47, y: 41, w: 17, h: 7 })) if (/^node\.(weeds|stump|rock_small|twig|brush|stone)/.test(o.type)) m.removeObject(o);
}

export default defineShot({
  id: 'b4_till',
  params: 'map=farm&tx=51&ty=44&time=0730&season=spring&day=2&weather=clear&freeze=1&hud=0&marker=0',
  seconds: 2.4,
  worldScale: 10,
  ambience: { 'birds.spring': 0.7, 'wind.gentle': 0.25 },
  async setup(t) {
    clearPlot(t);
    await hold(t.game, 'hoe_worn');
    await t.wait(0.3);
    t.game.world.teleport(t.game.player.entity, 'farm', COL0 * T + 8, STAND_Y * T + 14, 'down');
    ent(t).facing = 'down';
    t.cam.hold(COL0 * T + 30, ROW_Y * T - 6);
    noHighlight(t);
    seedRandom(11);
  },
  preroll: 0.6,
  frame(t, i) {
    const e = ent(t);
    const k = IMPACT.findIndex((f) => i <= f);           // the swing we are heading for
    const col = COL0 + (k < 0 ? 3 : k);
    const tx = col * T + 8;
    const press = k >= 0 ? IMPACT[k] - LEAD : -1;
    if (i === press) { e.facing = 'down'; t.move(0, 0); t.press('use'); }
    else if (k >= 0 && i < press && i > press - 26 && e.x < tx - 2.5) t.move(1, 0);
    else t.move(0, 0);
    if (k >= 0 && i < press && i >= press - 4) e.facing = 'down';
    if (IMPACT.includes(i)) t.mark('till');
    // slight dolly along the row, leading the farmer
    t.cam.x = COL0 * T + 26 + i * 0.34;
    t.cam.y = ROW_Y * T - 4 + i * 0.02;
  },
  look(t, i) {
    const k = ease.smooth(i / t.frames);
    return { zoom: lerp(1.2, 1.28, k), cx: 0.5, cy: 0.52, drift: 1, bloom: 0.34, rays: 0.18, raysX: 0.95, raysY: -0.05, vignette: 0.32, tint: [1.04, 1.0, 0.95], tilt: 0.35, tiltFocus: 0.55, tiltRange: 0.26 };
  },
});
