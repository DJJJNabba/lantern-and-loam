/**
 * Perk + level effects as data. Two kinds:
 *  1. MODIFIERS: numbers other systems look up with `skills.modifier(player, key)` (the generic registry). Each key has a
 *     neutral value and a combine rule; built-in contributors below derive the value from the player's levels, perks
 *     and buff stats (BUFF CATALOGUE, crafting.md §7). Other systems may add contributors (`skills.addModifier`).
 *  2. STAT BONUSES: permanent additions to `IPlayer.stat(key)` (Combat max health, Warden's Guard defense).
 * Sale perks go through `day.addValueModifier` (SALE_PERKS); event-driven perks live in perks-events.ts.
 * Pure: everything is computed from a `SkillQuery`.
 */
import type { ItemDef } from '@/core/schema';

/** What a contributor may ask about one player. */
export interface SkillQuery {
  /** Real level (perks/recipes/gates). */
  level(skill: string): number;
  /** Level + matching buff/gear stat (`farming`, `mining` for delving ...), as the BUFF CATALOGUE says. */
  eff(skill: string): number;
  perk(id: string): boolean;
  /** Buff/gear stat (IPlayer.stat), 0 when unknown. */
  stat(key: string): number;
}

export type Combine = 'mul' | 'add' | 'max';
export interface ModifierKey { neutral: number; combine: Combine; text: string }

const TOOL_SKILL: Record<string, string> = {
  hoe: 'farming', watering_can: 'farming', axe: 'foraging', sickle: 'foraging', pickaxe: 'delving', fishing_rod: 'fishing',
  net: 'foraging', shears: 'farming', pail: 'farming',
};
export const toolSkill = (kind: string): string | undefined => TOOL_SKILL[kind];

