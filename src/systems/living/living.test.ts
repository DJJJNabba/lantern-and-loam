import { beforeAll, describe, expect, it } from 'vitest';
import { content } from '@/core/content';
import { defineSystem, type Game, type GameSystem, type Mutable } from '@/core/game';
import type { MapDef, ObjectDef } from '@/core/schema/world';
import { TILE, type Dir } from '@/core/types';
import type { Entity } from '@/core/world';
import terrains from '@/content/terrains/base';
import lanterns from '@/content/objects/lantern_placeable';
import { createTestGame, type TestGame } from '@/kernel/testing';
import worldProvider from '@/engine/world/provider';
import playersProvider from '@/engine/players/provider';
import playerBasics from '@/systems/player-basics';
import worldBasics from '@/systems/world-basics';
import living from './index';
import { ActivityView, MAX_ACTIVE } from './activity-view';
import { BUDGET, Critters, newCritter } from './critters';
import { WILDLIFE } from './wildlife';
import { FARMLIFE } from './farmlife';
import { canPet } from './pets';
import { DOG_FLAG } from './types';

const KETTLE: MapDef = {
  id: 'kettlewick', name: 'Test Kettlewick', kind: 'outdoor', region: 'village', width: 40, height: 24,
  build(m) {
    m.fill('grass');
    m.rect('water', 0, 16, 40, 8);
    m.spot('square.bench.1', 10, 6); m.spot('pantry.awning', 20, 6); m.spot('teahouse.garden', 4, 4);
    m.spot('lamp_loft.door', 30, 6); m.spot('fishmonger.stall.front', 12, 12); m.spot('river.steps', 6, 14); m.spot('school.tree', 34, 4);
    m.spot('forge.yard', 24, 10); m.spot('forge.yard.fence', 26, 10); m.spot('carpenter.yard.2', 16, 10); m.spot('default', 2, 6);
  },
};
const FARM: MapDef = {
  id: 'farm', name: 'Test Farm', kind: 'outdoor', region: 'farm', width: 20, height: 12,
  build(m) { m.fill('grass'); m.spot('mailbox', 5, 5); m.spot('default', 2, 2); },
};

let plans: Record<string, { map: string; spot: string; doing?: string }> = {};
const npcStub = defineSystem({
  id: 'npc',
  init: () => ({
    planOf: (id: string) => (plans[id] ? { plan: 'test', stops: [{ time: 360, ...plans[id] }] } : null),
    whereIs: (id: string) => (plans[id] ? { map: plans[id].map, spot: plans[id].spot, tx: 0, ty: 0 } : null),
    entity: () => undefined,
    addFriendship: () => {},
  }),
});

beforeAll(() => {
  const warn = console.warn; console.warn = () => {};
  try {
    content.terrains.define(terrains);
    content.maps.define([KETTLE, FARM]);
    content.objects.define(lanterns as ObjectDef[]);
  } finally { console.warn = warn; }
});

function place(g: Game, e: Entity, map: string, tx: number, ty: number, facing: Dir = 'down'): void {
  g.world.teleport(e, map, tx * TILE + TILE / 2, ty * TILE + TILE - 2, facing);
  e.facing = facing;
}

async function setup(): Promise<{ t: TestGame; g: Game }> {
  plans = {};
  const t = await createTestGame({ providers: [worldProvider, playersProvider], systems: [playerBasics, worldBasics, npcStub, living] as GameSystem[], seed: 9 });
  const g = t.game;
  g.clock.set({ season: 'summer', day: 4, minutes: 700 });
  g.clock.setWeather('clear', 'clear');
  place(g, g.player.entity, 'kettlewick', 2, 6);
  return { t, g };
}

const pet = (g: Game, id: string): Entity | undefined => g.world.map('kettlewick').entities.find((e) => e.kind === 'living.pet' && e.data.pet === id);

