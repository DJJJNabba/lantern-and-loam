/**
 * System `combat`: light action combat for the Hollow Stair. See README.md.
 *  - player side: weapon feel, combos, charge, hit detection on the authority (`combat.swing`), dodge-step
 *    (`combat.dodge`), hurt/knockback/i-frames, gear effects, statuses;
 *  - monsters: entity kind `monster` with eight AI archetypes + six scripted bosses, projectiles and hazard zones;
 *  - Depths seam: `populate(mapId)` (automatic for `depths:<n>` maps unless turned off), `onPlayerDown(fn)`.
 */
import { COMBAT } from '@/content/monsters/_combat';
import type { Game } from '@/core/game';
import { ActionError } from '@/core/net';
import { defineSystem } from '@/core/game';
import { registerCommands, wrapSpawn } from './debug';
import { definePresets, drawMarkers, drawPlayers, monsterVisuals, projDraw, zoneDraw } from './draw';
import { applyStatus, hurtPlayer, tickPlayers } from './hurt';
import { localUpdate, onFxMsg } from './local';
import { installHud } from './hud';
import { projKind, zoneKind } from './hazards';
import { installSwing, installVictory } from './hits';
import { monsterKind, populate, spawnMonster, tickRespawns } from './mobs';
import { hear } from './monster';
import {
  type CombatSave, type FxMsg, type Runtime, type SessionState, type StatusState, combatLevelOf, effectsOf, fx, monstersOn, skillMod,
  newClientState, scratchOf,
} from './runtime';
import { COMBAT_SFX } from './sounds';
import type { CombatApi } from './types';

export type { CombatApi } from './types';

