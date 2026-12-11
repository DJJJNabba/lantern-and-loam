/**
 * Interiors A — every room builds with all its furniture placed, has `entry` + an exit warp home, every REQUIRED
 * spot (cast.md Appendix B) exists and is reachable from `entry`, and shops have their zone.
 *   npx vitest run src/content/maps/_lib/interiors_a
 */
import { describe, expect, it } from 'vitest';
import type { MapDef, ObjectDef } from '@/core/schema/world';
import type { MapBuilder } from '@/core/world';
import { makeWorldTestGame } from '@/engine/world/testing';
import furnArch from '@/content/objects/furn_arch';
import furnHome from '@/content/objects/furn_home';
import furnLight from '@/content/objects/furn_light';
import furnShop from '@/content/objects/furn_shop';
import furnStations from '@/content/objects/furn_stations';
import structVillage from '@/content/objects/struct_village';
import { HOSTS, REQUIRED, SHOPS } from './required';

const mods = import.meta.glob('../../int_*.ts', { eager: true }) as Record<string, { default: MapDef }>;
const DEFS = Object.values(mods).map((m) => m.default).filter((d) => d.id in HOSTS);
const OBJECTS: ObjectDef[] = [...furnArch, ...furnHome, ...furnLight, ...furnShop, ...furnStations, ...(structVillage as ObjectDef[])];

/** Wrap build() so every refused `m.object` call is recorded. */
function recording(def: MapDef, fails: string[]): MapDef {
  return {
    ...def,
    build(m, ctx) {
      const proxy = new Proxy(m, {
        get(t, p) {
          if (p === 'object') {
            return (type: string, tx: number, ty: number, st?: never) => {
              const ok = t.object(type, tx, ty, st);
              if (!ok) fails.push(`${type}@${tx},${ty}`);
              return ok;
            };
          }
          const v = (t as unknown as Record<string | symbol, unknown>)[p];
          return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(t) : v;
        },
      }) as MapBuilder;
      def.build(proxy, ctx);
    },
  };
}

describe('interiors A', () => {
  it('has all twelve rooms', () => {
    expect(DEFS.map((d) => d.id).sort()).toEqual(Object.keys(HOSTS).sort());
  });

  for (const def of DEFS) {
    it(`${def.id}: builds, spots reachable, exit home`, () => {
      const fails: string[] = [];
      const { world } = makeWorldTestGame({ objects: OBJECTS, maps: [recording(def, fails)], sample: false });
      const map = world.map(def.id);
      expect(fails, 'objects refused by the builder').toEqual([]);
      expect(def.kind).toBe('indoor');
      expect(map.width).toBeLessThanOrEqual(24);
      expect(map.height).toBeLessThanOrEqual(18);

      // flood fill from entry
      const entry = map.spot('entry');
      expect(entry, 'entry spot').toBeTruthy();
      const W = map.width, seen = new Uint8Array(W * map.height);
      const q: number[] = [entry!.tx + entry!.ty * W];
      expect(map.isSolid(entry!.tx, entry!.ty)).toBe(false);
      seen[q[0]] = 1;
      while (q.length) {
        const i = q.pop()!, x = i % W, y = (i / W) | 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy;
          if (!map.inBounds(nx, ny) || map.isSolid(nx, ny)) continue;
          const j = nx + ny * W;
          if (!seen[j]) { seen[j] = 1; q.push(j); }
        }
      }
      const reach = (x: number, y: number): boolean => map.inBounds(x, y) && seen[x + y * W] === 1;

      // exit warp back to the host map's door spot, reachable, entry not on it
      const id = def.id.slice(4);
      const exit = map.warps.find((w) => w.to.map === HOSTS[def.id] && w.to.spot === `door.${id}`);
      expect(exit, `exit warp -> ${HOSTS[def.id]} door.${id}`).toBeTruthy();
      expect(exit!.kind).toBe('walk');
      let exitReach = false;
      for (let y = exit!.area.y; y < exit!.area.y + exit!.area.h; y++) {
        for (let x = exit!.area.x; x < exit!.area.x + exit!.area.w; x++) {
          if (reach(x, y)) exitReach = true;
          expect(x === entry!.tx && y === entry!.ty, 'entry inside exit warp').toBe(false);
        }
      }
      expect(exitReach, 'exit reachable').toBe(true);

      // required spots
      const tiles = new Map<string, string>();
      for (const name of REQUIRED[def.id] ?? []) {
        const s = map.spot(name);
        expect(s, `spot ${name}`).toBeTruthy();
        const key = `${s!.tx},${s!.ty}`;
        expect(tiles.get(key), `${name} shares a tile with ${tiles.get(key)}`).toBeUndefined();
        tiles.set(key, name);
        if (map.isSolid(s!.tx, s!.ty)) {
          // allowed only ON a seat or bed object, with a reachable side
          const o = map.objectAt(s!.tx, s!.ty);
          const beh = o ? world.objectDef(o.type).behavior : undefined;
          expect(beh === 'seat' || beh === 'bed', `${name} is on a solid ${o?.type ?? 'terrain'} tile`).toBe(true);
          const side = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => reach(s!.tx + dx, s!.ty + dy));
          expect(side, `${name} (on ${o?.type}) has no reachable side`).toBe(true);
        } else {
          expect(reach(s!.tx, s!.ty), `${name} unreachable from entry`).toBe(true);
        }
      }

      // shop zone over reachable customer tiles
      const shop = SHOPS[def.id];
      if (shop) {
        const z = map.zones.find((zz) => zz.id === `shop.${shop}`);
        expect(z, `zone shop.${shop}`).toBeTruthy();
        let ok = false;
        for (let y = z!.area.y; y < z!.area.y + z!.area.h; y++) for (let x = z!.area.x; x < z!.area.x + z!.area.w; x++) ok ||= reach(x, y);
        expect(ok, 'shop zone reachable').toBe(true);
      }
    });
  }
});
