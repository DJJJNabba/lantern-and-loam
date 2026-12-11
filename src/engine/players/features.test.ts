/**
 * Tests for the second wave of the player service: looks, poses, prompts, targeting/markers, hold-to-repeat,
 * touch taps, pickup rules, effects, exhaustion, gifts between players, the touch overlay.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { content } from '@/core/content';
import type { BakedSprite } from '@/core/art';
import type { Game } from '@/core/game';
import type { ItemDef } from '@/core/schema/item';
import type { ObjectDef } from '@/core/schema/world';
import { TILE, type Dir } from '@/core/types';
import type { Entity } from '@/core/world';
import terrains from '@/content/terrains/base';
import { createTestGame, type TestGame } from '@/kernel/testing';
import { Input } from '@/kernel/input/input';
import worldProvider from '@/engine/world/provider';
import { sampleMap, sampleRoom } from '@/engine/world/sample-map';
import { TouchOverlay, computeTouchLayout } from '@/engine/ui/touch';
import playersProvider, { playersOf } from './provider';
import playerBasics from '@/systems/player-basics';
import type { Player } from './player';
import { chargeArea, stickTile } from './aim';
import { Radial } from './radial';
import { CONFIRM_SPILL } from './pickup';
import { zoomBounds } from './controller';

const ITEMS: ItemDef[] = [
  { id: 'hoe_worn', name: 'Worn Hoe', description: '', category: 'tool', price: 0, tool: { kind: 'hoe', tier: 0, energy: 2 } },
  { id: 'hoe_iron', name: 'Iron Hoe', description: '', category: 'tool', price: 0, tool: { kind: 'hoe', tier: 2, energy: 2, charge: 2 } },
  { id: 'watering_can_worn', name: 'Can', description: '', category: 'tool', price: 0, tool: { kind: 'watering_can', tier: 0, energy: 2 } },
  { id: 'axe_worn', name: 'Axe', description: '', category: 'tool', price: 0, tool: { kind: 'axe', tier: 0, energy: 2 } },
  { id: 'pickaxe_worn', name: 'Pick', description: '', category: 'tool', price: 0, tool: { kind: 'pickaxe', tier: 0, energy: 2 } },
  { id: 'sickle_worn', name: 'Sickle', description: '', category: 'tool', price: 0, tool: { kind: 'sickle', tier: 0, energy: 1 } },
  { id: 'radish_seeds', name: 'Radish Seeds', description: '', category: 'seed', price: 10, plants: 'radish' },
  { id: 'turnip', name: 'Turnip', description: '', category: 'crop', price: 30, edible: { energy: 20 } },
  { id: 'stone', name: 'Stone', description: '', category: 'resource', price: 2 },
  { id: 'test_crate', name: 'Crate', description: '', category: 'craftable', price: 5, places: 'test.crate' },
  { id: 'test_box', name: 'Box', description: '', category: 'craftable', price: 5, places: 'test.box' },
  { id: 'hat_lamp', name: 'Lamp Hat', description: '', category: 'gear', price: 5, gear: { slot: 'hat', defense: 1, effect: 'glow' }, effect: { id: 'glow', value: 40 } },
  { id: 'boots_quick', name: 'Quick Boots', description: '', category: 'gear', price: 5, gear: { slot: 'boots', stats: { speed: 4 } } },
  { id: 'charm_lode', name: 'Lodestone', description: '', category: 'charm', price: 5, gear: { slot: 'charm', stats: { magnet: 2 } } },
];
const OBJECTS: ObjectDef[] = [
  { id: 'test.crate', name: 'Crate', item: 'test_crate', remove: 'hand' },
  { id: 'test.box', name: 'Box', item: 'test_box', remove: 'hand', props: { slots: 4 } },
  { id: 'test.bed', name: 'Bed', behavior: 'bed', size: [1, 2] },
  { id: 'test.bench', name: 'Bench', item: 'test_crate', remove: 'hand' },
  { id: 'test.sign', name: 'Sign', prompt: 'Read' },
];

beforeAll(() => {
  const warn = console.warn; console.warn = () => {};
  try {
    content.terrains.define(terrains);
    content.maps.define([sampleMap, sampleRoom]);
    content.objects.define(OBJECTS);
  } finally { console.warn = warn; }
});

async function setup(): Promise<{ t: TestGame; g: Game; me: Player; e: Entity }> {
  const t = await createTestGame({ providers: [worldProvider, playersProvider], systems: [playerBasics], items: ITEMS, seed: 7 });
  const g = t.game;
  const me = g.player as Player;
  return { t, g, me, e: me.entity };
}
const svcOf = (g: Game) => playersOf(g)!.service;
const ctlOf = (g: Game) => playersOf(g)!.controller;
function place(g: Game, e: Entity, tx: number, ty: number, facing: Dir = 'down'): void {
  g.world.teleport(e, e.mapId, tx * TILE + TILE / 2, ty * TILE + TILE - 2, facing);
  e.facing = facing;
}

/** A sprite store that accepts runtime bakes (records ids). */
function fakeSprites() {
  const ids = new Set<string>(['char.player']);
  const adds: string[][] = [];
  return {
    ids, adds,
    has: (id: string) => ids.has(id),
    add: (b: readonly BakedSprite[]) => { adds.push(b.map((x) => x.id)); for (const x of b) ids.add(x.id); return {}; },
    frame: () => ({ sprite: 'x', index: 0, page: 0, x: 0, y: 0, w: 16, h: 16, ax: 8, ay: 16 }),
    frames: () => [],
    anim: () => undefined,
    missing: () => [],
  };
}

