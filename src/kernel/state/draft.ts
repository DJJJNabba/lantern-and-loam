/**
 * Recording copy-on-write draft (a tiny immer). `produce(base, d => { ... })` runs the mutator against a Proxy draft
 * and returns the new value (unchanged subtrees are shared with `base`) plus the list of ops it recorded.
 *
 * Guarantee: replaying the recorded ops on `base` (in order, with `setIn`) yields exactly the produced value. Every
 * plain-JS mutation made inside the mutator is captured, including:
 *  - sets / deletes / `in` / `Object.keys` / spread / iteration on objects and arrays at any depth;
 *  - array `push`/`pop`/index writes/`length` (index/length ops) and `splice/shift/unshift/sort/reverse/fill/copyWithin`
 *    (ONE whole-array replacement op);
 *  - values assigned from plain JS and mutated afterwards through the ORIGINAL reference, e.g.
 *    `(d.list ??= []).push(x)`, `(d.byId[k] ??= {}).n = 1`, `const o = {}; d.a = o; o.b = 1;` — the assigned value is
 *    cloned into the document; when the mutator returns, changes made to the original are diffed and recorded;
 *  - drafts held across moves: `const a = d.items[0]; d.items.unshift(x); a.n = 1` records `items.1.n` (paths are
 *    resolved by identity when written, never cached); writes through a draft that was removed from the document
 *    are no-ops for the document (exactly like mutating a removed plain object).
 * Normalisation (JSON has no holes/undefined): deleting a non-last array index stores `null`; growing an array past
 * its length (index write or `length =`) fills the gap with `null`; `undefined` on an object key deletes it.
 * Assigning a draft copies it (`d.a = d.b` never aliases). Only plain objects/arrays/primitives are JSON: other
 * objects (Map, Set, Date, class instances) are reported through `opts.warn` and stored as their own enumerable keys.
 * Drafts are revoked when the mutator returns: writing through a retained draft throws.
 */
import type { StorePath } from '@/core/net';
import { clone, isObj, type Obj } from './json';

export interface RecordedOp { path: StorePath; value?: unknown; delete?: boolean }

export interface ProduceOptions {
  /** Called for suspicious writes (non-plain objects). */
  warn?: (message: string) => void;
}

interface Assigned { raw: Obj; copy: Obj; parent: DraftState; key: string | number }
interface Root {
  ops: RecordedOp[];
  revoked: boolean;
  /** Plain values assigned in this produce (raw user object -> the clone placed in the document). */
  assigned: Assigned[];
  /** Document node (base or copy) -> its draft, so a node keeps ONE draft even after it moved. */
  nodes: Map<object, { state: DraftState; proxy: Obj }>;
  warn?: (m: string) => void;
}
interface DraftState {
  base: Obj;
  copy: Obj | null;
  parent: DraftState | null;
  key: string | number;
  isArray: boolean;
  children: Map<string, { state: DraftState; proxy: Obj }>;
  root: Root;
}

const WHOLE_ARRAY = new Set(['splice', 'shift', 'unshift', 'sort', 'reverse', 'fill', 'copyWithin']);
const drafts = new WeakMap<object, DraftState>();
const INDEX = /^(0|[1-9]\d*)$/;

export const isDraft = (v: unknown): boolean => isObj(v) && drafts.has(v);

const current = (s: DraftState): Obj => s.copy ?? s.base;
const normKey = (s: DraftState, key: string): string | number => (s.isArray && INDEX.test(key) ? Number(key) : key);
const shallow = (v: Obj): Obj => (Array.isArray(v) ? (v.slice() as unknown as Obj) : { ...v });
const hasOwn = (o: object, k: PropertyKey): boolean => Object.prototype.hasOwnProperty.call(o, k);

function isPlain(v: Obj): boolean {
  if (Array.isArray(v)) return true;
  const p = Object.getPrototypeOf(v);
  return p === Object.prototype || p === null;
}

