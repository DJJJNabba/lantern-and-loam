/**
 * (authority) Hurting players: defense, i-frames, dodge i-frames + counter_step, thorns, last_ember, downed hook,
 * statuses (slow / burn / blind / drowsy) and the regen effect. Cosmetics go to clients through the `combat.fx`
 * signal (knockback is applied by the owning client because players move themselves).
 */
import { COMBAT } from '@/content/monsters/_combat';
import type { IPlayer } from '@/core/player';
import type { Entity } from '@/core/world';
import { hurtAmount } from './formulas';
import { bodyOf } from './geom';
import { effectsOf, fightersOn, fx, isGod, monstersOn, scratchOf, sfx, skillMod, type Runtime } from './runtime';

const BURN_DPS = 2;
const REGEN_IDLE = 6;
const REGEN_EVERY = 4;
const SLOW_SOURCE = 'combat.slow';

export interface HurtFrom { x: number; y: number; monster?: string; kind?: 'melee' | 'projectile' | 'hazard'; knock?: number; ignoreIframes?: boolean; source?: Entity }

/** Returns the damage actually taken (0 when dodged / invulnerable). */
export function hurtPlayer(rt: Runtime, p: IPlayer, damage: number, from: HurtFrom): number {
  const game = rt.game;
  const S = scratchOf(p);
  const now = rt.time;
  if (p.health <= 0 || p.asleep || damage <= 0) return 0;
  // Dodge-step i-frames; counter_step = passing through an attack in the dodge's first 0.1 s.
  if (now < S.dodgeIUntil) {
    if (now - S.dodgeAt <= 0.1 + 0.02 && effectsOf(game, p).has('counter_step')) S.counter = true;
    return 0;
  }
  if (!from.ignoreIframes && now < S.iUntil) return 0;
  if (isGod(rt, p.id)) { S.iUntil = now + 0.3; return 0; }

  const eff = effectsOf(game, p);
  const dmg = hurtAmount(damage, p.stat('defense'));
  // thorns: melee attackers take 25 % of the damage they dealt (pre-defense, minimum 1)
  if (from.kind !== 'projectile' && from.kind !== 'hazard' && from.source && eff.has('thorns')) {
    rt.thorns?.(from.source, Math.max(1, Math.round(damage * 0.25)), p);
  }
  const e = p.entity;
  const b = bodyOf(e);
  let kx = b.x - from.x, ky = b.y - from.y;
  const kl = Math.hypot(kx, ky) || 1;
  const knock = (from.knock ?? COMBAT.playerKnockback) * Math.max(0, skillMod(game, p, 'knockback.taken', 1));
  kx = (kx / kl) * knock; ky = (ky / kl) * knock;

  const next = p.health - dmg;
  S.lastHurt = now;
  // last_ember: the gear effect anywhere; the Lantern-Heart perk (combat.10b) in the Depths. Once a day either way.
  const ember = eff.has('last_ember') || (e.mapId.startsWith('depths') && skillMod(game, p, 'last_ember', 0) > 0);
  if (next <= 0 && ember && rt.save.of(p.id).value.emberDay !== game.clock.dayIndex) {
    rt.save.of(p.id).patch(['emberDay'], game.clock.dayIndex);
    p.restore(0, 1 - p.health);
    S.iUntil = now + 1.5;
    emberBurst(rt, p);
    rt.sendFx({ k: 'hurt', pid: p.id, dmg, kx, ky, inv: 1.5 }, { map: e.mapId });
    rt.sendFx({ k: 'ember', pid: p.id, x: e.x, y: e.y }, { map: e.mapId });
    return dmg;
  }
  p.restore(0, -dmg);
  S.iUntil = now + COMBAT.playerIframes;
  rt.sendFx({ k: 'hurt', pid: p.id, dmg, kx, ky, inv: COMBAT.playerIframes }, { map: e.mapId });
  if (p.health <= 0) playerDown(rt, p, from.monster ?? null);
  return dmg;
}

/** last_ember: an ember burst knocks every nearby monster back 64 px. */
function emberBurst(rt: Runtime, p: IPlayer): void {
  const e = p.entity;
  fx(rt.game)?.emit('ember', e.x, e.y - 8, { count: 24, mapId: e.mapId });
  fx(rt.game)?.emit('sparks', e.x, e.y - 8, { count: 12, mapId: e.mapId });
  for (const m of monstersOn(rt.game, e.mapId)) {
    const d = Math.hypot(m.x - e.x, m.y - e.y);
    if (d < 56) rt.knock?.(m, (m.x - e.x) / (d || 1), (m.y - e.y) / (d || 1), 64);
  }
}

