/**
 * Authority side of a cast: the rod tool handler, the bite clock, hooking, the authoritative fight replay and the
 * catch (item, xp, records, legends, treasure, tackle wear). Everything here mutates only on the authority and only
 * through stores / player mutators (ARCHITECTURE §3).
 */
import type { Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import type { IMap, UseCtx } from '@/core/world';
import type { FishDef } from '@/core/schema/life';
import type { Quality } from '@/core/types';
import { DIR_VEC, TILE } from '@/core/types';
import { ActionError } from '@/core/net';
import { idleLine, type LineOutcome, type LineResult, type LineState, type Stores } from './state';
import { baitEffect, readGear, rodSlotOf, rodTier, tackleSet, wearTackle, withGear } from './gear';
import { biteWait, candidates, EASY_FISH, GENTLE_CATCHES, rollCatch, rollTreasure, shadowSize, treasureChance, type BaitEffect, type CatchContext, type Roller } from './tables';
import { castTiles, catchQuality, catchXp, fightMods, hookWindow, JUNK_XP, sizeCm, sizeFraction } from './quality';
import { MAX_FIGHT_S, MAX_STEPS, replay, SIM_HZ } from './tension';

const FLIGHT_S = 0.45;
const HOOK_GRACE = 0.35;
const LANDED_S = 2.6;
const LEGEND_LANDED_S = 4.2;
const REEL_S = 0.7;
const DRIFT_PX = TILE * 1.6;

export interface Helpers {
  level(p: IPlayer): number;
  perk(p: IPlayer, perk: string): boolean;
  /** skills.modifier(p, key) (the hook table), or `fallback` without the skills system. */
  mod(p: IPlayer, key: string, fallback: number): number;
}

export function makeHelpers(game: Game): Helpers {
  return {
    level(p) {
      let lv = 0;
      try { if (game.systems.has('skills')) lv = game.systems.get('skills').level(p, 'fishing'); } catch { lv = 0; }
      return Math.max(0, lv + (p.stat?.('fishing') ?? 0));
    },
    perk(p, perk) {
      try { return game.systems.has('skills') && game.systems.get('skills').hasPerk(p, perk); } catch { return false; }
    },
    mod(p, key, fallback) {
      if (!game.systems.has('skills')) return fallback;
      try { const v = game.systems.get('skills').modifier(p, key); return Number.isFinite(v) ? v : fallback; } catch { return fallback; }
    },
  };
}

/** Water kind of a tile ('' if not water). `depths.cave_pool` markers nearby turn any water into `cave`. */
export function waterAt(game: Game, map: IMap, tx: number, ty: number): string {
  if (!map.inBounds(tx, ty)) return '';
  let def;
  try { def = map.terrainDef?.(tx, ty) ?? game.world.terrainDef?.(map.terrainAt(tx, ty)); } catch { def = undefined; }
  if (!def) return map.isWater(tx, ty) ? 'pond' : '';
  if (!def.water && def.kind !== 'water') return '';
  let kind = def.water ?? 'pond';
  try {
    if (kind !== 'cave' && map.objectsIn({ x: tx - 3, y: ty - 3, w: 7, h: 7 }).some((o) => o.type === 'depths.cave_pool')) kind = 'cave';
  } catch { /* optional */ }
  return kind;
}

export function regionOf(game: Game, mapId: string): string | undefined {
  try { return game.content.maps.find(mapId.split(':')[0])?.region; } catch { return undefined; }
}

export class FishingCore {
  readonly h: Helpers;
  constructor(readonly game: Game, readonly stores: Stores) { this.h = makeHelpers(game); }

  get now(): number { return this.game.now; }

  /** Replicated body pose of an angler (players.setPose): rod held out, the catch held up, or normal. */
  pose(p: IPlayer, anim: 'hold' | 'carry' | null, dir?: string): void {
    try {
      if (!this.game.systems.has('players')) return;
      const svc = this.game.systems.get('players').service as unknown as { setPose?(p: string, pose: unknown): void };
      svc.setPose?.(p.id, anim ? { anim, ...(dir ? { dir } : {}), hideHeld: true } : null);
    } catch { /* optional */ }
  }
  line(p: IPlayer): LineState { return this.stores.line.of(p).value as LineState; }
  private put(p: IPlayer, fn: (d: LineState) => void): void { this.stores.line.of(p).update(fn); }

  caughtLegends(): Set<string> { return new Set(Object.keys(this.stores.world.value.legends)); }

  /** Catch context for a player at a water tile (shared by the rod, the koi hook and tests). */
  context(p: IPlayer, mapId: string, water: string, bait: BaitEffect | null, extra: Partial<CatchContext> = {}): CatchContext {
    const g = this.game;
    const level = this.h.level(p);
    const luck = p.stat?.('luck') ?? 0;
    return {
      water, mapId, region: regionOf(g, mapId), season: g.clock.season, minutes: g.clock.minutes, weather: g.clock.weather,
      level, bait, tags: (id) => g.content.items.find(id)?.tags ?? [], caughtLegends: this.caughtLegends(),
      legendMult: this.h.mod(p, 'fish.legendary_bite', this.h.perk(p, 'fishing.10b') ? 2 : 1),
      junkMult: Math.max(0.2, this.h.mod(p, 'fish.junk', (1 - 0.02 * luck) * (level >= 7 ? 0.7 : 1))),
      ...extra,
    };
  }

  // ------------------------------------------------------------------ cast (tool handler)
  cast(u: UseCtx): boolean {
    const g = this.game;
    const p = u.player;
    const cur = this.line(p);
    if (cur.phase !== 'idle') {
      if (cur.phase === 'wait' || cur.phase === 'bite') this.end(p, 'cancel');
      return true;
    }
    const e = p.entity;
    const map = u.map;
    const tier = rodTier(u.item ?? undefined);
    const dist = castTiles(u.charge, tier);
    const v = DIR_VEC[u.facing];
    const ftx = Math.floor(e.x / TILE), fty = Math.floor((e.y - 1) / TILE);
    let land: { tx: number; ty: number; water: string } | null = null;
    for (let k = Math.floor(dist); k >= 1 && !land; k--) {
      const tx = ftx + v.x * k, ty = fty + v.y * k;
      const w = waterAt(g, map, tx, ty);
      if (w) land = { tx, ty, water: w };
    }
    if (!land) {
      // standing in a paddy / hot spring: fish right where you are
      const w = waterAt(g, map, ftx, fty);
      if (w && (w === 'paddy' || w === 'spring')) land = { tx: ftx + v.x, ty: fty + v.y, water: w };
    }
    if (!land) { p.notify('Cast toward open water.', { kind: 'info' }); return true; }

    // bait: one per cast
    const slot = p.hotbar;
    const stack = p.inventory.get(slot);
    let bait: BaitEffect | null = null;
    if (stack && stack.id === u.stack?.id) {
      const gear = readGear(stack);
      bait = baitEffect(g.content.items, gear);
      if (gear.bait) {
        const left = gear.bait.qty - 1;
        p.inventory.set(slot, withGear(stack, { ...gear, bait: left > 0 ? { id: gear.bait.id, qty: left } : null }));
        if (left <= 0) p.notify('That was your last bait.', { kind: 'info' });
      }
    }
    const rng = g.rng;
    // gentle on-ramp: a new angler's first few landed fish are always easy ones
    const ctx = this.context(p, map.id, land.water, bait, this.isNewAngler(p) ? { gentle: true } : {});
    const roll = rollCatch(g.content.fish.all(), ctx, rng);
    const fish = roll.kind === 'fish' ? roll.fish : undefined;
    const wait = biteWait(rng, ctx.level, bait) * Math.max(0.3, this.h.mod(p, 'fish.float_settle', 1));
    const now = this.now;
    const biteAt = roll.kind === 'none' ? now + 1e6 : now + FLIGHT_S + wait;
    const nibbles: number[] = [];
    const nn = roll.kind === 'none' ? 0 : Math.floor(rng.next() * 4);
    for (let i = 0; i < nn; i++) nibbles.push(now + FLIGHT_S + 0.8 + rng.next() * Math.max(0.2, wait - 1.4));
    nibbles.sort((a, b) => a - b);
    const jx = (rng.next() - 0.5) * 8, jy = (rng.next() - 0.5) * 6;
    const seq = cur.seq + 1;
    const itemDef = g.content.items.find(roll.id);
    this.stores.line.of(p).reset({
      ...idleLine(), phase: 'wait', seq, map: map.id,
      bx: land.tx * TILE + TILE / 2 + jx, by: land.ty * TILE + TILE / 2 + 2 + jy, ox: e.x, oy: e.y, dir: u.facing,
      rod: u.stack?.id ?? '', water: land.water, shadow: roll.kind === 'fish' ? shadowSize(fish, itemDef) : roll.kind === 'junk' ? 1 : 0,
      nib: 0, catchId: roll.id, kind: roll.kind, fight: null, result: null,
      t: { cast: now, biteAt, nibbles, windowEnd: 0, fightAt: 0, endAt: 0 },
    });
    try { g.audio?.sfx('fish.cast', { x: e.x, y: e.y, mapId: map.id, vary: 0.08 }); } catch { /* optional */ }
    this.pose(p, 'hold', u.facing);
    p.count('casts', 1);
    return true;
  }

  // ------------------------------------------------------------------ actions
  hook(p: IPlayer, seq: number): { phase: string } {
    const L = this.line(p);
    if (L.seq !== seq) throw new ActionError('That line is gone.', 'stale');
    if (L.phase === 'wait') { this.end(p, 'early'); return { phase: 'reel' }; }
    if (L.phase !== 'bite') return { phase: L.phase };
    const now = this.now;
    if (now > L.t.windowEnd + HOOK_GRACE) { this.end(p, 'missed'); return { phase: 'reel' }; }
    if (L.kind === 'junk') { this.landJunk(p, L); return { phase: 'landed' }; }
    const fish = this.game.content.fish.find(L.catchId);
    if (!fish) { this.end(p, 'missed'); return { phase: 'reel' }; }
    const rodStack = p.inventory.get(rodSlotOf(p, this.game.content.items));
    const gear = readGear(rodStack);
    const tk = tackleSet(this.game.content.items, gear);
    const hour = this.game.clock.minutes;
    const viaSkills = this.game.systems.has('skills');
    const mods = fightMods({
      level: this.h.level(p), tier: rodTier(this.game.content.items.find(rodStack?.id)), pattern: fish.pattern, tackle: tk,
      calm: viaSkills ? 0 : p.stat?.('calm') ?? 0, lineSinger: viaSkills ? false : this.h.perk(p, 'fishing.10a'),
      mist: this.game.clock.weather === 'mist', night: hour >= 1200,
    });
    if (viaSkills) {
      // Skills hook table: Line Singer widens the arc (band + snap tolerance), calm slows the tension rise.
      const arc = Math.max(0.5, this.h.mod(p, 'fish.tension_arc', 1));
      mods.band *= arc; mods.snap *= arc;
      mods.rise = Math.max(0.4, mods.rise * this.h.mod(p, 'fish.tension_rise', 1));
    }
    const seed = 1 + Math.floor(this.game.rng.next() * 2147483000);
    // the on-ramp also caps the fight itself (an only-hard-fish water still plays as an easy fight)
    // (legends never bite a new angler on their own — skill-gated — so a forced one keeps its real fight)
    const difficulty = this.isNewAngler(p) && !fish.legendary ? Math.min(fish.difficulty, EASY_FISH) : fish.difficulty;
    this.put(p, (d) => {
      d.phase = 'fight';
      d.fight = { pattern: fish.pattern, difficulty, seed, mods };
      d.t.fightAt = now;
    });
    return { phase: 'fight' };
  }

  /** Fewer than GENTLE_CATCHES fish landed so far (the gentle on-ramp). */
  isNewAngler(p: IPlayer): boolean {
    let n = 0;
    for (const c of Object.values(this.stores.records.of(p).value.caught ?? {})) n += c;
    return n < GENTLE_CATCHES;
  }

  reel(p: IPlayer, seq: number): void {
    const L = this.line(p);
    if (L.seq !== seq) return;
    if (L.phase === 'wait' || L.phase === 'bite') this.end(p, 'cancel');
    else if (L.phase === 'fight') this.end(p, 'slip');
  }

  finish(p: IPlayer, a: { seq: number; toggles: number[]; steps: number }): LineResult | null {
    const L = this.line(p);
    if (L.seq !== a.seq) throw new ActionError('That line is gone.', 'stale');
    if (L.phase !== 'fight' || !L.fight) return L.result;
    const toggles: number[] = [];
    if (Array.isArray(a.toggles)) {
      let last = -1;
      for (const x of a.toggles.slice(0, 8000)) {
        const n = Math.floor(Number(x));
        if (!Number.isFinite(n) || n < 0 || n <= last || n > MAX_STEPS) continue;
        toggles.push(n); last = n;
      }
    }
    const steps = Math.max(0, Math.min(MAX_STEPS, Math.floor(Number(a.steps) || 0)));
    const r = replay(L.fight, toggles, steps);
    // timing sanity: a fight cannot finish faster than it can be played (generous for lag and hitches)
    const elapsed = this.now - L.t.fightAt;
    const tooFast = elapsed + 1.5 < (r.steps / SIM_HZ) * 0.7;
    if (r.outcome === 'caught' && !tooFast) return this.landFish(p, L, r.perfect);
    this.end(p, r.outcome === 'snap' ? 'snap' : 'slip');
    return this.line(p).result;
  }

  // ------------------------------------------------------------------ outcomes
  end(p: IPlayer, outcome: LineOutcome): void {
    const now = this.now;
    this.put(p, (d) => {
      d.phase = 'reel';
      d.result = { outcome };
      d.t.endAt = now + REEL_S;
    });
    const msg: Partial<Record<LineOutcome, string>> = {
      snap: 'The line snapped!', slip: 'It slipped the hook...', missed: 'Too slow — it took the bait.', early: 'Too soon — you spooked it.',
    };
    if (msg[outcome]) p.notify(msg[outcome]!, { kind: 'bad' });
  }

  private landJunk(p: IPlayer, L: LineState): void {
    const g = this.game;
    p.give(L.catchId, 1, { source: 'fishing' });
    g.events.emit('skill:xp', { player: p.id, skill: 'fishing', amount: JUNK_XP, source: 'junk' });
    this.stores.records.of(p).update((d) => { d.junk = (d.junk ?? 0) + 1; });
    const now = this.now;
    this.put(p, (d) => { d.phase = 'landed'; d.result = { outcome: 'junk', item: L.catchId }; d.t.endAt = now + 1.8; });
    this.pose(p, 'carry', 'down');
  }

  private landFish(p: IPlayer, L: LineState, perfect: boolean): LineResult {
    const g = this.game;
    const fish = g.content.fish.find(L.catchId) as FishDef;
    const rng: Roller = g.rng;
    const level = this.h.level(p);
    const slot = rodSlotOf(p, g.content.items);
    const rodStack = slot >= 0 ? p.inventory.get(slot) : null;
    const rodDef = g.content.items.find(rodStack?.id);
    const gear = readGear(rodStack);
    const tk = tackleSet(g.content.items, gear);
    const frac = sizeFraction(rng, level, perfect);
    const size = sizeCm(fish, frac);
    const bump = (tk['tackle.quality'] ?? 0) + this.h.mod(p, 'fish.quality_bump', this.h.perk(p, 'fishing.10b') ? 0.1 : 0);
    const quality = catchQuality(rng, { frac, level, perfect, tier: rodTier(rodDef), bump }) as Quality;
    const rec = this.stores.records.of(p).value;
    const isNew = !(rec.caught[fish.id] > 0);
    const record = !isNew && size > (rec.best[fish.id] ?? 0);
    p.give(fish.id, 1, { quality, source: 'fishing' });
    // treasure snagged on the way up
    let treasure: { id: string; qty: number }[] | undefined;
    if (!fish.legendary && rng.next() < treasureChance(level, perfect, p.stat?.('luck') ?? 0)) {
      treasure = rollTreasure((id) => g.content.items.has(id), rng);
      for (const t of treasure) p.give(t.id, t.qty, { source: 'fishing.treasure' });
    }
    // tackle wears (Fishing 8: half as fast)
    if (slot >= 0 && rodStack && gear.tackle.length) {
      const worn = wearTackle(gear, this.h.mod(p, 'tackle.wear', level >= 8 ? 0.5 : 1));
      if (worn.tackle.length < gear.tackle.length) p.notify('A piece of tackle wore out.', { kind: 'info' });
      p.inventory.set(slot, withGear(rodStack, worn));
    }
    const day = g.clock.dayIndex;
    this.stores.records.of(p).update((d) => {
      d.caught[fish.id] = (d.caught[fish.id] ?? 0) + 1;
      if (size > (d.best[fish.id] ?? 0)) d.best[fish.id] = size;
      if (d.first[fish.id] === undefined) d.first[fish.id] = day;
      if (perfect) d.perfect = (d.perfect ?? 0) + 1;
    });
    if (fish.legendary) this.stores.world.update((d) => { d.legends[fish.id] = { by: p.id, day }; });
    p.count('fish_caught', 1);
    g.events.emit('fish:caught', { player: p.id, fish: fish.id, size, quality, mapId: L.map, legendary: !!fish.legendary });
    g.events.emit('skill:xp', { player: p.id, skill: 'fishing', amount: catchXp(fish, quality) * (perfect ? 1.25 : 1) | 0, source: 'catch' });
    const result: LineResult = { outcome: 'caught', item: fish.id, size, quality, isNew, record, legendary: !!fish.legendary, perfect, ...(treasure?.length ? { treasure } : {}) };
    const now = this.now;
    this.put(p, (d) => { d.phase = 'landed'; d.result = result; d.t.endAt = now + (fish.legendary ? LEGEND_LANDED_S : LANDED_S); });
    this.pose(p, 'carry', 'down');
    return result;
  }

  // ------------------------------------------------------------------ bite clock (simulate)
  step(): void {
    const g = this.game;
    const now = this.now;
    for (const p of g.players.all()) {
      const store = this.stores.line.of(p);
      const L = store.value;
      if (L.phase === 'idle') continue;
      // the angler walked off, changed map or fell asleep: the line comes in
      if ((L.phase === 'wait' || L.phase === 'bite' || L.phase === 'fight')) {
        const e = p.entity;
        if (p.mapId !== L.map || p.asleep || Math.hypot(e.x - L.ox, e.y - L.oy) > DRIFT_PX) { this.end(p, L.phase === 'fight' ? 'slip' : 'cancel'); continue; }
      }
      switch (L.phase) {
        case 'wait':
          if (L.t.nibbles.length && now >= L.t.nibbles[0]) {
            store.update((d) => { d.nib += 1; d.t.nibbles.shift(); });
          } else if (now >= L.t.biteAt) {
            const fish = g.content.fish.find(L.catchId);
            const bell = tackleSet(g.content.items, readGear(p.inventory.get(rodSlotOf(p, g.content.items))))['tackle.bell'] ?? 0;
            const win = hookWindow(fish?.difficulty ?? 10, bell);
            store.update((d) => { d.phase = 'bite'; d.t.windowEnd = now + win; });
          }
          break;
        case 'bite':
          if (now > L.t.windowEnd + HOOK_GRACE + 0.25) this.end(p, 'missed');
          break;
        case 'fight':
          if (now > L.t.fightAt + MAX_FIGHT_S + 15) this.end(p, 'slip');
          break;
        case 'landed':
        case 'reel':
          if (now >= L.t.endAt) { store.update((d) => { d.phase = 'idle'; d.fight = null; d.t.nibbles = []; }); this.pose(p, null); }
          break;
        default: break;
      }
    }
  }

  /** Public koi/pond hook: roll what would bite for `player` at a tile (no bait, no state change). */
  rollAt(p: IPlayer, mapId: string, tx: number, ty: number, opts: Partial<CatchContext> & { water?: string; rng?: Roller } = {}) {
    const g = this.game;
    const map = g.world.map(mapId);
    const water = opts.water ?? waterAt(g, map, tx, ty);
    const ctx = this.context(p, mapId, water || 'pond', opts.bait ?? null, opts);
    return rollCatch(g.content.fish.all(), ctx, opts.rng ?? g.rng);
  }

  /** What could bite here right now (debug, almanac hints). */
  candidatesAt(p: IPlayer, mapId: string, water: string) {
    return candidates(this.game.content.fish.all(), this.context(p, mapId, water, null));
  }
}
