/** Sanity tests for the farm & economy data (owner: farmdata). Run: npx vitest run tests/content/farm.test.ts */
import { describe, expect, it } from 'vitest';
import type { ItemDef } from '@/core/schema';
import { ALL_CROP_ROWS, ANNUAL_ROWS, BERRY_ROWS, TEA_ROWS, daysToFirst, produceId, seedId } from '@/content/crops/_data';
import { ALL_MACHINES } from '@/content/machines/_data';
import annualCrops from '@/content/crops/annual';
import perennialCrops from '@/content/crops/perennial';
import fruitTrees from '@/content/trees/fruit';
import animals from '@/content/animals/livestock';
import buildings from '@/content/buildings/farm';
import teaMachines from '@/content/machines/tea';
import artisanMachines from '@/content/machines/artisan';
import machineObjects from '@/content/objects/farm_machines';
import equipmentObjects from '@/content/objects/farm_equipment';
import cropItems from '@/content/items/farm_crops';
import teaItems from '@/content/items/farm_tea';
import artisanItems from '@/content/items/farm_artisan';
import animalItems from '@/content/items/farm_animal';
import treeItems from '@/content/items/farm_trees';
import supplyItems from '@/content/items/farm_supplies';
import machineItems from '@/content/items/farm_machines';

const MINE: ItemDef[] = [...cropItems, ...teaItems, ...artisanItems, ...animalItems, ...treeItems, ...supplyItems, ...machineItems];
const items = new Map(MINE.map((i) => [i.id, i]));
/** Canonical ids owned by other data agents (wilddata, depthsdata) that farm data may reference. */
const EXTERNAL = new Set([
  'wood', 'hardwood', 'stone', 'fiber', 'clay', 'bamboo', 'resin', 'coal',
  'copper_ore', 'iron_ore', 'silver_ore', 'gold_ore', 'moonsteel_ore',
  'copper_bar', 'iron_bar', 'silver_bar', 'gold_bar', 'moonsteel_bar',
]);
const resolves = (id: string | undefined): boolean => !!id && (items.has(id) || EXTERNAL.has(id));
const allTags = new Set(MINE.flatMap((i) => i.tags ?? []));
const SEASONS = ['spring', 'summer', 'autumn', 'winter'];

describe('farm items', () => {
  it('have unique ids', () => {
    const seen = new Set<string>();
    const dupes = MINE.map((i) => i.id).filter((id) => (seen.has(id) ? true : (seen.add(id), false)));
    expect(dupes).toEqual([]);
  });

  it('are well formed: snake_case id, one-sentence description, price, tags', () => {
    for (const i of MINE) {
      expect(i.id, i.id).toMatch(/^[a-z][a-z0-9_]*$/);
      expect(i.description.length, i.id).toBeGreaterThan(20);
      expect(i.description.trim().endsWith('.'), `${i.id} description ends with '.'`).toBe(true);
      expect(i.description.split(/[.!?]\s+[A-Z]/).length, `${i.id} has one sentence`).toBe(1);
      expect(i.price, i.id).toBeGreaterThanOrEqual(0);
      expect(Array.isArray(i.tags) && i.tags.length > 0, `${i.id} has tags`).toBe(true);
    }
  });

  it('flavored items have a {0} pattern', () => {
    for (const i of MINE.filter((x) => x.flavored)) expect(i.flavored!.name, i.id).toContain('{0}');
  });
});

describe('crops', () => {
  it('has ~40 annual crops, 6 tea cultivars and berry bushes', () => {
    expect(ANNUAL_ROWS.length).toBeGreaterThanOrEqual(40);
    expect(TEA_ROWS.length).toBe(6);
    expect(BERRY_ROWS.length).toBeGreaterThanOrEqual(3);
    expect(annualCrops.length + perennialCrops.length).toBe(ALL_CROP_ROWS.length);
  });

  it('every crop has its seed and produce item, and the seed plants it', () => {
    for (const c of [...annualCrops, ...perennialCrops]) {
      const seed = items.get(c.seed);
      expect(seed, `${c.id} seed ${c.seed}`).toBeDefined();
      expect(seed!.plants).toBe(c.id);
      expect(seed!.category).toBe('seed');
      expect(c.seed).toBe(`${c.id}_seeds`);
      const produce = items.get(c.produce);
      expect(produce, `${c.id} produce ${c.produce}`).toBeDefined();
      expect(produce!.quality, `${c.produce} graded`).toBe(true);
    }
  });

  it('stage arrays are sane and the crop can ripen inside its seasons', () => {
    for (const r of ALL_CROP_ROWS) {
      expect(r.stages.length, r.id).toBeGreaterThanOrEqual(3);
      for (const d of r.stages) expect(Number.isInteger(d) && d > 0, `${r.id} stage ${d}`).toBe(true);
      if (r.regrow != null) expect(r.regrow, r.id).toBeGreaterThan(0);
      if (r.yield) expect(r.yield.min, r.id).toBeLessThanOrEqual(r.yield.max);
      for (const s of r.seasons) expect(SEASONS).toContain(s);
      if (r.seasons.length && r.kind !== 'bush') {
        expect(daysToFirst(r), `${r.id} ripens within ${r.seasons.length} season(s)`).toBeLessThanOrEqual(r.seasons.length * 28 - 1);
      }
      if (r.seasons.length === 0) expect(r.cropTags, `${r.id} season-less must be glasshouse_only`).toContain('glasshouse_only');
      expect(seedId(r)).toBe(`${r.id}_seeds`);
      expect(items.has(produceId(r))).toBe(true);
    }
  });

  it('seed sell price never exceeds 40% of one produce (no seed-sorter money loop)', () => {
    for (const r of ALL_CROP_ROWS) expect(items.get(seedId(r))!.price, r.id).toBeLessThanOrEqual(Math.max(1, Math.floor(r.sell * 0.4)));
  });

  it('tea cultivars are bushes producing tea_leaf grades', () => {
    for (const r of TEA_ROWS) {
      expect(r.kind).toBe('bush');
      expect(items.get(produceId(r))!.tags).toContain('tea_leaf');
      expect(r.mist ?? 0).toBeGreaterThan(0);
    }
  });
});

