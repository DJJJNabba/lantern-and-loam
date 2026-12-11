/**
 * world-basics: the small behaviours that make the world feel real - lights, building doors + chimneys, signs and
 * books, seats, gates, crafting stations, interior doors, arrival polish, the area title card and placement rules.
 * See README.md. Every mutation happens on the authority (behaviour hooks, actions, authority events).
 */
import { defineSystem, type Game } from '@/core/game';
import { ActionError } from '@/core/net';
import { resolveAnim, playerSheet, type Pose } from '@/engine/players';
import { Runtime, type BuildingHookDef, type TravelMsg } from './runtime';
import { soakTick } from './soak';
import { isLit, lightBehavior } from './light';
import { buildingBehavior, buildingLit } from './building';
import { doorBehavior } from './door';
import { gateBehavior } from './gate';
import { seatBehavior, seatTick, standUp, updateSeats } from './seat';
import { isWritable, sanitizeSign, signBehavior, type WbPlayerState } from './sign';
import { openStationLocal, stationBehavior } from './station';
import { drawTitleCard, signScreen, SIGN_SCREEN } from './screens';
import { placementGhost, registerPlacement } from './placement';
import { onArrive, updateLights, updateSmoke, updateTitle } from './ambient';
import { localId, type UiMsg } from './util';

export interface WorldBasicsApi {
  /** Is a `light` / `building` object lit right now (same answer on every client)? */
  isLit(mapId: string, uid: number): boolean;
  /** Show the area-name card now (cutscenes, festivals). */
  showTitle(text: string, sub?: string): void;
  /** Local runtime (cosmetic scratch, caches) - for tests and dev tools. */
  readonly runtime: Runtime;
  /** The door hook: another system's say over `building` objects (runtime doors, hatches), asked before the static
   *  door warp. Returns an unsubscribe. */
  addBuildingHook(h: BuildingHookDef): () => void;
}

declare module '@/core/game' {
  interface SystemApis { 'world-basics': WorldBasicsApi }
}

const SIT_POSE: Pose = 'sit';

export default defineSystem<WorldBasicsApi>({
  id: 'world-basics',
  init(game) {
    const rt = new Runtime(game);
    const store = game.state.perPlayer<WbPlayerState>('worldBasics', () => ({ lore: {} }), { version: 1 });

    // ---- signals (authority -> one player's client)
    rt.sendUi = game.net.signal<UiMsg>('wb.ui', (m) => {
      if (m.player !== localId(game)) return;
      if (m.kind === 'station') openStationLocal(game, m.station, m.name);
      else if (m.kind === 'sign') void (game as Partial<Game>).ui?.open(SIGN_SCREEN, { map: m.map, uid: m.uid }).catch(() => {});
    });
    rt.sendTravel = game.net.signal<TravelMsg>('wb.travel', (m) => {
      if (m.player !== localId(game) || !game.world) return;
      let p;
      try { p = game.player; } catch { p = undefined; }
      p?.lock('wb.travel');
      void game.world.travel(m.map, { spot: m.spot, tx: m.tx, ty: m.ty, facing: m.facing }, { transition: 'door' })
        .catch((e) => game.debug?.log('world-basics', 'travel failed', e))
        .finally(() => p?.unlock('wb.travel'));
    });

    // ---- actions
    const stand = game.net.action<Record<string, never>, { stood: boolean }>('wb.stand', (ctx) => {
      const mapId = ctx.player.entity?.mapId || ctx.player.mapId;
      return { stood: standUp(game.world.map(mapId), ctx.player.id, game) };
    });
    const write = game.net.action<{ map: string; uid: number; text?: string; icon?: string | null }, { ok: true }>('wb.sign.write', (ctx, a) => {
      const mapId = ctx.player.entity?.mapId || ctx.player.mapId;
      if (!a || a.map !== mapId) throw new ActionError('That is too far away.', 'reach');
      const map = game.world.map(mapId);
      const o = map.object(Number(a.uid));
      if (!o) throw new ActionError('The sign is gone.', 'bad_args');
      const def = game.world.objectDef(o.type);
      if (def.behavior !== 'sign' || !isWritable(def)) throw new ActionError('You cannot write on that.', 'bad_args');
      const e = ctx.player.entity;
      if (e) {
        const cx = (o.tx + 0.5) * 16, cy = (o.ty + 0.5) * 16;
        if (Math.hypot(e.x - cx, e.y - 6 - cy) > 16 * 4) throw new ActionError('That is too far away.', 'reach');
      }
      const patch: Record<string, string | undefined> = {};
      if (a.text !== undefined) patch.text = sanitizeSign(a.text) || undefined;
      if (a.icon === null) patch.icon = undefined;
      else if (typeof a.icon === 'string' && game.content.items.has(a.icon)) patch.icon = a.icon;
      map.patchObject(o, patch);
      return { ok: true };
    });

    // ---- behaviours
    const w = game.world;
    if (w) {
      w.behaviors.register(lightBehavior(rt));
      w.behaviors.register(buildingBehavior(rt));
      w.behaviors.register(signBehavior(rt, store));
      w.behaviors.register(seatBehavior(rt));
      w.behaviors.register(gateBehavior(rt));
      w.behaviors.register(stationBehavior(rt));
      if (!w.behaviors.get('door')) w.behaviors.register(doorBehavior(rt));
      registerPlacement(game);
      w.addDrawHook(placementGhost(game), 40);
    }

    // ---- UI
    const ui = (game as Partial<Game>).ui;
    if (ui) {
      ui.register(signScreen(game, write));
      ui.hud.add({ id: 'wb.title', order: 5, visible: () => rt.title !== null, draw: (f) => drawTitleCard(f, rt) });
    }

    // ---- events
    const soaking = new Set<string>();   // who already got the "hot water" note this soak (cosmetic text only)
    game.events.onAuthority('time:tick', () => { if (game.world) { seatTick(game); soakTick(game, soaking); } });
    game.events.onAuthority('player:leave', (e) => {
      if (!game.world) return;
      for (const m of game.world.loaded()) standUp(m, e.player, game);
    });
    game.events.on('map:enter', (e) => onArrive(rt, e.mapId, e.from));

    const sheetOf = (s: string): string => {
      const sp = (game as Partial<Game>).sprites;
      return sp?.has(s) ? s : playerSheet(sp);
    };
    rt.stand = () => stand({});
    rt.sitPose = (sheet, dir) => resolveAnim((game as Partial<Game>).sprites, sheetOf(sheet), SIT_POSE, dir);

    return {
      isLit(mapId, uid) {
        const o = game.world.map(mapId).object(uid);
        if (!o) return false;
        const def = game.world.objectDef(o.type);
        return def.behavior === 'building' ? buildingLit(rt, o) : isLit(rt, o, def);
      },
      showTitle(text, sub = '') { rt.title = { text, sub, t: 0 }; },
      runtime: rt,
      addBuildingHook(h) {
        rt.buildingHooks.push(h);
        return () => { const i = rt.buildingHooks.indexOf(h); if (i >= 0) rt.buildingHooks.splice(i, 1); };
      },
    };
  },
  update(dt, game) {
    if (!game.world) return;
    const rt = (game.systems.has('world-basics') ? game.systems.get('world-basics').runtime : null);
    if (!rt) return;
    updateTitle(rt, dt);
    let map;
    try {
      const e = game.player?.entity;
      if (!e || !e.mapId) return;
      map = game.world.map(e.mapId);
    } catch { return; }
    updateSeats(rt, rt.stand, rt.sitPose);
    updateLights(rt, map);
    updateSmoke(rt, map, dt);
  },
});

