/**
 * Kettlewick regression guard: every cast.md REQUIRED SPOT exists, every spot / door / exit is reachable from
 * `default`, every building has its door warp + `door.<id>` spot, and the four world-graph exits exist.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { makeWorldTestGame } from '@/engine/world/testing';
import type { ObjectDef } from '@/core/schema/world';
import kettlewick from '../../kettlewick';
import { EXITS, PLOTS } from './plan';

const objMods = import.meta.glob('/src/content/objects/*.ts', { eager: true }) as Record<string, { default?: unknown }>;
const objects: ObjectDef[] = Object.entries(objMods)
  .filter(([p]) => !p.endsWith('.test.ts'))
  .flatMap(([, m]) => (Array.isArray(m.default) ? (m.default as ObjectDef[]) : []));

function build() {
  const { world } = makeWorldTestGame({ sample: false, maps: [kettlewick], objects });
  return { world, map: world.map('kettlewick') };
}

describe('kettlewick', () => {
  const { world, map } = build();
  const spots = new Map(map.spots.map((s) => [s.name, s]));

  it('places every REQUIRED SPOT from cast.md Appendix B', () => {
    const cast = readFileSync('docs/design/cast.md', 'utf8');
    const sec = cast.split('### `kettlewick`')[1]!.split('\n### ')[0]!;
    const req = [...sec.matchAll(/^\| `([^`]+)` \|/gm)].map((r) => r[1]!);
    expect(req.length).toBeGreaterThan(40);
    expect(req.filter((r) => !spots.has(r))).toEqual([]);
  });

  it('has a door warp and door spot for every building plot', () => {
    for (const [id, , , interior] of PLOTS) {
      const into = interior ?? (objects.find((o) => o.id === id)?.props?.interior as string);
      const name = `door.${into.replace(/^int\./, '')}`;
      const s = spots.get(name);
      expect(s, name).toBeDefined();
      expect(map.warps.some((w) => w.kind === 'door' && w.to.map === into && w.area.x === s!.tx && w.area.y === s!.ty), name).toBe(true);
      expect(map.isFree(s!.tx, s!.ty), `${name} front is clear`).toBe(true);
    }
  });

  it('has the four world-graph exits with arrival spots', () => {
    for (const e of EXITS) {
      expect(map.warps.some((w) => w.kind === 'walk' && w.to.map === e.to && w.to.spot === 'from.kettlewick')).toBe(true);
      expect(spots.has(`from.${e.to}`)).toBe(true);
    }
  });

  it('connects default to every spot, door and exit', () => {
    const start = spots.get('default')!;
    const bad: string[] = [];
    const go = (label: string, tx: number, ty: number) => {
      if (!world.findPath('kettlewick', { tx: start.tx, ty: start.ty }, { tx, ty }, { allowAdjacent: true, maxSteps: 60000 })) bad.push(label);
    };
    for (const s of map.spots) go(s.name, s.tx, s.ty);
    for (const w of map.warps) go(`warp→${w.to.map}`, w.area.x + (w.area.w >> 1), w.area.y + (w.area.h >> 1));
    expect(bad).toEqual([]);
  });

  it('builds deterministically', () => {
    const a = build().map, b = build().map;
    const sig = (m: typeof a) => JSON.stringify([m.spots, m.objectsIn({ x: 0, y: 0, w: m.width, h: m.height }).map((o) => [o.type, o.tx, o.ty])]);
    expect(sig(a)).toBe(sig(b));
  });
});
