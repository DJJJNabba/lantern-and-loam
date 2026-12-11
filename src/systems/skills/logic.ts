/**
 * Pure skill maths (no game access): xp -> level from a SkillDef curve, progress into the next level, perk choices,
 * recipe unlocks per level, the `mining` -> `delving` alias. Unit-tested in skills.test.ts.
 */
import type { SkillDef } from '@/core/schema';

/** Old / alternative skill ids accepted everywhere (xp events, conditions, `level()`). */
export const SKILL_ALIASES: Readonly<Record<string, string>> = { mining: 'delving', tea: 'teacraft' };

/** Display order of the six skills (ARCHITECTURE §12). Unknown extra SkillDefs follow in content order. */
export const SKILL_ORDER = ['farming', 'foraging', 'fishing', 'delving', 'combat', 'teacraft'] as const;

export const canonSkill = (id: string): string => SKILL_ALIASES[id] ?? id;

/** Level reached with `xp` total xp: the number of curve thresholds met (0..curve.length). */
export function levelForXp(xp: number, curve: readonly number[]): number {
  let lvl = 0;
  for (const need of curve) { if (xp >= need) lvl++; else break; }
  return lvl;
}

export interface SkillProgress {
  level: number;
  xp: number;
  /** Xp gathered since the current level's threshold, and the size of the next step (0 at max level). */
  into: number;
  need: number;
  /** 0..1 progress towards the next level (1 at max). */
  frac: number;
  max: boolean;
}

export function progressOf(xp: number, curve: readonly number[]): SkillProgress {
  const level = levelForXp(xp, curve);
  const max = level >= curve.length;
  const lo = level > 0 ? curve[level - 1]! : 0;
  const hi = max ? lo : curve[level]!;
  const need = max ? 0 : hi - lo;
  const into = Math.max(0, xp - lo);
  return { level, xp, into: max ? 0 : into, need, frac: max ? 1 : need > 0 ? Math.min(1, into / need) : 0, max };
}

/** The perk options offered at a level (two entries with the same level = a choice). */
export function perkOptions(def: SkillDef, level: number): { perk: string; text: string }[] {
  return def.levels.filter((l) => l.level === level && l.perk).map((l) => ({ perk: l.perk!, text: l.text }));
}

/** Levels at which this skill offers a perk choice (5 and 10 for the real data). */
export function perkLevels(def: SkillDef): number[] {
  const out = new Set<number>();
  for (const l of def.levels) if (l.perk) out.add(l.level);
  return [...out].sort((a, b) => a - b);
}

/** Recipes unlocked on reaching a level. */
export function recipesAt(def: SkillDef, level: number): string[] {
  const out: string[] = [];
  for (const l of def.levels) if (l.level === level && l.recipes) out.push(...l.recipes);
  return out;
}

/** The level's passive text (non-perk entry), or '' . */
export function levelText(def: SkillDef, level: number): string {
  return def.levels.find((l) => l.level === level && !l.perk)?.text ?? '';
}

/** Perk display name + effect: 'Tiller — crops sell for 10% more.' -> ['Tiller', 'Crops sell for 10% more.']. */
export function splitPerkText(text: string): [string, string] {
  const i = text.indexOf(' — ');
  if (i < 0) return [text, ''];
  const rest = text.slice(i + 3).trim();
  return [text.slice(0, i).trim(), rest ? rest[0]!.toUpperCase() + rest.slice(1) : ''];
}

/** Perk id for a level choice: 'farming.5a'. */
export const perkId = (skill: string, level: number, side: 'a' | 'b'): string => `${skill}.${level}${side}`;
/** 'farming.5a' -> { skill: 'farming', level: 5 }. */
export function parsePerk(perk: string): { skill: string; level: number; side: string } | null {
  const m = /^([a-z_]+)\.(\d+)([a-z])$/.exec(perk);
  return m ? { skill: canonSkill(m[1]!), level: Number(m[2]), side: m[3]! } : null;
}

/** Pending choice key 'farming:5'. */
export const pendingKey = (skill: string, level: number): string => `${skill}:${level}`;
export function parsePending(key: string): { skill: string; level: number } | null {
  const i = key.lastIndexOf(':');
  if (i <= 0) return null;
  const level = Number(key.slice(i + 1));
  return Number.isFinite(level) ? { skill: key.slice(0, i), level } : null;
}

/** Sanitise an xp amount from an event: finite, positive, at most 50,000 per award. */
export function cleanXp(amount: unknown): number {
  const n = Number(amount);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(50_000, n);
}
