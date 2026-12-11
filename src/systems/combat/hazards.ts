/**
 * Projectile (`combat.proj`) and ground-zone (`combat.zone`) entity kinds. Both are simulated on the authority and
 * replicated as plain entities (data + motion), so guests see every bead, ring, puddle and warning marker.
 *
 * Projectiles `data.p`: water_bead | ore_shard | slag_glob (lobbed, `arc`) | coal (lobbed) | sound_ring (expanding,
 * one gap) | moon_ring | homing_flame | spit_bead.
 * Zones `data.z`: slime | brine | puddle (slow) · embers | lava (burn) · ash (blind+damage) · dust (drowsy) · fog (blind)
 * · strike (warned circle that hits once: rocks, spines, eruptions, shockwaves, vents) · votive (Delving Dream lights).
 */
import type { IPlayer } from '@/core/player';
import type { Json } from '@/core/types';
import { TILE } from '@/core/types';
import type { Entity, EntityKind } from '@/core/world';
import { angDiff, bodyOf, isWallTile } from './geom';
import { applyStatus, hurtPlayer, playersIn } from './hurt';
import { effectsOf, fightersOn, fx, type Runtime } from './runtime';

export interface ProjSpec {
  p: string;
  vx?: number; vy?: number;
  dmg: number;
  src: string;
  life?: number;
  /** Lobbed: lands on (tx, ty) after T seconds; leaves a puddle zone for `puddle` s. */
  arc?: { tx: number; ty: number; T: number; puddle?: number; r?: number };
  /** Expanding ring: growth px/s, max radius, gap angle (rad). */
  ring?: { g: number; max: number; gap: number };
  /** Homing turn rate (rad/s) and speed. */
  home?: { turn: number; speed: number };
  /** Zone left where a straight projectile bursts. */
  burst?: string;
}

export interface ZoneSpec {
  z: string;
  r: number;
  /** Warning seconds before it becomes active (marker shown). */
  warn?: number;
  /** Active seconds (strike zones hit once at the start of it). */
  act?: number;
  dmg?: number;
  /** Status value (slow mult / blind or drowsy seconds). */
  v?: number;
  src?: string;
  knock?: number;
}

interface HazLocal { age: number; hit: string[]; dead?: boolean }
const hz = (e: Entity): HazLocal => ((e.local as { hz?: HazLocal }).hz ??= { age: 0, hit: [] });

export function spawnProj(rt: Runtime, mapId: string, x: number, y: number, s: ProjSpec): Entity {
  const data: Record<string, Json> = { p: s.p, dmg: Math.round(s.dmg), src: s.src };
  if (s.vx !== undefined) data.vx = Math.round(s.vx * 10) / 10;
  if (s.vy !== undefined) data.vy = Math.round(s.vy * 10) / 10;
  if (s.life) data.life = s.life;
  if (s.arc) data.arc = [Math.round(x), Math.round(y), Math.round(s.arc.tx), Math.round(s.arc.ty), s.arc.T, s.arc.puddle ?? 0, s.arc.r ?? 12];
  if (s.ring) data.ring = [s.ring.g, s.ring.max, Math.round(s.ring.gap * 100) / 100];
  if (s.home) data.home = [s.home.turn, s.home.speed];
  if (s.burst) data.burst = s.burst;
  return rt.game.world.spawn({ kind: 'combat.proj', mapId, x, y, w: 4, h: 4, solid: false, sprite: `fx.combat.${s.p}`, data });
}

export function spawnZone(rt: Runtime, mapId: string, x: number, y: number, s: ZoneSpec): Entity {
  const data: Record<string, Json> = { z: s.z, r: Math.round(s.r), warn: s.warn ?? 0, act: s.act ?? 0.2 };
  if (s.dmg) data.dmg = Math.round(s.dmg);
  if (s.v !== undefined) data.v = s.v;
  if (s.src) data.src = s.src;
  if (s.knock) data.kn = s.knock;
  return rt.game.world.spawn({ kind: 'combat.zone', mapId, x, y, w: 2, h: 2, solid: false, sprite: `fx.combat.zone`, data });
}

const n = (v: Json | undefined, d = 0): number => (typeof v === 'number' ? v : d);

function hitPlayer(rt: Runtime, e: Entity, p: IPlayer, dmg: number, kind: 'projectile' | 'hazard', fromX: number, fromY: number, knock?: number): void {
  const L = hz(e);
  if (L.hit.includes(p.id)) return;
  L.hit.push(p.id);
  hurtPlayer(rt, p, dmg, { x: fromX, y: fromY, monster: String(e.data.src ?? ''), kind, knock });
}

