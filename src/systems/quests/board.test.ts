import { describe, expect, it } from 'vitest';
import { content } from '@/core/content';
import { Registry } from '@/core/registry';
import type { CropDef } from '@/core/schema/farm';
import type { ItemDef } from '@/core/schema/item';
import type { FishDef, ForageDef, MonsterDef } from '@/core/schema/life';
import type { NpcDef } from '@/core/schema/npc';
import type { RecipeDef } from '@/core/schema/craft';
import type { FestivalDef } from '@/core/schema/story';
import { createTestGame } from '@/kernel/testing';
import { candidates, generateRequests, noteQuest, notices, seeded } from './board';
import quests, { questsRuntime } from './index';

const item = (id: string, category: ItemDef['category'], price: number): ItemDef => ({ id, name: id.replace(/_/g, ' '), description: '', category, price });
const items: ItemDef[] = [
  item('b_radish', 'crop', 40), item('b_radish_seeds', 'seed', 10), item('b_squash', 'crop', 60), item('b_squash_seeds', 'seed', 20),
  item('b_melon', 'crop', 900), item('b_melon_seeds', 'seed', 100), item('b_leek', 'forage', 20), item('b_glowcap', 'forage', 60),
  item('b_perch', 'fish', 30), item('b_storm_eel', 'fish', 90), item('b_king', 'fish', 900), item('b_copper', 'ore', 15), item('b_soup', 'cooked', 80),
];
const crops: CropDef[] = [
  { id: 'b_radish', name: 'r', seed: 'b_radish_seeds', produce: 'b_radish', seasons: ['spring'], stages: [1], kind: 'field', water: 'daily', harvest: 'hand', xp: 1 },
  { id: 'b_squash', name: 's', seed: 'b_squash_seeds', produce: 'b_squash', seasons: ['autumn'], stages: [1], kind: 'field', water: 'daily', harvest: 'hand', xp: 1 },
  { id: 'b_melon', name: 'm', seed: 'b_melon_seeds', produce: 'b_melon', seasons: ['spring'], stages: [1], kind: 'field', water: 'daily', harvest: 'hand', xp: 1 },
];
const forage: ForageDef[] = [
  { id: 'b_leek', item: 'b_leek', where: ['forest'], seasons: ['spring'], weight: 1 },
  { id: 'b_glowcap', item: 'b_glowcap', where: ['spirit_glade'], seasons: ['spring'], weight: 1 },
];
const fish: FishDef[] = [
  { id: 'b_perch', waters: ['lake'], seasons: 'all', weight: 1, difficulty: 20, pattern: 'steady', size: [1, 2], xp: 1 },
  { id: 'b_storm_eel', waters: ['river'], seasons: 'all', weather: ['storm'], weight: 1, difficulty: 30, pattern: 'steady', size: [1, 2], xp: 1 },
  { id: 'b_king', waters: ['river'], seasons: 'all', weight: 1, difficulty: 95, legendary: true, pattern: 'steady', size: [1, 2], xp: 1 },
];
const monsters: MonsterDef[] = [
  { id: 'b_moss', name: 'Moss', hp: 20, damage: 1, speed: 1, xp: 1, ai: 'wander', drops: [], spawn: [{ biome: ['root_cellars'], weight: 1 }] },
  { id: 'b_deep', name: 'Deep', hp: 90, damage: 1, speed: 1, xp: 1, ai: 'wander', drops: [], spawn: [{ biome: ['sleeping_deep'], floors: [55, 60], weight: 1 }] },
];
const recipes: RecipeDef[] = [{ id: 'b_soup', kind: 'cook', output: { id: 'b_soup' }, inputs: [], unlock: { default: true } }];
const npcs: NpcDef[] = ['wren', 'hale', 'odessa', 'posy', 'kesh'].map((id, i) => ({ id, name: id, role: '', age: 'adult', birthday: { season: 'spring', day: 2 + i * 6 }, home: { map: 'x', spot: 'y' }, bio: '' }));
const festivals: FestivalDef[] = [{ id: 'b_fest', name: 'First Flush', season: 'spring', day: 13, hours: [540, 1200], map: 'kettlewick', description: 'Tea.' }];

function reg<T extends { id: string }>(name: string, defs: T[]): Registry<T> { const r = new Registry<T>(name); r.define(defs); return r; }
const C = {
  items: reg('items', items), crops: reg('crops', crops), forage: reg('forage', forage), fish: reg('fish', fish),
  recipes: reg('recipes', recipes), monsters: reg('monsters', monsters), npcs: reg('npcs', npcs), festivals: reg('festivals', festivals),
};