/** Every modifier key the skills system knows (others may add keys at runtime). */
export const MODIFIER_KEYS: Record<string, ModifierKey> = {
  // ---- energy (multipliers on the energy a swing/action costs)
  ...Object.fromEntries(Object.keys(TOOL_SKILL).map((k) => [`energy.${k}`, { neutral: 1, combine: 'mul', text: `${k} energy cost: −3% per ${TOOL_SKILL[k]} level, −5% per focus (max 3)` }])),
  'energy.pick_tea': { neutral: 1, combine: 'mul', text: 'tea picking energy (Teacraft 1: free)' },
  'energy.dodge': { neutral: 1, combine: 'mul', text: 'dodge-step energy (Combat 2: −25%)' },
  // ---- xp
  'xp.farming': { neutral: 1, combine: 'mul', text: 'farming xp gained' },
  'xp.foraging': { neutral: 1, combine: 'mul', text: 'foraging xp gained' },
  'xp.fishing': { neutral: 1, combine: 'mul', text: 'fishing xp gained' },
  'xp.delving': { neutral: 1, combine: 'mul', text: 'delving xp gained' },
  'xp.combat': { neutral: 1, combine: 'mul', text: 'combat xp gained' },
  'xp.teacraft': { neutral: 1, combine: 'mul', text: 'teacraft xp gained' },
  // ---- buffs with no other owner (BUFF CATALOGUE)
  'chance': { neutral: 1, combine: 'mul', text: 'favourable chance rolls ×(1 + 2% per luck)' },
  'friendship': { neutral: 1, combine: 'mul', text: 'friendship gained ×(1 + 10% per calm)' },
  'warmth': { neutral: 0, combine: 'max', text: 'cold protection tier 0..3' },
  'mistsight': { neutral: 0, combine: 'max', text: '1 = sees through mist (buff or gear)' },
  'glow': { neutral: 0, combine: 'add', text: 'personal light radius px (24 per glow)' },
  // ---- farming
  'quality.crop': { neutral: 0, combine: 'add', text: 'effective Farming level for quality rolls (level + farming buff)' },
  'animal.affection': { neutral: 1, combine: 'mul', text: 'animal affection gain (Herder ×1.2)' },
  'soil.flume_never_dries': { neutral: 0, combine: 'max', text: 'Terrace Keeper: soil by a flume never dries' },
  'frost.grace': { neutral: 0, combine: 'max', text: 'Farming 10: crops survive one late-frost night' },
  // ---- foraging
  'forage.mist_min_quality': { neutral: 0, combine: 'max', text: 'Foraging 6: mist-day forage at least fine (1)' },
  'forage.mist_sight': { neutral: 1, combine: 'mul', text: 'Foraging 10: glowing forage visible ×2 as far' },
  'forage.mist_extra': { neutral: 0, combine: 'add', text: 'Mist-Reader: extra spirit forage per map on mist days' },
  'tapper.speed': { neutral: 1, combine: 'mul', text: 'Tapper perk: tappers 25% faster (days ×0.8)' },
  'tapper.store': { neutral: 1, combine: 'max', text: 'Tapper perk: products stored (3)' },
  // ---- fishing
  'fish.tension_arc': { neutral: 1, combine: 'mul', text: 'Line Singer: tension arc ×1.2' },
  'fish.tension_rise': { neutral: 1, combine: 'mul', text: 'tension rises slower: −5% per calm' },
  'fish.slack_grace': { neutral: 1, combine: 'mul', text: 'Fishing 4: slack grace ×1.1' },
  'fish.junk': { neutral: 1, combine: 'mul', text: 'Fishing 7: junk weight ×0.6; luck lowers it too' },
  'fish.legendary_bite': { neutral: 1, combine: 'mul', text: 'Legend Seeker: legendary bite weight ×2' },
  'fish.quality_bump': { neutral: 0, combine: 'add', text: 'Legend Seeker: chance a catch rises one quality tier' },
  'fish.float_settle': { neutral: 1, combine: 'mul', text: 'Fishing 1: float settles faster (×0.85)' },
  'fish.telegraph': { neutral: 0, combine: 'add', text: 'Fishing 10: surges telegraphed earlier (seconds)' },
  'tackle.wear': { neutral: 1, combine: 'mul', text: 'Fishing 9: tackle wears ×0.5' },
  'trap.no_junk': { neutral: 0, combine: 'max', text: 'Trapper: traps never catch junk and need no bait' },
  // ---- delving
  'node.swings': { neutral: 0, combine: 'add', text: 'Stonebreaker: rocks need this many fewer swings (−1)' },
  'furnace.speed': { neutral: 1, combine: 'mul', text: 'Smelter: furnace time ×0.5' },
  'furnace.coal_free_every': { neutral: 0, combine: 'max', text: 'Smelter: every Nth bar needs no coal (5)' },
  'stairs.reveal': { neutral: 1, combine: 'mul', text: 'stairs revealed after ×rocks (Delving 5: 0.9, Stairfinder: 0.5 guaranteed)' },
  'stairs.guarantee_half': { neutral: 0, combine: 'max', text: 'Stairfinder: stairs always revealed at half the rocks' },
  'geode.chance': { neutral: 1, combine: 'mul', text: 'Delving 8: stone eggs ×1.25' },
  'gem.sense': { neutral: 0, combine: 'max', text: 'Delving 9: gem nodes sparkle through walls (tiles)' },
  'defeat.stacks_lost': { neutral: 0, combine: 'add', text: 'Delving 10: one fewer stack lost when falling (−1)' },
  // ---- combat
  'damage.mallet': { neutral: 1, combine: 'mul', text: 'Brawler ×1.15' },
  'damage.staff': { neutral: 1, combine: 'mul', text: 'Brawler ×1.15' },
  'damage.blade': { neutral: 1, combine: 'mul', text: 'Duelist ×1.15' },
  'damage.sickle': { neutral: 1, combine: 'mul', text: 'Duelist ×1.15' },
  'crit.damage': { neutral: 1, combine: 'mul', text: 'Combat 8: crits ×1.1' },
  'knockback.taken': { neutral: 1, combine: 'mul', text: 'Warden\'s Guard: knockback ×0.5' },
  'last_ember': { neutral: 0, combine: 'max', text: 'Lantern-Heart: once a day survive at 1 HP with a light burst' },
  // ---- teacraft
  'wither.speed': { neutral: 1, combine: 'mul', text: 'Teacraft 2: withering time ×0.9' },
  'tea.mist_min_quality': { neutral: 0, combine: 'max', text: 'Teacraft 9: mist-morning leaves at least fine (1)' },
  'tea.quality_bump': { neutral: 0, combine: 'add', text: 'Teacraft 10: chance a finished tea rises one tier (0.1)' },
  'buff.duration.brew': { neutral: 1, combine: 'mul', text: 'Steeper: brewed-cup buffs last ×1.5' },
  'bush.flush_days': { neutral: 0, combine: 'add', text: 'Cultivar Keeper: bushes flush a day sooner (−1)' },
  'bush.extra_leaf': { neutral: 0, combine: 'add', text: 'Cultivar Keeper: chance of an extra leaf (0.2)' },
  'tea.radiant_any_mist': { neutral: 0, combine: 'max', text: 'Lantern Grade: radiant leaves on any mist morning' },
};

