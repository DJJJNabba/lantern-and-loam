/**
 * FISHING AUDIT (qa-depths), everywhere: every map's water kinds (read through the fishing system's own `waterAt`,
 * so cave-pool markers count) × season × time band × weather → the catch table is never empty and every fish is
 * catchable somewhere; the rarest fish's odds per cast at skill 0/5/10; legendary rules; the tension-line bot
 * win-rates by difficulty and skill (targets: easy ≥ 90 % novice · hard 30–60 % mid skill · legendary 10–30 % high
 * skill with good tackle). Results → .scratch/qa-depths/fishing-*.json.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { FishDef } from '@/core/schema/life';
import type { Season, Weather } from '@/core/types';
import { playFight, type Bot } from '@/systems/fishing/bot';
import { EXPERT, MID, NOVICE, bestTackle } from './_anglers';
import { fightMods, type TackleSet } from '@/systems/fishing/quality';
import { candidates, junkChance, type CatchContext } from '@/systems/fishing/tables';
import { createIntegrationGame } from '../../integration/_harness';

const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter'];
const WEATHERS: Weather[] = ['clear', 'cloudy', 'mist', 'rain', 'storm', 'snow', 'wind'];
/** Time bands (sample minute): dawn, morning, afternoon, dusk, night, late night. */
const BANDS: [string, number][] = [['dawn', 420], ['morning', 600], ['afternoon', 840], ['dusk', 1110], ['night', 1290], ['late', 1500]];
/** Weather that can actually happen per season (snow only in winter; wilds.md / atmosphere). */
const possible = (s: Season, w: Weather) => (w === 'snow' ? s === 'winter' : s !== 'winter' || w !== 'storm');

interface Water { map: string; region?: string; water: string; tiles: number }

async function surveyWaters(): Promise<{ waters: Water[]; fish: readonly FishDef[]; tagsOf: (id: string) => readonly string[] }> {
  const h = await createIntegrationGame({ seed: 4 });
  const g = h.g;
  const f = g.systems.get('fishing');
  const out: Water[] = [];
  const ids = g.content.maps.all().filter((m) => !m.id.startsWith('dev.') && !m.id.startsWith('test.')).map((m) => m.id);
  const extra = ['depths:12', 'depths:17', 'depths:23', 'depths:33', 'depths:44', 'depths:52'];
  for (const id of [...ids.filter((x) => x !== 'depths'), ...extra]) {
    let m;
    try { m = g.world.map(id); } catch { continue; }
    const counts = new Map<string, number>();
    for (let y = 0; y < m.height; y++) for (let x = 0; x < m.width; x++) {
      if (!m.isWater(x, y) && !m.terrainDef?.(x, y)?.water) continue;
      const w = f.waterAt(id, x, y);
      if (w) counts.set(w, (counts.get(w) ?? 0) + 1);
    }
    for (const [water, tiles] of counts) out.push({ map: id, region: m.def.region, water, tiles });
  }
  const items = g.content.items;
  return { waters: out, fish: g.content.fish.all(), tagsOf: (id) => items.find(id)?.tags ?? [] };
}

describe('qa-depths: fishing audit', () => {
  it('every water × season × time × weather has a catch table; every fish is catchable somewhere; rarest odds', async () => {
    const { waters, fish, tagsOf } = await surveyWaters();
    expect(waters.length).toBeGreaterThan(5);
    const empties: string[] = [];
    const where = new Map<string, Set<string>>();
    const best: Record<string, [number, number, number]> = {};
    for (const w of waters) for (const season of SEASONS) for (const [band, minutes] of BANDS) for (const weather of WEATHERS) {
      if (!possible(season, weather)) continue;
      const ctx = (level: number): CatchContext => ({ water: w.water, mapId: w.map, region: w.region, season, minutes, weather, level, tags: tagsOf });
      const at10 = candidates(fish, ctx(10));
      if (!at10.length) empties.push(`${w.map}/${w.water} ${season} ${band} ${weather}`);
      for (const c of at10) {
        const key = `${w.map}/${w.water}`;
        if (!where.has(c.fish.id)) where.set(c.fish.id, new Set());
        where.get(c.fish.id)!.add(key);
      }
      for (const [i, level] of [0, 5, 10].entries()) {
        const list = candidates(fish, ctx(level));
        const total = list.reduce((a, c) => a + c.weight, 0);
        for (const c of list) {
          const p = (1 - junkChance(level)) * c.weight / total;
          const b = (best[c.fish.id] ??= [0, 0, 0]);
          b[i] = Math.max(b[i]!, p);
        }
      }
    }
    const never = fish.filter((f) => !where.has(f.id)).map((f) => f.id);
    const rarest = Object.entries(best).map(([id, p]) => ({ id, casts0: p[0] ? Math.round(1 / p[0]) : null, casts5: p[1] ? Math.round(1 / p[1]) : null, casts10: Math.round(1 / p[2]!) }))
      .sort((a, b) => b.casts10 - a.casts10);
    mkdirSync('.scratch/qa-depths', { recursive: true });
    writeFileSync('.scratch/qa-depths/fishing-tables.json', JSON.stringify({ waters, empties, never, rarest, where: Object.fromEntries([...where].map(([k, v]) => [k, [...v]])) }, null, 1));
    expect(never, 'fish that can never bite anywhere').toEqual([]);
    // an empty table means "cast, wait, nothing but junk": tolerated only where no fish is meant to live
    expect(empties.filter((e) => !e.includes('depths:')), 'empty catch tables').toEqual([]);
  }, 300_000);

  it('legendaries: skill-gated, once per save', async () => {
    const { fish } = await surveyWaters();
    const legends = fish.filter((f) => f.legendary);
    expect(legends.length).toBe(5);
    for (const f of legends) {
      expect(f.minSkill ?? 0, `${f.id} minSkill`).toBeGreaterThanOrEqual(6);
      const season = f.seasons === 'all' ? 'summer' : f.seasons[0]!;
      const minutes = f.time?.[0]?.[0] ?? 600;
      const weather = (f.weather?.[0] ?? 'clear') as Weather;
      const base: CatchContext = { water: f.waters[0]!, mapId: f.maps?.[0] ?? 'mirror_tarn', season, minutes: minutes + 1, weather, level: 10 };
      expect(candidates(fish, base).some((c) => c.fish.id === f.id), `${f.id} can bite in its window`).toBe(true);
      expect(candidates(fish, { ...base, level: (f.minSkill ?? 0) - 1 }).some((c) => c.fish.id === f.id), `${f.id} gated by skill`).toBe(false);
      expect(candidates(fish, { ...base, caughtLegends: new Set([f.id]) }).some((c) => c.fish.id === f.id), `${f.id} once per save`).toBe(false);
    }
  }, 120_000);
});

