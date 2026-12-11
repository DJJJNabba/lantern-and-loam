// A1 - the cold open: the dead Lantern of Loam in its mossy shrine nook. Night, mist, one slow creep in.
// The clock is held before dawn (04:40) and creeps towards 05:20 in the last seconds: the first hint of light.
import { defineShot, ease, lerp, type Ctx } from '../shot';
import { seedRandom } from './b1_dawn';

const LX = 28 * 16, LY = 39 * 16;  // struct.lantern_loam: 2x1 at tile (27,39) -> centre x 448
const X0 = LX - 132, Y0 = LY - 8;  // start: wide-ish and off to the left (the moonlit cascade in frame)
const DOLLY = 0.1;                 // world px per frame

/** Smooth game time in minutes after midnight of the current day (e.g. 1720 = 04:40). Clock is frozen. */
function setClock(t: Ctx, m: number): void {
  const c = t.game.clock as unknown as { store: { value: { minutes: number }; patch(p: string[], v: number): void }; subTick: number };
  const base = Math.floor(m / 10) * 10;
  if (c.store.value.minutes !== base) c.store.patch(['minutes'], base);
  c.subTick = ((m - base) / 10) * 7.5;
}
const minutesAt = (t: Ctx, i: number): number => 1440 + 4 * 60 + 40 + 34 * ease.in((i - 380) / (t.frames - 380));

export default defineShot({
  id: 'a1_dark',
  params: 'map=farm&spot=lantern_loam&time=0100&season=spring&day=1&weather=mist&freeze=1&hud=0&marker=0',
  seconds: 12,
  worldScale: 13,
  ambience: { 'night.hush': 0.7, 'wind.gentle': 0.35, crickets: 0.12, stream: 0.2 },
  setup(t) {
    // keep the farmer far out of the picture
    t.game.world.teleport(t.game.player.entity, 'farm', 80 * 16, 74 * 16, 'down');
    t.cam.hold(X0, Y0);
    setClock(t, minutesAt(t, 0));
    seedRandom(1);
  },
  preroll: 1.5,
  frame(t, i) {
    setClock(t, minutesAt(t, i));
    t.cam.x = X0 + i * DOLLY;
    t.cam.y = Y0 + i * 0.006;
  },
  look(t, i) {
    const k = ease.smooth(i / t.frames);
    const dawn = ease.in((i - 480) / (t.frames - 480)); // the first warmth creeping into the highlights
    return {
      zoom: lerp(1.0, 1.25, k), cx: 0.5, cy: 0.5, drift: 1,
      tilt: 0.85, tiltFocus: 0.52, tiltRange: 0.15,
      vignette: 0.62, exposure: 0.88, contrast: 1.0, saturation: 0.72,
      tint: [0.88, 0.92, 1.12], shadows: [0.9, 0.95, 1.16], highlights: [lerp(0.98, 1.07, dawn), lerp(1.0, 0.99, dawn), lerp(1.06, 0.98, dawn)],
      bloom: 0.18, streak: 0, grain: 0.035,
    };
  },
});
