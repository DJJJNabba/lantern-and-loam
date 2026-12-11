import { describe, expect, it } from 'vitest';
import { bookValue, feastTier, judgeDish, pickVillageBook, POSY_PICKLES_BOOK, tasteFrom, type DishInfo } from './harvest_table/potluck';
import { createTableSetting, orderLine, pickDish, replayTableSetting, serveGuest, skipToServe, stepTableSetting } from './harvest_table/table-setting';
import { createChestnutRoast, nutLook, pullNut, replayChestnut, stepChestnutRoast, GOOD, PERFECT } from './harvest_table/chestnut-roast';
import { countBits, defaultDesign, emptyBits, frameMask, getBit, sanitizeDesign, setBit, stampBits, MOTIF_H, MOTIF_W } from './lanternfall/design';
import { aliveCount, buildFlowField, createFlotilla, launch, stepFlotilla } from './lanternfall/river';
import { ledgerLines, ringBeat, whoseReaction, whoseScore, whoseSet } from './lanternfall/ledger';

const pot: DishInfo = { id: 'obens_pot', name: "Oben's Pot", price: 340, tags: ['dish', 'sweet', 'hotpot', 'warm', 'festival', 'festival.harvest_table', 'cooked'], quality: 0, autumn: true };
const porridge: DishInfo = { id: 'ninth_furrow_porridge', name: 'Porridge', price: 75, tags: ['dish', 'savory', 'porridge', 'warm'], quality: 0, autumn: false };

describe('potluck', () => {
  it('judges every dish with one line per judge, deterministically', () => {
    const a = judgeDish(pot, { berto: 'love' }, 'y1:p1');
    const b = judgeDish(pot, { berto: 'love' }, 'y1:p1');
    expect(a).toEqual(b);
    expect(a.remarks.map((r) => r.judge)).toEqual(['berto', 'posy', 'oriel']);
    expect(a.remarks[0]!.taste).toBe('love');
    expect(a.remarks.every((r) => r.text.length > 10)).toBe(true);
    expect(a.bowl).toMatch(/Oben/);
  });
  it('warmth rewards quality, season and tastes', () => {
    const plain = judgeDish(porridge, {}, 'k').warmth;
    expect(judgeDish({ ...porridge, quality: 3 }, {}, 'k').warmth).toBeGreaterThan(plain);
    expect(judgeDish({ ...porridge, autumn: true }, {}, 'k').warmth).toBeGreaterThan(plain);
    expect(judgeDish(porridge, { posy: 'love', oriel: 'like' }, 'k').warmth).toBeGreaterThan(plain);
    expect(judgeDish({ ...porridge, quality: 3 }, {}, 'k').remarks[0]!.text).toMatch(/radiant/);
  });
  it('village book: Oben\'s pot beats Posy\'s pickles, porridge does not', () => {
    expect(bookValue(pot)).toBe(510);
    expect(pickVillageBook([{ by: 'p1', book: bookValue(pot) }])).toBe('p1');
    expect(pickVillageBook([{ by: 'p1', book: bookValue(porridge) }])).toBe('posy');
    expect(pickVillageBook([{ by: 'p1', book: POSY_PICKLES_BOOK }])).toBe('posy');
    expect(pickVillageBook([{ by: 'b', book: 600 }, { by: 'a', book: 600 }])).toBe('a');
  });
  it('reads tastes like the npc system (ids > tags > categories)', () => {
    const gifts = { love: ['obens_pot'], like: ['category:cooked'], dislike: ['tag:spicy'] };
    expect(tasteFrom(gifts, 'obens_pot', [])).toBe('love');
    expect(tasteFrom(gifts, 'x', ['spicy'])).toBe('dislike');
    expect(tasteFrom(gifts, 'x', [])).toBe('like');
    expect(tasteFrom(undefined, 'x', [])).toBe('neutral');
  });
  it('feast tier from average warmth', () => {
    expect(feastTier([])).toBe(1);
    expect(feastTier([80, 75])).toBe(3);
    expect(feastTier([50])).toBe(2);
  });
});

