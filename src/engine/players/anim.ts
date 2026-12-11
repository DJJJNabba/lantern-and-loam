/**
 * Character animation resolution with graceful fallback (ARCHITECTURE §9 names: `idle.<dir>`, `walk.<dir>`,
 * `use.<dir>`, `water.<dir>`, `cast.<dir>`, `hold.<dir>`, `carry.<dir>`, `carrywalk.<dir>`, `sit.<dir>`, `sleep`,
 * `hurt`, `cheer`). Missing anims fall back along a chain and finally to a static frame per facing.
 */
import type { AnimDef, Frame, ISpriteStore } from '@/core/art';
import { DIRS, type Dir } from '@/core/types';

export type Pose = 'idle' | 'walk' | 'use' | 'water' | 'cast' | 'hold' | 'carry' | 'carrywalk' | 'sit' | 'sleep' | 'hurt' | 'cheer';

const CHAIN: Record<Pose, string[]> = {
  idle: ['idle'],
  walk: ['walk', 'idle'],
  use: ['use', 'idle'],
  water: ['water', 'use', 'idle'],
  cast: ['cast', 'use', 'idle'],
  hold: ['hold', 'idle'],
  carry: ['carry', 'idle'],
  carrywalk: ['carrywalk', 'walk', 'carry', 'idle'],
  sit: ['sit', 'idle'],
  sleep: ['sleep', 'idle'],
  hurt: ['hurt', 'idle'],
  cheer: ['cheer', 'idle'],
};

/** Name variants tried for one pose: `walk.down`, `walk_down`, `walk`. */
function names(pose: string, dir: Dir): string[] {
  return [`${pose}.${dir}`, `${pose}_${dir}`, pose];
}

/** Fallback chain of a pose; custom anim names ('wave', 'dance.left') fall back to idle. */
export function poseChain(pose: Pose | string): readonly string[] {
  const c = (CHAIN as Record<string, string[] | undefined>)[pose];
  if (c) return c;
  const base = pose.replace(/[._](down|up|left|right)$/, '');
  return base !== pose ? [pose, base, 'idle'] : [pose, 'idle'];
}

export interface ResolvedAnim { anim: string | null; def: AnimDef | null; frame: number }

/** Pick the best available anim for a pose + facing on a sheet. Never throws. */
export function resolveAnim(sprites: ISpriteStore | undefined, sheet: string, pose: Pose | string, dir: Dir): ResolvedAnim {
  if (sprites) {
    for (const p of poseChain(pose)) {
      for (const n of (/[._](down|up|left|right)$/.test(p) ? [p] : names(p, dir))) {
        const def = safe(() => sprites.anim(sheet, n));
        if (def && def.frames.length) return { anim: n, def, frame: def.frames[0] };
      }
    }
  }
  // Static fallback: sheets with >= 4 frames are assumed to be ordered down, up, left, right.
  let count = 1;
  try { count = sprites?.has(sheet) ? sprites.frames(sheet).length : 1; } catch { count = 1; }
  return { anim: null, def: null, frame: count >= 4 ? DIRS.indexOf(dir) : 0 };
}

/** Frame to draw for a resolved anim at time t. */
export function animFrameIndex(r: ResolvedAnim, t: number): number {
  const a = r.def;
  if (!a || !a.frames.length) return r.frame;
  const n = a.frames.length;
  const step = Math.floor(Math.max(0, t) * (a.fps || 1));
  const k = a.loop === false ? Math.min(n - 1, step) : step % n;
  return a.frames[k];
}

/** Seconds until the first frame carrying `event` (e.g. 'impact'), or null. */
export function eventTime(def: AnimDef | null, event: string): number | null {
  if (!def?.events) return null;
  for (const [k, v] of Object.entries(def.events)) if (v === event) return Number(k) / (def.fps || 1);
  return null;
}

/** Duration of one pass of an anim (seconds). */
export function animDuration(def: AnimDef | null): number {
  return def && def.frames.length ? def.frames.length / (def.fps || 1) : 0;
}

/** Events passed between t0 (exclusive) and t1 (inclusive) of a looping anim, e.g. 'step' beats. */
export function eventsBetween(def: AnimDef | null, t0: number, t1: number): string[] {
  if (!def?.events || !def.frames.length || t1 <= t0) return [];
  const fps = def.fps || 1;
  const n = def.frames.length;
  const out: string[] = [];
  const a = Math.floor(t0 * fps), b = Math.floor(t1 * fps);
  for (let s = a + 1; s <= b && s - a <= n; s++) {
    const ev = def.events[s % n];
    if (ev) out.push(ev);
  }
  return out;
}

/** Sheet id for the player body: `char.player` if baked, else the reference sheet. */
export function playerSheet(sprites: ISpriteStore | undefined): string {
  try {
    if (sprites?.has('char.player')) return 'char.player';
    if (sprites?.has('ref.char.player')) return 'ref.char.player';
  } catch { /* no sprites */ }
  return 'char.player';
}

export function frameOf(sprites: ISpriteStore | undefined, id: string, index: number): Frame | null {
  try { return sprites && sprites.has(id) ? sprites.frame(id, index) : null; } catch { return null; }
}

function safe<T>(fn: () => T): T | undefined { try { return fn(); } catch { return undefined; } }
