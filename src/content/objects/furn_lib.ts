/**
 * Furniture catalogue helpers (owner: art-interiors). Each `furn_*.ts` file lists `FurnSpec`s and default-exports
 * their ObjectDefs; `src/content/items/furniture.ts` turns the same specs into placing ItemDefs.
 * This module itself registers nothing (default export is empty).
 *
 * Conventions
 *  - Object id `furn.<name>`, sprite `obj.furn.<name>` (src/art/interiors), item id = object id with dots → '_'
 *    unless `item` overrides it (fixed station items: chest, workbench, kitchen_stove, tea_table) or `item: false`
 *    (fixtures the player cannot own: doors, stairs, beams, mats, forge ...).
 *  - Light sources: behaviour 'light'; sprite frame 0 unlit, anim `lit` when on.
 */
import type { ItemDef, LightSpec, ObjectDef } from '@/core/schema';

export interface FurnSpec extends Omit<ObjectDef, 'item'> {
  name: string;
  /** Item description (shop / inventory tooltip). */
  desc: string;
  /** Sell price in chimes (buy price defaults to 2x). */
  price: number;
  buy?: number;
  /** Item id override, or false when the piece is a fixture and has no item. */
  item?: string | false;
  /** Extra item tags (object tags are copied too). */
  itemTags?: string[];
}

export const itemIdOf = (s: FurnSpec): string | null => (s.item === false ? null : s.item ?? s.id.replace(/\./g, '_'));

export function furnObject(s: FurnSpec): ObjectDef {
  const { desc: _d, price: _p, buy: _b, item: _i, itemTags: _t, ...def } = s;
  const item = itemIdOf(s);
  const out: ObjectDef = { ...def, tags: ['furniture', ...(s.tags ?? [])] };
  if (item) { out.item = item; out.remove = s.remove ?? 'hand'; }
  else out.remove = s.remove ?? 'none';
  if (out.layer === 'floor' || out.layer === 'overhead') out.solid = s.solid ?? false;
  return out;
}

export function furnItem(s: FurnSpec): ItemDef | null {
  const id = itemIdOf(s);
  if (!id) return null;
  const item: ItemDef = {
    id, name: s.name, description: s.desc, category: 'furniture', price: s.price, places: s.id,
    tags: ['furniture', ...(s.tags ?? []).filter((t) => t !== 'wall'), ...(s.itemTags ?? [])],
  };
  if (s.buy !== undefined) item.buyPrice = s.buy;
  return item;
}

// ---------------------------------------------------------------------------------------------- shared light specs

/** Warm paper-lamp glow (amber). */
export const LAMP = (radius = 64, dy = -14, intensity = 0.9): LightSpec => ({ radius, color: [1, 0.66, 0.32], intensity, flicker: 0.12, dy, on: 'dark' });
/** Red paper glow. */
export const RED_LAMP = (radius = 56, dy = -22): LightSpec => ({ radius, color: [1, 0.42, 0.24], intensity: 0.85, flicker: 0.12, dy, on: 'dark' });
/** Open flame / coals: stronger flicker, warmer. */
export const FIRE = (radius = 72, dy = -8, on: 'dark' | 'always' = 'always'): LightSpec => ({ radius, color: [1, 0.5, 0.22], intensity: 1, flicker: 0.35, dy, on });
/** Candle: small and flickery. */
export const CANDLE = (radius = 40, dy = -18): LightSpec => ({ radius, color: [1, 0.7, 0.36], intensity: 0.75, flicker: 0.3, dy, on: 'dark' });
/** Spirit-blue glass lamp. */
export const SPIRIT = (radius = 56, dy = -12): LightSpec => ({ radius, color: [0.45, 0.85, 0.95], intensity: 0.8, flicker: 0.05, dy, on: 'dark' });

export default [] as ObjectDef[];
