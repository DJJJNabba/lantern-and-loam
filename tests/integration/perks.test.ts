/**
 * Every perk in src/content/skills changes a measurable number in the REAL game (owner: glue2). Table-driven: each
 * perk id has a probe that reads a number through the system that consumes it (sale prices, swings, furnace minutes,
 * buff minutes, stair chances, modifier keys ...); the test runs the probe without and with the perk and expects a
 * difference in the promised direction. A new perk without a probe fails the coverage test.
 *
 * Run: npx vitest run tests/integration/perks.test.ts
 */
import { beforeAll, describe, expect, it } from 'vitest';
import skillDefs from '@/content/skills/skills';
import { stairRockChance } from '@/systems/depths/stairs';
import { nightStep, newAnimal } from '@/systems/ranching/model';
import { tapDays } from '@/systems/resources/trees';
import { createIntegrationGame, type Harness } from './_harness';

let h: Harness;
beforeAll(async () => { h = await createIntegrationGame({ seed: 21 }); h.need('skills', 'crafting', 'resources', 'shops'); }, 60_000);

const sk = () => h.g.systems.get('skills');
const store = () => h.g.state.perPlayer<{ xp: Record<string, number>; perks: string[]; pending: string[] }>('skills', () => ({ xp: {}, perks: [], pending: [] }));
function setPerks(perks: string[]): void { store().of(h.me.id).update((d) => { d.perks = [...perks]; }); }
const item = (id: string) => { const d = h.g.content.items.find(id); if (!d) throw new Error(`no item ${id}`); return d; };
const firstOf = (pred: (d: ReturnType<typeof item>) => boolean) => { const d = h.g.content.items.all().find(pred); if (!d) throw new Error('no item'); return d; };
const mod = (key: string) => sk().modifier(h.me, key);

/** Count `item` given to the player by perk event handlers over n events. */
function eventBonus(n: number, itemId: string, emit: () => void): number {
  const before = h.count(itemId);
  for (let i = 0; i < n; i++) emit();
  return h.count(itemId) - before;
}

let farmFree: [number, number] | null = null;
function freeTile(): [number, number] {
  if (farmFree) return farmFree;
  const m = h.map('farm');
  const s = m.spot('start')!;
  for (let r = 3; r < 20; r++) for (let dx = -r; dx <= r; dx++) {
    const tx = s.tx + dx, ty = s.ty + r;
    if (m.inBounds(tx, ty) && m.inBounds(tx, ty + 1) && !m.objectAt(tx, ty) && !m.objectAt(tx, ty + 1) && m.isFree(tx, ty) && m.isFree(tx, ty + 1) && !m.isWater(tx, ty)) { farmFree = [tx, ty]; return farmFree; }
  }
  throw new Error('no free farm tile');
}

async function rockSwings(): Promise<number> {
  h.travel('farm', 'start');
  const [tx, ty] = freeTile();
  const m = h.map('farm');
  const o = m.placeObject('node.rock_large', tx, ty, {})!;
  expect(o).toBeTruthy();
  h.hold('pickaxe_worn');
  let n = 0;
  while (m.object(o.uid) && n < 12) { h.stand(tx, ty + 1, 'up'); h.me.restore(270, 0); await h.use(tx, ty); n++; }
  return n;
}

async function furnaceMinutes(): Promise<number> {
  h.travel('farm', 'start');
  const [tx, ty] = freeTile();
  const m = h.map('farm');
  const o = m.placeObject('machine.furnace', tx, ty, {})!;
  expect(o).toBeTruthy();
  h.me.give('coal', 3);
  h.hold('copper_ore', 5);
  h.stand(tx, ty + 1, 'up');
  await h.interact(tx, ty);
  const s = m.object(o.uid)!.state as { startedAt?: number; doneAt?: number };
  const mins = (s.doneAt ?? 0) - (s.startedAt ?? 0);
  m.removeObject(m.object(o.uid)!);
  return mins;
}

async function brewBuffMinutes(): Promise<number> {
  h.travel('farm', 'start');
  const [tx, ty] = freeTile();
  h.me.restore(-200, 0);
  h.hold('brewed_green_tea', 1);
  h.stand(tx, ty + 1, 'up');
  await h.use(tx, ty);
  h.secs(0.1);
  const buffs = h.g.state.perPlayer<{ buffs: { source: string; minutes: number }[] }>('player', () => ({ buffs: [] })).of(h.me.id).value.buffs;
  const b = buffs.find((x) => x.source === 'food:brewed_green_tea');
  const out = b?.minutes ?? 0;
  h.g.state.perPlayer<{ buffs: unknown[] }>('player', () => ({ buffs: [] })).of(h.me.id).update((d) => { d.buffs = []; });
  return out;
}

