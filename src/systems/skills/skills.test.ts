import { beforeAll, describe, expect, it } from 'vitest';
import { content } from '@/core/content';
import type { ItemDef } from '@/core/schema';
import skillDefs from '@/content/skills/skills';
import { createTestGame, type TestGame } from '@/kernel/testing';
import skills from './index';
import { saleMultiplier } from './effects';
import { canonSkill, levelForXp, parsePerk, progressOf, splitPerkText } from './logic';

const ITEMS: ItemDef[] = [
  { id: 'fiddlehead', name: 'Fiddlehead', description: '', category: 'forage', price: 20 },
  { id: 'radish', name: 'Radish', description: '', category: 'crop', price: 30 },
  { id: 'pickles', name: 'Pickles', description: '', category: 'artisan', price: 60 },
];

async function game(): Promise<TestGame> {
  const t = await createTestGame({ systems: [skills], items: ITEMS });
  return t;
}
const xp = (t: TestGame, player: string, skill: string, amount: number) => t.game.events.emit('skill:xp', { player, skill, amount });

beforeAll(() => { content.skills.define(skillDefs); });

describe('skill maths', () => {
  const curve = skillDefs[0]!.xp;
  it('levels follow the real SkillDef curve (crafting.md §9)', () => {
    expect(curve).toEqual([100, 380, 770, 1300, 2150, 3300, 4800, 6900, 10000, 15000]);
    expect(levelForXp(0, curve)).toBe(0);
    expect(levelForXp(99, curve)).toBe(0);
    expect(levelForXp(100, curve)).toBe(1);
    expect(levelForXp(379, curve)).toBe(1);
    expect(levelForXp(2150, curve)).toBe(5);
    expect(levelForXp(14999, curve)).toBe(9);
    expect(levelForXp(99999, curve)).toBe(10);
    const p = progressOf(500, curve);
    expect(p).toMatchObject({ level: 2, into: 120, need: 390, max: false });
    expect(progressOf(20000, curve).max).toBe(true);
  });
  it('aliases and perk ids', () => {
    expect(canonSkill('mining')).toBe('delving');
    expect(parsePerk('farming.10b')).toEqual({ skill: 'farming', level: 10, side: 'b' });
    expect(splitPerkText('Tiller — crops sell for 10% more.')).toEqual(['Tiller', 'Crops sell for 10% more.']);
  });
  it('every real skill offers two perks at 5 and 10', () => {
    for (const d of skillDefs) for (const l of [5, 10]) expect(d.levels.filter((x) => x.level === l && x.perk).length).toBe(2);
  });
});

