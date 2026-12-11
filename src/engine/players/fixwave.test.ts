/**
 * Final fix wave (fix-engine): Y-01 drops persist, QA-COOP-04 vitals mirror, M-01 pinch accumulation, the "Eat?"
 * question only when no use-check claims the food.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { content } from '@/core/content';
import type { Game } from '@/core/game';
import type { ItemDef } from '@/core/schema/item';
import terrains from '@/content/terrains/base';
import { createTestGame, type TestGame } from '@/kernel/testing';
import type { Input } from '@/kernel/input/input';
import worldProvider from '@/engine/world/provider';
import { sampleMap, sampleRoom } from '@/engine/world/sample-map';
import playersProvider, { playersOf } from './provider';
import playerBasics from '@/systems/player-basics';
import type { Player } from './player';

const ITEMS: ItemDef[] = [
  { id: 'turnip', name: 'Turnip', description: '', category: 'crop', price: 30, edible: { energy: 20 } },
  { id: 'stone', name: 'Stone', description: '', category: 'resource', price: 2 },
  { id: 'hoe_iron', name: 'Iron Hoe', description: '', category: 'tool', price: 0, tool: { kind: 'hoe', tier: 2, energy: 2, charge: 2 } },
];

beforeAll(() => {
  const warn = console.warn; console.warn = () => {};
  try { content.terrains.define(terrains); content.maps.define([sampleMap, sampleRoom]); } finally { console.warn = warn; }
});

async function setup(): Promise<{ t: TestGame; g: Game; me: Player }> {
  const t = await createTestGame({ providers: [worldProvider, playersProvider], systems: [playerBasics], items: ITEMS, seed: 7 });
  return { t, g: t.game, me: t.game.player as Player };
}
const svcOf = (g: Game) => playersOf(g)!.service;
const ctlOf = (g: Game) => playersOf(g)!.controller as unknown as Record<string, (...a: unknown[]) => unknown>;

describe('Y-01: items on the ground', () => {
  it('a drop is saved with its map, comes back after a reload, settled (no second scatter)', async () => {
    const { t, g, me } = await setup();
    const e = me.entity;
    const d = svcOf(g).spawnDrop(e.mapId, e.x + 120, e.y, { id: 'turnip', qty: 3, quality: 2 }, { scatter: true })!;
    t.run(1);
    const settled = g.world.entity(d.id)!;
    expect(typeof settled.data.vx).toBe('undefined');
    const at = { x: settled.x, y: settled.y };
    await t.saveAndReload();
    const back = g.world.map(e.mapId).entities.filter((x) => x.kind === 'drop');
    expect(back).toHaveLength(1);
    expect(back[0]!.data).toMatchObject({ item: 'turnip', qty: 3, quality: 2 });
    t.run(1);
    expect({ x: back[0]!.x, y: back[0]!.y }).toEqual(at);
  });
});

describe('QA-COOP-04: vitals in the public avatar store', () => {
  it('the authority mirrors energy / health / collapsed for other clients', async () => {
    const { t, me } = await setup();
    me.useEnergy(50);
    me.damage(10);
    t.run(1);
    const av = me.avatarStore.value;
    expect(av.vit?.[0]).toBe(me.energy);
    expect(av.vit?.[2]).toBe(me.health);
    expect(av.vit?.[1]).toBe(me.maxEnergy);
  });
});

describe('M-01: pinch zoom', () => {
  it('accumulates over frames where the fingers rest, resets only when a finger lifts, keeps the UI scale setting', async () => {
    const { t, g } = await setup();
    const input = t.kernel.input as Input;
    const calls: [unknown, unknown][] = [];
    const r = { view: { scale: 4 }, uiView: { scale: 4 }, setScale: (w: unknown, u: unknown) => { calls.push([w, u]); } };
    const ctl = ctlOf(g);
    const step = (ratio: number) => {
      (g as unknown as { renderer: unknown }).renderer = r;
      input.pinch = ratio;
      try { ctl.handlePinch!.call(ctl, g); } finally { delete (g as unknown as { renderer?: unknown }).renderer; }
    };
    input.touchStart(1, 100, 100); input.touchStart(2, 200, 100); input.poll(0);
    for (const k of [1.1, 1, 1, 1.08, 1, 1]) step(k);
    expect(calls).toEqual([]); // 1.188: not yet
    step(1.08); // 1.283 > 1.25: one step in
    expect(calls).toEqual([[5, 'auto']]);
    calls.length = 0;
    step(1.2); input.touchEnd(2); input.poll(0); input.poll(0); step(1); // lifted: the total resets
    input.touchStart(3, 200, 100); input.poll(0);
    step(1.1);
    expect(calls).toEqual([]);
    g.settings.set('ui.scale', 3);
    step(0.7);
    expect(calls).toEqual([[3, 3]]);
  });
});

describe('Use with food', () => {
  it('asks "Eat?" only when no registered use-check claims the item on that tile', async () => {
    const { g, me } = await setup();
    me.give('turnip', 2);
    const asked: string[] = [];
    const sent: unknown[] = [];
    (g as unknown as { ui: unknown }).ui = { ask: (q: string) => { asked.push(q); return Promise.resolve(1); }, toast() {}, prompt() {} };
    const ctl = ctlOf(g);
    ctl.sendUse = (tile: unknown) => { sent.push(tile); };
    const slot = me.inventory.slots.findIndex((s) => s?.id === 'turnip');
    me.setHotbar(slot);
    const def = g.content.items.find('turnip')!;
    const tile = me.target;
    ctl.confirmEat!.call(ctl, def, tile);
    expect(asked).toHaveLength(1);
    expect(sent).toHaveLength(0);
    const off = svcOf(g).prompts.registerUseCheck((q) => (q.tx === tile.tx && q.ty === tile.ty && q.held?.id === 'turnip' ? true : null));
    ctl.confirmEat!.call(ctl, def, tile);
    expect(asked).toHaveLength(1);
    expect(sent).toHaveLength(1);
    off();
  });
});

describe('feel: a tap on a chargeable tool', () => {
  it('lands like a plain swing; holding Use turns it into a charge', async () => {
    const { t, g, me } = await setup();
    me.give('hoe_iron', 1);
    me.setHotbar(me.inventory.slots.findIndex((x) => x?.id === 'hoe_iron'));
    t.frames(2);
    const ctl = playersOf(g)!.controller as unknown as { swing: { sent: boolean; charging?: boolean; t: number } | null };
    const input = t.kernel.input as Input;
    // a keyboard-style tap: Use down for 80 ms
    input.setVirtual('use', true);
    t.run(0.08);
    input.setVirtual('use', false);
    expect(ctl.swing?.charging).toBeFalsy();
    t.run(0.07);
    // impact sent ~0.13 s after the press (was: wait for the release, then a full wind-up: ~0.21 s)
    expect(ctl.swing?.sent ?? true).toBe(true);
    t.run(0.5);
    input.setVirtual('use', true);
    t.run(0.2);
    expect(ctl.swing?.charging).toBe(true);
    input.setVirtual('use', false);
  });
});
