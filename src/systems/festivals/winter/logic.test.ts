import { describe, expect, it } from 'vitest';
import { CARD_IDS, cardFor, cardGrid, cycleCell, emptyGrid, gridFromTaps, judgeSculpture, likeness, sculptureScore, soundness, GW, GH } from './steam_snow_fair/sculpture';
import { canKindle, createFlame, gustSchedule, kindled, songVerses, stepFlame, verseFor, windAt, BURN_SECONDS } from './long_night_kindling/kindle';
import { gladLine, playerAnswers, scrollLines, scrollTitle, type YearStats } from './long_night_kindling/reflections';

/** Taps that turn an empty grid into the card exactly. */
function tapsFor(card: number[]): number[] {
  const taps: number[] = [];
  card.forEach((c, i) => { for (let k = 0; k < c; k++) taps.push(i); });
  return taps;
}

describe('snow sculpture', () => {
  it('every card is a 7x5 grid with snow on the ground row or sound enough', () => {
    for (const id of CARD_IDS) {
      const g = cardGrid(id);
      expect(g).toHaveLength(GW * GH);
      expect(g.filter((c) => c).length).toBeGreaterThan(8);
      expect(sculptureScore(g, id)).toBeGreaterThanOrEqual(80 + Math.round(soundness(g) * 20) - 1);
    }
  });
  it('taps cycle cells; an exact copy scores full likeness', () => {
    expect(cycleCell(emptyGrid(), 3)[3]).toBe(1);
    expect(cycleCell(cycleCell(cycleCell(cycleCell(cycleCell(emptyGrid(), 0), 0), 0), 0), 0)[0]).toBe(0);
    const card = cardGrid('owl');
    const g = gridFromTaps(tapsFor(card));
    expect(likeness(g, card)).toBe(1);
    expect(sculptureScore(emptyGrid(), 'owl')).toBe(0);
    const partial = g.slice(); partial[GW * 2 + 3] = 0;
    expect(sculptureScore(partial, 'owl')).toBeLessThan(sculptureScore(g, 'owl'));
  });
  it('floating snow loses soundness; judges speak', () => {
    const g = emptyGrid(); g[3] = 1; // top row, nothing under
    expect(soundness(g)).toBe(0);
    const j = judgeSculpture(g, 'bear', 'k');
    expect(j.ilka.length).toBeGreaterThan(5); expect(j.stellan.length).toBeGreaterThan(5);
    expect(CARD_IDS).toContain(cardFor(12345));
  });
});

describe('kindling flame', () => {
  it('burns down, gutters, and relights at a lantern', () => {
    const f = createFlame(1); f.gusts = [];
    let out: string | null = null;
    for (let t = 0; t < BURN_SECONDS + 1 && out !== 'guttered'; t += 0.1) out = stepFlame(f, 0.1, true, false);
    expect(out).toBe('guttered'); expect(f.gutters).toBe(1); expect(canKindle(f)).toBe(false);
    expect(stepFlame(f, 0.1, false, true)).toBe('relit');
    kindled(f); expect(f.lit).toBe(1); expect(f.flame).toBe(1);
  });
  it('gusts are seeded, telegraphed, and sheltering saves the flame', () => {
    expect(gustSchedule(5)).toEqual(gustSchedule(5));
    const g = gustSchedule(5)[0]!;
    const f = createFlame(5);
    expect(windAt(f, g.at - 0.5)).toBe('warn'); expect(windAt(f, g.at + 0.5)).toBe('gust'); expect(windAt(f, g.at - 5)).toBe('calm');
    const still = createFlame(5); still.t = g.at; const walk = createFlame(5); walk.t = g.at;
    for (let k = 0; k < 20; k++) { stepFlame(still, 0.1, false, false); stepFlame(walk, 0.1, true, false); }
    expect(still.flame).toBeGreaterThan(walk.flame + 0.15);
  });
  it('verses advance with the posts and the song splits into nine', () => {
    expect(verseFor(0, 30)).toBe(-1); expect(verseFor(1, 30)).toBe(0); expect(verseFor(30, 30)).toBe(8);
    const seen = new Set<number>(); for (let k = 1; k <= 30; k++) seen.add(verseFor(k, 30));
    expect(seen.size).toBe(9);
    const text = ['a', 'b', '', 'c', 'd', '', '(all) Nine', 'light kept'].join('\n');
    const s = songVerses(text);
    expect(s.verses).toHaveLength(2); expect(s.chorus[0]).toBe('Nine');
  });
});

describe('reflections', () => {
  const s: YearStats = { year: 1, farmName: 'Ninth Step', shippedTotal: 12400, cropsShipped: 380, topCrop: 'Turnip', fishCaught: 41, fishKinds: 12,
    bestFish: 'Lanternfin Char, 41 cm', dishesCooked: 9, friends: 6, closest: 'Wren', lanternsLit: 3, lanternNames: ['Loam', 'Stream', 'Grove'], deepestFloor: 18 };
  it('writes a scroll from the numbers', () => {
    const lines = scrollLines(s);
    expect(lines.some((l) => /12,400 chimes/.test(l.text))).toBe(true);
    expect(lines.some((l) => /Loam, Stream, Grove/.test(l.text))).toBe(true);
    expect(scrollTitle(s)).toMatch(/year you came/);
    const empty = scrollLines({ ...s, shippedTotal: 0, cropsShipped: 0, fishCaught: 0, friends: 0, lanternsLit: 0, lanternNames: [], dishesCooked: 0, deepestFloor: 0 });
    expect(empty.every((l) => l.text.length > 10)).toBe(true);
    expect(playerAnswers(s)).toHaveLength(3);
  });
  it('glad lines know the flags', () => {
    expect(gladLine('oriel', (f) => f === 'story.oriel_confessed', 'k')).toMatch(/bridge/);
    expect(gladLine('oriel', () => false, 'k')).toMatch(/Ledger/);
    expect(gladLine('maribel', () => false, 'k')).toBe(gladLine('maribel', () => false, 'k'));
  });
});
