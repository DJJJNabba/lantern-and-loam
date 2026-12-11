/**
 * Sound direction: ambience layers and music chosen from map / time / season / weather, plus the music layers
 * `night`, `rain`, `lanterns_lit`. Pure choice functions (tested in sound.test.ts) + a small driver that only talks
 * to the audio service when the choice changes. Every id is checked against the content registries, so missing
 * tracks degrade. The driver sets the BASE track; cutscenes, festivals, bosses and letters push overrides on top
 * (`audioExt(game).pushMusic`), so nobody fights the director. Owner: audio-wiring.
 *
 * The score (see src/content/music/README.md): season day tracks; `dawn` 06:00-07:30 on clear/misty mornings;
 * `dusk` for the lantern-lighting hour; `night`; standalone `rain` on rainy farm days (place tracks keep their rain
 * layer instead); `village` in Kettlewick by day; `forest` `lake` `pasture` `springs` `pass` by place; interiors by
 * MapDef.music or by id pattern; `depths_*` by biome. Outdoors every track plays one pass then rests 30-90 s.
 */
import type { Game } from '@/core/game';
import type { MapDef } from '@/core/schema/world';
import type { IMap } from '@/core/world';
import { TILE, type Season } from '@/core/types';
import { audioExt } from '@/engine/audio';
import { kernelOf } from '@/kernel';
import { dayHour } from './keyframes';
import { clamp, smoothstep } from './math';
import { SEASON_GRADES } from './season';
import type { WeatherWeights } from './weather';

export interface SoundCtx {
  hour: number;
  season: Season;
  weights: WeatherWeights;
  kind: MapDef['kind'];
  sky: boolean;
  /** MapDef.music / MapDef.ambience. */
  mapMusic?: string;
  mapAmbience?: readonly string[];
  /** Extra layers from zones around the listener (`zone.props.ambience`). */
  zoneAmbience?: Readonly<Record<string, number>>;
  /** 0..1 how close the listener is to open water. */
  water: number;
  darkness: number;
  /** (enriched by the driver) current map id, e.g. 'kettlewick', 'int.teahouse', 'depths:12'. */
  mapId?: string;
  /** Depths biome id of the current floor ('root_cellars' ...). */
  biome?: string;
  /** Villagers on the current map (place murmurs). */
  villagers?: number;
  /** A festival is running on this map right now. */
  festival?: boolean;
}

export type DayPhase = 'dawn' | 'day' | 'dusk' | 'night';

/** Time of day as the score sees it. Dusk = the lantern-lighting hour (earlier in winter, later in summer). */
export function dayPhase(hour: number, season: Season, w: WeatherWeights): DayPhase {
  const h = dayHour(hour);
  const shift = SEASON_GRADES[season]?.eveningShift ?? 0;
  const duskAt = 19.0 - shift, nightAt = 20.5 - shift;
  if (h >= nightAt || h < 6) return 'night';
  if (h >= duskAt) return 'dusk';
  const fair = (w.clear ?? 0) + (w.mist ?? 0) + (w.cloudy ?? 0) * 0.5;
  if (h < 7.5 && fair > 0.5) return 'dawn';
  return 'day';
}

/** Outdoor maps with their own day track (they keep it in the rain, using its `rain` layer). */
export const PLACE_MUSIC: Readonly<Record<string, string>> = {
  kettlewick: 'village',
  cedarhush: 'forest', whisperstalk: 'forest', spirit_glade: 'forest', hollow_stair: 'forest',
  mirror_tarn: 'lake',
  high_pasture: 'pasture',
  steamrest: 'springs',
  cloudgate: 'pass', shrine_ruins: 'pass',
};

/** Interior track by map id pattern when a MapDef names no `music` (first match wins). */
export const INTERIOR_MUSIC: readonly [RegExp, string][] = [
  [/teahouse|tea_room/, 'teahouse'],
  [/\binn\b|int\.inn/, 'inn'],
  [/archive|library/, 'archive'],
  [/school/, 'school'],
  [/elder_hall|\bhall\b/, 'hall'],
  [/shrine/, 'shrine'],
  [/lodge/, 'lodge'],
  [/smithy|forge|carpenter|apothecary|pantry|fishmonger|shop|store|market/, 'shop'],
  [/ferry/, 'lake'],
  [/pasture_hut/, 'pasture'],
  [/ranger/, 'forest'],
  [/lamp_loft/, 'dusk'],
];

