// F2 - A WARDEN WAKES. The same awakening scene, picked up at Brumble's arrival: the Loam Toad rises out of the
// ground glow beside the burning lantern (the scene's real `rise` arrival), settles and regards the small farmer,
// who cheers. Trailer edits to the scene's presentation (not its flow): no game bloom in the hush look, the rise
// tween shortened to 1.2 s, the arrival motes thinned, Brumble's own light a cool cyan pool against the lantern's
// amber, his spoken line kept as a silence, and the farmer's long look ends in a cheer.
import type { CutsceneStep } from '@/core/apis';
import { defineShot, ease, key, lerp, type Ctx } from '../shot';
import { LOAM, advanceUntil, sfxWatch, stageLoam, step } from './f1_relight';

// Brumble stands at lantern.x + 22 + 48 (away from the farmer), lantern.y + 12; his body is 96x64 (anchor bottom-centre)
const NUDGE = 16;
const BX = LOAM.x + 22 + 48, BY = LOAM.y + 12 + NUDGE;
const CYAN: [number, number, number] = [0.55, 0.9, 1];

type St = { at?: unknown; do?: string; id?: string; preset?: string; s?: number; alpha?: number; repeat?: number; count?: number; every?: number; light?: Record<string, unknown>; steps?: unknown[]; sheet?: string; text?: unknown };

function present(steps: CutsceneStep[]): CutsceneStep[] {
  const visit = (list: unknown[]): unknown[] => list.map((x) => {
    if (Array.isArray(x)) return visit(x);
    const st = { ...(x as St) };
    // Brumble spawns with a cool light that pools on the ground around him
    // a step forward off the terrace foot onto open grass, in front of the shrubs
    if (st.do === 'actor' && st.id === 'warden' && st.sheet && st.at) st.at = { ...(st.at as object), y: (st.at as { y: number }).y + NUDGE };
    if (st.do === 'actor' && st.id === 'warden' && st.sheet) st.light = { radius: 46, color: CYAN, intensity: 0.35, dy: -20 };
    // the rise: 2.2 s -> 1.2 s, eased out
    if (st.do === 'actor' && st.id === 'warden' && st.alpha === 0.95 && st.s === 2.2) st.s = 1.2;
    // motes drift around him instead of piling into a white core
    if (st.do === 'fx' && st.preset === 'spirit' && st.repeat === 6) { st.repeat = 2; st.every = 0.6; st.count = 1; }
    // his line becomes a silence (the edit carries the words)
    if (st.do === 'whisper') return { do: 'wait', s: 6 };
    if (st.steps) st.steps = visit(st.steps);
    return st;
  });
  const out = visit(steps) as St[];
  // the long regard (pan to mid + wait 1.6) ends in the farmer cheering
  const w = out.findIndex((s, i) => s.do === 'wait' && s.s === 1.6 && out[i - 1]?.do === 'camera');
  if (w > 0) out[w] = { do: 'seq', steps: [{ do: 'wait', s: 0.6 }, { do: 'anim', actor: 'me', anim: 'cheer', s: 1.0 }] };
  return out as unknown as CutsceneStep[];
}

export default defineShot({
  id: 'f2_brumble',
  params: 'map=farm&spot=lantern_loam&time=2015&season=spring&weather=clear&freeze=1&hud=0&marker=0',
  seconds: 4.8,
  worldScale: 10,
  ambience: { 'night.hush': 0.6, crickets: 0.1 },
  async setup(t: Ctx) {
    // to the catch (120 f after the kindle), past its bloom sfx, then wait for the arrival cue
    // nothing in front of him: clear the shrubs/decor objects where he rises (the lantern and the stone stay)
    const map = t.game.world.current!;
    for (let ty = 38; ty <= 42; ty++) for (let tx = 30; tx <= 36; tx++) {
      const o = map.objectAt(tx, ty);
      if (o && !/lantern|offering/.test(o.type)) map.removeObject(o.uid);
    }
    // the farmer stands centred in front of the stone, so Brumble rises to his right on open ground
    await stageLoam(t, 120 + 40, 0, present, [LOAM.x, LOAM.y + 48]);
    const heard = sfxWatch(t);
    await advanceUntil(t, () => heard.has('warden.loam') || heard.has('rite.bloom'), 20);
    // the ground shudder + dirt (~1.1 s), then he begins to rise: f0 is a few frames into the fade-in
    await step(t, 1.2);
  },
  preroll: 0,
  frame(t, i) {
    if (i === 0) t.mark('rise');
    if (i === 216) t.mark('cheer');
    t.cam.x = key(i, [[0, LOAM.x - 26], [288, LOAM.x - 32]], ease.smooth);
    t.cam.y = key(i, [[0, LOAM.y + 4], [288, LOAM.y + 10]], ease.smooth);
  },
  look(t, i) {
    const zoom = key(i, [[0, 1.18], [288, 1.1]], ease.smooth);
    const up = ease.smooth(i / 72);
    const sx = 0.5 + ((BX - t.cam.x) / 384) * zoom;
    const sy = 0.5 + ((BY - 34 - t.cam.y) / 216) * zoom;
    return {
      zoom, drift: 1,
      rays: lerp(0.08, 0.22, up), raysX: sx, raysY: sy,
      bloom: 0.14, bloomThreshold: 0.9, streak: 0.05,
      exposure: 0.86, contrast: 1.08, vignette: 0.5,
      highlights: [1.0, 1.0, 1.0], shadows: [0.96, 0.99, 1.06],
      tilt: 0.25, tiltFocus: 0.5, tiltRange: 0.3,
    };
  },
});
