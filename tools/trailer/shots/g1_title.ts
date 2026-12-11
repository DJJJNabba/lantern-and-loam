// G1 - THE TITLE. The game's living title diorama (the Ninefold Terraces: far peaks in mist, the terraced flank with
// its switchback lamps, Kettlewick's windows, the big paper lantern swaying in the foreground, fireflies, drifting
// mist) with NO menu, logo or UI: the edit lays the trailer's logo over it. The diorama's own day cycle is driven
// from late dusk into full night: the switchback lamps kindle one by one in the first 4 s. A very slow push-in.
import { defineShot, ease, key, lerp } from '../shot';

interface Dio { phase0: number; frozen: boolean }

export default defineShot({
  id: 'g1_title',
  params: 'ready=boot&titletime=golden&titlefreeze=1',
  seconds: 13.2,
  worldScale: 8,
  ambience: { 'night.hush': 0.5, crickets: 0.35, 'wind.gentle': 0.3, fireflies: 0.25 },
  async setup(t) {
    const game = t.game;
    await t.until(() => game.systems.has('title') && !!game.systems.get('title').diorama, 30);
    const title = game.systems.get('title') as unknown as { diorama: Dio };
    title.diorama.frozen = true;
    title.diorama.phase0 = 0.96;
    // the menu, the in-game logo and every other piece of UI stay off: the trailer's logo goes on top
    (game.ui as unknown as { drawUi(): void }).drawUi = () => undefined;
    t.s.dio = title.diorama;
  },
  preroll: 1,
  frame(t, i) {
    const d = t.s.dio as Dio;
    // late dusk -> the lamps kindle bottom-up over ~4 s -> deep night by the end
    const p = key(i, [[0, 0.962], [240, 1.1], [792, 1.22]], ease.smooth);
    d.phase0 = p % 1;
  },
  look(t, i) {
    const k = i / 792;
    return {
      zoom: lerp(1.04, 1.16, ease.smooth(k)), cx: lerp(0.49, 0.52, k), cy: lerp(0.5, 0.53, k), drift: 1,
      bloom: 0.3, streak: 0.12, vignette: 0.34,
    };
  },
});
