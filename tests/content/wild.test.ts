import { describe, expect, it } from 'vitest';
import type { Drop, FishDef, ItemDef } from '@/core/schema';
import type { Season } from '@/core/types';
import fish from '@/content/fish/roster';
import { JUNK_TABLE, TRAP_TABLE } from '@/content/fish/_tables';
import forage from '@/content/forage/wild';
import trees from '@/content/trees/wild';
import nodes from '@/content/nodes/wild';
import nodeObjects from '@/content/objects/wild_nodes';
import forageObjects from '@/content/objects/wild_forage';
import fishItems from '@/content/items/wild_fish';
import gearItems from '@/content/items/wild_fishing';
import forageItems from '@/content/items/wild_forage';
import treeItems from '@/content/items/wild_trees';
import resourceItems from '@/content/items/wild_resources';
import critterItems, { CRITTER_SPAWNS } from '@/content/items/wild_critters';

const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter'];
const CANONICAL = ['wood', 'hardwood', 'stone', 'fiber', 'clay', 'bamboo', 'resin', 'coal', 'sap', 'reed', 'moss'];
const PATTERNS = ['steady', 'darter', 'diver', 'leaper', 'bulldog', 'phantom'];
const WATERS = ['river', 'lake', 'pond', 'spring', 'paddy', 'cave', 'tarn_deep'];
const REGIONS = ['farm', 'village', 'forest', 'lake', 'springs', 'ruins', 'pass', 'grove', 'pasture', 'paddies', 'spirit_glade'];

const allItems: ItemDef[] = [...fishItems, ...gearItems, ...forageItems, ...treeItems, ...resourceItems, ...critterItems];
const byId = new Map(allItems.map((i) => [i.id, i]));
const seasonsOf = (f: FishDef): Season[] => (f.seasons === 'all' ? SEASONS : f.seasons);

describe('wild items', () => {
  it('have unique snake_case ids', () => {
    expect(byId.size).toBe(allItems.length);
    for (const i of allItems) expect(i.id).toMatch(/^[a-z][a-z0-9_]*$/);
  });
  it('defines every canonical resource', () => {
    for (const id of CANONICAL) expect(byId.get(id)?.category, id).toBe('resource');
  });
  it('descriptions are one sentence', () => {
    for (const i of allItems) {
      expect(i.description.length, i.id).toBeGreaterThan(20);
      expect(i.description, i.id).toMatch(/[.!]$/);
      expect(i.description.slice(0, -1), i.id).not.toMatch(/[.!?] [A-Z]/);
      expect(i.price, i.id).toBeGreaterThanOrEqual(0);
    }
  });
  it('bait and tackle carry effects', () => {
    for (const i of gearItems) expect(i.effect?.id, i.id).toMatch(/^(bait|tackle)\./);
  });
  it('has 16 critters with spawns', () => {
    expect(critterItems).toHaveLength(16);
    for (const c of critterItems) expect(c.tags).toContain('bug');
    expect(CRITTER_SPAWNS.map((s) => s.item).sort()).toEqual(critterItems.map((c) => c.id).sort());
    for (const s of SEASONS) expect(CRITTER_SPAWNS.filter((c) => c.seasons.includes(s)).length, s).toBeGreaterThanOrEqual(3);
  });
});