/** Key under which `node` sits in `container` (tries `hint` first), or undefined. */
function keyOf(container: Obj, node: unknown, hint: string | number): string | number | undefined {
  if (container[hint as string] === node) return hint;
  if (Array.isArray(container)) { const i = container.indexOf(node); return i < 0 ? undefined : i; }
  for (const k of Object.keys(container)) if (container[k] === node) return k;
  return undefined;
}

/** Current path of a draft in the document (re-resolved by identity), or null when it was removed. */
function locate(s: DraftState): StorePath | null {
  if (!s.parent) return [];
  const pp = locate(s.parent);
  if (!pp) return null;
  const k = keyOf(current(s.parent), current(s), s.key);
  if (k === undefined) return null;
  s.key = k;
  return [...pp, k];
}

/** Make `s` writable (copy-on-write up the spine). Returns its path, or null when detached (write is local only). */
function prepareWrite(s: DraftState): StorePath | null {
  const path = locate(s);
  if (!s.copy) {
    s.copy = shallow(s.base);
    const known = s.root.nodes.get(s.base);
    if (known?.state === s) s.root.nodes.set(s.copy, known);
    if (path && s.parent) {
      prepareWrite(s.parent);
      (s.parent.copy as Obj)[s.key as string] = s.copy;
    }
  }
  return path;
}

function guard(s: DraftState): void {
  if (s.root.revoked) throw new Error('[state] draft used after update() returned - do not keep draft references');
}

/** Value to store for an assignment: drafts are copied, plain values cloned (and remembered for the final diff). */
function adopt(s: DraftState, key: string | number, value: unknown): unknown {
  if (!isObj(value)) return value;
  if (isDraft(value)) return clone(value);
  if (!isPlain(value)) s.root.warn?.(`[state] non-JSON value (${Object.getPrototypeOf(value)?.constructor?.name ?? 'object'}) stored at key "${String(key)}": only plain objects/arrays are kept`);
  const copy = clone(value);
  if (!Object.isFrozen(value)) s.root.assigned.push({ raw: value, copy, parent: s, key });
  return copy;
}

function record(s: DraftState, path: StorePath | null, op: RecordedOp): void {
  if (path) s.root.ops.push({ ...op, path });
}

