/**
 * Villager props with the REAL content and systems (integration harness): Fen's cart stands at its pitch on market
 * days and its shop opens from a tap on it; on other days (and in rain, when the cart is under the ropeway roof) the
 * pitch is empty. qa-town QT-S3.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createIntegrationGame, type Harness } from '../../../tests/integration/_harness';
import { PROP_KEY, VILLAGER_PROPS, wantsProp } from './props';

let h: Harness;
beforeAll(async () => { h = await createIntegrationGame({ seed: 5 }); h.g.wallet.add(5000); }, 120_000);

const carts = () => h.g.world.map('terrace_road').objectsOf('struct.fen_cart').filter((o) => o.state[PROP_KEY] === 'fen');

function morning(day: number, weather: 'clear' | 'rain' = 'clear'): void {
  h.travel('farm', 'start');
  h.g.clock.set({ year: 1, season: 'spring', day, minutes: 360 });
  h.g.clock.setWeather(weather, weather);
  h.secs(0.05); // npc re-plans on its next step
}

describe('villager props', () => {
  it('pure: a plan wants the cart only with a stop at its pitch', () => {
    const cart = VILLAGER_PROPS.find((p) => p.npc === 'fen')!;
    expect(wantsProp(cart, [{ time: 450, map: 'terrace_road', spot: 'fen.cart' }])).toBe(true);
    expect(wantsProp(cart, [{ time: 450, map: 'terrace_road', spot: 'ropeway.station.cart' }])).toBe(false);
    expect(wantsProp(cart, [{ time: 360, map: 'offstage', spot: 'away' }])).toBe(false);
    expect(wantsProp(cart, undefined)).toBe(false);
  });

  it("Fen's cart stands on Tuesdays and Saturdays, never twice, and is gone on other days", () => {
    const seen: string[] = [];
    for (const day of [1, 2, 3, 6, 7, 9]) {
      morning(day);
      seen.push(`${day}:${carts().length}`);
    }
    expect(seen).toEqual(['1:0', '2:1', '3:0', '6:1', '7:0', '9:1']);
    const spot = h.g.world.map('terrace_road').spot('fen.cart.pos')!;
    morning(2);
    const [c] = carts();
    expect(c && [c.tx, c.ty]).toEqual([spot.tx, spot.ty]);
    expect(c!.state.shop).toBe('fen_cart');
    morning(13, 'rain'); // Saturday in rain: under the ropeway roof, pitch empty
    expect(carts().length).toBe(0);
    // weeds that grew on the empty pitch make way on the next market morning
    const m = h.g.world.map('terrace_road');
    expect(m.placeObject('node.weeds', spot.tx + 2, spot.ty)).toBeTruthy();
    morning(16);
    expect(carts().length).toBe(1);
  });

  it('a tap on the cart opens the shop while Fen is behind it', async () => {
    morning(2);
    const m = h.g.world.map('terrace_road');
    const browse = m.spot('fen.cart.browse.2')!;
    h.g.clock.set({ year: 1, season: 'spring', day: 2, minutes: 480 });
    h.travel('terrace_road', undefined, browse.tx, browse.ty);
    h.minutes(40, 20); // Fen walks from the camp to the cart
    const shops = h.g.systems.get('shops');
    const [c] = carts();
    expect(shops.status('fen_cart', { map: 'terrace_road', spot: 'fen.cart' }).open).toBe(true);
    h.stand(browse.tx, browse.ty, 'down');
    h.emptyHands();
    await h.interact(browse.tx, c!.ty);
    const offer = shops.offers('fen_cart').filter((o) => !o.recipe && o.left !== 0).sort((a, b) => a.price - b.price)[0]!;
    const before = h.count(offer.item);
    await h.call('shops.buy', { shop: 'fen_cart', item: offer.item, qty: 1 });
    expect(h.count(offer.item)).toBe(before + 1);
  }, 120_000);
});
