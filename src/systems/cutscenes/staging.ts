/**
 * Staging rules (pure). `hideOthers`: real villagers who are not in a scene keep walking their schedules and would
 * wander through it. Rule (fix-story): a scene with at least two actors (villager clones and/or the player clone),
 * outside the player's own farmhouse, hides every real villager on the map while it plays — the cast are clones, so
 * nobody in the scene is lost. Repeatable ambient vignettes (`when.once === false`) keep the village around them.
 * A scene may force either way with `SceneDef.hideOthers`, or switch mid-scene with the `hideOthers` step.
 */
import type { SceneDef } from './types';

type Any = Record<string, unknown>;

/** Every step in a list, nested lists included (together/seq/branch then/else). */
export function* walkSteps(steps: unknown): Generator<Any> {
  if (!Array.isArray(steps)) return;
  for (const s of steps) {
    if (Array.isArray(s)) { yield* walkSteps(s); continue; }
    if (!s || typeof s !== 'object') continue;
    const o = s as Any;
    yield o;
    yield* walkSteps(o.steps);
    yield* walkSteps(o.then);
    yield* walkSteps(o.else);
  }
}

/** Distinct villager/player actors a scene spawns. */
export function actorsOf(def: Pick<SceneDef, 'steps'>): string[] {
  const out = new Set<string>();
  for (const s of walkSteps(def.steps)) {
    if (s.do !== 'actor') continue;
    if (typeof s.npc === 'string') out.add(`npc:${s.npc}`);
    else if (s.player) out.add('player');
  }
  return [...out];
}

const PRIVATE = /^int\.farmhouse(_\d)?$/;

export function autoHideOthers(def: SceneDef): boolean {
  if (typeof def.hideOthers === 'boolean') return def.hideOthers;
  if (def.when?.once === false) return false;
  const maps = def.when?.map === undefined ? [] : Array.isArray(def.when.map) ? def.when.map : [def.when.map];
  if (maps.length && maps.every((m) => PRIVATE.test(m))) return false;
  return actorsOf(def).length >= 2;
}