export function projKind(rt: Runtime): EntityKind {
  return {
    id: 'combat.proj',
    netMove: 'authority',
    simulate(e, dt, game) {
      const L = hz(e);
      if (L.dead) return;
      L.age += dt;
      const d = e.data;
      const map = game.world.map(e.mapId);
      const die = () => { L.dead = true; game.world.despawn(e); };
      const ring = d.ring as number[] | undefined;
      const arc = d.arc as number[] | undefined;
      if (ring) {
        const r = ring[0] * L.age;
        if (r >= ring[1]) { die(); return; }
        for (const p of fightersOn(game, e.mapId)) {
          const b = bodyOf(p.entity);
          const pd = Math.hypot(b.x - e.x, b.y - e.y);
          if (Math.abs(pd - r) > 5) continue;
          if (Math.abs(angDiff(Math.atan2(b.y - e.y, b.x - e.x), ring[2])) < 0.36) continue; // the gap (≈40°)
          hitPlayer(rt, e, p, n(d.dmg), 'projectile', e.x, e.y);
        }
        return;
      }
      if (arc) {
        const [sx, sy, tx, ty, T, puddle, rr] = arc;
        const k = Math.min(1, L.age / T);
        e.x = sx + (tx - sx) * k; e.y = sy + (ty - sy) * k;
        if (k >= 1) {
          for (const p of playersIn(rt, e.mapId, tx, ty, rr)) hitPlayer(rt, e, p, n(d.dmg), 'hazard', tx, ty);
          try { fx(game)?.emit(d.p === 'coal' ? 'ember' : 'sparks', tx, ty, { count: 8, mapId: e.mapId }); } catch { /* optional */ }
          if (puddle > 0) spawnZone(rt, e.mapId, tx, ty, { z: 'lava', r: rr, act: puddle, v: 2, src: String(d.src ?? '') });
          die();
        }
        return;
      }
      const home = d.home as number[] | undefined;
      let vx = n(d.vx), vy = n(d.vy);
      if (home) {
        const ps = fightersOn(game, e.mapId);
        let best: IPlayer | null = null, bd = Infinity;
        for (const p of ps) { const dd = Math.hypot(p.entity.x - e.x, p.entity.y - e.y); if (dd < bd) { bd = dd; best = p; } }
        const L2 = e.local as { hv?: { x: number; y: number } };
        const v = (L2.hv ??= { x: vx || home[1], y: vy });
        if (best) {
          const want = Math.atan2(best.entity.y - 6 - e.y, best.entity.x - e.x);
          const cur = Math.atan2(v.y, v.x);
          const turn = Math.max(-home[0] * dt, Math.min(home[0] * dt, angDiff(want, cur)));
          v.x = Math.cos(cur + turn) * home[1]; v.y = Math.sin(cur + turn) * home[1];
        }
        vx = v.x; vy = v.y;
      }
      e.x += vx * dt; e.y += vy * dt;
      e.vx = vx; e.vy = vy;
      const life = n(d.life, 3);
      if (L.age >= life) { die(); return; }
      if (isWallTile(map, Math.floor(e.x / TILE), Math.floor((e.y - 1) / TILE))) {
        try { fx(game)?.emit('splash', e.x, e.y, { count: 4, mapId: e.mapId, scale: 0.6 }); } catch { /* optional */ }
        die(); return;
      }
      for (const p of fightersOn(game, e.mapId)) {
        const b = bodyOf(p.entity);
        if (Math.hypot(b.x - e.x, b.y - (e.y - 4)) <= 7) {
          hitPlayer(rt, e, p, n(d.dmg), 'projectile', e.x - vx * 0.1, e.y - vy * 0.1);
          if (typeof d.burst === 'string') spawnZone(rt, e.mapId, e.x, e.y, { z: d.burst, r: 12, act: 4, v: 0.6 });
          die(); return;
        }
      }
    },
    animate(e, dt) { e.animTime += dt; },
  };
}

export function zoneKind(rt: Runtime): EntityKind {
  return {
    id: 'combat.zone',
    netMove: 'authority',
    simulate(e, dt, game) {
      const L = hz(e);
      if (L.dead) return;
      const prevAge = L.age;
      L.age += dt;
      const d = e.data;
      const warn = n(d.warn), act = n(d.act, 0.2), r = n(d.r, 12);
      if (L.age >= warn + act) { L.dead = true; game.world.despawn(e); return; }
      if (L.age < warn) return;
      const justActive = prevAge < warn || prevAge === 0;
      const z = String(d.z);
      const inside = playersIn(rt, e.mapId, e.x, e.y, r);
      switch (z) {
        case 'strike': case 'vent':
          if (justActive || L.age - warn < 0.12) for (const p of inside) if (z !== 'vent' || !effectsOf(rt.game, p).has('vent_ward')) hitPlayer(rt, e, p, n(d.dmg), 'hazard', e.x, e.y, typeof d.kn === 'number' ? d.kn : undefined);
          break;
        case 'slime': case 'brine': case 'puddle':
          for (const p of inside) applyStatus(rt, p, 'slow', 0.35, n(d.v, 0.6));
          break;
        case 'embers': case 'lava':
          for (const p of inside) applyStatus(rt, p, 'burn', Math.max(1, n(d.v, 2)));
          break;
        case 'ash':
          for (const p of inside) {
            if (L.hit.includes(p.id)) continue;
            applyStatus(rt, p, 'blind', n(d.v, 2));
            if (n(d.dmg) > 0) hitPlayer(rt, e, p, n(d.dmg), 'hazard', e.x, e.y); else L.hit.push(p.id);
          }
          break;
        case 'dust':
          for (const p of inside) { if (L.hit.includes(p.id)) continue; L.hit.push(p.id); applyStatus(rt, p, 'drowsy', n(d.v, 2)); }
          break;
        case 'fog':
          for (const p of inside) applyStatus(rt, p, 'blind', 0.4);
          break;
        default: break;
      }
    },
    animate(e, dt) { e.animTime += dt; },
  };
}

/** Local age of a hazard entity on this client (for drawing). */
export function hazardAge(e: Entity): number { return (e.local as { hz?: HazLocal }).hz?.age ?? e.animTime; }

export function isHazardKind(kind: string): boolean { return kind === 'combat.proj' || kind === 'combat.zone'; }

