/**
 * QA delver bot (owner: qa-depths). Plays the Hollow Stair headlessly through the REAL systems and content
 * (tests/integration/_harness): walks with world collision at the player's walking speed, mines rocks with the
 * pickaxe through `player.use`, fights through `combat.swing`, dodges through the combat client's own dodge-step
 * (`rt.client.wantDodge`, which calls `combat.dodge`), eats through `player.use`, takes stairs through
 * `player.interact`.
 *
 * Policies:
 *  - `competent`: retreats out of telegraphs, dodges at the last moment when it cannot walk out, punishes recovery,
 *    eats at 40 % health, mines what it passes, takes the stairs as soon as they are found (after the room is safe).
 *  - `masher`: walks into the nearest monster and swings on cooldown; never dodges, never retreats; eats at 25 %.
 *
 * Every damage the player takes is logged with the attacker, the telegraph it had (if any) and the kind, so the
 * fairness tests can assert "no damage without a telegraph".
 */
import type { Game } from '@/core/game';
import { TILE, type Dir, type TilePos } from '@/core/types';
import type { Entity, IMap } from '@/core/world';
import { WALK_SPEED } from '@/engine/players';
import type { Player } from '@/engine/players';
import { runtimeOf } from '@/systems/combat';
import { resolveWeapon, swingPeriod } from '@/systems/combat/formulas';
import { bodyOf, clearWalk, lineOfSight } from '@/systems/combat/geom';
import { monOf } from '@/systems/combat/monster';
import { untargetable } from '@/systems/combat/mobs';
import type { FxMsg, Runtime } from '@/systems/combat/runtime';
import { XP_CURVE } from '@/content/skills/skills';
import type { Harness } from '../../integration/_harness';

export type Policy = 'competent' | 'masher' | 'evader';

export interface Loadout {
  weapon: string;
  pickaxe: string;
  hat?: string; boots?: string; charm?: string; charm2?: string;
  combatLevel: number;
  food: [string, number];
  light?: string;
}

/** Gear expected per biome band (depths.md §5.1 TTK table weapons, §7 pickaxe tiers, §5.1 HP/defense expectations). */
export const BAND_LOADOUT: Loadout[] = [
  { weapon: 'copper_shortblade', pickaxe: 'pickaxe_worn', hat: 'hat_reed_cap', combatLevel: 1, food: ['wardwort_salve', 6] },
  { weapon: 'iron_hewing_blade', pickaxe: 'pickaxe_copper', hat: 'hat_reed_cap', boots: 'boots_cellar_clogs', combatLevel: 3, food: ['wardwort_salve', 6] },
  { weapon: 'vault_sword', pickaxe: 'pickaxe_copper', hat: 'hat_crab_helm', boots: 'boots_straw_sandals', combatLevel: 4, food: ['wardwort_salve', 6], light: 'hand_lantern' },
  { weapon: 'fogpiercer_staff', pickaxe: 'pickaxe_iron', hat: 'hat_mistglass_visor', boots: 'boots_cellar_clogs', charm: 'charm_crab_claw', combatLevel: 6, food: ['wardwort_salve', 6], light: 'hand_lantern' },
  { weapon: 'seamcutter', pickaxe: 'pickaxe_iron', hat: 'hat_ember_hood', boots: 'boots_cinderwalk', combatLevel: 8, food: ['wardwort_salve', 6], light: 'hand_lantern' },
  { weapon: 'moonsteel_longblade', pickaxe: 'pickaxe_silver', hat: 'hat_ember_hood', boots: 'boots_moonsteel', charm: 'charm_fogwright_shell', combatLevel: 10, food: ['wardwort_salve', 6], light: 'hand_lantern' },
];
export const bandOf = (floor: number): number => Math.min(5, Math.max(0, Math.floor((floor - 1) / 10)));

export interface HurtLog { t: number; floor: number; dmg: number; src: string; kind: string; telegraph: number; need: number }

export interface FloorResult {
  floor: number;
  /** Seconds from arrival until the stairs existed on the floor (or the boss fell). */
  found: number;
  /** Seconds from arrival until the bot left by the stairs (NaN if it did not). */
  left: number;
  hpLost: number;
  hpStart: number;
  kills: number;
  rocks: number;
  defeated: boolean;
  stuck: string | null;
  bossTime?: number;
  maxEntities: number;
  eaten: number;
  /** Why the bot could not leave (timeouts only). */
  diag?: string;
}

