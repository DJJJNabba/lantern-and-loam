/**
 * Combat tuning for the combat system agent. Underscore file: not loaded as content; import it directly:
 *   import { COMBAT, damageDealt, damageTaken } from '@/content/monsters/_combat';
 * Owner: depthsdata. Design doc: docs/design/depths.md §5.
 */

export const COMBAT = {
  /** Player health: base + per Combat skill level (0..10). */
  baseHealth: 100,
  healthPerCombatLevel: 5,
  /** Seconds of invulnerability after the player is hit (sprite blinks). */
  playerIframes: 0.8,
  /** A monster can be hit once per swing; after a hit it ignores the same swing and flashes this long. */
  monsterHitFlash: 0.2,
  /** Monster hit-stun (no new attack starts) after taking a hit, seconds. Bosses ignore it. */
  monsterHitStun: 0.25,
  /** Knockback: impulse px = weapon.knockback * (1 - monster weight); slides over 0.15 s. Player knockback from hits: 24 px. */
  playerKnockback: 24,
  knockbackTime: 0.15,
  /** Dodge-step: distance px, duration s, invulnerable window s (from start), cooldown s, energy cost. */
  dodge: { distance: 48, duration: 0.18, iframes: 0.14, cooldown: 0.5, energy: 1 },
  /** Default crit when a weapon does not specify. Luck adds +1% crit chance per point. */
  critChance: 0.04,
  critMult: 1.6,
  critPerLuck: 0.01,
  /** Attack bonus: each point of the 'attack' stat adds this fraction to raw damage; each Combat level adds 3%. */
  attackStatPct: 0.1,
  combatLevelPct: 0.03,
  /** Weapon-family rules: mallets ignore this share of monster defense (and of `armorFront`); staffs hit everything in their arc. */
  malletArmorPierce: 0.5,
  /** Minimum share of incoming damage that always gets through defense. */
  minDamageShare: 0.2,
  /** Telegraphs are never shorter than this (readability floor, mobile included). */
  minTelegraph: 0.35,
  /** Fists, if a player swings with no weapon. */
  unarmed: { damage: [1, 2] as [number, number], speed: 2.0, reach: 18 },
  /** Health regained at the Lodge on defeat (fraction of max). */
  defeatHealth: 0.5,
} as const;

/** Player → monster. `raw` is the rolled weapon damage. */
export function damageDealt(raw: number, monsterDefense: number, opts: { attack?: number; combatLevel?: number; crit?: boolean; critMult?: number } = {}): number {
  const mult = 1 + (opts.attack ?? 0) * COMBAT.attackStatPct + (opts.combatLevel ?? 0) * COMBAT.combatLevelPct;
  let d = raw * mult;
  if (opts.crit) d *= opts.critMult ?? COMBAT.critMult;
  return Math.max(1, Math.round(d - monsterDefense));
}

/** Monster → player. */
export function damageTaken(monsterDamage: number, playerDefense: number): number {
  return Math.max(Math.ceil(monsterDamage * COMBAT.minDamageShare), monsterDamage - playerDefense);
}

/** Expected damage per second for a weapon against a monster defense (used by the TTK table and tests). */
export function expectedDps(w: { damage: [number, number]; speed: number; critChance?: number; critMult?: number }, defense: number): number {
  const avg = (w.damage[0] + w.damage[1]) / 2;
  const cc = w.critChance ?? COMBAT.critChance;
  const cm = w.critMult ?? COMBAT.critMult;
  const normal = Math.max(1, avg - defense);
  const crit = Math.max(1, avg * cm - defense);
  return w.speed * ((1 - cc) * normal + cc * crit);
}