describe('request generation', () => {
  it('is deterministic per day and varies across days', () => {
    const a = generateRequests(C, { season: 'spring', dayIndex: 4, deepest: 0, rand: seeded(99) });
    const b = generateRequests(C, { season: 'spring', dayIndex: 4, deepest: 0, rand: seeded(99) });
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThanOrEqual(1);
    expect(a.length).toBeLessThanOrEqual(3);
    const many = new Set(Array.from({ length: 12 }, (_, d) => JSON.stringify(generateRequests(C, { season: 'spring', dayIndex: d, deepest: 0, rand: seeded(1000 + d) }))));
    expect(many.size).toBeGreaterThan(3);
  });

  it('only asks for things obtainable this season', () => {
    const spring = candidates(C, { season: 'spring', deepest: 0 }).map((c) => `${c.kind}:${c.item ?? c.monster}`);
    expect(spring).toEqual(expect.arrayContaining(['bring:b_radish', 'bring:b_leek', 'bring:b_perch', 'catch:b_perch', 'bring:b_soup']));
    expect(spring).not.toContain('bring:b_squash');     // autumn crop
    expect(spring).not.toContain('bring:b_melon');      // too valuable for a request
    expect(spring).not.toContain('bring:b_glowcap');    // only in the hidden glade
    expect(spring).not.toContain('bring:b_storm_eel');  // weather-only
    expect(spring).not.toContain('bring:b_king');       // legendary
    expect(spring.some((s) => s.startsWith('slay:') || s.includes('b_copper'))).toBe(false); // nobody went down yet
    const delved = candidates(C, { season: 'autumn', deepest: 3 }).map((c) => `${c.kind}:${c.item ?? c.monster}`);
    expect(delved).toEqual(expect.arrayContaining(['bring:b_squash', 'bring:b_copper', 'slay:b_moss']));
    expect(delved).not.toContain('slay:b_deep');
    for (let d = 0; d < 30; d++) {
      for (const n of generateRequests(C, { season: 'autumn', dayIndex: d, deepest: 3, rand: seeded(d) })) {
        expect(n.reward).toBeGreaterThan(0);
        if (n.item) expect(delved).toContain(`${n.kind}:${n.item}`);
        expect(noteQuest(n).days).toBe(2);
      }
    }
  });

  it('pins festivals within three days and birthdays this week', () => {
    const p = notices(C, 'spring', 11);
    expect(p.find((x) => x.kind === 'festival')?.title).toBe('First Flush');
    expect(notices(C, 'spring', 5).some((x) => x.kind === 'festival')).toBe(false);
    expect(p.filter((x) => x.kind === 'birthday').map((x) => x.npc)).toEqual(['odessa']); // week of day 11 = days 8..14, Hale's (8) passed
  });
});

describe('notice board in game', () => {
  it('posts daily, accepting makes a shared 2-day request', async () => {
    const warn = console.warn; console.warn = () => {};
    content.items.define(items); content.crops.define(crops); content.forage.define(forage); content.fish.define(fish); content.npcs.define(npcs);
    console.warn = warn;
    const t = await createTestGame({ systems: [quests], items, seed: 3 });
    const rt = questsRuntime(t.game)!;
    const day0 = rt.board.store.value;
    expect(day0.day).toBe(t.game.clock.dayIndex);
    expect(day0.notes.length).toBeGreaterThan(0);
    const note = day0.notes[0]!;
    const p2 = t.addPlayer('p2');
    const qid = await t.actAs<string>('p2', 'board.accept', { id: note.id });
    expect(rt.engine.state(qid)).toBe('active');
    expect(rt.engine.def(qid)?.kind).toBe('request');
    expect(rt.board.store.value.notes[0]!.taken).toBe('p2');
    await expect(rt.board.accept({ id: note.id })).rejects.toThrow(/already/i);
    // deliver a bring request as the OTHER player: progress is shared
    if (note.kind === 'bring') {
      t.player.give(note.item!, note.qty);
      t.player.setHotbar(0);
      expect(t.game.systems.get('quests').tryDeliver(t.player, note.giver)).toBe(true);
      expect(rt.engine.state(qid)).toBe('done');
    }
    void p2;
    await t.endDay();
    expect(rt.board.store.value.day).toBe(t.game.clock.dayIndex);
  });
});
