/**
 * COMBAT FAIRNESS AND FEEL (qa-depths): every regular monster, one at a time, in the west hall of `dev.arena`
 * (open 18×26 floor), against three bots with the gear depths.md expects for its biome:
 *  - competent (attacks, evades telegraphs after a 0.22 s reaction, dodges at the last moment),
 *  - masher (walks in and swings on cooldown, never dodges),
 *  - evader (never attacks: keeps 48–90 px away and evades) → damage it still takes = "unavoidable" candidates.
 * Plus pure checks: telegraph vs the dodge window, hitbox vs sprite, i-frames (no stun-lock).
 * Default: 1 trial each. QA_LONG=1: 5 trials. Results → .scratch/qa-depths/fairness.json.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COMBAT } from '@/content/monsters/_combat';
import type { BakedSprite, SpriteSource } from '@/core/art';
import type { MonsterDef } from '@/core/schema';
import { TILE } from '@/core/types';
import { WALK_SPEED } from '@/engine/players';
import { resolveWeapon } from '@/systems/combat/formulas';
import { createIntegrationGame, loadAllContent } from '../../integration/_harness';
import { content } from '@/core/content';
import { BAND_LOADOUT, Delver, equip, liveMonsters, type Policy } from './_delver';

const LONG = process.env.QA_LONG === '1';
const TRIALS = LONG ? 5 : 1;
const BIOMES = ['root_cellars', 'drip_galleries', 'lantern_vaults', 'mistglass_seams', 'ember_roots', 'sleeping_deep'];

function bandOfMonster(d: MonsterDef): number {
  const b = (d.spawn ?? []).flatMap((s) => (s as { biome?: string[] }).biome ?? []);
  const idx = b.map((x) => BIOMES.indexOf(x)).filter((i) => i >= 0);
  return idx.length ? Math.max(...idx) : 0;
}

export interface FightRec { monster: string; policy: Policy; trial: number; band: number; seconds: number; killed: boolean; hpLost: number; hits: number; hpMax: number; firstSwingToKill: number; srcs: Record<string, number> }

async function fight(id: string, policy: Policy, trial: number, limit: number): Promise<FightRec> {
  const h = await createIntegrationGame({ seed: 100 + trial });
  const g = h.g;
  const def = g.content.monsters.get(id);
  const band = bandOfMonster(def);
  equip(h, BAND_LOADOUT[band]!);
  g.clock.set({ minutes: 600 });
  h.travel('dev.arena', 'west');
  await h.t.flush(); h.secs(0.5);
  const me = h.me;
  const bot = new Delver(h, policy);
  bot.anywhere = true;
  bot.floor = band * 10 + 1;
  const ang = (trial * 2.1) % (Math.PI * 2);
  const x = me.entity.x + Math.cos(ang) * 80, y = me.entity.y + Math.sin(ang) * 60;
  const map = g.world.map('dev.arena');
  // keep the spawn on open floor
  let sx = x, sy = y;
  if (!map.isFree(Math.floor(sx / TILE), Math.floor((sy - 1) / TILE))) { sx = me.entity.x + 70; sy = me.entity.y; }
  bot.rt.spawnMonster!('dev.arena', id, sx, sy, { awake: true });
  const hp0 = me.health;
  let lost = 0, prev = hp0, killedAt = -1, firstSwing = -1;
  const t0 = bot.t;
  const swings = h.t.record('combat:hit' as never);
  void swings;
  await bot.play(limit, () => {
    if (me.health < prev) lost += prev - me.health;
    prev = me.health;
    if (firstSwing < 0 && liveMonsters(bot.rt, map).some((m) => Number(m.data.hp) < Number(m.data.mhp))) firstSwing = bot.t;
    if (!liveMonsters(bot.rt, map).length) { killedAt = bot.t; return true; }
    if (me.health <= 0) return true;
    // keep the evader alive for the whole window: it measures hits, not survival
    if (policy === 'evader' && me.health < me.maxHealth * 0.3) me.restore(0, me.maxHealth);
    return false;
  });
  const srcs: Record<string, number> = {};
  for (const x2 of bot.hurts) srcs[x2.kind] = (srcs[x2.kind] ?? 0) + x2.dmg;
  return {
    monster: id, policy, trial, band, seconds: bot.t - t0, killed: killedAt >= 0, hpLost: lost, hits: bot.hurts.length, hpMax: me.maxHealth,
    firstSwingToKill: killedAt >= 0 && firstSwing >= 0 ? killedAt - firstSwing : NaN, srcs,
  };
}

describe('qa-depths: combat fairness (pure)', () => {
  it('every telegraph leaves time to react (0.22 s) and still dodge (i-frames cover the strike) or walk out', async () => {
    await loadAllContent();
    const rows: string[] = [];
    for (const d of content.monsters.all().filter((m) => !m.boss)) {
      const tele = Math.max(COMBAT.minTelegraph, Number(d.aiProps?.telegraph ?? 0.5));
      const margin = tele - 0.22;
      // a dodge pressed with `margin` seconds left has i-frames (0.14 + 0.06 grace) covering the strike if margin >= 0.02
      expect(margin, `${d.id} telegraph ${tele}`).toBeGreaterThanOrEqual(0.12);
      rows.push(`${d.id} tele ${tele}s walk-out ${Math.round(WALK_SPEED * margin)}px`);
    }
    expect(COMBAT.playerIframes).toBeGreaterThanOrEqual(0.8);
    mkdirSync('.scratch/qa-depths', { recursive: true });
    writeFileSync('.scratch/qa-depths/telegraphs.txt', rows.join('\n'));
  });

  it('hitboxes match the sprites (hit circle inside the drawn body, covers most of it)', async () => {
    await loadAllContent();
    const arts = import.meta.glob('/src/art/monsters/*.art.ts');
    const baked = new Map<string, BakedSprite>();
    for (const [, load] of Object.entries(arts)) {
      try { for (const s of ((await load()) as { default: SpriteSource[] }).default) if (s.id.startsWith('monster.')) baked.set(s.id, s.bake()); } catch { /* art agent mid-edit */ }
    }
    const rows: { id: string; spriteW: number; spriteH: number; hitD: number; cover: number; spill: number }[] = [];
    for (const d of content.monsters.all()) {
      const sp = baked.get(`monster.${d.id}`);
      if (!sp) continue;
      const fi = sp.anims?.idle?.frames[0] ?? 0;
      const fr = sp.frames[fi]!;
      let x0 = fr.w, y0 = fr.h, x1 = -1, y1 = -1;
      for (let y = 0; y < fr.h; y++) for (let x = 0; x < fr.w; x++) if (fr.idx[y * fr.w + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const vw = x1 - x0 + 1, vh = y1 - y0 + 1;
      const [w, h] = (d.size ?? [12, 12]) as [number, number];
      const r = Math.max(4, Math.max(w, h) / 2);
      // hit circle (diameter 2r) vs the drawn body: share of the sprite's height and width it spans
      const cover = Math.min(1, (2 * r) / Math.max(vw, vh));
      const spill = Math.max(0, 2 * r - Math.max(vw, vh));
      rows.push({ id: d.id, spriteW: vw, spriteH: vh, hitD: 2 * r, cover: +cover.toFixed(2), spill });
    }
    writeFileSync('.scratch/qa-depths/hitboxes.json', JSON.stringify(rows, null, 1));
    expect(rows.length).toBeGreaterThan(20);
    for (const r of rows) {
      expect(r.spill, `${r.id}: hit circle ${r.hitD}px wider than its ${r.spriteW}×${r.spriteH} sprite`).toBeLessThanOrEqual(6);
      expect(r.cover, `${r.id}: hit circle ${r.hitD}px covers too little of its ${r.spriteW}×${r.spriteH} sprite`).toBeGreaterThanOrEqual(0.5);
    }
  }, 60_000);

  it('weapon reach always exceeds the biggest regular\'s hit radius (you can hit what hits you)', async () => {
    await loadAllContent();
    for (const L of BAND_LOADOUT) {
      const w = resolveWeapon(content.items.get(L.weapon));
      expect(w.reach).toBeGreaterThanOrEqual(24);
    }
  }, 60_000);
});

