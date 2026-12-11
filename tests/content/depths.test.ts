import { describe, expect, it } from 'vitest';
import type { ItemDef, MonsterDef, NodeDef, BiomeDef } from '@/core/schema';
import biomes from '@/content/biomes/depths';
import { CHEST_TABLES, STAIR_RULES, WAYPOINT_RULES } from '@/content/biomes/_loot';
import nodes from '@/content/nodes/depths';
import nodeObjects from '@/content/objects/depths_nodes';
import features from '@/content/objects/depths_features';
import upper from '@/content/monsters/depths_upper';
import lower from '@/content/monsters/depths_lower';
import bosses, { BOSS_SCRIPTS } from '@/content/monsters/depths_bosses';
import { COMBAT, damageTaken, expectedDps } from '@/content/monsters/_combat';
import minerals, { GEODE_TABLES, SMELTING } from '@/content/items/depths_minerals';
import relics, { ARCHIVE_SETS } from '@/content/items/depths_relics';
import parts from '@/content/items/depths_parts';
import weapons from '@/content/items/depths_weapons';
import gear, { GEAR_EFFECTS } from '@/content/items/depths_gear';
import tools, { TIERED_TOOLS, TOOL_TIERS, TOOL_UPGRADES } from '@/content/items/tools';

/** Ids owned by the wild_* data agent that Depths tables may reference. */
const EXTERNAL = ['wood', 'hardwood', 'stone', 'fiber', 'clay', 'bamboo', 'resin', 'coal'];

const items: ItemDef[] = [...minerals, ...relics, ...parts, ...weapons, ...gear, ...tools];
const itemIds = new Set(items.map((i) => i.id));
const known = (id: string) => itemIds.has(id) || EXTERNAL.includes(id);
const monsters: MonsterDef[] = [...upper, ...lower, ...bosses];
const regulars = monsters.filter((m) => !m.boss);

const overlaps = (b: BiomeDef, s: { biome?: string[]; floors?: [number, number] }) => {
  if (s.biome && !s.biome.includes(b.id)) return false;
  if (!s.floors) return !!s.biome;
  return s.floors[0] <= b.floors[1] && s.floors[1] >= b.floors[0];
};

