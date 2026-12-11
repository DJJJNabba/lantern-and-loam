/**
 * Village scenes (src/content/cutscenes/village, owner scenes-b): headless QC.
 * Step vocabulary · actor / spot / map references against the real maps · speaker ids and portrait emotions ·
 * emotes · branch termination and choice defaults · outcomes (items, villagers, flags) · sprites / sfx / music ids ·
 * triggers (bond scenes gated on their villager's bonds) · coverage (20 villagers × 3, five × 5; 5 storylines;
 * ≥ 10 ambient) · running time (45–100 s, vignettes 15–30 s) · every flag the storyline quests wait on is set.
 */
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { MapDef, ObjectDef } from '@/core/schema/world';
import type { QuestDef } from '@/core/schema';
import { makeWorldTestGame } from '@/engine/world/testing';
import type { Step, VillageScene } from '@/content/cutscenes/village/_kit';
import { estimate, walkSteps } from '@/content/cutscenes/village/_lint';

type Mod<T> = Record<string, { default?: T | T[] }>;
const flat = <T>(mods: Mod<T>, skip = (p: string) => p.includes('/_') || p.endsWith('.test.ts')): T[] =>
  Object.entries(mods).filter(([p]) => !skip(p)).flatMap(([, m]) => (Array.isArray(m.default) ? m.default : m.default ? [m.default] : []));

const scenes = flat<VillageScene>(import.meta.glob('/src/content/cutscenes/village/*.ts', { eager: true }) as Mod<VillageScene>);
const maps = flat<MapDef>(import.meta.glob('/src/content/maps/*.ts', { eager: true }) as Mod<MapDef>);
const objects = flat<ObjectDef>(import.meta.glob('/src/content/objects/*.ts', { eager: true }) as Mod<ObjectDef>);
const items = new Set(flat<{ id: string }>(import.meta.glob('/src/content/items/*.ts', { eager: true }) as Mod<{ id: string }>).map((d) => d.id));
const npcs = new Set(flat<{ id: string }>(import.meta.glob('/src/content/npcs/*.ts', { eager: true }) as Mod<{ id: string }>).map((d) => d.id));
const sfxIds = new Set(flat<{ id: string }>(import.meta.glob('/src/content/sfx/*.ts', { eager: true }) as Mod<{ id: string }>).map((d) => d.id));
const musicIds = new Set(flat<{ id: string }>(import.meta.glob('/src/content/music/*.ts', { eager: true }) as Mod<{ id: string }>).map((d) => d.id));
const quests = flat<QuestDef>(import.meta.glob('/src/content/quests/*.ts', { eager: true }) as Mod<QuestDef>);
const storylineQuests = flat<QuestDef>(import.meta.glob('/src/content/quests/storylines.ts', { eager: true }) as Mod<QuestDef>);
const atlas: Set<string> | null = existsSync('public/atlas/manifest.json')
  ? new Set((JSON.parse(readFileSync('public/atlas/manifest.json', 'utf8')) as { sprites: { id: string }[] }).sprites.map((s) => s.id)) : null;

const { world } = makeWorldTestGame({ sample: false, maps: maps.filter((m) => !m.id.startsWith('depths')), objects });
const spotsOf = new Map<string, Map<string, { x: number; y: number }>>();
const mapSpots = (id: string) => {
  if (!spotsOf.has(id)) {
    let m: Map<string, { x: number; y: number }>;
    try { m = new Map(world.map(id).spots.map((s) => [s.name, { x: s.tx * 16 + 8, y: s.ty * 16 + 14 }])); } catch { m = new Map(); }
    spotsOf.set(id, m);
  }
  return spotsOf.get(id)!;
};
const mapOf = (d: VillageScene): string => String(Array.isArray(d.when?.map) ? d.when!.map[0] : d.when?.map ?? '');

const VERBS = new Set(['wait', 'fade', 'letterbox', 'camera', 'actor', 'object', 'move', 'face', 'anim', 'emote', 'say', 'whisper', 'card',
  'set', 'branch', 'label', 'goto', 'together', 'seq', 'sfx', 'music', 'ambience', 'atmosphere', 'fx', 'light', 'travel',
  'give', 'flag', 'friendship', 'quest', 'mail', 'money', 'call', 'commit', 'end']);
