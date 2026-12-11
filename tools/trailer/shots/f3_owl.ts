// F3 - GLIMPSE: the real awakening scene of `moon` at its great lantern (cloudgate), picked up once the Warden has
// arrived; one slow move. See f3_heron.ts for the staging.
import { defineShot, ease, lerp, type Look } from '../shot';
import { onScreen, stageGlimpse, type Glimpse } from './f3_heron';

export default defineShot({
  id: 'f3_owl',
  params: 'map=cloudgate&spot=lantern_moon&time=2300&season=winter&weather=snow&freeze=1&hud=0&marker=0',
  seconds: 1.2,
  worldScale: 10,
  ambience: { 'wind.strong': 0.25, wind: 0.35, 'birds.winter': 0.05 },
  async setup(t) {
    const g = await stageGlimpse(t, 'moon', 8.6, { bloom: 0.12, look: 'night' });
    t.s.g = g;
    t.s.x0 = (g.lx + g.wx) / 2;
  },
  preroll: 0,
  frame(t, i) {
    const g = t.s.g as Glimpse;
    if (i === 0) t.mark('hush');
    t.cam.x = (t.s.x0 as number) + i * 0.05;
    t.cam.y = g.ly - 22 - i * 0.04;
  },
  look(t, i): Partial<Look> {
    const g = t.s.g as Glimpse;
    const zoom = lerp(1.12, 1.24, ease.smooth(i / 72));
    const [rx, ry] = onScreen(t, g.wx, g.wy - 40, zoom, 384, 216);
    return { zoom, drift: 1, rays: 0.4, raysX: rx, raysY: ry, bloom: 0.12, streak: 0.06, exposure: 0.7, contrast: 1.12, vignette: 0.55, bloomThreshold: 0.9, tilt: 0.25, highlights: [0.95, 0.98, 1.04] };
  },
});
