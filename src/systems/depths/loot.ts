/**
 * Chest loot (depths.md §8, `CHEST_TABLES`): `rolls` weighted entries per biome, no duplicate weapon/gear in one
 * chest, weapon/gear everyone already owns is rerolled; boss chests = the boss's drop set + 2 extra biome rolls.
 */
import type { ItemDef, MonsterDef } from '@/core/schema';
import type { ItemStack } from '@/core/types';
import { CHEST_TABLES, type ChestRoll } from '@/content/biomes/_loot';

export interface LootRng { next(): number; int(a: number, b: number): number }

const isKeeper = (d: ItemDef | undefined): boolean => !!d && (d.category === 'weapon' || d.category === 'gear' || d.category === 'charm' || !!d.weapon || !!d.gear);

function pickRoll(rng: LootRng, entries: readonly ChestRoll[]): ChestRoll | undefined {
  let total = 0;
  for (const e of entries) total += e.weight;
  let r = rng.next() * total;
  for (const e of entries) { r -= e.weight; if (r < 0) return e; }
  return entries[entries.length - 1];
}

function qtyOf(rng: LootRng, q: ChestRoll['qty']): number {
  if (q === undefined) return 1;
  if (typeof q === 'number') return q;
  return rng.int(q[0], q[1]);
}

/**
 * Roll a biome chest. `find` resolves item defs (unknown ids are skipped); `ownedByAll(id)` says whether every
 * player already has that weapon/gear.
 */
export function rollChest(rng: LootRng, biome: string, extraRolls: number, find: (id: string) => ItemDef | undefined, ownedByAll: (id: string) => boolean): ItemStack[] {
  const table = CHEST_TABLES[biome];
  if (!table) return [];
  const out: ItemStack[] = [];
  const rolls = extraRolls >= 0 ? extraRolls : table.rolls;
  for (let k = 0; k < rolls; k++) {
    for (let attempt = 0; attempt < 6; attempt++) {
      const e = pickRoll(rng, table.entries);
      if (!e) break;
      const def = find(e.item);
      if (!def) continue;
      if (isKeeper(def) && (out.some((s) => s.id === e.item) || ownedByAll(e.item))) continue;
      const qty = qtyOf(rng, e.qty);
      const have = out.find((s) => s.id === e.item);
      if (have) have.qty += qty; else out.push({ id: e.item, qty });
      break;
    }
  }
  return out;
}

/** The boss's own drops (by chance), then two extra biome rolls. */
export function rollBossChest(rng: LootRng, boss: MonsterDef | undefined, biome: string, find: (id: string) => ItemDef | undefined, ownedByAll: (id: string) => boolean): ItemStack[] {
  const out: ItemStack[] = [];
  for (const d of boss?.drops ?? []) {
    if (d.chance !== undefined && rng.next() >= d.chance) continue;
    if (!find(d.item)) continue;
    out.push({ id: d.item, qty: qtyOf(rng, d.qty) });
  }
  for (const s of rollChest(rng, biome, 2, find, ownedByAll)) {
    const have = out.find((x) => x.id === s.id);
    if (have) have.qty += s.qty; else out.push(s);
  }
  return out;
}
