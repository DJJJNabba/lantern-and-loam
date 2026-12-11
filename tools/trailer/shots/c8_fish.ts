// C8a — Fishing at Mirror Tarn, morning: from the reed shore over the shallows, the cast, the float settles, a fish
// shadow circles, THE BITE (dip, splash, "!") and the first pull of the tension line. Real time throughout; the catch
// is the next cut (c8_catch). The fishing system's own bot plays the line.
import { defineShot, ease, key, lerp } from '../shot';
import { ANGLER, fishingStage } from './_town';

const ROD = 'fishing_rod_moonsteel';
const FISH = 'tarn_perch';

export default defineShot({
  id: 'c8_fish',
  params: 'map=mirror_tarn&spot=default&time=0840&season=summer&day=9&weather=clear&freeze=1&marker=0&seed=1&give=fishing_rod_moonsteel:1,loam_worms:20',
  seconds: 2.4,
  worldScale: 5.5,
  ambience: { lake: 0.6, 'birds.summer': 0.55, wind: 0.15, frogs: 0.15 },
  async setup(t) {
    await t.until(() => t.game.world.current.id === 'mirror_tarn');
    await fishingStage(t, ROD);
    t.cam.hold(ANGLER.tx * 16 + 8 + 46, ANGLER.ty * 16 + 12 - 104);
    t.hold('use', true);   // a short charge through the pre-roll: the float lands in the shallows
  },
  preroll: 0.95,
  frame(t, i) {
    const st = t.cmd('fish state') as { phase: string };
    if (i === 0) { t.hold('use', false); t.mark('cast'); }
    if (st.phase === 'wait' && !t.s.forced) { t.cmd(`fish force ${FISH}`); t.s.forced = true; }
    if (i === 36) t.mark('plop');
    if (i === 108) { t.cmd('fish bite'); t.cmd('fish bot on'); t.mark('bite'); }
    if (i === 126) t.mark('hooked');
    const ax = ANGLER.tx * 16 + 8, ay = ANGLER.ty * 16 + 12;
    const k = ease.smoother(key(i, [[0, 0], [120, 1]]));
    t.cam.x = lerp(ax + 46, ax + 10, k);
    t.cam.y = lerp(ay - 104, ay - 74, k);   // angler low in frame: the tension arc then sits above, over the water (as in c8_catch)
    t.worldScale(lerp(5.5, 8, k));   // the push-in is a world zoom: the HUD arc keeps its size
  },
  look(t, i) {
    return {
      zoom: lerp(1.0, 1.05, i / t.frames), drift: 1, bloom: 0.36, saturation: 1.08, tint: [1.02, 1.0, 0.98],
      rays: 0.35, raysX: 0.9, raysY: 0.02, tilt: lerp(0.5, 0.2, i / t.frames), tiltFocus: 0.62,
    };
  },
});
