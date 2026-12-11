// D1 — Kettlewick, first sight: a wide aerial of the village on market morning (Monday), pushing in towards the square.
import { defineShot, ease, lerp } from '../shot';
import { cast, hidePlayer, placePlayer, quiet, tickIn, type Beat } from './_town';

const PAST = -300;   // already there when the take starts
const GO = 10;       // walk on the next clock tick (forced to land just before filming)

const PLAN: Record<string, Beat[]> = {
  // the square: benches, the noodle cart, the market stalls
  stellan: [[PAST, 'square.bench.1', 'down', 'hold_court']],
  posy: [[PAST, 'square.bench.3', 'down', 'knit']],
  hollis: [[PAST, 'square.bench.2', 'down', 'chat']],
  nessa: [[PAST, 'square.bench.2.b', 'down', 'chat']],
  maribel: [[PAST, 'square.noodle_stall', 'down', 'cook']],
  berto: [[PAST, 'square.noodle_stool.4', 'up', 'critique']],
  bram: [[PAST, 'square.noodle_stool.2', 'up', 'eat']],
  dorian: [[PAST, 'square.noodle_stool.1', 'up', 'eat']],
  anselm: [[PAST, 'square.center', 'right', 'brag']],
  garrick: [[PAST, [62, 47], 'left', 'chat']],
  ilka: [[PAST, [61, 39], 'right', 'shop']],
  maren: [[PAST, [61, 43], 'right', 'shop']],
  // the river
  thessaly: [[PAST, 'fishmonger.stall', 'down', 'serve']],
  odessa: [[PAST, 'fishmonger.stall.front', 'up', 'haggle']],
  sorrel: [[PAST, 'river.steps', 'down', 'wash']],
  kesh: [[PAST, [55, 53], 'left', 'fish']],
  // the school yard
  linnet: [[PAST, 'school.yard', 'down', 'play']],
  pim: [[PAST, 'school.tree', 'down', 'play']],
  juno: [[PAST, 'school.tree.2', 'down', 'play']],
  ysolde: [[PAST, 'teahouse.garden', 'up', 'tend']],
  // people crossing
  wren: [[PAST, [40, 39], 'right'], [GO, [57, 53], 'down', 'stand']],
  tobin: [[PAST, [64, 40], 'left'], [GO, [44, 46], 'left', 'stand']],
  hale: [[PAST, [58, 37], 'down'], [GO, 'river.bank', 'down', 'stand']],
  lune: [[PAST, [80, 23], 'left'], [GO, [66, 27], 'up', 'stand']],
  yew: [[PAST, [45, 41], 'right'], [GO, [67, 45], 'right', 'stand']],
  oriel: [[PAST, [48, 37], 'down'], [GO, [62, 50], 'down', 'stand']],
};

export default defineShot({
  id: 'd1_village',
  params: 'map=kettlewick&spot=default&time=1150&season=autumn&day=22&weather=clear&freeze=1&hud=0&marker=0&seed=1',
  seconds: 4.8,
  worldScale: 4,
  ambience: { 'birds.autumn': 0.6, stream: 0.45, wind: 0.2 },
  async setup(t) {
    await t.until(() => t.game.world.current.id === 'kettlewick');
    await quiet(t);
    placePlayer(t, 30, 31);
    hidePlayer(t);
    cast(t, 'kettlewick', PLAN);
    await t.wait(0.6);
    t.cam.hold(950, 590);
    // start the clock now; its next tick (the walkers' cue) lands 0.3 s into the pre-roll. Nothing runs between here
    // and the runtime's freeze, so this is deterministic.
    t.cmd('speed 1');
    tickIn(t, 0.3);
  },
  preroll: 1.2,
  frame(t, i) {
    const k = ease.smooth(i / t.frames);
    t.cam.x = lerp(950, 900, k);
    t.cam.y = lerp(590, 700, k);
  },
  look(t, i) {
    const k = ease.smooth(i / t.frames);
    return { zoom: lerp(1.0, 1.35, k), drift: 1, tilt: 0.7, tiltFocus: 0.55, tiltRange: 0.2, saturation: 1.1, exposure: 1.04 };
  },
});
