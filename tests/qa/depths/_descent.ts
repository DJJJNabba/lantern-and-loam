/**
 * THE DESCENT (owner: qa-depths): one save plays the Hollow Stair 1 → 60 in six day-long descents, one per biome band,
 * with the gear depths.md expects for that band (BAND_LOADOUT). Each band starts a NEW descent at 09:00 from the
 * highest lit waypoint (floor 1, then 10, 20 … — so every band after the first starts with the previous boss's
 * echo). A defeat ends the day: the next day starts again from the highest lit waypoint (≤ 3 retries per band).
 *
 * While it plays, a monitor checks the world invariants once per simulated second and records violations.
 */
import { TILE } from '@/core/types';
import { createIntegrationGame, type Harness } from '../../integration/_harness';
import { BAND_LOADOUT, Delver, bandOf, equip, liveMonsters, type FloorResult, type HurtLog, type Policy } from './_delver';

export interface FloorRec extends FloorResult { seed: number; band: number; simMs: number; attempt: number }
export interface Violation { seed: number; floor: number; t: number; what: string }
export interface DescentResult {
  seed: number;
  floors: FloorRec[];
  violations: Violation[];
  hurts: HurtLog[];
  reached: number;
  calmed: boolean;
  waypoints: number[];
  defeats: { floor: number; lostStacks: number; protectedLost: string[]; at: string; hp: number; maxHp: number; energy: number; maxEnergy: number }[];
  loadedAtEnd: string[];
  errors: string[];
}

const PROTECTED = new Set(['weapon', 'tool']);

async function settle(h: Harness, s = 0.5): Promise<void> { await h.t.flush(); h.secs(s); await h.t.flush(); }

/** End the current descent the way the game does: nobody below for 3 s. */
export async function surface(h: Harness): Promise<void> {
  h.g.world.teleport(h.me.entity, 'hollow_stair', h.g.world.map('hollow_stair').spot('default')!.tx * TILE + 8, h.g.world.map('hollow_stair').spot('default')!.ty * TILE + 14);
  await settle(h, 4);
  for (let i = 0; i < 10 && h.g.systems.get('depths').stores.shared.value.descent.active; i++) await settle(h, 1);
  if (h.g.systems.get('depths').stores.shared.value.descent.active) throw new Error('descent did not end after surfacing');
}

export function installMonitor(h: Harness, bot: Delver, seed: number, out: Violation[]): void {
  const stackT = new Map<string, number>();
  bot.monitor = (b) => {
    const map = b.map();
    if (!map.id.startsWith('depths:')) return;
    const floor = Number(map.id.split(':')[1]);
    const ms = liveMonsters(b.rt, map);
    for (const m of ms) {
      const tx = Math.floor(m.x / TILE), ty = Math.floor((m.y - 1) / TILE);
      if (!map.inBounds(tx, ty) || m.x < 0 || m.y < 0 || m.x > map.width * TILE || m.y > map.height * TILE) out.push({ seed, floor, t: b.floorT, what: `monster ${m.data.m} left the map at ${Math.round(m.x)},${Math.round(m.y)}` });
      const def = h.g.content.monsters.find(String(m.data.m));
      const ghost = !!def?.flying || !!def?.aiProps?.phaseThroughWalls || def?.ai === 'burrow' || !!def?.boss;
      const tdef = map.terrainDef?.(tx, ty);
      if (!ghost && tdef && (tdef as { kind?: string }).kind === 'wall') out.push({ seed, floor, t: b.floorT, what: `monster ${m.data.m} inside a wall at ${tx},${ty} (st ${m.data.st})` });
    }
    // stacking: two live monsters within 2 px of each other for 2+ consecutive checks
    for (let i = 0; i < ms.length; i++) for (let j = i + 1; j < ms.length; j++) {
      const key = `${ms[i]!.id}:${ms[j]!.id}`;
      if (Math.hypot(ms[i]!.x - ms[j]!.x, ms[i]!.y - ms[j]!.y) < 2 && ms[i]!.data.st !== 'burrowed' && ms[j]!.data.st !== 'burrowed') {
        const n = (stackT.get(key) ?? 0) + 1;
        stackT.set(key, n);
        if (n === 3) out.push({ seed, floor, t: b.floorT, what: `monsters ${ms[i]!.data.m} and ${ms[j]!.data.m} stacked on one point for 3 s` });
      } else stackT.delete(key);
    }
    // the player never stands inside a wall
    const e = b.p.entity;
    const ptd = map.terrainDef?.(Math.floor(e.x / TILE), Math.floor((e.y - 1) / TILE));
    if (ptd && (ptd as { kind?: string }).kind === 'wall') out.push({ seed, floor, t: b.floorT, what: `player inside a wall at ${Math.floor(e.x / TILE)},${Math.floor((e.y - 1) / TILE)}` });
    if (map.entities.length > 80) out.push({ seed, floor, t: b.floorT, what: `entity count ${map.entities.length}` });
  };
}