export default defineSystem<CombatApi>({
  id: 'combat',
  deps: ['players'],
  init(game: Game) {
    const status = game.state.perPlayer<StatusState>('combat.status', () => ({ slow: 0, blind: false, drowsy: false, burn: false }), { public: true, persist: false });
    const save = game.state.perPlayer<CombatSave>('combat', () => ({ emberDay: -1 }));
    const session = game.state.shared<SessionState>('combat.session', () => ({ god: {}, floors: {} }), { persist: false });
    const rt: Runtime = {
      game, time: 0, status, save, session, sendFx: () => {}, downHandlers: new Set(), autoPopulate: true, pendingMaps: new Map(),
      onFx: new Set(), client: newClientState(), dtLast: 1 / 60, respawnT: {},
    };
    (game as unknown as { __combat?: Runtime }).__combat = rt;
    rt.sendFx = game.net.signal<FxMsg>('combat.fx', (msg) => { onFxMsg(rt, msg); for (const fn of rt.onFx) fn(msg); });
    rt.spawnMonster = (mapId, id, x, y, opts) => spawnMonster(rt, mapId, id, x, y, opts);

    // sounds the audio content does not define yet
    try { const reg = game.content.sfx; const missing = COMBAT_SFX.filter((s) => !reg.has(s.id)); if (missing.length) reg.define(missing); } catch { /* no registry */ }

    // entity kinds
    const vis = monsterVisuals(rt);
    game.world.entityKinds.register({ ...monsterKind(rt), ...vis, prompt: () => null });
    game.world.entityKinds.register({ ...projKind(rt), draw: (e, r, g) => projDraw(e, r, g), prompt: () => null });
    game.world.entityKinds.register({ ...zoneKind(rt), draw: (e, r, g) => zoneDraw(e, r, g), prompt: () => null });

    // actions
    const swing = installSwing(rt);
    const dodge = game.net.action<{ dx: number; dy: number }, { ok: boolean }>('combat.dodge', (ctx) => {
      const p = ctx.player;
      const S = scratchOf(p);
      if (rt.time - S.dodgeAt < COMBAT.dodge.cooldown * 0.6) throw new ActionError('Not yet.', 'rate');
      if (rt.status.of(p.id).value.drowsy) throw new ActionError('Too drowsy to dodge.', 'drowsy');
      if (!effectsOf(game, p).has('dodge_light')) {
        const cost = COMBAT.dodge.energy * Math.max(0, skillMod(game, p, 'energy.dodge', 1));   // Combat 2: −25 %
        if (p.energy <= cost) throw new ActionError('Too tired to dodge.', 'tired');
        if (cost > 0) p.useEnergy(cost);
      }
      S.dodgeAt = rt.time;
      S.dodgeIUntil = rt.time + COMBAT.dodge.iframes + 0.06;
      if (p.id !== game.net.localId) fx(game)?.emit('dust', p.entity.x, p.entity.y, { count: 4, mapId: p.entity.mapId });
      return { ok: true };
    });
    installVictory(rt);

    // Depths seam: auto-populate `depths:<n>` maps a moment after they load (unless the depths system did it)
    game.events.on('map:loaded', (e) => {
      if (!game.net.isAuthority) return;
      if (!/^depths:\d+$/.test(e.mapId)) return;
      // a freshly built instance (new descent, or a rebuild after an unload): forget the previous instance's
      // population record so it is populated again from the depths spawn points (qa-depths QD-04 / QD-05)
      if (rt.session.value.floors?.[e.mapId]) rt.session.update((d) => { delete d.floors[e.mapId]; });
      delete rt.respawnT[e.mapId];
      if (rt.autoPopulate) rt.pendingMaps.set(e.mapId, rt.time);
    });

    // noise: a rock breaking on a Depths floor brings the biome's idle monsters to look (biome `gen.noise`)
    game.events.onAuthority('node:broken', (e) => {
      if (!/^depths:\d+$/.test(e.mapId)) return;
      const p = game.players.get(e.player);
      if (p) hear(rt, e.mapId, e.tx * 16 + 8, e.ty * 16 + 8, p);
    });

    registerCommands(rt);
    definePresets(game);
    installHud(rt);
    (rt as unknown as { deps: unknown }).deps = { swing, dodge };

    const api: CombatApi = {
      spawn: (mapId, id, x, y, opts) => spawnMonster(rt, mapId, id, x, y, opts),
      populate: (mapId, opts) => populate(rt, mapId, opts),
      setAutoPopulate: (on) => { rt.autoPopulate = on; if (!on) rt.pendingMaps.clear(); },
      onPlayerDown: (fn) => { rt.downHandlers.add(fn); return () => { rt.downHandlers.delete(fn); }; },
      hurtPlayer: (p, dmg, from) => hurtPlayer(rt, p, dmg, from),
      applyStatus: (p, s, secs, v) => applyStatus(rt, p, s, secs, v),
      monsters: (mapId) => monstersOn(game, mapId),
      effects: (p) => new Set(effectsOf(game, p).keys()),
      combatLevel: (p) => combatLevelOf(game, p),
      setGodmode: (pid, on) => rt.session.update((s) => { if (on) s.god[pid] = true; else delete s.god[pid]; }),
    };
    return api;
  },
  start(game) {
    const rt = runtimeOf(game);
    if (!rt) return;
    rt.time = 0;
    rt.pendingMaps.clear();
    Object.assign(rt.client, newClientState());
    wrapSpawn(rt);
  },
  simulate(dt, game) {
    const rt = runtimeOf(game);
    if (!rt) return;
    rt.time += dt;
    tickPlayers(rt, dt);
    for (const [mapId, at] of rt.pendingMaps) {
      if (rt.time - at < 0.3) continue;
      rt.pendingMaps.delete(mapId);
      if (game.world.hasMap(mapId) && !rt.session.value.floors?.[mapId]) populate(rt, mapId);
    }
    if (Math.floor(rt.time / 5) !== Math.floor((rt.time - dt) / 5)) tickRespawns(rt);
  },
  update(dt, game) {
    const rt = runtimeOf(game);
    if (!rt) return;
    const deps = (rt as unknown as { deps?: Parameters<typeof localUpdate>[1] }).deps;
    if (deps) localUpdate(rt, deps, dt);
  },
  draw(game) {
    const rt = runtimeOf(game);
    if (!rt || !game.renderer || !game.world?.current) return;
    drawMarkers(game, game.renderer);
    drawPlayers(game, game.renderer);
  },
});

/** The combat runtime of a game (tests and dev pages). */
export function runtimeOf(game: Game): Runtime | undefined { return (game as unknown as { __combat?: Runtime }).__combat; }
