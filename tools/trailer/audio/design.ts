/**
 * The trailer's own sound design, placed on the timeline FROM the edit (CUTS) and the title cards (TITLES), so it
 * follows the edit when it changes. Pure data -> a list of cues (recipe or game sfx id at a frame), beds, hard cuts
 * and an ambience automation curve. Recipes: ./defs.ts (trailer-only, registered at render time).
 */
import type { AmbienceDef } from '../../../src/core/schema/audio.ts';
import { BAR, BEAT, bar, CUTS, FPS, TITLES, TOTAL_FRAMES, type Cut, type Title } from '../timeline.ts';
import { bloom, boom, breath, crash, NIGHT_WIND, reverse, riser, subdrop, tail, whoosh, type Recipe } from './defs.ts';

export interface DesignCue {
  /** Anchor frame (the moment the cue is about: the cut, the hit, the bar line). */
  f: number;
  /** Start frame (fractional allowed): risers and whooshes start before their anchor. */
  start: number;
  what: string;
  /** A trailer recipe, or a game sfx id from the catalogue. */
  recipe?: Recipe;
  id?: string;
  gain?: number;
  pan?: number;
  pitch?: number;
}
export interface DesignBed { def: AmbienceDef; from: number; to: number; gain: number; fadeIn: number; fadeOut: number; what: string }
export interface Design {
  cues: DesignCue[];
  beds: DesignBed[];
  /** Frames where game sound, design and ambience stop dead (the music segment has its own cut). */
  hardCuts: number[];
  /** Ambience gain automation (dB) over the shots' beds. */
  ambAuto: [number, number][];
}

const sec = (frames: number): number => frames / FPS;

/** Transition types meeting at each cut boundary. */
function boundaries(cuts: Cut[]): { f: number; types: Map<string, { frames: number; dir?: [number, number] }>; prev: Cut; next: Cut }[] {
  const out = [];
  for (let i = 1; i < cuts.length; i++) {
    const prev = cuts[i - 1], next = cuts[i];
    const types = new Map<string, { frames: number; dir?: [number, number] }>();
    if (prev.out) types.set(`out:${prev.out.type}`, { frames: prev.out.frames ?? 12, dir: prev.out.dir });
    if (next.in) types.set(`in:${next.in.type}`, { frames: next.in.frames ?? 12, dir: next.in.dir });
    out.push({ f: next.at, types, prev, next });
  }
  return out;
}
const has = (t: Map<string, unknown>, type: string): boolean => t.has(`in:${type}`) || t.has(`out:${type}`);

/** Snap a title's appearance back to the beat it belongs to (within one beat). */
const beatOf = (t: Title): number => Math.floor(t.from / BEAT) * BEAT;

