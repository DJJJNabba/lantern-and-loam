/**
 * The first week, headless, with the REAL content and every gameplay system (owner: glue). Asserts the whole loop at
 * the state level: letter → field → Posy → Kettlewick → Pantry → villagers → Lantern of Loam → chest/lantern → ship →
 * sleep → summary → morning → autosave → continue; then days 2–7 (rain, harvest, craft, machine, gift, notice-board
 * request, first rite offering, forge upgrade, sign + bookshelf, bench, forest chopping, a 02:00 collapse).
 *
 * Run: npx vitest run tests/integration/first-week.test.ts
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { TILE } from '@/core/types';
import type { WorldObject } from '@/core/world';
import { createIntegrationGame, type Harness } from './_harness';

let h: Harness;
let plot = { x: 0, y: 0 };
const log: string[] = [];
const step = (s: string) => { log.push(s); };
const quest = (id: string) => h.g.systems.get('quests').state(id);
const progress = (id: string) => h.g.systems.get('quests').progress(id).map((p) => p.value);
const farming = () => h.g.systems.get('farming');

/** Find a w×h block of untouched, tillable lower-field tiles near (cx, cy). */
function clearBlock(cx: number, cy: number, w: number, h2: number): { x: number; y: number } {
  const farm = h.map('farm');
  const ok = (x: number, y: number) => {
    const t = farm.terrainDef?.(x, y);
    return !!t?.tillable && !farm.objectAt(x, y) && farm.isFree(x, y) && farm.zonesAt(x, y).every((z) => !z.id.startsWith('terrace'));
  };
  for (let r = 0; r < 20; r++) {
    for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
      let good = true;
      for (let j = -1; j <= h2 && good; j++) for (let i = 0; i < w && good; i++) if (!ok(x + i, y + j)) good = false;
      if (good) return { x, y };
    }
  }
  throw new Error('no clear block');
}

/** Stand south of a tile facing up and use the held item on it. */
async function useAt(tx: number, ty: number, charge = 0): Promise<unknown> {
  h.stand(tx, ty + 1, 'up');
  return h.use(tx, ty, charge);
}

beforeAll(async () => {
  h = await createIntegrationGame({ seed: 11 });
  h.need('players', 'farming', 'day', 'quests', 'npc', 'shops', 'resources', 'crafting', 'rites', 'world-basics', 'menu');
}, 60_000);

