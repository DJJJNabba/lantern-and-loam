/** Forge tool upgrades (Hale) and stone-egg cracking: pure helpers over the depths data tables. */
import type { ItemDef } from '@/core/schema/item';
import { CHARGE_AREAS, TOOL_TIERS, TOOL_UPGRADES } from '@/content/items/tools';
import { GEODE_TABLES, type GeodeRoll } from '@/content/items/depths_minerals';

export type UpgradeStep = (typeof TOOL_UPGRADES)[number];
export { GEODE_TABLES, TOOL_UPGRADES };

/** Per-player forge job (stored in the `shops.player` store). */
export interface ForgeJob {
  /** The tool handed over (returned if the job were ever cancelled). */
  tool: { id: string; qty: number };
  /** Item id of the upgraded tool. */
  to: string;
  /** dayIndex it was handed in / the morning it is ready. */
  started: number;
  ready: number;
  shop: string;
  notified?: boolean;
}

/** The upgrade step and target ItemDef for a tool, or null when it cannot be upgraded. */
export function nextUpgrade(def: ItemDef | undefined, find: (id: string) => ItemDef | undefined, all: () => readonly ItemDef[]): { step: UpgradeStep; to: ItemDef } | null {
  const t = def?.tool;
  if (!def || !t || t.kind === 'weapon') return null;
  const step = TOOL_UPGRADES.find((u) => u.tier === t.tier + 1);
  if (!step) return null;
  const cur = TOOL_TIERS[t.tier];
  // Ids follow `<base>_<tier>`; fall back to any tool of the same kind at the next tier.
  let to: ItemDef | undefined;
  if (cur && def.id.endsWith(`_${cur}`)) to = find(`${def.id.slice(0, -cur.length - 1)}_${step.to}`);
  to ??= all().find((d) => d.tool?.kind === t.kind && d.tool.tier === step.tier);
  return to ? { step, to } : null;
}

export interface StatLine { label: string; from: string; to: string; better: boolean }

const area = (lvl = 0): string => { const a = CHARGE_AREAS[Math.max(0, Math.min(CHARGE_AREAS.length - 1, lvl))]!; return `${a[0]}×${a[1]}`; };

/** Human-readable before/after lines for the upgrade preview. */
export function improvement(from: ItemDef, to: ItemDef): StatLine[] {
  const a = from.tool, b = to.tool;
  if (!a || !b) return [];
  const out: StatLine[] = [];
  const kind = a.kind;
  if (a.power !== undefined || b.power !== undefined) {
    const label = kind === 'axe' ? 'Chop' : kind === 'pickaxe' ? 'Break' : kind === 'fishing_rod' ? 'Reel' : kind === 'hoe' ? 'Till' : 'Power';
    out.push({ label, from: String(a.power ?? 0), to: String(b.power ?? 0), better: (b.power ?? 0) > (a.power ?? 0) });
  }
  if (kind === 'watering_can' && (a.capacity !== undefined || b.capacity !== undefined)) out.push({ label: 'Holds', from: String(a.capacity ?? 0), to: String(b.capacity ?? 0), better: (b.capacity ?? 0) > (a.capacity ?? 0) });
  if (kind === 'fishing_rod' && (a.capacity ?? 0) !== (b.capacity ?? 0)) out.push({ label: 'Tackle', from: String(a.capacity ?? 0), to: String(b.capacity ?? 0), better: true });
  if ((a.charge ?? 0) !== (b.charge ?? 0) || (b.charge ?? 0) > 0) {
    const areaTool = kind === 'hoe' || kind === 'watering_can' || kind === 'sickle';
    const show = (l: number) => (areaTool ? area(l) : l === 0 ? '1' : l === 1 ? '1×3' : '3×3');
    if (kind === 'fishing_rod') out.push({ label: 'Cast', from: String(a.charge ?? 0), to: String(b.charge ?? 0), better: (b.charge ?? 0) > (a.charge ?? 0) });
    else out.push({ label: 'Area', from: show(a.charge ?? 0), to: show(b.charge ?? 0), better: (b.charge ?? 0) > (a.charge ?? 0) });
  }
  if ((a.energy ?? 0) !== (b.energy ?? 0)) out.push({ label: 'Energy', from: String(a.energy ?? 0), to: String(b.energy ?? 0), better: (b.energy ?? 0) < (a.energy ?? 0) });
  return out;
}

export const GEODE_COST = 25;

/** True if the item is a stone egg the forge/lodge can crack. */
export function isGeode(def: ItemDef | undefined): boolean {
  return !!def && (def.effect?.id === 'geode' || def.id in GEODE_TABLES) && !!GEODE_TABLES[def.id];
}

/**
 * Roll a stone egg. `rand` is [0,1) (authority rng). Relic entries reroll once that relic was donated
 * (`isDonated(itemId)`), as depths.md §2.4 says.
 */
export function rollGeode(table: readonly GeodeRoll[], rand: () => number, isDonated: (id: string) => boolean = () => false): { item: string; qty: number } {
  const pool = table.filter((r) => !(r.item.startsWith('relic_') && isDonated(r.item)));
  const list = pool.length ? pool : table;
  const total = list.reduce((s, r) => s + r.weight, 0);
  let x = rand() * total;
  let pick = list[list.length - 1]!;
  for (const r of list) { x -= r.weight; if (x < 0) { pick = r; break; } }
  const q = pick.qty;
  const qty = q === undefined ? 1 : typeof q === 'number' ? q : q[0] + Math.floor(rand() * (q[1] - q[0] + 1));
  return { item: pick.item, qty: Math.max(1, qty) };
}
