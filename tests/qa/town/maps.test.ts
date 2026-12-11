/**
 * MAP AUDIT (qa-town): every real map, headless through the real world model.
 * - warps lead to an existing map + spot, arrival is walkable, the return warp lands within 2 tiles
 * - every `building` object's door has a warp and an interior; every interior has `entry` + an exit warp back
 * - every REQUIRED spot (cast.md Appendix B) exists and is reachable from every arrival spot (pockets list their flag)
 * - walkable pockets nobody can reach; spots on solid things; overlapping footprints; exits blocked
 * Findings are written to .scratch/qa-town/maps-audit.json; the test fails only on problems not in KNOWN.
 *
 * Run: npx vitest run tests/qa/town/maps.test.ts
 */
import { beforeAll, describe, expect, it } from 'vitest';
import type { Game } from '@/core/game';
import type { IMap } from '@/core/world';
import {
  arrivalSpots, chebyshev, distToArea, flood, footprint, harness, inArea, landing, realMaps, requiredSpots, solidKind,
  spotReached, warpLabel, writeOut,
} from './_town';

let g: Game;
const maps = new Map<string, IMap>();

beforeAll(async () => {
  const h = await harness(3);
  g = h.g;
  for (const id of realMaps(g)) { try { maps.set(id, g.world.map(id)); } catch { /* reported below */ } }
}, 120_000);

/** Owned, reported exceptions: substrings of problem lines (see docs/qa/town.md for ids). */
const KNOWN: string[] = [
  // farmhouse tiers 2-4: entered through the building system's redirect (map-farm REQUEST in integration_report)
  'int.farmhouse_2', 'int.farmhouse_3', 'int.farmhouse_4',
  // the Spirit Glade gate hollow is behind the mist veils (walk-through only on mist days, §12) — by design
  'walk@4,32→spirit_glade',
  // cedarhush N exit is a 6-tile cliff stair: the arrival spot is at its foot (QT-M3, polish, accepted)
  'walk@29,0→hollow_stair',
  // door.glasshouse stands on the locked upper step (rubble until farm.terrace.3) — by design
  'from door.glasshouse',
];
const known = (l: string): boolean => KNOWN.some((k) => l.includes(k));

