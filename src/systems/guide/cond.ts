/**
 * Pure evaluation of hint conditions (`HintCond`) against a `Facts` snapshot, plus item-selector matching.
 * No game access here: unit-tested with fake facts.
 */
import type { Facts, HintCond, ItemInfo } from './types';

const list = <T>(v: T | T[] | undefined): T[] => (v === undefined ? [] : Array.isArray(v) ? v : [v]);

/** Exact text, or a prefix pattern ending in `*` ('Add *'); '*' alone = any text. */
export function matchText(pattern: string, text: string | null | undefined): boolean {
  if (!text) return false;
  if (pattern === '*') return true;
  if (pattern.endsWith('*')) return text.startsWith(pattern.slice(0, -1));
  return text === pattern;
}

/**
 * Item selector: an item id, `tool:<kind>` (`tool:any` = any tool), `tag:<t>`, `category:<c>`, `seed`, `edible`,
 * `placeable`, `machine`, `any`. (`none` is handled by the caller: no item.)
 */
export function matchItem(sel: string, it: ItemInfo | null): boolean {
  if (sel === 'none') return it === null;
  if (!it) return false;
  if (sel === 'any') return true;
  const i = sel.indexOf(':');
  if (i > 0) {
    const k = sel.slice(0, i), v = sel.slice(i + 1);
    if (k === 'tool') return v === 'any' ? !!it.tool && it.tool !== 'weapon' : it.tool === v;
    if (k === 'tag') return it.tags.includes(v);
    if (k === 'category') return it.category === v;
    return false;
  }
  switch (sel) {
    case 'seed': return it.plants;
    case 'edible': return it.edible;
    case 'placeable': return !!it.places && !it.plants;
    case 'machine': return !!it.places && it.places.startsWith('machine.');
    default: return it.id === sel;
  }
}

/** Map id pattern: exact, `prefix*`, or `kind:outdoor|indoor|cave`. */
export function matchMap(pattern: string, map: string, kind: string): boolean {
  if (pattern.startsWith('kind:')) return pattern.slice(5) === kind;
  if (pattern.endsWith('*')) return map.startsWith(pattern.slice(0, -1));
  return map === pattern;
}

/** Evaluate a condition. Every field present must hold; list values inside a field are alternatives. */
export function testCond(c: HintCond | undefined, f: Facts): boolean {
  if (!c) return true;
  if (c.all && !c.all.every((x) => testCond(x, f))) return false;
  if (c.any && !c.any.some((x) => testCond(x, f))) return false;
  if (c.not && testCond(c.not, f)) return false;
  if (c.mode !== undefined && !list(c.mode).includes(f.mode)) return false;
  if (c.coop !== undefined && c.coop !== f.coop) return false;
  if (c.playedAtLeast !== undefined && f.played < c.playedAtLeast) return false;
  if (c.map !== undefined && !list(c.map).some((p) => matchMap(p, f.map, f.mapKind))) return false;
  if (c.held !== undefined && !list(c.held).some((s) => matchItem(s, f.held))) return false;
  if (c.heldTier !== undefined && (!f.held || f.held.tier < c.heldTier)) return false;
  if (c.use !== undefined && !list(c.use).some((p) => matchText(p, f.use?.text))) return false;
  if (c.useOk !== undefined && (!f.use || f.use.ok !== c.useOk)) return false;
  if (c.prompt !== undefined && !list(c.prompt).some((p) => matchText(p, f.prompt))) return false;
  if (c.aim !== undefined && !list(c.aim).some((k) => f.aim(k))) return false;
  if (c.near !== undefined && !list(c.near).some((k) => f.near(k, c.radius ?? 3))) return false;
  if (c.has !== undefined && !list(c.has).some((s) => f.has(s))) return false;
  if (c.energyBelow !== undefined && !(f.energy < c.energyBelow)) return false;
  if (c.healthBelow !== undefined && !(f.health < c.healthBelow)) return false;
  if (c.after !== undefined && f.minutes < c.after) return false;
  if (c.before !== undefined && f.minutes >= c.before) return false;
  if (c.weather !== undefined && !list(c.weather).includes(f.weather as never)) return false;
  if (c.season !== undefined && !list(c.season).includes(f.season as never)) return false;
  if (c.dayAtLeast !== undefined && f.dayIndex < c.dayAtLeast) return false;
  if (c.flag !== undefined && !list(c.flag).every((x) => f.flag(x))) return false;
  if (c.noFlag !== undefined && list(c.noFlag).some((x) => f.flag(x))) return false;
  if (c.quest !== undefined) {
    const q = typeof c.quest === 'string' ? { id: c.quest, state: 'active' as const } : c.quest;
    if (f.quest(q.id) !== q.state) return false;
  }
  if (c.event !== undefined && f.events(c.event) < (c.count ?? 1)) return false;
  if (c.seen !== undefined && !list(c.seen).every((h) => f.seen(h))) return false;
  if (c.fishing !== undefined && !list(c.fishing).some((p) => p === f.fishing)) return false;
  if (c.soil !== undefined && !f.soil(c.soil)) return false;
  if (c.custom !== undefined && !f.custom(c.custom)) return false;
  return true;
}

/** Every event name a condition (or a doneEvent list) mentions, to know which events to count. */
export function eventsOf(c: HintCond | undefined, out = new Set<string>()): Set<string> {
  if (!c) return out;
  if (c.event) out.add(c.event);
  for (const x of c.all ?? []) eventsOf(x, out);
  for (const x of c.any ?? []) eventsOf(x, out);
  if (c.not) eventsOf(c.not, out);
  return out;
}
