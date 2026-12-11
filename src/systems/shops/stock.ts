/**
 * Daily stock helpers. `when` conditions may contain `chance` (rotating stock: Fen's cart, the night market). A plain
 * `chance` would re-roll every time it is tested, so entries are rewritten once: each `chance: p` becomes the custom
 * predicate `shops.roll { p, k }`, which hashes (today's salt, shop, entry, path) — stable all day, identical on every
 * client, different tomorrow.
 */
import type { Condition } from '@/core/schema/common';
import type { Json } from '@/core/types';

export const ROLL_ID = 'shops.roll';

/** Rewrite every `chance` inside a condition into a deterministic keyed roll. Returns the same object if none. */
export function keyCondition(cond: Condition | undefined, key: string): Condition | undefined {
  if (!cond) return cond;
  let i = 0;
  const walk = (c: Condition): Condition => {
    const has = c.chance !== undefined || c.all || c.any || c.not;
    if (!has) return c;
    const out: Condition = { ...c };
    const extra: Condition[] = [];
    if (c.chance !== undefined) {
      delete out.chance;
      const roll: Condition = { custom: { id: ROLL_ID, args: { p: c.chance, k: `${key}#${i++}` } } };
      if (out.custom) extra.push(roll);
      else out.custom = roll.custom;
    }
    const all = [...(c.all ?? []).map(walk), ...extra];
    if (all.length) out.all = all;
    if (c.any) out.any = c.any.map(walk);
    if (c.not) out.not = walk(c.not);
    return out;
  };
  return walk(cond);
}

/** FNV-1a string hash -> [0, 1). */
export function hash01(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12;
  return (h >>> 0) / 4294967296;
}

/** Evaluate a keyed roll for a salt. */
export function rollKeyed(args: Json | undefined, salt: number): boolean {
  const a = (args ?? {}) as { p?: number; k?: string };
  const p = typeof a.p === 'number' ? a.p : 1;
  if (p >= 1) return true;
  if (p <= 0) return false;
  return hash01(`${salt}|${a.k ?? ''}`) < p;
}

/** True if the condition mentions a season (used for the "seasonal" mark on seeds). */
export function mentionsSeason(c: Condition | undefined): boolean {
  if (!c) return false;
  if (c.season !== undefined) return true;
  return !!(c.all?.some(mentionsSeason) || c.any?.some(mentionsSeason) || (c.not && mentionsSeason(c.not)));
}

/** True if the condition is a rotating (chance-bearing) entry. */
export function isRotating(c: Condition | undefined): boolean {
  if (!c) return false;
  if (c.chance !== undefined) return true;
  return !!(c.all?.some(isRotating) || c.any?.some(isRotating) || (c.not && isRotating(c.not)));
}
