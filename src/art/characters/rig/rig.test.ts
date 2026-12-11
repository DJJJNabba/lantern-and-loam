import { describe, expect, it } from 'vitest';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { BakedSprite, IndexedImage } from '@/core/art';
import { bakeCharacter, resolveLook, validateLook, HAIR_STYLES, TOPS, BOTTOMS, HAIR_COLORS, HATS, ACCESSORIES } from './index';
import { CAST_LOOKS } from '../cast-looks';
import { PLAYER_LOOK, PLAYER_PRESETS } from '../player-looks';
import { playerSpriteId, registerPlayerSprite } from '../register';

const DIRS = ['down', 'up', 'left', 'right'];
const DIRECTED = ['idle', 'walk', 'use', 'water', 'cast', 'hold', 'carry', 'carrywalk', 'sit'];

const topRow = (img: IndexedImage): number => { for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) if (img.idx[y * img.w + x]) return y; return img.h; };
const rowCols = (img: IndexedImage, y: number): number[] => { const out: number[] = []; for (let x = 0; x < img.w; x++) if (img.idx[y * img.w + x]) out.push(x); return out; };
const frame = (sp: BakedSprite, anim: string, i = 0): IndexedImage => sp.frames[sp.anims![anim].frames[i]];

describe('character rig', () => {
  const sp = bakeCharacter(PLAYER_LOOK, 'char.player');

  it('bakes 24x32 frames, bottom-centre anchor, every §9 animation in four directions', () => {
    expect(sp.w).toBe(24);
    expect(sp.h).toBe(32);
    expect(sp.anchor).toEqual([12, 32]);
    for (const a of DIRECTED) for (const d of DIRS) expect(sp.anims![`${a}.${d}`], `${a}.${d}`).toBeDefined();
    for (const a of ['sleep', 'hurt', 'cheer']) expect(sp.anims![a]).toBeDefined();
    expect(sp.anims!['idle.down'].frames).toHaveLength(2);
    expect(sp.anims!['walk.left'].frames).toHaveLength(4);
    expect(sp.anims!['use.down'].frames).toHaveLength(4);
    expect(sp.anims!['use.down'].events).toEqual({ 2: 'impact' });
    expect(sp.anims!['use.down'].loop).toBe(false);
    for (const f of sp.frames) expect(f.idx.some((v) => v !== 0)).toBe(true);
  });

  it('stands on the bottom row and the walk cycle does not slide (planted columns stay put)', () => {
    for (const d of DIRS) {
      const idle = frame(sp, `idle.${d}`);
      expect(rowCols(idle, 31).length, d).toBeGreaterThan(0);
      // passing frames (1, 3) put the feet back under the body: same ground columns as idle
      if (d === 'down' || d === 'up') {
        expect(rowCols(frame(sp, `walk.${d}`, 1), 31)).toEqual(rowCols(idle, 31));
        expect(rowCols(frame(sp, `walk.${d}`, 3), 31)).toEqual(rowCols(idle, 31));
      }
      // 1-px bob: passing frames are one pixel higher than contact frames
      expect(topRow(frame(sp, `walk.${d}`, 1))).toBe(topRow(frame(sp, `walk.${d}`, 0)) - 1);
    }
  });

  it('children are visibly smaller and elders slightly shorter than adults', () => {
    const base = { hair: { style: 'crop', color: 'brown' } } as const;
    const h = (body: 'average' | 'child' | 'elder' | 'broad'): number => 32 - topRow(frame(bakeCharacter({ ...base, body }, 'char.t'), 'idle.down'));
    expect(h('child')).toBeLessThanOrEqual(h('average') - 4);
    expect(h('elder')).toBeLessThan(h('average'));
    expect(h('broad')).toBeGreaterThanOrEqual(h('average'));
  });

  it('right facing is the mirrored left geometry (shaded afterwards, so not a pixel mirror)', () => {
    const l = frame(sp, 'idle.left'), r = frame(sp, 'idle.right');
    const opaque = (img: IndexedImage, x: number, y: number): boolean => img.idx[y * 24 + x] !== 0;
    for (let y = 0; y < 32; y++) for (let x = 0; x < 24; x++) expect(opaque(l, x, y)).toBe(opaque(r, 23 - x, y));
  });

  it('has the required vocabulary sizes', () => {
    expect(HAIR_STYLES.length).toBeGreaterThanOrEqual(24);
    expect(Object.keys(HAIR_COLORS).length).toBeGreaterThanOrEqual(9);
    expect(TOPS.length).toBeGreaterThanOrEqual(16);
    expect(BOTTOMS.length).toBeGreaterThanOrEqual(10);
    expect(HATS.length).toBeGreaterThan(12);
    expect(ACCESSORIES.length).toBeGreaterThan(30);
  });

  it('every option bakes without throwing', { timeout: 60000 }, () => {
    for (const s of HAIR_STYLES) bakeCharacter({ hair: { style: s, color: 'black' } }, 'char.t');
    for (const t of TOPS) bakeCharacter({ outfit: { top: t, bottom: 'trousers' } }, 'char.t');
    for (const b of BOTTOMS) bakeCharacter({ outfit: { top: 'shirt', bottom: b } }, 'char.t');
    for (const h of HATS) bakeCharacter({ hat: h }, 'char.t');
    for (const a of ACCESSORIES) bakeCharacter({ accessories: [a] }, 'char.t');
  });

  it('validateLook maps free text to the nearest option and reports it', () => {
    const v = validateLook({ body: 'slim', hair: { style: 'blunt chin-length bob, heavy straight fringe', color: 'black-blue' }, hat: 'very wide woven reed hat', accessories: ['a teapot of dreams'] });
    expect(v.ok).toBe(false);
    const r = resolveLook({ hair: { style: 'blunt chin-length bob', color: 'black-blue' }, hat: 'very wide woven reed hat' }).look;
    expect(r.hair).toEqual({ style: 'bob', color: 'black' });
    expect(r.hat.id).toBe('sunhat_wide');
    expect(v.issues.find((i) => i.field === 'accessories')?.used).toBe('(dropped)');
    expect(resolveLook({ body: 'nonsense' as never }).look.build).toBe('average');
  });

  it('the cast table covers all 28 villagers with exact option names', () => {
    const ids = readdirSync(join(__dirname, '../../../content/npcs')).filter((f) => f.endsWith('.ts') && !f.startsWith('_') && !f.endsWith('.test.ts')).map((f) => f.slice(0, -3)).sort();
    expect(Object.keys(CAST_LOOKS).sort()).toEqual(ids);
    expect(ids).toHaveLength(28);
    for (const [id, look] of Object.entries(CAST_LOOKS)) expect(validateLook(look).issues, id).toEqual([]);
    for (const p of PLAYER_PRESETS) expect(validateLook(p.look).issues, p.id).toEqual([]);
    expect(validateLook(PLAYER_LOOK).issues).toEqual([]);
  });

  it('the free-text looks in src/content/npcs still bake (nearest-option fallback)', async () => {
    const mod = await import('@/content/npcs/wren');
    const look = (mod.default as { look?: object }).look!;
    expect(() => bakeCharacter(look, 'char.wren_free')).not.toThrow();
  });

  it('registerPlayerSprite bakes char.player.<id> into a runtime-capable store', () => {
    const added: BakedSprite[] = [];
    const fake = { add: (b: readonly BakedSprite[]) => { added.push(...b); } } as never;
    expect(playerSpriteId('Guest-42')).toBe('char.player.guest_42');
    expect(registerPlayerSprite({ sprites: fake }, 'Guest-42', PLAYER_PRESETS[0].look)).toBe('char.player.guest_42');
    expect(added[0].id).toBe('char.player.guest_42');
    expect(registerPlayerSprite({}, 'x', PLAYER_LOOK)).toBe('char.player');
  });
});
