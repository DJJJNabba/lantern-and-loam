import { describe, expect, it, vi } from 'vitest';
import { produce } from './draft';
import { StateHub } from './hub';
import { setIn } from './json';
import type { StatePatch } from './types';

/** Replays recorded ops on the original value and checks it equals the produced value. */
function replay<T>(base: T, ops: { path: (string | number)[]; value?: unknown; delete?: boolean }[]): unknown {
  let v: unknown = base;
  for (const o of ops) v = setIn(v, o.path, o.value, !!o.delete);
  return v;
}

describe('produce (recording draft)', () => {
  it('records sets and deletes, shares untouched subtrees', () => {
    const base = Object.freeze({ a: { n: 1 }, b: Object.freeze({ deep: Object.freeze({ x: 1 }) }), c: 3 }) as { a: { n: number; m?: number }; b: { deep: { x: number } }; c?: number };
    const { value, ops } = produce(base, (d) => { d.a.n = 2; d.a.m = 5; delete d.c; });
    expect(value).toEqual({ a: { n: 2, m: 5 }, b: { deep: { x: 1 } } });
    expect(value.b).toBe(base.b);
    expect(base.a.n).toBe(1);
    expect(ops).toEqual([{ path: ['a', 'n'], value: 2 }, { path: ['a', 'm'], value: 5 }, { path: ['c'], delete: true }]);
    expect(replay(base, ops)).toEqual(value);
  });

  it('no-op writes record nothing and keep identity', () => {
    const base = { a: 1, o: { x: 1 } };
    const r = produce(base, (d) => { d.a = 1; void d.o.x; });
    expect(r.ops).toEqual([]);
    expect(r.value).toBe(base);
  });

  it('handles push/pop and whole-array methods', () => {
    const base = { list: [3, 1, 2], items: [{ id: 'a' }, { id: 'b' }] };
    const { value, ops } = produce(base, (d) => {
      d.list.push(4);
      d.list.pop();
      d.list.push(9, 8);
      d.list.sort((a, b) => a - b);
      d.items.splice(0, 1);
      d.items[0].id = 'B';
    });
    expect(value).toEqual({ list: [1, 2, 3, 8, 9], items: [{ id: 'B' }] });
    expect(replay(base, ops)).toEqual(value);
    expect(Array.isArray(value.list)).toBe(true);
  });

  it('assigning drafts copies instead of aliasing, nested new objects are tracked', () => {
    const base = { a: { v: [1] }, b: null as null | { v: number[] }, m: {} as Record<string, { n: number[] }> };
    const { value, ops } = produce(base, (d) => {
      d.b = d.a;
      d.b.v.push(2);
      d.m.k = { n: [] };
      d.m.k.n.push(7);
    });
    expect(value.a.v).toEqual([1]);
    expect(value.b!.v).toEqual([1, 2]);
    expect(value.m.k.n).toEqual([7]);
    expect(replay(base, ops)).toEqual(value);
  });

  it('supports iteration, spread, keys, JSON and in', () => {
    const base = { o: { a: 1, b: 2 }, l: [1, 2, 3] };
    produce(base, (d) => {
      expect(Object.keys(d.o)).toEqual(['a', 'b']);
      expect({ ...d.o }).toEqual({ a: 1, b: 2 });
      expect([...d.l]).toEqual([1, 2, 3]);
      expect(d.l.map((x) => x * 2)).toEqual([2, 4, 6]);
      expect(JSON.stringify(d)).toBe(JSON.stringify(base));
      expect('a' in d.o).toBe(true);
      expect(d.l.length).toBe(3);
      expect(d.l.includes(2)).toBe(true);
    });
  });

  it('throws when a retained draft is used afterwards; throwing mutator commits nothing', () => {
    let kept: { a: number } | null = null;
    produce({ a: 1 }, (d) => { kept = d; });
    expect(() => { kept!.a = 2; }).toThrow(/after update/);
    const base = { a: 1 };
    expect(() => produce(base, (d) => { d.a = 2; throw new Error('x'); })).toThrow('x');
    expect(base.a).toBe(1);
  });
});

