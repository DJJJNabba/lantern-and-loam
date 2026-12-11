import { beforeAll, describe, expect, it } from 'vitest';
import { content } from '@/core/content';
import type { ItemDef } from '@/core/schema/item';
import type { MailDef, QuestDef } from '@/core/schema/story';
import type { NpcDef } from '@/core/schema/npc';
import { defineSystem } from '@/core/game';
import { createTestGame, type TestGame } from '@/kernel/testing';
import quests, { questsRuntime } from './index';

const items: ItemDef[] = [
  { id: 't_radish', name: 'Radish', description: '', category: 'crop', price: 40, tags: ['vegetable'] },
  { id: 't_leek', name: 'Leek', description: '', category: 'forage', price: 20 },
  { id: 't_hoe', name: 'Hoe', description: '', category: 'tool', price: 0, stack: 1 },
  { id: 't_seed', name: 'Seed', description: '', category: 'seed', price: 5 },
];
const npc = (id: string): NpcDef => ({ id, name: id[0]!.toUpperCase() + id.slice(1), role: '', age: 'adult', birthday: { season: 'spring', day: 3 }, home: { map: 'x', spot: 'y' }, bio: '' });

const Q = (q: Partial<QuestDef> & { id: string; objectives: QuestDef['objectives'] }): QuestDef =>
  ({ title: q.id, kind: 'side', description: 'd', rewards: [], ...q });

const testQuests: QuestDef[] = [
  Q({ id: 'tq_ship', objectives: [{ type: 'ship', item: 't_radish', qty: 3 }] }),
  Q({ id: 'tq_ship_tag', objectives: [{ type: 'ship', tag: 'vegetable', qty: 2 }] }),
  Q({ id: 'tq_talk', objectives: [{ type: 'talk', npc: 'posy' }] }),
  Q({ id: 'tq_slay', objectives: [{ type: 'slay', monster: 'mossling', qty: 2 }] }),
  Q({ id: 'tq_craft', objectives: [{ type: 'craft', item: 'lamp', qty: 2 }] }),
  Q({ id: 'tq_catch', objectives: [{ type: 'catch', fish: 'perch', qty: 1 }] }),
  Q({ id: 'tq_event', objectives: [{ type: 'event', event: 'crop:harvested', match: { crop: 'radish' }, qty: 2, text: 'h' }] }),
  Q({ id: 'tq_flag', objectives: [{ type: 'flag', flag: 'tq.lantern', text: 'f' }] }),
  Q({ id: 'tq_collect', objectives: [{ type: 'collect', item: 't_leek', qty: 4 }] }),
  Q({ id: 'tq_reach', objectives: [{ type: 'reach', map: 'kettlewick' }] }),
  Q({ id: 'tq_deliver', giver: 'odessa', objectives: [{ type: 'deliver', item: 't_leek', qty: 3, to: 'odessa' }], rewards: [{ type: 'money', amount: 77 }] }),
  Q({ id: 'tq_deliver_gated', objectives: [{ type: 'talk', npc: 'hale' }, { type: 'deliver', item: 't_leek', qty: 1, to: 'hale' }] }),
  Q({ id: 'tq_chain_a', objectives: [{ type: 'talk', npc: 'wren' }], next: ['tq_chain_b'] }),
  Q({ id: 'tq_chain_b', objectives: [{ type: 'talk', npc: 'tobin' }] }),
  Q({ id: 'tq_auto', start: { flag: 'tq.go' }, objectives: [{ type: 'talk', npc: 'kesh' }] }),
  Q({ id: 'tq_timed', kind: 'request', giver: 'odessa', days: 2, objectives: [{ type: 'talk', npc: 'nobody' }] }),
  Q({ id: 'tq_rewards', objectives: [{ type: 'talk', npc: 'lune' }], rewards: [
    { type: 'money', amount: 120 }, { type: 'item', id: 't_radish', qty: 5 }, { type: 'friendship', npc: 'lune', points: 100 },
    { type: 'recipe', id: 'tea_cake' }, { type: 'flag', flag: 'tq.rewarded' }, { type: 'xp', skill: 'farming', amount: 9 }, { type: 'mail', id: 'tm_reward' },
  ] }),
  Q({ id: 'tq_overflow', objectives: [{ type: 'talk', npc: 'maren' }], rewards: [{ type: 'item', id: 't_hoe', qty: 3 }] }),
  Q({ id: 'tq_coop', kind: 'main', objectives: [{ type: 'event', event: 'crop:harvested', qty: 4, text: 'harvest' }], rewards: [{ type: 'item', id: 't_seed', qty: 2 }] }),
];

