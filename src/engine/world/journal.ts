/** JSON helpers for the world journal: cloning, dev freezing, patch merging and wire encoding of ops. */
import type { Json } from '@/core/types';
import type { WorldOp } from '@/core/world';

export const DEV: boolean = (() => {
  try { return (import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV !== false; } catch { return true; }
})();

/** Deep-clone a JSON value (undefined passes through). */
export function cloneJson<T>(v: T): T {
  if (v === undefined || v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map(cloneJson) as unknown as T;
  const out: Record<string, unknown> = {};
  for (const k in v as Record<string, unknown>) {
    const x = (v as Record<string, unknown>)[k];
    if (x !== undefined) out[k] = cloneJson(x);
  }
  return out as T;
}

/** Recursively freeze (dev builds only). */
export function freeze<T>(v: T): T {
  if (!DEV || v === null || typeof v !== 'object' || Object.isFrozen(v)) return v;
  Object.freeze(v);
  for (const k in v as Record<string, unknown>) freeze((v as Record<string, unknown>)[k]);
  return v;
}

/** Shallow merge where a key set to undefined is deleted. Returns a NEW object. */
export function mergePatch(base: Readonly<Record<string, Json>>, patch: Record<string, Json | undefined>): Record<string, Json> {
  const out: Record<string, Json> = { ...base };
  for (const k in patch) {
    const v = patch[k];
    if (v === undefined) delete out[k];
    else out[k] = cloneJson(v);
  }
  return out;
}

/** Stable JSON string (sorted keys) for comparisons. */
export function stableJson(v: unknown): string {
  if (v === null || typeof v !== 'object') return JSON.stringify(v) ?? 'null';
  if (Array.isArray(v)) return '[' + v.map(stableJson).join(',') + ']';
  const keys = Object.keys(v as object).filter((k) => (v as Record<string, unknown>)[k] !== undefined).sort();
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + stableJson((v as Record<string, unknown>)[k])).join(',') + '}';
}

const DEL = '$del';

function encodePatch(p: Record<string, Json | undefined>): Json {
  const set: Record<string, Json> = {};
  const del: string[] = [];
  for (const k in p) { const v = p[k]; if (v === undefined) del.push(k); else set[k] = cloneJson(v); }
  return del.length ? { set, [DEL]: del } : { set };
}
function decodePatch(j: Json): Record<string, Json | undefined> {
  const o = j as { set?: Record<string, Json>; [DEL]?: string[] };
  const out: Record<string, Json | undefined> = { ...(o.set ?? {}) };
  for (const k of o[DEL] ?? []) out[k] = undefined;
  return out;
}

/**
 * Encode an op as plain JSON that survives JSON.stringify (patches with deleted keys and cleared tile values keep their
 * meaning). Use with `decodeOp` on the other side of the wire.
 */
export function encodeOp(op: WorldOp): Json {
  switch (op.op) {
    case 'obj~': return { op: op.op, map: op.map, uid: op.uid, patch: encodePatch(op.patch) };
    case 'ent~': return { op: op.op, id: op.id, patch: encodePatch(op.patch) };
    case 'tile': return op.value === undefined
      ? { op: op.op, map: op.map, layer: op.layer, tx: op.tx, ty: op.ty, clear: true }
      : { op: op.op, map: op.map, layer: op.layer, tx: op.tx, ty: op.ty, value: cloneJson(op.value) };
    default: return cloneJson(op) as unknown as Json;
  }
}

export function decodeOp(j: Json): WorldOp {
  const o = j as Record<string, Json>;
  switch (o.op) {
    case 'obj~': return { op: 'obj~', map: o.map as string, uid: o.uid as number, patch: decodePatch(o.patch!) };
    case 'ent~': return { op: 'ent~', id: o.id as number, patch: decodePatch(o.patch!) };
    case 'tile': return { op: 'tile', map: o.map as string, layer: o.layer as string, tx: o.tx as number, ty: o.ty as number, value: o.clear ? undefined : cloneJson(o.value) };
    default: return cloneJson(o) as unknown as WorldOp;
  }
}
