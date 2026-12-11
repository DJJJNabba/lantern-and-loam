import { beforeAll, describe, expect, it } from 'vitest';
import { content } from '@/core/content';
import { defineSystem } from '@/core/game';
import type { ItemDef } from '@/core/schema';
import relics, { ARCHIVE_SETS } from '@/content/items/depths_relics';
import minerals from '@/content/items/depths_minerals';
import { createTestGame, type TestGame } from '@/kernel/testing';
import almanac from './index';
import { ARCHIVE_REWARDS, GOODS_PAGES, MILESTONE_REWARDS } from './data';
import { bestiaryTier, completion, newMilestones, pageItems, pageOf } from './logic';

const CROPS: ItemDef[] = ['radish', 'cabbage', 'turnip', 'melon'].map((id) => ({ id, name: id, description: '', category: 'crop', price: 30 }));
const OTHER: ItemDef[] = [
  { id: 'loach', name: 'Loach', description: '', category: 'fish', price: 20 },
  { id: 'fiddlehead', name: 'Fiddlehead', description: '', category: 'forage', price: 20 },
  { id: 'rice_bowl', name: 'Rice Bowl', description: '', category: 'cooked', price: 90, tags: ['dish'] },
  { id: 'old_boot', name: 'Old Boot', description: '', category: 'misc', price: 1, tags: ['junk'] },
  { id: 'loam_fertilizer', name: 'Loam', description: '', category: 'fertilizer', price: 5 },
  { id: 'charm_ninefold_knot', name: 'Ninefold Knot', description: '', category: 'gear', price: 1200 },
  { id: 'tea_silvertip_seeds', name: 'Silvertip', description: '', category: 'seed', price: 100 },
];
const ITEMS = [...CROPS, ...OTHER, ...(relics as ItemDef[]), ...(minerals as ItemDef[])];

/** A tiny stand-in for the quests system: records sendMail calls. */
function fakeQuests(sent: string[]) {
  return defineSystem({ id: 'quests', init: () => ({ state: () => 'not_started' as const, start() {}, sendMail(id: string) { sent.push(id); } }) as never });
}

async function game(sent: string[] = []): Promise<TestGame> {
  return createTestGame({ systems: [almanac, fakeQuests(sent)], items: ITEMS, players: true });
}

beforeAll(() => {
  content.lore.define([
    { id: 'lore_a', title: 'A Song', kind: 'song', text: 'la' },
    { id: 'archivist_on_the_hollen_name', title: 'On the Name', kind: 'book', text: 'Hollen.' },
  ]);
  content.monsters.define([{ id: 'mossling', name: 'Mossling', hp: 10, damage: 2, speed: 20, xp: 3, ai: 'wander', drops: [] }]);
});

describe('almanac logic', () => {
  it('sorts items onto pages and computes completion', () => {
    expect(pageOf(CROPS[0])).toBe('crops');
    expect(pageOf(OTHER[3])).toBeNull(); // junk
    expect(pageOf(OTHER[4])).toBeNull(); // fertilizer: not collectable
    expect(pageOf(relics[0] as ItemDef)).toBe('relics');
    expect(pageItems(ITEMS, 'crops')).toEqual(['radish', 'cabbage', 'turnip', 'melon']);
    expect(completion(['a', 'b', 'c'], (id) => id !== 'c')).toEqual({ found: 2, total: 3, pct: 66 });
    expect(newMilestones(51, (t) => t === 25)).toEqual([50]);
    expect([0, 1, 9, 10, 50].map(bestiaryTier)).toEqual([0, 1, 1, 2, 3]);
    expect(GOODS_PAGES.map((p) => p.id)).toEqual(['crops', 'forage', 'fish', 'artisan', 'dishes', 'minerals', 'relics']);
  });
});

