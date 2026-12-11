/**
 * QA year (owner: qa-year): item census, store sanity scans and save snapshots for long headless runs.
 *
 *   const c = census(h.g);            // Map itemId -> qty across bags, chests, machines, crate, ground, forge
 *   diffCensus(before, after)         // { id: delta } (non-zero only)
 *   scanNumbers(h.g)                  // NaN / Infinity / negative money/energy/qty/timers anywhere in stores + world
 *   snapshotState(h)                  // canonical JSON of every persistent store + world slices (playtime stripped)
 */
import type { Game } from '@/core/game';
import type { ItemStack } from '@/core/types';
import type { Harness } from '../../integration/_harness';

export type Census = Map<string, number>;

const add = (c: Census, id: unknown, qty: unknown): void => {
  if (typeof id !== 'string' || !id) return;
  const n = Number(qty);
  if (!Number.isFinite(n)) { c.set(`!bad-qty:${id}`, (c.get(`!bad-qty:${id}`) ?? 0) + 1); return; }
  c.set(id, (c.get(id) ?? 0) + n);
};
const addStack = (c: Census, s: unknown): void => { if (s && typeof s === 'object') add(c, (s as ItemStack).id, (s as ItemStack).qty); };

/** Where things are, by container kind (for reports). */
export interface CensusParts { bag: Census; chests: Census; machines: Census; crate: Census; ground: Census; forge: Census }

export function censusParts(g: Game): CensusParts {
  const parts: CensusParts = { bag: new Map(), chests: new Map(), machines: new Map(), crate: new Map(), ground: new Map(), forge: new Map() };
  for (const p of g.players.all()) {
    for (let i = 0; i < p.inventory.size; i++) addStack(parts.bag, p.inventory.get(i));
    const gear = (p as unknown as { gear?: Record<string, ItemStack | null> }).gear;
    if (gear && typeof gear === 'object') for (const s of Object.values(gear)) addStack(parts.bag, s);
  }
  for (const m of g.world.loaded()) {
    for (const o of m.objectsIn({ x: 0, y: 0, w: m.width, h: m.height })) {
      const st = o.state as Record<string, unknown>;
      if (Array.isArray(st.items)) for (const s of st.items) addStack(parts.chests, s);
      const beh = g.world.objectDef(o.type).behavior;
      if (beh === 'machine') {
        if (st.input && typeof st.input === 'object') addStack(parts.machines, st.input);
        if (Array.isArray(st.extras)) for (const s of st.extras) addStack(parts.machines, s);
      }
    }
    for (const e of m.entities) if (e.kind === 'drop') add(parts.ground, e.data.item, e.data.qty);
  }
  if (g.systems.has('day')) for (const e of g.systems.get('day').shipment()) addStack(parts.crate, e.stack);
  try {
    const forge = g.state.perPlayer<{ forge?: { tool?: string } | null }>('shops.player', () => ({}));
    for (const p of g.players.all()) { const f = forge.of(p).value.forge; if (f?.tool) add(parts.forge, f.tool, 1); }
  } catch { /* shops missing */ }
  return parts;
}

export function census(g: Game): Census {
  const out: Census = new Map();
  for (const part of Object.values(censusParts(g))) for (const [k, v] of part) out.set(k, (out.get(k) ?? 0) + v);
  return out;
}

export function diffCensus(a: Census, b: Census): Record<string, number> {
  const out: Record<string, number> = {};
  for (const k of new Set([...a.keys(), ...b.keys()])) { const d = (b.get(k) ?? 0) - (a.get(k) ?? 0); if (d) out[k] = d; }
  return out;
}

/** Subtract an expected delta; returns what is left unexplained (non-zero). */
export function unexplained(actual: Record<string, number>, expected: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const k of new Set([...Object.keys(actual), ...Object.keys(expected)])) {
    const d = (actual[k] ?? 0) - (expected[k] ?? 0);
    if (d) out[k] = d;
  }
  return out;
}

// ------------------------------------------------------------------------------------------------ number sanity
/** Keys whose numbers must never be negative. */
const NON_NEG = /^(money|qty|energy|health|price|value|total|days|left|regrow|water|stock|cost|amount|hp|age|affection|n|earned|xp|playtime)$/;
/** Time-like keys (must be finite, never negative). */
const TIME = /^(startedAt|doneAt|ready|since|started|day|dayIndex|minutes|planted)$/;

export interface NumberIssue { where: string; value: unknown }

function scan(v: unknown, path: string, out: NumberIssue[], depth = 0): void {
  if (depth > 14 || out.length > 50) return;
  if (typeof v === 'number') {
    const key = path.slice(path.lastIndexOf('.') + 1);
    if (!Number.isFinite(v)) out.push({ where: path, value: v });
    else if (v < 0 && !(v === -1 && key === 'day') && (NON_NEG.test(key) || TIME.test(key))) out.push({ where: path, value: v });
    return;
  }
  if (!v || typeof v !== 'object') return;
  if (Array.isArray(v)) { v.forEach((x, i) => scan(x, `${path}[${i}]`, out, depth + 1)); return; }
  for (const [k, x] of Object.entries(v)) scan(x, path ? `${path}.${k}` : k, out, depth + 1);
}

