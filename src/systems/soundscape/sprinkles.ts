/**
 * World sprinkles: occasional one-shot calls that make places breathe (a songbird in the hedge, the heron at the
 * tarn, an owl in Cedarhush, frogs at night, hot-spring bubbles, spirit motes, cave drips, Tobin's porch chimes ...).
 * Pure choice (`sprinkleRules` + `pickSprinkle`, tested) + positions around the listener. Local only, every client.
 */
import type { Season } from '@/core/types';

export interface SprinkleCtx {
  mapId: string;
  outdoor: boolean;
  cave: boolean;
  hour: number;
  season: Season;
  /** rain + storm weight 0..1 */
  wet: number;
  wind: number;
  /** 0..1 water near the listener */
  water: number;
  /** Depths biome id, if any. */
  biome?: string;
}

export interface SprinkleRule {
  id: string;
  /** Mean seconds between calls when the rule applies. */
  every: number;
  /** Distance band from the listener (px). */
  near: number; far: number;
  volume: number;
  when(c: SprinkleCtx): boolean;
}

const day = (h: number) => h >= 6 && h < 19;
const nightH = (h: number) => h >= 20.5 || h < 5;
const forest = (m: string) => /cedarhush|whisperstalk|spirit_glade|hollow_stair/.test(m);

export const SPRINKLES: readonly SprinkleRule[] = [
  { id: 'bird.song', every: 14, near: 60, far: 170, volume: 0.55, when: (c) => c.outdoor && day(c.hour) && c.season !== 'winter' && c.wet < 0.3 },
  { id: 'bird.song.2', every: 22, near: 70, far: 190, volume: 0.5, when: (c) => c.outdoor && day(c.hour) && c.season !== 'winter' && c.wet < 0.3 && c.hour < 11 },
  { id: 'bird.heron', every: 55, near: 90, far: 200, volume: 0.6, when: (c) => c.outdoor && day(c.hour) && c.water > 0.25 && c.season !== 'winter' },
  { id: 'bird.owl', every: 35, near: 120, far: 240, volume: 0.6, when: (c) => c.outdoor && nightH(c.hour) && (forest(c.mapId) || c.mapId === 'farm') && c.wet < 0.5 },
  { id: 'insect.cicada', every: 26, near: 70, far: 180, volume: 0.45, when: (c) => c.outdoor && c.season === 'summer' && c.hour >= 12 && c.hour < 18 && c.wet < 0.2 },
  { id: 'insect.firefly', every: 9, near: 30, far: 110, volume: 0.35, when: (c) => c.outdoor && c.season === 'summer' && (c.hour >= 19.5 || c.hour < 1) && c.wet < 0.2 },
  { id: 'animal.frog', every: 12, near: 50, far: 160, volume: 0.5, when: (c) => c.outdoor && nightH(c.hour) && (c.water > 0.2 || c.mapId === 'paddies') && (c.season === 'spring' || c.season === 'summer') },
  { id: 'hotspring.bubble', every: 4, near: 30, far: 130, volume: 0.5, when: (c) => c.mapId === 'steamrest' && c.water > 0.15 },
  { id: 'ferry.creak', every: 30, near: 80, far: 200, volume: 0.5, when: (c) => c.mapId === 'mirror_tarn' && c.water > 0.3 },
  { id: 'spirit.mote', every: 7, near: 30, far: 120, volume: 0.4, when: (c) => c.mapId === 'spirit_glade' || (forest(c.mapId) && nightH(c.hour) && c.wet < 0.3 && c.season === 'autumn') },
  { id: 'hazard.drip', every: 6, near: 40, far: 170, volume: 0.5, when: (c) => c.cave && (c.biome === 'drip_galleries' || c.biome === 'root_cellars' || !c.biome) },
  { id: 'chimes.tobin', every: 50, near: 90, far: 200, volume: 0.45, when: (c) => c.mapId === 'kettlewick' && c.wind > 0.35 },
  { id: 'well.winch', every: 70, near: 90, far: 200, volume: 0.4, when: (c) => c.mapId === 'kettlewick' && c.hour >= 6.5 && c.hour < 9.5 },
  { id: 'crow.flee', every: 75, near: 90, far: 200, volume: 0.45, when: (c) => c.mapId === 'farm' && day(c.hour) && c.season !== 'winter' && c.wet < 0.4 },
];

/**
 * Which rules fire in a step of `dt` seconds: each applicable rule is a Poisson process with mean `every`.
 * `rand` is injectable for tests.
 */
export function pickSprinkle(c: SprinkleCtx, dt: number, rand: () => number = Math.random): SprinkleRule[] {
  const out: SprinkleRule[] = [];
  for (const r of SPRINKLES) if (r.when(c) && rand() < dt / r.every) out.push(r);
  return out;
}

/** A point `near..far` px from the listener in a random direction. */
export function aroundListener(x: number, y: number, near: number, far: number, rand: () => number = Math.random): { x: number; y: number } {
  const a = rand() * Math.PI * 2, d = near + (far - near) * rand();
  return { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.7 };
}