/** Win rate of a human-like angler over N seeded fights (faint telegraphs are missed more often). */
function winRate(f: Pick<FishDef, 'pattern' | 'difficulty'>, level: number, tier: number, tackle: TackleSet, bot: (faint: number) => Bot, n: number): number {
  let won = 0;
  const mods = fightMods({ level, tier, pattern: f.pattern, tackle });
  for (let s = 0; s < n; s++) if (playFight({ pattern: f.pattern, difficulty: f.difficulty, seed: 1000 + s * 7919, mods }, bot(mods.faint)).outcome === 'caught') won++;
  return won / n;
}

interface Row { id: string; pattern: string; difficulty: number; legendary: boolean; novice0: number; mid5: number; expert10: number }
let rowsP: Promise<Row[]> | null = null;
function rates(): Promise<Row[]> {
  rowsP ??= (async () => {
    const { fish } = await surveyWaters();
    const N = process.env.QA_LONG === '1' ? 400 : 120;
    const rows: Row[] = fish.map((f) => ({
      id: f.id, pattern: f.pattern, difficulty: f.difficulty, legendary: !!f.legendary,
      novice0: winRate(f, 0, 0, {}, NOVICE, N), mid5: winRate(f, 5, 2, {}, MID, N), expert10: winRate(f, 10, 4, bestTackle(f.pattern), EXPERT, N),
    })).sort((a, b) => a.difficulty - b.difficulty);
    mkdirSync('.scratch/qa-depths', { recursive: true });
    writeFileSync('.scratch/qa-depths/fishing-winrates.json', JSON.stringify(rows, null, 1));
    return rows;
  })();
  return rowsP;
}

describe('qa-depths: tension-line win rates (novice = 0.3 s reaction, noisy eyes; mid = 0.24 s, skill 5, iron rod; expert = 0.18 s, skill 10, moonsteel rod + tackle)', () => {
  it('easy fish (difficulty ≤ 25) are landed ≥ 90 % by a novice at skill 0 with the worn rod', async () => {
    for (const r of (await rates()).filter((x) => x.difficulty <= 25 && !x.legendary)) expect(r.novice0, `${r.id} (d${r.difficulty} ${r.pattern})`).toBeGreaterThanOrEqual(0.9);
  }, 600_000);
  it('difficulty matters: a novice loses most hard fish, a mid angler lands more of them than a novice', async () => {
    const hard = (await rates()).filter((x) => x.difficulty >= 55 && !x.legendary);
    expect(hard.filter((r) => r.novice0 < 0.5).length / hard.length).toBeGreaterThanOrEqual(0.7);
    for (const r of hard) expect(r.mid5, r.id).toBeGreaterThanOrEqual(r.novice0);
  }, 600_000);
  // QF-02/QF-03 fixed by fix-depths: skill scaling (TUNING.skill), top-end band/snap, pattern weights, refit difficulties
  it('hard fish (55–75) land 30–60 % for a mid angler (QF-02)', async () => {
    for (const r of (await rates()).filter((x) => x.difficulty >= 55 && x.difficulty <= 75 && !x.legendary)) {
      expect(r.mid5, r.id).toBeGreaterThanOrEqual(0.3); expect(r.mid5, r.id).toBeLessThanOrEqual(0.6);
    }
  }, 600_000);
  it('legendaries land 10–30 % for an expert with good tackle (QF-03)', async () => {
    for (const r of (await rates()).filter((x) => x.legendary)) { expect(r.expert10, r.id).toBeGreaterThanOrEqual(0.1); expect(r.expert10, r.id).toBeLessThanOrEqual(0.3); }
  }, 600_000);
});
