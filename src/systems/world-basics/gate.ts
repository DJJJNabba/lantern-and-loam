/**
 * Behaviour `gate` (state `{ open, openedAt?, autoClose? }`):
 *  - interact (authority, any player) toggles `open`; closing is refused while someone stands in the gateway.
 *  - not solid while open; animals/NPCs cannot pass a closed gate (it is a solid object).
 *  - frame = connect mask (fence group) + 16 when open (art convention).
 *  - auto-close: `props.autoClose` or `state.autoClose` = minutes (true = 30): closes on the 10-minute tick once
 *    the gateway is clear, and always overnight.
 */
import type { ObjectDef } from '@/core/schema/world';
import type { ObjectBehavior, WorldObject } from '@/core/world';
import type { Game } from '@/core/game';
import type { Runtime } from './runtime';
import { absMinutes, anchorOf, connectMask, pop, sfx, tileOccupied } from './util';

export function autoCloseMinutes(o: WorldObject, def: ObjectDef): number {
  const v = o.state.autoClose ?? def.props?.autoClose;
  if (v === true) return 30;
  return typeof v === 'number' && v > 0 ? v : 0;
}

export const isOpen = (o: WorldObject): boolean => o.state.open === true;

function blocked(game: Game, o: WorldObject, def: ObjectDef): boolean {
  const map = game.world.map(o.mapId);
  const [w, h] = def.size ?? [1, 1];
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) if (tileOccupied(map, o.tx + x, o.ty + y)) return true;
  return false;
}

export function gateBehavior(rt: Runtime): ObjectBehavior {
  const game = rt.game;
  return {
    id: 'gate',
    ticks: true,
    solid(o) { return !isOpen(o); },
    view(o, def) {
      const map = game.world.map(o.mapId);
      const mask = connectMask(map, o, def.connects, (t) => game.world.objectDef(t));
      const frame = mask + (isOpen(o) ? 16 : 0);
      const s = (game as Partial<Game>).fx?.popScale?.(`obj:${o.uid}`);
      return {
        frame: rt.frameCount(def) > frame ? frame : (isOpen(o) ? Math.min(1, rt.frameCount(def) - 1) : 0),
        ...(s && (s.sx !== 1 || s.sy !== 1) ? { scaleX: s.sx, scaleY: s.sy } : {}),
      };
    },
    prompt(o) { return isOpen(o) ? 'Close' : 'Open'; },
    onInteract(o, ctx) {
      const def = game.world.objectDef(o.type);
      if (isOpen(o)) {
        if (blocked(game, o, def)) { ctx.player.notify('Something is standing in the gateway.'); return true; }
        ctx.map.patchObject(o, { open: false, openedAt: undefined });
      } else ctx.map.patchObject(o, { open: true, openedAt: absMinutes(game) });
      return true;
    },
    onTick(o) {
      if (!isOpen(o)) return;
      const def = game.world.objectDef(o.type);
      const mins = autoCloseMinutes(o, def);
      if (!mins) return;
      const since = typeof o.state.openedAt === 'number' ? o.state.openedAt : absMinutes(game);
      if (absMinutes(game) - since < mins || blocked(game, o, def)) return;
      game.world.map(o.mapId).patchObject(o, { open: false, openedAt: undefined });
    },
    onDayEnd(o) {
      const def = game.world.objectDef(o.type);
      if (isOpen(o) && autoCloseMinutes(o, def) && !blocked(game, o, def)) game.world.map(o.mapId).patchObject(o, { open: false, openedAt: undefined });
    },
    onStateChange(o, prev) {
      if (o.state.open === prev.open) return;
      const def = game.world.objectDef(o.type);
      const a = anchorOf(o, def);
      sfx(game, o.state.open ? ['gate.open', 'door.open'] : ['gate.close', 'door.close', 'door.open'], { x: a.x, y: a.y - 6, mapId: o.mapId, pitch: o.state.open ? 1.2 : 0.95, vary: 0.05, volume: 0.7, local: true });
      pop(game, `obj:${o.uid}`, 0.35);
    },
  };
}
