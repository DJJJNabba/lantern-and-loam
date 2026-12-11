import { describe, expect, it } from 'vitest';
import { applyOps, produce } from './draft';
import { StateHub } from './hub';
import { clone, deepEqual, setIn } from './json';
import type { StatePatch } from './types';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

/** Replays recorded ops with setIn (the guest's applyRemote path) after a JSON round trip. */
function replay(base: unknown, ops: { path: (string | number)[]; value?: unknown; delete?: boolean }[]): unknown {
  let v: unknown = clone(base);
  for (const o of JSON.parse(JSON.stringify(ops)) as typeof ops) v = setIn(v, o.path, o.value, !!o.delete);
  return v;
}
const json = (v: unknown) => JSON.parse(JSON.stringify(v));

function check<T>(base: T, fn: (d: T) => void): T {
  const r = produce(base, fn);
  expect(json(replay(base, r.ops))).toEqual(json(r.value));
  expect(deepEqual(applyOps(base, r.ops), r.value)).toBe(true);
  return r.value;
}

describe('draft: plain-JS mutation patterns are all recorded', () => {
  it('`??=` then push through the returned reference (the reported bug)', () => {
    const v = check({ m: {} as Record<string, number[]> } as Any, (d) => { (d.m.a ??= []).push(1, 2); (d.list ??= []).push('x'); });
    expect(v).toEqual({ m: { a: [1, 2] }, list: ['x'] });
  });
  it('`??=` then push through the draft, and both', () => {
    const v = check({} as Any, (d) => { d.l ??= []; d.l.push(1); const o = (d.o ??= { n: 0 }); o.n = 5; d.o.k = 1; });
    expect(v.l).toEqual([1]);
    expect(v.o.k).toBe(1);
    expect(v.o.n).toBe(5);
  });
  it('nested object created raw then mutated raw and via draft', () => {
    const v = check({ a: 1 } as Any, (d) => {
      const o: Any = { inner: { list: [] } };
      d.x = o;
      o.inner.list.push({ id: 1 });
      o.extra = true;
      delete o.inner.gone;
      d.y = { z: {} };
      d.y.z.w = 3;
    });
    expect(v).toEqual({ a: 1, x: { inner: { list: [{ id: 1 }] }, extra: true }, y: { z: { w: 3 } } });
  });
  it('splice/sort/reverse/length/shift/unshift/fill/copyWithin', () => {
    const v = check({ l: [5, 3, 1, 4], o: [{ id: 'a' }, { id: 'b' }, { id: 'c' }] } as Any, (d) => {
      d.l.sort((a: number, b: number) => a - b);
      d.l.splice(1, 1, 9, 10);
      d.l.length = 3;
      d.l.reverse();
      d.o.shift();
      d.o.unshift({ id: 'z' });
      d.o[2].id = 'C';
      d.l.fill(0, 1);
      d.l.copyWithin(0, 1);
      d.l.length = 5; // growth fills null
    });
    expect(v.l).toEqual([0, 0, 0, null, null]);
    expect(v.o).toEqual([{ id: 'z' }, { id: 'b' }, { id: 'C' }]);
  });
  it('a held draft keeps working after its array was re-ordered (path resolved by identity)', () => {
    const base = { items: [{ id: 'a', n: 0 }, { id: 'b', n: 0 }] };
    const v = check(base, (d) => {
      const a = d.items[0];
      a.n = 1;
      d.items.unshift({ id: 'new', n: 0 });
      a.n = 2; // now at index 1
      d.items.sort((x, y) => (x.id < y.id ? 1 : -1));
      a.n = 3;
      const b = d.items.find((x) => x.id === 'b')!;
      b.n = 7;
    });
    expect(v.items.find((x) => x.id === 'a')!.n).toBe(3);
    expect(v.items.find((x) => x.id === 'new')!.n).toBe(0);
    expect(v.items.find((x) => x.id === 'b')!.n).toBe(7);
  });
  it('writes through a removed draft do not leak into the document', () => {
    const v = check({ m: { k: { n: 1 } }, l: [{ n: 1 }, { n: 2 }] } as Any, (d) => {
      const k = d.m.k; k.n = 2; delete d.m.k; k.n = 3;
      const first = d.l[0]; d.l.shift(); first.n = 99;
      const r = d.l[0]; d.l[0] = { n: 5 }; r.n = 6;
    });
    expect(v).toEqual({ m: {}, l: [{ n: 5 }] });
  });
  it('delete, Map-like dictionaries, Object.assign, entries', () => {
    const v = check({ dict: { a: 1, b: 2, c: 3 } } as Any, (d) => {
      delete d.dict.b;
      for (const [k, n] of Object.entries(d.dict) as [string, number][]) d.dict[k] = n * 10;
      Object.assign(d.dict, { z: 26 });
      d.dict.u = undefined;
      d.dict.c = undefined;
    });
    expect(v).toEqual({ dict: { a: 10, z: 26 } });
  });
  it('array holes are normalised to null on every replica', () => {
    const v = check({ l: [1, 2, 3] } as Any, (d) => { delete d.l[0]; d.l[5] = 6; d.l[1] = undefined; d.l.pop(); });
    expect(v.l).toEqual([null, null, 3, null, null]);
  });
  it('assigning drafts and frozen values copies, never aliases', () => {
    const shared = Object.freeze({ q: 1 });
    const v = check({ a: { v: [1] } } as Any, (d) => { d.b = d.a; d.b.v.push(2); d.c = shared; d.c.q = 2; d.e = { inner: d.a }; d.a.v.push(3); });
    expect(v.a.v).toEqual([1, 3]);
    expect(v.b.v).toEqual([1, 2]);
    expect(v.c.q).toBe(2);
    expect(shared.q).toBe(1);
    expect(v.e.inner.v).toEqual([1]);
  });
  it('non-plain values are reported', () => {
    const warns: string[] = [];
    produce({} as Any, (d) => { d.m = new Map(); }, { warn: (m) => warns.push(m) });
    expect(warns[0]).toMatch(/Map/);
  });
});