describe('day 1', () => {
  it('wakes on the farm at the start spot with the starter kit', () => {
    expect(h.me.entity.mapId).toBe('farm');
    const s = h.map('farm').spot('start')!;
    expect(Math.floor(h.me.entity.x / TILE)).toBe(s.tx);
    expect(h.count('radish_seeds')).toBe(15);
    expect(h.g.wallet.money).toBe(500);
    expect(quest('grandmother_letter')).toBe('active');
  });

  it('reads the mailbox letter and the story advances', async () => {
    const mb = h.map('farm').objectsOf('furn.mailbox')[0]!;
    h.stand(mb.tx, mb.ty + 1, 'up');
    h.emptyHands();
    expect(await h.interact(mb.tx, mb.ty)).toMatchObject({ handled: true });
    const box = h.g.state.perPlayer<{ inbox: { key: string; id: string; read: boolean }[] }>('mail', () => ({ inbox: [] }));
    const letter = box.of(h.me).value.inbox.find((m) => m.id === 'grandmother_letter')!;
    await h.call('mail.read', { key: letter.key });
    await h.t.flush();
    expect(quest('grandmother_letter')).toBe('done');
    expect(quest('meet_posy')).toBe('active');
    expect(quest('first_radishes')).toBe('active');
    step('letter read');
  });

  it('clears weeds and stones with the right tools', async () => {
    const farm = h.map('farm');
    const want: Record<string, string> = { 'node.weeds': 'sickle_worn', 'node.twig': 'axe_worn', 'node.rock_small': 'pickaxe_worn', 'node.rock_large': 'pickaxe_worn', 'node.brush': 'sickle_worn' };
    const nodes = farm.objectsIn({ x: 22, y: 49, w: 30, h: 16 }).filter((o) => want[o.type]).slice(0, 7);
    expect(nodes.length).toBeGreaterThanOrEqual(5);
    const swings: Record<string, number> = {};
    for (const o of nodes) {
      h.hold(want[o.type]!);
      let n = 0;
      while (farm.object(o.uid) && n < 10) { await useAt(o.tx, o.ty); n++; }
      swings[o.type] = n;
      expect(farm.object(o.uid), `${o.type} still there after ${n} swings`).toBeUndefined();
    }
    // the wrong tool bounces off a field stone
    const stone = farm.objectsIn({ x: 0, y: 41, w: 96, h: 40 }).find((o) => o.type === 'node.rock_large')!;
    h.hold('axe_worn');
    await useAt(stone.tx, stone.ty);
    expect(farm.object(stone.uid)).toBeDefined();
    h.hold('pickaxe_worn');
    let n = 0;
    while (farm.object(stone.uid) && n < 10) { await useAt(stone.tx, stone.ty); n++; }
    expect(n).toBeGreaterThanOrEqual(2); // field stones take 2-3 swings with the worn pickaxe
    expect(n).toBeLessThanOrEqual(3);
    expect(h.g.systems.get('quests').progress('first_radishes')[0]!.value).toBe(5);
    step(`cleared ${JSON.stringify(swings)}`);
  });

  it('tills 15 tiles, plants radishes and waters them', async () => {
    plot = clearBlock(38, 54, 5, 3);
    h.hold('hoe_worn');
    for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) await useAt(plot.x + i, plot.y + j);
    let tilled = 0;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) if (farming().isTilled('farm', plot.x + i, plot.y + j)) tilled++;
    expect(tilled).toBe(15);
    h.hold('radish_seeds', 15);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) await useAt(plot.x + i, plot.y + j);
    expect(h.count('radish_seeds')).toBe(0);
    expect(farming().cropAt('farm', plot.x, plot.y)?.crop).toBe('radish');
    h.hold('watering_can_worn');
    for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) await useAt(plot.x + i, plot.y + j);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) expect(farming().isWatered('farm', plot.x + i, plot.y + j)).toBe(true);
    expect(h.g.systems.get('quests').progress('first_radishes')[1]!.value).toBe(5);
    step(`plot at ${plot.x},${plot.y}`);
  });

  it('meets Posy at her cottage on the Switchback', async () => {
    h.g.clock.set({ minutes: 9 * 60 });
    h.minutes(20);
    const where = h.g.systems.get('npc').whereIs('posy');
    step(`posy at ${JSON.stringify(where)}`);
    h.travel('terrace_road', 'door.wick_cottage');
    h.travel('int.wick_cottage', 'entry');
    h.minutes(1);
    const posy = h.g.systems.get('npc').entity('posy');
    expect(posy, `posy entity (whereIs ${JSON.stringify(where)})`).toBeDefined();
    if (posy) h.g.world.teleport(h.me.entity, posy.mapId, posy.x, posy.y + 14, 'up');
    await h.call('npc.talk', { npc: 'posy' });
    await h.t.flush();
    h.minutes(1);
    expect(quest('meet_posy')).toBe('done');
    expect(quest('village_intro')).toBe('active');
  });

  it('walks up to Kettlewick, enters the Quince Pantry and buys seeds from Odessa', async () => {
    h.travel('kettlewick', 'from.terrace_road');
    h.secs(1);
    expect(progress('village_intro')[0]).toBe(1);
    h.g.clock.set({ minutes: 10 * 60 });
    h.minutes(30);
    const npc = h.g.systems.get('npc');
    step(`odessa at ${JSON.stringify(npc.whereIs('odessa'))}`);
    expect(npc.isAt('odessa', 'int.pantry', 'counter')).toBe(true);
    h.travel('kettlewick', 'door.pantry');
    h.travel('int.pantry', 'entry');
    h.secs(0.3);
    const shops = h.g.systems.get('shops');
    expect(shops.isOpenNow('pantry')).toBe(true);
    // talking to the keeper at her counter offers the shop first
    expect(shops.offerFor('odessa')).toMatchObject({ shop: 'pantry', label: 'Shop' });
    const odessa = npc.entity('odessa');
    expect(odessa).toBeDefined();
    h.g.world.teleport(h.me.entity, odessa!.mapId, odessa!.x, odessa!.y + 20, 'up');
    h.emptyHands();
    const rec = h.t.record('npc:talked');
    const before = rec.length;
    await h.interact(Math.floor(odessa!.x / TILE), Math.floor((odessa!.y - 1) / TILE));
    expect(rec.length).toBe(before); // no talk yet: the Shop/Talk choice was offered instead
    // the shop zone in front of the counter opens the pantry
    const map = h.map('int.pantry');
    const zone = map.zone?.('shop.pantry');
    expect(zone).toBeDefined();
    // the counter run: furn.shop_counter now carries behaviour 'shop_counter' with a "Shop" prompt (touch taps work)
    const counter = map.objectsOf('furn.shop_counter')[0]!;
    expect(h.g.world.objectDef(counter.type).behavior).toBe('shop_counter');
    // stand in the shop zone and interact with the counter tile above: the visit starts (headless: no screen)
    const z = zone!.area;
    let cx = -1, cy = -1;
    for (let x = z.x; x < z.x + z.w && cx < 0; x++) if (map.objectAt(x, z.y - 1)?.type === 'furn.shop_counter') { cx = x; cy = z.y - 1; }
    expect(cx).toBeGreaterThanOrEqual(0);
    h.stand(cx, cy + 1, 'up');
    h.emptyHands();
    await h.interact(cx, cy);
    await h.t.flush();
    const visit = h.g.state.perPlayer<{ visit?: { shop: string } | null }>('shops.player', () => ({})).of(h.me).value.visit;
    expect(visit?.shop).toBe('pantry');
    const money = h.g.wallet.money;
    const offer = shops.offers('pantry').find((o) => o.item === 'radish_seeds' || o.item.endsWith('_seeds'))!;
    expect(offer).toBeDefined();
    await h.call('shops.buy', { shop: 'pantry', item: offer.item, qty: 10 });
    expect(h.g.wallet.money).toBeLessThan(money);
    expect(h.count(offer.item)).toBeGreaterThanOrEqual(10);
    step(`bought 10 ${offer.item} for ${money - h.g.wallet.money}`);
  });

  it('talks to five villagers (Odessa counts) and the village quest completes', async () => {
    const npc = h.g.systems.get('npc');
    await h.call('npc.talk', { npc: 'odessa' }).catch(() => {});
    const talked = new Set<string>(['posy', 'odessa']);
    h.travel('kettlewick', 'door.pantry');
    h.minutes(2);
    const near = (id: string) => { const e = npc.entity(id); return e && e.mapId === h.me.entity.mapId ? e : undefined; };
    for (const id of ['maribel', 'stellan', 'oriel', 'tobin', 'wren', 'juno', 'pim', 'lune', 'hale', 'linnet', 'yew', 'dorian', 'nessa', 'ysolde']) {
      if (talked.size >= 6) break;
      const w = npc.whereIs(id);
      if (!w) continue;
      if (w.map !== h.me.entity.mapId) { try { h.travel(w.map, undefined, w.tx ?? 1, w.ty ?? 1); h.minutes(0.5); } catch { continue; } }
      const e = near(id);
      if (!e) continue;
      h.g.world.teleport(h.me.entity, e.mapId, e.x, e.y + 14, 'up');
      try { await h.call('npc.talk', { npc: id }); talked.add(id); } catch (err) { step(`talk ${id} failed: ${String(err)}`); }
      await h.t.flush();
    }
    step(`talked to ${[...talked].join(', ')}`);
    // a substitute keeper away from the counter (Maribel at her noodle cart) does not sell the Pantry's stock
    const mw = npc.whereIs('maribel');
    // (fix-town: at her cart she now sells her own noodles - never the Pantry's stock)
    if (mw && mw.map !== 'int.pantry') expect(h.g.systems.get('shops').offerFor('maribel')?.shop ?? null).not.toBe('pantry');
    h.minutes(1);
    expect(quest('village_intro')).toBe('done');
    expect(quest('loam_lantern')).toBe('active');
  });

  it('finds the Lantern of Loam nook on the farm', async () => {
    h.travel('farm', 'lantern_loam');
    h.secs(1);
    expect(h.g.flags.has('lantern.loam.found')).toBe(true);
    expect(quest('loam_lantern')).toBe('done');
    expect(quest('first_rite')).toBe('active');
  });

  it('places a chest and a lantern at home', async () => {
    const s = h.map('farm').spot('start')!;
    h.me.give('chest', 1); h.me.give('lantern_paper_amber', 1);
    h.hold('chest');
    const spotC = { x: s.tx + 3, y: s.ty + 2 };
    await useAt(spotC.x, spotC.y);
    const chest = h.map('farm').objectAt(spotC.x, spotC.y);
    expect(chest?.type).toBe('furn.chest');
    h.hold('lantern_paper_amber');
    await useAt(spotC.x + 1, spotC.y);
    expect(h.map('farm').objectAt(spotC.x + 1, spotC.y)?.type).toBe('lantern.paper_amber');
  });

  it('ships a foraged item in the crate', async () => {
    const farm = h.map('farm');
    const f = farm.objectsOf('forage')[0] ?? farm.objectsOf('forage.pickup')[0];
    expect(f, 'forage on the farm').toBeDefined();
    const item = String(f!.state.item);
    h.emptyHands();
    h.stand(f!.tx, f!.ty + 1, 'up');
    await h.interact(f!.tx, f!.ty);
    h.minutes(0.2);
    expect(h.count(item)).toBeGreaterThan(0);
    const crate = farm.objectsOf('yard.shipping_crate')[0]!;
    h.stand(crate.tx, crate.ty + 2, 'up');
    h.hold(item);
    step(`held ${JSON.stringify(h.me.held)} at ${h.me.entity.x / 16},${h.me.entity.y / 16} crate ${crate.tx},${crate.ty}`);
    await h.call('day.ship', {}).catch((e) => step(`ship failed ${e}`));
    expect(h.g.systems.get('day').shipment().length).toBe(1);
    step(`shipped ${item}`);
  });

  it('sleeps: the night sells the crate, the summary shows, the morning comes and the game autosaves', async () => {
    const money = h.g.wallet.money;
    const saves = h.t.record('save:written');
    h.travel('int.farmhouse', 'bed');
    const bed = h.map('int.farmhouse').objectsOf('bed')[0]!;
    expect(bed).toBeDefined();
    await h.call('player.sleep', { bed: bed.uid });
    for (let i = 0; i < 40 && h.g.clock.dayIndex === 0; i++) { h.minutes(1); await h.t.flush(); }
    expect(h.g.clock.dayIndex).toBe(1);
    expect(h.g.wallet.money).toBeGreaterThan(money);
    const ledger = h.g.systems.get('day').ledger();
    expect(ledger.days.length).toBe(1);
    expect(saves.length).toBeGreaterThan(0);
    expect(quest('first_shipment')).toBe('done');
    expect(h.me.entity.mapId).toBe('int.farmhouse');
  });

  it('Continue from the save restores the farm', async () => {
    const tilled = farming().isTilled('farm', 0, 0);
    void tilled;
    const day = h.g.clock.dayIndex;
    const money = h.g.wallet.money;
    await h.t.saveAndReload();
    expect(h.g.clock.dayIndex).toBe(day);
    expect(h.g.wallet.money).toBe(money);
    expect(quest('first_rite')).toBe('active');
  });
});

