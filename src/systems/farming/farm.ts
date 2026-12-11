/**
 * The farming context: one instance per game (created in the system's init), holding only LOCAL caches (never
 * gameplay state - that lives in the 'soil' tile layer and in object state). Shared queries used by every part of the
 * system: soil, crops, paddies, lights, chimes, mist, glasshouse.
 */
import type { Game } from '@/core/game';
import type { CropDef } from '@/core/schema/farm';
import type { ItemDef } from '@/core/schema/item';
import type { ObjectDef, TerrainDef } from '@/core/schema/world';
import { TILE } from '@/core/types';
import type { IMap, WorldObject } from '@/core/world';
import { frameLayout, type CropState } from './growth';
import {
  CHIME_BEHAVIOR, CROP_BEHAVIOR, FLUME_BEHAVIOR, LOG_BEHAVIOR, SOIL_LAYER, SPRING_BEHAVIOR,
  type PestProtector, type SoilTile,
} from './types';

const N4: readonly [number, number][] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export { N4 };

export class Farm {
  /** Local per-map revision counters (bumped by world.onChange on every client). */
  readonly revs = new Map<string, number>();
  /** Maps whose flume networks must be recomputed (authority). */
  readonly dirty = new Set<string>();
  /** Flume object uids per map (to know whether an `obj-` op touched a network). */
  readonly flumeUids = new Map<string, Set<number>>();
  /** Paddy flood cache: map -> rev it was built at + flooded tile indices. */
  private readonly flood = new Map<string, { rev: number; set: Set<number> }>();
  /** Pitch ladder per player (cosmetic, authority). */
  readonly ladder = new Map<string, { t: number; i: number }>();
  readonly protectors: PestProtector[] = [];
  /** Who last set the ui prompt / card (local cosmetic). */
  promptSet = false;
  /** Local: a wind gust is ringing the scare-chimes. */
  chimeRinging = false;

  constructor(readonly game: Game) {}

  // ------------------------------------------------------------------ content
  cropDef(id: unknown): CropDef | undefined { return typeof id === 'string' ? this.game.content.crops.find(id) : undefined; }
  item(id: string | null | undefined): ItemDef | undefined { return this.game.content.items.find(id); }
  objDef(type: string): ObjectDef { return this.game.world.objectDef(type); }
  /** Skills modifier hook (`skills.modifier`), `neutral` when the skills system is missing. */
  skill(p: { id: string } | string | null | undefined, key: string, neutral: number): number {
    if (!p || !this.game.systems.has('skills')) return neutral;
    try { const v = this.game.systems.get('skills').modifier(typeof p === 'string' ? p : p.id, key); return Number.isFinite(v) ? v : neutral; } catch { return neutral; }
  }
  rev(mapId: string): number { return this.revs.get(mapId) ?? 0; }
  bump(mapId: string): void { this.revs.set(mapId, this.rev(mapId) + 1); }

  /** Frame layout of a crop sheet: meta.crop from the atlas when baked, else derived from the def. */
  layout(def: CropDef): { ripe: number; picked?: number; dormant?: number } {
    const id = def.sprite ?? `crop.${def.id}`;
    try {
      const s = this.game.sprites;
      if (s?.has(id)) {
        const m = s.frame(id, 0).meta?.crop as { ripe?: number; picked?: number; dormant?: number } | undefined;
        if (m && typeof m.ripe === 'number') return m as { ripe: number };
      }
    } catch { /* sprites optional (tests) */ }
    return frameLayout(def);
  }

  // ------------------------------------------------------------------ terrain
  terrain(map: IMap, tx: number, ty: number): TerrainDef | undefined {
    if (!map.inBounds(tx, ty)) return undefined;
    const d = map.terrainDef?.(tx, ty);
    if (d) return d;
    const id = map.terrainAt(tx, ty);
    return this.game.world.terrainDef?.(id) ?? this.game.content.terrains.find(id);
  }
  isPaddy(map: IMap, tx: number, ty: number): boolean { return map.inBounds(tx, ty) && map.terrainAt(tx, ty) === 'paddy'; }
  /** Open water (pond, river, spring) - not a paddy. */
  isOpenWater(map: IMap, tx: number, ty: number): boolean {
    if (!map.inBounds(tx, ty) || this.isPaddy(map, tx, ty)) return false;
    const d = this.terrain(map, tx, ty);
    return d ? d.kind === 'water' : map.isWater(tx, ty);
  }
  outdoor(map: IMap): boolean { return map.def.sky ?? map.def.kind === 'outdoor'; }
  glasshouse(map: IMap, tx: number, ty: number): boolean {
    if (map.id.includes('glasshouse')) return true;
    return map.zonesAt(tx, ty).some((z) => z.id === 'glasshouse' || z.props?.glasshouse === true);
  }

