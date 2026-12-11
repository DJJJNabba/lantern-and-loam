/**
 * Ranching model — pure, unit-tested logic: animal records, the affection curve, the nightly step (growth, feeding,
 * production cadence, deluxe + quality rolls), moods and their warm one-liners, sale value.
 *
 * Affection 0..1000 (shown as 5 knots, 200 each). Per night:
 *   petted +15 · fed (trough, hand or grass) +6 · grazed outdoors +8 · water trough filled +3
 *   hungry -20 · a night shut outside -25 · not petted -(10 - affection/200) (so -10 at 0, -5 at 1000)
 * Rain while out: -3 per game hour (applied live by the system).
 * Deluxe chance = affection fraction x 0.5 once affection >= 400 (economy.md §6). Quality from affection.
 */
import type { AnimalDef } from '@/core/schema/farm';
import type { Quality } from '@/core/types';

export const AFFECTION_MAX = 1000;
export const PET = 15;
export const FED = 6;
export const GRAZE = 8;
export const WATER = 3;
export const HUNGRY = -20;
export const COLD_NIGHT = -25;
export const RAIN_HOUR = -3;
export const DELUXE_MIN = 400;
/** Minutes outdoors that count as a day's grazing (grazers then eat no trough feed). */
export const GRAZE_MINUTES = 120;
export const START_AFFECTION = 100;

export type Mood = 'baby' | 'adoring' | 'happy' | 'content' | 'lonely' | 'hungry' | 'cold';

export interface Product { item: string; quality: Quality }

export interface AnimalRec {
  id: string;
  species: string;
  name: string;
  /** Home building id (building system `bid`). */
  home: string;
  /** dayIndex bought. */
  bought: number;
  /** Nights lived on the farm. */
  age: number;
  affection: number;
  /** Today's care (reset each night; per animal, shared by every co-op player). */
  petted: boolean;
  handFed: boolean;
  /** Game minutes spent outdoors today. */
  outMin: number;
  /** Outdoors right now (left through the open hatch). */
  out: boolean;
  /** Nights since the last product. */
  since: number;
  /** Product waiting on the animal (pail / shears animals). */
  ready: Product | null;
  mood: Mood;
  /** Last night's care, for the card. */
  last: { ate: boolean; grazed: boolean; petted: boolean; cold: boolean; watered: boolean };
  produced: number;
}

export interface NightInput {
  /** Ate trough/store feed tonight (decided by the caller, who also removes the feed). */
  ate: boolean;
  /** Spent >= GRAZE_MINUTES outdoors today. */
  grazed: boolean;
  watered: boolean;
  /** Still outdoors when the night came. */
  outAtNight: boolean;
  /** Multiplier on a positive affection change (Herder perk: `animal.affection` ×1.2). Default 1. */
  gain?: number;
  /** Multiplier on the deluxe chance (Herd boon `ranch.deluxe`: ×1.5, deluxe breeds). Default 1. */
  deluxe?: number;
  /** A product of this animal is still uncollected (pail/shears animals: `ready`; floor items: ignored). */
  rng: () => number;
}

export interface NightResult { product: Product | null; delta: number }

export function newAnimal(id: string, species: string, name: string, home: string, day: number): AnimalRec {
  return {
    id, species, name, home, bought: day, age: 0, affection: START_AFFECTION, petted: false, handFed: false, outMin: 0, out: false,
    since: 0, ready: null, mood: 'baby', last: { ate: true, grazed: false, petted: false, cold: false, watered: false }, produced: 0,
  };
}

export const isGrown = (a: AnimalRec, def: AnimalDef): boolean => a.age >= def.matureDays;
export const clampAff = (v: number): number => Math.max(0, Math.min(AFFECTION_MAX, Math.round(v)));

/** Unpetted penalty: -10 at 0 affection easing to -5 at full. */
export const unpettedPenalty = (aff: number): number => -(10 - Math.floor(aff / 200));

/** Quality of a product from affection (and whether it ate well). */
export function rollQuality(aff: number, fed: boolean, rng: () => number): Quality {
  const f = (aff / AFFECTION_MAX) * (fed ? 1 : 0.5);
  const r = rng();
  if (aff >= 900 && r < 0.08 * f) return 3;
  if (r < 0.25 * f) return 2;
  if (r < 0.6 * f) return 1;
  return 0;
}

export function deluxeChance(aff: number): number { return aff >= DELUXE_MIN ? (aff / AFFECTION_MAX) * 0.5 : 0; }

/** Whether the product waits on the animal for a tool (pail / shears) rather than being laid somewhere. */
export const needsTool = (def: AnimalDef): boolean => def.collect === 'pail' || def.collect === 'shears';

/**
 * One night for one animal (mutates `a`). Order: affection from today's care -> age -> production -> reset the day.
 * Grazers that grazed need no trough feed (the caller then passes ate=false but grazed=true, which counts as fed).
 */
