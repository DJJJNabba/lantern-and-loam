import { describe, expect, it } from 'vitest';
import type { AmbienceDef, MusicDef, SfxDef } from '@/core/schema/audio';
import { envDuration, sfxDuration, validateAmbience, validateMusic, validateSfx } from './recipe';
import { positional } from './engine';
import springDay from '@/content/music/spring-day';
import night from '@/content/music/night';
import title from '@/content/music/title';

const collect = <T>(mods: Record<string, unknown>): T[] => Object.values(mods).flatMap((m) => ((m as { default?: T[] }).default ?? []));
const allSfx: SfxDef[] = collect<SfxDef>(import.meta.glob(['/src/content/sfx/*.ts', '!**/_*'], { eager: true }));
const beds: AmbienceDef[] = collect<AmbienceDef>(import.meta.glob(['/src/content/ambience/*.ts', '!**/_*'], { eager: true }));

describe('durations', () => {
  it('computes envelope and sfx lengths', () => {
    expect(envDuration({ a: 0.01, d: 0.1 })).toBeCloseTo(0.11);
    expect(envDuration({ a: 0.01, d: 0.1, s: 0.5, h: 0.2, r: 0.3 })).toBeCloseTo(0.61);
    const d: SfxDef = { id: 'x', sequence: { steps: [0, 2, 4], interval: 0.1 }, layers: [{ kind: 'osc', freq: 440, at: 0.05, env: { a: 0.01, d: 0.1 } }] };
    expect(sfxDuration(d)).toBeCloseTo(0.16 + 0.2);
  });
});

describe('validation helper', () => {
  it('flags bad sfx recipes', () => {
    const bad = { id: 'Bad Id', layers: [{ kind: 'osc', freq: 'Q9' }, { kind: 'noise', color: 'blue' }, { kind: 'note', inst: 'kazoo', note: 'C4' }] } as unknown as SfxDef;
    const p = validateSfx(bad);
    expect(p.some((s) => s.includes('dotted lowercase'))).toBe(true);
    expect(p.some((s) => s.includes('bad freq'))).toBe(true);
    expect(p.some((s) => s.includes('noise color'))).toBe(true);
    expect(p.some((s) => s.includes('unknown instrument'))).toBe(true);
    expect(validateSfx({ id: 'empty', layers: [] })).toHaveLength(1);
  });
  it('flags bad songs', () => {
    const m: MusicDef = {
      id: 'm', bpm: 90, key: 'H', scale: 'nope', arrangement: ['A', 'Z'],
      tracks: { t: { inst: 'mallet', layer: 'undeclared', patterns: { a: '1 2 ##' } } },
      sections: { A: { bars: 1, play: { t: 'missing', u: 'a' } } }, layers: {},
    };
    const p = validateMusic(m).join('\n');
    for (const s of ['bad key', 'unknown scale', 'unknown section "Z"', 'unknown track "u"', 'no pattern "missing"', 'not declared', 'bad pitch']) expect(p).toContain(s);
  });
  it('flags bad ambience', () => {
    const a = { id: 'a', events: [{ rate: 0, sfx: { layers: [] } }] } as unknown as AmbienceDef;
    expect(validateAmbience(a).length).toBe(2);
    expect(validateAmbience({ id: 'e' }).length).toBe(1);
  });
});

describe('shipped content', () => {
  it('has the required sfx ids and no problems', () => {
    const ids = new Set(allSfx.map((d) => d.id));
    for (const id of ['ui.click', 'ui.coin', 'step.grass', 'step.mat', 'tool.hoe', 'tool.axe.final', 'tool.bite', 'harvest.pop', 'harvest.pop.0', 'harvest.pop.7', 'weather.thunder', 'level.up', 'monster.die']) expect(ids.has(id)).toBe(true);
    expect(ids.size).toBe(allSfx.length);
    expect(allSfx.length).toBeGreaterThanOrEqual(45);
    expect(allSfx.flatMap(validateSfx)).toEqual([]);
  });
  it('music and ambience validate', () => {
    expect([springDay, night, title].flatMap(validateMusic)).toEqual([]);
    expect(beds.flatMap(validateAmbience)).toEqual([]);
    expect(beds.length).toBeGreaterThanOrEqual(8);
  });
});

describe('positional', () => {
  it('attenuates with distance and pans by x', () => {
    expect(positional(0, 0)).toMatchObject({ gain: 1, pan: 0 });
    expect(positional(200, 0).gain).toBeLessThan(0.5);
    expect(positional(200, 0).pan).toBeGreaterThan(0.5);
    expect(positional(-90, 0).pan).toBeLessThan(0);
    expect(positional(0, 1000).gain).toBe(0);
    let prev = 2;
    for (let d = 0; d < 420; d += 10) { const g = positional(d, 0).gain; expect(g).toBeLessThanOrEqual(prev); prev = g; }
  });
});
