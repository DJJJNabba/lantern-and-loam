import { describe, expect, it } from 'vitest';
import { COMBAT, expectedDps } from '@/content/monsters/_combat';
import upper from '@/content/monsters/depths_upper';
import lower from '@/content/monsters/depths_lower';
import bosses from '@/content/monsters/depths_bosses';
import weapons from '@/content/items/depths_weapons';
import type { ItemDef } from '@/core/schema/item';
import { BLADE_COMBO, hurtAmount, knockbackPx, playerMaxHealth, resolveWeapon, rollHit, simulatedDps, swingPeriod } from './formulas';
import { angDiff, sectorHits } from './geom';

const W = (id: string) => resolveWeapon(weapons.find((w) => w.id === id) as ItemDef);
function rng(seed = 1): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

/** depths.md §5.1: the weapon expected in each biome and the expected player HP / defense there. */
const BIOMES: { biome: string; weapon: string; hp: number; def: number }[] = [
  { biome: 'root_cellars', weapon: 'copper_shortblade', hp: 105, def: 1 },
  { biome: 'drip_galleries', weapon: 'iron_hewing_blade', hp: 115, def: 3 },
  { biome: 'lantern_vaults', weapon: 'vault_sword', hp: 120, def: 5 },
  { biome: 'mistglass_seams', weapon: 'fogpiercer_staff', hp: 130, def: 6 },
  { biome: 'ember_roots', weapon: 'seamcutter', hp: 140, def: 8 },
  { biome: 'sleeping_deep', weapon: 'moonsteel_longblade', hp: 150, def: 10 },
];
const home = (m: { spawn?: { biome?: string[] }[] }) => m.spawn?.[0]?.biome?.[0];

describe('combat formulas vs depths.md §5', () => {
  it('time-to-kill for every regular stays in the 0.6–6 s band with the expected weapon, and matches expectedDps', () => {
    for (const b of BIOMES) {
      const w = W(b.weapon);
      for (const m of [...upper, ...lower].filter((x) => home(x) === b.biome)) {
        const dps = simulatedDps(w, { defense: m.defense ?? 0 }, rng(7), 3000);
        const ttk = m.hp / dps;
        expect(ttk, `${m.id} with ${b.weapon}`).toBeGreaterThanOrEqual(0.6);
        expect(ttk, `${m.id} with ${b.weapon}`).toBeLessThanOrEqual(6);
        const ref = expectedDps(weapons.find((x) => x.id === b.weapon)!.weapon!, m.defense ?? 0);
        expect(Math.abs(dps - ref) / ref, `${m.id} dps ${dps.toFixed(1)} vs ${ref.toFixed(1)}`).toBeLessThan(0.15);
      }
    }
  });

  it('bosses take 15–60 s of pure damage, regulars never take a third of the expected health in one hit', () => {
    for (const boss of bosses) {
      const b = BIOMES.find((x) => x.biome === home(boss))!;
      const ttk = boss.hp / simulatedDps(W(b.weapon), { defense: boss.defense ?? 0 }, rng(3), 3000);
      expect(ttk, boss.id).toBeGreaterThan(15);
      expect(ttk, boss.id).toBeLessThan(60);
    }
    for (const m of [...upper, ...lower, ...bosses]) {
      const b = BIOMES.find((x) => x.biome === home(m));
      if (!b) continue;
      expect(hurtAmount(m.damage, b.def), m.id).toBeLessThan(b.hp / 3);
    }
  });

  it('damage taken: defense subtracts, 20 % always gets through', () => {
    expect(hurtAmount(10, 3)).toBe(7);
    expect(hurtAmount(10, 30)).toBe(2);
    expect(hurtAmount(24, 8)).toBe(16);
  });

  it('mallets ignore half of defense and of front armour; crit multiplies; armour halves frontal hits', () => {
    const mallet = { ...W('cooper_mallet'), damage: [20, 20] as [number, number], critChance: 0 };
    const blade = { ...W('iron_hewing_blade'), damage: [20, 20] as [number, number], critChance: 0 };
    const r = () => 0.5;
    expect(rollHit(mallet, { defense: 8 }, {}, r).dmg).toBe(16);           // 20 - 8 * 0.5
    expect(rollHit(blade, { defense: 8 }, {}, r).dmg).toBe(12);
    expect(rollHit(blade, { defense: 0, armorFront: 0.5 }, { fromFront: true }, r).dmg).toBe(10);
    expect(rollHit(mallet, { defense: 0, armorFront: 0.5 }, { fromFront: true }, r).dmg).toBe(15);
    expect(rollHit(blade, { defense: 0 }, { forceCrit: true }, r)).toMatchObject({ dmg: 35, crit: true }); // ×1.75
    expect(rollHit(blade, { defense: 0, backVulnerable: 1.5 }, { fromBack: true }, r).dmg).toBe(30);
    expect(rollHit(blade, { defense: 0 }, { attack: 2, combatLevel: 5 }, r).dmg).toBe(Math.round(20 * (1 + 0.2 + 0.15)));
  });

  it('weapon speed gates, blade combo rhythm averages the family speed, unarmed and tools are weak', () => {
    const blade = W('copper_shortblade');
    expect(BLADE_COMBO.reduce((a, b) => a + b, 0) / 3).toBeCloseTo(1 / blade.speed, 5);
    expect(swingPeriod(W('rice_pounder'))).toBeCloseTo(1, 5);
    expect(swingPeriod(W('grass_hook'))).toBeCloseTo(1 / 2.8, 5);
    const fist = resolveWeapon(null);
    expect(fist.family).toBe('fist');
    expect(fist.damage).toEqual(COMBAT.unarmed.damage);
    const axe = resolveWeapon({ id: 'axe_worn', name: 'Axe', description: '', category: 'tool', price: 0, tool: { kind: 'axe', tier: 0, power: 2 } });
    expect(axe.family).toBe('tool');
    expect(axe.damage[1]).toBeLessThanOrEqual(5);
    expect(knockbackPx(W('stonebreaker_maul'), 0.5)).toBe(32);
    expect(playerMaxHealth(10)).toBe(150);
  });

  it('sector hit test respects arc and reach', () => {
    expect(sectorHits(0, 0, 0, Math.PI / 3, 30, 25, 0, 4)).toBe(true);
    expect(sectorHits(0, 0, 0, Math.PI / 3, 30, -25, 0, 4)).toBe(false);
    expect(sectorHits(0, 0, 0, Math.PI / 3, 30, 0, 40, 4)).toBe(false);
    expect(Math.abs(angDiff(Math.PI * 1.9, -Math.PI * 0.1))).toBeLessThan(1e-9);
  });
});
