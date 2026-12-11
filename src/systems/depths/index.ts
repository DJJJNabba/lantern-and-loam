/**
 * System `depths`: the Hollow Stair at runtime. Floors come from the template map `depths` (generator in
 * src/content/maps/_lib/depths); this system instances them per descent, runs the fixtures (stairs, waypoints, vault
 * lanterns, chests, hazards), the stair rules, boss arenas, defeat, light and mood, the HUD and the waypoint picker.
 * See README.md for the API the combat system uses.
 */
import { defineSystem } from '@/core/game';
import type { Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import type { ItemStack, PlayerId } from '@/core/types';
import { ActionError } from '@/core/net';
import { enforced, feetTile, near, type Place } from '@/net/reach';
import { BOSS_SCRIPTS } from '@/content/monsters/depths_bosses';
import { STAIR_RULES } from '@/content/biomes/_loot';
import {
  BOSSES, clampFloor, floorMapId, floorOf, isBossFloor, isDepthsMap, startFloors,
} from '@/content/maps/_lib/depths';
import {
  chestBehavior, landmarkBehavior, markerBehavior, rackBehavior, stairsBehavior, vaultLanternBehavior, waypointBehavior, type Sys,
} from './behaviours';
import { beginDefeat, installCollapseHook, revive, tickDefeats, type DefeatHooks } from './defeat';
import { hazardBehavior, installSpeedHook, tickHazards, type HazardHooks } from './hazards';
import { installHud, registerPicker, showFloorCard, updateClient } from './hud';
import { drawCarriedLights, drawStairsGlow, updateMood, updateStairs } from './light';
import { bossVictory, lightWaypoint, onMonsterSlain, onNodeBroken, peacefulBossFloor, revealStairs, tickSeals } from './stairs';
import { declareStores, local, type DepthsStores } from './state';
import { endDescent, enterFloor, onFloorLoaded, refusal, spawnPoints, startDescent, tickFloors } from './travel';
import { log, nowMinutes } from './util';

export interface SpawnPoint { tx: number; ty: number; monster: string; boss?: boolean }

export interface DepthsApi {
  /** Depths floor a player is on (0 outside). */
  floorOf(player: IPlayer | PlayerId): number;
  /** Floor of a map id ('depths:12' -> 12, else 0). */
  floorOfMap(mapId: string): number;
  /** Monster spawn points of a loaded floor (minus the ones already killed this descent) + the boss spot. */
  spawnPoints(mapId: string, kind?: 'boss' | 'regular'): SpawnPoint[];
  /** Is a world point inside the safe circle of a relit vault lantern? (haunt / meltsNearLight / Unlit Keeper rules) */
  isSafe(mapId: string, x: number, y: number): boolean;
  /** (authority) Combat: where the monster about to be reported by `monster:slain` fell (stairs drop there). */
  noteDeath(mapId: string, x: number, y: number): void;
  /** (authority) Put the stairs down now (idempotent), near (tx, ty) or at the floor's `stairs` spot. */
  revealStairs(mapId: string, tx?: number, ty?: number): boolean;
  /** (authority) A boss was beaten / calmed: unseal, stairs, Warden-sealed chest, waypoint. */
  bossDefeated(mapId: string): void;
  /** (authority) Send a player to a floor of the current descent (picker rules apply). */
  enter(player: IPlayer, floor: number): boolean;
  /** (authority) Knock a player out the Depths way (fade, Lodge, losses). Health 0 already does this. */
  defeat(player: IPlayer, reason?: string): void;
  /** Lit waypoint floors (shared). */
  litWaypoints(): number[];
  /** Deepest floor anyone reached. */
  deepest(): number;
  /** Live mist banks of a floor (centres in px, radius) for fog-swimming monsters. */
  mistBanks(mapId: string): { x: number; y: number; r: number }[];
  /** Raw stores (tests / dev tools). */
  readonly stores: DepthsStores;
}

declare module '@/core/game' {
  interface SystemApis { depths: DepthsApi }
}
declare module '@/core/events' {
  interface GameEvents {
    /** (authority) A Depths floor instance was built (or rebuilt after an unload). Combat spawns from `spawns`. */
    'depths:floor': { mapId: string; floor: number; biome: string; spawns: SpawnPoint[]; boss: string | null };
    'depths:stairs': { mapId: string; tx: number; ty: number; how: string };
    'depths:waypoint': { floor: number; player: PlayerId };
    'depths:defeat': { player: PlayerId; floor: number; lost: ItemStack[] };
    'depths:descent': { id: number; active: boolean };
  }
}

export default defineSystem<DepthsApi>({
  id: 'depths',
  init(game) {
    const st = declareStores(game);
    const L = local(game);

    // ---- signals (authority -> one client)
    const pickerSig = game.net.signal<{ player: PlayerId; from: string }>('depths.picker', (p) => {
      if (p.player !== game.net.localId) return;
      if ((game as Partial<Game>).ui) void game.ui.open('depths.picker', { from: p.from });
      else void enterAct({ floor: 1 }).catch(() => {});
    });
    const fadeSig = game.net.signal<{ player: PlayerId; phase: 'down' | 'wake'; text: string }>('depths.fade', (p) => {
      if (p.player !== game.net.localId) return;
      if (p.phase === 'down') { L.fade = { t: 0, dur: 1.4, text: p.text }; try { game.player.lock('depths.down'); } catch { /* */ } return; }
      L.fade = null;
      try { game.player.unlock('depths.down'); } catch { /* */ }
      if (p.text && (game as Partial<Game>).ui) {
        const portrait = game.sprites?.has?.('portrait.garrick') ? 'portrait.garrick' : undefined;
        setTimeout(() => { void game.ui.say({ speaker: 'Garrick', portrait, text: [p.text] } as never).catch(() => {}); }, 700);
      }
    });
    const pushSig = game.net.signal<{ player: PlayerId; dx: number; dy: number }>('depths.push', (p) => {
      if (p.player !== game.net.localId) return;
      try { const e = game.player.entity; game.world.move(e, p.dx, p.dy); } catch { /* */ }
    });
    const statusSig = game.net.signal<{ player: PlayerId; id: string; s: number }>('depths.status', (p) => {
      if (p.player !== game.net.localId) return;
      if (p.id === 'drowsy') { L.drowsyUntil = game.now + p.s; try { game.fx?.emit('zzz', game.player.entity.x, game.player.entity.y - 24, { local: true }); } catch { /* */ } }
    });
    const combat = () => (game.systems.has('combat') ? game.systems.get('combat') : null);
    const hzHooks: HazardHooks = {
      hurt(p, dmg, from, knock, kind) {
        const c = combat();
        if (c) { c.hurtPlayer(p, dmg, { x: from.x, y: from.y, kind: 'hazard', knock }); return; }
        p.damage(dmg, `depths.${kind}`);
        if (!knock) return;
        const a = Math.atan2(p.entity.y - from.y, p.entity.x - from.x);
        const dx = Math.cos(a) * knock, dy = Math.sin(a) * knock;
        if (!p.isLocal && !game.net.peers.some((x) => x.id === p.id)) game.world.move(p.entity, dx, dy);
        else pushSig({ player: p.id, dx, dy }, { player: p.id });
      },
      status(p, id, s) {
        const c = combat();
        if (c) { c.applyStatus(p, id, s); return; }
        if (id === 'burn') L.burn.set(p.id, { until: L.t + s, acc: 0 });
        else statusSig({ player: p.id, id, s }, { player: p.id });
      },
    };
    const defHooks: DefeatHooks = { fade: (pid, phase, text) => fadeSig({ player: pid, phase, text }, { player: pid }) };
    L.st = st; L.hooks = { hz: hzHooks, def: defHooks };
    // QA-COOP-06: `depths.enter` is accepted only from a picker the authority opened (mine mouth / lodge rack), for
    // the player who stood there, or standing at a mine mouth / lantern rack. Runtime grants (authority-only, per game).
    const pickerGrants = new Map<PlayerId, { map: string; tx: number; ty: number; until: number }>();
    const sys: Sys = {
      game, st,
      openPicker: (pid, from) => {
        const ft = feetTile(game.players.get(pid) as IPlayer);
        if (ft) pickerGrants.set(pid, { ...ft, until: game.now + 180 });
        pickerSig({ player: pid, from }, { player: pid });
      },
    };
    const wayDown = (p: IPlayer): Place[] => {
      const out: Place[] = [{ map: p.mapId, object: 'waypoint_select' }];
      try { for (const w of game.world.map(p.mapId).warps) if (w.to.map.startsWith('depths')) out.push({ map: p.mapId, rect: w.area }); } catch { /* no world */ }
      return out;
    };

    // ---- actions
    const enterAct = game.net.action('depths.enter', (ctx, a: { floor: number }) => {
      const floor = clampFloor(Number(a?.floor));
      if (!startFloors(st.shared.value.waypoints).includes(floor)) throw new ActionError('That waypoint is not lit yet.');
      const no = refusal(game, floor);
      if (no) throw new ActionError(no);
      if (isDepthsMap(ctx.player.mapId) && floorOf(ctx.player.mapId) !== floor && !game.world.loaded().some((m) => m.id === ctx.player.mapId)) throw new ActionError('Not from here.');
      const g = pickerGrants.get(ctx.player.id);
      const fromPicker = !!g && game.now <= g.until && near(game, ctx.player, { map: g.map, rect: { x: g.tx, y: g.ty, w: 1, h: 1 } }, 4);
      if (enforced(game) && !fromPicker && !near(game, ctx.player, wayDown(ctx.player), 3)) throw new ActionError('The way down is at the Hollow Stair mine mouth (or the lantern rack at the lodge).', 'reach');
      pickerGrants.delete(ctx.player.id);
      return enterFloor(game, st, ctx.player, floor, 'start');
    });
    const reviveAct = game.net.action('depths.revive', (ctx, a: { target: string }) => {
      const t = game.players.get(String(a?.target));
      if (!t) throw new ActionError('Nobody to help.');
      return revive(game, st, ctx.player, t, defHooks);
    });

    // ---- behaviours
    const W = game.world;
    if (W) {
      W.behaviors.register(stairsBehavior(sys));
      W.behaviors.register(waypointBehavior(sys));
      W.behaviors.register(rackBehavior(sys));
      W.behaviors.register(vaultLanternBehavior(sys));
      W.behaviors.register(chestBehavior(sys));
      W.behaviors.register(landmarkBehavior(sys));
      W.behaviors.register(hazardBehavior(game));
      if (!W.behaviors.get('marker')) W.behaviors.register(markerBehavior);
      installSpeedHook(game);
      // the mine mouth: a door warp into the Depths opens the "Descend to…" picker once a waypoint is lit
      W.onInteract((ctx) => {
        const here = (w: { area: { x: number; y: number; w: number; h: number } }, x: number, y: number) => x >= w.area.x && x < w.area.x + w.area.w && y >= w.area.y && y < w.area.y + w.area.h;
        const ptx = Math.floor(ctx.player.entity.x / 16), pty = Math.floor((ctx.player.entity.y - 1) / 16);
        const warp = ctx.map.warps.find((w) => w.to.map.startsWith('depths') && (here(w, ctx.tx, ctx.ty) || here(w, ptx, pty)));
        if (!warp || isDepthsMap(ctx.map.id)) return false;
        if (warp.requires && !game.flags.has(warp.requires)) return false;
        if (startFloors(st.shared.value.waypoints).length > 1) sys.openPicker(ctx.player.id, 'mouth');
        else enterFloor(game, st, ctx.player, 1, 'start');
        return true;
      }, 5);
    }
    installCollapseHook(game, (p, reason) => beginDefeat(game, st, p, reason, defHooks));

    // ---- conditions (custom ids used by content)
    game.conditions.register('depths.floor_at_least', (args, player) => floorOf(player?.mapId) >= (typeof args === 'number' ? args : 1));
    game.conditions.register('depths.deepest_at_least', (args) => st.shared.value.deepest >= (typeof args === 'number' ? args : 1));

    // ---- events (authority mutates)
    game.events.onAuthority('player:map', (e) => {
      const floor = floorOf(e.mapId);
      if (!floor) return;
      startDescent(game, st);
      const run = st.run.of(e.player);
      const d = st.shared.value.descent.id;
      if (run.value.descent !== d) run.update((r) => { r.descent = d; r.found = {}; r.rested = []; });
      if (floor > (run.value.deepest ?? 0)) run.patch(['deepest'], floor);
      if (floor > st.shared.value.deepest) st.shared.patch(['deepest'], floor);
      game.events.emit('floor:reached', { player: e.player, floor });
    });
    game.events.onAuthority('map:loaded', (e) => {
      if (!isDepthsMap(e.mapId)) return;
      const m = game.world.loaded().find((x) => x.id === e.mapId);
      if (!m) return;
      try { onFloorLoaded(game, st, m); peacefulBossFloor(game, st, m); } catch (err) { log(game, 'floor load', err); }
    });
    game.events.onAuthority('node:broken', (e) => onNodeBroken(game, st, e));
    game.events.onAuthority('monster:slain', (e) => onMonsterSlain(game, st, e));
    // combat's own seam events (typed by the combat system; listened to loosely so depths works without it)
    const ev = game.events as unknown as { onAuthority(type: string, fn: (e: Record<string, unknown>) => void): void };
    ev.onAuthority('combat:bossDefeated', (e) => { if (typeof e.mapId === 'string') bossVictory(game, st, e.mapId); });
    ev.onAuthority('combat:floorCleared', (e) => {
      const mapId = String(e.mapId ?? '');
      if (!floorOf(mapId) || typeof e.x !== 'number' || typeof e.y !== 'number') return;
      // boss floors open only when the boss falls (its adds are "regulars" to combat) — qa-depths QD-01
      if (isBossFloor(floorOf(mapId))) return;
      if (game.rng.chance(STAIR_RULES.lastMonsterDrop)) revealStairs(game, st, mapId, Math.floor(e.x / 16), Math.floor(((e.y as number) - 1) / 16), 'monster');
    });
    game.events.onAuthority('flag:set', (e) => {
      if (!e.value) return;
      for (const [f, id] of Object.entries(BOSSES)) {
        const flag = BOSS_SCRIPTS[id]?.flag;
        if (e.flag === flag || (Number(f) === 60 && e.flag === 'depths.dream_calmed')) {
          if (game.world.loaded().some((m) => m.id === floorMapId(Number(f)))) bossVictory(game, st, floorMapId(Number(f)));
        }
      }
    });
    game.events.onAuthority('item:gain', (e) => {
      const p = game.players.get(e.player);
      if (!p || !isDepthsMap(p.mapId) || !e.stack?.id) return;
      st.run.of(e.player).update((r) => { r.found[e.stack.id] = (r.found[e.stack.id] ?? 0) + e.stack.qty; });
    });
    // local: floor card on arrival
    game.events.on('map:enter', (e) => {
      const floor = floorOf(e.mapId);
      if (floor && floor !== L.lastFloor) showFloorCard(game, floor);
      L.lastFloor = floor;
      if (!floor) { L.fade = null; try { game.player?.unlock('depths.down'); } catch { /* */ } }
    });

    // ---- UI
    installHud(game, st, (target) => { void reviveAct({ target }).catch(() => {}); });
    registerPicker(game, st, (floor) => enterAct({ floor }).catch((e: Error) => { try { game.ui.toast(e.message, { kind: 'bad' }); } catch { /* */ } }));

    // ---- debug
    try {
      game.debug.command('depths', 'depths <floor> | reveal | light | end | info - Hollow Stair helpers', (args) => {
        const [a] = args;
        if (!game.net.isAuthority) return 'authority only';
        const me = game.player;
        if (a === 'reveal') return revealStairs(game, st, me.mapId);
        if (a === 'light') { for (const f of [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]) lightWaypoint(game, st, f); return st.shared.value.waypoints; }
        if (a === 'end') { endDescent(game, st); return st.shared.value.descent; }
        if (a === 'info' || a === undefined) return { floor: floorOf(me.mapId), descent: st.shared.value.descent, rec: st.shared.value.floors[String(floorOf(me.mapId))], waypoints: st.shared.value.waypoints };
        const n = parseInt(a, 10);
        if (Number.isFinite(n)) return enterFloor(game, st, me, clampFloor(n), 'start');
        return 'depths <floor> | reveal | light | end | info';
      });
    } catch { /* no debug */ }

    const api: DepthsApi = {
      floorOf: (p) => floorOf(typeof p === 'string' ? game.players.get(p)?.mapId : p.mapId),
      floorOfMap: (id) => floorOf(id),
      spawnPoints: (id, kind) => spawnPoints(game, st, id).filter((p) => (kind === 'boss' ? !!p.boss : kind === 'regular' ? !p.boss : true)),
      isSafe(mapId, x, y) {
        const m = game.world.loaded().find((q) => q.id === mapId);
        if (!m) return false;
        const now = nowMinutes(game);
        for (const o of m.objectsOf('vault_lantern')) {
          if (Number(o.state.litUntil ?? 0) <= now) continue;
          const def = game.world.objectDef(o.type);
          const r = Number(def.props?.safeRadius ?? 80) * Number(o.state.r ?? 1);
          if (Math.hypot(o.tx * 16 + 8 - x, o.ty * 16 + 8 - y) <= r) return true;
        }
        return false;
      },
      noteDeath(mapId, x, y) { L.deaths.set(mapId, { x, y, t: L.t }); },
      revealStairs: (id, tx, ty) => revealStairs(game, st, id, tx, ty, 'api'),
      bossDefeated: (id) => bossVictory(game, st, id),
      enter: (p, floor) => enterFloor(game, st, p, clampFloor(floor), 'start'),
      defeat: (p, reason = 'hurt') => beginDefeat(game, st, p, reason, defHooks),
      litWaypoints: () => [...st.shared.value.waypoints],
      deepest: () => st.shared.value.deepest,
      mistBanks(mapId) {
        const m = game.world.loaded().find((q) => q.id === mapId);
        if (!m) return [];
        return m.objectsOf('depths_hazard').filter((o) => o.type === 'depths.mist_bank').map((o) => {
          const t = game.now * 0.12 + o.tx * 1.7 + o.ty;
          return { x: (o.tx + 1.5) * 16 + Math.sin(t) * 10, y: (o.ty + 1.5) * 16 + Math.cos(t * 0.7) * 5, r: 48 };
        });
      },
      stores: st,
    };
    // keep helpers referenced for tests / dev tools
    return api;
  },

  newGame(game) {
    const st = declareStores(game);
    const seed = Math.floor(game.rng.stream('depths.descent:1').next() * 0x7fffffff) || 1;
    st.shared.patch(['descent', 'seed'], seed);
  },

  start(game) {
    const L = local(game);
    L.t = 0; L.empty.clear(); L.hz.clear(); L.burn.clear(); L.dream.clear(); L.defeats.clear(); L.downed.clear();
    L.fade = null; L.card = null; L.revive = null; L.lastFloor = 0;
    if (game.net.isAuthority) {
      const st = declareStores(game);
      if (st.shared.value.downed.length) st.shared.patch(['downed'], []);
    }
    // combat brings players to 0 health itself: route its down through the Depths defeat
    L.unsubDown?.();
    L.unsubDown = undefined;
    if (game.systems.has('combat') && L.st && L.hooks) {
      const st = L.st, hooks = L.hooks;
      L.unsubDown = game.systems.get('combat').onPlayerDown(({ player, mapId }) => {
        if (isDepthsMap(mapId)) { beginDefeat(game, st, player, 'hurt', hooks.def); return; }
        player.restore(0, Math.ceil(player.maxHealth / 2) - player.health);
        player.notify('You stagger, catch your breath, and get back up.', { kind: 'bad' });
      });
    }
  },

  simulate(dt, game) {
    const L = local(game);
    const st = L.st;
    if (!st || !L.hooks) return;
    L.t += dt;
    tickFloors(game, st, dt);
    tickHazards(game, dt, L.hooks.hz);
    L.syncT -= dt;
    if (L.syncT <= 0) { L.syncT = 0.25; tickSeals(game, st); }
    tickDefeats(game, st, L.hooks.def);
  },

  update(dt, game) {
    const st = local(game).st;
    if (!game.world || !st) return;
    updateMood(game, dt);
    updateStairs(game, dt, st.shared.value.descent.seed);
    updateClient(game, st, dt, (target) => { void game.net.call('depths.revive', { target }).catch(() => {}); });
  },

  draw(game) { drawCarriedLights(game); drawStairsGlow(game); },
});