describe('machines', () => {
  const defs = [...teaMachines, ...artisanMachines];

  it('MachineDef, ObjectDef and placing item line up', () => {
    expect(defs.length).toBe(ALL_MACHINES.length);
    const objs = new Map(machineObjects.map((o) => [o.id, o]));
    for (const m of defs) {
      expect(m.id).toMatch(/^machine\.[a-z_]+$/);
      const o = objs.get(m.id);
      expect(o, m.id).toBeDefined();
      expect(o!.behavior).toBe('machine');
      const it = items.get(o!.item!);
      expect(it, `${m.id} item`).toBeDefined();
      expect(it!.category).toBe('craftable');
      expect(it!.places).toBe(m.id);
    }
  });

  it('every process input, extra, fuel and output resolves', () => {
    for (const m of defs) {
      if (m.fuel) expect(resolves(m.fuel.id), `${m.id} fuel`).toBe(true);
      for (const p of m.processes) {
        if (p.input.id) expect(resolves(p.input.id), `${m.id} input ${p.input.id}`).toBe(true);
        else expect(allTags.has(p.input.tag!), `${m.id} input tag ${p.input.tag}`).toBe(true);
        for (const e of p.extra ?? []) expect(resolves(e.id), `${m.id} extra ${e.id}`).toBe(true);
        expect(resolves(p.output.id), `${m.id} output ${p.output.id}`).toBe(true);
        if (p.output.flavor) expect(items.get(p.output.id)?.flavored, `${p.output.id} is flavored`).toBeDefined();
        expect(p.minutes).toBeGreaterThan(0);
        expect(p.input.qty).toBeGreaterThan(0);
      }
    }
  });

  it('oxidation basket processes share one input and differ in time', () => {
    const b = defs.find((m) => m.id === 'machine.oxidation_basket')!;
    expect(new Set(b.processes.map((p) => p.input.id)).size).toBe(1);
    expect(new Set(b.processes.map((p) => p.minutes)).size).toBe(b.processes.length);
  });

  it('bee hive producer references real items', () => {
    const o = machineObjects.find((x) => x.id === 'machine.bee_hive')!;
    const prod = (o.props as { producer: { item: string; fallback: string; special: Record<string, string> } }).producer;
    expect(resolves(prod.item) && resolves(prod.fallback)).toBe(true);
    for (const v of Object.values(prod.special)) expect(resolves(v), v).toBe(true);
  });
});

describe('trees, animals, equipment, buildings', () => {
  it('fruit trees have saplings and fruit', () => {
    expect(fruitTrees.length).toBe(6);
    for (const t of fruitTrees) {
      expect(items.get(t.sapling!)?.category, t.id).toBe('sapling');
      expect(items.has(t.fruit!.item), t.id).toBe(true);
      for (const d of [...t.drops, ...(t.shake ?? [])]) expect(resolves(d.item), d.item).toBe(true);
    }
  });

  it('eight animals with products, deluxe products and feed', () => {
    expect(animals.length).toBe(8);
    for (const a of animals) {
      expect(items.has(a.product), a.id).toBe(true);
      expect(items.has(a.deluxeProduct!), a.id).toBe(true);
      expect(items.get(a.feed)?.category, a.id).toBe('feed');
    }
  });

  it('equipment objects are placed by their items', () => {
    for (const o of equipmentObjects) expect(items.get(o.item!)?.places, o.id).toBe(o.id);
  });

  it('building costs resolve and upgrades chain', () => {
    const ids = new Set(buildings.map((b) => b.id));
    for (const b of buildings) {
      for (const c of b.cost.items) expect(resolves(c.id), `${b.id} cost ${c.id}`).toBe(true);
      if (b.upgradesFrom) expect(ids.has(b.upgradesFrom), b.id).toBe(true);
    }
  });
});