describe('fish', () => {
  it('has 48 fish, 5 legendary, 6 cave', () => {
    expect(fish).toHaveLength(48);
    expect(fish.filter((f) => f.legendary)).toHaveLength(5);
    expect(fish.filter((f) => f.waters.includes('cave'))).toHaveLength(6);
    expect(TRAP_TABLE).toHaveLength(8);
    expect(JUNK_TABLE.length).toBeGreaterThanOrEqual(5);
  });
  it('every FishDef has a matching fish item', () => {
    for (const f of fish) {
      const it = byId.get(f.id);
      expect(it?.category, f.id).toBe('fish');
      expect(it?.quality, f.id).toBe(true);
      expect(it?.tags, f.id).toContain('fish');
      for (const w of f.waters) expect(it?.tags, f.id).toContain(`water.${w}`);
    }
  });
  it('has sane numbers, windows and waters', () => {
    for (const f of fish) {
      expect(PATTERNS, f.id).toContain(f.pattern);
      expect(f.difficulty).toBeGreaterThanOrEqual(1);
      expect(f.difficulty).toBeLessThanOrEqual(100);
      expect(f.weight).toBeGreaterThan(0);
      expect(f.size[0]).toBeLessThan(f.size[1]);
      expect(f.xp).toBeGreaterThan(0);
      for (const w of f.waters) expect(WATERS, f.id).toContain(w);
      for (const s of seasonsOf(f)) expect(SEASONS).toContain(s);
      for (const [a, b] of f.time ?? []) {
        expect(a, f.id).toBeGreaterThanOrEqual(360);
        expect(b, f.id).toBeLessThanOrEqual(1560);
        expect(a, f.id).toBeLessThan(b);
      }
    }
  });
  it('legendaries: one per season plus one of the deep, all with lore', () => {
    const leg = fish.filter((f) => f.legendary);
    for (const s of SEASONS) expect(leg.some((f) => f.seasons !== 'all' && f.seasons.includes(s)), s).toBe(true);
    expect(leg.some((f) => f.waters.includes('tarn_deep'))).toBe(true);
    for (const f of leg) expect(byId.get(f.id)?.lore, f.id).toBeTruthy();
  });
  it('every season has >= 8 ordinary river+lake fish', () => {
    for (const s of SEASONS) {
      const n = fish.filter((f) => !f.legendary && !f.weather && seasonsOf(f).includes(s)
        && f.waters.some((w) => w === 'river' || w === 'lake')).length;
      expect(n, s).toBeGreaterThanOrEqual(8);
    }
  });
  it('covers mist, storm, snow and night fish', () => {
    expect(fish.some((f) => f.weather?.length === 1 && f.weather[0] === 'mist')).toBe(true);
    expect(fish.some((f) => f.weather?.length === 1 && f.weather[0] === 'storm')).toBe(true);
    expect(fish.some((f) => f.weather?.includes('snow'))).toBe(true);
    expect(fish.filter((f) => f.time?.every(([a]) => a >= 1200)).length).toBeGreaterThanOrEqual(4);
  });
  it('trap and junk rows have items', () => {
    for (const r of [...TRAP_TABLE, ...JUNK_TABLE]) expect(byId.has(r.id), r.id).toBe(true);
  });
});

describe('forage', () => {
  it('every rule points at one of our items and valid places/seasons', () => {
    const ids = new Set<string>();
    for (const f of forage) {
      expect(ids.has(f.id), f.id).toBe(false);
      ids.add(f.id);
      expect(byId.has(f.item), f.id).toBe(true);
      expect(f.id === f.item || f.id.startsWith(`${f.item}@`), f.id).toBe(true);
      for (const w of f.where) expect(REGIONS, f.id).toContain(w);
      for (const s of f.seasons) expect(SEASONS).toContain(s);
      expect(f.weight).toBeGreaterThan(0);
      if (f.object) expect(forageObjects.some((o) => o.id === f.object), f.id).toBe(true);
    }
  });
  it('has 30+ distinct forage items and >= 6 per season', () => {
    expect(new Set(forage.map((f) => f.item)).size).toBeGreaterThanOrEqual(30);
    for (const s of SEASONS) {
      expect(new Set(forage.filter((f) => f.seasons.includes(s)).map((f) => f.item)).size, s).toBeGreaterThanOrEqual(6);
    }
  });
  it('every region gets something', () => {
    for (const r of REGIONS) expect(forage.some((f) => f.where.includes(r)), r).toBe(true);
  });
  it('mist-only dewcap and mistmote lichen exist', () => {
    for (const id of ['dewcap', 'mistmote_lichen']) {
      expect(forage.some((f) => f.item === id && f.when && 'weather' in f.when && f.when.weather === 'mist'), id).toBe(true);
    }
  });
});

describe('trees and nodes', () => {
  const checkDrops = (owner: string, drops: Drop[] | undefined) => {
    for (const d of drops ?? []) {
      expect(byId.has(d.item), `${owner} -> ${d.item}`).toBe(true);
      if (d.chance !== undefined) expect(d.chance).toBeGreaterThan(0);
      if (d.chance !== undefined) expect(d.chance).toBeLessThanOrEqual(1);
    }
  };
  it('tree drops, taps, shakes and saplings reference our items', () => {
    expect(trees.map((t) => t.id).sort()).toEqual(['bamboo', 'birch', 'cedar', 'chestnut', 'goldfan', 'maple', 'mistblossom', 'pine']);
    for (const t of trees) {
      checkDrops(t.id, t.drops);
      checkDrops(t.id, t.shake);
      if (t.tap) expect(byId.has(t.tap.item), t.id).toBe(true);
      if (t.sapling) expect(byId.has(t.sapling), t.id).toBe(true);
      expect(t.stages.length).toBeGreaterThan(0);
      expect(t.hp).toBeGreaterThan(0);
    }
  });
  it('node drops reference our items and every node has an object', () => {
    for (const n of nodes) {
      checkDrops(n.id, n.drops);
      expect(n.id).toMatch(/^node\.[a-z_]+$/);
      const o = nodeObjects.find((x) => x.id === n.id);
      expect(o?.behavior, n.id).toBe('node');
    }
  });
});
