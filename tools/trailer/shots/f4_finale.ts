// F4 - THE NINTH LANTERN. Cloudgate Pass at night, the real finale scene (`story.finale`, entered the way the game
// does when the Moon already burns): the whole village gathered in two arcs with their lanterns, the Moon Lantern
// blazing, the nine Wardens on their arc behind it. We pick it up as the Kindling Song ends: the village lifts its
// lanterns oldest to youngest (story.wave) while the eight answering lights kindle one under another down the
// mountain; the camera pulls back from the lantern and the crowd to the whole pass. The spoken lines (whispers) are
// kept as timed silences: the edit carries the words.
import type { CutsceneStep } from '@/core/apis';
import type { SceneDef } from '@/systems/cutscenes/types';
import { ACCENT, T } from '@/content/cutscenes/story/_lib';
import { defineShot, ease, key, type Ctx } from '../shot';
import { advanceUntil, step } from './f1_relight';

const EIGHT = ['loam', 'leaf', 'stream', 'grove', 'hearth', 'stone', 'herd', 'craft'];
/** The answering lanterns (finale.ts ANSWER), flaring down the eastern cloud sea. */
const ANSWER: [string, number, number][] = [
  ['herd', 51, 17], ['hearth', 53, 22], ['stone', 50, 27], ['stream', 52, 32], ['grove', 49, 37], ['craft', 53, 41], ['leaf', 50, 46], ['loam', 52, 51],
];
const TS = 16;
/** Moon Lantern 3x2 at (27,7): its heart. */
const MOON = { x: 28.5 * TS, y: 7 * TS };

type Step = Record<string, unknown> & { do?: string; steps?: unknown[] };

function trailerCut(def: SceneDef): SceneDef {
  const d = JSON.parse(JSON.stringify(def)) as SceneDef & { steps: Step[] };
  const mute = (list: unknown[]): unknown[] => list.map((s) => {
    if (Array.isArray(s)) return mute(s);
    const st = s as Step;
    if (st.do === 'story.whisper') {
      const pages = Array.isArray(st.text) ? st.text.length : 1;
      return { do: 'wait', s: pages * ((typeof st.s === 'number' ? st.s : 3) + 1.8) };
    }
    // the grey lifting (hushSpeaks) also pushes the game's bloom to 0.7: on snow under nine spirits that is a white-out
    if (st.do === 'atmosphere' && st.set && typeof (st.set as { bloom?: number }).bloom === 'number') return { ...st, set: { ...(st.set as object), bloom: 0.32 } };
    if (st.steps) return { ...st, steps: mute(st.steps) };
    return st;
  });
  let steps = mute(d.steps) as Step[];
  // end the take after the lantern-lifting (Posy's line, the truth and the dawn are not ours)
  const cut = steps.findIndex((s) => s.do === 'face' && s.actor === 'posy');
  if (cut > 0) steps = [...steps.slice(0, cut), { do: 'wait', s: 60 }];
  // the eight answering lights kindle down the mountain while the lanterns lift
  const wave = steps.find((s) => s.do === 'together' && (s.steps ?? []).some((x) => (x as Step).do === 'story.wave'));
  if (wave) {
    wave.steps = [...(wave.steps ?? []), ...ANSWER.map(([rite, tx, ty], i) => ({
      do: 'seq', steps: [
        { do: 'wait', s: 0.9 + i * 0.42 },
        { do: 'fx', preset: 'sparkle', at: T(tx, ty, 0, -4), count: 6 },
        { do: 'light', id: `far.${rite}`, at: T(tx, ty, 0, -4), color: ACCENT[rite], radius: 26, intensity: 1, flicker: 0.1, s: 0.9 },
      ],
    }))];
  }
  return { ...d, steps: steps as unknown as CutsceneStep[], letterbox: false, skippable: false } as SceneDef;
}

export default defineShot({
  id: 'f4_finale',
  params: 'map=cloudgate&spot=finale.20&time=2230&season=winter&weather=clear&freeze=1&hud=0&marker=0&story=0',
  seconds: 4.8,
  worldScale: 4,
  ambience: { wind: 0.35, 'night.hush': 0.5 },
  async setup(t: Ctx) {
    const game = t.game;
    await t.until(() => game.world.current?.id === 'cloudgate' && game.systems.has('rites') && game.systems.has('cutscenes'));
    for (const r of EIGHT) { t.cmd(`rite ${r} fill`); t.cmd(`rite ${r} light`); }
    t.cmd('rite moon fill');
    t.cmd('rite moon light');
    await step(t, 0.5);
    const cs = game.systems.get('cutscenes');
    const src = game.content.registry<SceneDef>('cutscenes').find('story.finale');
    if (!src) throw new Error('f4: story.finale missing');
    // the trailer camera owns the frame; record the scene's pans to find our moment
    const pans: number[] = [];
    const cam = game.camera as unknown as { panTo(x: number, y: number, s: number): Promise<void> };
    cam.panTo = (_x, _y, s) => { pans.push(s); return new Promise<void>((res) => { if (s > 0) setTimeout(res, s * 1000); else res(); }); };
    t.cam.hold(MOON.x, MOON.y + 40);
    game.player.entity.facing = 'down';
    void cs.playWith(trailerCut(src), { noSeen: true });
    // the pan that precedes the lantern-lifting (camera pan T(28,13) s 1.8, after the Moon verse)
    await advanceUntil(t, () => pans.includes(1.8), 120);
    await step(t, 1.0);
  },
  preroll: 0,
  frame(t, i) {
    if (i === 48) t.mark('wave');
    t.cam.x = key(i, [[0, MOON.x - 2], [220, MOON.x + 22]], ease.smoother);
    t.cam.y = key(i, [[0, 150], [220, 186]], ease.smoother);
  },
  look(t, i) {
    const k = ease.smoother(i / 220);
    const zoom = key(i, [[0, 1.72], [220, 1.2], [288, 1.18]], ease.smoother);
    return {
      zoom, drift: 1, cy: 0.5,
      rays: 0.45 - 0.15 * k, raysX: 0.5 + ((MOON.x - t.cam.x) / 960) * zoom, raysY: 0.5 + ((MOON.y - t.cam.y) / 540) * zoom,
      bloom: 0.2, bloomThreshold: 0.86, streak: 0.14, exposure: 0.8, contrast: 1.08, vignette: 0.45,
      tilt: 0.45 * k, tiltFocus: 0.45, tiltRange: 0.3,
    };
  },
});
