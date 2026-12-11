/**
 * Pure combat maths: weapon resolution, family feel, swing timing, damage rolls. No game state here, so it is
 * unit-tested against the tables of docs/design/depths.md §5 (time-to-kill bands).
 */
import { COMBAT, damageDealt, damageTaken } from '@/content/monsters/_combat';
import type { ItemDef } from '@/core/schema/item';
import type { Family } from './types';

export interface ResolvedWeapon {
  family: Family;
  item: string | null;
  damage: [number, number];
  /** Swings per second. */
  speed: number;
  reach: number;
  knockback: number;
  critChance: number;
  critMult: number;
}

/** How each family feels: hit sector (degrees), impact time (s after the press), target cap, splash radius. */
export interface FamilyFeel { arc: number; impact: number; maxTargets: number; splash: number; hitstop: number; shake: number }
export const FEEL: Record<Family, FamilyFeel> = {
  blade: { arc: 120, impact: 0.1, maxTargets: 3, splash: 0, hitstop: 45, shake: 0.6 },
  staff: { arc: 36, impact: 0.15, maxTargets: 99, splash: 12, hitstop: 50, shake: 0.8 },
  sickle: { arc: 200, impact: 0.08, maxTargets: 99, splash: 0, hitstop: 30, shake: 0.4 },
  mallet: { arc: 70, impact: 0.3, maxTargets: 99, splash: 16, hitstop: 80, shake: 2.2 },
  tool: { arc: 100, impact: 0.12, maxTargets: 1, splash: 0, hitstop: 35, shake: 0.5 },
  fist: { arc: 80, impact: 0.08, maxTargets: 1, splash: 0, hitstop: 30, shake: 0.3 },
};

/** Blade combo rhythm: seconds per swing for steps 0, 1, 2 (average 0.5 s = 2.0 swings/s at base speed). */
export const BLADE_COMBO = [0.45, 0.45, 0.6] as const;
/** A blade press within this many seconds after the previous swing ended continues the combo. */
export const COMBO_WINDOW = 0.4;
/** Mallet: seconds of hold to reach full charge; full charge adds this share of damage and radius. */
export const MALLET_CHARGE_TIME = 0.8;
export const MALLET_CHARGE_DMG = 0.6;

export function resolveWeapon(def: ItemDef | undefined | null): ResolvedWeapon {
  if (def?.weapon) {
    const w = def.weapon;
    return {
      family: w.type, item: def.id, damage: [w.damage[0], w.damage[1]], speed: w.speed > 0 ? w.speed : 1,
      reach: w.reach ?? 30, knockback: w.knockback ?? 24, critChance: w.critChance ?? COMBAT.critChance, critMult: w.critMult ?? COMBAT.critMult,
    };
  }
  if (def?.tool && def.tool.kind !== 'fishing_rod' && def.tool.kind !== 'watering_can') {
    const power = Math.max(1, def.tool.power ?? 1);
    return {
      family: 'tool', item: def.id, damage: [1, 1 + Math.min(4, power)], speed: 2, reach: 22, knockback: 12,
      critChance: 0.02, critMult: COMBAT.critMult,
    };
  }
  const u = COMBAT.unarmed;
  return { family: 'fist', item: null, damage: [u.damage[0], u.damage[1]], speed: u.speed, reach: u.reach, knockback: 8, critChance: COMBAT.critChance, critMult: COMBAT.critMult };
}

/** Seconds one swing occupies (the speed gate). Blades follow the combo rhythm scaled by their speed. */
export function swingPeriod(w: Pick<ResolvedWeapon, 'family' | 'speed'>, combo = 0, charge = 0): number {
  if (w.family === 'blade') return BLADE_COMBO[Math.max(0, Math.min(2, combo))] * (2 / w.speed);
  const base = 1 / w.speed;
  return w.family === 'mallet' ? base + charge * 0.25 : base;
}

/** Impact time inside a swing (s). */
export function impactTime(w: Pick<ResolvedWeapon, 'family' | 'speed'>, combo = 0): number {
  const f = FEEL[w.family];
  const period = swingPeriod(w, combo);
  return Math.min(f.impact * (w.family === 'blade' && combo === 2 ? 1.4 : 1), period * 0.6);
}

