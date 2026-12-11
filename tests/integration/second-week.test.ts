/**
 * The SECOND week at the state level with the real content and every system (owner: glue2): the first rite relit for
 * real, a tool upgrade collected, the first building ordered and finished, the first animal bought and producing,
 * the first fish caught, a Depths descent to floor 5 with a waypoint lit and a monster slain, a skill level-up with a
 * perk choice, an Archive donation, a cooked dish and a brewed tea - then save + reload keeps the coop's contents.
 *
 * Run: npx vitest run tests/integration/second-week.test.ts
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { TILE, type Quality } from '@/core/types';
import type { RecipeDef } from '@/core/schema';
import type { WorldObject } from '@/core/world';
import { firstFit } from '@/systems/building/site';
import { anglerBot, playFight } from '@/systems/fishing/bot';
import { createIntegrationGame, type Harness } from './_harness';

let h: Harness;
const log: string[] = [];
const step = (s: string) => { log.push(s); };
beforeAll(async () => {
  h = await createIntegrationGame({ seed: 17 });
  h.need('rites', 'shops', 'building', 'ranching', 'fishing', 'depths', 'combat', 'skills', 'almanac', 'crafting');
  h.g.wallet.add(60_000, 'test');
  h.g.clock.set({ minutes: 9 * 60 });
}, 60_000);

const at = (hhmm: number) => { h.g.clock.set({ minutes: Math.floor(hhmm / 100) * 60 + (hhmm % 100) }); };
async function sleepTonight(): Promise<void> {
  const day = h.g.clock.dayIndex;
  h.travel('int.farmhouse', 'bed');
  const bed = h.map('int.farmhouse').objectsOf('bed')[0]!;
  await h.call('player.sleep', { bed: bed.uid });
  for (let i = 0; i < 60 && h.g.clock.dayIndex === day; i++) { h.minutes(1); await h.t.flush(); }
  expect(h.g.clock.dayIndex).toBe(day + 1);
  h.secs(0.5);
  at(900);
}
/** A free 2-wide spot on the farm near the start (for placing stations). */
function freeFarmTile(w = 2): [number, number] {
  const m = h.map('farm');
  const s = m.spot('start')!;
  for (let r = 3; r < 24; r++) for (let dx = -r; dx <= r; dx++) {
    const tx = s.tx + dx, ty = s.ty + r;
    let ok = true;
    for (let i = 0; i < w && ok; i++) ok = m.inBounds(tx + i, ty) && !m.objectAt(tx + i, ty) && m.isFree(tx + i, ty) && !m.isWater(tx + i, ty) && m.canPlace('furn.stove', tx, ty);
    if (ok && m.isFree(tx, ty + 1) && !m.objectAt(tx, ty + 1)) return [tx, ty];
  }
  throw new Error('no free farm tile');
}
const tagItem = (tag: string) => h.g.content.items.all().find((i) => i.tags?.includes(tag) || i.category === tag)!.id;
function giveIngredients(r: RecipeDef, times = 1): void {
  for (const i of r.inputs) h.me.give(i.id ?? tagItem(i.tag!), i.qty * times, { silent: true });
}

