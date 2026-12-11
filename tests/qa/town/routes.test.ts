/**
 * NPC ROUTE SKELETON (qa-town): for every villager, every schedule, every pair of consecutive stops (home → first
 * stop included), walk the route exactly like the npc agents do (world.findRoute across warps + A* per map, nearest
 * warp tile, allowAdjacent for solid destinations) and compare the travel time at walking pace (28 px per game
 * minute) with the time the villager has before their next departure.
 * Writes .scratch/qa-town/routes.json (+ .md). Fails on unroutable legs not in KNOWN.
 *
 * Run: npx vitest run tests/qa/town/routes.test.ts
 */
import { beforeAll, describe, expect, it } from 'vitest';
import type { Game } from '@/core/game';
import type { ScheduleStop } from '@/core/schema';
import type { TilePos } from '@/core/types';
import type { Warp } from '@/core/world';
import { orderStops } from '@/systems/npc/schedule';
import { UNSEEN_PACE, WALK_PX_PER_MIN } from '@/systems/npc/types';
import { harness, hhmm, mdTable, writeOut } from './_town';

let g: Game;
beforeAll(async () => { g = (await harness(3)).g; }, 120_000);

const DAY_END = 1560;
const pathCache = new Map<string, number | null>();

function pathLen(map: string, from: TilePos, to: TilePos, adjacent: boolean): number | null {
  const key = `${map}:${from.tx},${from.ty}>${to.tx},${to.ty}:${adjacent}`;
  if (pathCache.has(key)) return pathCache.get(key)!;
  const p = g.world.findPath(map, from, to, { maxSteps: 40000, allowAdjacent: adjacent });
  let len: number | null = null;
  if (p) {
    len = 0;
    let prev = from;
    for (const s of p) { len += Math.hypot(s.tx - prev.tx, s.ty - prev.ty) * 16; prev = s; }
  }
  pathCache.set(key, len);
  return len;
}

function warpTile(w: Warp, from: TilePos): TilePos {
  let best = { tx: w.area.x, ty: w.area.y }, bd = Infinity;
  for (let y = w.area.y; y < w.area.y + w.area.h; y++) for (let x = w.area.x; x < w.area.x + w.area.w; x++) {
    const d = Math.abs(x - from.tx) + Math.abs(y - from.ty);
    if (d < bd) { bd = d; best = { tx: x, ty: y }; }
  }
  return best;
}

export interface Walk { px: number; maps: string[]; problem?: string }
/** Walk from a spot to a spot the way the agents do. */
export function walk(from: { map: string; spot: string }, to: { map: string; spot: string }): Walk {
  const fm = g.world.map(from.map), tm = g.world.map(to.map);
  const fs = fm.spot(from.spot), ts = tm.spot(to.spot);
  if (!fs) return { px: 0, maps: [], problem: `missing spot ${from.map}/${from.spot}` };
  if (!ts) return { px: 0, maps: [], problem: `missing spot ${to.map}/${to.spot}` };
  let map = from.map; let pos: TilePos = { tx: fs.tx, ty: fs.ty };
  let px = 0; const maps = [map];
  if (from.map !== to.map) {
    const hops = g.world.findRoute(from.map, to.map);
    if (!hops) return { px, maps, problem: `no warp route ${from.map} → ${to.map}` };
    for (const h of hops) {
      const goal = warpTile(h.warp, pos);
      const l = pathLen(map, pos, goal, false);
      if (l === null) return { px, maps, problem: `no path on ${map} from ${pos.tx},${pos.ty} to warp ${goal.tx},${goal.ty} (→${h.warp.to.map})` };
      px += l;
      const dest = g.world.map(h.warp.to.map);
      const s = h.warp.to.spot ? dest.spot(h.warp.to.spot) : undefined;
      pos = { tx: s?.tx ?? h.warp.to.tx ?? 0, ty: s?.ty ?? h.warp.to.ty ?? 0 };
      map = h.warp.to.map; maps.push(map);
    }
  }
  const solid = tm.isSolid(ts.tx, ts.ty);
  const l = pathLen(map, pos, { tx: ts.tx, ty: ts.ty }, solid);
  if (l === null) return { px, maps, problem: `no path on ${map} from ${pos.tx},${pos.ty} to ${to.spot} ${ts.tx},${ts.ty}` };
  return { px: px + l, maps };
}