describe('map audit', () => {
  it('every real map builds', () => {
    const ids = realMaps(g);
    const failed = ids.filter((id) => !maps.has(id));
    expect(ids.length).toBeGreaterThan(40);
    expect(failed).toEqual([]);
  });

  it('warps: target exists, arrival walkable, the way back lands within 2 tiles', () => {
    const problems: string[] = [];
    let checked = 0;
    for (const [id, m] of maps) {
      for (const w of m.warps) {
        const base = w.to.map.split(':')[0]!;
        if (base === 'depths') continue; // generated floors (depths system)
        if (!g.content.maps.has(base)) { problems.push(`${id}: ${warpLabel(w)}: target map does not exist`); continue; }
        if (g.content.maps.find(base)!.template) continue;
        const t = maps.get(w.to.map) ?? g.world.map(w.to.map);
        checked++;
        const at = landing(t, w);
        if (!at) { problems.push(`${id}: ${warpLabel(w)}: arrival spot missing`); continue; }
        if (!t.inBounds(at.tx, at.ty) || !t.isFree(at.tx, at.ty)) problems.push(`${id}: ${warpLabel(w)}: arrival ${at.tx},${at.ty} not free`);
        if (w.to.map === id) continue; // same-map pocket warps
        const back = t.warps.filter((b) => b.to.map === id);
        if (!back.length) { problems.push(`${id}: ${warpLabel(w)}: no warp back`); continue; }
        // the return warp nearest to where we arrived
        const nearest = back.map((b) => ({ b, d: distToArea(b, at) })).sort((a, b) => a.d - b.d)[0]!;
        const p = landing(m, nearest.b);
        if (!p) { problems.push(`${id}: ${warpLabel(w)}: way back ${warpLabel(nearest.b)} lands nowhere`); continue; }
        const d = distToArea(w, p);
        if (d > 2) problems.push(`${id}: ${warpLabel(w)}: way back (${warpLabel(nearest.b)}) lands ${d} tiles from this warp at ${p.tx},${p.ty}`);
      }
    }
    writeOut('maps-warps.json', { checked, problems });
    console.log(`warps checked ${checked}; problems ${problems.length}\n  ${problems.join('\n  ')}`);
    expect(checked).toBeGreaterThan(80);
    expect(problems.filter((l) => !known(l))).toEqual([]);
  });

  it('every building door has a warp and an interior with entry + exit back to its door spot', () => {
    const problems: string[] = [];
    let doors = 0;
    for (const [id, m] of maps) {
      for (const o of m.objectsOf('building')) {
        const def = g.world.objectDef(o.type);
        const d = def.props?.door as number[] | undefined;
        if (!Array.isArray(d)) continue;
        doors++;
        const tx = o.tx + d[0]!, ty = o.ty + d[1]!;
        const w = m.warps.find((x) => x.kind === 'door' && inArea(x, tx, ty + 1)) ?? m.warps.find((x) => inArea(x, tx, ty));
        const label = `${id}: ${o.type}@${o.tx},${o.ty} door ${tx},${ty}`;
        if (!w) { if (!o.type.includes('ruin') && !(def.props as Record<string, unknown>)?.broken && !o.state?.broken) problems.push(`${label}: no door warp`); continue; }
        const interior = (typeof o.state?.interior === 'string' ? o.state.interior : undefined) ?? w.to.map;
        const base = interior.split(':')[0]!;
        if (base === 'depths') continue;
        if (!g.content.maps.has(base)) { problems.push(`${label}: interior ${interior} does not exist`); continue; }
        if (g.content.maps.find(base)!.template) continue;
        const im = maps.get(interior) ?? g.world.map(interior);
        if (!im.spot('entry')) problems.push(`${label}: ${interior} has no entry spot`);
        const exit = im.warps.find((x) => x.to.map === id);
        if (!exit) { problems.push(`${label}: ${interior} has no exit warp to ${id}`); continue; }
        const spot = exit.to.spot ? m.spot(exit.to.spot) : undefined;
        if (!spot) { problems.push(`${label}: ${interior} exit targets missing spot ${exit.to.spot}`); continue; }
        if (!inArea(w, spot.tx, spot.ty)) problems.push(`${label}: exit lands at ${exit.to.spot} ${spot.tx},${spot.ty}, not on the door warp ${w.area.x},${w.area.y}`);
        // door mat: the exit warp should sit on the interior's bottom floor rows
        if (exit.area.y < im.height - 5) problems.push(`${label}: ${interior} exit mat at y${exit.area.y} is not near the bottom wall (h ${im.height})`);
      }
    }
    for (const [id, m] of maps) {
      if (!id.startsWith('int.')) continue;
      if (!m.spot('entry')) problems.push(`${id}: no entry spot`);
      if (!m.warps.some((w) => w.to.map !== id && w.kind === 'walk')) problems.push(`${id}: no walk exit warp`);
    }
    writeOut('maps-doors.json', { doors, problems });
    console.log(`building doors ${doors}; problems ${problems.length}\n  ${problems.join('\n  ')}`);
    expect(doors).toBeGreaterThan(25);
    expect(problems.filter((l) => !known(l))).toEqual([]);
  });

  it('every REQUIRED spot exists and is reachable from every arrival spot (pockets name their flag)', () => {
    const req = requiredSpots();
    const missing: string[] = [];
    const unreachable: string[] = [];
    const pockets: string[] = [];
    let n = 0;
    for (const [mapId, spots] of req) {
      if (mapId === 'offstage') continue;
      const m = maps.get(mapId);
      if (!m) { missing.push(`${mapId}: map missing (${spots.size} spots)`); continue; }
      const arrivals = arrivalSpots(m);
      const floods = arrivals.map((a) => ({ a, r: flood(m, [a]) }));
      for (const name of spots.keys()) {
        n++;
        const s = m.spot(name);
        if (!s) { missing.push(`${mapId}/${name}`); continue; }
        for (const { a, r } of floods) {
          const f = spotReached(m, r, s);
          if (f === undefined) unreachable.push(`${mapId}/${name} (${s.tx},${s.ty}) not reachable from ${a.name}`);
          else if (f) pockets.push(`${mapId}/${name} needs ${f} (from ${a.name})`);
        }
      }
    }
    writeOut('maps-required.json', { required: n, missing, unreachable, pockets: [...new Set(pockets)] });
    console.log(`required spots ${n}; missing ${missing.length}; unreachable ${unreachable.length}; pocket ${pockets.length}\n  ${[...missing, ...unreachable].join('\n  ')}`);
    expect(n).toBeGreaterThan(300);
    expect(missing.filter((l) => !known(l))).toEqual([]);
    expect(unreachable.filter((l) => !known(l))).toEqual([]);
  });

  it('lists walkable pockets nobody can reach, spots on solid things, overlapping footprints and blocked exits', () => {
    const pockets: string[] = [];
    const spotsSolid: string[] = [];
    const overlaps: string[] = [];
    const blockedExits: string[] = [];
    const usedSpots = new Set<string>();
    for (const n of g.content.npcs.all()) for (const s of n.schedules ?? []) for (const st of s.stops) usedSpots.add(`${st.map}/${st.spot}`);
    for (const [id, m] of maps) {
      const arrivals = arrivalSpots(m);
      const starts = arrivals.length ? arrivals : m.spots.slice(0, 1);
      const reach = flood(m, starts);
      // pockets: connected components of free tiles not reached
      const W = m.width;
      const seen = new Set<number>(reach.keys());
      for (let y = 0; y < m.height; y++) for (let x = 0; x < W; x++) {
        const k = y * W + x;
        if (seen.has(k) || !m.isFree(x, y) || m.terrainAt(x, y) === 'void') continue;
        const comp = flood(m, [{ tx: x, ty: y }], false);
        for (const c of comp.keys()) seen.add(c);
        if (comp.size < 4) continue;
        const inside = m.spots.filter((s) => comp.has(s.ty * W + s.tx)).map((s) => s.name);
        pockets.push(`${id}: ${comp.size} tiles near ${x},${y}${inside.length ? ` (spots: ${inside.slice(0, 6).join(', ')}${inside.length > 6 ? '…' : ''})` : ''}`);
      }
      // spots on solid tiles
      for (const s of m.spots) {
        const k = solidKind(g, m, s.tx, s.ty);
        if (!k || k === 'seat' || k === 'bed') continue;
        const o = m.objectAt(s.tx, s.ty);
        const used = usedSpots.has(`${id}/${s.name}`);
        spotsSolid.push(`${id}/${s.name} (${s.tx},${s.ty}) on ${k === 'terrain' ? `terrain ${m.terrainAt(s.tx, s.ty)}` : o?.type}${used ? ' [schedule stop]' : ''}`);
      }
      // overlapping footprints
      const owner = new Map<number, string>();
      for (const o of m.objectsIn({ x: 0, y: 0, w: m.width, h: m.height })) {
        for (const t of footprint(g, o)) {
          const k = t.ty * W + t.tx;
          const prev = owner.get(k);
          if (prev) overlaps.push(`${id}: ${o.type}@${o.tx},${o.ty} overlaps ${prev} at ${t.tx},${t.ty}`);
          else owner.set(k, `${o.type}@${o.tx},${o.ty}`);
        }
      }
      // exits: at least one tile of every walk exit is free and reached from the map's arrivals
      for (const w of m.warps) {
        if (w.kind !== 'walk' || w.to.map === id) continue;
        let ok = false;
        for (let y = w.area.y; y < w.area.y + w.area.h; y++) for (let x = w.area.x; x < w.area.x + w.area.w; x++) {
          if (spotReached(m, reach, { tx: x, ty: y }) !== undefined) ok = true;
        }
        if (!ok) blockedExits.push(`${id}: ${warpLabel(w)} not reachable from the map's arrivals`);
        let free = 0;
        for (let y = w.area.y; y < w.area.y + w.area.h; y++) for (let x = w.area.x; x < w.area.x + w.area.w; x++) if (m.isFree(x, y)) free++;
        if (free < Math.min(2, w.area.w * w.area.h)) blockedExits.push(`${id}: ${warpLabel(w)} only ${free} free tile(s)`);
      }
    }
    writeOut('maps-misc.json', { pockets, spotsSolid, overlaps, blockedExits });
    console.log(`pockets ${pockets.length}; spots on solid ${spotsSolid.length}; overlaps ${overlaps.length}; blocked exits ${blockedExits.length}`);
    console.log(['-- pockets', ...pockets, '-- spots on solid', ...spotsSolid, '-- overlaps', ...overlaps, '-- exits', ...blockedExits].join('\n'));
    expect(overlaps).toEqual([]);
    expect(blockedExits.filter((l) => !known(l))).toEqual([]);
    expect(spotsSolid.filter((l) => l.includes('[schedule stop]') && l.includes('on terrain'))).toEqual([]);
  });

  it('door spots sit on their door warp and arrival spots are not ON a warp that sends you straight back', () => {
    const problems: string[] = [];
    for (const [id, m] of maps) {
      for (const s of m.spots) {
        if (s.name.startsWith('door.')) {
          const w = m.warps.find((x) => inArea(x, s.tx, s.ty));
          if (!w) problems.push(`${id}/${s.name} (${s.tx},${s.ty}) is not on a warp`);
        }
        if (s.name.startsWith('from.') || s.name === 'entry') {
          const w = m.warps.find((x) => x.kind === 'walk' && inArea(x, s.tx, s.ty));
          if (w) problems.push(`${id}/${s.name} (${s.tx},${s.ty}) stands on walk warp ${warpLabel(w)}`);
        }
      }
      void chebyshev;
    }
    writeOut('maps-doorspots.json', problems);
    console.log(problems.join('\n'));
    expect(problems.filter((l) => !known(l))).toEqual([]);
  });
});
