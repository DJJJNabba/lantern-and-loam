/**
 * Where-next: resolve the tracked quest's next objective to a place (map + point, maybe a villager) and, when that
 * place is on another map, the exit of the current map that leads there (`world.findRoute` over the warp graph).
 * `nextHop` and `objectiveTarget` are pure (unit-tested); `GoalTracker` caches routes per (from, to) pair.
 */
import type { Game } from '@/core/game';
import type { Objective, QuestDef } from '@/core/schema/story';
import { TILE } from '@/core/types';
import type { Warp } from '@/core/world';
import type { GuideTargetDef } from './types';

/** Where an objective points: a map and optionally a spot / object type / villager. */
export interface ObjectiveTarget { map: string; spot?: string; object?: string; npc?: string; tx?: number; ty?: number }

export type FindRoute = (from: string, to: string) => { map: string; warp: Warp }[] | null;

/** The first warp to take from `from` towards `to`, or null (same map / unreachable). */
export function nextHop(findRoute: FindRoute, from: string, to: string): Warp | null {
  if (from === to) return null;
  const r = findRoute(from, to);
  return r && r.length ? r[0].warp : null;
}

/** Centre of a warp's trigger area in world px. */
export function warpCentre(w: Warp): { x: number; y: number } {
  return { x: (w.area.x + w.area.w / 2) * TILE, y: (w.area.y + w.area.h / 2) * TILE };
}

const shallowMatch = (want: Record<string, unknown> | undefined, have: Record<string, unknown> | undefined): boolean =>
  !want || Object.entries(want).every(([k, v]) => have?.[k] === v);

/**
 * The place an objective points at. Villager objectives resolve through `whereIs`; reach objectives carry their map;
 * event/flag objectives look up the guide's target table.
 */
export function objectiveTarget(
  o: Objective, targets: readonly GuideTargetDef[],
  whereIs: (npc: string) => { map: string; tx?: number; ty?: number } | null,
): ObjectiveTarget | null {
  switch (o.type) {
    case 'reach': return { map: o.map, spot: o.spot };
    case 'talk':
    case 'deliver': {
      const npc = o.type === 'talk' ? o.npc : o.to;
      const w = whereIs(npc);
      return w ? { map: w.map, tx: w.tx, ty: w.ty, npc } : null;
    }
    default: break;
  }
  for (const t of targets) {
    if (o.type === 'event' && t.event === o.event && shallowMatch(t.match, o.match)) return pick(t);
    if (o.type === 'flag' && t.flag === o.flag) return pick(t);
    if (!t.event && !t.flag && t.objective === o.type) return pick(t);
  }
  return null;
}
const pick = (t: GuideTargetDef): ObjectiveTarget => ({ map: t.map, spot: t.spot, object: t.object });

/** First unfinished objective of a quest (deliveries only once everything else is done). */
export function currentObjective(def: QuestDef, progress: { value: number; total: number }[]): Objective | null {
  const open = def.objectives.map((o, i) => ({ o, i })).filter(({ i }) => (progress[i]?.value ?? 0) < (progress[i]?.total ?? 1));
  if (!open.length) return null;
  return (open.find(({ o }) => o.type !== 'deliver') ?? open[0]).o;
}

export interface Goal {
  quest: string;
  /** The target's map. */
  map: string;
  /** Point to show on the CURRENT map (world px): the target itself, or the exit towards it. */
  x: number;
  y: number;
  /** Next map along the route (null when the target is on this map). */
  via: string | null;
  npc: string | null;
}

/** Per-game helper: tracked quest → goal, with route caching (map builds for probing are cached by the world too). */
export class GoalTracker {
  private routeCache = new Map<string, Warp | null>();
  constructor(private readonly game: Game, private readonly targets: () => readonly GuideTargetDef[], private readonly tracked: () => string | null) {}

  clear(): void { this.routeCache.clear(); }

  /** The target of the tracked quest right now (any map), or null. */
  target(): (ObjectiveTarget & { quest: string }) | null {
    const g = this.game;
    if (!g.systems.has('quests')) return null;
    const quest = this.tracked();
    if (!quest) return null;
    try {
      const q = g.systems.get('quests');
      const def = q.def(quest);
      if (!def) return null;
      const o = currentObjective(def, q.progress(quest));
      if (!o) return null;
      const npc = g.systems.has('npc') ? g.systems.get('npc') : null;
      const t = objectiveTarget(o, this.targets(), (id) => npc?.whereIs(id) ?? null);
      return t ? { ...t, quest } : null;
    } catch { return null; }
  }

  /** Goal for the local player (null = nothing to point at). */
  goal(): Goal | null {
    const t = this.target();
    if (!t) return null;
    const g = this.game;
    let here: string;
    try { here = g.player.entity.mapId; } catch { return null; }
    if (t.map === here) {
      const pt = this.pointOn(t);
      return pt ? { quest: t.quest, map: t.map, x: pt.x, y: pt.y, via: null, npc: t.npc ?? null } : null;
    }
    const key = `${here}>${t.map}`;
    let hop = this.routeCache.get(key);
    if (hop === undefined) {
      try { hop = nextHop((a, b) => g.world.findRoute(a, b), here, t.map); } catch { hop = null; }
      this.routeCache.set(key, hop);
    }
    if (!hop) return null;
    const c = warpCentre(hop);
    return { quest: t.quest, map: t.map, x: c.x, y: c.y, via: hop.to.map, npc: t.npc ?? null };
  }

  private pointOn(t: ObjectiveTarget): { x: number; y: number } | null {
    const g = this.game;
    try {
      if (t.npc && g.systems.has('npc')) {
        const e = g.systems.get('npc').entity(t.npc);
        if (e && e.mapId === t.map) return { x: e.x, y: e.y - 20 };
      }
      if (t.tx !== undefined && t.ty !== undefined) return { x: t.tx * TILE + TILE / 2, y: t.ty * TILE };
      const m = g.world.map(t.map);
      if (t.object) {
        const o = m.objectsOf(t.object)[0];
        if (o) { const [w] = g.world.objectDef(o.type).size ?? [1, 1]; return { x: (o.tx + w / 2) * TILE, y: o.ty * TILE - 6 }; }
      }
      if (t.spot) { const s = m.spot(t.spot); if (s) return { x: s.tx * TILE + TILE / 2, y: s.ty * TILE }; }
    } catch { /* fall through */ }
    return null;
  }
}