interface Leg { npc: string; plan: string; from: string; to: string; leave: number; due: number; travel: number; slack: number; maps: string[]; problem?: string }

describe('npc route skeleton', () => {
  it('a path exists between every pair of consecutive stops, in time at walking pace', () => {
    const legs: Leg[] = [];
    for (const def of g.content.npcs.all()) {
      const home = def.home;
      (def.schedules ?? []).forEach((sch, si) => {
        const stops = orderStops(sch.stops);
        const plan = sch.id ?? `#${si}`;
        let prev: ScheduleStop | { map: string; spot: string } = home;
        stops.forEach((st, i) => {
          const due = stops[i + 1]?.time ?? DAY_END;
          const p = prev; prev = st;
          if (st.map === 'offstage' || p.map === 'offstage') return;
          if (p.map === st.map && p.spot === st.spot) return;
          const w = walk(p, st);
          const travel = w.px / WALK_PX_PER_MIN;
          legs.push({
            npc: def.id, plan, from: `${p.map}/${p.spot}`, to: `${st.map}/${st.spot}`, leave: st.time, due, travel: Math.round(travel),
            slack: Math.round(due - st.time - travel), maps: w.maps, ...(w.problem ? { problem: w.problem } : {}),
          });
        });
      });
    }
    const broken = legs.filter((l) => l.problem);
    // villagers stroll on the player's map and hurry (×UNSEEN_PACE) where nobody watches: list both
    const late = legs.filter((l) => !l.problem && l.slack < 0);
    const lateUnseen = late.filter((l) => l.due - l.leave < l.travel / UNSEEN_PACE);
    const tight = legs.filter((l) => !l.problem && l.slack >= 0 && l.slack < 10 && l.travel > 5);
    writeOut('routes.json', { legs: legs.length, broken, late, lateUnseen, tight });
    const row = (l: Leg): (string | number)[] => [l.npc, l.plan, l.from, l.to, hhmm(l.leave), hhmm(l.due), l.travel, l.slack, l.problem ?? l.maps.join('>')];
    writeOut('routes.md', [
      `# Route skeleton — ${legs.length} legs, ${broken.length} unroutable, ${late.length} late at the visible stroll, ${lateUnseen.length} late even at the unseen hurry (×${UNSEEN_PACE}), ${tight.length} tight (<10 min slack)`,
      '', '## Late even when hurrying unseen', mdTable(['npc', 'plan', 'from', 'to', 'leave', 'next', 'min', 'slack', 'maps'], lateUnseen.map(row)),
      '', '## Unroutable', mdTable(['npc', 'plan', 'from', 'to', 'leave', 'next', 'min', 'slack', 'why'], broken.map(row)),
      '', '## Late (travel longer than the stop gap)', mdTable(['npc', 'plan', 'from', 'to', 'leave', 'next', 'min', 'slack', 'maps'], late.sort((a, b) => a.slack - b.slack).map(row)),
      '', '## Tight', mdTable(['npc', 'plan', 'from', 'to', 'leave', 'next', 'min', 'slack', 'maps'], tight.map(row)),
    ].join('\n'));
    console.log(`legs ${legs.length}; unroutable ${broken.length}; late ${late.length} (unseen pace: ${lateUnseen.length}); tight ${tight.length}`);
    console.log(broken.slice(0, 40).map((l) => `${l.npc}/${l.plan}: ${l.from} → ${l.to}: ${l.problem}`).join('\n'));
    console.log(late.slice(0, 60).map((l) => `${l.npc}/${l.plan}: ${l.from} → ${l.to} leave ${hhmm(l.leave)} next ${hhmm(l.due)} travel ${l.travel}m slack ${l.slack}`).join('\n'));
    expect(legs.length).toBeGreaterThan(1000);
    // QT-E1: the veil path is walked only on mist days, but A* grids ignore the weather (engine-repro.test.ts)
    // fix-town: the glade way needs `rite.grove` (warp lock + veils); before that Sable's mist plan fades offstage
    const KNOWN = ['sable/mist_grove: cedarhush/spirit_path.end → spirit_glade/sable.hollow'];
    expect(broken.map((l) => `${l.npc}/${l.plan}: ${l.from} → ${l.to}`).filter((x) => !KNOWN.includes(x))).toEqual([]);
    expect(lateUnseen.map((l) => `${l.npc}/${l.plan}: ${l.from} → ${l.to} @${hhmm(l.leave)}`)).toEqual([]);
  }, 300_000);
});
