import { describe, expect, it } from 'vitest';
import type { ItemDef } from '@/core/schema/item';
import type { RiteDef } from '@/core/schema/story';
import { createTestGame } from '@/kernel/testing';
import cutscenes from '../cutscenes/index';
import rites from './index';
import { findSlot, matches, progressOf, riteComplete, setDone } from './logic';

const item = (id: string, extra: Partial<ItemDef> = {}): ItemDef => ({ id, name: id, description: '', category: 'crop', price: 1, quality: true, ...extra });
const ITEMS = [item('radish', { tags: ['vegetable'] }), item('carrot', { tags: ['vegetable'] }), item('mint', { tags: ['herb'] }), item('cap_a'), item('cap_b'), item('cap_c'), item('pebble', { category: 'resource' })];

const RITE: RiteDef = {
  id: 't_loam', name: 'Lantern of Testing', warden: 'Brumble, the Loam Toad', location: { map: 'x', spot: 'y' }, description: '',
  offerings: [
    { id: 'furrow', name: 'Furrow', items: [{ id: 'radish', qty: 3 }, { tag: 'herb', qty: 1 }], reward: { type: 'money', amount: 50 } },
    { id: 'two', name: 'Two of three', items: [{ id: 'cap_a', qty: 1 }, { id: 'cap_b', qty: 1 }, { id: 'cap_c', qty: 1 }], need: 2 },
    { id: 'fine', name: 'Fine', items: [{ id: 'carrot', qty: 1, quality: 2 }] },
  ],
  rewards: [{ type: 'money', amount: 500 }, { type: 'item', id: 'pebble', qty: 2 }],
  boon: 'Testing restored.',
};
const RITE2: RiteDef = { ...RITE, id: 't_moon', name: 'Lantern of Last', warden: 'Hush, the Snow Owl', requires: ['t_loam'], offerings: [{ id: 'one', name: 'One', items: [{ id: 'pebble', qty: 1 }] }] };

async function setup() {
  const t = await createTestGame({ systems: [cutscenes, rites], items: ITEMS });
  t.game.content.rites.define([RITE, RITE2]);
  const api = t.game.systems.get('rites');
  return { t, api };
}
const slotOf = (t: Awaited<ReturnType<typeof setup>>['t'], id: string, q = 0) => t.player.inventory.slots.findIndex((s) => s?.id === id && (s.quality ?? 0) === q);

describe('rite logic', () => {
  const defs = new Map(ITEMS.map((d) => [d.id, d]));
  it('matches by id, by tag and by minimum quality', () => {
    const [furrow, , fine] = RITE.offerings;
    expect(matches(furrow.items[0], { id: 'radish' }, defs.get('radish'))).toBe(true);
    expect(matches(furrow.items[0], { id: 'carrot' }, defs.get('carrot'))).toBe(false);
    expect(matches(furrow.items[1], { id: 'mint' }, defs.get('mint'))).toBe(true);
    expect(matches(furrow.items[1], { id: 'radish' }, defs.get('radish'))).toBe(false);
    expect(matches(fine.items[0], { id: 'carrot', quality: 1 }, defs.get('carrot'))).toBe(false);
    expect(matches(fine.items[0], { id: 'carrot', quality: 3 }, defs.get('carrot'))).toBe(true);
  });
  it('N-of-M sets finish with `need` slots and then close', () => {
    const two = RITE.offerings[1];
    const sp = { slots: { 0: { id: 'cap_a', qty: 1, quality: 0, by: 'a' }, 2: { id: 'cap_c', qty: 1, quality: 0, by: 'a' } } };
    expect(setDone(two, sp)).toBe(true);
    expect(findSlot(RITE, { sets: { two: sp } }, { id: 'cap_b' }, defs.get('cap_b'))).toBeNull();
    expect(progressOf(RITE, { sets: { two: sp } })).toEqual({ done: 1, total: 3 });
  });
});