const HEAL_AT: Record<Policy, number> = { competent: 0.4, masher: 0.25, evader: 0 };
const ADJ: [number, number][] = [[0, 1], [0, -1], [1, 0], [-1, 0]];
const tileOf = (e: { x: number; y: number }): TilePos => ({ tx: Math.floor(e.x / TILE), ty: Math.floor((e.y - 1) / TILE) });
const centre = (t: TilePos) => ({ x: t.tx * TILE + 8, y: t.ty * TILE + 12 });
const dirTo = (dx: number, dy: number): Dir => (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));

export function setCombatLevel(h: Harness, lvl: number): void {
  if (lvl <= 0 || !h.g.systems.has('skills')) return;
  const have = h.g.systems.get('skills').xp(h.me, 'combat');
  const need = XP_CURVE[Math.min(XP_CURVE.length, lvl) - 1]!;
  if (need > have) h.g.events.emit('skill:xp', { player: h.me.id, skill: 'combat', amount: need - have } as never);
}

export function equip(h: Harness, L: Loadout, p: Player = h.me): void {
  const inv = p.inventory;
  for (let i = 0; i < 36; i++) inv.set(i, null);
  inv.set(0, { id: L.weapon, qty: 1 });
  inv.set(1, { id: L.pickaxe, qty: 1 });
  inv.set(2, { id: L.food[0], qty: L.food[1] });
  if (L.light) inv.set(3, { id: L.light, qty: 1 });
  const store = h.g.state.perPlayer<{ gear: Record<string, unknown> }>('player', () => ({ gear: {} }));
  store.of(p.id).update((d) => {
    d.gear = {};
    if (L.hat) d.gear.hat = { id: L.hat, qty: 1 };
    if (L.boots) d.gear.boots = { id: L.boots, qty: 1 };
    if (L.charm) d.gear.charm = { id: L.charm, qty: 1 };
    if (L.charm2) d.gear.charm2 = { id: L.charm2, qty: 1 };
  });
  if (p === h.me) setCombatLevel(h, L.combatLevel);
  p.restore(p.maxEnergy, p.maxHealth);
  p.setHotbar(0);
}

/** Live ground monsters on the map that a player can see and hit (dying/hidden excluded). */
export function liveMonsters(rt: Runtime, map: IMap): Entity[] {
  return map.entities.filter((e) => e.kind === 'monster' && e.data.st !== 'die' && e.data.st !== 'calm' && Number(e.data.hp ?? 1) > 0);
}

export class Delver {
  readonly g: Game;
  readonly rt: Runtime;
  policy: Policy;
  hurts: HurtLog[] = [];
  t = 0;
  floorT = 0;
  floor = 0;
  /** Swing/use cadence gates (bot-side, mirrors the controller's animation lengths). */
  private nextSwing = 0;
  private nextUse = 0;
  private combo = 0;
  private path: TilePos[] | null = null;
  private pathGoal = '';
  private pathT = 0;
  private bad = new Map<string, number>();
  private lastPos = { x: 0, y: 0, t: 0 };
  private kills = 0;
  private rocks = 0;
  private eaten = 0;
  private dodgeT = 0;
  private skipUntil = new Map<number, number>();
  private chase = { id: -1, since: 0, hp: 0 };
  /** Pauses the bot (scripts). */
  idle = false;
  /** Walk over and light unlit waypoint lanterns. */
  lightWaypoints = true;
  /** Seconds before the bot reacts to a telegraph (a person sees it, then moves). */
  reaction = 0.22;
  /** Play on any map (arena sims), not only Depths floors. */
  anywhere = false;
  /** Called once per simulated second with the bot (invariant monitors). */
  monitor: ((bot: Delver) => void) | null = null;

  constructor(readonly h: Harness, policy: Policy = 'competent', readonly p: Player = h.me) {
    this.g = h.g;
    this.rt = runtimeOf(h.g)!;
    this.policy = policy;
    const rt = this.rt;
    const send = rt.sendFx;
    const self = this;
    rt.strikes = rt.strikes ?? [];
    // every 'hurt' goes through sendFx: attribute it (melee strike record at this sim time, else projectile/zone/hazard)
    rt.sendFx = function (msg: FxMsg, to?: Parameters<Runtime['sendFx']>[1]) {
      if (msg.k === 'hurt' && msg.pid === self.p.id) self.noteHurt(msg.dmg, msg.inv === 0 && msg.kx === 0 && msg.ky === 0);
      return send(msg, to as never);
    } as Runtime['sendFx'];
    h.g.events.on('monster:slain' as never, ((e: { player: string }) => { if (e.player === self.p.id) self.kills++; }) as never);
    h.g.events.on('node:broken' as never, ((e: { player: string; node: string }) => { if (e.player === self.p.id && e.node.startsWith('depths.rock_')) self.rocks++; }) as never);
  }

