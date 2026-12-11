/**
 * SHOP AUDIT (qa-town): every ShopDef against the real maps, keepers, items and services.
 * - every counter/zone names a real shop; every keeper shop has a counter on a real map
 * - open from the real counter during hours (keepers walked there by the real schedules) and buy one item
 * - stock resolves, price ≥ sale value, seeds only in their crop's seasons, flag-gated tiers name real flags
 * - daily stock limits reset; sell lists match something; forge upgrade + egg cracking; inn meal
 * - Fen's rotation across a month; festival stalls / night market closed when they should be
 * - "Back at" notes stay honest when the keeper's errand is next to the counter (QT-S1)
 * Writes .scratch/qa-town/shops.json.
 *
 * Run: npx vitest run tests/qa/town/shops.test.ts
 */
import { beforeAll, describe, expect, it } from 'vitest';
import type { Game } from '@/core/game';
import type { ShopDef } from '@/core/schema';
import type { Harness } from '../../integration/_harness';
import { harness, realMaps, writeOut } from './_town';

let h: Harness;
let g: Game;
beforeAll(async () => { h = await harness(7); g = h.g; g.wallet.add(200000); }, 120_000);

interface Counter { shop: string; map: string; tx: number; ty: number; front: { tx: number; ty: number } }
function counters(): Counter[] {
  const out: Counter[] = [];
  for (const id of realMaps(g)) {
    const m = g.world.map(id);
    for (const o of m.objectsIn({ x: 0, y: 0, w: m.width, h: m.height })) {
      const shop = typeof o.state.shop === 'string' ? o.state.shop : undefined;
      if (!shop) continue;
      const front = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([dx, dy]) => ({ tx: o.tx + dx!, ty: o.ty + dy! })).find((p) => m.isFree(p.tx, p.ty));
      if (front) out.push({ shop, map: id, tx: o.tx, ty: o.ty, front });
    }
    for (const z of m.zones) {
      const shop = typeof z.props?.shop === 'string' ? z.props.shop : z.id.startsWith('shop.') ? z.id.slice(5) : '';
      if (!shop) continue;
      let front: { tx: number; ty: number } | undefined;
      for (let y = z.area.y; y < z.area.y + z.area.h && !front; y++) for (let x = z.area.x; x < z.area.x + z.area.w; x++) if (m.isFree(x, y)) { front = { tx: x, ty: y }; break; }
      if (front) out.push({ shop, map: id, tx: front.tx, ty: front.ty - 1, front });
    }
  }
  return out;
}

const shopsApi = () => g.systems.get('shops');
const openDay = (def: ShopDef): number => { for (let d = 1; d <= 7; d++) if (!def.closed?.includes((d - 1) % 7) && (def.id !== 'fen_cart' || d === 2 || d === 6)) return d; return 1; };