describe('StateHub', () => {
  it('update/patch/reset notify, emit patches and freeze values', () => {
    const hub = new StateHub();
    const s = hub.shared('farm', () => ({ counts: {} as Record<string, number>, list: [] as number[] }));
    const patches: StatePatch[] = [];
    hub.onPatch((p) => patches.push(p));
    const seen = vi.fn();
    s.onChange(seen);
    s.update((d) => { d.counts.turnip = 1; d.list.push(5); });
    expect(s.value).toEqual({ counts: { turnip: 1 }, list: [5] });
    expect(Object.isFrozen(s.value.counts)).toBe(true);
    expect(() => { (s.value.counts as Record<string, number>).x = 1; }).toThrow();
    expect(seen).toHaveBeenCalledWith(s.value, [['counts', 'turnip'], ['list', 0]]);
    s.patch(['counts', 'turnip'], undefined);
    expect(s.value.counts).toEqual({});
    s.reset({ counts: { a: 2 }, list: [] });
    expect(patches.map((p) => p.path)).toEqual([['counts', 'turnip'], ['list', 0], ['counts', 'turnip'], []]);
    expect(patches[2].delete).toBe(true);
    expect(patches[0]).toEqual({ store: 'farm', path: ['counts', 'turnip'], value: 1 });
  });

  it('mutators throw on non-authority, applyRemote works there', () => {
    let auth = true;
    const host = new StateHub({ isAuthority: () => auth });
    const guestHub = new StateHub({ isAuthority: () => false, localId: () => 'g1' });
    const hs = host.shared('x', () => ({ n: 0, tags: [] as string[] }));
    const gs = guestHub.shared('x', () => ({ n: 0, tags: [] as string[] }));
    host.onPatch((p) => guestHub.applyRemote(JSON.parse(JSON.stringify(p))));
    hs.update((d) => { d.n = 3; d.tags.push('a', 'b'); d.tags.reverse(); });
    expect(gs.value).toEqual(hs.value);
    expect(() => gs.update((d) => { d.n = 1; })).toThrow(/authority/);
    auth = false;
    expect(() => hs.patch(['n'], 1)).toThrow(/authority/);
  });

  it('per-player stores: lazy creation, onChange, snapshot visibility', () => {
    const hub = new StateHub({ localId: () => 'host' });
    const inv = hub.perPlayer('inv', () => ({ slots: [] as string[] }));
    const look = hub.perPlayer('look', () => ({ hat: 'none' }), { public: true });
    const fn = vi.fn();
    inv.onChange(fn);
    hub.addPlayer('host');
    hub.addPlayer('g1');
    inv.of('g1').update((d) => { d.slots.push('hoe'); });
    expect(fn).toHaveBeenCalledWith('g1', { slots: ['hoe'] }, [['slots', 0]]);
    expect(inv.local.value).toEqual({ slots: [] });
    look.of('host').patch(['hat'], 'straw');
    const snap = hub.snapshot('g1');
    expect(snap.players.g1.inv.value).toEqual({ slots: ['hoe'] });
    expect(snap.players.host.inv).toBeUndefined();
    expect(snap.players.host.look.value).toEqual({ hat: 'straw' });
  });

  it('snapshot/hydrate round-trips, migrates, keeps orphans and offline players', () => {
    const a = new StateHub();
    a.shared('keep', () => ({ v: 1 })).patch(['v'], 2);
    a.shared('temp', () => ({ t: 1 }), { persist: false });
    a.perPlayer('inv', () => ({ n: 0 })).of('host').patch(['n'], 4);
    a.perPlayer('inv', () => ({ n: 0 })).of('farmhand').patch(['n'], 9);
    a.removePlayer('farmhand');
    const snap = JSON.parse(JSON.stringify(a.snapshot(undefined, { persistOnly: true })));
    expect(snap.shared.temp).toBeUndefined();
    expect(snap.players.farmhand.inv.value).toEqual({ n: 9 });
    snap.shared.ghost = { v: 1, value: { g: true } };

    const b = new StateHub();
    const keep = b.shared('keep', () => ({ v: 0, extra: 'x' }), { version: 2, migrate: (old) => ({ ...(old as { v: number }), extra: 'migrated' }) });
    const inv = b.perPlayer('inv', () => ({ n: 0 }));
    const changed = vi.fn();
    keep.onChange(changed);
    b.hydrate(snap);
    expect(keep.value).toEqual({ v: 2, extra: 'migrated' });
    expect(changed).toHaveBeenCalled();
    expect(inv.local.value).toEqual({ n: 4 });
    expect(inv.of('farmhand').value).toEqual({ n: 9 });
    // a store unknown to this session survives into the next save, and is adopted when declared later
    expect(b.snapshot().shared.ghost.value).toEqual({ g: true });
    expect(b.shared('ghost', () => ({ g: false })).value).toEqual({ g: true });
  });

  it('resetAll returns to initial values', () => {
    const hub = new StateHub();
    const s = hub.shared('s', () => ({ n: 0 }));
    const p = hub.perPlayer('p', () => ({ n: 0 }));
    s.patch(['n'], 5); p.local.patch(['n'], 5); p.of('other').patch(['n'], 1);
    hub.resetAll();
    expect(s.value.n).toBe(0);
    expect(p.local.value.n).toBe(0);
    expect(hub.players()).toEqual(['host']);
  });
});