const testMail: MailDef[] = [
  { id: 'tm_day1', from: 'nessa', subject: 's', body: 'b', when: { year: 1 } },
  { id: 'tm_flag', from: 'posy', subject: 's', body: 'b', when: { flag: 'tm.go' }, attachments: [{ type: 'item', id: 't_seed', qty: 4 }, { type: 'money', amount: 30 }] },
  { id: 'tm_reward', from: 'Someone', subject: 's', body: 'b' },
  { id: 'tm_broadcast', from: 'oriel', subject: 's', body: 'b' },
];

/** Stub npc + crafting systems recording calls. */
const calls: { friendship: [string, string, number][]; learned: [string, string][] } = { friendship: [], learned: [] };
const npcStub = defineSystem({ id: 'npc', init: () => ({
  hearts: () => 0, addFriendship: (p: { id: string } | string, n: string, pts: number) => { calls.friendship.push([typeof p === 'string' ? p : p.id, n, pts]); },
  status: () => 'stranger' as const, entity: () => undefined, whereIs: () => null, isAt: () => false, hold: () => {}, release: () => {},
}) });
const craftStub = defineSystem({ id: 'crafting', init: () => ({
  knows: () => false, learn: (p: { id: string } | string, r: string) => { calls.learned.push([typeof p === 'string' ? p : p.id, r]); }, openStation: () => {},
}) });

beforeAll(() => {
  const warn = console.warn; console.warn = () => {};
  content.quests.define(testQuests);
  content.mail.define(testMail);
  content.npcs.define(['posy', 'odessa', 'hale', 'wren', 'tobin', 'kesh', 'lune', 'maren', 'nessa', 'oriel'].map(npc));
  console.warn = warn;
});

async function game(): Promise<TestGame> {
  return createTestGame({ systems: [quests, npcStub, craftStub], items, seed: 7 });
}
const api = (t: TestGame) => t.game.systems.get('quests');

describe('objectives advance from standard events', () => {
  it('ship (id and tag), talk, slay, craft, catch, generic event', async () => {
    const t = await game();
    const q = api(t);
    const completed = t.record('quest:completed');
    for (const id of ['tq_ship', 'tq_ship_tag', 'tq_talk', 'tq_slay', 'tq_craft', 'tq_catch', 'tq_event']) q.start(id);
    const ev = t.game.events;
    ev.emit('item:shipped', { item: 't_radish', qty: 2, quality: 0, value: 80 });
    expect(q.progress('tq_ship')[0]).toEqual({ value: 2, total: 3 });
    expect(q.state('tq_ship_tag')).toBe('done'); // 2 vegetables
    ev.emit('item:shipped', { item: 't_leek', qty: 5, quality: 0, value: 80 });
    expect(q.progress('tq_ship')[0]!.value).toBe(2);
    ev.emit('item:shipped', { item: 't_radish', qty: 5, quality: 0, value: 80 });
    expect(q.state('tq_ship')).toBe('done');

    ev.emit('npc:talked', { player: t.player.id, npc: 'wren' });
    expect(q.state('tq_talk')).toBe('active');
    ev.emit('npc:talked', { player: t.player.id, npc: 'posy' });
    expect(q.state('tq_talk')).toBe('done');

    ev.emit('monster:slain', { player: t.player.id, monster: 'drip_bat', mapId: 'd' });
    ev.emit('monster:slain', { player: t.player.id, monster: 'mossling', mapId: 'd' });
    expect(q.progress('tq_slay')[0]!.value).toBe(1);
    ev.emit('monster:slain', { player: t.player.id, monster: 'mossling', mapId: 'd' });
    expect(q.state('tq_slay')).toBe('done');

    ev.emit('item:crafted', { player: t.player.id, item: 'lamp', qty: 2, recipe: 'lamp', kind: 'craft' });
    expect(q.state('tq_craft')).toBe('done');
    ev.emit('fish:caught', { player: t.player.id, fish: 'perch', size: 10, quality: 0, mapId: 'm', legendary: false });
    expect(q.state('tq_catch')).toBe('done');

    const h = { player: t.player.id, crop: 'radish', item: 'radish', qty: 1, quality: 0, mapId: 'farm', tx: 0, ty: 0 };
    ev.emit('crop:harvested', { ...h, crop: 'turnip' });
    ev.emit('crop:harvested', h);
    expect(q.progress('tq_event')[0]!.value).toBe(1);
    ev.emit('crop:harvested', h);
    expect(q.state('tq_event')).toBe('done');
    expect(completed.map((e) => e.quest)).toContain('tq_event');
    expect(t.errors).toEqual([]);
  });

  it('flag, collect and reach are live', async () => {
    const t = await game();
    const q = api(t);
    q.start('tq_flag'); q.start('tq_collect'); q.start('tq_reach');
    t.game.flags.set('tq.lantern');
    t.run(1);
    expect(q.state('tq_flag')).toBe('done');
    t.player.give('t_leek', 3);
    expect(q.progress('tq_collect')[0]!.value).toBe(3);
    t.player.give('t_leek', 1);
    expect(q.state('tq_collect')).toBe('done');
    expect(q.state('tq_reach')).toBe('active');
    t.player.setMap('kettlewick');
    t.run(1);
    expect(q.state('tq_reach')).toBe('done');
  });

  it('deliver takes the held stack and is not offered before other objectives are done', async () => {
    const t = await game();
    const q = api(t);
    q.start('tq_deliver'); q.start('tq_deliver_gated');
    t.player.give('t_leek', 5);
    t.player.setHotbar(0);
    expect(q.wantsItem('odessa', 't_leek')).toBe(true);
    expect(q.wantsItem('odessa', 't_radish')).toBe(false);
    expect(q.wantsItem('hale', 't_leek')).toBe(false); // must talk to Hale first
    const before = t.game.wallet.money;
    expect(q.tryDeliver(t.player, 'odessa')).toBe(true);
    expect(q.state('tq_deliver')).toBe('done');
    expect(t.player.inventory.count('t_leek')).toBe(2);
    expect(t.game.wallet.money).toBe(before + 77);
    expect(q.tryDeliver(t.player, 'odessa')).toBe(false); // nothing wanted any more -> npc may gift
    t.game.events.emit('npc:talked', { player: t.player.id, npc: 'hale' });
    expect(q.wantsItem('hale', 't_leek')).toBe(true);
    expect(q.tryDeliver(t.player, 'hale')).toBe(true);
    expect(q.state('tq_deliver_gated')).toBe('done');
  });
});