  private noteHurt(dmg: number, burnTick = false): void {
    const rt = this.rt;
    if (burnTick) { this.hurts.push({ t: this.t, floor: this.floor, dmg, src: 'burn', kind: 'status:burn', telegraph: 0, need: 0 }); return; }
    const s = rt.strikes?.filter((x) => Math.abs(x.t - rt.time) < 1e-6).at(-1);
    const map = this.map();
    let src = 'unknown', kind = 'unknown', tele = -1, need = 0;
    if (s) {
      src = s.monster; kind = `melee:${s.state}`; tele = s.windup;
      const def = this.g.content.monsters.find(s.monster);
      need = Math.max(0.35, Number(def?.aiProps?.telegraph ?? 0.5));
      if (def?.boss) need = 0.35;
    } else {
      const e = this.p.entity;
      const ring = map.entities.find((x) => x.kind === 'combat.proj' && Array.isArray(x.data.ring) && Math.abs(Math.hypot(x.x - e.x, x.y - e.y) - Number((x.data.ring as number[])[0]) * ((x.local as { hz?: { age: number } }).hz?.age ?? 0)) < 14);
      const near = ring ?? map.entities.filter((x) => (x.kind === 'combat.proj' || x.kind === 'combat.zone') && Math.hypot(x.x - e.x, x.y - e.y) < 90)
        .sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))[0];
      if (near) { src = String(near.data.src ?? near.data.p ?? near.data.z); kind = near.kind === 'combat.proj' ? `proj:${near.data.p}` : `zone:${near.data.z}`; tele = Number(near.data.warn ?? 0); }
      else {
        const hz = map.objectsOf('depths_hazard').find((o) => Math.hypot(o.tx * 16 + 8 - e.x, o.ty * 16 + 8 - e.y) < 64);
        if (hz) { src = hz.type; kind = 'hazard'; tele = Number(this.g.world.objectDef(hz.type).props?.warn ?? 0); }
        else {
          const st = this.rt.status.of(this.p.id).value;
          if (st.burn) { src = 'burn'; kind = 'status'; tele = 0; }
        }
      }
    }
    this.hurts.push({ t: this.t, floor: this.floor, dmg, src, kind, telegraph: tele, need });
  }

  map(): IMap { return this.g.world.map(this.p.entity.mapId); }

  // ------------------------------------------------------------------ primitives
  private walkToward(x: number, y: number, dt: number, mult = 1): void {
    const e = this.p.entity;
    let speed = WALK_SPEED * mult;
    try { speed *= this.g.world.speedAt?.(e.mapId, e.x, e.y) ?? 1; } catch { /* */ }
    // mirrors PlayerController.speedOf: +5 % per speed point (status slows arrive as a speed buff), tiredness
    speed *= 1 + Math.max(-0.5, Math.min(1, (this.p.stat('speed') || 0) * 0.05));
    const tired = (this.p as unknown as { tiredness?: number }).tiredness;
    speed *= tired === 2 ? 0.72 : tired === 1 ? 0.9 : 1;
    const dx = x - e.x, dy = y - e.y;
    const d = Math.hypot(dx, dy);
    if (d < 0.5) return;
    const step = Math.min(d, speed * dt);
    this.g.world.move(e, (dx / d) * step, (dy / d) * step);
    if (d > 2) e.facing = dirTo(dx, dy);
  }

  /** Follow a tile path toward a goal tile (adjacent allowed). Returns false when unreachable. */
  private go(goal: TilePos, dt: number, key: string, adjacent = true, near = false): boolean {
    const e = this.p.entity;
    const here = tileOf(e);
    if (this.pathGoal !== key || !this.path || this.pathT <= 0) {
      this.pathGoal = key;
      this.pathT = 1.5;
      this.path = this.g.world.findPath(e.mapId, here, goal, { maxSteps: 4000, allowAdjacent: adjacent }) ?? null;
      if (!this.path && near) {
        // goal itself unreachable (a boss in its pool): the nearest reachable free tile around it
        const map = this.map();
        outer: for (let r = 1; r <= 10; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const t = { tx: goal.tx + dx, ty: goal.ty + dy };
          if (!map.inBounds(t.tx, t.ty) || !map.isFree(t.tx, t.ty)) continue;
          const p = this.g.world.findPath(e.mapId, here, t, { maxSteps: 4000 });
          if (p) { this.path = p; break outer; }
        }
      }
      if (!this.path) return false;
    }
    this.pathT -= dt;
    while (this.path.length) {
      const c = centre(this.path[0]!);
      if (Math.hypot(c.x - e.x, c.y - e.y) < 3) { this.path.shift(); continue; }
      this.walkToward(c.x, c.y, dt);
      return true;
    }
    // arrived next to the goal: step toward it so reach checks (≈ 22 px) pass
    const gc = { x: goal.tx * TILE + 8, y: goal.ty * TILE + 8 };
    if (adjacent && Math.hypot(gc.x - e.x, gc.y - (e.y - 6)) > 18) this.walkToward(gc.x, gc.y + 6, dt);
    else if (!adjacent) { const c = centre(goal); this.walkToward(c.x, c.y, dt); }
    return true;
  }

  private async eat(): Promise<boolean> {
    const inv = this.p.inventory;
    for (let i = 0; i < 36; i++) {
      const s = inv.get(i);
      const def = s ? this.g.content.items.find(s.id) : undefined;
      if (!s || !def?.edible?.health) continue;
      const before = this.p.health;
      if (i >= 12) { inv.set(i, null); inv.set(11, s); i = 11; }
      this.p.setHotbar(i);
      const t = tileOf(this.p.entity);
      try { await this.g.net.call('player.use', { tx: t.tx, ty: t.ty }); } catch { /* */ }
      await this.h.t.flush();
      if (this.p.health > before) { this.eaten++; return true; }
      return false;
    }
    return false;
  }

  private holdSlot(id: string): boolean {
    const inv = this.p.inventory;
    for (let i = 0; i < 12; i++) if (inv.get(i)?.id === id) { if (this.p.hotbar !== i) this.p.setHotbar(i); return true; }
    return false;
  }

  private weaponId(): string { return BAND_LOADOUT[bandOf(this.floor)]!.weapon; }

  private async swingAt(m: Entity): Promise<void> {
    const wid = this.p.inventory.get(0)?.id ?? this.weaponId();
    this.holdSlot(wid);
    const def = this.g.content.items.find(wid);
    const w = resolveWeapon(def);
    if (this.rt.time < this.nextSwing) return;
    const e = this.p.entity;
    const b = bodyOf(m);
    const ang = Math.atan2(b.y - (e.y - 6), b.x - e.x);
    e.facing = dirTo(Math.cos(ang), Math.sin(ang));
    const combo = w.family === 'blade' ? this.combo : 0;
    try { await this.g.net.call('combat.swing', { ang, combo, charge: 0, x: e.x, y: e.y, item: wid }); } catch { /* */ }
    this.nextSwing = this.rt.time + swingPeriod(w, combo, 0) + 0.02;
    this.combo = (this.combo + 1) % 3;
  }

  private reachOf(): number {
    const def = this.g.content.items.find(this.p.inventory.get(0)?.id ?? this.weaponId());
    return resolveWeapon(def).reach;
  }

  /** Danger from a winding-up monster: seconds left and where it hurts. */
  private threat(): { m: Entity; left: number; x: number; y: number; r: number; line: boolean; ang: number } | null {
    const e = this.p.entity;
    let best: ReturnType<Delver['threat']> = null;
    for (const m of liveMonsters(this.rt, this.map())) {
      if (m.data.st !== 'windup') continue;
      const mon = monOf(this.rt, m);
      if (!mon) continue;
      if (this.rt.time - mon.ai.windupStart < this.reaction) continue;   // human reaction time
      const left = Math.max(0, mon.ai.windupStart + mon.ai.windupLen - this.rt.time);
      const mk = String(m.data.mk ?? 'circle');
      const tx = Number(m.data.tx ?? m.x), ty = Number(m.data.ty ?? m.y), r = Number(m.data.mr ?? 24);
      const line = mk === 'line';
      const ang = Number(m.data.ang ?? 0);
      const px = e.x, py = e.y - 6;
      let inside: boolean;
      if (line) {
        const bx = tx + Math.cos(ang) * (r + 12), by = ty + Math.sin(ang) * (r + 12);
        const vx = bx - tx, vy = by - ty; const l2 = vx * vx + vy * vy || 1;
        const k = Math.max(0, Math.min(1, ((px - tx) * vx + (py - ty) * vy) / l2));
        inside = Math.hypot(tx + vx * k - px, ty + vy * k - py) < 18;
      } else if (mk === 'cone' || mk === 'arc' || mk === 'fan') {
        const half = (mk === 'fan' ? Number(m.data.arc ?? 3) * 10 + 12 : Number(m.data.arc ?? 90) / 2 + 12) * Math.PI / 180;
        const d = Math.hypot(px - tx, py - ty);
        let da = Math.atan2(py - ty, px - tx) - ang; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
        inside = d < r + 14 && (d < 12 || Math.abs(da) < half);
      } else {
        inside = Math.hypot(tx - px, ty - py) < r + 12;
      }
      if (!inside) continue;
      if (!best || left < best.left) best = { m, left, x: tx, y: ty, r, line, ang: Number(m.data.ang ?? 0) };
    }
    // incoming projectiles
    for (const p of this.map().entities) {
      if (p.kind !== 'combat.proj') continue;
      const d = Math.hypot(p.x - e.x, p.y - e.y);
      if (p.data.ring || p.data.arc) continue;
      if (d < 34 && (!best || best.left > 0.08)) best = { m: p, left: 0.05, x: p.x, y: p.y, r: 8, line: true, ang: Math.atan2(Number(p.data.vy ?? 0), Number(p.data.vx ?? 1)) };
    }
    // lobbed globs about to land, warned strike circles, and puddles that burn / blind / drowse: step out
    for (const z of this.map().entities) {
      let x = z.x, y = z.y, r = 0, left = 0.5;
      if (z.kind === 'combat.proj' && Array.isArray(z.data.arc)) {
        const a = z.data.arc as number[];
        x = a[2]!; y = a[3]!; r = a[6] ?? 12;
        const age = (z.local as { hz?: { age: number } }).hz?.age ?? 0;
        if (age < this.reaction) continue;
        left = Math.max(0, a[4]! - age);
      } else if (z.kind === 'combat.zone') {
        const kind = String(z.data.z);
        if (!['lava', 'embers', 'ash', 'dust', 'strike', 'vent', 'fog'].includes(kind)) continue;
        r = Number(z.data.r ?? 12);
        const age = (z.local as { hz?: { age: number } }).hz?.age ?? 0;
        left = kind === 'strike' || kind === 'vent' ? Math.max(0, Number(z.data.warn ?? 0) - age) : 0.4;
        if ((kind === 'strike' || kind === 'vent') && age > Number(z.data.warn ?? 0) + 0.15) continue;
      } else continue;
      if (Math.hypot(x - e.x, y - e.y) > r + 7) continue;
      if (!best || left < best.left) best = { m: z, left, x, y, r, line: false, ang: 0 };
    }
    for (const o of this.map().objectsOf('depths_hazard')) {
      const ph = String(o.state.ph ?? 'idle');
      if (ph !== 'warn' && ph !== 'burst') continue;
      const pr = this.g.world.objectDef(o.type).props ?? {};
      const r = Number(pr.radius ?? 16) + 8;
      const x = o.tx * 16 + 8, y = o.ty * 16 + 12;
      if (Math.hypot(x - e.x, y - e.y) > r) continue;
      if (!best) best = { m: e, left: 0.3, x, y, r, line: false, ang: 0 };
    }
    return best;
  }

  private dodge(dx: number, dy: number): void {
    if (this.rt.time < this.dodgeT) return;
    const e = this.p.entity;
    e.facing = dirTo(dx, dy);
    this.rt.client.wantDodge = true;
    this.dodgeT = this.rt.time + 0.7;
  }

  // ------------------------------------------------------------------ one decision step (dt = 0.1 s of sim)
  private async decide(dt: number): Promise<void> {
    if (this.idle || this.p.health <= 0 || (!this.anywhere && !this.p.entity.mapId.startsWith('depths:'))) return;
    const e = this.p.entity;
    const map = this.map();
    const rt = this.rt;
    // heal
    if (this.p.health < this.p.maxHealth * HEAL_AT[this.policy]) await this.eat();
    const mons = liveMonsters(rt, map).filter((m) => !untargetable(rt, m) && !['dormant', 'sleep', 'disguised'].includes(String(m.data.st)));
    // the masher: nearest monster, always
    if (this.policy !== 'masher') {
      const th = this.threat();
      if (th) {
        const away = Math.atan2(e.y - th.y, e.x - th.x);
        let ax = Math.cos(away), ay = Math.sin(away);
        if (th.line) { ax = -Math.sin(th.ang); ay = Math.cos(th.ang); if ((e.x - th.m.x) * ax + (e.y - th.m.y) * ay < 0) { ax = -ax; ay = -ay; } }
        if (th.left <= 0.12) this.dodge(ax, ay);
        else this.walkToward(e.x + ax * 32, e.y + ay * 32, dt);
        return;
      }
    }
    if (this.policy === 'evader' && mons.length) { this.kite(mons, dt); return; }
    const reach = this.reachOf();
    const target = mons
      .filter((m) => {
        const d = Math.hypot(m.x - e.x, m.y - e.y);
        const mon = monOf(rt, m);
        const engaged = mon?.ai.tgt === this.p.id;
        if ((this.skipUntil.get(m.id) ?? -1) > rt.time) return false;
        return d < (engaged ? 160 : 72) && (this.policy === 'masher' || lineOfSight(map, e.x, e.y - 6, m.x, m.y - 4) || engaged);
      })
      .sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))[0];
    if (target) {
      const b = bodyOf(target);
      const d = Math.hypot(b.x - e.x, b.y - (e.y - 6));
      if (this.policy === 'competent' && target.data.st === 'recover') { /* punish window: close in */ }
      if (d > reach * 0.8) {
        if (clearWalk(map, e.x, e.y - 3, target.x, target.y - 3)) this.walkToward(target.x, target.y, dt);
        else if (!this.go(tileOf(target), dt, `m${target.id}`, true)) this.skipUntil.set(target.id, rt.time + 15);
      }
      // chasing something for 12 s without landing a hit: let it be for a while (players do)
      const ch = this.chase.id === target.id ? this.chase : (this.chase = { id: target.id, since: rt.time, hp: Number(target.data.hp) });
      if (Number(target.data.hp) < ch.hp) { ch.hp = Number(target.data.hp); ch.since = rt.time; }
      else if (rt.time - ch.since > 12) { this.skipUntil.set(target.id, rt.time + 15); this.chase = { id: -1, since: 0, hp: 0 }; }
      if (d <= reach + 6) await this.swingAt(target);
      return;
    }
    // light the floor's waypoint lantern (free) when there is one
    const wp = map.objectsOf('depths.waypoint').find((o) => !o.state.lit && !this.bad.has(`wp:${map.id}`));
    if (wp && this.lightWaypoints) {
      const dist = Math.hypot(wp.tx * 16 + 8 - e.x, wp.ty * 16 + 8 - (e.y - 6));
      if (dist <= 22) {
        try { await this.g.net.call('player.interact', { tx: wp.tx, ty: wp.ty }); } catch { this.bad.set(`wp:${map.id}`, 1); }
        await this.h.t.flush();
        if (!map.object(wp.uid)?.state.lit) this.bad.set(`wp:${map.id}`, 1);
        return;
      }
      if (!this.go({ tx: wp.tx, ty: wp.ty }, dt, 'wp', true)) this.bad.set(`wp:${map.id}`, 1);
      return;
    }
    // the way down
    const stairs = map.objectsOf('depths.stairs_down')[0];
    if (stairs) {
      const dist = Math.hypot(stairs.tx * 16 + 8 - e.x, stairs.ty * 16 + 8 - (e.y - 6));
      if (dist <= 22) {
        try { await this.g.net.call('player.interact', { tx: stairs.tx, ty: stairs.ty }); } catch { /* */ }
        await this.h.t.flush();
        return;
      }
      if (!this.go({ tx: stairs.tx, ty: stairs.ty }, dt, 'stairs', true)) this.unstick();
      return;
    }
    // boss floors: walk to the boss
    const boss = liveMonsters(rt, map).find((m) => m.data.boss !== undefined);
    if (boss) {
      if (!this.go(tileOf(boss), dt, 'boss', true, true)) this.unstick();
      return;
    }
    // mine the nearest rock (rocks hide the stairs); other nodes only when adjacent
    await this.mine(dt);
  }

  /** Evader: never attacks; keeps 48-90 px from the nearest monster, circling. */
  private kite(mons: Entity[], dt: number): void {
    const e = this.p.entity;
    const m = [...mons].sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))[0];
    if (!m) return;
    const d = Math.hypot(m.x - e.x, m.y - e.y);
    const a = Math.atan2(e.y - m.y, e.x - m.x);
    const k = d < 48 ? 1 : d > 90 ? -1 : 0;
    const t = a + Math.PI / 2;
    this.walkToward(e.x + Math.cos(a) * 20 * k + Math.cos(t) * 12, e.y + Math.sin(a) * 20 * k + Math.sin(t) * 12, dt);
  }

  private unstick(): void {
    const e = this.p.entity;
    const a = Math.random() * Math.PI * 2;
    this.g.world.move(e, Math.cos(a) * 6, Math.sin(a) * 6);
    this.path = null;
  }

  private rockTarget: { tx: number; ty: number; uid: number } | null = null;
  private async mine(dt: number): Promise<void> {
    const e = this.p.entity;
    const map = this.map();
    const here = tileOf(e);
    if (this.rockTarget && !map.object(this.rockTarget.uid)) this.rockTarget = null;
    if (!this.rockTarget) {
      const rocks = map.objectsIn({ x: 0, y: 0, w: map.width, h: map.height })
        .filter((o) => o.type.startsWith('depths.rock_') && (this.bad.get(`${map.id}:${o.uid}`) ?? 0) < 2)
        .map((o) => ({ o, d: Math.abs(o.tx - here.tx) + Math.abs(o.ty - here.ty) }))
        .sort((a, b) => a.d - b.d).slice(0, 6);
      for (const { o } of rocks) {
        const p = this.g.world.findPath(e.mapId, here, { tx: o.tx, ty: o.ty }, { maxSteps: 4000, allowAdjacent: true });
        if (p) { this.rockTarget = { tx: o.tx, ty: o.ty, uid: o.uid }; break; }
        this.bad.set(`${map.id}:${o.uid}`, 9);
      }
      if (!this.rockTarget) { this.wander(dt); return; }
    }
    const r = this.rockTarget;
    const d = Math.hypot(r.tx * 16 + 8 - e.x, r.ty * 16 + 8 - (e.y - 6));
    if (d > 22) {
      if (!this.go({ tx: r.tx, ty: r.ty }, dt, `r${r.uid}`, true)) { this.bad.set(`${map.id}:${r.uid}`, 9); this.rockTarget = null; }
      // stuck on the way: give up this rock
      if (this.rt.time - this.lastPos.t > 4) {
        if (Math.hypot(e.x - this.lastPos.x, e.y - this.lastPos.y) < 8) { this.bad.set(`${map.id}:${r.uid}`, (this.bad.get(`${map.id}:${r.uid}`) ?? 0) + 1); this.rockTarget = null; this.unstick(); }
        this.lastPos = { x: e.x, y: e.y, t: this.rt.time };
      }
      return;
    }
    if (this.rt.time < this.nextUse) return;
    this.holdSlot(this.p.inventory.get(1)?.id ?? 'pickaxe_worn');
    e.facing = dirTo(r.tx * 16 + 8 - e.x, r.ty * 16 + 8 - (e.y - 6));
    try { await this.g.net.call('player.use', { tx: r.tx, ty: r.ty, facing: e.facing }); }
    catch { this.bad.set(`${map.id}:${r.uid}`, (this.bad.get(`${map.id}:${r.uid}`) ?? 0) + 1); this.rockTarget = null; }
    this.nextUse = this.rt.time + 0.55;
  }

  private wanderGoal: TilePos | null = null;
  private wander(dt: number): void {
    const map = this.map();
    const e = this.p.entity;
    if (!this.wanderGoal || Math.random() < 0.01) {
      for (let i = 0; i < 30; i++) {
        const t = { tx: 2 + Math.floor(Math.random() * (map.width - 4)), ty: 2 + Math.floor(Math.random() * (map.height - 4)) };
        if (map.isFree(t.tx, t.ty)) { this.wanderGoal = t; break; }
      }
    }
    if (this.wanderGoal && !this.go(this.wanderGoal, dt, `w${this.wanderGoal.tx},${this.wanderGoal.ty}`, false)) this.wanderGoal = null;
    void e;
  }

  // ------------------------------------------------------------------ run loops
  /** Advance `seconds` of sim with the bot deciding every 0.1 s. */
  async play(seconds: number, until?: () => boolean): Promise<void> {
    const steps = Math.round(seconds * 10);
    for (let i = 0; i < steps; i++) {
      await this.decide(0.1);
      this.h.t.frames(6);
      this.t += 0.1; this.floorT += 0.1;
      if (i % 5 === 0) await this.h.t.flush();
      if (i % 10 === 9) this.monitor?.(this);
      if (until?.()) return;
    }
  }

  /** Play the current floor until the bot leaves it, is defeated, or `limit` seconds pass. */
  async runFloor(limit = 600): Promise<FloorResult> {
    const start = this.p.entity.mapId;
    const floor = Number(start.split(':')[1]);
    this.floor = floor;
    this.floorT = 0;
    this.kills = 0; this.rocks = 0; this.eaten = 0;
    this.rockTarget = null; this.path = null; this.wanderGoal = null;
    const hp0 = this.p.health;
    let lost = 0, prevHp = hp0, found = NaN, maxEnt = 0, bossTime: number | undefined;
    let bossSeen = -1;
    let calmT: number | undefined;
    const map = this.map();
    if (map.objectsOf('depths.stairs_down').length) found = 0;
    const defeats = this.h.t.record('depths:defeat');
    const d0 = defeats.length;
    await this.play(limit, () => {
      const hp = this.p.health;
      if (hp < prevHp) lost += prevHp - hp;
      prevHp = hp;
      const m = this.g.world.hasMap(start) ? this.g.world.map(start) : null;
      if (m) {
        maxEnt = Math.max(maxEnt, m.entities.length);
        if (Number.isNaN(found) && m.objectsOf('depths.stairs_down').length) found = this.floorT;
        if (bossSeen < 0 && m.entities.some((x) => x.kind === 'monster' && x.data.boss !== undefined && x.data.st !== 'dormant')) bossSeen = this.floorT;
        if (bossSeen >= 0 && bossTime === undefined && m.entities.every((x) => !(x.kind === 'monster' && x.data.boss !== undefined && Number(x.data.hp ?? 0) > 0 && x.data.st !== 'die' && x.data.st !== 'calm'))) bossTime = this.floorT - bossSeen;
      }
      if (floor === 60 && this.g.flags.has('depths.dream_calmed')) { calmT ??= this.floorT; if (this.floorT - calmT > 4) return true; }
      return this.p.entity.mapId !== start || defeats.length > d0;
    });
    const defeated = defeats.length > d0;
    let diag: string | undefined;
    if (this.p.entity.mapId === start && !defeated) {
      const m = this.map(), e = this.p.entity, here = tileOf(e);
      const s = m.objectsOf('depths.stairs_down')[0];
      const path = s ? this.g.world.findPath(m.id, here, { tx: s.tx, ty: s.ty }, { maxSteps: 6000, allowAdjacent: true }) : null;
      const around = s ? ADJ.map(([dx, dy]) => `${m.terrainAt(s.tx + dx, s.ty + dy)}/${m.objectAt(s.tx + dx, s.ty + dy)?.type ?? '-'}`).join(' ') : '';
      const mons = liveMonsters(this.rt, m).map((x) => `${x.data.m}:${x.data.st}@${Math.floor(x.x / 16)},${Math.floor((x.y - 1) / 16)}`).join(' ');
      const where = s ? `${s.tx},${s.ty} path=${path?.length ?? 'NONE'} around [${around}]` : 'none';
      diag = `me ${here.tx},${here.ty} free=${m.isFree(here.tx, here.ty)} stairs ${where} rocksLeft=${m.objectsOf('node').filter((o) => o.type.startsWith('depths.rock_')).length} mons [${mons}]`;
    }
    return {
      diag,
      floor, found, left: this.p.entity.mapId !== start && !defeated ? this.floorT : NaN, hpLost: lost, hpStart: hp0, kills: this.kills,
      rocks: this.rocks, defeated, stuck: this.p.entity.mapId === start && !defeated ? 'timeout' : null, bossTime, maxEntities: maxEnt, eaten: this.eaten,
    };
  }
}

export function stats(xs: number[]): { n: number; median: number; p90: number; max: number; mean: number } {
  const v = xs.filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  if (!v.length) return { n: 0, median: NaN, p90: NaN, max: NaN, mean: NaN };
  const q = (k: number) => v[Math.min(v.length - 1, Math.floor(k * v.length))]!;
  return { n: v.length, median: q(0.5), p90: q(0.9), max: v.at(-1)!, mean: v.reduce((a, b) => a + b, 0) / v.length };
}
export { ADJ };