describe('looks', () => {
  it('bakes char.player.<id> and a portrait from avatar.look on every change, and again after a session ends', async () => {
    const { g, me } = await setup();
    const sp = fakeSprites();
    (g as unknown as { sprites: unknown }).sprites = sp;
    const svc = svcOf(g);
    me.avatarStore.patch(['look'], { body: 'slim', skin: 'skin3', hair: { style: 'bob', color: 'auburn' } });
    svc.looks.update();
    expect(sp.adds.at(-1)).toEqual(['char.player.host', 'portrait.player.host']);
    expect(me.sprite).toBe('char.player.host');
    expect(me.portrait).toBe('portrait.player.host');
    svc.looks.update();
    expect(sp.adds).toHaveLength(1); // unchanged look: no re-bake
    me.avatarStore.patch(['look', 'skin'], 'skin5');
    svc.looks.update();
    expect(sp.adds).toHaveLength(2);
    g.events.emit('session:end', { reason: 'quit' });
    g.events.emit('session:start', { mode: 'solo', isNew: false, slot: null, kind: 'load' });
    svc.looks.update();
    expect(sp.adds).toHaveLength(3); // re-entry re-bakes
  });

  it('falls back to the default farmer without runtime sprites or a look', async () => {
    const { g, me } = await setup();
    expect(me.sprite).toBe('char.player');
    expect(svcOf(g).looks.portraitOf(me.id)).toBeNull();
  });
});

describe('poses', () => {
  it('setPose replicates through the avatar store, locks, auto-clears after ms', async () => {
    const { t, g, me, e } = await setup();
    const svc = svcOf(g);
    svc.setPose(me, { anim: 'sit', dir: 'left', lock: true });
    expect(me.pose).toMatchObject({ anim: 'sit', dir: 'left', lock: true });
    t.frames(2);
    expect(e.anim).toBe('sit'); // no sheet: anim name falls back to the pose name
    expect(me.locked).toBe(true);
    const x0 = e.x;
    t.hold('right'); t.run(0.4); t.hold('right', false);
    expect(e.x).toBe(x0);
    svc.setPose(me, null);
    t.frames(2);
    expect(me.pose).toBeNull();
    t.hold('right'); t.run(0.4); t.hold('right', false);
    expect(e.x).toBeGreaterThan(x0 + 10);
    svc.setPose(me, { anim: 'cheer', ms: 300 });
    t.run(0.2);
    expect(me.pose?.anim).toBe('cheer');
    t.run(0.3);
    expect(me.pose).toBeNull();
  });

  it('guests pose themselves through player.pose; damage plays hurt; beds lay the sleeper in the bed', async () => {
    const { t, g, me, e } = await setup();
    t.addPlayer('p2');
    await t.actAs('p2', 'player.pose', { pose: 'cheer' });
    expect(svcOf(g).poseOf('p2')?.anim).toBe('cheer');
    me.damage(5);
    expect(me.pose?.anim).toBe('hurt');
    const m = g.world.map(e.mapId);
    const bed = m.placeObject('test.bed', 10, 20)!;
    place(g, e, 11, 21, 'left');
    await g.net.call('player.sleep', { bed: bed.uid });
    expect(me.pose).toMatchObject({ anim: 'sleep', x: 10 * TILE + 8, lock: true });
  });
});

