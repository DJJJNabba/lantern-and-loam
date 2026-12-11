/**
 * Bamboo-flume irrigation (the signature mechanic). Flume objects (behaviour 'flume', connects group 'flume': plain
 * segments, gates, drip heads, paddy sluices) form 4-connected networks. A network is FLOWING from every segment
 * orthogonally next to open water or a water-source object (well, farm spring: `props.waterSource`), through open
 * gates; a closed gate stops the water and everything past it stays dry. `state.flowing` drives the `flow.<mask>`
 * frames. Recomputed by a flood fill per map when something relevant changes (never per frame); flowing segments
 * water the tilled soil beside them at once and every morning, drip heads water their 3×3.
 */
import type { Game } from '@/core/game';
import type { ObjectDef } from '@/core/schema/world';
import { TILE } from '@/core/types';
import type { IMap, ObjectBehavior, WorldObject, WorldOp } from '@/core/world';
import { N4, type Farm } from './farm';
import { FLUME_BEHAVIOR } from './types';

/** 4-bit neighbour mask in the flume group (N=1 E=2 S=4 W=8). */
export function flumeMask(game: Game, map: IMap, o: WorldObject): number {
  let m = 0;
  const grp = game.world.objectDef(o.type).connects;
  if (!grp) return 0;
  for (let i = 0; i < 4; i++) {
    const [dx, dy] = N4[i]!;
    const n = map.objectAt(o.tx + dx, o.ty + dy);
    if (n && n !== o && game.world.objectDef(n.type).connects === grp) m |= 1 << i;
  }
  return m;
}

const kindOf = (def: ObjectDef): string => String(def.props?.kind ?? 'segment');
export const gateOpen = (o: WorldObject, def: ObjectDef): boolean => (o.state.open ?? def.props?.open ?? true) !== false;

/** Flood fill the flume networks of one map; patches `flowing` where it changed. Returns the flowing objects. */
export function computeNetworks(farm: Farm, map: IMap): WorldObject[] {
  const game = farm.game;
  const flumes = map.objectsOf(FLUME_BEHAVIOR);
  farm.flumeUids.set(map.id, new Set(flumes.map((o) => o.uid)));
  const at = new Map<number, WorldObject>();
  for (const o of flumes) at.set(o.ty * map.width + o.tx, o);
  const passes = (o: WorldObject): boolean => { const d = farm.objDef(o.type); return kindOf(d) !== 'gate' || gateOpen(o, d); };
  const isSource = (o: WorldObject): boolean => {
    for (const [dx, dy] of N4) {
      const nx = o.tx + dx, ny = o.ty + dy;
      if (farm.isOpenWater(map, nx, ny)) return true;
      const n = map.objectAt(nx, ny);
      if (n && n !== o && farm.isWaterSourceObject(n)) return true;
    }
    return false;
  };
  const flowing = new Set<number>();
  const queue: WorldObject[] = [];
  for (const o of flumes) if (passes(o) && isSource(o)) { flowing.add(o.uid); queue.push(o); }
  while (queue.length) {
    const o = queue.pop()!;
    for (const [dx, dy] of N4) {
      const n = at.get((o.ty + dy) * map.width + (o.tx + dx));
      if (!n || flowing.has(n.uid) || !passes(n)) continue;
      flowing.add(n.uid); queue.push(n);
    }
  }
  const out: WorldObject[] = [];
  for (const o of flumes) {
    const f = flowing.has(o.uid);
    if ((o.state.flowing === true) !== f) map.patchObject(o, { flowing: f });
    if (f) out.push(map.object(o.uid) ?? o);
  }
  return out;
}

/** Water every tilled tile beside a flowing segment (drip heads: their square of `reach`). Returns tiles watered. */
export function irrigate(farm: Farm, map: IMap, flowing: WorldObject[]): number {
  let n = 0;
  const wet = (x: number, y: number): void => { if (farm.water(map, x, y)) n++; };
  for (const o of flowing) {
    const d = farm.objDef(o.type);
    if (kindOf(d) === 'drip') {
      const r = Math.max(1, Number(d.props?.reach ?? 1));
      for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x || y) wet(o.tx + x, o.ty + y);
    } else for (const [dx, dy] of N4) wet(o.tx + dx, o.ty + dy);
  }
  return n;
}

/** Recompute + irrigate one map (authority). */
export function refreshMap(farm: Farm, map: IMap): void {
  const flowing = computeNetworks(farm, map);
  irrigate(farm, map, flowing);
  farm.dirty.delete(map.id);
}

/** Decide whether a world op can change a flume network; marks the map dirty (authority) and bumps revs (all). */
export function watchOp(farm: Farm, op: WorldOp): void {
  const mapId = 'map' in op ? op.map : null;
  if (!mapId) return;
  farm.bump(mapId);
  if (!farm.game.net.isAuthority) return;
  const w = farm.game.world;
  switch (op.op) {
    case 'terrain': farm.dirty.add(mapId); break;
    case 'obj+': {
      const d = w.objectDef(op.obj.type);
      if (d.behavior === FLUME_BEHAVIOR || farm.isWaterSourceObject(op.obj as unknown as WorldObject)) farm.dirty.add(mapId);
      break;
    }
    case 'obj-': if (farm.flumeUids.get(mapId)?.has(op.uid)) farm.dirty.add(mapId); break;
    case 'obj~': if ('open' in op.patch) farm.dirty.add(mapId); break;
    default: break;
  }
}

/** The 'flume' object behaviour (segments, gates, drip heads, sluices). */
export function flumeBehavior(farm: Farm): ObjectBehavior {
  const game = farm.game;
  return {
    id: FLUME_BEHAVIOR,
    view(o, def, g) {
      const map = g.world.map(o.mapId);
      const mask = flumeMask(g, map, o);
      if (kindOf(def) === 'gate' && !gateOpen(o, def)) return { frame: 16 + mask };
      if (o.state.flowing === true) return { anim: `flow.${mask}` };
      return { frame: mask };
    },
    prompt(o, def) {
      if (kindOf(def) !== 'gate') return null;
      return gateOpen(o, def) ? 'Close' : 'Open';
    },
    onInteract(o, ctx) {
      const def = farm.objDef(o.type);
      if (kindOf(def) !== 'gate') return false;
      const open = !gateOpen(o, def);
      ctx.map.patchObject(o, { open });
      const x = o.tx * TILE + TILE / 2, y = o.ty * TILE + TILE / 2;
      try { game.audio?.sfx(open ? 'flume.start' : 'flume.stop', { x, y, mapId: o.mapId, vary: 0.05, volume: 0.8 }); } catch { /* */ }
      try { game.fx?.emit(open ? 'splash' : 'dust', x, y, { mapId: o.mapId, count: 5 }); } catch { /* */ }
      // The network recomputes from the 'obj~ open' op on the next simulate step.
      return true;
    },
    onStateChange(o, prev, g) {
      // Water arriving: a little splash at each newly flowing segment (every client, cosmetic).
      if (o.state.flowing === true && prev.flowing !== true && g.world.current?.id === o.mapId) {
        try { g.fx?.emit('splash_drops', o.tx * TILE + TILE / 2, o.ty * TILE + TILE / 2, { count: 3, local: true }); } catch { /* */ }
      }
    },
  };
}
