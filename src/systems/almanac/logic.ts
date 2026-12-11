/** Pure almanac + Archive maths: page membership, completion, milestones, bestiary tiers, donatability. */
import type { ItemDef } from '@/core/schema';
import { BESTIARY_TIERS, GOODS_PAGES, MILESTONES } from './data';

export function pageOf(def: ItemDef | undefined): string | null {
  if (!def) return null;
  for (const p of GOODS_PAGES) if (p.match(def)) return p.id;
  return null;
}

/** Item ids on a goods page, in content order (stable). */
export function pageItems(items: readonly ItemDef[], page: string): string[] {
  const p = GOODS_PAGES.find((x) => x.id === page);
  if (!p) return [];
  const out: string[] = [];
  for (const d of items) if (pageOf(d) === page) out.push(d.id);
  return out;
}

export interface Completion { found: number; total: number; pct: number }

export function completion(ids: readonly string[], has: (id: string) => boolean): Completion {
  let found = 0;
  for (const id of ids) if (has(id)) found++;
  const total = ids.length;
  return { found, total, pct: total ? Math.floor((found / total) * 100) : 0 };
}

/** Thresholds reached by `pct` that are not yet claimed. */
export function newMilestones(pct: number, claimed: (t: number) => boolean): number[] {
  return MILESTONES.filter((t) => pct >= t && !claimed(t));
}

/** How much of a bestiary entry is revealed: 0 (unknown) .. 3 (drops). */
export function bestiaryTier(slain: number): number {
  let t = 0;
  for (const tier of BESTIARY_TIERS) if (slain >= tier.at) t++;
  return t;
}

export function isRelic(def: ItemDef | undefined): boolean { return !!def?.tags?.includes('relic'); }
export function isArchiveMineral(def: ItemDef | undefined): boolean { return !!def?.tags?.includes('archive.minerals'); }
export function isDonatable(def: ItemDef | undefined): boolean { return isRelic(def) || isArchiveMineral(def); }
export function relicSet(def: ItemDef | undefined): string | null {
  const t = def?.tags?.find((x) => x.startsWith('archive.set.'));
  return t ? t.slice('archive.set.'.length) : null;
}

/** "Mistbloom 13" style day label. */
export function fishTimeLabel(minutes: number): string {
  const h = Math.floor(minutes / 60) % 24, m = minutes % 60;
  const ap = h < 12 ? 'am' : 'pm';
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${String(m).padStart(2, '0')} ${ap}`;
}