describe('almanac system', () => {
  it('discovers from every event type', async () => {
    const t = await game();
    const api = t.game.systems.get('almanac');
    const ev = t.game.events;
    const me = t.player.id;
    t.player.give('radish', 3);
    expect(api.has('item', 'radish')).toBe(true);
    expect(api.count('item', 'radish')).toBe(3);
    ev.emit('crop:harvested', { player: me, crop: 'radish', item: 'radish', qty: 3, quality: 0, mapId: 'farm', tx: 0, ty: 0 });
    expect(api.record(me, 'crops')).toBe(3);
    ev.emit('fish:caught', { player: me, fish: 'loach', size: 12.5, quality: 0, mapId: 'farm', legendary: false });
    ev.emit('fish:caught', { player: me, fish: 'loach', size: 18, quality: 0, mapId: 'paddies', legendary: false });
    ev.emit('fish:caught', { player: me, fish: 'loach', size: 9, quality: 0, mapId: 'paddies', legendary: false });
    expect(api.count('fish', 'loach')).toBe(3);
    expect(api.has('item', 'loach')).toBe(true);
    const fishRec = (t.game.state.shared('almanac', () => ({})) as unknown as { value: { fish: Record<string, { max: number; map: string }> } }).value.fish.loach;
    expect(fishRec).toMatchObject({ max: 18, map: 'farm' });
    ev.emit('forage:picked', { player: me, item: 'fiddlehead', mapId: 'cedarhush' });
    expect(api.has('item', 'fiddlehead')).toBe(true);
    expect(api.record(me, 'forage')).toBe(1);
    ev.emit('item:crafted', { player: me, item: 'rice_bowl', qty: 2, recipe: 'rice_bowl', kind: 'cook' });
    expect(api.count('dish', 'rice_bowl')).toBe(2);
    expect(api.has('item', 'rice_bowl')).toBe(true);
    ev.emit('monster:slain', { player: me, monster: 'mossling', mapId: 'depths:1' });
    expect(api.count('monster', 'mossling')).toBe(1);
    ev.emit('lore:found', { player: me, lore: 'lore_a' });
    ev.emit('lore:found', { player: me, lore: 'nonexistent' });
    expect(api.has('lore', 'lore_a')).toBe(true);
    expect(api.has('lore', 'nonexistent')).toBe(false);
    ev.emit('npc:gifted', { player: me, npc: 'wren', item: 'radish', taste: 'like' });
    expect(api.record(me, 'gifts')).toBe(1);
    ev.emit('critter:caught', { player: me, item: 'fiddlehead', mapId: 'farm' });
    expect(api.record(me, 'critters')).toBe(1);
    ev.emit('floor:reached', { player: me, floor: 7 });
    expect(api.record(me, 'deepest')).toBe(7);
    api.discover(me, 'item', 'old_boot');
    expect(api.has('item', 'old_boot')).toBe(false); // junk is not collectable
    expect(t.errors).toEqual([]);
  });

  it('pays each milestone once, by mail', async () => {
    const sent: string[] = [];
    const t = await game(sent);
    const api = t.game.systems.get('almanac');
    t.player.give('radish', 1);
    expect(api.completion('crops').pct).toBe(25);
    expect(sent).toEqual(['almanac.milestone.crops.25']);
    t.player.give('radish', 5);
    expect(sent.length).toBe(1);
    t.player.give('cabbage', 1);
    t.player.give('turnip', 1);
    expect(sent).toEqual(['almanac.milestone.crops.25', 'almanac.milestone.crops.50', 'almanac.milestone.crops.75']);
    t.player.give('melon', 1);
    expect(sent.at(-1)).toBe('almanac.milestone.crops.100');
    const mail = t.game.content.mail.find('almanac.milestone.crops.25');
    expect(mail?.attachments?.length).toBeGreaterThan(0);
    await t.saveAndReload();
    t.player.give('radish', 1);
    expect(sent.length).toBe(4);
  });

  it('Archive: two players, no double donation or reward; flags; conditions', async () => {
    const t = await game();
    const p2 = t.addPlayer('p2');
    const api = t.game.systems.get('almanac');
    const relic = 'relic_wick_trimmer';
    t.player.give(relic, 1);
    p2.give(relic, 1);
    const money0 = t.game.wallet.money;
    const slot1 = t.player.inventory.slots.findIndex((s) => s?.id === relic);
    const res = await t.actAs<{ item: string }>(t.player.id, 'archive.donate', { slot: slot1 });
    expect(res.item).toBe(relic);
    expect(api.isDonated(relic)).toBe(true);
    expect(t.game.flags.has(`archive.donated.${relic}`)).toBe(true);
    expect(t.player.inventory.count(relic)).toBe(0);
    expect(t.game.wallet.money).toBe(money0 + 100); // first donation ever
    const slot2 = p2.inventory.slots.findIndex((s) => s?.id === relic);
    await expect(t.actAs('p2', 'archive.donate', { slot: slot2 })).rejects.toThrow();
    expect(p2.inventory.count(relic)).toBe(1);
    expect(t.game.wallet.money).toBe(money0 + 100);
    await expect(t.actAs('p2', 'archive.donate', { slot: 30 })).rejects.toThrow();
    p2.give('radish', 1);
    await expect(t.actAs('p2', 'archive.donate', { slot: p2.inventory.slots.findIndex((s) => s?.id === 'radish') })).rejects.toThrow();
    expect(t.game.conditions.test({ custom: { id: 'archive.count_at_least', args: 1 } }, t.player)).toBe(true);
    expect(t.game.conditions.test({ custom: { id: 'archive.count_at_least', args: 2 } }, t.player)).toBe(false);
    expect(api.archiveProgress().donated).toBe(1);
  });

  it('Archive: completing a set pays its reward once and sets the flag', async () => {
    const t = await game();
    const p2 = t.addPlayer('p2');
    const api = t.game.systems.get('almanac');
    const set = ARCHIVE_SETS.find((s) => s.id === 'votives')!;
    const ids = relics.filter((d) => d.tags?.includes(`archive.set.${set.id}`)).map((d) => d.id);
    expect(ids.length).toBe(9);
    for (const [i, id] of ids.entries()) {
      const who = i % 2 ? p2 : t.player;
      who.give(id, 1);
      const slot = who.inventory.slots.findIndex((s) => s?.id === id);
      await t.actAs(who.id, 'archive.donate', { slot });
    }
    const prog = api.archiveProgress().sets.find((s) => s.id === 'votives')!;
    expect(prog).toMatchObject({ have: 9, total: 9, done: true });
    expect(t.game.flags.has('archive.set.votives')).toBe(true);
    // the reward (the Ninefold Knot) goes to whoever completed the set: the 9th relic was the local player's
    expect(t.player.inventory.count('charm_ninefold_knot') + p2.inventory.count('charm_ninefold_knot')).toBe(1);
  });
});

describe('reward tables', () => {
  it('only names items that exist (or have an existing fallback)', async () => {
    const mods = import.meta.glob('/src/content/items/*.ts', { eager: true }) as Record<string, { default: ItemDef[] | ItemDef }>;
    const ids = new Set<string>();
    for (const m of Object.values(mods)) for (const d of [m.default].flat()) if (d?.id) ids.add(d.id);
    for (const [page, tiers] of Object.entries(MILESTONE_REWARDS)) {
      for (const rs of Object.values(tiers)) for (const r of rs) if (r.type === 'item') expect(ids.has(r.id), `${page}: ${r.id}`).toBe(true);
    }
    for (const [set, r] of Object.entries(ARCHIVE_REWARDS)) {
      if (r.item) expect(r.item.some(([id]) => ids.has(id)), `${set} item`).toBe(true);
    }
  });
});
