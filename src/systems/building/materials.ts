/**
 * Building materials come from the orderer's bag first, then from chests on the farm (any loaded map of region
 * `farm`: the farm itself, the farmhouse, sheds). Chests use the documented `state.items` container convention.
 */
import type { Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import type { Ingredient } from '@/core/schema/common';
import type { Json } from '@/core/types';
import type { IMap, WorldObject } from '@/core/world';
import { Inventory, type Slots } from '@/kernel/inventory';

export interface ChestRef { map: IMap; obj: WorldObject }

/** Chests on farm-region maps that are loaded (the farm itself is always included when it exists). */
export function farmChests(game: Game): ChestRef[] {
  const out: ChestRef[] = [];
  const w = (game as Partial<Game>).world;
  if (!w) return out;
  const maps = new Set<IMap>();
  try { if (w.hasMap('farm')) maps.add(w.map('farm')); } catch { /* none */ }
  for (const m of w.loaded()) if (m.def.region === 'farm') maps.add(m);
  for (const m of maps) {
    for (const o of m.objectsOf('chest')) if (Array.isArray(o.state.items)) out.push({ map: m, obj: o });
  }
  return out;
}

function chestInventory(game: Game, c: ChestRef): Inventory {
  const uid = c.obj.uid, map = c.map;
  const cur = (map.object(uid)?.state.items as Slots | undefined) ?? [];
  return new Inventory({
    read: () => (map.object(uid)?.state.items as Slots | undefined) ?? [],
    write: (s) => map.patchObject(uid, { items: s as unknown as Json }),
  }, Math.max(1, cur.length), game.content.items);
}

const sel = (i: Ingredient): string => i.id ?? (i.tag ? `tag:${i.tag}` : '');

/** How many of an ingredient the player can reach: bag + farm chests. */
export function countMaterial(game: Game, player: IPlayer | null, ing: Ingredient): { bag: number; chests: number; total: number } {
  const s = sel(ing);
  if (!s) return { bag: 0, chests: 0, total: 0 };
  let bag = 0, chests = 0;
  try { bag = player?.inventory.count(s) ?? 0; } catch { bag = 0; }
  for (const c of farmChests(game)) {
    for (const st of (c.obj.state.items as Slots | undefined) ?? []) {
      if (!st) continue;
      if (ing.id ? st.id === ing.id : game.content.items.find(st.id)?.tags?.includes(ing.tag ?? '')) chests += st.qty;
    }
  }
  return { bag, chests, total: bag + chests };
}

export function hasMaterials(game: Game, player: IPlayer | null, items: readonly Ingredient[]): boolean {
  return items.every((i) => countMaterial(game, player, i).total >= i.qty);
}

/** (authority) Remove the materials: bag first, then chests. Call only after `hasMaterials`. */
export function takeMaterials(game: Game, player: IPlayer, items: readonly Ingredient[]): void {
  for (const ing of items) {
    const s = sel(ing);
    let left = ing.qty;
    left -= player.inventory.remove(s, left);
    for (const c of farmChests(game)) {
      if (left <= 0) break;
      left -= chestInventory(game, c).remove(s, left);
    }
  }
}

/** (authority) Give materials back (half refunds on demolition): into the bag, overflow dropped at the feet. */
export function refundMaterials(player: IPlayer, items: readonly Ingredient[], frac: number): void {
  for (const ing of items) {
    const n = Math.floor(ing.qty * frac);
    if (ing.id && n > 0) player.give(ing.id, n, { source: 'refund' });
  }
}
