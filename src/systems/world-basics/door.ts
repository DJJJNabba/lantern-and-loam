/**
 * Behaviour `door` (interior doors, sliding doors, stairs, paper partitions; registered only if nobody else did).
 *  - With a warp on/below the footprint: interact checks `requires` (shows `lockedText`), bumps `state.seq` (every
 *    client plays a short `open` anim + a door sfx by door type) and sends the acting player through.
 *  - Without a warp (`props.partition`): interact toggles `state.open`; solid while closed.
 */
import type { ObjectDef } from '@/core/schema/world';
import type { IMap, ObjectBehavior, ObjectView, Warp, WorldObject } from '@/core/world';
import type { Runtime } from './runtime';
import { anchorOf, sfx, size } from './util';

/** Door sfx candidates by door type (first existing id wins). */
export function doorSfx(def: ObjectDef): { ids: string[]; pitch: number } {
  const tags = def.tags ?? [];
  const id = def.id;
  if (tags.includes('stairs')) return { ids: ['door.stairs', 'step.wood'], pitch: 0.9 };
  if (id.includes('sliding') || id.includes('screen') || def.props?.partition) return { ids: ['door.slide', 'door.open'], pitch: 1.35 };
  if (id.includes('gate')) return { ids: ['gate.open', 'door.open'], pitch: 1.15 };
  if (id.includes('curtain') || id.includes('noren')) return { ids: ['door.curtain', 'door.open'], pitch: 1 };
  return { ids: ['door.open'], pitch: 1 };
}

const inArea = (w: Warp, tx: number, ty: number): boolean => tx >= w.area.x && tx < w.area.x + w.area.w && ty >= w.area.y && ty < w.area.y + w.area.h;

/** Warp on the door's footprint, else on the row just below/above it. */
export function warpForDoor(map: IMap, o: WorldObject, def: ObjectDef): Warp | undefined {
  const [w, h] = size(def);
  for (const dy of [0, h, -1]) {
    for (let x = 0; x < w; x++) {
      for (let y = 0; y < (dy === 0 ? h : 1); y++) {
        const tx = o.tx + x, ty = o.ty + (dy === 0 ? y : dy);
        const wp = map.warps.find((wa) => inArea(wa, tx, ty));
        if (wp) return wp;
      }
    }
  }
  return undefined;
}

export const DOOR_OPEN_S = 0.9;

export function doorBehavior(rt: Runtime): ObjectBehavior {
  const game = rt.game;
  const partition = (def: ObjectDef): boolean => def.props?.partition === true;
  return {
    id: 'door',
    solid(o, def) { return partition(def) ? o.state.open !== true && def.solid !== false : def.solid === true; },
    view(o, def): ObjectView | null {
      let open = o.state.open === true;
      if (!partition(def)) {
        const at = rt.doorAt.get(rt.key(o));
        open = at !== undefined && game.now - at < DOOR_OPEN_S;
      }
      if (rt.hasAnim(def, open ? 'open' : 'closed')) return { anim: open ? 'open' : 'closed' };
      return null;
    },
    prompt(o, def) {
      if (partition(def)) return o.state.open === true ? 'Close' : (def.prompt ?? 'Slide');
      return warpForDoor(game.world.map(o.mapId), o, def) ? (def.prompt ?? 'Open') : null;
    },
    onInteract(o, ctx) {
      const def = game.world.objectDef(o.type);
      if (partition(def)) { ctx.map.patchObject(o, { open: o.state.open !== true }); return true; }
      const w = warpForDoor(ctx.map, o, def);
      if (!w) return false;
      if (w.requires && !game.flags.has(w.requires)) { ctx.player.notify(w.lockedText ?? 'It is locked.'); return true; }
      ctx.map.patchObject(o, { seq: ((o.state.seq as number) ?? 0) + 1 });
      rt.sendTravel({ player: ctx.player.id, map: w.to.map, spot: w.to.spot, tx: w.to.tx, ty: w.to.ty, facing: w.to.facing }, { player: ctx.player.id });
      return true;
    },
    onStateChange(o, prev) {
      const def = game.world.objectDef(o.type);
      const a = anchorOf(o, def);
      const s = doorSfx(def);
      if (o.state.seq !== prev.seq) {
        rt.doorAt.set(rt.key(o), game.now);
        sfx(game, s.ids, { x: a.x, y: a.y - 8, mapId: o.mapId, pitch: s.pitch, vary: 0.05, local: true });
      } else if (o.state.open !== prev.open) {
        sfx(game, o.state.open ? s.ids : ['door.close', ...s.ids], { x: a.x, y: a.y - 8, mapId: o.mapId, pitch: o.state.open ? s.pitch : s.pitch * 0.85, vary: 0.05, local: true });
      }
    },
  };
}