describe('prompts', () => {
  it('collects entity > registry > object > door prompts for the aim tile and exposes currentPrompt', async () => {
    const { t, g, me, e } = await setup();
    const api = g.systems.get('players');
    const m = g.world.map(e.mapId);
    m.placeObject('test.sign', 8, 23);
    place(g, e, 8, 22, 'down');
    t.frames(1);
    expect(api.currentPrompt?.text).toBe('Read');
    const off = api.registerPrompt((q) => (q.tx === 8 && q.ty === 23 ? 'Deliver' : null), 25);
    t.frames(1);
    expect(api.currentPrompt).toMatchObject({ text: 'Deliver', source: 'registry' });
    off();
    m.placeObject('test.crate', 9, 22);
    place(g, e, 8, 22, 'right');
    t.frames(1);
    expect(api.currentPrompt?.text).toBe('Pick up');
    place(g, e, 28, 9, 'up');
    t.frames(1);
    expect(api.currentPrompt?.text).toBe('Enter');
    place(g, e, 6, 21, 'down');
    t.frames(1);
    expect(api.currentPrompt).toBeNull();
    expect(me.held?.id).toBe('hoe_worn');
    expect(api.currentUse).toEqual({ text: 'Till', ok: true }); // dirt is tillable
  });

  it('marks tiles the held tool cannot act on, and previews charged areas', async () => {
    const { t, g, me, e } = await setup();
    const ctl = ctlOf(g);
    place(g, e, 8, 22, 'down'); // path_stone below
    t.frames(1);
    expect(ctl.marker).toBe('no');
    place(g, e, 6, 21, 'down'); // dirt below
    t.frames(1);
    expect(ctl.marker).toBe('ok');
    me.inventory.set(0, { id: 'hoe_iron', qty: 1 });
    t.hold('use');
    t.run(1.1);
    expect(ctl.chargePreview?.length).toBe(5); // level 2 = 1x5
    t.hold('use', false);
    t.run(0.6);
    expect(chargeArea('axe', { tx: 5, ty: 5 }, 'down', 1)).toHaveLength(3);
    expect(chargeArea('hoe', { tx: 5, ty: 5 }, 'right', 3)).toHaveLength(9);
  });
});

describe('targeting + repeat', () => {
  it('holding Use repeats the tool along the facing line while walking, never re-hitting the same tile standing still', async () => {
    const { t, g, me, e } = await setup();
    const hits: string[] = [];
    g.world.onTool('hoe', (c) => { hits.push(`${c.tx},${c.ty}`); return true; });
    place(g, e, 5, 21, 'down');
    t.hold('use');
    t.run(1.2);
    await t.flush();
    expect(hits).toEqual(['5,22']); // standing still: one hit only
    t.hold('right');
    t.run(1.6);
    t.hold('right', false); t.hold('use', false);
    t.run(0.5);
    await t.flush();
    expect(new Set(hits).size).toBeGreaterThanOrEqual(3);
    expect(hits.every((h) => h.endsWith(',22'))).toBe(true);
    expect(me.energy).toBeLessThan(270);
  });

  it('gamepad right stick picks an adjacent tile; radial picks hotbar slots', () => {
    const e = { x: 5 * TILE + 8, y: 5 * TILE + 14, facing: 'down' } as Entity;
    expect(stickTile(e, { x: 1, y: 0 })).toEqual({ tx: 6, ty: 5 });
    expect(stickTile(e, { x: -0.7, y: -0.7 })).toEqual({ tx: 4, ty: 4 });
    expect(stickTile(e, { x: 0.1, y: 0 })).toBeNull();
    expect(Radial.slotFor({ x: 0, y: -1 })).toBe(0);
    expect(Radial.slotFor({ x: 1, y: 0 })).toBe(3);
    expect(Radial.slotFor({ x: 0, y: 1 })).toBe(6);
    expect(zoomBounds(4)).toEqual([3, 6]);
  });
});