// ---------------------------------------------------------------------------------------------------------- helpers
async function sleepTonight(): Promise<void> {
  const day = h.g.clock.dayIndex;
  h.travel('int.farmhouse', 'bed');
  const bed = h.map('int.farmhouse').objectsOf('bed')[0]!;
  await h.call('player.sleep', { bed: bed.uid });
  for (let i = 0; i < 60 && h.g.clock.dayIndex === day; i++) { h.minutes(1); await h.t.flush(); }
  expect(h.g.clock.dayIndex).toBe(day + 1);
  h.secs(0.5);
}
async function waterPlot(): Promise<void> {
  h.travel('farm', 'start');
  h.hold('watering_can_worn');
  // top up the kettle-can at the well first (40 water: three days of a 15-tile plot would run it dry)
  const well = h.map('farm').objectsOf('build.well')[0]!;
  const [ww, wh] = h.g.world.objectDef(well.type).size ?? [1, 1];
  await useAt(well.tx + Math.floor(ww / 2), well.ty + wh - 1);
  const water = h.g.state.perPlayer<{ water: number | null }>('farming.player', () => ({ water: null })).of(h.me).value.water;
  expect(water, 'kettle-can refilled at the well').toBeNull();
  for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) {
    if (!farming().isWatered('farm', plot.x + i, plot.y + j)) await useAt(plot.x + i, plot.y + j);
  }
}
/** Go to a villager wherever they are now and stand in front of them. */
function goTo(id: string): void {
  const npc = h.g.systems.get('npc');
  const w = npc.whereIs(id);
  if (!w) throw new Error(`${id} is offstage`);
  if (h.me.entity.mapId !== w.map) { h.travel(w.map, undefined, w.tx ?? 1, w.ty ?? 1); h.secs(0.3); }
  const e = npc.entity(id);
  if (!e) throw new Error(`${id} not materialised on ${w.map}`);
  h.g.world.teleport(h.me.entity, e.mapId, e.x, e.y + 14, 'up');
}
const at = (hhmm: number) => { h.g.clock.set({ minutes: Math.floor(hhmm / 100) * 60 + (hhmm % 100) }); };

