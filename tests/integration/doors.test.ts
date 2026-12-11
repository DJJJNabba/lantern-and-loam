/**
 * Every exit and door warp on every real map (owner: glue): the target map exists and builds, the arrival spot exists
 * and is walkable, and the way back exists (an outdoor exit's neighbour has an exit back to this map that lands
 * near the warp; a building door's interior has a mat warp back to the `door.<id>` spot it came from).
 * Maps that other agents have not built yet are listed (gaps), not failed, unless a built map warps into nothing.
 *
 * Run: npx vitest run tests/integration/doors.test.ts
 */
import { beforeAll, describe, expect, it } from 'vitest';
import type { IMap, Warp } from '@/core/world';
import { createIntegrationGame, type Harness } from './_harness';

let h: Harness;
const realMap = (id: string) => !id.startsWith('dev.') && !id.startsWith('dev_');

beforeAll(async () => {
  h = await createIntegrationGame({ seed: 3 });
}, 60_000);

/**
 * Known, owned exceptions (reported in docs/design/integration_report.md). Each is a substring of a problem line.
 * - farmhouse tiers 2-4 are entered through the building system's door redirect (map-farm REQUEST), not a static warp.
 * - the Spirit Glade is reached by a mist path and left by its own south exit (map-wilds-a: confirm it is intended).
 * - hollow_stair is being built this wave (new-maps agent): its south exit lands 7 tiles from cedarhush's stairs.
 */
const KNOWN = ['int.farmhouse_2:', 'int.farmhouse_3:', 'int.farmhouse_4:', 'cedarhush: walk @4,32 → spirit_glade', 'cedarhush: walk @29,0 → hollow_stair',
  // a QA agent's release-probe content set (src/content/*/zzdemo_release.ts): a hut that only links one way
  'zzdemo.'];

interface Problem { from: string; warp: string; problem: string }

function land(m: IMap, w: Warp): { tx: number; ty: number } | null {
  if (w.to.spot) { const s = m.spot(w.to.spot); return s ? { tx: s.tx, ty: s.ty } : null; }
  if (w.to.tx !== undefined && w.to.ty !== undefined) return { tx: w.to.tx, ty: w.to.ty };
  return null;
}
const dist = (a: { x: number; y: number; w: number; h: number }, p: { tx: number; ty: number }) => {
  const dx = Math.max(a.x - p.tx, 0, p.tx - (a.x + a.w - 1)), dy = Math.max(a.y - p.ty, 0, p.ty - (a.y + a.h - 1));
  return Math.max(dx, dy);
};

function survey(): { problems: Problem[]; gaps: string[]; checked: number } {
  const g = h.g;
  const maps = g.content.maps.all().filter((d) => realMap(d.id) && !d.template).map((d) => d.id);
  const problems: Problem[] = [];
  const gaps = new Set<string>();
  let checked = 0;
  for (const id of maps) {
    let m: IMap;
    try { m = g.world.map(id); } catch (e) { problems.push({ from: id, warp: '-', problem: `map does not build: ${String(e)}` }); continue; }
    for (const w of m.warps) {
      const label = `${w.kind} @${w.area.x},${w.area.y} → ${w.to.map}${w.to.spot ? '/' + w.to.spot : ''}`;
      const base = w.to.map.split(':')[0]!;
      if (!g.content.maps.has(base)) { gaps.add(`${id}: ${label} (map not authored yet)`); continue; }
      const tdef = g.content.maps.find(base)!;
      if (tdef.template) { checked++; continue; } // instanced building interiors (farm buildings): checked by their owners
      let t: IMap;
      try { t = g.world.map(w.to.map); } catch (e) { problems.push({ from: id, warp: label, problem: `target does not build: ${String(e)}` }); continue; }
      checked++;
      const at = land(t, w);
      if (!at) { problems.push({ from: id, warp: label, problem: 'arrival spot missing' }); continue; }
      if (!t.inBounds(at.tx, at.ty) || t.isSolid(at.tx, at.ty)) problems.push({ from: id, warp: label, problem: `arrival ${at.tx},${at.ty} is solid / out of bounds` });
      // the way back
      const back = t.warps.filter((b) => b.to.map === id);
      if (!back.length) { problems.push({ from: id, warp: label, problem: `${w.to.map} has no warp back to ${id}` }); continue; }
      const near = back.some((b) => { const p = land(m, b); return !!p && dist(w.area, p) <= 4; });
      if (!near) problems.push({ from: id, warp: label, problem: `the way back from ${w.to.map} lands far from this warp (${back.map((b) => JSON.stringify(land(m, b))).join(' ')})` });
      if (w.kind === 'door' && w.to.spot === 'entry') {
        // building door: the outdoor spot `door.<interior>` should be in front of it and the interior mat lead there
        const spotBack = back.find((b) => b.to.spot?.startsWith('door.'));
        if (!spotBack) problems.push({ from: id, warp: label, problem: 'interior exit does not target a door.<id> spot' });
      }
    }
  }
  return { problems, gaps: [...gaps], checked };
}

describe('doors and exits', () => {
  it('every warp on every real map leads somewhere and back', () => {
    const r = survey();
    console.log(`checked ${r.checked} warps; ${r.gaps.length} lead to maps not authored yet:\n  ${r.gaps.join('\n  ')}`);
    if (r.problems.length) console.log(r.problems.map((p) => `${p.from}: ${p.warp}: ${p.problem}`).join('\n'));
    expect(r.checked).toBeGreaterThan(40);
    const lines = r.problems.map((p) => `${p.from}: ${p.warp}: ${p.problem}`);
    expect(lines.filter((l) => !KNOWN.some((k) => l.includes(k)))).toEqual([]);
  });

  it('round trip on foot: farm → terrace_road → kettlewick → pantry and back, through the real travel', async () => {
    const route = [['farm', 'terrace_road'], ['terrace_road', 'kettlewick'], ['kettlewick', 'int.pantry']] as const;
    for (const [from, to] of route) {
      const m = h.g.world.map(from);
      const w = m.warps.find((x) => x.to.map === to)!;
      expect(w, `${from} → ${to}`).toBeDefined();
      await h.g.world.travel(to, { ...(w.to.spot ? { spot: w.to.spot } : { tx: w.to.tx, ty: w.to.ty }) }, { transition: 'none' });
      expect(h.me.entity.mapId).toBe(to);
    }
    for (const [to, from] of [...route].reverse()) {
      const w = h.g.world.map(from).warps.find((x) => x.to.map === to)!;
      await h.g.world.travel(to, { ...(w.to.spot ? { spot: w.to.spot } : { tx: w.to.tx, ty: w.to.ty }) }, { transition: 'none' });
      expect(h.me.entity.mapId).toBe(to);
    }
  });
});