/** Depths biome -> ambience family suffix (`cave.<fam>`) and monster voice family (`monster.<fam>.*`). */
export const BIOME_FAMILY: Readonly<Record<string, { cave: string; monster: string }>> = {
  root_cellars: { cave: 'earthy', monster: 'earthy' },
  drip_galleries: { cave: 'wet', monster: 'wet' },
  lantern_vaults: { cave: 'stone', monster: 'lantern' },
  mistglass_seams: { cave: 'crystal', monster: 'crystal' },
  ember_roots: { cave: 'ember', monster: 'ember' },
  sleeping_deep: { cave: 'deep', monster: 'dream' },
};

const HIGH_MAPS = new Set(['high_pasture', 'cloudgate', 'shrine_ruins']);
const FOREST_MAPS = new Set(['cedarhush', 'whisperstalk', 'spirit_glade', 'hollow_stair']);
/** Outdoors: one pass, then 30-90 s of ambience only. */
export const OUTDOOR_REST = { min: 30, max: 90 } as const;
const CAVE_REST = { min: 15, max: 40 } as const;

/** Ambience layer gains (before specialising / filtering to ids that exist). */
export function chooseAmbience(c: SoundCtx): Record<string, number> {
  const out: Record<string, number> = {};
  const add = (id: string, v: number) => { if (v > 0.02) out[id] = Math.max(out[id] ?? 0, clamp(v)); };
  const w = c.weights;
  const wet = clamp(w.rain + w.storm);
  const h = dayHour(c.hour);
  const day = smoothstep(5.6, 6.6, h) * (1 - smoothstep(18.8, 19.8, h));
  const dawn = smoothstep(5.6, 6.3, h) * (1 - smoothstep(7.5, 9, h));
  const night = smoothstep(19.5, 20.5, h);
  const map = c.mapId ?? '';

  if (c.kind === 'cave') {
    add('cave.drips', c.biome ? 0.35 : 0.8);
    const fam = c.biome ? BIOME_FAMILY[c.biome]?.cave : undefined;
    if (fam) add(`cave.${fam}`, 0.85);
  } else if (!c.sky || c.kind === 'indoor') {
    // Weather through the walls: the roof patter carries rain indoors; wind only in storms.
    add('rain.roof', w.rain * 0.75 + w.storm * 0.9);
    add('rain.light', w.storm * 0.15);
    add('wind', w.storm * 0.2 + w.wind * 0.12);
    add('night.hush', night * 0.3);
    // Place murmurs grow with the people in the room.
    const people = c.villagers ?? 0;
    const murmur = people <= 0 ? 0.12 : Math.min(1, 0.45 + people * 0.14);
    if (/teahouse/.test(map)) add('teahouse', murmur);
    if (/\binn\b|int\.inn/.test(map)) add('inn', murmur);
    if (/smithy|forge/.test(map)) add('forge', 0.55);
  } else {
    const winter = c.season === 'winter';
    const forest = FOREST_MAPS.has(map);
    const high = HIGH_MAPS.has(map);
    add('birds', day * (winter ? 0.3 : 0.75 + 0.25 * dawn) * clamp(1 - wet * 0.9 - w.snow * 0.4 - w.mist * 0.3) * (high ? 0.6 : 1));
    add('crickets', night * (winter ? 0 : c.season === 'summer' ? 0.95 : c.season === 'autumn' ? 0.8 : 0.55) * clamp(1 - wet * 0.8));
    add(forest ? 'night.owl' : 'night.hush', night * 0.6);
    add('frogs', night * Math.max(c.water, map === 'paddies' ? 0.8 : 0) * (c.season === 'spring' || c.season === 'summer' ? 0.8 : 0) * clamp(1 - w.storm));
    // Summer: cicadas through the hot afternoon, fireflies at dusk.
    if (c.season === 'summer') {
      add('cicadas', smoothstep(11, 13, h) * (1 - smoothstep(17.5, 19, h)) * clamp(1 - wet - w.mist) * 0.55);
      add('fireflies', smoothstep(19.2, 20.2, h) * (1 - smoothstep(23, 24.5, h)) * clamp(1 - wet) * 0.6);
    }
    // Wind by weather and altitude.
    const wind = 0.12 + w.wind * 0.75 + w.storm * 0.7 + w.snow * 0.3 + w.cloudy * 0.15 + w.rain * 0.2 + (high ? 0.25 : 0);
    add('wind', wind);
    add('rain.light', w.rain * 0.85 + w.storm * 0.35);
    add('rain.heavy', w.storm * 0.95);
    // Water beds near water, by kind of water.
    if (map === 'mirror_tarn') add('lake', 0.35 + c.water * 0.6);
    else if (map === 'steamrest') add('hotspring', 0.3 + c.water * 0.6);
    else add('stream', c.water * 0.85);
    // Places.
    if (map === 'paddies') add('paddies', (day + night * 0.6) * 0.6 * clamp(1 - w.storm));
    if (map === 'high_pasture') add('pasture', day * 0.7);
    if (map === 'kettlewick') add('chimes', 0.18 + w.wind * 0.35);
    if (map === 'cedarhush' || map === 'whisperstalk') add('bamboo', day * 0.3 + w.wind * 0.3);
    if (c.festival) add('festival', 0.75);
  }
  for (const id of c.mapAmbience ?? []) add(id, 0.8);
  for (const [id, v] of Object.entries(c.zoneAmbience ?? {})) add(id, v);
  return out;
}

