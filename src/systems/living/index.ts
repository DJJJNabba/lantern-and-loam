/**
 * living — makes the valley feel inhabited at every hour: the lamplighter's round, villager activities, pettable
 * animals, local wildlife and farm life, ambient detail (bells, chimes, smoke, puddles, dew) and ambience variants.
 * See README.md. Authority: lamp round + pets (stores/world mutators/actions). Everything else is LOCAL cosmetics.
 */
import { defineSystem, type Game } from '@/core/game';
import { TILE } from '@/core/types';
import type { UseCtx } from '@/core/world';
import { ActivityView } from './activity-view';
import { Ambient } from './ambient';
import { ambienceCtx, installAmbience } from './audio';
import { Critters } from './critters';
import { FARMLIFE } from './farmlife';
import { LampRound, lampKey } from './lamps';
import { Pets, PETS } from './pets';
import { BY_LUNE, LAMPLIGHTER, newShared, type LivingShared } from './types';
import { WILDLIFE } from './wildlife';
import { anchorOf, currentMap, fx, localPos } from './util';

export interface LivingApi {
  /** Is this lamp held dark for tonight's round (all clients)? */
  isHeld(mapId: string, uid: number): boolean;
  /** Tonight's lamplighter window {start, end, maps} or null (all clients; from the replicated plan). */
  roundWindow(): { start: number; end: number; maps: string[] } | null;
  /** Ids of the pettable animals. */
  readonly pets: readonly string[];
  /** Live counts for perf/debug: critters, activity props, puddles, sprites submitted last frame. */
  stats(): { critters: number; activities: number; puddles: number; drawn: number; ms: number };
  /** (internal, tests/dev) */
  readonly round: LampRound;
}

declare module '@/core/game' {
  interface SystemApis { living: LivingApi }
}

interface Ctx { round: LampRound; pets: Pets; act: ActivityView; critters: Critters; amb: Ambient; audio?: { replay(): void; uninstall(): void }; prompt?: () => void; off: boolean; ms: number }
const ctxs = new WeakMap<Game, Ctx>();