const OUTCOMES = new Set(['give', 'flag', 'friendship', 'quest', 'mail', 'money', 'call']);
const EMOTIONS = new Set(['neutral', 'happy', 'sad', 'angry', 'surprised', 'blush']);
const EMOTES = new Set(['happy', 'sad', 'angry', 'love', 'question', 'exclaim', 'sleep', 'music', 'idea']);
const FX = new Set(['dirt', 'soil_dry', 'water', 'splash', 'ripple', 'leaves', 'petals', 'woodchips', 'sawdust', 'stone', 'sparks', 'dust', 'poof',
  'smoke', 'steam', 'ember', 'glow_motes', 'snow_puff', 'mist_puff', 'bubble', 'feathers', 'seeds', 'firefly_burst', 'sparkle', 'stars', 'hearts',
  'notes', 'coins', 'heal', 'hit', 'crit', 'zzz', 'spirit', 'splash_drops', 'spirit_glow', 'firefly_glow']);
const LOOKS = new Set(['dusk', 'night', 'hush', 'dawn', 'still', 'memory']);
/** Flags these scenes may set (documented in README.md). */
// fix-story: `romance.lune.h10` (the shared unmasking also counts as Lune's 10-bond moment) and `oriel.told_1188`
// (Oriel 6 tells the vote: his 1188 lines wait for it)
/** Optional art the stage skips when missing (fix-polish may add it): unmasked Corra. */
const OPTIONAL_ART = new Set(['char.sable.unmasked']);
const SCENE_FLAGS = new Set(['story.corra.letter', 'story.corra.unmasked', 'romance.lune.h10', 'oriel.told_1188']);
const FIVE = ['posy', 'garrick', 'oriel', 'yew', 'sable'];
const TWENTY = ['oriel', 'posy', 'hale', 'odessa', 'pim', 'juno', 'fen', 'yew', 'berto', 'hollis', 'maren', 'linnet', 'garrick', 'sable', 'bram', 'nessa', 'anselm', 'thessaly', 'ysolde', 'stellan'];

function targets(s: Record<string, unknown>): unknown[] {
  const out: unknown[] = [];
  if (s.do === 'fade') return out;
  for (const k of ['at', 'to', 'toward', 'pan']) if (s[k] !== undefined) out.push(s[k]);
  if (Array.isArray(s.path)) out.push(...s.path);
  return out;
}
function condSpots(c: unknown, out: string[] = []): string[] {
  if (!c || typeof c !== 'object') return out;
  const o = c as Record<string, unknown>;
  const cu = o.custom as { id?: string; args?: { spot?: string } } | undefined;
  if (cu?.id === 'scenes.near' && cu.args?.spot) out.push(cu.args.spot);
  for (const k of ['all', 'any']) for (const x of (o[k] as unknown[]) ?? []) condSpots(x, out);
  if (o.not) condSpots(o.not, out);
  return out;
}
function condHearts(c: unknown, out: { npc: string; min: number }[] = []): { npc: string; min: number }[] {
  if (!c || typeof c !== 'object') return out;
  const o = c as Record<string, unknown>;
  const ht = o.hearts as { npc?: string; min?: number } | undefined;
  if (ht?.npc) out.push({ npc: ht.npc, min: ht.min ?? 0 });
  for (const k of ['all', 'any']) for (const x of (o[k] as unknown[]) ?? []) condHearts(x, out);
  return out;
}
function condFlags(c: unknown, out: string[] = []): string[] {
  if (!c || typeof c !== 'object') return out;
  const o = c as Record<string, unknown>;
  if (o.flag) out.push(...(Array.isArray(o.flag) ? o.flag : [o.flag]) as string[]);
  for (const k of ['all', 'any']) for (const x of (o[k] as unknown[]) ?? []) condFlags(x, out);
  if (o.not) condFlags(o.not, out);
  return out;
}