/**
 * Swap generic layer ids for their specific versions when those exist: `birds` -> `birds.<season>`, `wind` ->
 * `wind.gentle|wind.strong` by strength. `has` tells whether an ambience id exists.
 */
export function specialiseAmbience(amb: Record<string, number>, c: SoundCtx, has: (id: string) => boolean): Record<string, number> {
  const out: Record<string, number> = {};
  const put = (id: string, v: number) => { out[id] = Math.max(out[id] ?? 0, v); };
  for (const [id, v] of Object.entries(amb)) {
    if (id === 'birds' && has(`birds.${c.season}`)) { put(`birds.${c.season}`, v); continue; }
    if (id === 'wind') {
      if (v < 0.3 && has('wind.gentle')) { put('wind.gentle', Math.min(1, v * 2)); continue; }
      if (v > 0.75 && has('wind.strong')) { put('wind.strong', v); put('wind', v * 0.4); continue; }
    }
    put(id, v);
  }
  return out;
}

export interface MusicChoice {
  /** Ordered candidates; the first id that exists plays. Empty = silence. */
  ids: string[];
  /** Silence between passes (outdoors), or null for continuous play. */
  rest: { min: number; max: number } | null;
}

/** The base track for this place and moment. */
export function chooseMusic(c: SoundCtx): MusicChoice {
  const map = c.mapId ?? '';
  const phase = dayPhase(c.hour, c.season, c.weights);
  const rainy = c.weights.rain + c.weights.storm > 0.5;
  const outdoorTime = (dayTrack: string[]): string[] => {
    if (phase === 'night') return ['night', `${c.season}.night`];
    if (phase === 'dusk') return ['dusk', 'night'];
    if (phase === 'dawn') return ['dawn', ...dayTrack];
    return dayTrack;
  };
  if (c.kind === 'cave' || map.startsWith('depths')) {
    return { ids: [c.mapMusic, c.biome ? BIOME_MUSIC[c.biome] : undefined, 'depths_cellars'].filter((x): x is string => !!x), rest: CAVE_REST };
  }
  const indoor = !c.sky || c.kind === 'indoor';
  if (indoor) {
    const pat = c.mapMusic ?? INTERIOR_MUSIC.find(([re]) => re.test(map))?.[1];
    if (pat) return { ids: [pat], rest: null };
    // homes and farm buildings: the outdoor score carries on inside, without the gaps
    return { ids: outdoorTime(rainy ? ['rain', `${c.season}.day`] : [`${c.season}.day`, 'spring.day']), rest: null };
  }
  const place = c.mapMusic ?? PLACE_MUSIC[map];
  if (place) return { ids: outdoorTime([place, `${c.season}.day`]), rest: OUTDOOR_REST };
  return { ids: outdoorTime(rainy && c.season !== 'winter' ? ['rain', `${c.season}.day`] : [`${c.season}.day`, 'spring.day']), rest: OUTDOOR_REST };
}