describe('depths items', () => {
  it('ids are unique snake_case and descriptions are single sentences', () => {
    expect(itemIds.size).toBe(items.length);
    for (const i of items) {
      expect(i.id).toMatch(/^[a-z][a-z0-9_]*$/);
      expect(i.description.length).toBeGreaterThan(20);
      expect(i.description.trim().endsWith('.')).toBe(true);
      expect(i.description.slice(0, -1)).not.toMatch(/\.\s/);
    }
  });

  it('defines the canonical metal and special-stone ids', () => {
    for (const m of ['copper', 'iron', 'silver', 'gold', 'moonsteel']) {
      expect(itemIds.has(`${m}_ore`)).toBe(true);
      expect(itemIds.has(`${m}_bar`)).toBe(true);
    }
    expect(itemIds.has('mistglass')).toBe(true);
    expect(itemIds.has('embershard')).toBe(true);
    expect(EXTERNAL.some((e) => itemIds.has(e))).toBe(false);
  });

  it('has 16 gems/minerals, 30 relics in 6 sets, 24 weapons, 10/8/14 gear', () => {
    const gm = minerals.filter((i) => i.tags?.includes('archive.minerals'));
    expect(gm.length).toBe(16);
    expect(relics.length).toBe(30);
    expect(relics.every((r) => r.category === 'artifact')).toBe(true);
    const sets = new Set(relics.map((r) => r.tags!.find((t) => t.startsWith('archive.set.'))));
    expect([...sets].sort()).toEqual(ARCHIVE_SETS.map((s) => `archive.set.${s.id}`).sort());
    expect(weapons.length).toBe(24);
    for (const t of ['blade', 'staff', 'sickle', 'mallet']) expect(weapons.filter((w) => w.weapon!.type === t).length).toBe(6);
    expect(gear.filter((g) => g.gear!.slot === 'hat').length).toBe(10);
    expect(gear.filter((g) => g.gear!.slot === 'boots').length).toBe(8);
    expect(gear.filter((g) => g.gear!.slot === 'charm').length).toBe(14);
  });

  it('every named gear effect is documented', () => {
    for (const g of gear) if (g.gear!.effect) expect(GEAR_EFFECTS[g.gear!.effect], g.id).toBeTruthy();
  });

  it('geode, smelting, chest tables reference known items', () => {
    for (const [egg, rolls] of Object.entries(GEODE_TABLES)) {
      expect(itemIds.has(egg)).toBe(true);
      for (const r of rolls) expect(known(r.item), `${egg} -> ${r.item}`).toBe(true);
    }
    for (const s of SMELTING) expect(itemIds.has(s.ore) && itemIds.has(s.bar)).toBe(true);
    for (const b of biomes) {
      expect(CHEST_TABLES[b.id], b.id).toBeTruthy();
      for (const e of CHEST_TABLES[b.id]!.entries) expect(known(e.item), `${b.id} chest -> ${e.item}`).toBe(true);
    }
  });

  it('every relic and every drop-obtained weapon/gear can actually be found', () => {
    const sources = new Set<string>();
    for (const n of nodes) n.drops.forEach((d) => sources.add(d.item));
    for (const m of monsters) m.drops.forEach((d) => sources.add(d.item));
    for (const t of Object.values(GEODE_TABLES)) t.forEach((r) => sources.add(r.item));
    for (const t of Object.values(CHEST_TABLES)) t.entries.forEach((r) => sources.add(r.item));
    for (const r of relics) expect(sources.has(r.id), r.id).toBe(true);
    for (const w of [...weapons, ...gear]) {
      if (w.tags!.some((t) => t === 'obtain.drop' || t === 'obtain.boss' || t === 'obtain.chest')) expect(sources.has(w.id), w.id).toBe(true);
    }
  });
});

describe('tools', () => {
  it('has all five tiers for each tiered tool, with rising tier numbers', () => {
    for (const t of TIERED_TOOLS) {
      TOOL_TIERS.forEach((tier, n) => {
        const it = tools.find((x) => x.id === `${t}_${tier}`);
        expect(it, `${t}_${tier}`).toBeTruthy();
        expect(it!.tool!.tier).toBe(n);
        expect(it!.tool!.kind).toBe(t);
      });
    }
    for (const id of ['shears', 'milk_pail', 'bug_net', 'hand_lantern']) expect(tools.some((x) => x.id === id)).toBe(true);
    expect(TOOL_UPGRADES.map((u) => u.to)).toEqual(['copper', 'iron', 'silver', 'moonsteel']);
    for (const u of TOOL_UPGRADES) for (const b of u.bars) expect(itemIds.has(b.id)).toBe(true);
  });
});

