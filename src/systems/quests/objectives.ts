/** Pure objective logic: totals, event matching, labels. No game state here. */
import type { Content } from '@/core/content';
import type { Objective, QuestDef } from '@/core/schema/story';

/** How many units an objective needs. */
export function objectiveTotal(o: Objective): number {
  switch (o.type) {
    case 'talk': case 'reach': case 'flag': return 1;
    default: return Math.max(1, o.qty ?? 1);
  }
}

/** Objectives whose value is recomputed from the world instead of counted from events. */
export const isLive = (o: Objective): boolean => o.type === 'collect' || o.type === 'flag' || (o.type === 'reach');

type Payload = Record<string, unknown>;
const str = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined);
const num = (v: unknown, d = 1): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);

/** Item id matches an id or a tag ('tag' or 'category:x' / 'tag:x' selectors). */
export function itemMatches(content: Pick<Content, 'items'>, item: string | undefined, id?: string, tag?: string): boolean {
  if (!item) return false;
  if (id && item !== id) return false;
  if (tag) {
    const def = content.items.find(item);
    if (!def) return false;
    if (tag.startsWith('category:')) return def.category === tag.slice(9);
    const t = tag.startsWith('tag:') ? tag.slice(4) : tag;
    return (def.tags ?? []).includes(t) || def.category === t;
  }
  return true;
}

/** Shallow-equal filter used by generic 'event' objectives. */
export function matchFields(payload: Payload, match: Record<string, string | number | boolean> | undefined): boolean {
  if (!match) return true;
  for (const [k, v] of Object.entries(match)) if (payload[k] !== v) return false;
  return true;
}

/**
 * How much a gameplay event advances an objective (0 = not at all). Counted objectives only: deliver goes through
 * the delivery hook and collect/flag/reach are live.
 */
export function eventIncrement(o: Objective, event: string, p: Payload, content: Pick<Content, 'items'>): number {
  switch (o.type) {
    case 'event':
      // Generic objectives count occurrences of the event.
      return o.event === event && matchFields(p, o.match) ? 1 : 0;
    case 'ship':
      return event === 'item:shipped' && itemMatches(content, str(p.item), o.item, o.tag) ? num(p.qty) : 0;
    case 'talk':
      return event === 'npc:talked' && p.npc === o.npc ? 1 : 0;
    case 'slay':
      return event === 'monster:slain' && (!o.monster || p.monster === o.monster) ? 1 : 0;
    case 'craft':
      if (event !== 'item:crafted') return 0;
      if (o.recipe && p.recipe !== o.recipe) return 0;
      if (o.item && p.item !== o.item) return 0;
      return num(p.qty);
    case 'catch':
      return event === 'fish:caught' && (!o.fish || p.fish === o.fish) ? 1 : 0;
    default:
      return 0;
  }
}

/** Every event name that can advance any objective of these quests. */
export function eventsOf(quests: Iterable<QuestDef>): Set<string> {
  const out = new Set<string>(['item:shipped', 'npc:talked', 'monster:slain', 'item:crafted', 'fish:caught']);
  for (const q of quests) for (const o of q.objectives) if (o.type === 'event') out.add(o.event);
  return out;
}

/** Player id carried by an event payload, if any. */
export const playerOf = (p: Payload): string | undefined => str(p.player);

const nameOf = (content: Pick<Content, 'items'>, id: string | undefined, fallback: string): string =>
  (id && content.items.find(id)?.name) || fallback;

/** Default checklist label when an objective has no `text`. */
export function objectiveLabel(o: Objective, c: Pick<Content, 'items' | 'npcs' | 'maps' | 'monsters'>): string {
  if (o.text) return o.text;
  const npc = (id: string) => c.npcs.find(id)?.name ?? id;
  switch (o.type) {
    case 'deliver': return `Bring ${o.qty} ${nameOf(c, o.item, o.item)} to ${npc(o.to)}`;
    case 'ship': return `Ship ${o.qty} ${o.item ? nameOf(c, o.item, o.item) : o.tag ? o.tag.replace(/^(tag|category):/, '') : 'items'}`;
    case 'collect': return `Gather ${o.qty} ${o.item ? nameOf(c, o.item, o.item) : o.tag ? o.tag.replace(/^(tag|category):/, '') : 'items'}`;
    case 'talk': return `Talk to ${npc(o.npc)}`;
    case 'reach': return `Go to ${c.maps.find(o.map)?.name ?? o.map}`;
    case 'slay': return `Defeat ${o.qty} ${o.monster ? c.monsters.find(o.monster)?.name ?? o.monster : 'monsters'}`;
    case 'craft': return `Make ${o.qty} ${nameOf(c, o.item, o.recipe ?? 'things')}`;
    case 'catch': return `Catch ${o.qty > 1 ? `${o.qty} ` : 'a '}${o.fish ? nameOf(c, o.fish, o.fish) : 'fish'}`;
    case 'flag': return o.text;
    case 'event': return o.text;
  }
}

/** Icon item id for an objective (progress row), if it is about an item. */
export function objectiveItem(o: Objective): string | undefined {
  switch (o.type) {
    case 'deliver': case 'ship': case 'collect': case 'craft': return o.item;
    case 'catch': return o.fish;
    default: return undefined;
  }
}