describe('touch play', () => {
  it('a quick tap walks there; tapping a far interactable walks adjacent then interacts', async () => {
    const { t, g, e } = await setup();
    const input = t.kernel.input as Input;
    input.forceMode('touch');
    place(g, e, 19, 20, 'down');
    const tap = (x: number, y: number) => { input.touchStart(1, x, y); t.frames(2); input.touchEnd(1, false, x, y); t.frames(1); };
    tap(24 * TILE + 8, 21 * TILE + 8);
    t.run(2.5);
    expect(Math.abs(Math.floor(e.x / TILE) - 24)).toBeLessThanOrEqual(1);
    // a sign far away: walk there, then interact (read)
    const seen: string[] = [];
    g.world.behaviors.register({ id: 'test.readable', onInteract: () => { seen.push('read'); return true; }, prompt: () => 'Read' });
    content.objects.define([{ id: 'test.readsign', name: 'Sign', behavior: 'test.readable' }]);
    expect(g.world.map(e.mapId).placeObject('test.readsign', 36, 21)).toBeTruthy();
    tap(36 * TILE + 8, 21 * TILE + 8);
    t.run(3);
    await t.flush();
    expect(seen).toEqual(['read']);
  });

  it('a long press is not a tap (no walk)', async () => {
    const { t, g, e } = await setup();
    const input = t.kernel.input as Input;
    input.forceMode('touch');
    place(g, e, 19, 20, 'down');
    const x0 = e.x;
    input.touchStart(1, 25 * TILE, 21 * TILE); t.run(0.7); input.touchEnd(1, false, 25 * TILE, 21 * TILE); t.run(1);
    expect(e.x).toBe(x0);
  });
});

describe('pickup rules (§12)', () => {
  it('refuses protected fixtures and objects in use, asks before tipping out a container', async () => {
    const { t, g, me, e } = await setup();
    const m = g.world.map(e.mapId);
    place(g, e, 8, 22, 'down');
    m.placeObject('test.crate', 8, 23, { fixed: true });
    await expect(g.net.call('player.interact', { tx: 8, ty: 23 })).rejects.toMatchObject({ code: 'protected' });
    m.removeObject(m.objectAt(8, 23)!);
    t.addPlayer('p2');
    m.placeObject('test.bench', 8, 23, { sit: { 0: 'p2' } });
    await expect(g.net.call('player.interact', { tx: 8, ty: 23 })).rejects.toMatchObject({ code: 'in_use' });
    m.removeObject(m.objectAt(8, 23)!);
    m.placeObject('test.box', 8, 23, { items: [{ id: 'stone', qty: 3 }, null, null, null] });
    await expect(g.net.call('player.interact', { tx: 8, ty: 23 })).rejects.toMatchObject({ code: CONFIRM_SPILL });
    expect(m.objectAt(8, 23)).toBeDefined();
    const r = await g.net.call<{ picked: boolean }>('player.pickup', { tx: 8, ty: 23, spill: true });
    expect(r.picked).toBe(true);
    expect(m.objectAt(8, 23)).toBeUndefined();
    expect(me.inventory.count('test_box')).toBe(1);
    t.run(2);
    expect(me.inventory.count('stone')).toBe(3); // spilled drops flew into the bag
  });
});

