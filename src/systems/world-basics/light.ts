/**
 * Behaviour `light`: lanterns, lamps, candles, hearths, campfires, lit stalls/posts.
 *  - Lit by the shared schedule (schedule.ts) - view-only, identical on every client - or by `state.on` for
 *    toggleable lamps (`props.toggle`, furniture lamps). `props.lit` / `light.on: 'always'` burn all the time.
 *  - Frames: `props.litFrameOffset` (connects: mask + offset when lit), `props.litFrame`, `props.animLit` /
 *    `props.anim`, else the sprite's `lit` / `unlit` anims, else frame 0.
 *  - `props.station` (campfire) makes interact open that crafting station instead of toggling.
 *  - Ignite juice (sfx + embers + a short light flare) is played by the system's update when a lamp near the local
 *    player comes on, so it works for scheduled and toggled lamps alike, on every client.
 */
import type { LightSpec } from '@/core/schema/common';
import { atmosphere } from '@/engine/atmosphere';
import type { ObjectDef } from '@/core/schema/world';
import type { ObjectBehavior, ObjectView, WorldObject } from '@/core/world';
import type { Runtime } from './runtime';
import { isToggle, lightIsOn } from './schedule';
import { toolPickup } from './pickup';
import { openStationFor } from './station';
import { connectMask, nameOf } from './util';

const FLARE_S = 0.7;

export function isLit(rt: Runtime, o: WorldObject, def: ObjectDef): boolean {
  return lightIsOn(o.state, def, rt.env(o.mapId), rt.seed(o));
}

const onSpecs = new WeakMap<LightSpec, LightSpec>();
/**
 * The def's light forced on (the view decides when, the renderer must not fade it again). Intensity eases with the
 * local darkness so a lamp lit at sunset glows softly and blooms fully at night. The clone is reused (the renderer
 * reads it immediately).
 */
export function onSpec(spec: LightSpec, dusk: number): LightSpec {
  let s = onSpecs.get(spec);
  if (!s) { s = { ...spec, on: 'always' }; onSpecs.set(spec, s); }
  s.intensity = (spec.intensity ?? 1) * (0.55 + 0.45 * Math.max(0, Math.min(1, dusk)));
  return s;
}

/** 0..1 how dark it looks here (cosmetic; 1 indoors / without the atmosphere provider). */
export function duskLevel(rt: Runtime, mapId: string): number {
  if (rt.env(mapId).indoor) return 1;
  const d = atmosphere.state ? atmosphere.darkness : 1;
  return Math.max(0, Math.min(1, (d - 0.15) / 0.5));
}

export function lightBehavior(rt: Runtime): ObjectBehavior {
  const game = rt.game;
  return {
    id: 'light',
    view(o, def): ObjectView | null {
      const on = isLit(rt, o, def);
      const p = def.props ?? {};
      const v: ObjectView = {};
      const offset = typeof p.litFrameOffset === 'number' ? p.litFrameOffset : null;
      if (offset !== null) {
        const mask = connectMask(game.world.map(o.mapId), o, def.connects, (t) => game.world.objectDef(t));
        v.frame = mask + (on ? offset : 0);
      } else if (on) {
        if (typeof p.litFrame === 'number' && rt.frameCount(def) > p.litFrame) v.frame = p.litFrame;
        else if (typeof p.animLit === 'string') v.anim = p.animLit;
        else if (rt.hasAnim(def, 'lit')) v.anim = 'lit';
        else if (rt.frameCount(def) >= 2) v.frame = 1;
      } else {
        if (typeof p.anim === 'string') v.anim = p.anim;
        else if (rt.hasAnim(def, 'unlit')) v.anim = 'unlit';
        else v.frame = 0;
      }
      if (on && def.light) {
        const since = rt.litAt.get(rt.key(o));
        const age = since === undefined ? Infinity : game.now - since;
        if (age < FLARE_S) {
          const k = 1 - age / FLARE_S;
          v.light = { ...def.light, on: 'always', intensity: (def.light.intensity ?? 1) * (1 + 0.8 * k), radius: def.light.radius * (0.6 + 0.4 * (1 - k) + 0.25 * k) };
          v.scaleY = 1 + 0.06 * k;
        } else v.light = onSpec(def.light, duskLevel(rt, o.mapId));
      } else v.light = on ? undefined : null;
      return v;
    },
    prompt(o, def) {
      if (typeof def.props?.station === 'string') return def.prompt ?? 'Cook';
      if (isToggle(def)) return isLit(rt, o, def) ? 'Snuff' : (def.prompt ?? 'Light');
      if (def.remove === 'hand' && def.item) return 'Pick up';
      return null;
    },
    onInteract(o, ctx) {
      const def = game.world.objectDef(o.type);
      if (typeof def.props?.station === 'string') { openStationFor(rt, ctx.player, def.props.station, nameOf(def)); return true; }
      if (!isToggle(def)) return false;                // falls through to hand pickup
      const on = isLit(rt, o, def);
      ctx.map.patchObject(o, { on: !on });
      return true;
    },
    onUse(o, ctx) { return toolPickup(o, ctx); },
  };
}