function playerDown(rt: Runtime, p: IPlayer, by: string | null): void {
  const game = rt.game;
  const mapId = p.entity.mapId;
  game.events.emit('combat:playerDown', { player: p.id, mapId, by });
  if (rt.downHandlers.size) {
    for (const fn of rt.downHandlers) { try { fn({ player: p, mapId, by }); } catch (err) { game.debug.log('combat', 'onPlayerDown handler failed', err); } }
    return;
  }
  // No depths system: stagger back up at half health with a long breather.
  p.restore(0, Math.ceil(p.maxHealth * COMBAT.defeatHealth) - p.health);
  scratchOf(p).iUntil = rt.time + 2.5;
  p.notify('You stagger, catch your breath, and get back up.', { kind: 'bad' });
}

export function applyStatus(rt: Runtime, p: IPlayer, status: 'slow' | 'burn' | 'blind' | 'drowsy', seconds: number, value = 0.6): void {
  const S = scratchOf(p).status;
  const until = rt.time + seconds;
  if (status === 'slow') {
    if (effectsOf(rt.game, p).has('sure_foot')) return;
    S.slow = Math.max(S.slow, until);
    S.slowV = Math.min(S.slow > rt.time ? S.slowV : 1, value);
  } else if (status === 'burn') S.burn = Math.max(S.burn, until);
  else if (status === 'blind') S.blind = Math.max(S.blind, until);
  else S.drowsy = Math.max(S.drowsy, until);
  syncStatus(rt, p);
}

/** Mirror statuses into the public store (only on change) and the speed buff. */
function syncStatus(rt: Runtime, p: IPlayer): void {
  const S = scratchOf(p).status;
  const now = rt.time;
  const drowsy = S.drowsy > now;
  const slowMult = Math.min(S.slow > now ? S.slowV : 1, drowsy ? 0.7 : 1);
  const want = { slow: slowMult < 1 ? Math.round(slowMult * 100) / 100 : 0, blind: S.blind > now, drowsy, burn: S.burn > now };
  let store;
  try { store = rt.status.of(p.id); } catch { return; }
  const cur = store.value;
  if (cur.slow !== want.slow || cur.blind !== want.blind || cur.drowsy !== want.drowsy || cur.burn !== want.burn) {
    store.update((d) => { d.slow = want.slow; d.blind = want.blind; d.drowsy = want.drowsy; d.burn = want.burn; });
    // speed buff: the controller reads stat('speed') as +5 % per point (players/controller speedOf, clamped at -50 %)
    const amount = want.slow ? Math.max(-10, Math.round((want.slow - 1) / 0.05)) : 0;
    try { p.addBuff({ stat: 'speed', amount, minutes: amount ? 60 : 0 }, SLOW_SOURCE); } catch { /* fallback players */ }
  }
}

/** (authority) Per-step player upkeep: burn ticks, status expiry, regen. */
export function tickPlayers(rt: Runtime, dt: number): void {
  const game = rt.game;
  for (const p of game.players.all()) {
    if (!p.entity || p.entity.id < 0) continue;
    const S = scratchOf(p);
    const st = S.status;
    if (st.burn > rt.time && p.health > 0) {
      st.burnAcc += dt;
      if (st.burnAcc >= 1) {
        st.burnAcc -= 1;
        if (!isGod(rt, p.id)) {
          p.restore(0, -BURN_DPS);
          rt.sendFx({ k: 'hurt', pid: p.id, dmg: BURN_DPS, kx: 0, ky: 0, inv: 0 }, { map: p.entity.mapId });
          if (p.health <= 0) playerDown(rt, p, 'burn');
        }
      }
    } else st.burnAcc = 0;
    if (Math.floor(rt.time * 4) !== Math.floor((rt.time - dt) * 4)) syncStatus(rt, p);
    // Moss Knot regen: +1 HP every 4 s once nothing has hit you for 6 s
    if (p.health > 0 && p.health < p.maxHealth && rt.time - S.lastHurt >= REGEN_IDLE && effectsOf(game, p).has('regen')) {
      S.regenAcc += dt;
      if (S.regenAcc >= REGEN_EVERY) { S.regenAcc = 0; p.restore(0, 1); }
    } else S.regenAcc = 0;
  }
}

/** Players (on a map) inside a circle, not yet in `already`. */
export function playersIn(rt: Runtime, mapId: string, x: number, y: number, r: number): IPlayer[] {
  return fightersOn(rt.game, mapId).filter((p) => { const b = bodyOf(p.entity); return Math.hypot(b.x - x, b.y - y) <= r + 5; });
}