export function nightStep(a: AnimalRec, def: AnimalDef, inp: NightInput): NightResult {
  const before = a.affection;
  const fed = inp.ate || inp.grazed || a.handFed;
  let d = 0;
  d += a.petted ? PET : unpettedPenalty(a.affection);
  d += fed ? FED : HUNGRY;
  if (inp.grazed) d += GRAZE;
  if (inp.watered) d += WATER;
  if (inp.outAtNight) d += COLD_NIGHT;
  if (d > 0 && inp.gain && inp.gain > 0) d = Math.round(d * inp.gain);
  a.affection = clampAff(a.affection + d);
  a.age += 1;
  // the night it grows up it is ready to give its first product (economy.md: matureDays = days until it produces)
  if (a.age === def.matureDays && a.produced === 0) a.since = Math.max(a.since, def.productDays - 1);
  let product: Product | null = null;
  if (isGrown(a, def) && fed) {
    a.since += 1;
    const blocked = needsTool(def) && !!a.ready;
    if (a.since >= def.productDays && !blocked) {
      const deluxe = !!def.deluxeProduct && inp.rng() < deluxeChance(a.affection) * (inp.deluxe ?? 1);
      product = { item: deluxe ? def.deluxeProduct! : def.product, quality: rollQuality(a.affection, inp.ate || inp.grazed, inp.rng) };
      a.since = 0;
      a.produced += 1;
      if (needsTool(def)) a.ready = product;
    }
    if (blocked) a.since = Math.min(a.since, def.productDays);
  }
  a.last = { ate: fed, grazed: inp.grazed, petted: a.petted, cold: inp.outAtNight, watered: inp.watered };
  a.mood = moodOf(a, def);
  a.petted = false; a.handFed = false; a.outMin = 0;
  if (inp.outAtNight) a.out = false;   // they creep back in at dawn
  return { product, delta: a.affection - before };
}

export function moodOf(a: AnimalRec, def: AnimalDef): Mood {
  if (!isGrown(a, def)) return 'baby';
  if (a.last.cold) return 'cold';
  if (!a.last.ate) return 'hungry';
  if (a.affection >= 800 && a.last.petted) return 'adoring';
  if (a.last.petted) return 'happy';
  if (a.affection < 300) return 'lonely';
  return 'content';
}

const LINES: Record<Mood, string[]> = {
  baby: ['{name} is still small enough to fit in a hat, and seems to know it.', '{name} follows anything that moves, including leaves.'],
  adoring: ['{name} leans into your hand and hums like a kettle about to sing.', '{name} would follow you to the village if you let {it}.'],
  happy: ['{name} looks pleased with the world and everyone in it.', '{name} is in a fine, busy, well-fed mood.'],
  content: ['{name} seems content, in a busy sort of way.', '{name} is getting on with the business of being a {species}.'],
  lonely: ['{name} keeps glancing at the door as if someone might come and say hello.', '{name} could do with a scratch behind the ears.'],
  hungry: ['{name} is staring at the empty trough with tremendous meaning.', '{name} nibbled the doorframe last night. Out of hunger, mostly.'],
  cold: ['{name} spent a cold night under the stars and has not forgiven anyone.', '{name} is still damp and a little bit sulky about it.'],
};

/** A warm one-line description of how the animal feels (stable per animal per day). */
export function moodLine(a: AnimalRec, def: AnimalDef, day: number): string {
  const live: Mood = a.petted && a.mood !== 'baby' ? (a.affection >= 800 ? 'adoring' : 'happy') : a.mood;
  const list = LINES[live];
  let h = day * 31;
  for (let i = 0; i < a.id.length; i++) h = (h * 33 + a.id.charCodeAt(i)) | 0;
  const line = list[Math.abs(h) % list.length]!;
  return line.replace(/\{name\}/g, a.name).replace(/\{it\}/g, 'them').replace(/\{species\}/g, def.name.toLowerCase());
}

/** Bram's buy-back: 30% of the price, up to 80% for a well-loved grown animal. */
export function saleValue(a: AnimalRec, def: AnimalDef): number {
  const grown = isGrown(a, def) ? 1 : 0.6;
  return Math.round(def.price * (0.3 + 0.5 * (a.affection / AFFECTION_MAX)) * grown);
}

/** Knots 0..5 in halves (for the card): 2 halves per 200 affection. */
export function knots(aff: number): number[] {
  const halves = Math.round((aff / AFFECTION_MAX) * 10);
  return [0, 1, 2, 3, 4].map((i) => Math.max(0, Math.min(2, halves - i * 2)));
}

/** Days until the next product (0 = ready now / tonight), or null for babies or blocked animals. */
export function daysToProduct(a: AnimalRec, def: AnimalDef): number | null {
  if (a.ready) return 0;
  if (!isGrown(a, def)) return Math.max(1, def.matureDays - a.age);
  return Math.max(1, def.productDays - a.since);
}

const NAMES = ['Pip', 'Moss', 'Bramble', 'Dumpling', 'Tansy', 'Biscuit', 'Clover', 'Juniper', 'Pebble', 'Sorrel', 'Nutmeg', 'Wren',
  'Puddle', 'Thimble', 'Quill', 'Marigold', 'Barley', 'Fennel', 'Hazel', 'Turnip', 'Pocket', 'Ember', 'Mochi', 'Tuft', 'Plum',
  'Button', 'Lark', 'Saffron', 'Dewdrop', 'Ginger', 'Cobble', 'Willow', 'Fig', 'Poppy', 'Bean', 'Teasel'];

export function randomName(rng: () => number, taken: readonly string[]): string {
  const free = NAMES.filter((n) => !taken.includes(n));
  const list = free.length ? free : NAMES;
  return list[Math.floor(rng() * list.length) % list.length]!;
}

/** Clean a player-given name (1..14 printable chars). */
export function cleanName(s: unknown): string | null {
  if (typeof s !== 'string') return null;
  const t = s.replace(/[{}\\\n\r\t]/g, '').trim().slice(0, 14);
  return t.length ? t : null;
}
