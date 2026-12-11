/** Small JSON-document helpers shared by the state hub, draft recorder and save. Pure, DOM-free. */
import type { StorePath } from '@/core/net';

export type Obj = Record<string | number, unknown>;

export const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null;

/** Deep clone of a JSON-compatible value (undefined object members are dropped, like JSON). */
export function clone<T>(v: T): T {
  if (!isObj(v)) return v;
  if (Array.isArray(v)) return v.map((x) => (x === undefined ? null : clone(x))) as unknown as T;
  const out: Obj = {};
  for (const k of Object.keys(v)) { const x = (v as Obj)[k]; if (x !== undefined) out[k] = clone(x); }
  return out as T;
}

/** Recursively freeze; stops at already-frozen subtrees (structural sharing keeps this cheap). */
export function deepFreeze<T>(v: T): T {
  if (!isObj(v) || Object.isFrozen(v)) return v;
  Object.freeze(v);
  for (const k of Object.keys(v)) deepFreeze((v as Obj)[k]);
  return v;
}

export function getAt(root: unknown, path: StorePath): unknown {
  let cur = root;
  for (const k of path) { if (!isObj(cur)) return undefined; cur = (cur as Obj)[k]; }
  return cur;
}

const shallow = (v: Obj): Obj => (Array.isArray(v) ? v.slice() as unknown as Obj : { ...v });

/**
 * Immutable set: returns a new root with `value` at `path` (undefined deletes), copying only the spine.
 * Missing intermediate containers are created (arrays when the next key is a number).
 */
export function setIn(root: unknown, path: StorePath, value: unknown, del = value === undefined): unknown {
  if (path.length === 0) return del ? {} : value;
  const [k, ...rest] = path;
  const base: Obj = isObj(root) ? shallow(root) : (typeof k === 'number' ? [] as unknown as Obj : {});
  if (rest.length === 0) {
    if (del) delete base[k]; // same semantics as the JS operation the draft recorded
    else if (Array.isArray(base) && k === 'length') (base as unknown[]).length = value as number;
    else base[k] = value;
    return base;
  }
  base[k] = setIn(base[k], rest, value, del);
  return base;
}

export function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (!isObj(a) || !isObj(b)) return a == null && b == null ? a === b : false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a).filter((k) => a[k] !== undefined);
  const kb = Object.keys(b).filter((k) => b[k] !== undefined);
  if (ka.length !== kb.length) return false;
  for (const k of ka) if (!deepEqual(a[k], b[k])) return false;
  return true;
}
