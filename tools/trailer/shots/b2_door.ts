// B2 - the farmhouse door: the farmer steps out into the morning, pauses, looks around; birds lift off the yard.
import { defineShot, ease, lerp, type Ctx } from '../shot';
import { noHighlight, seedRandom } from './b1_dawn';

const T = 16;
const DOOR_X = 35 * T + 8, DOOR_Y = 47 * T + 14; // spot door.farmhouse (the tile in front of the door)
const CX = 33.2 * T, CY = 45.6 * T;              // camera: door right of centre, mailbox + tool rack to the left

type E = { x: number; y: number; facing: string; local: Record<string, unknown> };
const ent = (t: Ctx): E => t.game.player.entity as unknown as E;

export default defineShot({
  id: 'b2_door',
  params: 'map=farm&spot=door.farmhouse&time=0720&season=spring&day=2&weather=clear&freeze=1&hud=0&marker=0',
  seconds: 2.4,
  worldScale: 8,
  ambience: { 'birds.spring': 0.75, stream: 0.15, 'wind.gentle': 0.2 },
  setup(t) {
    const e = ent(t);
    t.game.world.teleport(t.game.player.entity, 'farm', DOOR_X, DOOR_Y - 5, 'down');
    e.facing = 'down';
    e.local.hidden = true;          // still indoors
    t.cam.hold(CX, CY);
    noHighlight(t);
    seedRandom(7);
  },
  preroll: 14,                      // let the yard birds land on the mailbox and the tool rack
  frame(t, i) {
    const e = ent(t);
    if (i === 18) {
      e.local.hidden = false;
      t.game.audio.sfx('door.open', { x: DOOR_X, y: DOOR_Y - 4 });
      t.mark('door');
    }
    // step out and down off the threshold, pause, look left, look right, then head off towards the mailbox
    if (i >= 18 && i < 29) t.move(0, 1);
    else if (i >= 80 && i < 150) t.move(-1, 0);
    else t.move(0, 0);
    if (i === 40) e.facing = 'left';
    if (i === 58) e.facing = 'right';
    if (i === 72) e.facing = 'down';
    if (i === 108) t.mark('birds');
    t.cam.x = CX + i * 0.04;
    t.cam.y = CY + i * 0.03;
  },
  look(t, i) {
    const k = ease.smooth(i / t.frames);
    return { zoom: lerp(1.06, 1.3, k), cx: lerp(0.5, 0.56, k), cy: lerp(0.5, 0.55, k), drift: 1, bloom: 0.34, rays: 0.2, raysX: 0.95, raysY: -0.05, vignette: 0.3 };
  },
});
