// F1 - THE LANTERN OF LOAM IS RELIT. Dusk at the shrine nook (the cold open's place, now with the farmer): the last
// offering is set, the heart of the lantern catches on f72 (the game's real awakening scene for `loam`), amber light
// blooms over the terrace, motes rise. Push in to the catch, then a gentle pull back as the light spreads.
// Also exports the awakening staging helpers used by f2/f3 (camera pans neutralised, no bars / skip hint).
import type { CutsceneDef, CutsceneStep } from '@/core/apis';
import { awakeningScene, type AwakenCtx } from '@/systems/rites/awakening';
import { defineShot, ease, key, lerp, type Ctx } from '../shot';

/** Struct.lantern_loam is 2x1 at tile (27,39): footprint bottom-centre and light heart. */
export const LOAM = { x: 28 * 16, y: 40 * 16, dy: -20 };

/**
 * The trailer camera owns the frame: cutscene pans keep their duration (so the scene's pacing is untouched) but no
 * longer move the camera.
 */
export function neutralisePans(t: Ctx): void {
  const cam = t.game.camera as unknown as { panTo(x: number, y: number, s: number): Promise<void>; __trailerPans?: boolean };
  if (cam.__trailerPans) return;
  cam.__trailerPans = true;
  cam.panTo = (_x, _y, s) => new Promise<void>((res) => { if (s > 0) setTimeout(res, s * 1000); else res(); });
}

/**
 * Play the REAL awakening of `rite` (rites.overrideAwakening with the generic awakeningScene), only without the
 * cutscene letterbox and skip hint (the edit letterboxes), optionally with a step transform.
 */
export function overrideAwakening(t: Ctx, rite: string, edit?: (steps: CutsceneStep[]) => CutsceneStep[]): void {
  const rites = t.game.systems.get('rites') as unknown as { overrideAwakening(r: string, f: (c: AwakenCtx) => CutsceneDef): void };
  rites.overrideAwakening(rite, (c) => {
    const def = awakeningScene(c);
    const steps = edit ? edit(def.steps as CutsceneStep[]) : def.steps;
    return { ...def, steps, letterbox: false, skippable: false } as CutsceneDef;
  });
}

/** Lower the game's own bloom in the scene's `hush` look (a whole spirit body blooms into a white blob otherwise). */
export function softenHush(steps: CutsceneStep[], bloom: number): void {
  const visit = (list: unknown[]): void => {
    for (const s of list) {
      if (Array.isArray(s)) { visit(s); continue; }
      const st = s as { do?: string; preset?: string; set?: Record<string, unknown>; steps?: unknown[] };
      if (st.do === 'atmosphere' && st.preset === 'hush') st.set = { ...(st.set ?? {}), bloom };
      if (st.steps) visit(st.steps);
    }
  };
  visit(steps);
}

/** Watch game sounds during setup (the runtime only records them once filming starts). */
export function sfxWatch(t: Ctx): Set<string> {
  const heard = new Set<string>();
  const audio = t.game.audio as unknown as { sfx(id: string, o?: unknown): void };
  const prev = audio.sfx.bind(audio);
  audio.sfx = (id, o) => { heard.add(id); prev(id, o); };
  return heard;
}

const chan = new MessageChannel();
let yieldDone: (() => void) | null = null;
chan.port1.onmessage = () => { const d = yieldDone; yieldDone = null; d?.(); };
/** A real macrotask turn (net loopback, decodes) while the clock is frozen. */
export const realYield = (): Promise<void> => new Promise((res) => { yieldDone = res; chan.port2.postMessage(0); });

/** Advance the frozen game `seconds`, yielding to real async work every frame (actions, signals). */
export async function step(t: Ctx, seconds: number): Promise<void> {
  for (let n = Math.round(seconds * 60); n > 0; n--) { t.advance(1 / 60); await realYield(); }
}

/** Step the frozen game one frame at a time until fn() (max seconds). Returns frames stepped. */
export async function advanceUntil(t: Ctx, fn: () => unknown, max = 30): Promise<number> {
  let n = 0;
  while (!fn() && n < max * 60) { t.advance(1 / 60); await realYield(); n++; }
  return n;
}

/**
 * Dusk at the Lantern of Loam: every offering in but the last, the last one offered for real (the stone's nine dots
 * glow), the lantern lit -> the real awakening scene. Returns with the scene `after` frames past its kindle sfx.
 */
