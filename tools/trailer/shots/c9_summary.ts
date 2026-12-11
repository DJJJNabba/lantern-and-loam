// C9b - the day summary (real UI) mid-count: a full shipping crate, the night falls, and the tally screen streams the
// categories in and counts the chimes up while the camera pushes in slowly.
import { defineShot, ease, lerp } from '../shot';

const GOODS: [string, number, number, Record<string, string>?][] = [
  ['radish', 15, 0], ['cabbage', 3, 1], ['snow_pea', 12, 0], ['pickles', 4, 2, { of: 'radish' }], ['black_tea', 3, 2],
  ['green_tea', 4, 1], ['pebble_loach', 3, 0], ['lanternfin_char', 1, 2], ['fiddlehead', 6, 0], ['dewcap', 2, 3],
  ['copper_ore', 20, 0], ['hen_egg', 6, 1], ['goat_milk', 2, 1], ['fruit_wine', 1, 1, { of: 'cloudmelon' }],
];
const LEAD_IN = 1.6;   // seconds of the screen already played when the take starts (mid-count)
const HURRY_F = 6;

export default defineShot({
  id: 'c9_summary',
  params: 'map=farm&spot=start&time=2140&season=spring&day=12&weather=clear&hud=0&marker=0&summary=hold',
  seconds: 1.2,
  worldScale: 8,
  ambience: { 'night.hush': 0.5 },
  async setup(t) {
    const g = t.game;
    await t.until(() => g.world.current?.id === 'farm');
    const day = g.systems.get('day');
    for (const [id, qty, quality, meta] of GOODS) {
      if (!g.content.items.has(id)) continue;
      day.ship({ id, qty, quality: quality as 0, ...(meta ? { meta } : {}) }, g.player);
    }
    const st = (g.state as unknown as { get(id: string): { value: { phase: string } } }).get('day.night');
    // End the day under the virtual clock (deterministic): step frames, yielding real macrotasks for the async night.
    const chan = new MessageChannel();
    const tick = (): Promise<void> => new Promise((res) => { chan.port1.onmessage = () => res(); chan.port2.postMessage(0); });
    void g.clock.endDay();
    for (let n = 0; n < 1800 && st.value.phase !== 'summary'; n++) { t.advance(1 / 60); await tick(); }
    for (let n = Math.round(LEAD_IN * 60); n > 0; n--) { t.advance(1 / 60); if (n % 3 === 0) await tick(); }
  },
  preroll: 0,
  frame(t, i) {
    // the player taps once: the real "Hurry" (x5) - lines stream in and the chimes count up within the beat
    if (i === HURRY_F) { t.press('use'); t.press('interact'); t.mark('hurry'); }
  },
  look(t, i) {
    return { zoom: lerp(1.24, 1.34, ease.smooth(i / t.frames)), cx: 0.37, cy: 0.465, drift: 1, bloom: 0.3 };
  },
});