  // ------------------------------------------------------------------ soil
  soil(map: IMap, tx: number, ty: number): SoilTile | undefined {
    const v = map.getTile<SoilTile>(SOIL_LAYER, tx, ty);
    return v && typeof v === 'object' && v.tilled ? v : undefined;
  }
  setSoil(map: IMap, tx: number, ty: number, v: SoilTile | undefined): void {
    if (!v) { map.setTile(SOIL_LAYER, tx, ty, undefined); return; }
    const clean: Record<string, boolean | string | number> = { tilled: true };
    if (v.watered) clean.watered = true;
    if (v.fert) clean.fert = v.fert;
    if (v.idle) clean.idle = v.idle;
    map.setTile(SOIL_LAYER, tx, ty, clean);
  }
  /** Ground the hoe can turn: tillable terrain (not a paddy), nothing on it, not yet tilled. */
  canTill(map: IMap, tx: number, ty: number): boolean {
    if (!map.inBounds(tx, ty) || this.soil(map, tx, ty) || this.isPaddy(map, tx, ty)) return false;
    if (map.objectAt(tx, ty)) return false;
    const d = this.terrain(map, tx, ty);
    return !!d?.tillable;
  }
  /** (authority) Water a tilled tile. Returns true if the tile is soil (watered now or already). */
  water(map: IMap, tx: number, ty: number): boolean {
    const s = this.soil(map, tx, ty);
    if (!s) return false;
    if (!s.watered) this.setSoil(map, tx, ty, { ...s, watered: true, idle: 0 });
    return true;
  }
  fertEffect(s: SoilTile | undefined): { id: string; value: number } | null {
    const e = s?.fert ? this.item(s.fert)?.effect : undefined;
    return e ? { id: e.id, value: e.value ?? 1 } : null;
  }
  speedOf(map: IMap, tx: number, ty: number): number {
    const e = this.fertEffect(this.soil(map, tx, ty));
    return e?.id === 'speed' ? e.value : 0;
  }

  // ------------------------------------------------------------------ crops
  /** The crop-carrying object on a tile: a `crop` object or a planted mushroom log. */
  cropObject(map: IMap, tx: number, ty: number): WorldObject | undefined {
    const o = map.objectAt(tx, ty);
    if (!o) return undefined;
    const b = this.objDef(o.type).behavior;
    if (b === CROP_BEHAVIOR) return o;
    if (b === LOG_BEHAVIOR && typeof o.state.crop === 'string') return o;
    return undefined;
  }
  isCropCarrier(o: WorldObject): boolean {
    const b = this.objDef(o.type).behavior;
    return b === CROP_BEHAVIOR || (b === LOG_BEHAVIOR && typeof o.state.crop === 'string');
  }
  cropState(o: WorldObject): CropState { return o.state as unknown as CropState; }
  /** All crop carriers on a map. */
  crops(map: IMap): WorldObject[] {
    return [...map.objectsOf(CROP_BEHAVIOR), ...map.objectsOf(LOG_BEHAVIOR).filter((o) => typeof o.state.crop === 'string')];
  }
  cropKey(mapId: string, tx: number, ty: number): string { return `crop:${mapId}:${tx},${ty}`; }

