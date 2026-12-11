import { describe, expect, it } from 'vitest';
import { PALETTE_SIZE } from '@/art/palette';
import villagers from './villagers.art';
import players from './player.art';
import { CAST } from './cast';
import { bakePortrait, PLAYER_PRESETS } from './player';
import { EMOTIONS } from './rig';

describe('portraits', () => {
  it('has all 28 villagers as 48x48 sheets with the 6 emotion anims', () => {
    expect(Object.keys(CAST)).toHaveLength(28);
    for (const src of villagers) {
      const b = src.bake();
      expect(b.id).toMatch(/^portrait\.[a-z]+$/);
      expect([b.w, b.h]).toEqual([48, 48]);
      expect(b.frames).toHaveLength(6);
      for (const [i, e] of EMOTIONS.entries()) expect(b.anims?.[e]?.frames).toEqual([i]);
      for (const f of b.frames) for (const v of f.idx) expect(v > 0 && v < PALETTE_SIZE).toBe(true); // opaque, in palette
      // emotions actually change the face
      const differs = (a: Uint8Array, c: Uint8Array): boolean => a.some((v, k) => v !== c[k]);
      for (let i = 1; i < 6; i++) expect(differs(b.frames[0].idx, b.frames[i].idx)).toBe(true);
    }
  }, 30_000);   // bakes 168 portrait frames: about 2.5 s alone, more than the default 5 s on a busy machine

  it('player sheet holds every preset; bakePortrait accepts a free-text CharacterLook', () => {
    const p = players[0].bake();
    expect(p.frames).toHaveLength(PLAYER_PRESETS.length * 6);
    expect(p.anims?.['smith.happy']).toBeDefined();
    const b = bakePortrait({ body: 'slim', skin: 'skin4', hair: { style: 'bob', color: 'auburn' }, face: ['freckles'], outfit: { top: 'coat_long', colors: ['indigo', 'paper'] }, hat: 'sunhat:straw:moss' }, 'portrait.custom');
    expect(b.id).toBe('portrait.custom');
    expect(b.frames).toHaveLength(6);
    expect(Object.keys(b.anims ?? {})).toEqual([...EMOTIONS]);
  });
});
