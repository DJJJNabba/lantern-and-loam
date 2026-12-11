// D6 — Lanternfall, the hero shot. The festival staged for real (festivals system, Lanternfall module): the bell has
// rung, the village's lanterns are already filling the Hushwater downstream of Lantern Bridge; the player arrives late
// and releases their own painted lantern (the activity's late release). Close on it as it is set on the water, follow it
// downstream, then rise and widen to the whole river of light and the lit village.
import type { Ctx } from '../shot';
import { defineShot, ease, key, lerp } from '../shot';
import { local } from '@/systems/festivals/autumn/stage';
import { stampBits } from '@/systems/festivals/autumn/lanternfall/design';
import { riverReset } from '@/systems/festivals/autumn/lanternfall/river-view';
import { clearDialogue, hidePlayer, placePlayer, quiet } from './_town';

interface River { t: number; fl: { x: Float32Array | number[]; y: Float32Array | number[]; alive: ArrayLike<number | boolean> } | null; follow: { slot: number } | null }
const river = (t: Ctx): River | null => local<River | null>(t.game, `lf.river.${t.game.clock.dayIndex}`, () => null);

const RIVER_AHEAD = 70;
/** The reveal: Lantern Bridge to the Mill Bridge, the square above. */
const WIDE_X = 720, WIDE_Y = 872;   // seconds of the float already run when the take starts

export default defineShot({
  id: 'd6_lanternfall',
  params: 'map=kettlewick&spot=bridge.middle&time=1950&season=autumn&day=28&weather=clear&freeze=1&hud=0&marker=0&seed=1',
  seconds: 7.2,
  worldScale: 4,
  ambience: { festival: 0.35, stream: 0.45, 'night.hush': 0.3, crickets: 0.2 },
  async setup(t) {
    const g = t.game;
    await t.until(() => g.world.current.id === 'kettlewick');
    await quiet(t, 0.5);
    // be away from the venue when the bell rings (the late-release path), with the Ledger reading already heard
    local(g, `lf.ledger.${g.clock.dayIndex}`, () => ({ done: true }));
    await g.world.travel('int.teahouse', { spot: 'entry' }, { transition: 'none' });
    await t.until(() => g.world.current.id === 'int.teahouse');
    g.clock.set({ minutes: 20 * 60 + 1 });
    // three great lanterns burn again this year (as in the festival's own scenario): they float too, and the Ring answers
    for (const k of ['loam', 'leaf', 'stream']) { g.flags.set(`rite.${k}`, true); g.flags.set(`lantern.${k}`, true); }
    const fest = g.systems.get('festivals');
    fest.open('lanternfall');
    t.cmd('speed 0');
    await t.wait(1.0);
    // later into the night (late release is open until 22:30): deeper dark, the lanterns carry the frame
    g.clock.set({ minutes: 21 * 60 + 40 });
    await t.wait(0.5);
    // the player's lantern: amber paper, a tea leaf painted in moss ink
    const ctx = fest.ctx('lanternfall');
    const pid = g.player.id;
    ctx?.update((d) => { const ds = (d.designs ??= {}) as Record<string, unknown>; ds[pid] = { paper: 'amber', frame: 'round', ink: 'moss', bits: stampBits('leaf'), letGo: 2, hope: 4 }; });
    // back to the bridge: the river starts for this client now
    const m = g.world.map('kettlewick');
    const s = m.spot('bridge.middle')!;
    await g.world.travel('kettlewick', { tx: s.tx - 1, ty: s.ty + 1, facing: 'left' }, { transition: 'none' });
    await t.until(() => g.world.current.id === 'kettlewick');
    // (game bug, reported) the river's draw hook can cache an empty river for a player who arrives after the bell;
    // forget it so the next update builds it.
    riverReset(g);
    for (let k = 0; k < 10; k++) { clearDialogue(t); await t.wait(0.1); }
    t.advance(RIVER_AHEAD);
    clearDialogue(t);
    // late release: the activity's own store write
    ctx?.update((d) => { const rel = (d.released ??= {}) as Record<string, number>; rel[pid] = Object.keys(rel).length + 1; });
    // the player stays on the venue (the release needs it) but well out of the picture
    placePlayer(t, 95, 10);
    hidePlayer(t);
    t.cam.hold(s.tx * 16, s.ty * 16 + 16);
  },
  preroll: 0.6,   // the lantern settles on the water on frame 36
  frame(t, i) {
    clearDialogue(t);
    const R = river(t);
    if (R?.follow) { t.s.slot = R.follow.slot; R.follow = null; }   // our camera, not the game's follow-cam
    const slot = t.s.slot as number | undefined;
    let lx = t.cam.x, ly = t.cam.y;
    if (R?.fl && slot !== undefined) { lx = R.fl.x[slot] as number; ly = R.fl.y[slot] as number; }
    if (i === 0) { t.s.fx = lx; t.s.fy = ly; }
    // follow the lantern (soft lag, leading it downstream), then rise towards the whole downstream reach
    const fx = (t.s.fx as number) + (lx - (t.s.fx as number)) * 0.05;
    const fy = (t.s.fy as number) + (ly - (t.s.fy as number)) * 0.05;
    t.s.fx = fx; t.s.fy = fy;
    const lead = lerp(-70, -100, ease.smooth(i / 140));
    const w = ease.smoother(key(i, [[0, 0], [100, 0], [310, 1]]));
    t.cam.hold(lerp(fx + lead, WIDE_X, w), lerp(fy - 10, WIDE_Y, w));
    if (i === 36) t.mark('lantern_on_water');
    if (i === 108) t.mark('rise_begins');
    if (i === 300) t.mark('reveal');
  },
  look(t, i) {
    const z = key(i, [[0, 2.3], [100, 2.05], [310, 1.18]], ease.inOut);
    return {
      zoom: z, drift: 1, bloom: 0.38, bloomThreshold: 0.8, streak: 0.24, exposure: 0.88, contrast: 1.2, saturation: 1.2,
      shadows: [0.92, 0.96, 1.1], highlights: [1.08, 1.0, 0.9], vignette: 0.34,
      tilt: lerp(0, 0.45, key(i, [[160, 0], [310, 1]])), tiltFocus: 0.56, tiltRange: 0.3,
    };
  },
});