describe('skills system', () => {
  it('applies skill:xp events, levels up, and resolves the skill condition', async () => {
    const t = await game();
    const api = t.game.systems.get('skills');
    xp(t, t.player.id, 'farming', 99);
    expect(api.level(t.player, 'farming')).toBe(0);
    xp(t, t.player.id, 'farming', 1);
    expect(api.level(t.player, 'farming')).toBe(1);
    expect(api.xp(t.player.id, 'farming')).toBe(100);
    xp(t, t.player.id, 'farming', 300);
    expect(api.level(t.player, 'farming')).toBe(2);
    expect(t.game.conditions.test({ skill: { id: 'farming', min: 2 } }, t.player)).toBe(true);
    expect(t.game.conditions.test({ skill: { id: 'farming', min: 3 } }, t.player)).toBe(false);
    expect(t.recorded('skill:level').length).toBe(0); // recording starts now; earlier level-ups already happened
    xp(t, t.player.id, 'farming', 400);
    expect(t.recorded('skill:level').at(-1)).toMatchObject({ skill: 'farming', level: 3, from: 2 });
  });

  it('treats mining as delving and ignores junk amounts / unknown skills', async () => {
    const t = await game();
    const api = t.game.systems.get('skills');
    xp(t, t.player.id, 'mining', 150);
    expect(api.level(t.player, 'delving')).toBe(1);
    expect(api.level(t.player, 'mining')).toBe(1);
    xp(t, t.player.id, 'delving', -50);
    xp(t, t.player.id, 'delving', Number.NaN);
    xp(t, t.player.id, 'basket_weaving', 500);
    expect(api.xp(t.player, 'delving')).toBe(150);
    expect(t.errors).toEqual([]);
  });

  it('gates perks: pending at 5, one choice per level, saved', async () => {
    const t = await createTestGame({ systems: [skills], items: ITEMS, saveSlot: true });
    const api = t.game.systems.get('skills');
    await expect(t.actAs(t.player.id, 'skills.choosePerk', { skill: 'farming', perk: 'farming.5a' })).rejects.toThrow();
    xp(t, t.player.id, 'farming', 2150);
    expect(api.level(t.player, 'farming')).toBe(5);
    expect(api.pendingPerks(t.player)).toEqual([{ skill: 'farming', level: 5 }]);
    await expect(t.actAs(t.player.id, 'skills.choosePerk', { skill: 'farming', perk: 'farming.10a' })).rejects.toThrow();
    await t.actAs(t.player.id, 'skills.choosePerk', { skill: 'farming', perk: 'farming.5b' });
    expect(api.hasPerk(t.player, 'farming.5b')).toBe(true);
    expect(api.pendingPerks(t.player)).toEqual([]);
    await expect(t.actAs(t.player.id, 'skills.choosePerk', { skill: 'farming', perk: 'farming.5a' })).rejects.toThrow();
    expect(api.hasPerk(t.player, 'farming.5a')).toBe(false);
    // straight to 10 in one award: both choices queue
    xp(t, t.player.id, 'fishing', 20000);
    expect(api.pendingPerks(t.player).map((p) => p.level)).toEqual([5, 10]);
    await t.saveAndReload();
    const api2 = t.game.systems.get('skills');
    expect(api2.hasPerk(t.player, 'farming.5b')).toBe(true);
    expect(api2.level(t.player, 'fishing')).toBe(10);
    expect(api2.pendingPerks(t.player).length).toBe(2);
  });

  it('keeps skills per player (two players)', async () => {
    const t = await game();
    const p2 = t.addPlayer('p2');
    const api = t.game.systems.get('skills');
    xp(t, 'p2', 'combat', 400);
    expect(api.level(p2, 'combat')).toBe(2);
    expect(api.level(t.player, 'combat')).toBe(0);
    xp(t, 'p2', 'combat', 2000);
    await expect(t.actAs(t.player.id, 'skills.choosePerk', { skill: 'combat', perk: 'combat.5a' })).rejects.toThrow();
    await t.actAs('p2', 'skills.choosePerk', { skill: 'combat', perk: 'combat.5a' });
    expect(api.hasPerk('p2', 'combat.5a')).toBe(true);
    expect(api.hasPerk(t.player, 'combat.5a')).toBe(false);
    expect(api.statBonus('p2', 'maxHealth')).toBe(10);
  });

  it('modifier registry: tool energy by level + focus buff, xp multipliers, custom contributors', async () => {
    const t = await game();
    const api = t.game.systems.get('skills');
    expect(api.modifier(t.player, 'energy.hoe')).toBe(1);
    expect(api.modifier(t.player, 'unknown.key')).toBe(1);
    expect(api.modifier(t.player, 'node.swings')).toBe(0);
    xp(t, t.player.id, 'farming', 15000);
    expect(api.modifier(t.player, 'energy.hoe')).toBeCloseTo(0.7);
    expect(api.modifier(t.player, 'energy.axe')).toBe(1);
    t.player.addBuff({ stat: 'focus', amount: 2, minutes: 60 }, 'tea');
    expect(api.modifier(t.player, 'energy.hoe')).toBeCloseTo(0.7 * 0.9);
    t.player.addBuff({ stat: 'farming', amount: 1, minutes: 60 }, 'soup');
    expect(api.effectiveLevel(t.player, 'farming')).toBe(11);
    expect(api.level(t.player, 'farming')).toBe(10);
    const off = api.addModifier('xp.fishing', () => 2);
    xp(t, t.player.id, 'fishing', 50);
    expect(api.xp(t.player, 'fishing')).toBe(100);
    off();
    xp(t, t.player.id, 'fishing', 50);
    expect(api.xp(t.player, 'fishing')).toBe(150);
    expect(api.modifier(t.player, 'friendship')).toBe(1);
    t.player.addBuff({ stat: 'calm', amount: 2, minutes: 60 }, 'tea');
    expect(api.modifier(t.player, 'friendship')).toBeCloseTo(1.2);
  });

  it('sale perks multiply only matching goods of the perk holder', () => {
    const has = (ids: string[]) => (id: string) => ids.includes(id);
    expect(saleMultiplier(has(['farming.5a']), ITEMS[1]!)).toBeCloseTo(1.1);
    expect(saleMultiplier(has(['farming.5a']), ITEMS[2]!)).toBe(1);
    expect(saleMultiplier(has(['farming.10a']), ITEMS[2]!)).toBeCloseTo(1.25);
  });

  it('Gatherer doubles forage through the event (luck saturates the roll)', async () => {
    const t = await game();
    const api = t.game.systems.get('skills');
    xp(t, t.player.id, 'foraging', 2150);
    await t.actAs(t.player.id, 'skills.choosePerk', { skill: 'foraging', perk: 'foraging.5a' });
    t.player.addBuff({ stat: 'luck', amount: 500, minutes: 60 }, 'test');
    expect(api.modifier(t.player, 'chance')).toBeGreaterThan(5);
    t.game.events.emit('forage:picked', { player: t.player.id, item: 'fiddlehead', mapId: 'farm' });
    expect(t.player.inventory.count('fiddlehead')).toBe(1);
  });

  it('regen buff restores energy every 10 minutes', async () => {
    const t = await game();
    t.player.useEnergy(50);
    const e0 = t.player.energy;
    t.player.addBuff({ stat: 'regen', amount: 2, minutes: 120 }, 'tisane');
    t.advanceMinutes(30);
    expect(t.player.energy).toBeGreaterThan(e0);
  });
});