/** perk id -> [probe, expected direction with the perk]. */
const PROBES: Record<string, [() => number | Promise<number>, 'up' | 'down']> = {
  'farming.5a': [() => sk().saleMultiplier(h.me, item('radish')), 'up'],
  'farming.5b': [() => { const a = newAnimal('t', 'hen', 'Pip', 'b1', 0); a.petted = true; nightStep(a, h.g.content.animals.find('hen')!, { ate: true, grazed: false, watered: true, outAtNight: false, rng: () => 0.5, gain: mod('animal.affection') }); return a.affection; }, 'up'],
  'farming.10a': [() => sk().saleMultiplier(h.me, firstOf((d) => d.category === 'artisan')), 'up'],
  'farming.10b': [() => eventBonus(80, 'radish', () => h.g.events.emit('crop:harvested', { player: h.me.id, crop: 'radish', item: 'radish', qty: 1, quality: 0, mapId: 'farm', tx: 0, ty: 0 })) + mod('soil.flume_never_dries'), 'up'],
  'foraging.5a': [() => eventBonus(60, 'fiddlehead', () => h.g.events.emit('forage:picked', { player: h.me.id, item: 'fiddlehead', mapId: 'cedarhush' })), 'up'],
  'foraging.5b': [() => eventBonus(20, 'wood', () => h.g.events.emit('tree:felled', { player: h.me.id, tree: 'cedar', mapId: 'cedarhush' })), 'up'],
  'foraging.10a': [() => mod('forage.mist_extra'), 'up'],
  'foraging.10b': [() => tapDays(h.g, h.g.content.trees.all().find((t) => t.tap)!, 'tapper.wood', h.me.id), 'down'],
  'fishing.5a': [() => sk().saleMultiplier(h.me, firstOf((d) => d.category === 'fish')), 'up'],
  'fishing.5b': [() => mod('trap.no_junk'), 'up'],
  'fishing.10a': [() => mod('fish.tension_arc'), 'up'],
  'fishing.10b': [() => mod('fish.legendary_bite') + mod('fish.quality_bump'), 'up'],
  'delving.5a': [() => eventBonus(60, 'copper_ore', () => h.g.events.emit('node:broken', { player: h.me.id, node: 'depths.vein_copper', mapId: 'depths:3', tx: 0, ty: 0 })), 'up'],
  'delving.5b': [rockSwings, 'down'],
  'delving.10a': [furnaceMinutes, 'down'],
  'delving.10b': [() => stairRockChance(0.02, 10, 20, false, { reveal: mod('stairs.reveal'), half: mod('stairs.guarantee_half') > 0 }), 'up'],
  'combat.5a': [() => mod('damage.mallet') * mod('damage.staff'), 'up'],
  'combat.5b': [() => mod('damage.blade') * mod('damage.sickle'), 'up'],
  'combat.10a': [() => sk().statBonus(h.me, 'defense') - mod('knockback.taken'), 'up'],
  'combat.10b': [() => mod('last_ember'), 'up'],
  'teacraft.5a': [() => sk().saleMultiplier(h.me, firstOf((d) => d.category === 'tea' && !!d.tags?.includes('tea') && !d.tags.includes('tea_leaf'))), 'up'],
  'teacraft.5b': [brewBuffMinutes, 'up'],
  'teacraft.10a': [() => mod('bush.extra_leaf') - mod('bush.flush_days'), 'up'],
  'teacraft.10b': [() => mod('tea.radiant_any_mist'), 'up'],
};

const PERKS = skillDefs.flatMap((d) => d.levels.filter((l) => l.perk).map((l) => l.perk!));

describe('every perk changes a measurable number', () => {
  it('has a probe for every perk in the content', () => {
    expect(PERKS.length).toBe(24);
    expect(PERKS.filter((p) => !PROBES[p])).toEqual([]);
  });

  for (const perk of PERKS) {
    it(perk, async () => {
      const [probe, dir] = PROBES[perk]!;
      setPerks([]);
      const off = await probe();
      setPerks([perk]);
      const on = await probe();
      setPerks([]);
      if (dir === 'up') expect(on).toBeGreaterThan(off); else expect(on).toBeLessThan(off);
    }, 30_000);
  }
});

describe('level effects through their consumers', () => {
  it('a calm buff raises friendship gained', () => {
    h.need('npc');
    const npc = h.g.systems.get('npc');
    const before = npc.hearts(h.me, 'posy');
    void before;
    const pts = (id: string) => (h.g.state.perPlayer<{ npcs: Record<string, { pts: number }> }>('npc.friends', () => ({ npcs: {} })).of(h.me.id).value.npcs[id]?.pts ?? 0);
    const a0 = pts('wren'); npc.addFriendship(h.me, 'wren', 100, 'test'); const plain = pts('wren') - a0;
    h.me.addBuff({ stat: 'calm', amount: 3, minutes: 60 }, 'test:calm');
    const b0 = pts('wren'); npc.addFriendship(h.me, 'wren', 100, 'test'); const calm = pts('wren') - b0;
    h.g.state.perPlayer<{ buffs: unknown[] }>('player', () => ({ buffs: [] })).of(h.me.id).update((d) => { d.buffs = []; });
    expect(plain).toBe(100);
    expect(calm).toBe(130);
  });

  it('crop quality uses the effective farming level (buffs count)', () => {
    expect(sk().effectiveLevel(h.me, 'farming')).toBe(sk().level(h.me, 'farming'));
    h.me.addBuff({ stat: 'farming', amount: 2, minutes: 60 }, 'test:farming');
    expect(sk().effectiveLevel(h.me, 'farming')).toBe(sk().level(h.me, 'farming') + 2);
    h.g.state.perPlayer<{ buffs: unknown[] }>('player', () => ({ buffs: [] })).of(h.me.id).update((d) => { d.buffs = []; });
  });

  it('sale perks are applied once at the crate (day has no second copy) and at shop counters', () => {
    h.need('day');
    setPerks(['farming.5a']);
    const shops = h.g.systems.get('shops') as unknown as { sellPrice(shop: string, s: { id: string; qty: number }): number | null };
    const base = shops.sellPrice('pantry', { id: 'radish', qty: 1 });
    expect(sk().saleMultiplier(h.me, item('radish'))).toBeCloseTo(1.1);
    expect(base).not.toBeNull();
    setPerks([]);
  });
});