export type Contributor = (q: SkillQuery) => number | undefined;

/** Built-in contributors: [key, fn]. A fn returns undefined (or the neutral value) when it does not apply. */
export const CONTRIBUTORS: [string, Contributor][] = [
  // tool energy: −3% per level of the tool's skill (effective level), −5% per focus point (max 3)
  ...Object.entries(TOOL_SKILL).map(([kind, skill]): [string, Contributor] => [`energy.${kind}`, (q) =>
    Math.max(0.4, 1 - 0.03 * q.eff(skill)) * (1 - 0.05 * Math.min(3, Math.max(0, q.stat('focus'))))]),
  ['energy.pick_tea', (q) => (q.level('teacraft') >= 1 ? 0 : undefined)],
  ['energy.dodge', (q) => (q.level('combat') >= 2 ? 0.75 : undefined)],
  // buffs
  ['chance', (q) => 1 + 0.02 * q.stat('luck')],
  ['friendship', (q) => 1 + 0.1 * Math.max(0, q.stat('calm'))],
  ['fish.tension_rise', (q) => Math.max(0.5, 1 - 0.05 * Math.max(0, q.stat('calm')))],
  ['warmth', (q) => Math.min(3, Math.max(0, Math.floor(q.stat('warmth'))))],
  ['mistsight', (q) => (q.stat('mistsight') > 0 ? 1 : 0)],
  ['glow', (q) => 24 * Math.max(0, q.stat('glow'))],
  // farming
  ['quality.crop', (q) => q.eff('farming')],
  ['animal.affection', (q) => (q.perk('farming.5b') ? 1.2 : undefined)],
  ['soil.flume_never_dries', (q) => (q.perk('farming.10b') ? 1 : undefined)],
  ['frost.grace', (q) => (q.level('farming') >= 9 ? 1 : undefined)],
  // foraging
  ['forage.mist_min_quality', (q) => (q.eff('foraging') >= 6 ? 1 : undefined)],
  ['forage.mist_sight', (q) => (q.level('foraging') >= 9 ? 2 : undefined)],
  ['forage.mist_extra', (q) => (q.perk('foraging.10a') ? 1 : undefined)],
  ['tapper.speed', (q) => (q.perk('foraging.10b') ? 0.8 : undefined)],
  ['tapper.store', (q) => (q.perk('foraging.10b') ? 3 : undefined)],
  // fishing
  ['fish.float_settle', (q) => (q.eff('fishing') >= 1 ? 0.85 : undefined)],
  ['fish.slack_grace', (q) => (q.eff('fishing') >= 4 ? 1.1 : undefined)],
  ['fish.junk', (q) => (q.eff('fishing') >= 7 ? 0.6 : 1) * Math.max(0.5, 1 - 0.02 * q.stat('luck'))],
  ['tackle.wear', (q) => (q.level('fishing') >= 8 ? 0.5 : undefined)],
  ['fish.telegraph', (q) => (q.level('fishing') >= 9 ? 0.25 : undefined)],
  ['trap.no_junk', (q) => (q.perk('fishing.5b') ? 1 : undefined)],
  ['fish.tension_arc', (q) => (q.perk('fishing.10a') ? 1.2 : undefined)],
  ['fish.legendary_bite', (q) => (q.perk('fishing.10b') ? 2 : undefined)],
  ['fish.quality_bump', (q) => (q.perk('fishing.10b') ? 0.1 : undefined)],
  // delving
  ['stairs.reveal', (q) => (q.perk('delving.10b') ? 0.5 : q.eff('delving') >= 4 ? 0.9 : undefined)],
  ['stairs.guarantee_half', (q) => (q.perk('delving.10b') ? 1 : undefined)],
  ['node.swings', (q) => (q.perk('delving.5b') ? -1 : undefined)],
  ['furnace.speed', (q) => (q.perk('delving.10a') ? 0.5 : undefined)],
  ['furnace.coal_free_every', (q) => (q.perk('delving.10a') ? 5 : undefined)],
  ['geode.chance', (q) => (q.eff('delving') >= 7 ? 1.25 : undefined)],
  ['gem.sense', (q) => (q.level('delving') >= 8 ? 1 : undefined)],
  ['defeat.stacks_lost', (q) => (q.level('delving') >= 9 ? -1 : undefined)],
  // combat
  ['damage.mallet', (q) => (q.perk('combat.5a') ? 1.15 : undefined)],
  ['damage.staff', (q) => (q.perk('combat.5a') ? 1.15 : undefined)],
  ['damage.blade', (q) => (q.perk('combat.5b') ? 1.15 : undefined)],
  ['damage.sickle', (q) => (q.perk('combat.5b') ? 1.15 : undefined)],
  ['crit.damage', (q) => (q.level('combat') >= 7 ? 1.1 : undefined)],
  ['knockback.taken', (q) => (q.perk('combat.10a') ? 0.5 : undefined)],
  ['last_ember', (q) => (q.perk('combat.10b') ? 1 : undefined)],
  // teacraft
  ['wither.speed', (q) => (q.eff('teacraft') >= 2 ? 0.9 : undefined)],
  ['tea.mist_min_quality', (q) => (q.eff('teacraft') >= 8 ? 1 : undefined)],
  ['tea.quality_bump', (q) => (q.level('teacraft') >= 9 ? 0.1 : undefined)],
  ['buff.duration.brew', (q) => (q.perk('teacraft.5b') ? 1.5 : undefined)],
  ['bush.flush_days', (q) => (q.perk('teacraft.10a') ? -1 : undefined)],
  ['bush.extra_leaf', (q) => (q.perk('teacraft.10a') ? 0.2 : undefined)],
  ['tea.radiant_any_mist', (q) => (q.perk('teacraft.10b') ? 1 : undefined)],
];