describe('village scenes', () => {
  it('loads a full set with unique ids', () => {
    const ids = scenes.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id.startsWith('village.')).toBe(true);
  });

  it('covers the twenty villagers (three each; five for the lantern-story five), five storylines, ten+ vignettes', () => {
    for (const npc of TWENTY) {
      const mine = scenes.filter((d) => d.kind === 'bond' && d.npc === npc);
      expect(mine.length, npc).toBe(FIVE.includes(npc) ? 5 : 3);
      if (!FIVE.includes(npc)) expect(mine.map((d) => d.bonds).sort(), npc).toEqual([3, 6, 9]);
    }
    for (const line of ['school', 'bell', 'ledger', 'ferry', 'mist']) {
      const n = scenes.filter((d) => d.kind === 'story' && d.id.startsWith(`village.story.${line}.`)).length;
      expect(n, line).toBeGreaterThanOrEqual(line === 'mist' ? 3 : 2);
      expect(n, line).toBeLessThanOrEqual(4);
    }
    expect(scenes.filter((d) => d.kind === 'ambient').length).toBeGreaterThanOrEqual(10);
  });

  it('uses only the step vocabulary, known actors, spots on its own map, and terminating branches', () => {
    const bad: string[] = [];
    for (const d of scenes) {
      const map = mapOf(d);
      const spots = mapSpots(map);
      if (!spots.size) bad.push(`${d.id}: map ${map} has no spots / does not exist`);
      for (const s of condSpots(d.when?.cond)) if (!spots.has(s)) bad.push(`${d.id}: trigger spot ${s} not on ${map}`);
      const actors = new Set<string>();
      walkSteps(d.steps as Step[], (s) => {
        if (!VERBS.has(s.do)) bad.push(`${d.id}: unknown verb ${s.do}`);
        if (s.do === 'goto' || s.do === 'label') bad.push(`${d.id}: labels/goto not used in village scenes`);
        if (s.do === 'branch' && (typeof s.then === 'string' || typeof s.else === 'string')) bad.push(`${d.id}: branch to a label`);
        if (s.do === 'actor' && !actors.has(String(s.id)) && !s.npc && !s.player && !s.sheet) bad.push(`${d.id}: actor ${String(s.id)} used before spawn`);
        if (s.do === 'actor') actors.add(String(s.id));
        for (const k of ['actor']) if (s[k] !== undefined && s.do !== 'actor' && !actors.has(String(s[k]))) bad.push(`${d.id}: ${s.do} on unknown actor ${String(s[k])}`);
        for (const t of targets(s)) {
          if (typeof t === 'string') { if (t !== 'player' && !actors.has(t) && !spots.has(t.replace(/^spot:/, ''))) bad.push(`${d.id}: target ${t}`); continue; }
          const o = t as { spot?: string; actor?: string };
          if (o?.spot && !spots.has(o.spot) && !(s.do === 'travel')) bad.push(`${d.id}: spot ${o.spot} not on ${map}`);
          if (o?.actor && !actors.has(o.actor)) bad.push(`${d.id}: target actor ${o.actor}`);
        }
        if (s.do === 'travel' && !mapSpots(String(s.map)).has(String(s.spot))) bad.push(`${d.id}: travel spot ${String(s.spot)}`);
        if (s.do === 'say' && Array.isArray(s.choices)) {
          const n = (s.choices as string[]).length;
          if (n < 2 || n > 4) bad.push(`${d.id}: ${n} choices`);
          if (!(Number(s.default ?? 0) >= 0 && Number(s.default ?? 0) < n)) bad.push(`${d.id}: choice default out of range`);
        }
      });
    }
    expect(bad).toEqual([]);
  });

  it('speaks with real villagers, real portrait emotions, real emotes, and non-empty pages', () => {
    const bad: string[] = [];
    for (const d of scenes) walkSteps(d.steps as Step[], (s) => {
      if (s.do === 'say') {
        if (s.npc !== undefined && !npcs.has(String(s.npc))) bad.push(`${d.id}: speaker ${String(s.npc)}`);
        if (s.npc === undefined && typeof s.speaker !== 'string') bad.push(`${d.id}: say without speaker`);
        if (s.emotion !== undefined && !EMOTIONS.has(String(s.emotion))) bad.push(`${d.id}: emotion ${String(s.emotion)}`);
        if (s.npc === 'yew' && s.emotion === 'angry') bad.push(`${d.id}: Yew has no angry portrait`);
        const pages = Array.isArray(s.text) ? s.text as string[] : [String(s.text ?? '')];
        for (const p of pages) {
          if (!p.trim()) bad.push(`${d.id}: empty page`);
          for (const m of p.matchAll(/\{e:([a-z]+)\}/g)) if (!EMOTIONS.has(m[1])) bad.push(`${d.id}: inline emotion ${m[1]}`);
          if (p.length > 320) bad.push(`${d.id}: page too long (${p.length})`);
        }
      }
      if (s.do === 'emote' && !EMOTES.has(String(s.emote))) bad.push(`${d.id}: emote ${String(s.emote)}`);
      if (s.do === 'actor' && typeof s.npc === 'string' && !npcs.has(s.npc)) bad.push(`${d.id}: actor npc ${s.npc}`);
    });
    expect(bad).toEqual([]);
  });

  it('references real sprites, sfx, music, fx presets and looks', () => {
    const bad: string[] = [];
    for (const d of scenes) walkSteps(d.steps as Step[], (s) => {
      if (s.do === 'actor' && typeof s.sheet === 'string' && atlas && !atlas.has(s.sheet) && !OPTIONAL_ART.has(s.sheet)) bad.push(`${d.id}: sheet ${s.sheet}`);
      if (s.do === 'sfx') for (const id of (Array.isArray(s.id) ? s.id : [s.id]) as string[]) if (sfxIds.size && !sfxIds.has(id)) bad.push(`${d.id}: sfx ${id}`);
      if (s.do === 'music' && s.id !== null && musicIds.size && !musicIds.has(String(s.id))) bad.push(`${d.id}: music ${String(s.id)}`);
      if (s.do === 'fx' && !FX.has(String(s.preset))) bad.push(`${d.id}: fx ${String(s.preset)}`);
      if (s.do === 'atmosphere' && s.preset !== undefined && !LOOKS.has(String(s.preset))) bad.push(`${d.id}: look ${String(s.preset)}`);
    });
    expect(bad).toEqual([]);
  });

  it('commits only through outcome steps, with real items and villagers and documented flags; vignettes commit nothing', () => {
    const bad: string[] = [];
    for (const d of scenes) walkSteps(d.steps as Step[], (s) => {
      if (!OUTCOMES.has(s.do)) return;
      if (d.kind === 'ambient') bad.push(`${d.id}: vignette has outcome ${s.do}`);
      if (s.do === 'give' && !items.has(String(s.item))) bad.push(`${d.id}: item ${String(s.item)}`);
      if (s.do === 'friendship' && (!npcs.has(String(s.npc)) || !(Number(s.points) > 0 && Number(s.points) <= 150))) bad.push(`${d.id}: friendship ${String(s.npc)} ${String(s.points)}`);
      if (s.do === 'flag' && !SCENE_FLAGS.has(String(s.flag))) bad.push(`${d.id}: undocumented flag ${String(s.flag)}`);
      // `call npc.talked` = the scene IS the conversation (completes quest talk objectives; fix-story)
      if (s.do === 'call' && s.id === 'npc.talked' && d.kind !== 'ambient' && npcs.has(String((s.args as { npc?: string } | undefined)?.npc))) return;
      if (['mail', 'money', 'quest', 'call'].includes(s.do)) bad.push(`${d.id}: unexpected outcome ${s.do}`);
    });
    expect(bad).toEqual([]);
  });

  it('triggers sensibly: real map, valid hours, bond scenes gated on their villager, vignettes repeatable', () => {
    const bad: string[] = [];
    for (const d of scenes) {
      const w = d.when;
      if (!w?.map) { bad.push(`${d.id}: no trigger map`); continue; }
      if (w.time && !(w.time[0] >= 300 && w.time[1] <= 1560 && w.time[0] < w.time[1])) bad.push(`${d.id}: time ${w.time.join('-')}`);
      if (d.kind === 'bond') {
        const hs = condHearts(w.cond);
        const own = hs.find((x) => x.npc === d.npc);
        const questGated = JSON.stringify(w.cond).includes('"quest"');
        if (!own && !questGated) bad.push(`${d.id}: not gated on ${d.npc}'s bonds`);
        if (own && own.min > (d.bonds ?? 0)) bad.push(`${d.id}: gated above its bond level`);
        if (w.once === false) bad.push(`${d.id}: bond scene must be once`);
      }
      if (d.kind === 'ambient' && (w.once !== false || !JSON.stringify(w.cond).includes('scenes.rest'))) bad.push(`${d.id}: vignette must repeat weekly`);
    }
    expect(bad).toEqual([]);
  });

  it('runs 45–100 s (vignettes 15–30 s) by a reader\'s estimate', () => {
    const bad: string[] = [];
    for (const d of scenes) {
      const spots = mapSpots(mapOf(d));
      const t = estimate(d.steps as Step[], (n) => spots.get(n) ?? null);
      const [lo, hi] = d.kind === 'ambient' ? [15, 30] : [45, 100];
      if (t < lo || t > hi) bad.push(`${d.id}: ~${t.toFixed(0)} s`);
    }
    expect(bad).toEqual([]);
  });

  it('every flag a storyline quest waits on is set by a scene, a quest reward, or the rites system', () => {
    const setByQuests = new Set(quests.flatMap((q) => (q.rewards ?? []).filter((r) => r.type === 'flag').map((r) => (r as { flag: string }).flag)));
    const setByScenes = new Set<string>();
    for (const d of scenes) walkSteps(d.steps as Step[], (s) => { if (s.do === 'flag') setByScenes.add(String(s.flag)); });
    const waited = new Set<string>();
    for (const q of storylineQuests) {
      condFlags(q.start).forEach((f) => waited.add(f));
      for (const o of q.objectives) if (o.type === 'flag') waited.add((o as { flag: string }).flag);
    }
    const unset = [...waited].filter((f) => !setByScenes.has(f) && !setByQuests.has(f) && !/^(rite|lantern|cloudgate)\./.test(f));
    expect(unset).toEqual([]);
    // the dialogue writers' flags (sable.ts / yew.ts) are set by Sable's scenes
    expect(setByScenes.has('story.corra.letter') && setByScenes.has('story.corra.unmasked')).toBe(true);
  });
});