const guests = ['stellan', 'posy', 'dorian', 'juno', 'hale', 'linnet'].map((n) => ({ npc: n, name: n }));
const dishes = ['squash', 'pickles', 'chestnut rice', 'persimmon cake', 'rice wine', 'soup'].map((d, i) => ({ id: `d${i}`, name: d }));

describe('table setting', () => {
  it('calls orders, then serving scores right and wrong', () => {
    const st = createTableSetting(7, guests, dishes);
    let calls = 0; let guard = 0;
    while (st.phase !== 'serve' && guard++ < 1000) if (stepTableSetting(st, 0.1) === 'call') calls++;
    expect(calls).toBe(2);
    expect(orderLine(st, st.orders[0]!).length).toBeGreaterThan(5);
    const [o1, o2] = st.orders;
    pickDish(st, o1!.dish); expect(serveGuest(st, o1!.guest)).toBe('right');
    pickDish(st, (o2!.dish + 1) % dishes.length); expect(serveGuest(st, o2!.guest)).toBe('wrong');
    expect(st.correct).toBe(1);
    expect(st.phase).toBe('between');
  });
  it('replays to the same score and finishes after 14 orders', () => {
    const st = createTableSetting(99, guests, dishes);
    const serves: { dish: number; guest: number }[] = [];
    while (st.phase !== 'done') {
      skipToServe(st);
      if (st.phase !== 'serve') break;
      const o = st.orders.find((x) => !x.served)!;
      serves.push({ dish: o.dish, guest: o.guest }); pickDish(st, o.dish); serveGuest(st, o.guest);
    }
    expect(serves).toHaveLength(14);
    const r = replayTableSetting(99, guests, dishes, serves);
    expect(r.correct).toBe(14); expect(r.phase).toBe('done');
    expect(replayTableSetting(99, guests, dishes, serves.slice(0, 5)).correct).toBe(5);
  });
});

describe('chestnut roast', () => {
  it('pop timing decides the result', () => {
    const st = createChestnutRoast(3);
    const n = st.nuts[0]!;
    expect(pullNut({ ...st, nuts: [{ ...n, t: n.popAt - 0.1 }] }, 0)).toBe('raw');
    expect(pullNut({ ...st, nuts: [{ ...n, t: n.popAt + PERFECT / 2 }], counts: { raw: 0, perfect: 0, good: 0, burnt: 0 } }, 0)).toBe('perfect');
    expect(pullNut({ ...st, nuts: [{ ...n, t: n.popAt + (PERFECT + GOOD) / 2 }], counts: { raw: 0, perfect: 0, good: 0, burnt: 0 } }, 0)).toBe('good');
    expect(pullNut({ ...st, nuts: [{ ...n, t: n.popAt + GOOD + 1 }], counts: { raw: 0, perfect: 0, good: 0, burnt: 0 } }, 0)).toBe('burnt');
  });
  it('a perfect player is replayed exactly by the authority', () => {
    const st = createChestnutRoast(42);
    const pulls: { i: number; t: number }[] = [];
    const dt = 1 / 30;
    while (!st.done) {
      st.nuts.forEach((n, i) => { if (n.state === 'roasting' && n.t - n.popAt >= 0.2 && n.t - n.popAt < 0.4) { pulls.push({ i, t: st.t }); pullNut(st, i); } });
      stepChestnutRoast(st, dt);
    }
    expect(st.score).toBeGreaterThan(20);
    expect(replayChestnut(42, pulls).score).toBe(st.score);
    expect(nutLook({ state: 'empty', t: 0, popAt: 1, refill: 0 })).toBe('empty');
  });
  it('the egg race has three eggs and no refills', () => {
    const r = replayChestnut(5, [], Infinity, 3, 30, false);
    expect(r.n).toBe(3);
    expect(r.done).toBe(true);
  });
});

