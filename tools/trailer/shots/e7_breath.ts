// The breath before the last act: a black frame for the caption. (The editor owns this one.)
import { defineShot } from '../shot';

export default defineShot({
  id: 'e7_breath',
  params: 'map=dev.sample&freeze=1&hud=0&marker=0',
  seconds: 2.4,
  ambience: { wind: 0.25 },
  look: () => ({ fade: 1, fadeColor: [0, 0, 0], grain: 0.02, bloom: 0, streak: 0 }),
});
