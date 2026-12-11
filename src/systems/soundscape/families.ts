/**
 * Sound-family tables (pure, importable by any system without pulling in the soundscape runtime):
 * villager voices, monster voice families and hit materials, machine families, weapon swings, animal calls.
 * Every function returns a catalogue id (src/engine/audio/CATALOGUE.md); unknown inputs get a sensible default.
 */
import type { MonsterDef, NpcDef } from '@/core/schema';

/** Dialogue blip per villager (by age + temperament; docs/design/cast.md). The UI's `say({ voice })` takes these. */
export const VILLAGER_VOICE: Readonly<Record<string, string>> = {
  anselm: 'voice.calm', berto: 'voice.warm', bram: 'voice.gruff', dorian: 'voice.low', fen: 'voice.bright',
  garrick: 'voice.gruff', hale: 'voice.gruff', hollis: 'voice.low', ilka: 'voice.bright', juno: 'voice.child',
  kesh: 'voice.low', linnet: 'voice.soft', lune: 'voice.soft', maren: 'voice.calm', maribel: 'voice.warm',
  nessa: 'voice.bright', odessa: 'voice.warm', oriel: 'voice.elder', pim: 'voice.high', posy: 'voice.elder',
  sable: 'voice.mysterious', sorrel: 'voice.soft', stellan: 'voice.elder', thessaly: 'voice.bright',
  tobin: 'voice.warm', wren: 'voice.bright', yew: 'voice.mysterious', ysolde: 'voice.calm',
};

/** Voice id for a villager (table, else by age, else soft). */
export function voiceFor(def: Pick<NpcDef, 'id'> & { age?: string } | undefined | null): string {
  if (!def) return 'voice.soft';
  const v = VILLAGER_VOICE[def.id];
  if (v) return v;
  if (def.age === 'child') return 'voice.child';
  if (def.age === 'elder') return 'voice.elder';
  return 'voice.soft';
}

/** Depths biome -> monster voice family. */
const BIOME_MONSTER: Readonly<Record<string, string>> = {
  root_cellars: 'earthy', drip_galleries: 'wet', lantern_vaults: 'lantern',
  mistglass_seams: 'crystal', ember_roots: 'ember', sleeping_deep: 'dream',
};

/** Voice family of a monster (`monster.<family>.<idle|alert|windup|attack|die>`), from its first spawn biome. */
export function monsterFamily(def: Pick<MonsterDef, 'id' | 'spawn'> | undefined | null): string {
  const biome = def?.spawn?.find((s) => s.biome?.length)?.biome?.[0];
  if (biome && BIOME_MONSTER[biome]) return BIOME_MONSTER[biome];
  const id = def?.id ?? '';
  if (/ember|ash|slag|kiln|wyrm/.test(id)) return 'ember';
  if (/drip|brine|eel|gutter/.test(id)) return 'wet';
  if (/prism|glass|mist|seam/.test(id)) return 'crystal';
  if (/wick|tallow|lantern|unlit|bell/.test(id)) return 'lantern';
  if (/dream|lull|stag|leveret/.test(id)) return 'dream';
  return 'earthy';
}

/** What a blade hitting this monster sounds like: `hit.<flesh|shell|stone|ghost>`. */
export function hitSfx(def: Pick<MonsterDef, 'id'> | undefined | null): string {
  const id = def?.id ?? '';
  if (/wisp|lurcher|fog|dream|puff|ghost|shade|stag|lullmoth/.test(id)) return 'hit.ghost';
  if (/cairn|knot|golem|sentinel|keeper|slag/.test(id)) return 'hit.stone';
  if (/crab|snail|beetle|hermit|crock|kilnback|mite|mimic|shell/.test(id)) return 'hit.shell';
  return 'hit.flesh';
}

/** Machine family by object type (`machine.start.<f>` / `machine.done.<f>`). */
export function machineFamily(type: string): 'wooden' | 'clay' | 'metal' | 'press' | 'loom' {
  if (/loom|spinning/.test(type)) return 'loom';
  if (/press|mill|polisher|grinder/.test(type)) return 'press';
  if (/furnace|smelter|still|roaster|firing_pan|anvil/.test(type)) return 'metal';
  if (/crock|pot|jar|vat|kiln|urn/.test(type)) return 'clay';
  return 'wooden';
}

/** Start / done sound of a machine object type. */
export const machineSfx = (type: string, phase: 'start' | 'done'): string => `machine.${phase}.${machineFamily(type)}`;

/** Weapon swing by the item's `weapon.<family>` tag (blade staff sickle mallet), fists otherwise. */
export function weaponSwing(tags: readonly string[] | undefined | null): string {
  const t = tags?.find((x) => x.startsWith('weapon.'));
  const fam = t ? t.slice(7) : '';
  return ['blade', 'staff', 'sickle', 'mallet', 'fist'].includes(fam) ? `weapon.${fam}` : tags?.includes('weapon') ? 'weapon.blade' : 'weapon.fist';
}

/** Species call for an animal def id (falls back to a generic happy chirp). */
export function animalCall(species: string): string {
  const s = species.toLowerCase();
  for (const k of ['hen', 'duck', 'rabbit', 'goat', 'cow', 'bees', 'moth', 'koi', 'cat', 'dog', 'frog']) if (s.includes(k)) return `animal.${k}`;
  if (/chick|chicken|fowl/.test(s)) return 'animal.hen';
  if (/yak|ox|cattle/.test(s)) return 'animal.cow';
  if (/sheep|ewe/.test(s)) return 'animal.goat';
  if (/bee|hive/.test(s)) return 'animal.bees';
  if (/silk/.test(s)) return 'animal.moth';
  return 'animal.happy';
}

/** Coin cascade by amount. */
export const coinSfx = (amount: number): string => (amount >= 500 ? 'coin.large' : amount >= 50 ? 'coin.medium' : 'coin.small');