function makeDraft(base: Obj, parent: DraftState | null, key: string | number, root: Root): { state: DraftState; proxy: Obj } {
  const state: DraftState = { base, copy: null, parent, key, isArray: Array.isArray(base), children: new Map(), root };
  const target = (state.isArray ? [] : {}) as Obj;
  const get = (key: string | symbol): unknown => {
    const cur = current(state);
    if (typeof key === 'symbol') return Reflect.get(cur, key);
    if (state.isArray && WHOLE_ARRAY.has(key)) return wholeArrayMethod(state, key, proxy);
    if (!hasOwn(cur, key)) return Reflect.get(cur, key);
    const v = cur[key];
    if (!isObj(v) || state.root.revoked) return v;
    const cached = state.children.get(key);
    if (cached && current(cached.state) === v) return cached.proxy;
    const nk = normKey(state, key);
    const known = root.nodes.get(v);
    if (known && known.state.parent === state && current(known.state) === v && (known.state.key === nk || cur[known.state.key as string] !== v)) {
      known.state.key = nk; // the same node, moved (e.g. by sort): keep one draft per node
      state.children.set(key, known);
      return known.proxy;
    }
    const child = makeDraft(v as Obj, state, nk, root);
    state.children.set(key, child);
    return child.proxy;
  };
  const del = (key: string | symbol): boolean => {
    if (typeof key === 'symbol') return false;
    guard(state);
    const cur = current(state);
    if (!hasOwn(cur, key)) return true;
    const nk = normKey(state, key);
    if (state.isArray && typeof nk === 'number' && nk < (cur as unknown as unknown[]).length - 1) return set(key, null);
    const path = prepareWrite(state);
    delete (state.copy as Obj)[key];
    state.children.delete(key);
    record(state, path && [...path, nk], { path: [], delete: true });
    return true;
  };
  const setLength = (n: number): boolean => {
    const len = (current(state) as unknown as unknown[]).length;
    if (n === len) return true;
    if (!Number.isInteger(n) || n < 0 || n > 1e6) throw new RangeError(`[state] invalid array length ${n}`);
    if (n > len) { for (let i = len; i < n; i++) set(String(i), null); return true; }
    const path = prepareWrite(state);
    (state.copy as unknown as unknown[]).length = n;
    for (const k of [...state.children.keys()]) if (Number(k) >= n) state.children.delete(k);
    record(state, path && [...path, 'length'], { path: [], value: n });
    return true;
  };
  const set = (key: string | symbol, value: unknown): boolean => {
    if (typeof key === 'symbol') return false;
    guard(state);
    if (state.isArray && key === 'length') return setLength(value as number);
    const nk = normKey(state, key);
    if (value === undefined) {
      if (!state.isArray || typeof nk !== 'number') return del(key);
      value = null;
    }
    if (state.isArray && typeof nk === 'number') {
      if (nk > 1e6) throw new Error(`[state] array index ${nk} is too large for a store`);
      const len = (current(state) as unknown as unknown[]).length;
      for (let i = len; i < nk; i++) set(String(i), null);
    }
    const cur = current(state);
    if (!isObj(value) && hasOwn(cur, key) && cur[key] === value) return true;
    const raw = adopt(state, nk, value);
    const path = prepareWrite(state);
    (state.copy as Obj)[key] = raw;
    state.children.delete(key);
    record(state, path && [...path, nk], { path: [], value: raw });
    return true;
  };
  const proxy: Obj = new Proxy(target, {
    get: (_t, key) => get(key),
    set: (_t, key, value) => set(key, value),
    deleteProperty: (_t, key) => del(key),
    has: (_t, key) => key in current(state),
    ownKeys: () => Reflect.ownKeys(current(state)),
    getOwnPropertyDescriptor(_t, key) {
      const cur = current(state);
      const d = Reflect.getOwnPropertyDescriptor(cur, key);
      if (!d) return undefined;
      if (state.isArray && key === 'length') return { value: (cur as unknown as unknown[]).length, writable: true, enumerable: false, configurable: false };
      return { value: get(key), writable: true, enumerable: d.enumerable, configurable: true };
    },
    defineProperty: (_t, key, desc) => ('value' in desc ? set(key, desc.value) : false),
    getPrototypeOf: () => Reflect.getPrototypeOf(current(state)),
  });
  drafts.set(proxy, state);
  const entry = { state, proxy };
  if (!root.nodes.has(base)) root.nodes.set(base, entry);
  return entry;
}

function wholeArrayMethod(state: DraftState, name: string, proxy: Obj) {
  return (...args: unknown[]) => {
    guard(state);
    const path = prepareWrite(state);
    const arr = state.copy as unknown as unknown[];
    // Elements inserted by splice/unshift/fill are cloned (and diffed at the end, like plain assignments).
    const plain = args.map((a) => (isObj(a) ? adopt(state, -1, a) : a));
    const r = (Array.prototype as unknown as Record<string, (...a: unknown[]) => unknown>)[name].apply(arr, plain);
    // JSON normalisation: holes become null, and fill()/copyWithin() aliases become copies (one node per index).
    const seen = new Set<unknown>();
    for (let i = 0; i < arr.length; i++) {
      const x = arr[i];
      if (x === undefined) arr[i] = null;
      else if (isObj(x)) { if (seen.has(x)) arr[i] = clone(x); else seen.add(x); }
    }
    state.children.clear();
    record(state, path, { path: [], value: clone(arr) });
    return r === arr ? proxy : r;
  };
}