  // ------------------------------------------------------------------ paddies
  /** Paddy tile whose 4-connected paddy area touches open water or a flowing flume/sluice. */
  flooded(map: IMap, tx: number, ty: number): boolean {
    if (!this.isPaddy(map, tx, ty)) return false;
    let c = this.flood.get(map.id);
    if (!c || c.rev !== this.rev(map.id)) { c = { rev: this.rev(map.id), set: this.computeFlood(map) }; this.flood.set(map.id, c); }
    return c.set.has(ty * map.width + tx);
  }
  private computeFlood(map: IMap): Set<number> {
    const W = map.width, seen = new Set<number>(), out = new Set<number>();
    const paddies: number[] = [];
    // Paddy tiles are rare: scan once.
    for (let y = 0; y < map.height; y++) for (let x = 0; x < W; x++) if (map.terrainAt(x, y) === 'paddy') paddies.push(y * W + x);
    for (const start of paddies) {
      if (seen.has(start)) continue;
      const area: number[] = [];
      let fed = false;
      const stack = [start];
      seen.add(start);
      while (stack.length) {
        const i = stack.pop()!;
        area.push(i);
        const x = i % W, y = (i / W) | 0;
        for (const [dx, dy] of N4) {
          const nx = x + dx, ny = y + dy;
          if (!map.inBounds(nx, ny)) continue;
          const ni = ny * W + nx;
          if (map.terrainAt(nx, ny) === 'paddy') { if (!seen.has(ni)) { seen.add(ni); stack.push(ni); } continue; }
          if (!fed && (this.isOpenWater(map, nx, ny) || this.flowingAt(map, nx, ny))) fed = true;
        }
      }
      if (fed) for (const i of area) out.add(i);
    }
    return out;
  }
  flowingAt(map: IMap, tx: number, ty: number): boolean {
    const o = map.objectAt(tx, ty);
    return !!o && this.objDef(o.type).behavior === FLUME_BEHAVIOR && o.state.flowing === true;
  }

  // ------------------------------------------------------------------ light, chimes, pests, mist
  /** Lit by lantern light at night: any object with a `light` (not switched off) or a static map light in reach. */
  lit(map: IMap, tx: number, ty: number): boolean {
    const cx = tx * TILE + TILE / 2, cy = ty * TILE + TILE / 2;
    const near = (x: number, y: number, r: number): boolean => Math.hypot(x - cx, y - cy) <= r * 0.75;
    for (const l of map.lights ?? []) if (near(l.tx * TILE + TILE / 2 + (l.light.dx ?? 0), l.ty * TILE + TILE / 2, l.light.radius)) return true;
    const R = 6;
    for (const o of map.objectsIn({ x: tx - R, y: ty - R, w: R * 2 + 1, h: R * 2 + 1 })) {
      const d = this.objDef(o.type);
      if (!d.light || o.state.on === false || o.state.lit === false) continue;
      const [w, h] = d.size ?? [1, 1];
      if (near(o.tx * TILE + (w * TILE) / 2 + (d.light.dx ?? 0), o.ty * TILE + h * TILE - TILE / 2, d.light.radius)) return true;
    }
    return false;
  }
  /** Within the radius (tiles) of a scare-chime. */
  chimed(map: IMap, tx: number, ty: number): boolean {
    for (const o of map.objectsOf(CHIME_BEHAVIOR)) {
      const r = Number(this.objDef(o.type).props?.radius ?? 6);
      if (Math.hypot(o.tx - tx, o.ty - ty) <= r) return true;
    }
    return false;
  }
  pest(map: IMap, tx: number, ty: number): number {
    let p = this.chimed(map, tx, ty) ? 1 : 0;
    for (const f of this.protectors) {
      try { p = Math.max(p, Math.max(0, Math.min(1, Number(f(map.id, tx, ty)) || 0))); } catch { /* provider failed */ }
    }
    return p;
  }
  /** Extra pest protection from providers only (ducks), used as a paddy quality bonus. */
  providerPest(map: IMap, tx: number, ty: number): number {
    let p = 0;
    for (const f of this.protectors) { try { p = Math.max(p, Math.max(0, Math.min(1, Number(f(map.id, tx, ty)) || 0))); } catch { /* */ } }
    return p;
  }
  /** Mist strength of a tile's zones (upper terraces). */
  zoneMist(map: IMap, tx: number, ty: number): number {
    let m = 0;
    for (const z of map.zonesAt(tx, ty)) { const v = Number(z.props?.mist ?? 0); if (v > m) m = v; }
    return m;
  }
  /** Counts as a mist day here: mist weather, a Mist Tonic, or a roll on a misty zone (zone mist × 0.5). */
  misty(map: IMap, tx: number, ty: number, rand: () => number): boolean {
    if (this.outdoor(map) && this.game.clock.weather === 'mist') return true;
    if (this.fertEffect(this.soil(map, tx, ty))?.id === 'mist') return true;
    const z = this.zoneMist(map, tx, ty);
    return z > 0 && rand() < z * 0.5;
  }

  isWaterSourceObject(o: WorldObject): boolean {
    const d = this.objDef(o.type);
    return d.props?.waterSource === true || d.behavior === SPRING_BEHAVIOR;
  }
}
