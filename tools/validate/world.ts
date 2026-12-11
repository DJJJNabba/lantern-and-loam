/**
 * World checks: instantiate every non-template map headlessly through the real world model, then check spots,
 * warps, reachability, NPC schedules/homes, rite locations and the REQUIRED SPOTS of cast.md. Owner: devtools.
 */
import type { Game } from '@/core/game';
import type { IMap, Spot } from '@/core/world';
import type { NpcDef, RiteDef } from '@/core/schema';
import { Collector } from './types';
import { VIRTUAL_MAPS, nearest, requiredSpots } from './known';

export interface MapInfo {
  id: string;
  file: string;
  /** null when building failed or the world module is unavailable. */
  map: IMap | null;
  spots: Map<string, Spot>;
  /** Tiles reachable from the first spot (key ty*w+tx), or null. */
  reach: Set<number> | null;
  buildMs: number;
}

type WorldModule = typeof import('@/engine/world');

async function worldModule(c: Collector): Promise<WorldModule | null> {
  try { return await import('@/engine/world'); }
  catch (e) { c.warn('world-module', 'src/engine/world/index.ts', `world model failed to load, map checks skipped: ${(e as Error).message}`); return null; }
}

/** Build one map in its own fresh world, capturing the world's log lines (unknown terrain/objects, build errors). */
function buildMap(mod: WorldModule, c: Collector, id: string): { map: IMap | null; logs: string[] } {
  const logs: string[] = [];
  const fmt = (a: unknown[]) => a.map((x) => (x instanceof Error ? x.message : typeof x === 'string' ? x : JSON.stringify(x))).join(' ');
  const game = {
    content: c.data.content,
    debug: { enabled: false, params: {}, command: () => {}, run: () => undefined, log: (_ch: string, ...a: unknown[]) => { logs.push(fmt(a)); } },
    flags: { has: () => true, set: () => {}, all: () => [] },
  } as unknown as Game;
  try {
    const w = mod.createWorld(game);
    return { map: w.map(id), logs };
  } catch (e) {
    logs.push(`map "${id}" build threw ${(e as Error).message}`);
    return { map: null, logs };
  }
}

function bfs(map: IMap, start: Spot): Set<number> {
  const w = map.width; const seen = new Set<number>();
  const q: number[] = [];
  const push = (x: number, y: number) => {
    if (!map.inBounds(x, y)) return; const k = y * w + x;
    if (seen.has(k) || !map.isFree(x, y)) return; seen.add(k); q.push(k);
  };
  push(start.tx, start.ty);
  if (!seen.size) for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) push(start.tx + dx, start.ty + dy);
  while (q.length) {
    const k = q.pop()!; const x = k % w; const y = (k / w) | 0;
    push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1);
  }
  return seen;
}

/** A spot counts as reachable if its tile or an orthogonal neighbour is reachable (beds, seats, counters). */
function reachable(info: MapInfo, s: Spot): boolean {
  if (!info.reach || !info.map) return true;
  const w = info.map.width;
  return [[0, 0], [0, 1], [1, 0], [-1, 0], [0, -1]].some(([dx, dy]) => info.reach!.has((s.ty + dy) * w + s.tx + dx));
}