export default defineSystem<LivingApi>({
  id: 'living',
  deps: ['npc', 'world-basics', 'players'],
  init(game) {
    const store = game.state.shared<LivingShared>('living', newShared, { version: 1 });
    const round = new LampRound(game, store);
    const pets = new Pets(game, store);
    const c: Ctx = { round, pets, act: new ActivityView(game), critters: new Critters(game, [...WILDLIFE, ...FARMLIFE]), amb: new Ambient(game), off: false, ms: 0 };
    ctxs.set(game, c);

    // ---- signals: Lune's thank-you (one player) + her happy look (everyone on that map)
    const thanks = game.net.signal<{ player: string; map: string }>('living.thanks', (m) => {
      const e = game.systems.has('npc') ? game.systems.get('npc').entity(LAMPLIGHTER) : undefined;
      if (e && e.mapId === m.map) e.local.emote = { id: 'happy', until: game.now + 2.5 };
      if (m.player === game.net.localId) {
        try { game.ui?.toast('Lune: "Light kept." She raises her pole to you.', { kind: 'good' }); } catch { /* no ui */ }
      }
    });

    // ---- the player lights a held lamp for her (tile handler: after the light behaviour declines non-toggles)
    game.world?.onInteract((ctx: UseCtx) => {
      const o = ctx.object;
      if (!o || !round.isHeld(o)) return false;
      round.playerLights(o, ctx.map, ctx.player.id, (pid) => thanks({ player: pid, map: ctx.map.id }, { map: ctx.map.id }));
      return true;
    }, 60);

    // ---- pets
    game.world?.entityKinds.register(pets.kind());

    // ---- local juice when the lamplighter's pole touches a lamp near you
    let seen: Readonly<Record<string, number>> = {};
    store.onChange((v) => {
      const prev = seen; seen = v.round.lamps;
      const me = localPos(game);
      if (!me || !game.world) return;
      for (const [k, code] of Object.entries(v.round.lamps)) {
        if (code !== BY_LUNE || prev[k] === BY_LUNE) continue;
        const i = k.lastIndexOf(':');
        if (k.slice(0, i) !== me.mapId) continue;
        const o = game.world.map(me.mapId).object(Number(k.slice(i + 1)));
        if (!o) continue;
        const def = game.world.objectDef(o.type);
        const a = anchorOf(o, def);
        if (Math.hypot(a.x - me.x, a.y - me.y) > 14 * TILE) continue;
        fx(game, 'sparks', a.x + (def.light?.dx ?? 0), a.y + (def.light?.dy ?? -20), { count: 3, scale: 0.5, mapId: me.mapId, local: true });
      }
    });

    registerDebug(game, c);

    return {
      isHeld: (mapId, uid) => { try { return round.isHeld(game.world.map(mapId).object(uid)); } catch { return false; } },
      roundWindow: () => round.current(),
      pets: PETS.map((p) => p.id),
      stats: () => ({ critters: c.critters.list.length, activities: c.act.active.length, puddles: c.amb.puddles, drawn: c.critters.drawn + c.act.drawn + c.amb.puddles, ms: Math.round(c.ms * 1000) / 1000 }),
      round,
    };
  },
  start(game) {
    const c = ctxs.get(game);
    if (!c) return;
    c.critters.clear();
    if (!c.audio) {
      c.audio = installAmbience(game, () => ambienceCtx(game, currentMap(game)));
      game.events.on('map:enter', () => c.audio?.replay());
      game.events.on('season:change', () => c.audio?.replay());
    }
    if (!c.prompt && game.systems.has('players')) {
      try {
        c.prompt = game.systems.get('players').registerPrompt((q) => (q.object && c.round.isHeld(q.object) ? { text: 'Light', priority: 26 } : null), 26);
      } catch (e) { game.debug.log('living', 'prompt registration failed', e); }
    }
  },
  simulate(dt, game) {
    const c = ctxs.get(game);
    if (!c || !game.world) return;
    try { c.round.simulate(dt); } catch (e) { game.debug.log('living', 'round failed', e); }
    c.pets.simulate(dt);
  },
  update(dt, game) {
    const c = ctxs.get(game);
    if (!c || !game.world || c.off) return;
    const t0 = performance.now();
    const map = currentMap(game);
    c.act.update(dt);
    c.critters.update(dt, map);
    c.amb.update(dt, map);
    c.ms = c.ms * 0.95 + (performance.now() - t0) * 0.05;
  },
  draw(game) {
    const c = ctxs.get(game);
    if (!c || !game.world || !(game as Partial<Game>).renderer || c.off) return;
    const t0 = performance.now();
    c.act.draw();
    c.critters.draw();
    c.amb.draw(currentMap(game));
    c.ms += (performance.now() - t0) * 0.05;
  },
});

function registerDebug(game: Game, c: Ctx): void {
  game.debug.command('living', 'living [hold|release|pets|critters|on|off] - the living-world system (off = local cosmetics off, for A/B perf)', (args) => {
    const sub = args[0] ?? '';
    if (sub === 'hold') { const w = c.round.current(); if (!w) return 'no round tonight'; c.round.holdAll(w); return 'held'; }
    if (sub === 'release') { c.round.releaseAll(); return 'released'; }
    if (sub === 'off' || sub === 'on') { c.off = sub === 'off'; if (c.off) { c.critters.clear(); c.act.unhideAll(); } return `local cosmetics ${sub}`; }
    if (sub === 'pets') {
      return PETS.map((p) => { const e = c.pets.entity(p.id); return `${p.id}: ${e ? `${e.mapId} ${Math.round(e.x / TILE)},${Math.round(e.y / TILE)} ${String(e.data.act)}` : '-'}`; }).join('\n');
    }
    if (sub === 'critters') {
      const n: Record<string, number> = {};
      for (const k of c.critters.list) n[k.sp] = (n[k.sp] ?? 0) + 1;
      return JSON.stringify(n);
    }
    const w = c.round.current();
    const lamps = (game.state.shared<LivingShared>('living', newShared).value.round.lamps);
    const codes = Object.values(lamps);
    return [
      `round: ${w ? `${game.clock.format(w.start)}-${game.clock.format(w.end)} on ${w.maps.join(',')}` : 'none tonight'}`,
      `lamps: held ${codes.filter((x) => x === 0).length}, by Lune ${codes.filter((x) => x === 1).length}, by players ${codes.filter((x) => x === 2).length}`,
      `critters ${c.critters.list.length}, activities ${c.act.active.length}, puddles ${c.amb.puddles}`,
    ].join('\n');
  });
  void lampKey;
}