/** NaN / Infinity anywhere, negative money/qty/energy/timers in stores, world objects and players. */
export function scanNumbers(g: Game, k: Harness['t']['kernel']): NumberIssue[] {
  const out: NumberIssue[] = [];
  const snap = k.hub.snapshot(undefined, { persistOnly: false }) as unknown;
  scan(snap, 'stores', out);
  for (const m of g.world.loaded()) for (const o of m.objectsIn({ x: 0, y: 0, w: m.width, h: m.height })) scan(o.state, `${m.id}/${o.type}@${o.tx},${o.ty}`, out);
  for (const p of g.players.all()) {
    for (const [key, v] of [['energy', p.energy], ['maxEnergy', p.maxEnergy], ['health', p.health]] as const) {
      if (!Number.isFinite(v) || v < 0) out.push({ where: `player.${p.id}.${key}`, value: v });
    }
    if (p.energy > p.maxEnergy + 1e-6) out.push({ where: `player.${p.id}.energy>max`, value: p.energy });
  }
  if (!Number.isFinite(g.wallet.money) || g.wallet.money < 0) out.push({ where: 'wallet.money', value: g.wallet.money });
  return out;
}

// ------------------------------------------------------------------------------------------------ snapshots
/** Canonical JSON of everything a save holds (stores + world slices), with wall-clock playtime removed. */
export function snapshotState(h: Harness): Record<string, unknown> {
  const f = h.t.kernel.save.buildFile('qa-compare') as unknown as { state: { shared: Record<string, { value: Record<string, unknown> }> }; slices: Record<string, unknown> };
  const state = JSON.parse(JSON.stringify(f.state)) as typeof f.state;
  if (state.shared.session?.value) delete state.shared.session.value.playtime;
  // world.nextEntity is an id counter; a load spawns the player entity again (+1 per load) - reported, not compared
  const w = (f.slices as Record<string, { nextEntity?: number } | undefined>).world;
  if (w && typeof w === 'object') f.slices = { ...f.slices, world: { ...w, nextEntity: undefined } };
  return canonical({ state, slices: f.slices }) as Record<string, unknown>;
}

/** Sort object keys recursively (stable comparison). */
export function canonical(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(canonical);
  if (v && typeof v === 'object') {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(v).sort()) { const x = (v as Record<string, unknown>)[k]; if (x !== undefined) out[k] = canonical(x); }
    return out;
  }
  return v;
}

/** Paths where two canonical values differ (first `max`). */
export function deepDiff(a: unknown, b: unknown, path = '', out: string[] = [], max = 25): string[] {
  if (out.length >= max) return out;
  if (a === b) return out;
  if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') {
    if (!(typeof a === 'number' && typeof b === 'number' && Number.isNaN(a) && Number.isNaN(b))) out.push(`${path}: ${short(a)} != ${short(b)}`);
    return out;
  }
  if (Array.isArray(a) !== Array.isArray(b)) { out.push(`${path}: array/object mismatch`); return out; }
  const keys = new Set([...Object.keys(a as object), ...Object.keys(b as object)]);
  for (const k of keys) deepDiff((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], `${path}/${k}`, out, max);
  return out;
}
const short = (v: unknown): string => { const s = JSON.stringify(v); return s === undefined ? 'undefined' : s.length > 120 ? `${s.slice(0, 120)}…` : s; };

/** Size report of the save: bytes per store / slice (top n). */
export function saveSizes(h: Harness): { total: number; parts: [string, number][] } {
  const f = h.t.kernel.save.buildFile('qa-size') as unknown as { state: { shared: Record<string, unknown>; players: Record<string, Record<string, unknown>> }; slices: Record<string, unknown> };
  const parts: [string, number][] = [];
  for (const [k, v] of Object.entries(f.state.shared ?? {})) parts.push([`shared:${k}`, JSON.stringify(v).length]);
  for (const [pid, stores] of Object.entries(f.state.players ?? {})) for (const [k, v] of Object.entries(stores ?? {})) parts.push([`player:${k}`, JSON.stringify(v).length + (pid ? 0 : 0)]);
  for (const [k, v] of Object.entries(f.slices ?? {})) {
    parts.push([`slice:${k}`, JSON.stringify(v).length]);
    const maps = (v as { maps?: Record<string, unknown> } | null)?.maps;
    if (k === 'world' && maps) for (const [m, mv] of Object.entries(maps)) parts.push([`map:${m}`, JSON.stringify(mv).length]);
  }
  parts.sort((a, b) => b[1] - a[1]);
  return { total: JSON.stringify(f).length, parts };
}
