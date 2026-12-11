// C8b — The catch: closer on the angler at the reed shore, mid-fight (the tension arc alive: a surge, a rest), the
// perch breaks the surface and arcs out on frame 81, held overhead with its card (name, size, New!) on f 108 —
// beat 4, where the score answers with its flourish.
// The fight is real and filmed at real speed: its first seconds are simulated in setup (t.advance) before filming.
import { defineShot, lerp, ease } from '../shot';
import { ANGLER, fishingStage } from './_town';

const ROD = 'fishing_rod_moonsteel';
const FISH = 'tarn_perch';
/** Seconds of the fight simulated before the take (tuned so the fish lands on frame 81 and its card on 108). */
const AHEAD = 3.6500;   // 219 frames

type St = { phase: string; fight: { phase: string; progress: number } | null };

export default defineShot({
  id: 'c8_catch',
  params: 'map=mirror_tarn&spot=default&time=0840&season=summer&day=9&weather=clear&freeze=1&marker=0&seed=1&give=fishing_rod_moonsteel:1,loam_worms:20',
  seconds: 2.4,
  worldScale: 10,
  ambience: { lake: 0.6, 'birds.summer': 0.5, wind: 0.15, frogs: 0.15 },
  async setup(t) {
    await t.until(() => t.game.world.current.id === 'mirror_tarn');
    await fishingStage(t, ROD);
    const st = (): St => t.cmd('fish state') as St;
    // advance the frozen game frame by frame, letting promises (net actions) settle between frames
    const chan = new MessageChannel();
    const tick = (): Promise<void> => new Promise((res) => { chan.port1.onmessage = () => res(); chan.port2.postMessage(0); });
    const run = async (sec: number): Promise<void> => { for (let n = Math.round(sec * 60); n > 0; n--) { t.advance(1 / 60); await tick(); } };
    const step = async (ok: () => boolean, max: number): Promise<void> => { for (let n = 0; n < max && !ok(); n++) { t.advance(1 / 60); await tick(); } };
    // the same cast, bite and hook as c8_fish, played through off camera
    t.hold('use', true); await run(0.95); t.hold('use', false);
    await step(() => st().phase === 'wait', 300);
    t.cmd(`fish force ${FISH}`);
    await run(1.2);
    t.cmd('fish bite'); t.cmd('fish bot on');
    await step(() => st().phase === 'fight', 300);
    await run(AHEAD);
    const ax = ANGLER.tx * 16 + 8, ay = ANGLER.ty * 16 + 12;
    t.cam.hold(ax + 34, ay - 46);
  },
  preroll: 0.2,
  frame(t, i) {
    if (i === 0) t.mark('mid_fight');
    if (i === 81) t.mark('fish_out');
    if (i === 108) t.mark('card');
    const ax = ANGLER.tx * 16 + 8, ay = ANGLER.ty * 16 + 12;
    t.cam.x = ax + lerp(34, 22, ease.smooth(i / t.frames));
    t.cam.y = ay - 46;
  },
  look(t, i) {
    return { zoom: lerp(1.02, 1.08, ease.smooth(i / t.frames)), drift: 1, bloom: 0.4, saturation: 1.08, tint: [1.02, 1.0, 0.98], rays: 0.3, raysX: 0.9, raysY: 0.02 };
  },
});