describe('pettable animals (authority entities)', () => {
  it('cats sit in their favourite spot of the hour, only while someone is on the map', async () => {
    const { t, g } = await setup();
    t.run(2);
    const mist = pet(g, 'cat.mist');
    expect(mist).toBeTruthy();
    expect(Math.abs(mist!.x / TILE - 10.5)).toBeLessThan(3);          // square.bench.1 at 10:00-14:00
    place(g, g.player.entity, 'farm', 2, 2);
    t.run(2);
    expect(pet(g, 'cat.mist')).toBeUndefined();
    expect(t.errors).toEqual([]);
  });

  it('co-op: each player may pet each animal once a day; the record is a replicated shared store', async () => {
    const { t, g } = await setup();
    t.run(2);
    const cat = pet(g, 'cat.mist')!;
    const ctx = (playerId: string) => ({ game: g, player: g.players.get(playerId)!, map: g.world.map('kettlewick'), tx: 0, ty: 0, px: 0, py: 0, facing: 'down' as Dir, stack: null, item: null, tool: null, charge: 0, entity: cat });
    const kind = g.world.entityKinds.get('living.pet')!;
    expect(kind.prompt?.(cat, g, g.player)).toBe('Pet');
    expect(kind.onInteract?.(cat, ctx(g.player.id))).toBe(true);
    expect(cat.data.act).toBe('happy');
    const store = () => g.state.shared<{ petted: Record<string, Record<string, number>> }>('living', () => ({ petted: {} })).value;
    expect(store().petted['cat.mist'][g.player.id]).toBe(g.clock.dayIndex);
    // the same player again: refused politely, nothing recorded twice
    const before = JSON.stringify(store().petted);
    kind.onInteract?.(cat, ctx(g.player.id));
    expect(JSON.stringify(store().petted)).toBe(before);
    expect(canPet(store().petted, 'cat.mist', g.player.id, g.clock.dayIndex)).toBe(false);
    // a second player gets their own fuss
    t.addPlayer('p2');
    place(g, g.players.get('p2')!.entity, 'kettlewick', 9, 7);
    kind.onInteract?.(cat, ctx('p2'));
    expect(store().petted['cat.mist'].p2).toBe(g.clock.dayIndex);
    // what a joining guest receives: the host snapshot carries the shared record
    const snap = JSON.stringify(t.kernel.hub.snapshot('p2'));
    expect(snap).toContain('cat.mist');
    // tomorrow both may pet again
    expect(canPet(store().petted, 'cat.mist', 'p2', g.clock.dayIndex + 1)).toBe(true);
    expect(t.errors).toEqual([]);
  });

  it('the stray dog visits the farm in the morning; five days of fuss mark it adoptable (flag only)', async () => {
    const { t, g } = await setup();
    place(g, g.player.entity, 'farm', 2, 2);
    for (let d = 0; d < 5; d++) {
      g.clock.set({ day: 4 + d, minutes: 480 });
      t.run(1.5);
      const dog = g.world.map('farm').entities.find((e) => e.kind === 'living.pet' && e.data.pet === 'dog.stray')!;
      expect(dog, `day ${d}`).toBeTruthy();
      g.world.entityKinds.get('living.pet')!.onInteract?.(dog, { game: g, player: g.player, map: g.world.map('farm'), tx: 0, ty: 0, px: 0, py: 0, facing: 'down', stack: null, item: null, tool: null, charge: 0, entity: dog });
    }
    expect(g.flags.has(DOG_FLAG)).toBe(true);
    expect(t.errors).toEqual([]);
  });
});

describe('budgets (local cosmetics)', () => {
  it('villager activities are capped per frame', async () => {
    const { g } = await setup();
    g.world.entityKinds.register({ id: 'npc' });
    for (let i = 0; i < 22; i++) {
      const id = `v${i}`;
      plans[id] = { map: 'kettlewick', spot: `s${i}`, doing: i % 2 ? 'sweep' : 'read' };
      g.world.spawn({ kind: 'npc', mapId: 'kettlewick', x: 40 + i * 8, y: 100, data: { npc: id, act: 'idle', mv: false } });
    }
    const v = new ActivityView(g);
    for (let k = 0; k < 4; k++) v.update(0.5);
    expect(v.active.length).toBe(MAX_ACTIVE);
    expect(v.active.every((a) => a.st.act)).toBe(true);
  });

  it('local creatures stay within the budget, and the budget shrinks on low quality', async () => {
    const { g } = await setup();
    (g as Mutable<Game>).camera = { bounds: { x: 0, y: 0, w: 480, h: 270 } } as Game['camera'];
    g.clock.set({ minutes: 700 });
    const map = g.world.map('kettlewick');
    const run = (): number => {
      const c = new Critters(g, [...WILDLIFE, ...FARMLIFE]);
      let peak = 0;
      for (let i = 0; i < 1200; i++) { c.update(1 / 10, map); peak = Math.max(peak, c.list.length); }
      return peak;
    };
    const full = run();
    expect(full).toBeGreaterThan(0);
    expect(full).toBeLessThanOrEqual(BUDGET);
    g.settings.set('gfx.quality', 'low');
    const low = run();
    expect(low).toBeLessThanOrEqual(Math.floor(BUDGET * 0.6));
    g.settings.set('gfx.quality', 'auto');
  });
});

describe('local creatures (behaviour)', () => {
  it('fade-in and queued creatures survive their first frames', async () => {
    const { g } = await setup();
    (g as Mutable<Game>).camera = { bounds: { x: 0, y: 0, w: 480, h: 270 } } as Game['camera'];
    const map = g.world.map('kettlewick');
    const c = new Critters(g, [...WILDLIFE, ...FARMLIFE]);
    g.clock.set({ minutes: 1200 });          // dusk: the owls belong; nobody near anything
    place(g, g.player.entity, 'kettlewick', 38, 2);
    c.update(0, map);                        // binds the pool to this map
    c.list.length = 0;
    for (const s of [...WILDLIFE, ...FARMLIFE]) {
      const k = newCritter(s.sp, 200, 100, s.sp === 'fish' ? 'swim' : s.sp === 'fox' ? 'trot' : s.sp === 'owl' || s.sp === 'owlet' ? 'perch' : 'idle');
      if (s.sp === 'fox' || s.sp === 'owl' || s.sp === 'owlet' || s.sp === 'fish') k.alpha = 0.05;
      if (s.sp === 'bee') { k.t = -0.5; k.hx = 260; k.hy = 120; }
      c.list.push(k);
    }
    const n = c.list.length;
    for (let i = 0; i < 3; i++) c.update(1 / 60, map);
    expect(c.list.filter((k) => k.sp === 'owl' || k.sp === 'owlet' || k.sp === 'bee').length).toBeGreaterThanOrEqual(3);
    expect(c.list.length).toBeGreaterThan(n - 4);
  });
});
