// Harness smoke test: a slow dolly across the farm at dawn with a gentle push-in.
import { defineShot, ease, lerp } from '../shot';

export default defineShot({
  id: 'demo',
  params: 'map=farm&spot=start&time=0640&season=spring&weather=mist&freeze=1&hud=0&marker=0',
  seconds: 4,
  worldScale: 8,
  setup(t) {
    const e = t.game.player.entity;
    t.s.x = e.x; t.s.y = e.y;
    t.cam.hold(e.x - 60, e.y - 20);
  },
  frame(t, i) {
    t.cam.x = (t.s.x as number) - 60 + i * 0.5;
  },
  look(t, i) {
    const k = ease.smooth(i / t.frames);
    return { zoom: lerp(1.0, 1.12, k), cy: 0.48, drift: 1, rays: 0.5, raysX: 0.15, raysY: 0.05, tilt: 0.5, tiltFocus: 0.55 };
  },
});