export function buildDesign(cuts: Cut[] = CUTS, titles: Title[] = TITLES, game: { f: number; id: string }[] = []): Design {
  const cues: DesignCue[] = [];
  const gameNear = (ids: RegExp, f: number, within: number): boolean => game.some((g) => ids.test(g.id) && Math.abs(g.f - f) <= within);
  const hardCuts = [bar(47)];

  // ---- transitions
  for (const b of boundaries(cuts)) {
    if (hardCuts.includes(b.f)) continue;
    const whip = b.types.get('in:whip') ?? b.types.get('out:whip') ?? b.types.get('in:zoom') ?? b.types.get('out:zoom');
    if (whip) {
      const peak = 0.32, len = 0.62;
      cues.push({ f: b.f, start: b.f - peak * FPS, what: `whoosh (${b.prev.shot} -> ${b.next.shot})`, recipe: whoosh(len, peak, Math.sign(whip.dir?.[0] ?? 1) || 1), gain: 0.9 });
    }
    if (has(b.types, 'flash')) {
      const storm = b.f === bar(28);
      cues.push({ f: b.f, start: b.f, what: storm ? 'crash on the storm flash' : `bloom (flash into ${b.next.shot})`, recipe: storm ? crash() : bloom(), gain: storm ? 0.5 : b.f === bar(56) ? 0.35 : 0.45 });
    }
    if (has(b.types, 'defocus')) {
      const fr = (b.types.get('in:defocus') ?? b.types.get('out:defocus'))!.frames;
      cues.push({ f: b.f, start: b.f - fr * 1.6, what: `reverse swell into the defocus (${b.next.shot})`, recipe: reverse(sec(fr * 1.6)), gain: 0.5 });
    }
    const fadeOut = b.types.get('out:fade');
    if (fadeOut && b.f !== bar(38)) {
      cues.push({ f: b.f, start: b.f - fadeOut.frames, what: `tail (fade out of ${b.prev.shot})`, recipe: tail(2.4), gain: 0.5 });
    }
  }

  // ---- risers into the section downbeats
  cues.push({ f: bar(6), start: bar(5), what: 'riser into dawn (bar 6)', recipe: riser(sec(BAR), 0.55), gain: 1 });
  cues.push({ f: bar(16), start: bar(15), what: 'riser into the farm (bar 16)', recipe: riser(sec(BAR), 0.75), gain: 1 });
  cues.push({ f: bar(28), start: bar(27, 2), what: 'riser into Kettlewick (bar 28)', recipe: riser(sec(2 * BEAT), 0.6), gain: 1 });
  cues.push({ f: bar(38), start: bar(37), what: 'dark reverse swell into the Hollow Stair (bar 38)', recipe: reverse(sec(BAR), true), gain: 0.85 });
  cues.push({ f: bar(48), start: bar(48) - 0.55 * FPS, what: 'breath into the Wardens (bar 48)', recipe: breath(0.55), gain: 0.55 });
  cues.push({ f: bar(47), start: bar(45), what: 'riser under the four accents, cut dead at the end of bar 46', recipe: riser(sec(2 * BAR), 0.85, true), gain: 1 });
  cues.push({ f: bar(58), start: bar(58) - 40, what: 'reverse swell into the title', recipe: reverse(sec(40)), gain: 0.45 });

  // ---- sub-drops on the big title cards
  for (const t of titles) {
    if (t.kind !== 'card' && t.kind !== 'logo') continue;
    const f = beatOf(t);
    cues.push({ f, start: f, what: `sub-drop under "${t.text}"`, recipe: subdrop(), gain: t.kind === 'logo' ? 0.3 : 0.36 });
  }

  // ---- the Hollow Stair's big hits (under the score's frame drum)
  cues.push({ f: bar(38), start: bar(38), what: 'deep boom (bar 38)', recipe: boom(), gain: 0.42 });
  cues.push({ f: 6120, start: 6120, what: 'boss slam boom', recipe: boom(), gain: 0.4 });
  cues.push({ f: 6264, start: 6264, what: 'counter-blow boom', recipe: boom(), gain: 0.4, pitch: 0.9 });

  // ---- the storm's thunder (unless the take recorded its own)
  for (const [f, g, p] of [[3780, 1, 1], [3852, 0.8, 0.86]] as const) {
    if (!gameNear(/^weather\.thunder$/, f, 24)) cues.push({ f, start: f, what: 'thunder', id: 'weather.thunder', gain: g, pitch: p, pan: f === 3780 ? -0.25 : 0.3 });
  }

  // ---- lanterns: the vault relight, the flame, the logo
  if (!gameNear(/^(lantern\.|depths\.waypoint|rite\.)/, 5796, 30)) cues.push({ f: 5796, start: 5796, what: 'vault lantern ignites', id: 'lantern.ignite', gain: 0.9 });
  if (!gameNear(/^rite\.(kindle|relight)$/, 6840, 40)) cues.push({ f: 6840, start: 6840 - 6, what: 'the flame catches (rite.kindle)', id: 'rite.kindle', gain: 0.9 });
  if (!gameNear(/^rite\.(bloom|relight)$/, 6840, 60)) cues.push({ f: 6840, start: 6840, what: 'the glow blooms (rite.bloom)', id: 'rite.bloom', gain: 0.55 });
  cues.push({ f: bar(58), start: bar(58), what: 'the logo bell (bell.shrine)', id: 'bell.shrine', gain: 0.6 });
  cues.push({ f: bar(58), start: bar(58), what: 'logo bloom', recipe: bloom(), gain: 0.35 });

  cues.sort((a, b) => a.start - b.start);

  // ---- beds: the night wind of the cold open (in with the picture's fade from black, out at dawn)
  const beds: DesignBed[] = [{ def: NIGHT_WIND, from: 0, to: bar(6) + 36, gain: 0.6, fadeIn: 150, fadeOut: 60, what: 'night wind (cold open)' }];

  // ---- ambience automation: a little lower in the cold open (near silence), the cave air held down in bar 47 (the
  //      breath), the night beds under the logo kept back
  const ambAuto: [number, number][] = [[0, -6], [bar(6), -6], [bar(6) + 24, 0], [bar(47) - 1, 0], [bar(47), -9], [bar(48) - 12, -9], [bar(48) + 24, 0], [bar(58), 0], [bar(58) + 36, -4], [TOTAL_FRAMES, -4]];

  return { cues, beds, hardCuts, ambAuto };
}