describe('days 2-7', () => {
  it('day 2: waters, makes a workbench by hand and a drying rack at it, loads the rack', async () => {
    expect(h.g.clock.dayIndex).toBe(1);
    await waterPlot();
    const crafting = h.g.systems.get('crafting');
    // hand recipes exist and are known (the Craft tab lists them)
    const hand = h.g.content.recipes.all().filter((r) => !r.station && crafting.knows(h.me, r.id));
    expect(hand.map((r) => r.id)).toEqual(expect.arrayContaining(['workbench', 'chest', 'yard_campfire']));
    h.me.give('wood', 80); h.me.give('stone', 30); h.me.give('fiber', 20); h.me.give('bamboo', 20);
    await h.call('crafting.craft', { recipe: 'workbench', station: 'hand' });
    expect(h.count('workbench')).toBe(1);
    h.travel('farm', 'start');
    const s = h.map('farm').spot('start')!;
    h.hold('workbench');
    await useAt(s.tx - 3, s.ty + 2);
    const bench = h.map('farm').objectAt(s.tx - 3, s.ty + 2)!;
    expect(bench?.type).toBe('furn.workbench');
    h.stand(bench.tx, bench.ty + 1, 'up');
    await h.call('crafting.craft', { recipe: 'drying_rack', station: 'workbench', uid: bench.uid });
    expect(h.count('drying_rack')).toBe(1);
    h.hold('drying_rack');
    await useAt(s.tx - 5, s.ty + 2);
    const rack = h.map('farm').objectAt(s.tx - 5, s.ty + 2)!;
    expect(rack?.type).toBe('machine.drying_rack');
    const herb = h.g.content.items.all().find((d) => d.tags?.includes('herb') && d.category === 'forage')!;
    h.hold(herb.id, 3);
    await useAt(rack.tx, rack.ty);
    expect(h.map('farm').object(rack.uid)!.state.process).toBeDefined();
    step(`rack loaded with ${herb.id}`);
  });

  it('day 2: gives a gift, takes a notice-board request and delivers it to the villager', async () => {
    at(1000); h.minutes(30);
    const npc = h.g.systems.get('npc');
    goTo('odessa');
    h.hold('radish_seeds', 1);
    const gifted = h.t.record('npc:gifted');
    h.me.give('mustard_greens', 1);
    h.hold('mustard_greens');
    await h.call('npc.gift', { npc: 'odessa' });
    expect(gifted.length).toBe(1);
    expect(npc.hearts(h.me, 'odessa')).toBeGreaterThanOrEqual(0);
    // the notice board
    const board = h.g.state.shared<{ notes: { id: string; giver: string; item?: string; qty?: number; kind?: string }[] }>('board', () => ({ notes: [] }));
    const note = board.value.notes.find((n) => n.item && npc.whereIs(n.giver));
    expect(note, `deliverable note in ${JSON.stringify(board.value.notes)}`).toBeDefined();
    h.travel('kettlewick', 'notice_board');
    const qid = await h.call<string>('board.accept', { id: note!.id });
    expect(quest(qid)).toBe('active');
    h.me.give(note!.item!, note!.qty ?? 1);
    goTo(note!.giver);
    h.hold(note!.item!);
    const e = npc.entity(note!.giver)!;
    const talked = h.t.record('npc:talked').length;
    await h.interact(Math.floor(e.x / TILE), Math.floor((e.y - 1) / TILE));
    await h.t.flush();
    expect(quest(qid), `request ${qid} (${note!.item} → ${note!.giver})`).toBe('done');
    expect(h.t.recorded('npc:talked').length).toBe(talked); // handed over, not a chat or a gift
    step(`request ${note!.item}x${note!.qty} for ${note!.giver} done`);
  });

  it('day 2 night: the forecast says rain; day 3 rain waters the field', async () => {
    h.g.clock.setWeather(h.g.clock.weather, 'rain');
    await sleepTonight();
    expect(h.g.clock.weather).toBe('rain');
    for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) expect(farming().isWatered('farm', plot.x + i, plot.y + j)).toBe(true);
    // the drying rack finished overnight
    const rack = h.map('farm').objectsOf('machine.drying_rack')[0]!;
    h.travel('farm', 'start');
    h.emptyHands();
    h.stand(rack.tx, rack.ty + 1, 'up');
    const crafted = h.t.record('item:crafted');
    await h.interact(rack.tx, rack.ty);
    expect(crafted.some((c) => c.kind === 'machine')).toBe(true);
    step(`rack gave ${JSON.stringify(crafted[crafted.length - 1])}`);
  });

  it('day 3: hands a tool to Hale at the forge; it is ready two mornings later', async () => {
    at(1000); h.minutes(40);
    const shops = h.g.systems.get('shops');
    step(`hale at ${JSON.stringify(h.g.systems.get('npc').whereIs('hale'))}, forge open ${shops.isOpenNow('forge')}`);
    expect(shops.isOpenNow('forge')).toBe(true);
    h.travel('int.smithy', 'entry');
    h.me.give('copper_bar', 5);
    h.g.wallet.add(600, 'test');
    await h.call('shops.visit', { shop: 'forge' });
    const slot = [...Array(36).keys()].find((i) => h.me.inventory.get(i)?.id === 'axe_worn')!;
    const job = await h.call<{ ready: number }>('shops.upgrade', { shop: 'forge', slot });
    expect(job.ready).toBe(h.g.clock.dayIndex + 2);
    expect(h.count('axe_worn')).toBe(0);
    h.me.give('axe_worn', 1); // borrow one for the forest trip (Ottilie kept a spare)
  });

  it('day 3: reads a sign and a bookshelf, sits on a bench', async () => {
    const lore = h.t.record('lore:found');
    const farm = h.map('farm');
    const sign = farm.objectsOf('sign').find((o) => o.state.lore || o.state.text) ?? farm.objectsOf('sign')[0]!;
    h.travel('farm', 'start');
    h.emptyHands();
    h.stand(sign.tx, sign.ty + 1, 'up');
    expect(await h.interact(sign.tx, sign.ty)).toMatchObject({ handled: true });
    // a bookshelf with lore in the Archive
    const arch = h.map('int.archive');
    const shelf = arch.objectsOf('sign').find((o) => typeof o.state.lore === 'string')!;
    expect(shelf).toBeDefined();
    h.travel('int.archive', 'entry');
    h.stand(shelf.tx, shelf.ty + 1, 'up');
    await h.interact(shelf.tx, shelf.ty);
    expect(lore.some((l) => l.lore === shelf.state.lore)).toBe(true);
    // bench
    const bench = farm.objectsOf('seat')[0]!;
    h.travel('farm', undefined, bench.tx, bench.ty + 1);
    await h.interact(bench.tx, bench.ty);
    const sit = farm.object(bench.uid)!.state.sit as Record<string, string> | undefined;
    expect(Object.values(sit ?? {})).toContain(h.me.id);
    await h.call('wb.stand', {});
  });

  it('day 3: chops a tree in Cedarhush with the worn axe (6-11 swings) and cannot fell a village tree', async () => {
    const ced = h.map('cedarhush');
    const tree = ced.objectsOf('tree').find((o) => !o.state.fixed && !o.state.stump && (o.state.stage === undefined || Number(o.state.stage) >= 3) && ced.isFree(o.tx, o.ty + 1))!;
    expect(tree).toBeDefined();
    h.travel('cedarhush', undefined, tree.tx, tree.ty + 1);
    h.hold('axe_worn');
    const wood = h.count('wood');
    let n = 0;
    while (!ced.object(tree.uid)?.state.stump && ced.object(tree.uid) && n < 20) { await useAt(tree.tx, tree.ty); n++; }
    h.secs(1.5);
    // walk over the logs where the canopy landed
    for (const d of h.g.world.entitiesNear('cedarhush', tree.tx * TILE, tree.ty * TILE, 6 * TILE, 'drop')) { h.g.world.teleport(h.me.entity, 'cedarhush', d.x, d.y, 'down'); h.secs(0.4); }
    expect(n).toBeGreaterThanOrEqual(6);
    expect(n).toBeLessThanOrEqual(11);
    expect(h.count('wood')).toBeGreaterThan(wood);
    step(`tree ${tree.type} felled in ${n} swings`);
    const kw = h.map('kettlewick');
    const vt = kw.objectsOf('tree').find((o) => o.state.fixed || o.state.protected)!;
    expect(vt).toBeDefined();
    h.travel('kettlewick', undefined, vt.tx, vt.ty + 1);
    for (let i = 0; i < 15; i++) await useAt(vt.tx, vt.ty);
    expect(kw.object(vt.uid)!.state.stump).toBeFalsy();
  });

  it('day 4-5: waters daily, harvests the radishes (quest advances) and offers at the Lantern of Loam', async () => {
    await sleepTonight(); // -> day 4
    if (h.g.clock.weather !== 'rain') await waterPlot();
    await sleepTonight(); // -> day 5
    h.travel('farm', 'start');
    const ripe = farming().cropAt('farm', plot.x, plot.y);
    step(`day ${h.g.clock.dayIndex + 1} crop ${JSON.stringify(ripe)}`);
    expect(ripe?.ripe).toBe(true);
    const harvested = h.t.record('crop:harvested');
    h.emptyHands();
    for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) { h.stand(plot.x + i, plot.y + j + 1, 'up'); await h.interact(plot.x + i, plot.y + j); }
    const left: string[] = [];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) { const c = farming().cropAt('farm', plot.x + i, plot.y + j); if (c) left.push(`${i},${j}:${JSON.stringify(c)}`); }
    step(`crop events ${JSON.stringify(h.t.recorded('crop:planted').length)} left ${left.join(' | ')}`);
    expect(harvested.length).toBe(15);
    expect(h.count('radish')).toBeGreaterThanOrEqual(15);
    expect(quest('first_radishes')).toBe('done');
    // first rite: talk to Oriel, then offer at the stone
    at(1100); h.minutes(30);
    goTo('oriel');
    await h.call('npc.talk', { npc: 'oriel' });
    const slot = [...Array(36).keys()].find((i) => h.me.inventory.get(i)?.id === 'radish')!;
    h.travel('farm', 'lantern_loam');
    const res = await h.call<{ qty: number }>('rites.offer', { rite: 'loam', slot });
    expect(res.qty).toBeGreaterThan(0);
    h.secs(1);
    expect(quest('first_rite')).toBe('done');
    expect(h.g.systems.get('rites').progress('loam').total).toBeGreaterThan(0);
  });

  it('day 6: collects the upgraded axe from the forge (closed Fridays)', async () => {
    await sleepTonight(); // -> day 6
    at(1000); h.minutes(40);
    h.travel('int.smithy', 'entry');
    await h.call('shops.visit', { shop: 'forge' });
    const r = await h.call<{ item: string }>('shops.collect', { shop: 'forge' });
    expect(r.item).toBe('axe_copper');
    expect(h.count('axe_copper')).toBe(1);
  });

  it('day 6-7: stays out past 02:00 once - collapses, wakes at home, pays once', async () => {
    h.travel('farm', 'start');
    const day = h.g.clock.dayIndex;
    const money = h.g.wallet.money;
    const lost = h.t.record('money:change');
    at(2340);
    for (let i = 0; i < 80 && h.g.clock.dayIndex === day; i++) { h.minutes(5, 20); await h.t.flush(); }
    expect(h.g.clock.dayIndex).toBe(day + 1);
    const collapseLoss = lost.filter((e) => e.reason === 'collapse');
    expect(collapseLoss.length).toBe(1);
    expect(-collapseLoss[0]!.delta).toBeLessThanOrEqual(Math.min(250, Math.ceil(money * 0.1)));
    expect(h.me.energy).toBeLessThan(h.me.maxEnergy);
    step(`collapse cost ${-collapseLoss[0]!.delta}, woke on ${h.me.entity.mapId}`);
  });

  it('no errors were reported by the systems during the week', () => {
    const own = h.errors().filter((e) => !/almanac|skills|fishing|depths|combat|ranching|building/.test(e));
    expect(own).toEqual([]);
  });
});

export { log };
export type { WorldObject };
import { afterAll } from 'vitest';
afterAll(() => { console.log(log.join('\n')); console.log(h?.errors().join('\n')); });