describe('lifecycle', () => {
  it('chains via next, auto-starts on conditions, resolves the quest condition', async () => {
    const t = await game();
    const q = api(t);
    const started = t.record('quest:started');
    q.start('tq_chain_a');
    t.game.events.emit('npc:talked', { player: t.player.id, npc: 'wren' });
    expect(q.state('tq_chain_a')).toBe('done');
    expect(q.state('tq_chain_b')).toBe('active');
    expect(t.game.conditions.test({ quest: { id: 'tq_chain_a', state: 'done' } })).toBe(true);
    expect(q.state('tq_auto')).toBe('not_started');
    t.game.flags.set('tq.go');
    expect(q.state('tq_auto')).toBe('active');
    expect(started.map((e) => e.quest)).toEqual(expect.arrayContaining(['tq_chain_b', 'tq_auto']));
  });

  it('timed requests expire kindly after their days', async () => {
    const t = await game();
    const q = api(t);
    const expired = t.record('quest:expired');
    q.start('tq_timed');
    await t.endDay();
    expect(q.state('tq_timed')).toBe('active');
    await t.endDay();
    expect(q.state('tq_timed')).toBe('not_started');
    expect(t.player.notifications.some((n) => /no harm done/i.test(n.text))).toBe(true);
    expect(expired.map((e) => e.quest)).toContain('tq_timed');
  });

  it('survives save and reload', async () => {
    const t = await createTestGame({ systems: [quests, npcStub, craftStub], items, seed: 7, saveSlot: true });
    api(t).start('tq_ship');
    t.game.events.emit('item:shipped', { item: 't_radish', qty: 1, quality: 0, value: 40 });
    await t.saveAndReload();
    expect(api(t).progress('tq_ship')[0]!.value).toBe(1);
  });
});

describe('rewards', () => {
  it('grants every reward type', async () => {
    calls.friendship.length = 0; calls.learned.length = 0;
    const t = await game();
    const q = api(t);
    const xp = t.record('skill:xp');
    const money = t.game.wallet.money;
    q.start('tq_rewards');
    t.game.events.emit('npc:talked', { player: t.player.id, npc: 'lune' });
    expect(q.state('tq_rewards')).toBe('done');
    expect(t.game.wallet.money).toBe(money + 120);
    expect(t.player.inventory.count('t_radish')).toBe(5);
    expect(calls.friendship).toContainEqual([t.player.id, 'lune', 100]);
    expect(calls.learned).toContainEqual([t.player.id, 'tea_cake']);
    expect(t.game.flags.has('tq.rewarded')).toBe(true);
    expect(xp).toContainEqual(expect.objectContaining({ player: t.player.id, skill: 'farming', amount: 9 }));
    await t.endDay();
    const rt = questsRuntime(t.game)!;
    expect(rt.mail.box.local.value.inbox.map((m) => m.id)).toContain('tm_reward');
  });

  it('mails item overflow to the completing player', async () => {
    const t = await game();
    const q = api(t);
    for (let i = 0; i < 35; i++) t.player.inventory.set(i, { id: 't_hoe', qty: 1 });
    q.start('tq_overflow');
    t.game.events.emit('npc:talked', { player: t.player.id, npc: 'maren' });
    expect(q.state('tq_overflow')).toBe('done');
    expect(t.player.inventory.count('t_hoe')).toBe(36);
    const rt = questsRuntime(t.game)!;
    const parcel = rt.mail.box.local.value.inbox.find((m) => m.custom);
    expect(parcel?.custom?.attachments).toEqual([{ type: 'item', id: 't_hoe', qty: 2 }]);
    expect(t.player.dropped).toEqual([]);
  });
});