export async function checkWorld(root: Collector): Promise<Map<string, MapInfo>> {
  const c = root.in('world');
  const { content } = c.data;
  const out = new Map<string, MapInfo>();
  const mod = await worldModule(c);

  for (const def of content.maps.all()) {
    const key = `maps:${def.id}`;
    const info: MapInfo = { id: def.id, file: c.data.fileOf(key) ?? '', map: null, spots: new Map(), reach: null, buildMs: 0 };
    out.set(def.id, info);
    if (def.template || !mod) continue;
    const t0 = performance.now();
    const { map, logs } = buildMap(mod, c, def.id);
    info.buildMs = performance.now() - t0;
    for (const l of logs) {
      if (/build threw/.test(l)) c.error('map-build', key, l);
      else if (/unknown (terrain|object type)/.test(l)) c.error('map-unknown-id', key, l);
      else c.info('map-log', key, l);
    }
    if (!map) continue;
    info.map = map;
    for (const s of map.spots) {
      if (info.spots.has(s.name)) c.warn('spot-dup', key, `spot "${s.name}" declared twice`);
      info.spots.set(s.name, s);
      if (!map.inBounds(s.tx, s.ty)) c.error('spot-bounds', key, `spot "${s.name}" at ${s.tx},${s.ty} is outside the ${map.width}×${map.height} map`);
    }
    if (!map.spots.length) { c.warn('spot-none', key, 'map declares no spots (travel/NPCs need at least `default`)'); continue; }
    info.reach = bfs(map, map.spots[0]);
    for (const s of map.spots.slice(1)) {
      if (map.inBounds(s.tx, s.ty) && !reachable(info, s)) c.warn('spot-unreachable', key, `spot "${s.name}" (${s.tx},${s.ty}) is not reachable from "${map.spots[0].name}"`);
    }
  }

  // warps (after all maps are built, so targets can be checked)
  for (const info of out.values()) {
    if (!info.map) continue;
    const key = `maps:${info.id}`;
    for (const [i, wp] of info.map.warps.entries()) {
      const tgtId = wp.to.map.split(':')[0];
      const tgt = out.get(tgtId);
      const label = `warp[${i}] → ${wp.to.map}${wp.to.spot ? `@${wp.to.spot}` : wp.to.tx !== undefined ? `@${wp.to.tx},${wp.to.ty}` : ''}`;
      if (!tgt) { c.gap('missing-maps', key, `${label}: target map does not exist yet`); continue; }
      const a = wp.area;
      if (!info.map.inBounds(a.x, a.y) || !info.map.inBounds(a.x + a.w - 1, a.y + a.h - 1)) c.error('warp-area', key, `${label}: trigger area is outside the map`);
      if (!tgt.map) continue; // template or failed build
      let tx = wp.to.tx; let ty = wp.to.ty;
      if (wp.to.spot) {
        const s = tgt.spots.get(wp.to.spot);
        if (!s) { c.error('warp-spot', key, `${label}: spot "${wp.to.spot}" not on ${tgtId}${hintSpot(wp.to.spot, tgt)}`); continue; }
        tx = s.tx; ty = s.ty;
      } else if (tx === undefined) {
        const s = tgt.spots.get('default'); if (!s) { c.error('warp-spot', key, `${label}: no spot/tile given and ${tgtId} has no "default" spot`); continue; }
        tx = s.tx; ty = s.ty;
      }
      if (!tgt.map.isFree(tx!, ty!)) c.error('warp-landing', key, `${label}: lands on a blocked tile (${tx},${ty}, terrain ${tgt.map.terrainAt(tx!, ty!)})`);
      else if (tgt.map.warps.some((w2) => tx! >= w2.area.x && tx! < w2.area.x + w2.area.w && ty! >= w2.area.y && ty! < w2.area.y + w2.area.h && w2.kind === 'walk')) {
        c.warn('warp-loop', key, `${label}: lands inside a walk warp on ${tgtId} (instant bounce)`);
      }
    }
  }

  // NPC homes + schedules
  const seenSpot = new Set<string>();
  const npcSpot = (npc: string, mapId: string, spot: string, what: string) => {
    const key = `npcs:${npc}`;
    const dedupe = `${npc}|${mapId}|${spot}`;
    if (seenSpot.has(dedupe)) return;
    seenSpot.add(dedupe);
    const base = mapId.split(':')[0];
    if (VIRTUAL_MAPS.has(base)) return;
    const info = out.get(base);
    if (!info) return; // missing map: reported once per map below
    if (!info.map) return;
    const s = info.spots.get(spot);
    if (!s) { c.error('npc-spot', key, `${what}: spot "${spot}" not on map ${base}${hintSpot(spot, info)}`); return; }
    if (!reachable(info, s)) c.warn('npc-spot-unreachable', key, `${what}: spot "${spot}" on ${base} is not reachable`);
  };
  const missingMapUse = new Map<string, Set<string>>();
  const noteMap = (mapId: string, who: string) => {
    const base = mapId.split(':')[0];
    if (VIRTUAL_MAPS.has(base) || content.maps.has(base)) return;
    (missingMapUse.get(base) ?? missingMapUse.set(base, new Set()).get(base)!).add(who);
  };
  for (const n of content.npcs.all() as NpcDef[]) {
    if (n.home) { noteMap(n.home.map, `npcs:${n.id}`); npcSpot(n.id, n.home.map, n.home.spot, 'home'); }
    for (const [i, s] of (n.schedules ?? []).entries()) {
      let last = -1;
      for (const [j, st] of s.stops.entries()) {
        noteMap(st.map, `npcs:${n.id}`);
        npcSpot(n.id, st.map, st.spot, `schedule ${s.id ?? i} stop ${j}`);
        if (st.time < last) c.warn('schedule-order', `npcs:${n.id}`, `schedule ${s.id ?? i}: stop ${j} (${st.time}) is earlier than the previous stop (${last})`);
        last = st.time;
      }
    }
  }
  for (const r of content.rites.all() as RiteDef[]) {
    if (!r.location) continue;
    noteMap(r.location.map, `rites:${r.id}`);
    const info = out.get(r.location.map);
    if (info?.map && !info.spots.has(r.location.spot)) c.error('rite-spot', `rites:${r.id}`, `location spot "${r.location.spot}" not on ${r.location.map}`);
  }
  for (const [m, who] of missingMapUse) {
    const by = [...who].map((w) => w.split(':')[1]);
    c.gap('missing-maps', [...who][0], `map "${m}" does not exist yet (used by ${by.length}: ${by.slice(0, 8).join(', ')}${by.length > 8 ? ' …' : ''})`);
  }

  // REQUIRED SPOTS (cast.md Appendix B)
  for (const [mapId, spots] of requiredSpots()) {
    if (VIRTUAL_MAPS.has(mapId)) continue;
    const info = out.get(mapId);
    if (!info) { c.gap('required-spots', 'docs/design/cast.md', `map "${mapId}" missing: ${spots.size} required spot${spots.size === 1 ? '' : 's'} unplaced`); continue; }
    if (!info.map) continue;
    const missing = [...spots.keys()].filter((s) => !info.spots.has(s));
    if (missing.length) c.warn('required-spots', `maps:${mapId}`, `${missing.length}/${spots.size} REQUIRED spots missing: ${missing.join(', ')}`);
  }
  return out;
}

function hintSpot(spot: string, info: MapInfo): string {
  const n = nearest(spot, info.spots.keys(), 3);
  return n ? ` (did you mean "${n}"?)` : '';
}
