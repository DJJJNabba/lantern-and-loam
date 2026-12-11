/**
 * Object state -> sprite frame rules (pure; shared by the world view, tools/map-preview.ts and tests). A behaviour's
 * `view()` always wins; everything else is derived from the ObjectDef, the object's state and the art's meta, so
 * objects look right before (or without) their behaviour. The full table is in README.md "Object frame rules".
 */
import type { SpriteMeta } from '@/core/art';
import type { LightSpec } from '@/core/schema/common';
import type { ObjectDef } from '@/core/schema/world';
import type { Json } from '@/core/types';
import type { ObjectView } from '@/core/world';

/** What the rules need to know about the object's sprite. */
export interface SpriteInfo {
  frames: number;
  meta?: SpriteMeta;
  hasAnim(name: string): boolean;
}

/** Result: a fixed frame, or a named anim to play on world time (`anim` set => `frame` is its fallback). */
export interface FramePick { frame: number; anim: string | null }

type State = Readonly<Record<string, Json>>;

/** Behaviours whose lamps are lit only by state (`state.lit`), never by the time of day. */
export const STATE_LIT_BEHAVIORS: ReadonlySet<string> = new Set(['rite_lantern', 'rite_witness', 'vault_lantern']);

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const truthy = (v: unknown): boolean => v !== undefined && v !== null && v !== false && v !== 0 && v !== '';

/** Does this object have anything that switches on in the dark (a light, a lit frame or a `lit` anim)? */
export function hasLightLook(def: ObjectDef, sp: SpriteInfo): boolean {
  const m = sp.meta;
  return !!def.light || !!m?.light || Array.isArray(m?.lights) || num(def.props?.litFrame) !== null || sp.hasAnim('lit')
    || def.behavior === 'light' || def.behavior === 'building';
}

/**
 * Is the object lit right now? `view.light` (null = off) from a behaviour wins; then `state.lit` (boolean); lamps of
 * rite/vault behaviours are off unless their state says so; `light.on: 'always'` is always on; anything else with a
 * light look follows the darkness (`dark` = 0..1 lamp factor of the atmosphere, on above 0.5).
 */
export function isLit(def: ObjectDef, state: State, view: ObjectView | null, sp: SpriteInfo, dark: number): boolean {
  if (view && view.light !== undefined) return view.light !== null;
  if (typeof state.lit === 'boolean') return state.lit;
  if (def.behavior && STATE_LIT_BEHAVIORS.has(def.behavior)) return false;
  // machines glow while they work (their light is part of the working look), never just because it is dark
  if (sp.meta?.machine) { const a = stateAnim(state, sp); return a === 'working' || a === 'done'; }
  if (!hasLightLook(def, sp)) return false;
  const spec = (def.light ?? sp.meta?.light) as LightSpec | undefined;
  if (spec?.on === 'always') return true;
  return dark > 0.5;
}

/** `open` from state, else the def's props default (gates: `props.open`). */
export function isOpen(def: ObjectDef, state: State): boolean {
  if (typeof state.open === 'boolean') return state.open;
  return def.props?.open === true;
}

const FLOW: readonly string[] = Array.from({ length: 16 }, (_, i) => `flow.${i}`);
const LIT_NAMES = new Map<string, string>();
/** `<anim>_lit` (interned: no allocation per frame). */
export function litName(a: string): string {
  let s = LIT_NAMES.get(a);
  if (s === undefined) { s = `${a}_lit`; LIT_NAMES.set(a, s); }
  return s;
}

/** Named anim for a state key, preferring the first that exists. */
function first(sp: SpriteInfo, ...names: string[]): string | null {
  for (const n of names) if (sp.hasAnim(n)) return n;
  return null;
}

/** Machine-like named anims from state: `state.anim`, then done / working / idle; open / closed; full / empty. */
export function stateAnim(state: State, sp: SpriteInfo): string | null {
  if (typeof state.anim === 'string' && sp.hasAnim(state.anim)) return state.anim;
  if (truthy(state.done) || truthy(state.ready)) { const a = first(sp, 'done'); if (a) return a; }
  if (truthy(state.working) || truthy(state.busy) || (state.input !== undefined && state.input !== null)) { const a = first(sp, 'working'); if (a) return a; }
  if (typeof state.open === 'boolean') { const a = state.open ? first(sp, 'opened', 'open') : first(sp, 'closed', 'idle'); if (a) return a; }
  if (typeof state.full === 'boolean' || typeof state.filled === 'boolean') {
    const on = state.full === true || state.filled === true;
    const a = on ? first(sp, 'full', 'filled') : first(sp, 'empty');
    if (a) return a;
  }
  if ('working' in state || 'done' in state || 'ready' in state || 'input' in state) return first(sp, 'idle');
  return null;
}