export async function runDescent(seed: number, opts: { policy?: Policy; floors?: number[]; limit?: number; log?: boolean; maxFloor?: number } = {}): Promise<DescentResult> {
  const h = await createIntegrationGame({ seed });
  const g = h.g;
  const d = g.systems.get('depths');
  const bot = new Delver(h, opts.policy ?? 'competent');
  const violations: Violation[] = [];
  installMonitor(h, bot, seed, violations);
  const floors: FloorRec[] = [];
  const defeats: DescentResult['defeats'] = [];
  g.flags.set('rite.stone', true);
  const defeatEv = h.t.record('depths:defeat');
  let floor = 1;
  if (opts.floors) {
    // sampled: each floor on its own fresh descent (debug entry), with that band's gear
    for (const f of opts.floors) {
      await surface(h);
      g.clock.set({ minutes: 9 * 60 });
      equip(h, BAND_LOADOUT[bandOf(f)]!);
      d.stores.shared.update((s) => { if (!s.waypoints.includes(f)) s.waypoints.push(f); });
      d.enter(h.me, f);
      await settle(h);
      const t0 = performance.now();
      const r = await bot.runFloor(opts.limit ?? 600);
      floors.push({ ...r, seed, band: bandOf(f), simMs: performance.now() - t0, attempt: 0 });
      if (opts.log) console.log(JSON.stringify({ seed, f: r.floor, found: +r.found.toFixed(1), left: +r.left.toFixed(1), hp: r.hpLost, def: r.defeated, stuck: r.stuck, boss: r.bossTime }));
      if (r.stuck && !(f === 60 && g.flags.has('depths.dream_calmed'))) violations.push({ seed, floor: f, t: 0, what: `bot could not leave floor ${f}` });
      if (r.defeated) await settle(h, 3);
    }
    floor = 61;
  }
  const last = opts.maxFloor ?? 60;
  for (let band = 0; band < 6 && floor <= last; band++) {
    for (let attempt = 0; attempt < 4 && bandOf(floor) === band && floor <= 60; attempt++) {
      // a new day: a new descent from the highest lit waypoint at or below the current floor
      await surface(h);
      g.clock.set({ minutes: 9 * 60 });
      equip(h, BAND_LOADOUT[band]!);
      const lit = [1, ...d.litWaypoints()].filter((w) => w <= floor);
      const start = Math.max(...lit);
      d.enter(h.me, start);
      await settle(h);
      // the player never spawns inside a wall or on a monster
      const e = h.me.entity;
      const m0 = h.map();
      const nearMon = liveMonsters(bot.rt, m0).find((m) => Math.hypot(m.x - e.x, m.y - e.y) < 20);
      if (!m0.isFree(Math.floor(e.x / TILE), Math.floor((e.y - 1) / TILE))) violations.push({ seed, floor: start, t: 0, what: 'spawned on a blocked tile' });
      if (nearMon) violations.push({ seed, floor: start, t: 0, what: `spawned on monster ${nearMon.data.m}` });
      let cur = start;
      while (cur <= Math.min(60, band * 10 + 10)) {
        if (h.me.mapId !== `depths:${cur}`) break;
        const t0 = performance.now();
        const r = await bot.runFloor(opts.limit ?? 600);
        const simMs = performance.now() - t0;
        floors.push({ ...r, seed, band, simMs, attempt });
        if (opts.log) console.log(JSON.stringify({ seed, f: r.floor, found: +r.found.toFixed(1), left: +r.left.toFixed(1), hp: r.hpLost, def: r.defeated, stuck: r.stuck, boss: r.bossTime, ms: Math.round(simMs), diag: r.diag }));
        if (r.defeated) {
          const ev = defeatEv.at(-1);
          const lost = (ev?.lost ?? []) as { id: string }[];
          const prot = lost.filter((s) => { const def = g.content.items.find(s.id); return !def || PROTECTED.has(def.category) || def.category === 'artifact' || (def.tags ?? []).includes('gear') || (def.tags ?? []).includes('boss_drop'); }).map((s) => s.id);
          await settle(h, 3);
          defeats.push({ floor: r.floor, lostStacks: lost.length, protectedLost: prot, at: h.me.mapId, hp: h.me.health, maxHp: h.me.maxHealth, energy: h.me.energy, maxEnergy: h.me.maxEnergy });
          floor = r.floor;
          break;
        }
        if (r.floor === 60) { floor = 61; break; }
        if (r.stuck) { violations.push({ seed, floor: r.floor, t: r.found, what: `bot could not leave floor ${r.floor} in ${opts.limit ?? 600} s` }); floor = r.floor + 1; break; }
        cur = r.floor + 1;
        floor = cur;
      }
      if (floor > 60 || bandOf(floor) !== band) break;
    }
    if (bandOf(floor) === band && floor <= 60) {
      // band failed four days in a row: skip ahead so the rest still gets measured
      violations.push({ seed, floor, t: 0, what: `band ${band + 1} not cleared in 4 days (stopped at ${floor})` });
      floor = (band + 1) * 10 + 1;
      d.stores.shared.update((s) => { if (!s.waypoints.includes(band * 10 + 10)) s.waypoints.push(band * 10 + 10); });
    }
  }
  await surface(h);
  await settle(h, 1);
  h.secs(100);
  return {
    seed, floors, violations, hurts: bot.hurts, reached: d.deepest(), calmed: g.flags.has('depths.dream_calmed'),
    waypoints: d.litWaypoints(), defeats, loadedAtEnd: g.world.loaded().map((m) => m.id).filter((id) => id.startsWith('depths:')), errors: h.errors(),
  };
}
