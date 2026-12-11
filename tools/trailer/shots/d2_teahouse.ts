// D2 — The Kettle & Crane at dusk: Madam Ysolde grading at her tea table, Wren brewing at the counter, two villagers
// on the hearth cushions with their cups, kettles steaming (living activities). The player comes in from the door.
// Slow lateral dolly (hearth -> grading table), warm.
import { defineShot, ease, lerp } from '../shot';
import { cast, clearOthers, quiet, type Beat } from './_town';

const PAST = -300;
const PLAN: Record<string, Beat[]> = {
  ysolde: [[PAST, 'tasting.table.head', 'right', 'judge']],
  wren: [[PAST, 'counter', 'down', 'brew']],
  hollis: [[PAST, 'kettle.hearth', 'right', 'drink_tea']],
  nessa: [[PAST, 'kettle.hearth.2', 'left', 'drink_tea']],
  odessa: [[PAST, 'table.1', 'up', 'drink_tea']],
};

export default defineShot({
  id: 'd2_teahouse',
  params: 'map=int.teahouse&spot=exit&time=1810&season=autumn&day=23&weather=clear&freeze=1&hud=0&marker=0&seed=1',
  seconds: 2.4,
  worldScale: 8,
  ambience: { teahouse: 0.7, fire: 0.25 },
  async setup(t) {
    const g = t.game;
    await t.until(() => g.world.current.id === 'int.teahouse');
    await quiet(t);
    clearOthers(t, Object.keys(PLAN));
    cast(t, 'int.teahouse', PLAN);
    const exit = g.world.current.spot('exit')!;
    g.world.teleport(g.player.entity, 'int.teahouse', exit.tx * 16 + 8, exit.ty * 16 + 10, 'up');
    await t.wait(0.8);
    t.cam.hold(214, 196);
  },
  preroll: 0.4,
  frame(t, i) {
    (t.game as unknown as { worldview?: { setHighlight(h: unknown): void } }).worldview?.setHighlight({ tx: -50, ty: -50 });
    // in through the door, two steps, then a turn towards the counter
    if (i < 14) t.move(0, -1); else if (i < 18) t.move(-0.7, -0.7); else if (i === 18) t.move(0, 0);
    t.cam.x = lerp(214, 152, ease.inOut(i / t.frames) * 0.5 + (i / t.frames) * 0.5);
    if (i === 0) t.mark('player_enters');
  },
  look(t, i) {
    return { zoom: lerp(1.62, 1.7, ease.smooth(i / t.frames)), cy: 0.5, drift: 1, bloom: 0.36, bloomThreshold: 0.8, streak: 0.1, exposure: 0.9, tint: [1.03, 1.0, 0.95], vignette: 0.34 };
  },
});