describe('lantern design', () => {
  it('bits round trip and stamps', () => {
    let b = emptyBits();
    b = setBit(b, 3, 2, true); b = setBit(b, 9, 7, true);
    expect(getBit(b, 3, 2)).toBe(true); expect(getBit(b, 9, 7)).toBe(true); expect(getBit(b, 0, 0)).toBe(false);
    expect(countBits(setBit(b, 3, 2, false))).toBe(1);
    expect(countBits(stampBits('moth'))).toBeGreaterThan(10);
    expect(frameMask('round', 0, 0)).toBe(false); expect(frameMask('square', 0, 0)).toBe(true);
    expect(frameMask('round', MOTIF_W >> 1, MOTIF_H >> 1)).toBe(true);
  });
  it('sanitizes anything a client sends', () => {
    expect(sanitizeDesign(null)).toEqual(defaultDesign());
    const d = sanitizeDesign({ paper: 'blue', frame: 'tall', ink: 'nope' as never, bits: 'zz', letGo: 99, hope: 2 }, ['amber']);
    expect(d.paper).toBe('amber'); expect(d.frame).toBe('tall'); expect(d.ink).toBe('ink'); expect(d.letGo).toBe(0); expect(d.hope).toBe(2);
  });
});

describe('river of light', () => {
  // an L-shaped river: down column 2..4 then west along rows 8..10 to the left edge
  const W = 20, H = 14;
  const water = (x: number, y: number) => (x >= 12 && x <= 15 && y <= 10) || (y >= 8 && y <= 10 && x <= 15);
  it('flows from the launch to the downstream mouth', () => {
    const f = buildFlowField({ w: W, h: H, water }, [13, 2])!;
    expect(f).toBeTruthy();
    expect(f.mouth[0]).toBe(0);
    const fl = createFlotilla(f, 64, 1);
    for (let k = 0; k < 10; k++) launch(fl, 13.5 * 16 + k, 2 * 16 + 8, 0, k % 3);
    expect(aliveCount(fl)).toBe(10);
    let minX = Infinity;
    for (let s = 0; s < 60 * 40; s++) { stepFlotilla(fl, 1 / 60); for (let i = 0; i < 10; i++) if (fl.alive[i]) { minX = Math.min(minX, fl.x[i]!); expect(water(Math.floor(fl.x[i]! / 16), Math.floor(fl.y[i]! / 16)) || fl.x[i]! < 16).toBe(true); } }
    expect(minX).toBeLessThan(10 * 16);
  });
  it('is deterministic for a seed', () => {
    const f = buildFlowField({ w: W, h: H, water }, [13, 2])!;
    const run = () => { const fl = createFlotilla(f, 8, 9); launch(fl, 210, 40, 0, 0); for (let s = 0; s < 300; s++) stepFlotilla(fl, 1 / 60); return [fl.x[0], fl.y[0]]; };
    expect(run()).toEqual(run());
  });
});

describe('ledger and whose lantern', () => {
  it('speech depends on lanterns lit, confession and year', () => {
    const base = { year: 1, lit: [] as string[], farmName: 'Ninth Step', confession: false, playStaged: false, schoolSaved: false };
    expect(ledgerLines(base).some((l) => /nine, dark/.test(l.text))).toBe(true);
    const four = ledgerLines({ ...base, lit: ['stream', 'loam', 'grove', 'leaf'] });
    expect(four.filter((l) => /burning/.test(l.text))).toHaveLength(4);
    expect(four.findIndex((l) => /Loam/.test(l.text))).toBeLessThan(four.findIndex((l) => /Stream/.test(l.text)));
    expect(ledgerLines({ ...base, confession: true }).some((l) => /1188/.test(l.text))).toBe(true);
    expect(ledgerLines({ ...base, year: 2 })[0]!.text).toMatch(/year 2/);
    expect(ringBeat(0).flare).toBe(0); expect(ringBeat(4).flare).toBe(4); expect(ringBeat(9).flare).toBe(9);
  });
  it('three painters, scored by correct guesses', () => {
    const set = whoseSet(11);
    expect(new Set(set.lanterns.map((l) => l.painter)).size).toBe(3);
    expect(whoseScore(11, set.lanterns.map((l) => l.painter))).toBe(3);
    expect(whoseScore(11, ['x', 'y', 'z'])).toBe(0);
    expect(whoseReaction('juno', true, 'k')).toBeTruthy();
  });
});
