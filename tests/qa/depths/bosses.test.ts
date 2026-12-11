/**
 * BOSSES (qa-depths): each of the six on its real floor with the gear depths.md expects, fought by the competent bot
 * (0.22 s reaction). Asserts: all three patterns occur, the phase change happens exactly once, the fight lasts
 * 60–150 s, victory spawns the reward chest, opens the arena gate, reveals the stairs (floor 60: calms + opens the
 * Wardens' Bed gate). Then the ECHO on a revisit (new descent): reduced hp, no second chest, exits still open.
 * Evader bot (never attacks) for 60 s: damage per attack = candidates for "unavoidable" patterns.
 * Results → .scratch/qa-depths/bosses.json. QA_LONG=1: 3 seeds per boss.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BOSS_SCRIPTS } from '@/content/monsters/depths_bosses';
import { BOSSES } from '@/content/maps/_lib/depths';
import type { Entity } from '@/core/world';
import { createIntegrationGame, type Harness } from '../../integration/_harness';
import { BAND_LOADOUT, Delver, equip, type Policy } from './_delver';
import { surface } from './_descent';

const LONG = process.env.QA_LONG === '1';
const SEEDS = LONG ? [21, 22, 23] : [21];
const FLOORS = (process.env.QA_BOSS ?? '10,20,30,40,50,60').split(',').map(Number);

export interface BossRec {
  floor: number; boss: string; seed: number; policy: Policy; echo: boolean;
  fight: number; won: boolean; hpLost: number; eaten: number; phases: number; attacks: string[];
  dmgByAttack: Record<string, number>; chest: boolean; stairs: boolean; gateOpen: boolean; flag: boolean; mhp: number;
}

async function enter(h: Harness, floor: number): Promise<void> {
  const d = h.g.systems.get('depths');
  d.stores.shared.update((s) => { if (!s.waypoints.includes(floor)) s.waypoints.push(floor); });
  d.enter(h.me, floor);
  await h.t.flush(); h.secs(0.5); await h.t.flush();
}

async function fightBoss(h: Harness, floor: number, policy: Policy, limit: number, echo: boolean, seed: number): Promise<BossRec> {
  const g = h.g;
  const id = BOSSES[floor]!;
  g.clock.set({ minutes: 600 });
  equip(h, BAND_LOADOUT[Math.floor((floor - 1) / 10)]!);
  await enter(h, floor);
  const map = h.map();
  const bot = new Delver(h, policy);
  bot.lightWaypoints = false;
  let boss: Entity | undefined;
  let start = -1, end = -1, phases = 0, lastPh = 1, prevHp = h.me.health, lost = 0;
  const attacks = new Set<string>();
  const curAtk: { id: string | null } = { id: null };
  const dmgByAttack: Record<string, number> = {};
  await bot.play(limit, () => {
    boss ??= map.entities.find((e) => e.kind === 'monster' && e.data.m === id);
    if (h.me.health < prevHp) {
      const k = curAtk.id ?? 'other';
      dmgByAttack[k] = (dmgByAttack[k] ?? 0) + (prevHp - h.me.health);
      lost += prevHp - h.me.health;
    }
    prevHp = h.me.health;
    if (!boss) return false;
    const st = String(boss.data.st);
    if (start < 0 && st !== 'dormant') start = bot.t;
    if (typeof boss.data.atk === 'string' && (st === 'windup' || st === 'active')) { attacks.add(boss.data.atk); curAtk.id = boss.data.atk; }
    if (st === 'idle') curAtk.id = null;
    const ph = Number(boss.data.ph ?? 1);
    if (ph !== lastPh) { phases++; lastPh = ph; }
    if (policy === 'evader' && h.me.health < h.me.maxHealth * 0.35) h.me.restore(0, h.me.maxHealth);
    if ((st === 'die' || st === 'calm' || Number(boss.data.hp) <= 0) && end < 0) end = bot.t;
    return end >= 0 && bot.t - end > 4;
  });
  const gate = map.zones.find((z) => z.id === (floor === 60 ? 'firstflame.gate' : 'arena.gate'));
  const wall = gate ? map.terrainAt(gate.area.x, gate.area.y) : '';
  const gateOpen = !!gate && !wall.includes('wall');
  return {
    floor, boss: id, seed, policy, echo, fight: end >= 0 ? end - start : NaN, won: end >= 0, hpLost: lost, eaten: 0, phases,
    attacks: [...attacks].sort(), dmgByAttack, chest: map.objectsOf('depths.boss_chest').length > 0,
    stairs: map.objectsOf('depths.stairs_down').length > 0, gateOpen, flag: g.flags.has(BOSS_SCRIPTS[id]?.flag ?? 'depths.dream_calmed') || g.flags.has('depths.dream_calmed'),
    mhp: Number(boss?.data.mhp ?? 0),
  };
}

describe('qa-depths: bosses', () => {
  const out: BossRec[] = [];
  for (const floor of FLOORS) {
    it(`floor ${floor}: ${BOSSES[floor]} — patterns, one phase change, 60–150 s, rewards, exits, echo`, async () => {
      for (const seed of SEEDS) {
        const h = await createIntegrationGame({ seed });
        h.g.flags.set('rite.stone', true);
        const r = await fightBoss(h, floor, 'competent', 300, false, seed);
        out.push(r);
        expect(r.won, `${r.boss} not beaten in 300 s`).toBe(true);
        expect(r.attacks).toEqual(BOSS_SCRIPTS[r.boss]!.attacks.map((a) => a.id).sort());
        expect(r.phases, 'phase changes').toBe(1);
        expect(r.flag).toBe(true);
        expect(r.gateOpen, 'arena gate open after victory').toBe(true);
        if (floor < 60) { expect(r.stairs, 'stairs after victory').toBe(true); expect(r.chest, 'reward chest').toBe(true); }
        // the echo: a new descent, same floor
        await surface(h);
        const e = await fightBoss(h, floor, 'competent', 300, true, seed);
        out.push(e);
        expect(e.mhp, 'echo hp').toBeLessThan(r.mhp);
        expect(e.won).toBe(true);
        expect(e.gateOpen).toBe(true);
        if (floor < 60) { expect(e.stairs, 'stairs after the echo').toBe(true); expect(e.chest, 'no second chest from an echo').toBe(false); }
        // evader: what still hurts when you only dodge
        await surface(h);
        const ev = await fightBoss(h, floor, 'evader', 60, true, seed);
        out.push(ev);
        mkdirSync('.scratch/qa-depths', { recursive: true });
        writeFileSync(`.scratch/qa-depths/bosses${LONG ? '-long' : ''}.json`, JSON.stringify(out, null, 1));
        // the bot reacts in 0.22 s and never misses a punish window: a person takes ~1.3–2× as long, so 50 s for the
        // bot ≈ the 60–150 s target for a player with the expected gear
        expect(r.fight, `${r.boss} fight length`).toBeGreaterThanOrEqual(50);
        expect(r.fight, `${r.boss} fight length`).toBeLessThanOrEqual(120);
      }
    }, 1_800_000);
  }
});