/** Combine contributions for one key. */
export function combine(key: string, values: number[]): number {
  const k = MODIFIER_KEYS[key];
  const mode: Combine = k?.combine ?? 'mul';
  const neutral = k?.neutral ?? (mode === 'mul' ? 1 : 0);
  let v = neutral;
  for (const x of values) {
    if (!Number.isFinite(x)) continue;
    if (mode === 'mul') v *= x; else if (mode === 'add') v += x; else v = Math.max(v, x);
  }
  return v;
}

/** Permanent additions to `IPlayer.stat(key)` from levels/perks. */
export function statBonus(q: SkillQuery, key: string): number {
  if (key === 'maxHealth') {
    const c = q.level('combat');
    return (c >= 1 ? 5 : 0) + (c >= 3 ? 5 : 0) + (c >= 6 ? 10 : 0) + (c >= 8 ? 10 : 0);
  }
  if (key === 'defense') return q.perk('combat.10a') ? 3 : 0;
  return 0;
}

/** Sale perks: [perk, matches(def), multiplier] applied to what the perk holder ships/sells. */
export const SALE_PERKS: [string, (def: ItemDef) => boolean, number][] = [
  ['farming.5a', (d) => d.category === 'crop' || d.category === 'flower', 1.1],
  ['farming.5b', (d) => d.category === 'animal_product', 1.1],
  ['farming.10a', (d) => d.category === 'artisan', 1.25],
  ['fishing.5a', (d) => d.category === 'fish', 1.15],
  ['teacraft.5a', (d) => d.category === 'tea' && !!d.tags?.includes('tea') && !d.tags.includes('tea_leaf'), 1.2],
];

export function saleMultiplier(perk: (id: string) => boolean, def: ItemDef): number {
  let m = 1;
  for (const [id, match, mult] of SALE_PERKS) if (match(def) && perk(id)) m *= mult;
  return m;
}