/** Growth / fruit frame of a tree-like sheet (`meta.mature`, `meta.fruitFrames`), or null. */
export function treeFrame(state: State, sp: SpriteInfo): number | null {
  if (sp.meta?.mature === undefined && sp.meta?.stages === undefined && !Array.isArray(sp.meta?.fruitFrames)) return null;
  const mature = num(sp.meta?.mature) ?? Math.max(0, sp.frames - 1);
  const stage = num(state.stage);
  const fruit = num(state.fruit) ?? 0;
  const ff = sp.meta?.fruitFrames;
  const grown = stage === null || stage >= mature;
  if (grown && fruit > 0 && Array.isArray(ff) && ff.length) {
    const f = num(ff[Math.min(ff.length, Math.floor(fruit)) - 1]);
    if (f !== null && f < sp.frames) return f;
  }
  if (stage === null) return null;
  return Math.max(0, Math.min(mature, Math.floor(stage), sp.frames - 1));
}

/**
 * Pick the frame (or anim) of an object. `mask` = connect mask (N1 E2 S4 W8) for `connects` objects, `variant` = a
 * position hash, `lit` = result of `isLit`. Writes into `out` (no allocation in the draw loop).
 */
export function pickObjectFrame(def: ObjectDef, state: State, view: ObjectView | null, sp: SpriteInfo, mask: number, variant: number, lit: boolean, out: FramePick): FramePick {
  out.frame = 0; out.anim = null;
  const meta = sp.meta;
  if (view?.frame !== undefined) { out.frame = view.frame; return out; }
  if (view?.anim) { out.anim = lit && sp.hasAnim(litName(view.anim)) ? litName(view.anim) : view.anim; return out; }

  // ---- connecting pieces: fences, gates, flumes, lantern strings, bunting, counters
  if (def.connects) {
    out.frame = mask;
    const gate = meta?.gate as { open?: number } | undefined;
    if (gate || def.behavior === 'gate') {
      if (isOpen(def, state)) out.frame = (num(gate?.open) ?? 16) + mask;
      return out;
    }
    const closedBase = num(meta?.closedBase);
    if (closedBase !== null && !isOpen(def, state) && (typeof state.open === 'boolean' || def.props?.open !== undefined)) {
      out.frame = closedBase + mask; return out;
    }
    if (truthy(state.flowing) && sp.hasAnim(FLOW[mask & 15])) { out.anim = FLOW[mask & 15]; return out; }
    if (lit && sp.frames >= 32 && meta?.connects) out.frame = 16 + mask; // lantern strings: +16 lit
    return out;
  }

  // ---- trees: growth stage, fruit; crops drawn without their behaviour (previews): stage, else ripe
  const tf = treeFrame(state, sp);
  if (tf !== null) { out.frame = tf; return out; }
  const cm = sp.meta?.crop as { ripe?: number; dead?: number } | undefined;
  if (cm && typeof cm.ripe === 'number') { out.frame = Math.max(0, Math.min(cm.ripe, num(state.stage) ?? cm.ripe)); return out; }

  // ---- named state anims (machines, chests, troughs, crates)
  const sa = stateAnim(state, sp);
  if (sa) { out.anim = lit && sp.hasAnim(litName(sa)) ? litName(sa) : sa; return out; }

  // ---- base frame
  if (def.variants && def.variants > 1) out.frame = variant % def.variants;
  else {
    const m = num(meta?.mature);
    out.frame = m !== null && m > 0 && Number.isInteger(m) ? m : 0;
  }

  // ---- lit look
  if (lit) {
    const lf = num(def.props?.litFrame);
    if (sp.hasAnim('lit')) { out.anim = 'lit'; return out; }
    if (sp.hasAnim('idle_lit')) { out.anim = 'idle_lit'; return out; }
    if (lf !== null && lf < sp.frames) { out.frame = lf; return out; }
    if (sp.frames >= 2 && (meta?.light || def.light || def.behavior === 'light' || def.behavior === 'building')) { out.frame = 1; return out; }
  } else if (sp.hasAnim('idle') && sp.frames > 1 && !def.variants) out.anim = 'idle';
  return out;
}

/** Frame of an animated sprite at time t (loops unless `loop === false`). */
export function animIndex(frames: readonly number[], fps: number, loop: boolean | undefined, t: number): number {
  if (!frames.length) return 0;
  const step = Math.floor(Math.max(0, t) * (fps > 0 ? fps : 1)), n = frames.length;
  return frames[loop === false ? Math.min(n - 1, step) : step % n];
}