describe('mail', () => {
  it('delivers MailDefs the first morning their condition holds, once per player', async () => {
    const t = await game();
    const rt = questsRuntime(t.game)!;
    const ids = () => rt.mail.box.local.value.inbox.map((m) => m.id);
    expect(ids()).toContain('tm_day1');
    t.game.flags.set('tm.go');
    expect(ids()).not.toContain('tm_flag'); // waits for the morning
    await t.endDay();
    expect(ids().filter((i) => i === 'tm_flag')).toHaveLength(1);
    await t.endDay();
    expect(ids().filter((i) => i === 'tm_flag' || i === 'tm_day1')).toHaveLength(2);
    // a second player joining later gets their own copies
    const p2 = t.addPlayer('p2');
    await t.endDay();
    expect(rt.mail.box.of(p2).value.inbox.map((m) => m.id)).toEqual(expect.arrayContaining(['tm_day1', 'tm_flag']));
  });

  it('read + take attachments through actions (ctx.player)', async () => {
    const t = await game();
    const rt = questsRuntime(t.game)!;
    t.game.flags.set('tm.go');
    await t.endDay();
    const entry = rt.mail.box.local.value.inbox.find((m) => m.id === 'tm_flag')!;
    const reads = t.record('mail:read');
    await rt.mail.read({ key: entry.key });
    expect(reads).toEqual([{ player: t.player.id, mail: 'tm_flag' }]);
    const money = t.game.wallet.money;
    await rt.mail.take({ key: entry.key, index: 0 });
    await rt.mail.take({ key: entry.key, index: 1 });
    expect(t.player.inventory.count('t_seed')).toBe(4);
    expect(t.game.wallet.money).toBe(money + 30);
    await expect(rt.mail.take({ key: entry.key, index: 0 })).rejects.toThrow(/taken/i);
    // another player's take acts on THEIR own mailbox (ctx.player), never on ours
    const p2 = t.addPlayer('p2');
    const theirs = rt.mail.box.of(p2).value.inbox.find((m) => m.id === 'tm_flag')!;
    await t.actAs('p2', 'mail.take', { key: theirs.key, index: 0 });
    expect(p2.inventory.count('t_seed')).toBe(4);
    expect(t.player.inventory.count('t_seed')).toBe(4);
    await expect(t.actAs('p2', 'mail.take', { key: 'nope#9', index: 0 })).rejects.toThrow();
  });

  it('sendMail broadcasts tomorrow (or now), late joiners included', async () => {
    const t = await game();
    const rt = questsRuntime(t.game)!;
    api(t).sendMail('tm_broadcast');
    expect(rt.mail.box.local.value.inbox.some((m) => m.id === 'tm_broadcast')).toBe(false);
    await t.endDay();
    expect(rt.mail.box.local.value.inbox.filter((m) => m.id === 'tm_broadcast')).toHaveLength(1);
    const p3 = t.addPlayer('p3');
    await t.endDay();
    expect(rt.mail.box.of(p3).value.inbox.some((m) => m.id === 'tm_broadcast')).toBe(true);
  });
});

describe('co-op', () => {
  it('two players progress the same shared quest; the finisher gets the items', async () => {
    const t = await game();
    const p2 = t.addPlayer('p2');
    const q = api(t);
    q.start('tq_coop');
    const h = (player: string) => ({ player, crop: 'radish', item: 'radish', qty: 1, quality: 0, mapId: 'farm', tx: 0, ty: 0 });
    t.game.events.emit('crop:harvested', h(t.player.id));
    t.game.events.emit('crop:harvested', h('p2'));
    t.game.events.emit('crop:harvested', h(t.player.id));
    expect(q.progress('tq_coop')[0]!.value).toBe(3);
    t.game.events.emit('crop:harvested', h('p2'));
    expect(q.state('tq_coop')).toBe('done');
    expect(p2.inventory.count('t_seed')).toBe(2);
    expect(t.player.inventory.count('t_seed')).toBe(0);
    // tracking is per player
    await t.actAs('p2', 'quests.track', { quest: 'tq_coop' });
    expect(questsRuntime(t.game)!.ui.of('p2').value.tracked).toBe('tq_coop');
    expect(questsRuntime(t.game)!.ui.local.value.tracked).toBe(null);
  });
});