describe('rites system', () => {
  it('validates offerings (ids, tags, quality) and consumes only what fits', async () => {
    const { t, api } = await setup();
    t.player.give('radish', 5); t.player.give('carrot', 1, { quality: 1 }); t.player.give('mint', 1); t.player.give('pebble', 1);
    // wrong item
    await expect(api.offer({ rite: 't_loam', slot: slotOf(t, 'pebble') })).rejects.toThrow(/does not want/);
    // too low quality for the explicit slot
    await expect(api.offer({ rite: 't_loam', slot: slotOf(t, 'carrot', 1), offering: 'fine', index: 0 })).rejects.toThrow(/does not want/);
    // radish x5 -> only 3 are taken
    const r = await api.offer({ rite: 't_loam', slot: slotOf(t, 'radish') });
    expect(r).toMatchObject({ offering: 'furrow', index: 0, qty: 3, slotFull: true, setDone: false });
    expect(t.player.inventory.count('radish')).toBe(2);
    // any herb
    const r2 = await api.offer({ rite: 't_loam', slot: slotOf(t, 'mint') });
    expect(r2).toMatchObject({ offering: 'furrow', index: 1, setDone: true });
    expect(t.game.wallet.money).toBeGreaterThanOrEqual(50);
    // a full slot refuses more
    await expect(api.offer({ rite: 't_loam', slot: slotOf(t, 'radish'), offering: 'furrow', index: 0 })).rejects.toThrow(/already filled/);
    expect(t.recorded('rite:offered').length).toBe(0); // recording starts now
    expect(api.progress('t_loam')).toEqual({ done: 1, total: 3 });
  });

  it('shares progress between players and lets anyone contribute', async () => {
    const { t, api } = await setup();
    const p2 = t.addPlayer('p2');
    const events = t.record('rite:offered');
    t.player.give('cap_a', 1);
    p2.give('cap_b', 1);
    await api.offer({ rite: 't_loam', slot: slotOf(t, 'cap_a') });
    const slot2 = p2.inventory.slots.findIndex((s) => s?.id === 'cap_b');
    const res = await t.actAs<{ setDone: boolean }>('p2', 'rites.offer', { rite: 't_loam', slot: slot2 });
    expect(res.setDone).toBe(true);
    expect(p2.inventory.count('cap_b')).toBe(0);
    expect(events.map((e) => e.player)).toEqual([t.player.id, 'p2']);
    expect(api.state('t_loam')!.sets.two.slots['1'].by).toBe('p2');
    // the third cap is no longer wanted
    t.player.give('cap_c', 1);
    await expect(api.offer({ rite: 't_loam', slot: slotOf(t, 'cap_c') })).rejects.toThrow(/does not want/);
  });

  it('gates relighting on completion and on required lanterns; relighting sets flags, rewards and events', async () => {
    const { t, api } = await setup();
    const relit = t.record('rite:relit');
    await expect(api.light('t_loam')).rejects.toThrow(/not complete/);
    t.game.debug.run('rite t_loam fill');
    t.player.give('pebble', 1);
    await expect(api.light('t_moon')).rejects.toThrow(/Others must burn first/);
    expect(riteComplete(RITE, api.state('t_loam'))).toBe(true);
    const before = t.game.wallet.money;
    await api.light('t_loam'); // no world in tests -> relights at once (no lantern to stage the scene at)
    await t.flush();
    expect(api.lit('t_loam')).toBe(true);
    expect(t.game.flags.has('rite.t_loam')).toBe(true);
    expect(t.game.flags.has('lantern.t_loam')).toBe(true);
    expect(relit).toEqual([{ rite: 't_loam' }]);
    expect(t.game.wallet.money).toBe(before + 500);
    expect(t.player.inventory.count('pebble')).toBe(3);
    await expect(api.offer({ rite: 't_loam', slot: 0 })).rejects.toThrow(/already burns/);
    // now the moon rite may be lit
    await api.offer({ rite: 't_moon', slot: slotOf(t, 'pebble') });
    expect((await api.light('t_moon')).ok).toBe(true);
    expect(api.lit('t_moon')).toBe(true);
    expect(t.errors).toEqual([]);
  });

  it('commits the relight from a (skipped) awakening cutscene through cutscenes.commit, once', async () => {
    const { t, api } = await setup();
    t.game.debug.run('rite t_loam fill');
    const relit = t.record('rite:relit');
    const cs = t.game.systems.get('cutscenes');
    const p = cs.play({ id: 'awaken.test', steps: [{ do: 'wait', s: 60 }, { do: 'call', id: 'rite.relight', args: { rite: 't_loam' } }, { do: 'wait', s: 60 }] });
    t.run(0.3);
    expect(api.lit('t_loam')).toBe(false);
    cs.skip();
    t.run(0.1); await t.flush(); await p;
    expect(api.lit('t_loam')).toBe(true);
    // a second watcher committing the same outcome changes nothing
    t.addPlayer('p2');
    await t.actAs('p2', 'cutscenes.commit', { scene: 'awaken.test', ops: [{ type: 'call', id: 'rite.relight', args: { rite: 't_loam' } }] });
    expect(relit.length).toBe(1);
  });

  it('opens Cloudgate when eight lanterns burn', async () => {
    const { t, api } = await setup();
    const ids = ['loam', 'leaf', 'stream', 'grove', 'hearth', 'stone', 'herd', 'craft'];
    t.game.content.rites.define(ids.map((id) => ({ ...RITE, id, offerings: [] })));
    for (const id of ids.slice(0, 7)) t.game.debug.run(`rite ${id} light`);
    expect(t.game.flags.has('cloudgate.open')).toBe(false);
    t.game.debug.run('rite craft light');
    expect(api.litCount()).toBe(8);
    expect(t.game.flags.has('cloudgate.open')).toBe(true);
    expect(t.game.flags.has('farm.glasshouse')).toBe(true);
  });
});
