// D5 — Dusk is an event: a locked-off, slightly high view over the square while the clock runs 18:20 -> 20:30.
// Lune walks her round and the lanterns catch as she passes (living system: lamps within reach light at once, the rest
// ripple after her on the clock's ten-minute ticks); windows warm; villagers drift home; the first fireflies.
// The time-lapse is ramped so the clock's ticks - and with them the ripples of lamps - land on the music's beats.
import { defineShot, ease, lerp } from '../shot';
import { cast, hidePlayer, placePlayer, quiet, type Beat } from './_town';

const CX = 900, CY = 760;
const PREROLL = 0.5;
/**
 * The time-lapse ramp: [filmed frame, game frames simulated since the take began] (clock ticks every 450 game frames,
 * minus the 30 of pre-roll). 18:30 @10, 18:40 @22 (lamps held dark), 18:50 @36 (Lune steps out of the lamp loft), slow
 * while she walks so the lamps her pole reaches catch on 54 and 90, 19:00 @106 (the square blooms on 108), then a
 * tick every half-beat (bursts of lamps further out land on 126, 144, 180 ...), 20:30 @268.
 */
const KNOTS: [number, number][] = [
  [-1, 0], [10, 420], [22, 870], [36, 1320], [54, 1401], [90, 1595], [106, 1770],
  [124, 2220], [142, 2670], [160, 3120], [178, 3570], [196, 4020], [214, 4470], [232, 4920], [250, 5370], [268, 5820], [304, 6720],
];
function cumulative(i: number): number {
  for (let k = 1; k < KNOTS.length; k++) {
    const [f1, g1] = KNOTS[k]!, [f0, g0] = KNOTS[k - 1]!;
    if (i <= f1) return Math.round(g0 + (g1 - g0) * (i - f0) / (f1 - f0));
  }
  return KNOTS[KNOTS.length - 1]![1];
}

const PAST = -300;
const m = (hhmm: number): number => Math.floor(hhmm / 100) * 60 + (hhmm % 100);
/** Villagers out in the square as the light goes, each heading home on a tick (minutes = clock time). */
const OUT: Record<string, [string | [number, number], string, string, number]> = {
  maribel: ['square.noodle_stall', 'down', 'cook', m(1940)],
  stellan: ['square.bench.1', 'down', 'hold_court', m(1910)],
  hollis: ['square.bench.2', 'down', 'chat', m(2100)],
  nessa: ['square.bench.2.b', 'down', 'chat', m(2100)],
  posy: ['square.bench.3', 'down', 'knit', m(1850)],
  bram: ['square.noodle_stool.3', 'up', 'eat', m(1900)],
  pim: [[60, 48], 'left', 'play', m(1900)],
  juno: [[58, 49], 'right', 'play', m(1900)],
  odessa: ['pantry.door', 'down', 'sweep', m(1930)],
  thessaly: ['fishmonger.stall', 'down', 'serve', m(1900)],
  yew: [[53, 45], 'right', 'bless', m(1940)],
  garrick: ['river.steps', 'down', 'watch', m(1910)],
};

export default defineShot({
  id: 'd5_dusk',
  params: 'map=kettlewick&spot=default&time=1820&season=autumn&day=2&weather=clear&freeze=1&hud=0&marker=0&seed=1',
  seconds: 4.8,
  worldScale: 4,
  ambience: { 'birds.autumn': 0.2, stream: 0.4, 'night.hush': 0.35, crickets: 0.25 },
  async setup(t) {
    await t.until(() => t.game.world.current.id === 'kettlewick');
    await quiet(t);
    placePlayer(t, 30, 31);
    hidePlayer(t);
    const npc = t.game.systems.get('npc');
    const plan: Record<string, Beat[]> = {};
    const now = t.game.clock.minutes;
    for (const [id, [where, facing, doing, leave]] of Object.entries(OUT)) {
      // home = wherever today's real plan has them at 21:00
      const stops = npc.planOf(id)?.stops ?? [];
      const home = [...stops].reverse().find((s) => s.time <= m(2100) && s.map !== 'offstage');
      const beats: Beat[] = [[PAST, where, facing as Beat[2], doing]];
      if (home) beats.push([leave - now, `${home.map}:${home.spot}`, home.facing as Beat[2], home.doing]);
      plan[id] = beats;
    }
    cast(t, 'kettlewick', plan);
    await t.wait(0.5);
    t.cam.hold(CX, CY);
    // start the clock exactly now (deterministic: nothing runs between here and the runtime's freeze)
    t.cmd('speed 1');
    (t.game.clock as unknown as { subTick: number }).subTick = 0;
  },
  preroll: PREROLL,
  frame(t, i) {
    t.speed = Math.max(1, cumulative(i) - cumulative(i - 1));
    if (i === 36) t.mark('lune_steps_out');
    if (i === 54) t.mark('first_lamp');
    if (i === 90) t.mark('lamp_post1');
    if (i === 108) t.mark('square_blooms');
  },
  look(t, i) {
    const k = ease.smooth(i / t.frames);
    return { zoom: lerp(1.0, 1.16, k), cx: 0.5, cy: lerp(0.5, 0.44, k), drift: 0.5, bloom: 0.4, streak: 0.16, tilt: 0.4, tiltFocus: 0.52, tiltRange: 0.26 };
  },
});