describe('second week', () => {
  it('relights the Lantern of Loam for real: every set offered, the light action, the boon (glasshouse)', async () => {
    const rites = h.g.systems.get('rites');
    const r = h.g.content.rites.find('loam')!;
    h.travel('farm', 'lantern_loam');
    for (const o of r.offerings) {
      for (let i = 0; i < o.items.length; i++) {
        const req = o.items[i]!;
        const id = req.id ?? tagItem(req.tag!);
        h.emptyHands();
        h.me.inventory.set(20, { id, qty: Math.max(1, req.qty), ...(req.quality ? { quality: req.quality as Quality } : {}) });
        try { await h.call('rites.offer', { rite: 'loam', slot: 20, offering: o.id, index: i }); } catch { /* set already done (need N of M) */ }
        h.me.inventory.set(20, null);
      }
    }
    expect(rites.complete('loam')).toBe(true);
    await h.call('rites.light', { rite: 'loam' });
    for (let i = 0; i < 400 && !rites.lit('loam'); i++) h.secs(0.5);
    step(`loam lit=${rites.lit('loam')}`);
    expect(rites.lit('loam')).toBe(true);
    expect(h.g.flags.has('rite.loam')).toBe(true);
    expect(h.g.flags.has('lantern.loam')).toBe(true);
    // boon: the glasshouse is restored (building system swaps the ruin)
    const farm = h.map('farm');
    expect(farm.objectsOf('build.glasshouse_ruined').length).toBe(0);
  }, 120_000);

  it('hands a tool to the forge and collects it two mornings later', async () => {
    at(1000); h.minutes(40);
    const shops = h.g.systems.get('shops');
    if (!shops.isOpenNow('forge')) { await sleepTonight(); at(1000); h.minutes(40); }
    h.travel('int.smithy', 'entry');
    h.me.give('copper_bar', 5);
    h.me.give('hoe_worn', 0);
    await h.call('shops.visit', { shop: 'forge' });
    const slot = [...Array(36).keys()].find((i) => h.me.inventory.get(i)?.id === 'hoe_worn')!;
    expect(slot).toBeGreaterThanOrEqual(0);
    const job = await h.call<{ ready: number; to: string }>('shops.upgrade', { shop: 'forge', slot });
    for (let i = 0; i < 6 && h.g.clock.dayIndex < job.ready; i++) await sleepTonight();
    for (let i = 0; i < 4 && !shops.isOpenNow('forge'); i++) { if (h.g.clock.minutes < 600) at(1000); else await sleepTonight(); h.minutes(40); }
    h.travel('int.smithy', 'entry');
    await h.call('shops.visit', { shop: 'forge' });
    await h.call('shops.collect', { shop: 'forge' });
    step(`forge -> ${job.to}`);
    expect(h.count(job.to)).toBeGreaterThan(0);
  }, 120_000);

  let bid = '';
  it('orders a coop from Ilka; it stands after its days and opens into its interior', async () => {
    const building = h.g.systems.get('building') as unknown as { homes(): { bid: string; id: string; interior?: string }[] };
    const farm = h.map('farm');
    const def = h.g.content.buildings.find('coop')!;
    h.me.give('wood', 400, { silent: true }); h.me.give('stone', 300, { silent: true });
    let placed: { tx: number; ty: number } | null = null;
    for (const z of farm.zones.filter((zz) => zz.id.startsWith('plot.'))) { placed = firstFit(h.g, farm, def, z); if (placed) break; }
    expect(placed, 'a plot on the farm fits a coop').toBeTruthy();
    h.travel('farm', 'start');
    const r = await h.call<{ ready: number }>('building.order', { key: 'coop', map: 'farm', tx: placed!.tx, ty: placed!.ty });
    for (let i = 0; i < 8 && h.g.clock.dayIndex < r.ready; i++) await sleepTonight();
    const coop = building.homes().find((x) => x.id === 'coop');
    expect(coop, 'the coop stands').toBeTruthy();
    bid = coop!.bid;
    step(`coop ${bid} -> ${coop!.interior}`);
    expect(coop!.interior).toBeTruthy();
  }, 120_000);

  it('buys a hen from Bram, feeds her, and she lays', async () => {
    const ranching = h.g.systems.get('ranching') as unknown as { animalsIn(b: string): { id: string; species: string }[]; feedIn(b: string, f: string): number };
    await h.call('ranch.buy', { species: 'hen', home: bid });
    expect(ranching.animalsIn(bid).length).toBe(1);
    // hay into the coop's trough, by hand (the interior trough behaviour)
    const b = h.g.systems.get('building') as unknown as { ensureInterior(b: string): { id: string } | null; home(b: string): { interior?: string } };
    b.ensureInterior(bid);
    const int = h.map(b.home(bid).interior!);
    const trough = int.objectsOf('feed_trough')[0]!;
    expect(trough).toBeTruthy();
    h.travel(int.id, undefined, trough.tx, trough.ty + 1);
    h.stand(trough.tx, trough.ty + 1, 'up');
    h.hold(h.g.content.animals.find('hen')!.feed ?? 'grain_mash', 20);
    await h.interact(trough.tx, trough.ty);
    let eggs = 0;
    for (let n = 0; n < 7 && !eggs; n++) {
      h.travel(int.id, undefined, trough.tx, trough.ty + 1);
      const a = ranching.animalsIn(bid)[0]!;
      try { await h.call('ranch.pet' as never, { aid: a.id }); } catch { /* petting is an interact */ }
      await sleepTonight();
      eggs = int.objectsOf('animal_product').length + int.objectsOf('nest_box').reduce((s, o) => s + ((o.state.eggs as unknown[]) ?? []).length, 0);
    }
    step(`eggs laid: ${eggs}`);
    expect(eggs).toBeGreaterThan(0);
    const egg = int.objectsOf('animal_product')[0];
    if (egg) {
      h.emptyHands();
      h.travel(int.id, undefined, egg.tx, egg.ty + 1);
      h.stand(egg.tx, egg.ty + 1, 'up');
      await h.interact(egg.tx, egg.ty);
      expect(h.count('hen_egg') + h.count('double_yolk_egg')).toBeGreaterThan(0);
    }
  }, 120_000);

  it('catches a first fish on the farm pond through the real cast → bite → fight → replay', async () => {
    h.travel('farm', 'start');
    const m = h.map('farm');
    // a land tile with water straight north of it
    let spot: [number, number] | null = null;
    for (let ty = 2; ty < m.height - 1 && !spot; ty++) for (let tx = 1; tx < m.width - 1 && !spot; tx++) {
      if (m.isWater(tx, ty - 1) && m.isWater(tx, ty - 2) && !m.isWater(tx, ty) && m.isFree(tx, ty)) spot = [tx, ty];
    }
    expect(spot).toBeTruthy();
    const [tx, ty] = spot!;
    h.stand(tx, ty, 'up');
    h.hold('fishing_rod_bamboo');
    if (!h.me.held || h.g.content.items.find(h.me.held.id)?.tool?.kind !== 'fishing_rod') {
      const rod = h.g.content.items.all().find((i) => i.tool?.kind === 'fishing_rod')!;
      h.hold(rod.id);
    }
    await h.g.net.call('player.use', { tx, ty: ty - 1, charge: 1, facing: 'up' });
    await h.t.flush();
    const lineStore = h.g.state.perPlayer<{ phase: string; seq: number; kind: string; catchId: string; t: { biteAt: number; nibbles: number[] }; fight: unknown }>('fishing.line', () => ({}) as never).of(h.me);
    expect(lineStore.value.phase).toBe('wait');
    const fish = h.g.content.fish.all().find((f) => !f.legendary)!;
    lineStore.update((d) => { d.catchId = fish.id; d.kind = 'fish'; d.t.biteAt = h.g.now; d.t.nibbles = []; });
    h.t.frames(3);
    expect(lineStore.value.phase).toBe('bite');
    expect((await h.call<{ phase: string }>('fishing.hook', { seq: lineStore.value.seq })).phase).toBe('fight');
    const L = lineStore.value as unknown as { seq: number; fight: Parameters<typeof playFight>[0] };
    const run = playFight(L.fight, anglerBot());
    h.g.debug.run('fish freeze on');
    h.t.run(run.steps / 60 + 0.1);
    const res = await h.call<{ outcome: string }>('fishing.finish', { seq: L.seq, toggles: run.toggles, steps: run.steps });
    h.g.debug.run('fish freeze off');
    step(`fish ${fish.id}: ${res.outcome}`);
    expect(res.outcome).toBe('caught');
    expect(h.count(fish.id)).toBeGreaterThan(0);
  }, 60_000);

  it('descends the Hollow Stair to floor 5: slays a monster on the way and lights the floor-5 waypoint', async () => {
    const depths = h.g.systems.get('depths') as unknown as { revealStairs(m: string, tx?: number, ty?: number): boolean; litWaypoints(): number[] };
    const combat = h.g.systems.get('combat') as unknown as { spawn(m: string, id: string, x: number, y: number): { id: number } | null };
    at(1000);
    h.me.restore(270, 200);
    await h.call('depths.enter', { floor: 1 });
    h.secs(0.5);
    expect(h.me.entity.mapId).toBe('depths:1');
    let slain = 0;
    const off = h.g.events.on('monster:slain', () => { slain++; });
    for (let f = 1; f < 5; f++) {
      const map = h.map();
      if (f === 1) {
        // a weak monster in front of the player, then swings until it falls
        h.hold('copper_shortblade');
        const e = h.me.entity;
        const mons = h.g.content.monsters.all().filter((m) => !m.boss).sort((a, b) => a.hp - b.hp);
        combat.spawn(map.id, mons[0]!.id, e.x, e.y - 22);
        h.t.frames(2);
        for (let i = 0; i < 30 && !slain; i++) {
          try { await h.call('combat.swing', { ang: -Math.PI / 2, x: e.x, y: e.y, item: 'copper_shortblade' }); } catch { /* speed gate */ }
          h.secs(0.6);
        }
      }
      depths.revealStairs(map.id);
      const st = map.objectsOf('depths.stairs_down')[0]!;
      expect(st, `stairs on floor ${f}`).toBeTruthy();
      h.stand(st.tx, st.ty + 1, 'up');
      h.emptyHands();
      await h.interact(st.tx, st.ty);
      h.secs(0.5);
      expect(h.me.entity.mapId).toBe(`depths:${f + 1}`);
    }
    off();
    step(`slain ${slain}`);
    expect(slain).toBeGreaterThan(0);
    const wp = h.map().objectsOf('depths.waypoint')[0]!;
    expect(wp, 'floor 5 has its waypoint').toBeTruthy();
    h.stand(wp.tx, wp.ty + 1, 'up');
    await h.interact(wp.tx, wp.ty);
    expect(depths.litWaypoints()).toContain(5);
    // back up to the surface
    h.travel('farm', 'start');
  }, 120_000);

  it('levels Farming to 5, chooses a path, and the perk applies', async () => {
    const sk = h.g.systems.get('skills');
    h.g.events.emit('skill:xp', { player: h.me.id, skill: 'farming', amount: 2200, source: 'test' });
    expect(sk.level(h.me, 'farming')).toBeGreaterThanOrEqual(5);
    expect(sk.pendingPerks(h.me).some((p) => p.skill === 'farming' && p.level === 5)).toBe(true);
    await h.call('skills.choosePerk', { skill: 'farming', perk: 'farming.5a' });
    expect(sk.hasPerk(h.me, 'farming.5a')).toBe(true);
    expect(sk.saleMultiplier(h.me, h.g.content.items.find('radish')!)).toBeCloseTo(1.1);
  });

  it('donates something to Dorian\'s Archive', async () => {
    const alm = h.g.systems.get('almanac') as unknown as { wanted(id: string): boolean; isDonated(id: string): boolean };
    const item = h.g.content.items.all().find((i) => alm.wanted(i.id))!;
    expect(item).toBeTruthy();
    h.travel('int.archive', 'entry');
    h.me.inventory.set(21, { id: item.id, qty: 1 });
    await h.call('archive.donate', { slot: 21 });
    expect(alm.isDonated(item.id)).toBe(true);
  });

  it('cooks a dish at a stove and brews a cup of tea at a tea table', async () => {
    const crafting = h.g.systems.get('crafting');
    h.travel('farm', 'start');
    const placeStation = (type: string): WorldObject => {
      const [tx, ty] = freeFarmTile(2);
      const o = h.map('farm').placeObject(type, tx, ty, {}, h.me)!;
      expect(o, type).toBeTruthy();
      h.stand(tx, ty + 1, 'up');
      return o;
    };
    const cook = h.g.content.recipes.all().find((r) => r.kind === 'cook' && crafting.knows(h.me, r.id) && r.inputs.every((i) => i.id))!;
    expect(cook, 'a known recipe to cook').toBeTruthy();
    const stove = placeStation('furn.stove');
    giveIngredients(cook);
    await h.call('crafting.craft', { recipe: cook.id, station: 'kitchen', uid: stove.uid, times: 1 });
    expect(h.count(cook.output.id)).toBeGreaterThan(0);
    const brew = h.g.content.recipes.all().find((r) => r.kind === 'brew' && r.inputs.every((i) => i.id))!;
    crafting.learn(h.me, brew.id);
    const table = placeStation('furn.tea_table');
    giveIngredients(brew);
    await h.call('crafting.craft', { recipe: brew.id, station: 'tea_table', uid: table.uid, times: 1 });
    step(`cooked ${cook.output.id}, brewed ${brew.output.id}`);
    expect(h.count(brew.output.id)).toBeGreaterThan(0);
  });

  it('save + reload keeps the coop interior, the hen, the lit lantern and the waypoint', async () => {
    const b = h.g.systems.get('building') as unknown as { home(b: string): { interior?: string } };
    const int = h.map(b.home(bid).interior!);
    const chestAt = (() => { for (let y = 1; y < int.height; y++) for (let x = 1; x < int.width; x++) if (int.isFree(x, y) && !int.objectAt(x, y) && int.canPlace('chest', x, y)) return [x, y] as const; return null; })();
    expect(chestAt).toBeTruthy();
    const placed = int.placeObject('chest', chestAt![0], chestAt![1], {}, h.me);
    expect(placed).toBeTruthy();
    await h.t.saveAndReload();
    const rites = h.g.systems.get('rites');
    expect(rites.lit('loam')).toBe(true);
    const int2 = h.g.world.map((h.g.systems.get('building') as unknown as { home(b: string): { interior?: string } }).home(bid).interior!);
    expect(int2.objectAt(chestAt![0], chestAt![1])?.type, 'player-placed chest in the coop survives a reload').toBe('chest');
    expect((h.g.systems.get('ranching') as unknown as { animalsIn(b: string): unknown[] }).animalsIn(bid).length).toBe(1);
    expect((h.g.systems.get('depths') as unknown as { litWaypoints(): number[] }).litWaypoints()).toContain(5);
    step(log.join(' | '));
  }, 60_000);

  it('no errors were reported by the systems', () => {
    const errs = h.errors().filter((e) => !/festivals|guide|living|story|scenes/.test(e));
    expect(errs).toEqual([]);
  });
});

void TILE;