const BIOME_MUSIC: Readonly<Record<string, string>> = {
  root_cellars: 'depths_cellars', drip_galleries: 'depths_galleries', lantern_vaults: 'depths_vaults',
  mistglass_seams: 'depths_seams', ember_roots: 'depths_embers', sleeping_deep: 'depths_deep',
};

/** (legacy) Ordered music candidates without place/phase direction. Kept for older callers/tests. */
export function musicCandidates(c: SoundCtx): string[] {
  if (c.mapMusic) return [c.mapMusic];
  const h = dayHour(c.hour);
  const isNight = h >= 19.75 || h < 5.5;
  if (c.kind === 'cave') return ['depths.1', 'depths', 'night'];
  if (isNight) return ['night', `${c.season}.night`];
  return [`${c.season}.day`, 'village', 'spring.day'];
}

/** Music layer levels. `lanterns_lit` comes up as the lamps do (darkness > .5). */
export function musicLayers(c: SoundCtx): Record<string, number> {
  const h = dayHour(c.hour);
  return {
    night: h >= 19.5 || h < 5.5 ? 1 : 0,
    rain: c.weights.rain + c.weights.storm > 0.5 ? 1 : 0,
    lanterns_lit: c.darkness > 0.5 ? 1 : 0,
  };
}

/** 0..1 water proximity around a world point (cheap: 13 samples on two rings). */
export function waterNear(map: IMap | undefined, x: number, y: number): number {
  if (!map) return 0;
  const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
  let near = 0, far = 0;
  const probe = (dx: number, dy: number) => { try { return map.isWater(tx + dx, ty + dy); } catch { return false; } };
  if (probe(0, 0)) return 1;
  for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if (probe(dx, dy)) near++;
  for (const [dx, dy] of [[5, 0], [-5, 0], [0, 5], [0, -5], [4, 4], [-4, 4], [4, -4], [-4, -4]]) if (probe(dx, dy)) far++;
  return clamp(near * 0.3 + far * 0.1);
}

/** Floor number of a Depths map id ('depths:12' -> 12), else 0. */
export const floorOfMap = (id: string): number => { const m = /^depths:(\d+)$/.exec(id); return m ? Number(m[1]) : 0; };

/** Is a festival running on `mapId` right now (from the content calendar; works on every client)? */
export function festivalHere(game: Game, mapId: string): boolean {
  try {
    const clk = game.clock;
    const list = game.content.festivals?.all?.() ?? [];
    const min = Math.round(clk.hour * 60);
    return list.some((f) => f.map === mapId && f.season === clk.date.season && f.day === clk.date.day && min >= f.hours[0] && min < f.hours[1]);
  } catch { return false; }
}

/** Talks to game.audio only when choices change (and filters ids to registered content). */
export class SoundDirector {
  private lastAmb = '';
  private lastMusic: string | null | undefined = undefined;
  private lastRest = '';
  private lastLayers = '';
  private pending = '';
  private timer = 0;
  private extraTimer = 0;
  private extra: Pick<SoundCtx, 'mapId' | 'biome' | 'villagers' | 'festival'> = {};

