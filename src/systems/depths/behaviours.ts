/**
 * Object behaviours of the Hollow Stair fixtures (depths.md §10.2): `depths_stairs`, `waypoint`, `waypoint_select`,
 * `vault_lantern`, `depths_chest`, `marker`. Hooks marked (authority) run on the host only; views are pure.
 */
import type { Game } from '@/core/game';
import type { PlayerId } from '@/core/types';
import { TILE } from '@/core/types';
import type { ObjectBehavior, WorldObject } from '@/core/world';
import { biomeOf, BOSSES, floorOf, LAST_FLOOR, sealedFrom, sealFlag } from '@/content/maps/_lib/depths';
import { rollBossChest, rollChest } from './loot';
import { lightWaypoint } from './stairs';
import { keyOf, type DepthsStores } from './state';
import { enterFloor, patchRec, SEALED_LINE, toSurface } from './travel';
import { hasEffect, nowMinutes, stackLabel } from './util';

export interface Sys {
  game: Game;
  st: DepthsStores;
  openPicker(pid: PlayerId, from: 'mouth' | 'rack'): void;
}

const num = (v: unknown, d = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const sfx = (game: Game, id: string, o: WorldObject): void => {
  try { game.audio?.sfx(id, { x: o.tx * TILE + 8, y: o.ty * TILE + 8, mapId: o.mapId }); } catch { /* optional */ }
};

export function stairsBehavior(s: Sys): ObjectBehavior {
  const { game, st } = s;
  return {
    id: 'depths_stairs',
    onInteract(obj, ctx) {
      const def = game.world.objectDef(obj.type);
      const floor = floorOf(obj.mapId);
      if (!floor) return false;
      if (def.props?.dir === 'up') {
        sfx(game, 'depths.ladder', obj);
        if (floor <= 1) toSurface(game, ctx.player);
        else enterFloor(game, st, ctx.player, floor - 1, 'up');
        return true;
      }
      if (floor >= LAST_FLOOR) { ctx.player.notify('There is no further down. Only the light.', { kind: 'info' }); return true; }
      const next = floor + 1;
      if (next >= sealedFrom && !game.flags.has(sealFlag)) {
        ctx.player.notify(SEALED_LINE, { kind: 'bad', icon: 'ui.icon.lock' });
        sfx(game, 'hazard.rumble', obj);
        return true;
      }
      if ((next === 31 || next === 51) && !st.shared.value.passed.includes(next)) {
        st.shared.update((d) => { d.passed.push(next); });
        ctx.player.notify(next === 31 ? "Dolm's Gates grind open. Below, the air turns cold and bright." : 'The Deep Door rolls aside for one Dolm knows.', { kind: 'good' });
      }
      sfx(game, 'depths.descend', obj);
      enterFloor(game, st, ctx.player, next, 'down');
      return true;
    },
    view(obj, def) {
      if (def.props?.dir === 'up') return null;
      const floor = floorOf(obj.mapId);
      return floor + 1 >= sealedFrom && !game.flags.has(sealFlag) ? { anim: 'sealed' } : null;
    },
    prompt(obj, def) {
      const floor = floorOf(obj.mapId);
      if (def.props?.dir === 'up') return floor <= 1 ? 'Climb out' : 'Climb';
      if (floor >= LAST_FLOOR) return null;
      return floor + 1 >= sealedFrom && !game.flags.has(sealFlag) ? 'Sealed' : 'Descend';
    },
  };
}

export function waypointBehavior(s: Sys): ObjectBehavior {
  const { game, st } = s;
  const lit = (o: WorldObject) => st.shared.value.waypoints.includes(floorOf(o.mapId)) || o.state.lit === true;
  return {
    id: 'waypoint',
    onInteract(obj, ctx) {
      const floor = floorOf(obj.mapId);
      if (!floor) return false;
      const p = ctx.player;
      if (!lit(obj)) {
        lightWaypoint(game, st, floor);
        game.world.map(obj.mapId).patchObject(obj, { lit: true });
        p.restore(20, 0);
        p.notify(`The waypoint lantern catches. Floor ${floor} is open from the Lodge now. (+20 energy)`, { kind: 'good', icon: 'ui.icon.lantern' });
        game.events.emit('depths:waypoint', { floor, player: p.id });
        sfx(game, 'depths.waypoint', obj);
        try { game.fx?.emit('sparkle', obj.tx * TILE + 8, obj.ty * TILE - 4, { count: 14, mapId: obj.mapId }); } catch { /* cosmetic */ }
        return true;
      }
      const run = st.run.of(p.id);
      if (!run.value.rested.includes(floor)) {
        run.update((d) => { d.rested.push(floor); });
        p.restore(15, 5);
        p.notify('You warm your hands at the lantern. (+15 energy)', { kind: 'good', icon: 'ui.icon.energy' });
      } else p.notify('The lantern burns steady. You can start from here at the Lodge.', { kind: 'info' });
      return true;
    },
    view(obj, def) {
      if (!lit(obj)) return { light: null };
      return { light: def.light ?? { radius: 96, color: [1, 0.72, 0.38], intensity: 1, flicker: 0.25 } };
    },
    prompt(obj, _def, _g, player) {
      if (!lit(obj)) return 'Light';
      return st.run.of(player.id).value.rested?.includes(floorOf(obj.mapId)) ? null : 'Rest';
    },
    onStateChange(obj, prev) {
      if (obj.state.lit && !prev.lit) try { game.fx?.emit('ember', obj.tx * TILE + 8, obj.ty * TILE - 6, { count: 10, local: true, mapId: obj.mapId }); } catch { /* cosmetic */ }
    },
  };
}

export function rackBehavior(s: Sys): ObjectBehavior {
  return {
    id: 'waypoint_select',
    onInteract(_obj, ctx) { s.openPicker(ctx.player.id, 'rack'); return true; },
    prompt: () => 'Choose a lantern',
  };
}

const FUEL = ['coal', 'tallow_lump', 'embershard'];

export function vaultLanternBehavior(s: Sys): ObjectBehavior {
  const { game, st } = s;
  const isLit = (o: WorldObject) => num(o.state.litUntil) > nowMinutes(game);
  return {
    id: 'vault_lantern',
    onInteract(obj, ctx) {
      const p = ctx.player;
      if (isLit(obj)) { p.notify('The lantern burns steadily. Nothing that hates the light will cross its circle.', { kind: 'info' }); return true; }
      const def = game.world.objectDef(obj.type);
      const fuels = Array.isArray(def.props?.fuel) ? (def.props!.fuel as string[]) : FUEL;
      const favor = hasEffect(game, p, 'warden_favor');
      let used: string | null = null;
      if (!favor) {
        if (ctx.stack && fuels.includes(ctx.stack.id)) { used = ctx.stack.id; p.consumeHeld(1); }
        else for (const f of fuels) if (p.inventory.has(f) && p.take(f, 1)) { used = f; break; }
        if (!used) { p.notify('A dead vault lantern. It needs coal, a tallow lump or an embershard.', { kind: 'info', icon: 'item.coal' }); return true; }
      }
      const until = nowMinutes(game) + num(def.props?.burnMinutes, 240);
      game.world.map(obj.mapId).patchObject(obj, { litUntil: until, r: favor ? 1.5 : 1 });
      const floor = floorOf(obj.mapId);
      if (floor) patchRec(st, floor, (r) => { r.lit[keyOf(obj.tx, obj.ty)] = until; });
      sfx(game, 'depths.waypoint', obj);
      p.notify(used ? `You feed the lantern ${stackLabel(game, { id: used, qty: 1 })}. A safe circle of light opens.` : 'The lantern lights at your touch.', { kind: 'good' });
      return true;
    },
    view(obj, def) {
      if (!isLit(obj)) return { light: null };
      const l = def.light ?? { radius: 80, color: [1, 0.72, 0.38], intensity: 0.9, flicker: 0.3 };
      return { light: { ...l, radius: l.radius * num(obj.state.r, 1) } };
    },
    prompt(obj) { return isLit(obj) ? null : 'Relight'; },
    onStateChange(obj, prev) {
      if (num(obj.state.litUntil) > num(prev.litUntil)) {
        try { game.fx?.emit('ember', obj.tx * TILE + 8, obj.ty * TILE - 8, { count: 12, local: true, mapId: obj.mapId }); game.fx?.emit('glow_motes', obj.tx * TILE + 8, obj.ty * TILE, { count: 10, local: true, mapId: obj.mapId }); } catch { /* cosmetic */ }
      }
    },
  };
}

export function chestBehavior(s: Sys): ObjectBehavior {
  const { game, st } = s;
  const ownedByAll = (id: string) => game.players.all().every((p) => p.inventory.has(id));
  const find = (id: string) => game.content.items.find(id);
  return {
    id: 'depths_chest',
    onInteract(obj, ctx) {
      if (obj.state.opened) { ctx.player.notify('Empty. Someone got here first, or you did.', { kind: 'info' }); return true; }
      const floor = floorOf(obj.mapId);
      const def = game.world.objectDef(obj.type);
      const biome = biomeOf(floor || 1).id;
      const rng = game.rng.stream(`depths.chest:${obj.mapId}:${obj.tx},${obj.ty}:${st.shared.value.descent.id}`);
      const rr = { next: () => rng.next(), int: (a: number, b: number) => rng.int(a, b) };
      const loot = def.props?.table === 'boss'
        ? rollBossChest(rr, game.content.monsters.find(BOSSES[floor] ?? ''), biome, find, ownedByAll)
        : rollChest(rr, biome, -1, find, ownedByAll);
      game.world.map(obj.mapId).patchObject(obj, { opened: true, open: true });
      if (floor) patchRec(st, floor, (r) => { r.opened.push(keyOf(obj.tx, obj.ty)); if (def.props?.table === 'boss') r.opened.push('boss'); });
      const x = obj.tx * TILE + 8, y = obj.ty * TILE + 4;
      loot.forEach((stack, i) => {
        ctx.player.give(stack.id, stack.qty, { source: 'depths.chest' });
        try { game.fx?.itemFly(stack.id, x, y, ctx.player.id, { mapId: obj.mapId, delay: i * 0.12 }); } catch { /* cosmetic */ }
      });
      if (!loot.length) ctx.player.notify('Only dust and an old candle stub.', { kind: 'info' });
      sfx(game, 'depths.chest', obj);
      try { game.fx?.emit('sparkle', x, y, { count: 12, mapId: obj.mapId }); } catch { /* cosmetic */ }
      return true;
    },
    prompt(obj) { return obj.state.opened ? null : 'Open'; },
  };
}

/** `depths.cave_pool`: no interaction; fishing reads the `cave_water` terrain (`water: 'cave'`). */
export const markerBehavior: ObjectBehavior = { id: 'marker', prompt: () => null, solid: () => false };

/**
 * `depths_landmark` (glue2): Dolm's Gates / the Deep Door open by a flag (`props.flag`; solid + `closed` anim until
 * then, `opened` after), the Firstflame plinth on floor 60 gives the `firstflame` key item once per save (flag
 * `depths.firstflame_taken`) once the Dream is calmed (or the floor's boss is done). The generator still stamps
 * these as decor; `props.decor` objects are invisible stand-ins over that decor (interaction only).
 */
export const FIRSTFLAME_FLAG = 'depths.firstflame_taken';
export function landmarkBehavior(s: Sys): ObjectBehavior {
  const { game } = s;
  const flagOf = (o: WorldObject, def: { props?: Record<string, unknown> }): string => String(o.state.flag ?? def.props?.flag ?? '');
  const open = (o: WorldObject, def: { props?: Record<string, unknown> }): boolean => { const f = flagOf(o, def); return !f || game.flags.has(f); };
  return {
    id: 'depths_landmark',
    solid(o, def) { return def.props?.kind === 'gate' ? !open(o, def) : def.solid !== false; },
    view(o, def) {
      const hidden = def.props?.decor === true || o.state.decor === true;
      if (def.props?.kind === 'firstflame') return { anim: game.flags.has(FIRSTFLAME_FLAG) ? 'idle' : 'lit', ...(hidden ? { hidden } : {}) };
      return { anim: open(o, def) ? 'opened' : 'closed', ...(hidden ? { hidden } : {}) };
    },
    prompt(o, def) {
      if (def.props?.kind === 'firstflame') return game.flags.has(FIRSTFLAME_FLAG) ? 'Look' : 'Take the flame';
      return open(o, def) ? null : 'Look';
    },
    onInteract(o, ctx) {
      const def = game.world.objectDef(o.type);
      if (def.props?.kind === 'firstflame') {
        if (game.flags.has(FIRSTFLAME_FLAG)) { ctx.player.notify('Only the cold plinth is left. The flame went up the Stair with you.'); return true; }
        const calmed = game.flags.has('depths.dream_calmed') || !game.systems.has('combat');
        if (!calmed) { ctx.player.notify('Something dreams between you and the flame. It will not let you near.', { kind: 'info' }); return true; }
        ctx.player.give('firstflame', 1, { source: 'depths' });
        game.flags.set(FIRSTFLAME_FLAG, true);
        sfx(game, 'rite.kindle', o);
        try { game.fx?.emit('sparkle', o.tx * TILE + 8, o.ty * TILE, { count: 24, mapId: o.mapId }); } catch { /* cosmetic */ }
        ctx.player.notify('You lift the Firstflame. It is warm as a held cup.', { kind: 'good', icon: 'item.firstflame' });
        return true;
      }
      if (open(o, def)) return false;
      ctx.player.notify(String(def.props?.lockedText ?? 'It will not move. Something older than you holds it shut.'), { kind: 'info' });
      return true;
    },
  };
}
