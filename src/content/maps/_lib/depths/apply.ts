/**
 * Writes a FloorPlan into a MapBuilder, and derives the floor seed from `m.rng`, the instance key (floor) and the
 * per-descent seed passed in `ctx.params.descent` (fallback: the replicated `depths` store, else 0).
 */
import type { MapBuilder, MapBuildCtx } from '@/core/world';
import { clampFloor } from './floors';
import { planFloor, type FloorPlan } from './plan';
import { hash32 } from './rand';

/** The per-descent seed a floor instance was (or will be) built with. */
export function descentSeedOf(ctx: Pick<MapBuildCtx, 'params' | 'game'>): number {
  const p = ctx.params?.descent;
  if (typeof p === 'number' && Number.isFinite(p)) return p >>> 0;
  try {
    const st = (ctx.game?.state as unknown as { get?(id: string): { value?: { descent?: { seed?: number } } } | undefined } | undefined)?.get?.('depths');
    const s = st?.value?.descent?.seed;
    if (typeof s === 'number') return s >>> 0;
  } catch { /* no store (previews) */ }
  return 0;
}

export function floorSeed(rngDraw: number, floor: number, descent: number): number {
  return hash32(Math.floor(rngDraw * 4294967296), floor, descent, 0x5717a1);
}

export function applyPlan(m: MapBuilder, plan: FloorPlan): void {
  const { ox, oy } = plan;
  m.fill(plan.wall);
  for (let y = 0; y < plan.h; y++) for (let x = 0; x < plan.w; x++) {
    const t = plan.terrain[y * plan.w + x]!;
    if (t !== plan.wall) m.set(ox + x, oy + y, t);
  }
  for (const o of plan.objects) m.object(o.type, ox + o.x, oy + o.y, o.state ? { ...o.state } : undefined);
  for (const d of plan.decor) {
    m.decor(d.sprite, ox + d.x, oy + d.y, { ...(d.dx ? { dx: d.dx } : {}), ...(d.dy ? { dy: d.dy } : {}), ...(d.layer ? { layer: d.layer } : {}), ...(d.frame !== undefined ? { frame: d.frame } : {}) });
  }
  for (const l of plan.lights) m.light(ox + l.x, oy + l.y, { ...l.light });
  for (const s of plan.spots) m.spot(s.name, ox + s.x, oy + s.y, s.facing);
  for (const z of plan.zones) m.zone(z.id, { x: ox + z.x, y: oy + z.y, w: z.w, h: z.h }, z.props ? { ...z.props } : undefined);
}

/** MapDef.build of the `depths` template: floor = instance key. */
export function buildFloor(m: MapBuilder, ctx: MapBuildCtx): FloorPlan {
  const floor = clampFloor(parseInt(ctx.key, 10) || Number(ctx.params?.floor) || 1);
  const plan = planFloor(floor, floorSeed(m.rng.next(), floor, descentSeedOf(ctx)));
  applyPlan(m, plan);
  return plan;
}