describe('energy, effects, gifts', () => {
  it('tired and exhausted players walk slower; speed gear walks faster; glow + magnet effects', async () => {
    const { t, g, me, e } = await setup();
    const dist = (energy: number, gear?: string) => {
      me.store.patch(['energy'], energy);
      me.store.patch(['gear'], gear ? { boots: { id: gear, qty: 1 } } : {});
      place(g, e, 5, 28, 'right');
      const x0 = e.x;
      t.hold('right'); t.run(0.8); t.hold('right', false); t.run(0.3);
      return e.x - x0;
    };
    const fresh = dist(270), tired = dist(30), spent = dist(10), quick = dist(270, 'boots_quick');
    expect(tired).toBeLessThan(fresh);
    expect(spent).toBeLessThan(tired);
    expect(quick).toBeGreaterThan(fresh);
    const svc = svcOf(g);
    expect(svc.hasEffect(me, 'glow')).toBe(false);
    me.store.patch(['gear'], { hat: { id: 'hat_lamp', qty: 1 } });
    expect(svc.effectValue(me, 'glow')).toBe(40);
    expect(g.world.entityKinds.get('player')!.light!(e, g)).toMatchObject({ radius: 40 });
    me.store.patch(['gear'], { charm: { id: 'charm_lode', qty: 1 } });
    svc.spawnDrop(e.mapId, e.x + 52, e.y, { id: 'stone', qty: 1 });
    t.run(2);
    expect(me.inventory.count('stone')).toBe(1); // 28 + 2*16 = 60 px magnet
  });

  it('gives the held stack to another player by interacting with their avatar', async () => {
    const { t, g, me, e } = await setup();
    t.addPlayer('p2');
    const p2 = g.players.get('p2') as Player;
    place(g, e, 8, 22, 'down');
    place(g, p2.entity, 8, 23, 'up');
    me.inventory.set(0, { id: 'turnip', qty: 4 });
    t.frames(1);
    expect(g.systems.get('players').currentPrompt?.text).toBe('Give');
    await g.net.call('player.interact', { tx: 8, ty: 23 });
    expect(p2.inventory.count('turnip')).toBe(4);
    expect(me.inventory.count('turnip')).toBe(0);
  });
});

describe('touch overlay (claimTouch)', () => {
  function rig(labels?: Partial<TouchOverlay['labels']>) {
    const input = new Input(undefined, 'touch');
    const ov = new TouchOverlay(() => input, () => false);
    ov.resize(480, 270);
    ov.setActive(true);
    Object.assign(ov.labels, labels ?? {});
    const frame = () => { input.poll(1 / 60); ov.poll(1 / 60); };
    return { input, ov, frame };
  }

  it('claims a finger on Use (button held, no pointer press), lets a quick stick-zone tap through', () => {
    const { input, ov, frame } = rig({ interact: 'Talk' });
    const u = ov.layout.use;
    input.touchStart(1, u.x + u.w / 2, u.y + u.h / 2);
    frame();
    expect(input.pointer.pressed).toBe(false); // consumed: never reaches the UI or the world
    frame();
    expect(input.down('use')).toBe(true);
    expect(input.isClaimed(1)).toBe(true);
    input.touchEnd(1); frame(); frame();
    expect(input.down('use')).toBe(false);
    // quick tap in the stick zone: stays a pointer tap
    input.touchStart(2, 60, 200); frame();
    expect(input.pointer.pressed).toBe(true);
    input.touchEnd(2, false, 60, 200); frame();
    expect(input.pointer.released).toBe(true);
    expect(input.move()).toEqual({ x: 0, y: 0 });
  });

  it('a dragged stick-zone finger becomes the stick (move vector, no tap); Interact hides with no prompt', () => {
    const { input, ov, frame } = rig({ interact: null });
    input.touchStart(3, 60, 200); frame();
    input.touchMove(3, 80, 200); frame();
    expect(input.isClaimed(3)).toBe(true);
    expect(input.move().x).toBeGreaterThan(0.5);
    input.touchEnd(3, false, 80, 200); frame();
    expect(input.pointer.released).toBe(false);
    frame();
    expect(input.move()).toEqual({ x: 0, y: 0 });
    const i = ov.layout.interact;
    expect(ov.classify(i.x + i.w / 2, i.y + i.h / 2)).not.toBe('interact');
  });

  it('left-handed layout mirrors the controls', () => {
    const L = computeTouchLayout(480, 270, undefined, 'right');
    expect(L.stickZone.x).toBeGreaterThan(200);
    expect(L.use.x).toBeLessThan(100);
  });
});