  /** Fill the ctx fields the provider does not know (map id, biome, villagers, festival). Cheap; refreshed every 2 s. */
  private enrich(game: Game, c: SoundCtx, dt: number): SoundCtx {
    this.extraTimer -= dt;
    let map: IMap | undefined;
    try { map = (game as Partial<Game>).world?.current; } catch { /* no world */ }
    if (this.extraTimer <= 0 || !this.extra.mapId || (map?.id ?? '') !== this.extra.mapId) {
      this.extraTimer = 2;
      const mapId = map?.id ?? '';
      let biome: string | undefined;
      const floor = floorOfMap(mapId);
      if (floor) biome = game.content.biomes?.all?.().find((b) => floor >= b.floors[0] && floor <= b.floors[1])?.id;
      let villagers = 0;
      try { for (const e of map?.entities ?? []) if (e.kind === 'npc') villagers++; } catch { /* */ }
      this.extra = { mapId, biome, villagers, festival: mapId ? festivalHere(game, mapId) : false };
    }
    // The provider's input is refreshed by the draw pass, which can be skipped for a while (day summary): read the
    // clock live so the morning hand-off never sees last night's hour (qa-feel: `dusk` started at 06:00).
    let hour = c.hour, season = c.season;
    try { const clk = game.clock; if (Number.isFinite(clk.hour)) { hour = clk.hour; season = clk.season; } } catch { /* no clock */ }
    return { ...c, ...this.extra, hour, season, mapId: c.mapId ?? this.extra.mapId };
  }

  update(dt: number, game: Game, c0: SoundCtx, force = false): void {
    this.timer -= dt;
    if (this.timer > 0 && !force) return;
    const step = 0.5 - Math.min(0, this.timer);
    this.timer = 0.5;
    const audio = (game as Partial<Game>).audio;
    if (!audio) return;
    // Only direct while a session is playing: after quit-to-title the title screen owns the music.
    try {
      const st = kernelOf(game)?.session?.state;
      if (st && st !== 'playing') { if (this.lastMusic !== undefined) this.reset(); return; }
    } catch { /* no session info: direct anyway */ }
    const c = this.enrich(game, c0, step);
    const content = game.content;

    const amb = specialiseAmbience(chooseAmbience(c), c, (id) => content.ambience.has(id));
    const filtered: Record<string, number> = {};
    // between outdoor music passes the world steps forward a little (birds, wind, water) so the gap reads as a
    // breath, not a dropout (fix-polish: one-pass gaps felt like the music had broken)
    let lift = 1;
    try { if (audioExt(game)?.resting) lift = 1.18; } catch { /* optional */ }
    for (const [id, v] of Object.entries(amb)) if (content.ambience.has(id)) filtered[id] = Math.round(Math.min(1, v * lift) * 20) / 20;
    const ambKey = JSON.stringify(filtered);
    if (ambKey !== this.lastAmb) { this.lastAmb = ambKey; try { audio.ambience(filtered, { fade: 3 }); } catch { /* audio optional */ } }

    const choice = chooseMusic(c);
    const music = choice.ids.find((id) => content.music.has(id)) ?? null;
    const restKey = choice.rest ? `${choice.rest.min}-${choice.rest.max}` : '';
    // A change must hold for two ticks (~0.5 s) before it is applied: a one-tick glimpse of a stale moment (warps,
    // the morning clock jump) never starts a track.
    const want = `${music}|${restKey}`;
    const changed = music !== this.lastMusic || restKey !== this.lastRest;
    if (changed && this.lastMusic !== undefined && !force && want !== this.pending) { this.pending = want; }
    else if (changed) {
      this.pending = '';
      // No candidate exists: keep whatever is playing (unless we chose something before).
      if (music || this.lastMusic) {
        const ext = audioExt(game);
        try {
          if (ext) ext.music(music, { fade: 4, rest: choice.rest });
          else audio.music(music, { fade: 4 });
        } catch { /* audio optional */ }
      }
      this.lastMusic = music;
      this.lastRest = restKey;
    } else this.pending = '';

    const layers = musicLayers(c);
    const lk = `${layers.night}${layers.rain}${layers.lanterns_lit}`;
    if (lk !== this.lastLayers) { this.lastLayers = lk; try { audio.layers?.(layers, { fade: 6 }); } catch { /* optional */ } }
  }

  reset(): void { this.pending = ''; this.lastAmb = ''; this.lastMusic = undefined; this.lastRest = ''; this.lastLayers = ''; this.timer = 0; this.extraTimer = 0; this.extra = {}; }
}
