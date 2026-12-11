import { describe, expect, it } from 'vitest';
import { PAL_INK, PAL_TRANSPARENT, PAL_WHITE } from '@/core/art';
import { DYES, EMISSIVE_RAMPS, RAMPS, darkest, nameOf, pal, palette, ramp, rampOf, rowIndex, shade } from './palette';

describe('master palette', () => {
  it('fits in 256 colours and has 256-entry rows', () => {
    expect(palette.size).toBeLessThanOrEqual(256);
    expect(palette.rgba.length).toBe(palette.size * 4);
    expect(palette.emissive.length).toBe(256);
    for (const r of palette.rows) {
      expect(r.rgba.length).toBe(256 * 4);
      expect(r.emissive.length).toBe(256);
    }
  });

  it('keeps the reserved indices', () => {
    expect(pal('transparent')).toBe(PAL_TRANSPARENT);
    expect(pal('white')).toBe(PAL_WHITE);
    expect(pal('ink.0')).toBe(PAL_INK);
    expect([...palette.rgba.slice(4, 8)]).toEqual([255, 255, 255, 255]);
  });

  it('has every ramp from the art bible with names <ramp>.<step>', () => {
    const required = ['ink', 'grass', 'moss', 'leaf', 'tea', 'cedar', 'bamboo', 'autumn', 'blossom', 'water', 'deep', 'mist', 'stone', 'slate',
      'earth', 'clay', 'wood', 'straw', 'paper', 'vermilion', 'indigo', 'plum', 'sky', 'snow', 'copper', 'iron', 'silver', 'moonsteel',
      'amber', 'ember', 'spirit', 'firefly', 'skin1', 'skin2', 'skin3', 'skin4', 'skin5'];
    for (const r of required) expect(ramp(r).length).toBeGreaterThanOrEqual(3);
    for (let i = 1; i <= 5; i++) expect(ramp(`skin${i}`)).toHaveLength(4);
    for (const h of ['black', 'brown', 'chestnut', 'auburn', 'straw', 'grey', 'white']) expect(ramp(`hair_${h}`)).toHaveLength(3);
    for (const m of ['copper', 'iron', 'silver', 'moonsteel']) expect(ramp(m)).toHaveLength(4);
    for (const r of RAMPS) r.colors.forEach((_, s) => expect(nameOf(pal(`${r.name}.${s}`))).toBe(`${r.name}.${s}`));
  });

  it('has no duplicate indices and unique names', () => {
    const seen = new Set<number>();
    for (const r of RAMPS) for (const i of ramp(r.name)) { expect(seen.has(i)).toBe(false); seen.add(i); }
  });

  it('ramps go dark -> light', () => {
    const lum = (i: number): number => 0.299 * palette.rgba[i * 4] + 0.587 * palette.rgba[i * 4 + 1] + 0.114 * palette.rgba[i * 4 + 2];
    for (const r of RAMPS) {
      const idx = ramp(r.name);
      for (let s = 1; s < idx.length; s++) expect(lum(idx[s]), `${r.name}.${s}`).toBeGreaterThan(lum(idx[s - 1]));
    }
  });

  it('marks only emissive ramps as emissive', () => {
    for (const r of RAMPS) {
      const em = ramp(r.name).some((i) => palette.emissive[i] > 0);
      expect(em, r.name).toBe(EMISSIVE_RAMPS.includes(r.name));
    }
    expect(palette.emissive[pal('amber.4')]).toBe(255);
  });

  it('shade() moves along the ramp and clamps', () => {
    expect(shade(pal('grass.3'), 1)).toBe(pal('grass.4'));
    expect(shade(pal('grass.3'), -2)).toBe(pal('grass.1'));
    expect(shade(pal('grass.0'), -5)).toBe(pal('grass.0'));
    expect(shade(pal('grass.5'), 9)).toBe(pal('grass.5'));
    expect(shade(PAL_WHITE, 1)).toBe(PAL_WHITE);
    expect(darkest(pal('wood.4'))).toBe(pal('wood.0'));
    expect(rampOf(pal('tea.2'))).toMatchObject({ name: 'tea', step: 2 });
  });

  it('provides the required rows', () => {
    const ids = palette.rows.map((r) => r.id);
    expect(ids[0]).toBe('base');
    for (const id of ['season.spring', 'season.summer', 'season.autumn', 'season.winter', 'windows.lit', 'tier.copper', 'tier.iron', 'tier.silver', 'tier.moonsteel', 'wet'])
      expect(ids).toContain(id);
    for (const d of Object.keys(DYES)) expect(ids).toContain(`dye.${d}`);
    expect(rowIndex('nope')).toBe(0);
  });

  it('rows only change the ramps they target', () => {
    const base = palette.rows[0];
    const autumn = palette.rows[rowIndex('season.autumn')];
    const g = pal('stone.3');
    expect([...autumn.rgba.slice(g * 4, g * 4 + 4)]).toEqual([...base.rgba.slice(g * 4, g * 4 + 4)]);
    const l = pal('leaf.3');
    expect([...autumn.rgba.slice(l * 4, l * 4 + 3)]).not.toEqual([...base.rgba.slice(l * 4, l * 4 + 3)]);
    const lit = palette.rows[rowIndex('windows.lit')];
    expect(lit.emissive[pal('glass.1')]).toBeGreaterThan(0);
    expect(base.emissive[pal('glass.1')]).toBe(0);
  });
});
