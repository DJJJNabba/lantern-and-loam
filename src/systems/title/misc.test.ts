import { describe, expect, it } from 'vitest';
import { DEFAULT_BINDINGS } from '@/kernel';
import { CYCLE_SECONDS, KEYS, PHASES, lampLevel, moonProgress, sampleCycle, wrapPhase } from './cycle';
import { REBINDABLE, findConflicts, keyName, withKey } from './keys';
import { LETTER, letterPlain, paginate } from './letter-text';

describe('key rebinding', () => {
  const actions = REBINDABLE.map((r) => r.action);
  it('default bindings have no conflicts among rebindable actions', () => {
    expect([...findConflicts(DEFAULT_BINDINGS, actions).keys()]).toEqual([]);
  });
  it('detects a key bound twice and ignores allowed pairs', () => {
    const b = { ...DEFAULT_BINDINGS, interact: withKey(DEFAULT_BINDINGS.interact, 'KeyC') };
    const c = findConflicts(b, actions);
    expect(c.get('KeyC')?.sort()).toEqual(['interact', 'use']);
    expect(findConflicts(b, actions, new Set(['interact+use'])).size).toBe(0);
  });
  it('withKey keeps mouse / pad codes and replaces keyboard keys', () => {
    expect(withKey(['Mouse2', 'KeyE', 'KeyX', 'Pad0'], 'KeyF')).toEqual(['KeyF', 'Mouse2', 'Pad0']);
    expect(keyName('KeyF')).toBe('F');
    expect(keyName('Digit3')).toBe('3');
    expect(keyName('ArrowUp')).toBe('↑');
  });
});

describe('title day cycle', () => {
  it('is continuous around the whole loop (no visible jumps)', () => {
    let prev = sampleCycle(0);
    for (let i = 1; i <= 2000; i++) {
      const cur = sampleCycle(i / 2000);
      expect(Math.abs(cur.dark - prev.dark)).toBeLessThan(0.02);
      for (let k = 0; k < 3; k++) expect(Math.abs(cur.ambient[k] - prev.ambient[k])).toBeLessThan(0.03);
      const sky = cur.sky.dusk + cur.sky.night + cur.sky.dawn + cur.sky.day;
      expect(sky).toBeGreaterThan(0.95);
      prev = cur;
    }
  });
  it('dusk -> night -> dawn ordering and named phases', () => {
    expect(sampleCycle(PHASES.dusk).sky.dusk).toBeGreaterThan(0.8);
    expect(sampleCycle(PHASES.night).dark).toBe(1);
    expect(sampleCycle(PHASES.dawn).sky.dawn).toBeGreaterThan(0.8);
    expect(sampleCycle(PHASES.morning).dark).toBeLessThan(0.1);
    expect(KEYS.every((k, i) => i === 0 || k.p > KEYS[i - 1].p)).toBe(true);
    expect(CYCLE_SECONDS).toBeGreaterThan(60);
    expect(wrapPhase(-0.25)).toBeCloseTo(0.75);
  });
  it('lamps kindle bottom-up as it darkens; the moon is up only at night', () => {
    expect(lampLevel(0, 10, 0.5)).toBeGreaterThan(lampLevel(9, 10, 0.5));
    expect(lampLevel(9, 10, 1)).toBe(1);
    expect(lampLevel(0, 10, 0)).toBe(0);
    expect(moonProgress(PHASES.night)).toBeGreaterThan(0);
    expect(moonProgress(PHASES.golden)).toBe(-1);
  });
});

describe("grandmother's letter", () => {
  it('keeps the canonical opening, sign-off and postscript', () => {
    expect(LETTER[0]).toBe('My dear one,');
    expect(LETTER.at(-2)).toContain('Ottilie Lark');
    expect(LETTER.at(-1)).toBe('P.S. The key to the tea chest is in the toad.');
    expect(letterPlain(LETTER[5])).toContain('well, someone ought to');
  });
  it('paginates without losing or reordering paragraphs', () => {
    const measure = (t: string) => Math.ceil(letterPlain(t).length / 60) * 10;
    const pages = paginate(LETTER, 150, measure);
    expect(pages.length).toBeGreaterThan(1);
    expect(pages.join('\n\n')).toBe(LETTER.join('\n\n'));
    for (const p of pages) expect(measure(p) <= 150 || !p.includes('\n\n')).toBe(true);
  });
});