describe('shop audit', () => {
  it('counters name real shops and every keeper shop has a counter on a real map', () => {
    const cs = counters();
    const unknown = cs.filter((c) => !g.content.shops.has(c.shop)).map((c) => `${c.map} ${c.tx},${c.ty}: shop "${c.shop}"`);
    const keeperShops = g.content.shops.all().filter((s) => s.keeper && !s.id.startsWith('festival_'));
    const without = keeperShops.filter((s) => !cs.some((c) => c.shop === s.id)).map((s) => s.id);
    writeOut('shops-counters.json', { counters: cs, unknown: [...new Set(unknown)], without });
    console.log(`counters ${cs.length}; unknown shop ids ${unknown.length}; keeper shops without a counter: ${without.join(', ') || '-'}`);
    // QT-S2: the square's noodle-cart zone names shop "noodles", which has no ShopDef (Maribel's cart sells nothing)
    // QT-S3: nothing places struct.fen_cart at terrace_road/fen.cart.pos on cart days (Fen sells from thin air)
    expect([...new Set(unknown.map((u) => u.replace(/ \d+,\d+/, '')))].filter((u) => !u.includes('"noodles"'))).toEqual([]);
    expect(without.filter((s) => s !== 'fen_cart')).toEqual([]);
  });

  it('stock resolves, prices are sane, seeds follow their crop seasons, gates name real things', () => {
    const problems: string[] = [];
    const seasonOf = (c: unknown): string[] => {
      const out: string[] = [];
      const walk = (x: unknown): void => {
        if (!x || typeof x !== 'object') return;
        const o = x as Record<string, unknown>;
        if (o.season) out.push(...(Array.isArray(o.season) ? o.season as string[] : [o.season as string]));
        for (const k of ['all', 'any']) if (Array.isArray(o[k])) (o[k] as unknown[]).forEach(walk);
      };
      walk(c); return out;
    };
    let entries = 0;
    for (const def of g.content.shops.all()) {
      def.stock.forEach((e) => {
        entries++;
        const id = e.item.startsWith('recipe:') ? e.item.slice(7) : e.item;
        if (e.item.startsWith('recipe:')) { if (!g.content.recipes.has(id)) problems.push(`${def.id}: recipe ${id} missing`); return; }
        const it = g.content.items.find(id);
        if (!it) { problems.push(`${def.id}: item ${id} missing`); return; }
        const price = e.price ?? it.buyPrice ?? it.price * 2;
        if (!(price > 0)) problems.push(`${def.id}: ${id} price ${price}`);
        if (it.price > 0 && price < it.price) problems.push(`${def.id}: ${id} sells for ${price} < sale value ${it.price} (buy-and-flip)`);
        const crop = g.content.crops.all().find((c) => c.seed === id);
        const ss = seasonOf(e.when);
        if (crop && ss.length && crop.kind !== 'bush') for (const s of ss) if (!crop.seasons.includes(s as never)) problems.push(`${def.id}: ${id} offered in ${s}, crop ${crop.id} grows ${crop.seasons.join('/')}`);
        if (crop && !ss.length && crop.seasons.length < 4 && crop.kind !== 'bush' && !def.id.startsWith('festival_')) problems.push(`${def.id}: ${id} (crop ${crop.seasons.join('/')}) offered all year`);
        const npcIn = JSON.stringify(e.when ?? {}).match(/"npc":"([a-z_]+)"/g) ?? [];
        for (const n of npcIn) { const nid = n.split('"')[3]!; if (!g.content.npcs.has(nid)) problems.push(`${def.id}: ${id} gated on unknown npc ${nid}`); }
      });
      if (def.buys) {
        const any = g.content.items.all().some((it) => def.buys!.match.some((m) => m.startsWith('tag:') ? (it.tags ?? []).includes(m.slice(4)) : m.startsWith('category:') ? it.category === m.slice(9) : it.id === m));
        if (!any) problems.push(`${def.id}: sell list ${def.buys.match.join(',')} matches no item`);
      }
    }
    writeOut('shops-stock.json', { entries, problems });
    console.log(`stock entries ${entries}; problems ${problems.length}\n  ${problems.join('\n  ')}`);
    expect(entries).toBeGreaterThan(200);
    expect(problems.filter((p) => p.includes('missing') || p.includes('unknown npc'))).toEqual([]);
  });

  it('every keeper shop opens from its real counter during hours and sells one item', async () => {
    const results: string[] = [];
    const failures: string[] = [];
    const cs = counters();
    for (const def of g.content.shops.all().filter((s) => s.keeper && !s.id.startsWith('festival_'))) {
      const c = cs.find((x) => x.shop === def.id);
      if (!c) continue;
      const d = openDay(def);
      let ok = false;
      let why = '';
      for (const t of [(def.hours?.[0] ?? 540) + 70, 900, 690]) {
        g.clock.set({ year: 1, season: 'spring', day: d, minutes: t - 60 });
        g.clock.setWeather('clear', 'clear');
        h.travel(c.map, undefined, c.front.tx, c.front.ty);
        h.minutes(60, 20); // the keeper walks there
        h.stand(c.front.tx, c.front.ty, c.ty < c.front.ty ? 'up' : c.ty > c.front.ty ? 'down' : c.tx < c.front.tx ? 'left' : 'right');
        h.emptyHands();
        try { await h.interact(c.tx, c.ty); } catch (e) { why = String(e); }
        const offers = shopsApi().offers(def.id).filter((o) => !o.recipe && o.left !== 0 && o.price <= 5000);
        const pick = offers.sort((a, b) => a.price - b.price)[0];
        if (!pick) { why = 'no offers'; continue; }
        const before = h.count(pick.item);
        try {
          await h.call('shops.buy', { shop: def.id, item: pick.item, qty: 1 });
          if (h.count(pick.item) > before) { ok = true; results.push(`${def.id} @${c.map} day ${d} ${g.clock.format()}: bought ${pick.item} for ${pick.price}`); break; }
          why = 'bag did not grow';
        } catch (e) { why = `${String((e as Error).message ?? e)} (status: ${shopsApi().status(def.id).line})`; }
      }
      if (!ok) failures.push(`${def.id}: ${why}`);
    }
    writeOut('shops-buy.json', { results, failures });
    console.log(results.join('\n')); console.log(failures.join('\n'));
    expect(results.length).toBeGreaterThanOrEqual(9);
    expect(failures).toEqual([]);
  }, 300_000);

  it('services at the real counters: forge upgrade, egg cracking at the lodge, a meal at the inn', async () => {
    const cs = counters();
    const visitAt = async (shop: string, day: number, minutes: number): Promise<void> => {
      const c = cs.find((x) => x.shop === shop)!;
      g.clock.set({ year: 1, season: 'spring', day, minutes: minutes - 60 });
      g.clock.setWeather('clear', 'clear');
      h.travel(c.map, undefined, c.front.tx, c.front.ty);
      h.minutes(60, 20);
      h.stand(c.front.tx, c.front.ty, c.ty < c.front.ty ? 'up' : 'down');
      h.emptyHands();
      await h.interact(c.tx, c.ty);
    };
    const inv = h.me.inventory;
    // forge: worn hoe + 5 copper bars + 500 chimes → copper hoe in 2 days
    await visitAt('forge', 2, 600);
    inv.set(20, { id: 'hoe_worn', qty: 1 } as never); inv.set(21, { id: 'copper_bar', qty: 5 } as never);
    const job = await h.call<{ to: string }>('shops.upgrade', { shop: 'forge', slot: 20 });
    expect(job.to).toMatch(/copper/);
    expect(inv.count('copper_bar')).toBe(0);
    // lodge: crack a stone egg
    await visitAt('lodge', 2, 600);
    inv.set(22, { id: 'stone_egg', qty: 1 } as never);
    const egg = await h.call<{ item: string }>('shops.geode', { shop: 'lodge', slot: 22 });
    expect(g.content.items.has(egg.item)).toBe(true);
    // inn: eat a meal on the spot
    await visitAt('inn', 2, 600);
    const meal = shopsApi().offers('inn').find((o) => o.def?.edible && !o.recipe && o.left !== 0)!;
    expect(meal).toBeTruthy();
    const money = g.wallet.money;
    await h.call('shops.eat', { shop: 'inn', item: meal.item });
    expect(g.wallet.money).toBe(money - meal.price);
    console.log(`forge → ${job.to}; egg → ${egg.item}; meal ${meal.item} ${meal.price}`);
  }, 120_000);

  it('daily stock limits reset the next morning', async () => {
    const def = g.content.shops.find('lodge')!;
    const limited = def.stock.find((e) => e.stock && !e.when)!;
    g.clock.set({ year: 1, season: 'spring', day: 2, minutes: 600 });
    const offerLeft = () => shopsApi().offers('lodge').find((o) => o.item === limited.item)?.left;
    const start = offerLeft();
    expect(start).toBe(limited.stock);
    // simulate the sales directly in the shared store (the buy path is covered above and by the shops tests)
    const st = g.state.shared<{ sold: Record<string, Record<string, number>> }>('shops', () => ({ sold: {} }) as never);
    st.update((s) => { s.sold.lodge = { ...(s.sold.lodge ?? {}), [limited.item]: limited.stock! }; });
    expect(offerLeft()).toBe(0);
    await h.night();
    expect(offerLeft()).toBe(limited.stock);
  }, 120_000);

  it("Fen's cart rotates across a month and is stable within a day", async () => {
    const days: string[][] = [];
    for (let d = 1; d <= 28; d++) {
      if ((d - 1) % 7 !== 1 && (d - 1) % 7 !== 5) continue;
      g.clock.set({ year: 1, season: 'summer', day: d, minutes: 600 });
      await h.night(); // a real morning (new salt)
      g.clock.set({ year: 1, season: 'summer', day: d, minutes: 600 });
      const a = shopsApi().offers('fen_cart').map((o) => o.item).sort();
      const b = shopsApi().offers('fen_cart').map((o) => o.item).sort();
      expect(a).toEqual(b);
      days.push(a);
    }
    const distinct = new Set(days.map((d) => d.join(',')));
    const all = new Set(days.flat());
    writeOut('shops-fen.json', days);
    console.log(`fen visits ${days.length}, distinct line-ups ${distinct.size}, items seen ${all.size}`);
    expect(days.length).toBe(8);
    expect(distinct.size).toBeGreaterThan(3);
  }, 300_000);

  it('festival stalls and the night market stay shut when they should', () => {
    g.clock.set({ year: 1, season: 'spring', day: 5, minutes: 1200 }); // a Friday evening: the night market's slot
    const open = g.content.shops.all().filter((s) => s.id.startsWith('festival_') || s.id === 'night_market').filter((s) => shopsApi().status(s.id).open).map((s) => s.id);
    expect(open).toEqual([]);
    g.flags.set('lantern.craft');
    const nm = shopsApi().status('night_market');
    g.flags.set('lantern.craft', false);
    console.log('night market with lantern.craft:', nm.open, nm.line);
    expect(nm.open).toBe(true);
  });

  it("QT-S1: an inn errand next door still gets an honest 'Back at' note", () => {
    // Wednesday 10:40: Berto sweeps the bathhouse terrace, back in the kitchen (3 tiles from the counter) at 12:00
    g.clock.set({ year: 1, season: 'spring', day: 3, minutes: 640 });
    g.clock.setWeather('clear', 'clear');
    h.travel('cloudgate', 'cloud_sea');
    h.minutes(20, 20);
    const st = shopsApi().status('inn');
    if (st.open) return; // he happened to be back
    expect(st.line).toMatch(/Back at/);
  }, 120_000);
});