/** Ops turning `a` into `b` (relative paths). Draft nodes inside `b` are skipped (they were copied when assigned). */
function diff(a: unknown, b: unknown, path: StorePath, out: RecordedOp[]): void {
  if (a === b || isDraft(b)) return;
  if (isObj(a) && isObj(b) && Array.isArray(a) === Array.isArray(b)) {
    if (Array.isArray(b)) {
      const aa = a as unknown as unknown[];
      const n = Math.min(aa.length, b.length);
      for (let i = 0; i < n; i++) diff(aa[i], b[i] === undefined ? null : b[i], [...path, i], out);
      for (let i = n; i < b.length; i++) out.push({ path: [...path, i], value: b[i] === undefined ? null : b[i] });
      if (b.length < aa.length) out.push({ path: [...path, 'length'], value: b.length });
    } else {
      for (const k of Object.keys(a)) if ((b as Obj)[k] === undefined) out.push({ path: [...path, k], delete: true });
      for (const k of Object.keys(b)) {
        const bv = (b as Obj)[k];
        if (bv === undefined) continue;
        if (!hasOwn(a, k)) out.push({ path: [...path, k], value: bv });
        else diff((a as Obj)[k], bv, [...path, k], out);
      }
    }
    return;
  }
  if (typeof a === 'number' && typeof b === 'number' && Number.isNaN(a) && Number.isNaN(b)) return;
  out.push({ path, value: b });
}

/** Apply raw-reference edits made after assignment (`(d.l ??= []).push(x)`), through the recording proxies. */
function finalize(root: Root, rootProxy: Obj): void {
  const n = root.assigned.length;
  for (let i = 0; i < n; i++) {
    const e = root.assigned[i];
    const edits: RecordedOp[] = [];
    diff(e.copy, e.raw, [], edits);
    if (edits.length === 0) continue;
    let at: StorePath | null;
    const st = root.nodes.get(e.copy)?.state;
    if (st) at = locate(st);
    else {
      const pp = locate(e.parent);
      const k = pp ? keyOf(current(e.parent), e.copy, e.key) : undefined;
      at = pp && k !== undefined ? [...pp, k] : null;
    }
    if (!at) continue; // the assigned value was removed again: nothing to do
    for (const op of edits) {
      const full = [...at, ...op.path];
      let node: Obj = rootProxy;
      let ok = true;
      for (let j = 0; j < full.length - 1; j++) {
        const next = node[full[j] as string];
        if (!isObj(next)) { ok = false; break; }
        node = next as Obj;
      }
      if (!ok) continue;
      const last = full[full.length - 1] as string;
      if (op.delete) delete node[last];
      else node[last] = op.value;
    }
  }
}

/** Run `mutator` on a recording draft of `base`. Returns the new root (=== base when nothing changed) and the ops. */
export function produce<T>(base: T, mutator: (draft: T) => void, opts: ProduceOptions = {}): { value: T; ops: RecordedOp[] } {
  if (!isObj(base)) throw new Error('[state] store values must be objects or arrays');
  const root: Root = { ops: [], revoked: false, assigned: [], nodes: new Map(), warn: opts.warn };
  const { state, proxy } = makeDraft(base as Obj, null, '', root);
  try {
    mutator(proxy as T);
    if (root.assigned.length) finalize(root, proxy);
  } finally { root.revoked = true; }
  return { value: (state.copy ?? base) as T, ops: root.ops };
}

/**
 * Apply ops to `base` immutably (each container copied at most once). Same semantics as replaying `setIn` per op;
 * used to verify a produce result and by tests.
 */
export function applyOps<T>(base: T, ops: readonly RecordedOp[]): T {
  let root: unknown = base;
  const fresh = new Set<object>();
  const own = (v: unknown, numeric: boolean): Obj => {
    if (isObj(v) && fresh.has(v)) return v;
    const c = isObj(v) ? shallow(v) : ((numeric ? [] : {}) as Obj);
    fresh.add(c);
    return c;
  };
  for (const op of ops) {
    if (op.path.length === 0) { root = op.delete ? {} : clone(op.value); continue; }
    root = own(root, typeof op.path[0] === 'number');
    let node = root as Obj;
    for (let i = 0; i < op.path.length - 1; i++) {
      const k = op.path[i] as string;
      const child = own(node[k], typeof op.path[i + 1] === 'number');
      node[k] = child;
      node = child;
    }
    const last = op.path[op.path.length - 1] as string;
    if (op.delete) delete node[last];
    else if (Array.isArray(node) && last === 'length') (node as unknown[]).length = op.value as number;
    else node[last] = clone(op.value);
  }
  return root as T;
}
