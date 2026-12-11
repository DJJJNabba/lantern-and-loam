// F3 - GLIMPSE: the real awakening scene of `craft` at its great lantern (whisperstalk), picked up once the Warden has
// arrived; one slow move. See f3_heron.ts for the staging.
import { defineShot, ease, lerp, type Look } from '../shot';
import { onScreen, stageGlimpse, type Glimpse } from './f3_heron';

export default defineShot({
  id: 'f3_moth',
  params: 'map=whisperstalk&spot=lantern_craft&time=2230&season=summer&weather=clear&freeze=1&hud=0&marker=0',
  seconds: 1.2,
  worldScale: 10,
  ambience: { bamboo: 0.5, fireflies: 0.35, crickets: 0.3 },
  async setup(t) {
    const g = await stageGlimpse(t, 'craft', 9.8, { bloom: 0.3, look: 'night' });
    t.s.g = g;
    t.s.x0 = (g.lx + g.wx) / 2;
  },
  preroll: 0,
  frame(t, i) {
    const g = t.s.g as Glimpse;
    if (i === 0) t.mark('vesper');
    t.cam.x = (t.s.x0 as number) + i * 0.05;
    t.cam.y = g.ly - 22 - i * 0.04;
  },
  look(t, i): Partial<Look> {
    const g = t.s.g as Glimpse;
    const zoom = lerp(1.12, 1.24, ease.smooth(i / 72));
    const [rx, ry] = onScreen(t, g.wx, g.wy - 40, zoom, 384, 216);
    return { zoom, drift: 1, rays: 0.4, raysX: rx, raysY: ry, bloom: 0.22, bloomThreshold: 0.82, streak: 0.1, exposure: 0.95, vignette: 0.45, tilt: 0.25 };
  },
});