export interface DamageCtx {
  attack?: number;
  combatLevel?: number;
  luck?: number;
  /** Extra crit chance in percent points (`crit` stat). */
  critStat?: number;
  /** counter_step: guaranteed crit. */
  forceCrit?: boolean;
  /** 0..1 mallet charge. */
  charge?: number;
  /** The hit lands on the target's armoured front / its back. */
  fromFront?: boolean;
  fromBack?: boolean;
  /** Final multiplier (boss rules: lit circle ×1.5, kiln door ×2 …). */
  mult?: number;
}

export interface DamageTarget { defense?: number; armorFront?: number; backVulnerable?: number }

export function critChanceOf(w: Pick<ResolvedWeapon, 'critChance'>, ctx: DamageCtx): number {
  return Math.min(1, w.critChance + (ctx.luck ?? 0) * COMBAT.critPerLuck + (ctx.critStat ?? 0) * 0.01);
}

/**
 * One hit's damage: raw rolled uniformly in weapon.damage → depths.md §5 formula (attack, combat level, crit,
 * defense; mallets ignore half of defense and of armorFront) → front armour / back weakness / boss multipliers.
 * `roll()` returns [0,1).
 */
export function rollHit(w: ResolvedWeapon, t: DamageTarget, ctx: DamageCtx, roll: () => number): { dmg: number; crit: boolean; raw: number } {
  const lo = w.damage[0], hi = w.damage[1];
  let raw = lo + Math.floor(roll() * (hi - lo + 1));
  if (w.family === 'mallet' && ctx.charge) raw *= 1 + MALLET_CHARGE_DMG * Math.max(0, Math.min(1, ctx.charge));
  const crit = !!ctx.forceCrit || roll() < critChanceOf(w, ctx);
  const pierce = w.family === 'mallet' ? COMBAT.malletArmorPierce : 0;
  const def = (t.defense ?? 0) * (1 - pierce);
  let dmg = damageDealt(raw, def, { attack: ctx.attack, combatLevel: ctx.combatLevel, crit, critMult: w.critMult });
  if (ctx.fromFront && t.armorFront) dmg *= 1 - t.armorFront * (1 - pierce);
  if (ctx.fromBack && t.backVulnerable) dmg *= t.backVulnerable;
  if (ctx.mult) dmg *= ctx.mult;
  return { dmg: Math.max(1, Math.round(dmg)), crit, raw };
}

/** Monster → player (depths.md §5): defense is gear + buffs, at least 20 % always gets through. */
export function hurtAmount(monsterDamage: number, playerDefense: number): number {
  return damageTaken(Math.max(0, Math.round(monsterDamage)), Math.max(0, playerDefense));
}

/** Knockback distance in px for a weapon against a monster weight (0..1). */
export function knockbackPx(w: Pick<ResolvedWeapon, 'knockback' | 'family'>, weight: number, opts: { charge?: number; finisher?: boolean } = {}): number {
  let k = w.knockback * (1 - Math.max(0, Math.min(1, weight)));
  if (w.family === 'mallet' && opts.charge) k *= 1 + 0.5 * opts.charge;
  if (opts.finisher) k *= 1.5;
  return k;
}

/** Player max health from depths.md §5: 100 + 5 per Combat level (max 150 before gear). */
export function playerMaxHealth(combatLevel: number, gearMaxHealth = 0): number {
  return Math.min(150, COMBAT.baseHealth + COMBAT.healthPerCombatLevel * Math.max(0, combatLevel)) + gearMaxHealth;
}

/** Monte-Carlo damage per second for a weapon against a target (tests / tuning). */
export function simulatedDps(w: ResolvedWeapon, t: DamageTarget, roll: () => number, swings = 4000, ctx: DamageCtx = {}): number {
  let total = 0, time = 0;
  for (let i = 0; i < swings; i++) {
    const combo = w.family === 'blade' ? i % 3 : 0;
    total += rollHit(w, t, ctx, roll).dmg;
    time += swingPeriod(w, combo);
  }
  return total / time;
}