// ------------------------------------------------------------------ property-based host vs guest

function mulberry(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** A random mutation of a random node, using every JS pattern we support. */
function randomMutation(r: () => number, d: Any, held: Any[]): void {
  const KEYS = ['a', 'b', 'c', 'list', 'm', 'n'];
  const pick = <T>(xs: T[]): T => xs[Math.floor(r() * xs.length)];
  const rv = (depth: number): unknown => {
    const k = r();
    if (depth > 2 || k < 0.4) return pick([1, 2, 'x', true, null, 0]);
    if (k < 0.7) return [rv(depth + 1), rv(depth + 1)];
    return { [pick(KEYS)]: rv(depth + 1) };
  };
  // walk to a random container
  let node = d;
  for (let i = 0; i < 4 && r() < 0.7; i++) {
    const keys = Object.keys(node);
    if (!keys.length) break;
    const next = node[pick(keys)];
    if (next === null || typeof next !== 'object') break;
    node = next;
  }
  if (r() < 0.15) held.push(node);
  if (held.length && r() < 0.15) node = pick(held); // write through a previously held (maybe moved/removed) draft
  const op = Math.floor(r() * 14);
  if (Array.isArray(node)) {
    switch (op) {
      case 0: node.push(rv(0)); break;
      case 1: node.pop(); break;
      case 2: node.splice(Math.floor(r() * (node.length + 1)), Math.floor(r() * 2), rv(0)); break;
      case 3: node.sort((x: unknown, y: unknown) => JSON.stringify(x).localeCompare(JSON.stringify(y))); break;
      case 4: node.reverse(); break;
      case 5: node.length = Math.floor(r() * (node.length + 2)); break;
      case 6: node.unshift(rv(0)); break;
      case 7: node.shift(); break;
      case 8: { const raw: Any = []; node.push(raw); raw.push(rv(0)); break; }
      case 9: if (node.length) delete node[Math.floor(r() * node.length)]; break;
      default: node[Math.floor(r() * (node.length + 1))] = rv(0);
    }
  } else {
    const k = pick(KEYS);
    switch (op) {
      case 0: case 1: delete node[k]; break;
      case 2: { const l = (node[k] ??= []); if (Array.isArray(l)) l.push(rv(0)); break; }
      case 3: { const o = (node[k] ??= {}); if (o && typeof o === 'object' && !Array.isArray(o)) o[pick(KEYS)] = rv(0); break; }
      case 4: { const raw: Any = {}; node[k] = raw; raw.x = rv(0); raw.y = [rv(0)]; raw.y.push(1); break; }
      case 5: { const other = node[pick(KEYS)]; if (other && typeof other === 'object') node[k] = other; break; }
      case 6: Object.assign(node, { [k]: rv(0) }); break;
      default: node[k] = rv(0);
    }
  }
}

describe('draft: property-based host/guest equality', () => {
  it('random mutation sequences replicate exactly through JSON patches', () => {
    for (let seed = 1; seed <= Number(process.env.DRAFT_SEEDS ?? 300); seed++) {
      const r = mulberry(seed);
      const host = new StateHub({ isAuthority: () => true, verify: false });
      const guest = new StateHub({ isAuthority: () => false, localId: () => 'g' });
      const hs = host.shared('s', () => ({ a: { list: [1, 2] }, b: [] } as Any));
      const gs = guest.shared('s', () => ({ a: { list: [1, 2] }, b: [] } as Any));
      const patches: StatePatch[] = [];
      host.onPatch((p) => { patches.push(p); guest.applyRemote(JSON.parse(JSON.stringify(p))); });
      for (let u = 0; u < 12; u++) {
        const held: Any[] = [];
        const n = 1 + Math.floor(r() * 8);
        hs.update((d) => { for (let i = 0; i < n; i++) randomMutation(r, d, held); });
        if (!deepEqual(json(hs.value), json(gs.value))) {
          throw new Error(`seed ${seed} update ${u}: host ${JSON.stringify(hs.value)} != guest ${JSON.stringify(gs.value)}`);
        }
        // a guest joining now from a snapshot sees the same thing
        expect(json(host.snapshot('g').shared.s.value)).toEqual(json(gs.value));
      }
      expect(patches.every((p) => p.path.length > 0)).toBe(true); // never needed the full-replacement safety net
    }
  });
});