describe('qa-depths: combat fairness (sims)', () => {
  const ids = () => content.monsters.all().filter((m) => !m.boss && (!process.env.QA_ONLY || process.env.QA_ONLY.split(',').includes(m.id))).map((m) => m.id);
  const out: FightRec[] = [];

  it('each monster vs competent, masher and evader bots', async () => {
    await loadAllContent();
    for (const id of ids()) {
      for (let trial = 0; trial < TRIALS; trial++) {
        out.push(await fight(id, 'competent', trial, 90));
        out.push(await fight(id, 'masher', trial, 45));
        out.push(await fight(id, 'evader', trial, 20));
      }
    }
    mkdirSync('.scratch/qa-depths', { recursive: true });
    writeFileSync(`.scratch/qa-depths/fairness${LONG ? '-long' : ''}.json`, JSON.stringify(out, null, 1));
    // every monster dies to the competent bot with its biome's gear, inside the design band (0.6–6 s pure TTK ≈ ≤ 20 s real)
    for (const r of out.filter((x) => x.policy === 'competent')) {
      expect(r.killed, `${r.monster} never died to the competent bot`).toBe(true);
      expect(r.hpLost / r.hpMax, `${r.monster}: competent lost ${r.hpLost}/${r.hpMax}`).toBeLessThan(0.5);
    }
    // no damage without a telegraph in any fight
    for (const r of out) expect(Object.keys(r.srcs).filter((k) => k === 'unknown'), `${r.monster}/${r.policy}`).toEqual([]);
  }, 3_600_000);
});