describe('biomes and floors', () => {
  it('six biomes cover floors 1-60 contiguously', () => {
    expect(biomes.length).toBe(6);
    const sorted = [...biomes].sort((a, b) => a.floors[0] - b.floors[0]);
    let next = 1;
    for (const b of sorted) {
      expect(b.floors[0]).toBe(next);
      next = b.floors[1] + 1;
    }
    expect(next).toBe(61);
  });

  it('every floor has monsters and rocks; every biome has >=4 regulars and >=4 node types and a boss', () => {
    for (const b of biomes) {
      const ms = regulars.filter((m) => m.spawn?.some((s) => s.biome?.includes(b.id) && overlaps(b, s)));
      expect(ms.length, b.id).toBeGreaterThanOrEqual(4);
      expect(new Set(ms.map((m) => m.ai)).size, `${b.id} archetypes`).toBeGreaterThanOrEqual(4);
      const ns = nodes.filter((n) => n.spawn?.some((s) => overlaps(b, s)));
      expect(ns.length, b.id).toBeGreaterThanOrEqual(4);
      expect(bosses.filter((m) => m.spawn?.some((s) => s.floors?.[0] === b.floors[1])).length, b.id).toBe(1);
    }
    for (let f = 1; f <= 60; f++) {
      const b = biomes.find((x) => f >= x.floors[0] && f <= x.floors[1])!;
      const inFloor = (s: { biome?: string[]; floors?: [number, number] }) =>
        (!s.biome || s.biome.includes(b.id)) && (!s.floors || (f >= s.floors[0] && f <= s.floors[1]));
      expect(regulars.some((m) => m.spawn?.some(inFloor)), `monsters on ${f}`).toBe(true);
      expect(nodes.some((n) => n.id.startsWith('depths.rock_') && n.spawn?.some(inFloor)), `rocks on ${f}`).toBe(true);
    }
    expect(WAYPOINT_RULES.floors.every((f) => f % 5 === 0)).toBe(true);
    expect(STAIR_RULES.bossFloorsEvery).toBe(10);
  });

  it('monster and node drops reference known items; node objects mirror nodes', () => {
    for (const m of monsters) for (const d of m.drops) expect(known(d.item), `${m.id} -> ${d.item}`).toBe(true);
    for (const n of nodes as NodeDef[]) for (const d of n.drops) expect(known(d.item), `${n.id} -> ${d.item}`).toBe(true);
    expect(nodeObjects.map((o) => o.id).sort()).toEqual(nodes.map((n) => n.id).sort());
    expect(nodeObjects.every((o) => o.behavior === 'node')).toBe(true);
    const fid = features.map((f) => f.id);
    for (const id of ['depths.stairs_down', 'depths.ladder_up', 'depths.waypoint', 'depths.vault_lantern', 'depths.chest',
      'depths.steam_vent', 'depths.cave_pool']) expect(fid).toContain(id);
    for (const b of biomes) {
      for (const h of String(b.gen?.hazards ?? '').split(',').filter(Boolean)) expect(fid, `${b.id} hazard`).toContain(h);
    }
  });
});

describe('monsters and combat', () => {
  it('24 regulars + 6 bosses with scripts, unique ids, telegraphs above the floor', () => {
    expect(regulars.length).toBe(24);
    expect(bosses.length).toBe(6);
    expect(new Set(monsters.map((m) => m.id)).size).toBe(30);
    for (const m of regulars) {
      expect(m.lore, m.id).toBeTruthy();
      expect(Number(m.aiProps?.telegraph), m.id).toBeGreaterThanOrEqual(COMBAT.minTelegraph);
    }
    for (const b of bosses) {
      const s = BOSS_SCRIPTS[String(b.aiProps?.script)];
      expect(s, b.id).toBeTruthy();
      for (const a of s!.attacks) expect(a.windup).toBeGreaterThanOrEqual(COMBAT.minTelegraph);
      for (const add of s!.adds ?? []) expect(regulars.some((m) => m.id === add)).toBe(true);
    }
  });

  it('expected weapon kills a biome regular in 0.7-6 s and nothing one-shots a geared player', () => {
    const expected: Record<string, [string, number]> = {
      root_cellars: ['copper_shortblade', 0], drip_galleries: ['iron_hewing_blade', 2], lantern_vaults: ['vault_sword', 4],
      mistglass_seams: ['fogpiercer_staff', 6], ember_roots: ['seamcutter', 8], sleeping_deep: ['moonsteel_longblade', 10],
    };
    for (const b of biomes) {
      const [wid, pdef] = expected[b.id]!;
      const w = weapons.find((x) => x.id === wid)!.weapon!;
      const hp = 100 + 5 * Math.round((b.floors[0] - 1) / 6);
      for (const m of regulars.filter((x) => x.spawn?.some((s) => s.biome?.includes(b.id)))) {
        const ttk = m.hp / expectedDps(w, m.defense ?? 0);
        expect(ttk, `${m.id} with ${wid}`).toBeGreaterThan(0.6);
        expect(ttk, `${m.id} with ${wid}`).toBeLessThan(6);
        expect(damageTaken(m.damage, pdef), m.id).toBeLessThan(hp / 3);
      }
    }
  });
});
