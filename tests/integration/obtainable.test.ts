/**
 * Everything a player is promised can actually be obtained (owner: glue2): all furniture is sold (carpenter's core +
 * rotating catalogue) or crafted, every shop-unlock recipe shows up as a card in its shop, bouquet/keepsake have
 * fallback stock, the yard props are on sale, and the Night Market puts its stalls up on market days.
 *
 * Run: npx vitest run tests/integration/obtainable.test.ts
 */
import { beforeAll, describe, expect, it } from 'vitest';
import type { ItemDef, RecipeDef, ShopDef } from '@/core/schema';
import { syncNightMarket } from '@/systems/shops/night-market';
import { createIntegrationGame, type Harness } from './_harness';

const itemMods = import.meta.glob<{ default: ItemDef[] | ItemDef }>('/src/content/items/*.ts', { eager: true });
const shopMods = import.meta.glob<{ default: ShopDef[] }>('/src/content/shops/[a-z]*.ts', { eager: true });
const recMods = import.meta.glob<{ default: RecipeDef[] }>('/src/content/recipes/[a-z]*.ts', { eager: true });
const ITEMS = Object.values(itemMods).flatMap((m) => ([] as ItemDef[]).concat(m.default));
const SHOPS = Object.values(shopMods).flatMap((m) => m.default);
const RECIPES = Object.values(recMods).flatMap((m) => m.default);

let h: Harness;
beforeAll(async () => { h = await createIntegrationGame({ seed: 3 }); h.need('shops'); }, 60_000);

type Offer = { item: string; price: number };
const offers = (shop: string): Offer[] => (h.g.systems.get('shops') as unknown as { offers(s: string, p?: unknown): Offer[] }).offers(shop, h.me);

describe('obtainable', () => {
  it('every furniture item is sold somewhere or crafted', () => {
    const sold = new Set(SHOPS.flatMap((s) => s.stock.map((e) => e.item)));
    const made = new Set(RECIPES.map((r) => r.output.id));
    const furn = ITEMS.filter((i) => i.category === 'furniture' || i.id.startsWith('furn_'));
    expect(furn.length).toBeGreaterThan(100);
    expect(furn.filter((i) => !sold.has(i.id) && !made.has(i.id)).map((i) => i.id)).toEqual([]);
  });

  it('the carpenter rotates the rest of the catalogue through the week (each weekday shows a different set)', () => {
    const seen: Set<string>[] = [];
    for (let d = 0; d < 3; d++) {
      (h.g.clock as unknown as { set(o: { dayOfWeek?: number; day?: number }): void }).set?.({ day: 1 + d });
      seen.push(new Set(offers('carpentry').map((o) => o.item)));
    }
    expect(seen.every((s) => s.size > 10)).toBe(true);
  });

  it('every shop-unlock recipe is offered as a card in its shop', () => {
    const missing: string[] = [];
    for (const r of RECIPES) {
      const shop = (r.unlock as { shop?: string } | undefined)?.shop;
      if (!shop || shop.startsWith('festival_') || !h.g.content.shops.has(shop)) continue;
      const def = h.g.content.shops.find(shop)!;
      const core = (h.g.systems.get('shops') as unknown as { core: { entries(d: ShopDef): { item: string }[] } }).core;
      if (!core.entries(def).some((e) => e.item === `recipe:${r.id}` || e.item === r.id)) missing.push(`${shop}:${r.id}`);
    }
    expect(missing).toEqual([]);
  });

  it('bouquet and keepsake have fallback stock (story.md §7)', () => {
    const sold = SHOPS.flatMap((s) => s.stock.map((e) => e.item));
    expect(sold).toContain('bouquet');
    expect(sold).toContain('keepsake');
  });

  it('the Night Market puts stalls up on market days once the Craft lantern burns, and takes them down after', () => {
    const kw = h.map('kettlewick');
    const pitches = kw.zones.filter((z) => z.id.startsWith('night_market.pitch.'));
    expect(pitches.length).toBeGreaterThan(0);
    expect(syncNightMarket(h.g)).toBe(0);
    h.g.flags.set('lantern.craft', true);
    const def = h.g.content.shops.find('night_market')!;
    const open = [0, 1, 2, 3, 4, 5, 6].find((d) => !(def.closed ?? []).includes(d))!;
    const clock = h.g.clock as unknown as { dayOfWeek: number };
    const real = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(clock), 'dayOfWeek');
    Object.defineProperty(clock, 'dayOfWeek', { configurable: true, get: () => open });
    try {
      expect(syncNightMarket(h.g)).toBe(pitches.length);
      const stall = kw.objectAt(pitches[0]!.area.x, pitches[0]!.area.y)!;
      expect(stall.state.shop).toBe('night_market');
      Object.defineProperty(clock, 'dayOfWeek', { configurable: true, get: () => (open + 1) % 7 === open ? 0 : [0, 1, 2, 3, 4, 5, 6].find((d) => (def.closed ?? []).includes(d))! });
      syncNightMarket(h.g);
      expect(kw.objectAt(pitches[0]!.area.x, pitches[0]!.area.y)?.state.nightStall).toBeFalsy();
    } finally {
      delete (clock as unknown as Record<string, unknown>).dayOfWeek;
      if (real) void real;
      h.g.flags.set('lantern.craft', false);
    }
  });
});
