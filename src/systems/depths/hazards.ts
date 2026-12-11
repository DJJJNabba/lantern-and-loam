/**
 * Behaviour `depths_hazard` (depths.md §10.2) by `props.kind`:
 *   falling_dirt  loose ceiling: someone near -> dust + shadow for `warn` s -> damage within `radius`, rearm later
 *   steam / ember timed vents and cracks on a shared beat: idle -> warn (hiss, glow) -> burst (damage, push / burn)
 *   slick / drowsy floor slows (drip slicks, dream pools) through a world.speedAt wrapper; dream pools make you drowsy
 *   mist_bank     a drifting fog bank (cosmetic drift; the static `mist.<i>` zone thickens the fog)
 * Authority drives the phases through `state.ph` (replicated); every client plays the cosmetics from state changes.
 */
import type { Game } from '@/core/game';
import type { ObjectDef } from '@/core/schema';
import type { IPlayer } from '@/core/player';
import { TILE } from '@/core/types';
import type { IMap, ObjectBehavior, WorldObject } from '@/core/world';
import { floorOf, isDepthsMap } from '@/content/maps/_lib/depths';
import { local } from './state';
import { hasEffect } from './util';

const num = (v: unknown, d = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const centre = (o: WorldObject, def: ObjectDef) => ({ x: (o.tx + (def.size?.[0] ?? 1) / 2) * TILE, y: (o.ty + (def.size?.[1] ?? 1) / 2) * TILE });

export interface HazardHooks {
  /** Hurt a player from a world point (combat's hurtPlayer when present: defense, i-frames, knockback). */
  hurt(p: IPlayer, damage: number, from: { x: number; y: number }, knock: number, kind: string): void;
  /** Give a player a short status ('drowsy' | 'burn'); combat's applyStatus when present. */
  status(p: IPlayer, id: 'drowsy' | 'burn', seconds: number): void;
}

/** Phase of a timed hazard at authority time t (pure). */
export function timedPhase(t: number, period: number, warn: number, burst: number, beat: number): 'idle' | 'warn' | 'burst' {
  const pos = (((t + (beat % 4) * period / 4) % period) + period) % period;
  if (pos >= period - burst) return 'burst';
  if (pos >= period - burst - warn) return 'warn';
  return 'idle';
}

export function hazardBehavior(game: Game): ObjectBehavior {
  return {
    id: 'depths_hazard',
    prompt: () => null,
    solid: () => false,
    view(obj, def) {
      const kind = String(def.props?.kind ?? '');
      const ph = String(obj.state.ph ?? 'idle');
      if (kind === 'mist_bank') {
        const t = game.now * 0.12 + obj.tx * 1.7 + obj.ty;
        return { hidden: true, extras: [{ sprite: def.sprite ?? `obj.${obj.type}`, dx: Math.sin(t) * 10, dy: Math.cos(t * 0.7) * 5, layer: 'overhead' }] };
      }
      if (kind === 'steam' || kind === 'ember') {
        const base = def.light ?? { radius: 20, color: [1, 0.5, 0.25] as [number, number, number], intensity: 0.5 };
        const k = ph === 'burst' ? 2 : ph === 'warn' ? 1.4 : 0.6;
        return { anim: ph === 'idle' ? undefined : ph, light: { ...base, radius: base.radius * (ph === 'burst' ? 1.6 : 1), intensity: (base.intensity ?? 0.5) * k } };
      }
      if (kind === 'falling_dirt') return ph === 'warn' ? { anim: 'warn', scaleX: 1 + 0.1 * Math.sin(game.now * 20) } : null;
      return null;
    },
    onStateChange(obj, prev) {
      const def = game.world.objectDef(obj.type);
      const kind = String(def.props?.kind ?? '');
      const { x, y } = centre(obj, def);
      const ph = obj.state.ph, was = prev.ph;
      if (ph === was) return;
      const L = { local: true, mapId: obj.mapId };
      try {
        if (kind === 'steam' && ph === 'warn') game.audio?.sfx('hazard.steam', { x, y, mapId: obj.mapId, volume: 0.4, local: true, pitch: 1.3 });
        if (kind === 'steam' && ph === 'burst') { game.fx?.emit('steam', x, y, { ...L, count: 22 }); game.audio?.sfx('hazard.steam', { x, y, mapId: obj.mapId, local: true }); }
        if (kind === 'ember' && ph === 'warn') game.fx?.emit('ember', x, y, { ...L, count: 6 });
        if (kind === 'ember' && ph === 'burst') { game.fx?.emit('sparks', x, y, { ...L, count: 18 }); game.fx?.emit('ember', x, y, { ...L, count: 16 }); game.audio?.sfx('hazard.ember', { x, y, mapId: obj.mapId, local: true }); }
        if (kind === 'falling_dirt' && ph === 'warn') { game.fx?.emit('dust', x, y - 10, { ...L, count: 6, z: 24 }); game.audio?.sfx('hazard.rumble', { x, y, mapId: obj.mapId, local: true, volume: 0.5 }); }
        if (kind === 'falling_dirt' && ph === 'fall') { game.fx?.emit('dirt', x, y, { ...L, count: 18 }); game.fx?.emit('stone', x, y, { ...L, count: 6 }); if (game.world.current?.id === obj.mapId) game.fx?.shake(1.5, 0.15); }
      } catch { /* cosmetic */ }
    },
  };
}

/** Floor slow under a world point (drip slick 0.6, dream pool 0.5), or 1. Pure over the replicated objects. */
export function floorSlow(game: Game, map: IMap, x: number, y: number): number {
  const tx = Math.floor(x / TILE), ty = Math.floor((y - 1) / TILE);
  const o = map.objectAt(tx, ty);
  if (!o) return 1;
  const def = game.world.objectDef(o.type);
  if (def.behavior !== 'depths_hazard') return 1;
  const kind = def.props?.kind;
  if (kind === 'slick' || kind === 'drowsy') return num(def.props?.slow, 1);
  return 1;
}

/** Wrap world.speedAt so Depths floor hazards slow walkers (every client; the controller asks for its own player). */
export function installSpeedHook(game: Game): void {
  const w = game.world as unknown as { speedAt?: (mapId: string, x: number, y: number) => number; __depthsSpeed?: boolean };
  if (!w || w.__depthsSpeed) return;
  const orig = typeof w.speedAt === 'function' ? w.speedAt.bind(w) : null;
  w.__depthsSpeed = true;
  w.speedAt = (mapId, x, y) => {
    let s = orig ? orig(mapId, x, y) : 1;
    if (!isDepthsMap(mapId)) return s;
    try {
      const me = game.player;
      const mine = me && me.mapId === mapId && Math.abs(me.entity.x - x) < 2 && Math.abs(me.entity.y - y) < 2;
      if (mine && game.now < local(game).drowsyUntil) s *= 0.7;
      const m = game.world.loaded().find((q) => q.id === mapId);
      if (m) {
        const slow = floorSlow(game, m, x, y);
        if (slow < 1 && !(mine && hasEffect(game, me, 'sure_foot'))) s *= slow;
      }
    } catch { /* never break movement */ }
    return s;
  };
}

/** (authority, fixed step) Run every hazard on loaded Depths floors that have players. */
export function tickHazards(game: Game, dt: number, hooks: HazardHooks): void {
  const L = local(game);
  for (const m of game.world.loaded()) {
    if (!floorOf(m.id)) continue;
    const players = game.players.onMap(m.id);
    if (!players.length) continue;
    for (const o of m.objectsOf('depths_hazard')) {
      const def = game.world.objectDef(o.type);
      const pr = def.props ?? {};
      const kind = String(pr.kind ?? '');
      const c = centre(o, def);
      const key = `${m.id}:${o.uid}`;
      const near = (rad: number) => players.filter((p) => Math.hypot(p.entity.x - c.x, p.entity.y - 4 - c.y) <= rad);
      if (kind === 'steam' || kind === 'ember') {
        const ph = timedPhase(L.t, num(pr.period, 4), num(pr.warn, 0.9), num(pr.burst, 1), num(o.state.beat));
        const rt = L.hz.get(key) ?? { phase: 'idle', until: 0, hitSeq: 0 };
        if (ph !== rt.phase) {
          if (ph === 'burst') rt.hitSeq++;
          rt.phase = ph; L.hz.set(key, rt);
          m.patchObject(o, { ph });
        }
        if (ph === 'burst') {
          for (const p of near(num(pr.radius, 18) + 4)) {
            const k2 = `${key}:${p.id}`;
            const hit = L.hz.get(k2);
            if (hit && hit.hitSeq === rt.hitSeq) continue;
            L.hz.set(k2, { phase: 'hit', until: 0, hitSeq: rt.hitSeq });
            if (hasEffect(game, p, 'vent_ward')) continue;
            hooks.hurt(p, num(pr.damage, 10), c, kind === 'steam' ? num(pr.knockback, 32) : 0, kind);
            if (kind === 'ember') hooks.status(p, 'burn', num(pr.burn, 3));
          }
        }
      } else if (kind === 'falling_dirt') {
        const rt = L.hz.get(key) ?? { phase: 'idle', until: 0, hitSeq: 0 };
        if (rt.phase === 'idle' && near(num(pr.radius, 16) + 10).length) {
          rt.phase = 'warn'; rt.until = L.t + num(pr.warn, 0.8); m.patchObject(o, { ph: 'warn' });
        } else if (rt.phase === 'warn' && L.t >= rt.until) {
          for (const p of near(num(pr.radius, 16))) hooks.hurt(p, num(pr.damage, 6), c, 8, 'ceiling');
          rt.phase = 'rest'; rt.until = L.t + num(pr.rearm, 20); m.patchObject(o, { ph: 'fall' });
        } else if (rt.phase === 'rest' && L.t >= rt.until) {
          rt.phase = 'idle'; m.patchObject(o, { ph: 'idle' });
        }
        L.hz.set(key, rt);
      } else if (kind === 'drowsy') {
        for (const p of players) {
          const inside = floorSlow(game, m, p.entity.x, p.entity.y) < 1 && m.objectAt(Math.floor(p.entity.x / TILE), Math.floor((p.entity.y - 1) / TILE))?.uid === o.uid;
          if (!inside) continue;
          const tIn = (L.dream.get(p.id) ?? 0) + dt;
          L.dream.set(p.id, tIn);
          if (tIn >= num(pr.drowsyAfter, 2) && !hasEffect(game, p, 'sure_foot')) {
            L.dream.set(p.id, -num(pr.drowsyFor, 2.5));
            hooks.status(p, 'drowsy', num(pr.drowsyFor, 2.5));
          }
        }
      }
    }
  }
  // burning players: 2 HP/s
  for (const [pid, b] of L.burn) {
    if (L.t >= b.until) { L.burn.delete(pid); continue; }
    b.acc += dt;
    if (b.acc >= 0.5) { b.acc -= 0.5; game.players.get(pid)?.damage(1, 'depths.burn'); }
  }
  // dream-pool timers decay when out of the pools
  for (const [pid, v] of L.dream) {
    const p = game.players.get(pid);
    if (!p || !isDepthsMap(p.mapId)) { L.dream.delete(pid); continue; }
    const m = game.world.loaded().find((q) => q.id === p.mapId);
    if (m && floorSlow(game, m, p.entity.x, p.entity.y) >= 1) L.dream.set(pid, Math.min(0, v + dt) * (v < 0 ? 1 : 0));
  }
}