export async function stageLoam(t: Ctx, after: number, hushBloom?: number, edit?: (steps: CutsceneStep[]) => CutsceneStep[], stand?: [number, number]): Promise<void> {
  const game = t.game;
  await t.until(() => game.world.current?.id === 'farm' && game.systems.has('rites'));
  const rites = game.systems.get('rites');
  t.cmd('rite loam reset');
  t.cmd('rite loam fill');
  const store = game.state.shared<{ rites: Record<string, { sets: Record<string, { slots: Record<string, unknown>; done?: boolean }> }> }>('rites', () => ({ rites: {} }));
  store.update((d) => { const s = d.rites.loam.sets.kept_fine; delete s.slots['0']; s.done = false; });
  t.cmd('give cabbage 1 1');
  const e = game.player.entity;
  t.cam.hold(LOAM.x, LOAM.y - 2);
  neutralisePans(t);
  overrideAwakening(t, 'loam', (steps) => {
    // the farmer reaches out to the lantern while its heart is still a spark
    const i = steps.findIndex((s) => (s as { do: string }).do === 'light' && (s as { radius?: number }).radius === 26);
    if (i < 0) return steps;
    const grow = steps[i];
    if (hushBloom !== undefined) softenHush(steps, hushBloom);
    steps[i] = { do: 'together', steps: [grow, [{ do: 'wait', s: 0.15 }, { do: 'anim', actor: 'me', anim: 'use', s: 0.4 }]] } as CutsceneStep;
    return edit ? edit(steps) : steps;
  });
  await step(t, 0.3);
  const slot = game.player.inventory.slots.findIndex((s) => s?.id === 'cabbage');
  void rites.offer({ rite: 'loam', slot }).catch((err: unknown) => console.warn('offer', err));
  await step(t, 0.5);
  // the real farmer is replaced by the scene's clone: face away from the stone so nothing is outlined as a target
  if (stand) game.world.teleport(e, 'farm', stand[0], stand[1], 'down');
  e.facing = 'down';
  const heard = sfxWatch(t);
  void rites.light('loam');
  await advanceUntil(t, () => heard.has('rite.kindle') || heard.has('lantern.light'));
  await step(t, after / 60);
}

const CATCH = 72;

export default defineShot({
  id: 'f1_relight',
  params: 'map=farm&spot=lantern_loam&time=2015&season=spring&weather=clear&freeze=1&hud=0&marker=0',
  seconds: 4.8,
  worldScale: 8,
  ambience: { 'night.hush': 0.6, crickets: 0.15, 'wind.gentle': 0.15 },
  async setup(t) {
    // the heart catches 2.0 s (120 f) after the kindle; land it on CATCH
    await stageLoam(t, 120 - CATCH + 1, 0.35);
    t.s.caught = -1;
  },
  preroll: 0,
  frame(t, i) {
    const rites = t.game.systems.get('rites');
    if ((t.s.caught as number) < 0 && rites.theatre('loam') === true) { t.s.caught = i; t.mark('catch'); }
    // a breath of drift upwards with the rising light
    t.cam.x = LOAM.x + 1 - i * 0.01;
    t.cam.y = LOAM.y - 4 - key(i, [[0, 0], [CATCH, 2], [288, 6]]);
  },
  look(t, i) {
    const zoom = key(i, [[0, 1.6], [CATCH, 1.86], [288, 1.12]], ease.smooth);
    const cy = 0.47;
    const lit = ease.out((i - CATCH + 6) / 60);
    // light heart on screen (frame fractions), the post crop zooms about the centre
    const hx = 0.5 + ((LOAM.x - t.cam.x) / 480) * zoom;
    const hy = cy + ((LOAM.y + LOAM.dy - t.cam.y) / 270 + 0.5 - cy) * zoom;
    return {
      zoom, cy, drift: 1,
      rays: lerp(0.08, 0.7, lit) - 0.25 * ease.smooth((i - 150) / 138),
      raysX: hx, raysY: hy - 0.04 * lit,
      bloom: lerp(0.28, 0.36, lit), bloomThreshold: lerp(0.78, 0.74, lit),
      streak: lerp(0.06, 0.22, lit),
      exposure: lerp(0.94, 0.88, lit) + 0.04 * ease.smooth((i - 160) / 128),
      highlights: [1.07, 0.99, 0.86], shadows: [0.96, 0.99, 1.06],
      tint: [lerp(1, 1.05, lit), lerp(1, 0.98, lit), lerp(1, 0.9, lit)],
      vignette: lerp(0.5, 0.36, lit),
      tilt: 0.35, tiltFocus: 0.52, tiltRange: 0.26,
    };
  },
});
