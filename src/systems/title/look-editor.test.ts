import { describe, expect, it } from 'vitest';
import { PLAYER_PRESETS } from '@/art/characters/player-looks';
import { validateLook } from '@/art/characters/rig';
import {
  DEFAULT_STATE, FIELDS, fromLook, lookKey, optionLabel, presetIndex, presetState, randomLook, sameLook, setField, step, toLook,
} from './look-editor';

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

describe('look editor state', () => {
  it('every field value is one of its options', () => {
    for (const f of FIELDS) expect(f.options).toContain(DEFAULT_STATE[f.key]);
  });

  it('step wraps both ways and only changes one field', () => {
    for (const f of FIELDS) {
      const n = f.options.length;
      let s = DEFAULT_STATE;
      for (let i = 0; i < n; i++) s = step(s, f.key, 1);
      expect(s[f.key]).toBe(DEFAULT_STATE[f.key]);
      const back = step(DEFAULT_STATE, f.key, -1);
      expect(f.options).toContain(back[f.key]);
      for (const g of FIELDS) if (g.key !== f.key) expect(back[g.key]).toBe(DEFAULT_STATE[g.key]);
    }
  });

  it('setField ignores values that are not options', () => {
    expect(setField(DEFAULT_STATE, 'hair', 'mohawk_of_doom')).toBe(DEFAULT_STATE);
    expect(setField(DEFAULT_STATE, 'hair', 'bun').hair).toBe('bun');
  });

  it('all six presets round-trip and are recognised', () => {
    expect(PLAYER_PRESETS.length).toBe(6);
    PLAYER_PRESETS.forEach((p, i) => {
      const s = presetState(i);
      expect(presetIndex(s)).toBe(i);
      expect(sameLook(fromLook(toLook(s)), s)).toBe(true);
    });
  });

  it('produces looks the character rig accepts without substitutions', () => {
    const rnd = seeded(7);
    for (let i = 0; i < 60; i++) {
      const s = randomLook(rnd);
      for (const f of FIELDS) expect(f.options).toContain(s[f.key]);
      const v = validateLook(toLook(s));
      expect(v.issues).toEqual([]);
    }
    for (let i = 0; i < PLAYER_PRESETS.length; i++) expect(validateLook(toLook(presetState(i))).issues).toEqual([]);
  });

  it('every option of every field is valid rig vocabulary', () => {
    for (const f of FIELDS) {
      for (const o of f.options) {
        const look = toLook(setField(DEFAULT_STATE, f.key, o));
        expect(validateLook(look).issues, `${f.key}=${o}`).toEqual([]);
      }
    }
  });

  it('hat "none" and accessory "none" are omitted from the look', () => {
    const look = toLook({ ...DEFAULT_STATE, hat: 'none', extra: 'none' });
    expect(look.hat).toBeUndefined();
    expect(look.accessories).toEqual([]);
    const withHat = toLook({ ...DEFAULT_STATE, hat: 'sunhat', hatColor: 'moss', extra: 'scarf', extraColor: 'plum' });
    expect(withHat.hat).toBe('sunhat:moss');
    expect(withHat.accessories).toEqual(['scarf:plum']);
  });

  it('labels are readable and keys are stable', () => {
    expect(optionLabel('wrap_jacket')).toBe('Wrap jacket');
    expect(optionLabel('beard_short+brows_thick')).toBe('Short beard, thick brows');
    expect(optionLabel('none')).toBe('None');
    expect(lookKey(DEFAULT_STATE)).toBe(lookKey({ ...DEFAULT_STATE }));
    expect(lookKey(step(DEFAULT_STATE, 'skin', 1))).not.toBe(lookKey(DEFAULT_STATE));
  });
});
