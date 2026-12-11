// B6 - time-lapse: a 5x4 plot beside the terrace wall grows from sprouts to ripe over nine days in 4.8 s.
// Real systems: seeds sown with player.use, growth through the farming system's night growth (`farm grow`), the
// date through the clock (`day`), a rain day through the weather (`weather rain`). The sun sweeps each day; every
// night is a brief blue dip, and the crops step up a stage at each dawn, on the half-beats.
import { useAt, hold } from '@/systems/farming/scenario-kit';
import { defineShot, ease, lerp, type Ctx } from '../shot';
import { seedRandom, setClock } from './b1_dawn';
import { clearPlot } from './b4_till';

const T = 16;
const X0 = 52, Y0 = 42;                                    // plot x 52..56, y 42..45 (wall A just above)
const ROWS = ['snow_pea_seeds', 'radish_seeds', 'mustard_greens_seeds', 'poppy_seeds']; // trellis at the back, flowers in front
const GROW0 = 18, DAY = 36, NIGHTS = 8, RAIN_DAY = 3;      // dawn k (k = 0..7) at GROW0 + DAY*k
const DAY1 = 3;                                            // spring day number of the first filmed day

/** Hour of day for fractional day position p (0 = dawn growth pop). Night is the last fifth of the cycle. */
function hourAt(p: number): number {
  if (p < 0.06) return lerp(5.0, 6.3, p / 0.06);
  if (p < 0.8) return lerp(6.3, 20.2, (p - 0.06) / 0.74);
  return lerp(20.2, 29.0, (p - 0.8) / 0.2);
}
const dayPos = (i: number): { k: number; p: number } => { const q = (i - GROW0) / DAY; const k = Math.floor(q); return { k, p: q - k }; };

function applyTime(t: Ctx, i: number): void {
  const { p } = dayPos(i);
  const h = hourAt(p);
  // hours past midnight belong to the evening's date (the clock's after-midnight minutes), dawn to the new date
  setClock(t, h * 60);
}

export default defineShot({
  id: 'b6_grow',
  params: 'map=farm&tx=54&ty=47&time=1200&season=spring&day=3&weather=clear&freeze=1&hud=0&marker=0',
  seconds: 4.8,
  worldScale: 13,
  ambience: { 'birds.spring': 0.55, 'wind.gentle': 0.35, 'rain.light': 0.0 },
  async setup(t) {
    clearPlot(t);
    const g = t.game;
    const f = g.systems.get('farming') as unknown as { till(m: string, x: number, y: number): void; growAll(m: string, n: number): void };
    for (let y = Y0; y < Y0 + 4; y++) for (let x = X0; x < X0 + 5; x++) f.till('farm', x, y);
    for (let r = 0; r < 4; r++) {
      await hold(g, ROWS[r], 10);
      for (let x = X0; x < X0 + 5; x++) await useAt(g, x, Y0 + r, 'up');
    }
    f.growAll('farm', 1);                                     // sown yesterday: sprouts at the first frame
    await hold(g, 'hoe_worn');
    g.world.teleport(g.player.entity, 'farm', 86 * T, 76 * T, 'down');
    (g.player.entity as unknown as { local: Record<string, unknown> }).local.hidden = true;
    t.cmd(`day ${DAY1}`);
    t.cam.hold((X0 + 2.5) * T, (Y0 + 1.2) * T);
    applyTime(t, 0);
    seedRandom(5);
  },
  preroll: 1.2,                                               // let the sowing dust settle
  frame(t, i) {
    t.speed = 2;                                              // clouds, grass and critters run fast too
    const { k, p } = dayPos(i);
    if (i >= GROW0 && (i - GROW0) % DAY === 0 && k < NIGHTS) {
      t.cmd('farm grow 1');
      t.cmd(`day ${DAY1 + k + 1}`);
      if (k === RAIN_DAY) { t.cmd('weather rain'); t.cmd('atmo snap'); t.cmd('farm water'); }
      if (k === RAIN_DAY + 1) { t.cmd('weather clear'); t.cmd('atmo snap'); }
      t.mark('grow');
    }
    void p;
    applyTime(t, i);
  },
  look(t, i) {
    const { p } = dayPos(i);
    const night = Math.exp(-(((p - 0.9) / 0.07) ** 2)) + Math.exp(-(((p + 0.1) / 0.07) ** 2));
    const k = ease.smooth(i / t.frames);
    return {
      zoom: lerp(1.0, 1.1, k), cx: 0.5, cy: 0.5, drift: 0,
      exposure: 1 - 0.45 * night, tint: [1 - 0.08 * night, 1 - 0.04 * night, 1 + 0.08 * night],
      bloom: 0.32, vignette: 0.3, tilt: 0.3, tiltFocus: 0.5, tiltRange: 0.3,
    };
  },
});
