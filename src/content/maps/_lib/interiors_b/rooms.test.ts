/**
 * map-interiors-b: every home builds cleanly through the real world model, places every piece, declares every
 * cast.md Appendix B REQUIRED SPOT, and every spot is reachable from `entry` (tile or orthogonal neighbour).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { ObjectDef } from '@/core/schema/world';
import { makeWorldTestGame } from '@/engine/world/testing';
import type { RoomMapDef } from './room';

const objectMods = import.meta.glob<{ default: ObjectDef[] }>('/src/content/objects/*.ts', { eager: true });
const roomMods = import.meta.glob<{ default: RoomMapDef }>('/src/content/maps/int_*.ts', { eager: true });

const IDS = ['quince_house', 'thane_house', 'hask_house', 'brandt_house', 'wick_cottage', 'maren_house', 'lamp_loft',
  'courier_loft', 'reed_farmstead', 'ranger_cabin', 'pasture_hut', 'ferry_hut'].map((s) => `int.${s}`);

function requiredSpots(): Map<string, string[]> {
  const md = readFileSync(join(process.cwd(), 'docs/design/cast.md'), 'utf8');
  const out = new Map<string, string[]>();
  let cur: string | null = null;
  for (const line of md.slice(md.indexOf('# Appendix B')).split('\n')) {
    const h = /^### `([^`]+)`/.exec(line);
    if (h) { cur = h[1]; out.set(cur, []); continue; }
    const r = /^\| `([^`]+)` \|/.exec(line);
    if (r && cur) out.get(cur)!.push(r[1]);
  }
  return out;
}

const objects = Object.values(objectMods).flatMap((m) => (Array.isArray(m.default) ? m.default : []));
const rooms = Object.values(roomMods).map((m) => m.default).filter((d) => d && 'spec' in d && IDS.includes(d.id));
const req = requiredSpots();

describe('map-interiors-b homes', () => {
  it('all twelve homes exist', () => {
    expect(rooms.map((r) => r.id).sort()).toEqual([...IDS].sort());
  });

  for (const def of rooms) {
    it(`${def.id} is sound`, () => {
      const { world } = makeWorldTestGame({ sample: false, maps: [def], objects });
      const map = world.map(def.id);
      const s = def.spec;
      const W = map.width, H = map.height;
      expect(W <= 24 && H <= 18, `${W}x${H}`).toBe(true);
      for (const r of s.plan) expect(r.length).toBe(W);
      for (let x = 0; x < W; x++) for (const y of [0, H - 1]) expect(map.terrainAt(x, y)).toBe('void');
      for (const [type, x, y] of s.furn) expect(map.objectAt(x, y)?.type, `${type}@${x},${y}`).toBe(type);
      const names = new Set(map.spots.map((p) => p.name));
      for (const n of req.get(def.id) ?? []) expect(names.has(n), `required spot ${n}`).toBe(true);
      const entry = map.spots.find((p) => p.name === 'entry')!;
      expect(map.spots[0].name).toBe('entry');
      const seen = new Set<number>([entry.ty * W + entry.tx]);
      const q = [...seen];
      while (q.length) {
        const k = q.pop()!; const x = k % W, y = (k / W) | 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy, nk = ny * W + nx;
          if (map.inBounds(nx, ny) && !seen.has(nk) && map.isFree(nx, ny)) { seen.add(nk); q.push(nk); }
        }
      }
      for (const p of map.spots) {
        const ok = [[0, 0], [0, 1], [1, 0], [-1, 0], [0, -1]].some(([dx, dy]) => seen.has((p.ty + dy) * W + p.tx + dx));
        expect(ok, `spot ${p.name} reachable`).toBe(true);
      }
      const warp = map.warps.find((w) => w.to.map === s.host);
      expect(warp?.to.spot).toBe(`door.${def.id.slice(4)}`);
      expect(map.objectAt(warp!.area.x, warp!.area.y)?.type).toMatch(/^furn\.entry_mat/);
    });
  }
});
