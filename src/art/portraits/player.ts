/**
 * Player portraits: 6 presets built from the same rig, and `bakePortrait(look, id)` for a customised player.
 * `look` may be a full PortraitLook or the game's free-text CharacterLook (src/core/schema/npc.ts); free text is
 * keyword-matched onto the rig vocabulary (README lists the words).
 */
import type { AnimDef, BakedSprite } from '@/core/art';
import type { CharacterLook } from '@/core/schema/npc';
import { hasRamp } from '@/art/kit';
import { hairColorFrom } from './rig/colors';
import {
  drawPortrait, EMOTIONS, EMOTION_ANIMS, HAIR_STYLES, PORTRAIT_SIZE as S,
  type Build, type Collar, type HairStyle, type Headwear, type PortraitLook,
} from './rig';

const base = (o: Partial<PortraitLook> & Pick<PortraitLook, 'skin' | 'hair' | 'outfit'>): PortraitLook => ({
  face: 'oval', build: 'average', age: 0, backdrop: 'paper',
  eyes: { shape: 'almond', iris: 'wood' }, brows: { shape: 'thin' }, nose: 'small', mouth: { w: 5 }, ...o,
});

/**
 * Index 0 = the default farmer (matches `char.player`); 1..6 = the character-creation presets of
 * src/art/characters/player-looks.ts (terrace, kettle, smith, reed, mist, orchard), hand-tuned for the bust.
 */
export const PLAYER_PRESET_IDS = ['default', 'terrace', 'kettle', 'smith', 'reed', 'mist', 'orchard'] as const;
export const PLAYER_PRESETS: PortraitLook[] = [
  base({ skin: 'skin2', marks: [{ kind: 'rosy' }], brows: { shape: 'thin', color: 'hair_chestnut.0' },
    hair: { style: 'side_part', color: 'chestnut' }, outfit: { collar: 'wrap', main: 'cloth', under: 'paper', trim: 'vermilion' } }),
  base({ skin: 'skin3', marks: [{ kind: 'rosy' }], brows: { shape: 'thick', color: 'hair_black.0' }, nose: 'straight',
    hair: { style: 'short_ponytail', color: 'black' }, headwear: { kind: 'straw_hat', main: 'straw', trim: 'moss' },
    outfit: { collar: 'wrap', main: 'moss', under: 'paper', trim: 'straw' } }),
  base({ skin: 'skin1', face: 'heart', build: 'slim', backdrop: 'mist', marks: [{ kind: 'freckles' }], eyes: { shape: 'round', iris: 'moss' },
    brows: { shape: 'arched', color: 'hair_auburn.0' }, nose: 'button', mouth: { w: 4 },
    hair: { style: 'bob_blunt', color: 'auburn' }, outfit: { collar: 'pinafore', main: 'tea', under: 'paper' } }),
  base({ skin: 'skin4', face: 'square', build: 'broad', brows: { shape: 'thick' }, nose: 'broad', mouth: { w: 6 },
    hair: { style: 'curls_short', color: 'brown' }, facialHair: { kind: 'short_beard' },
    outfit: { collar: 'apron_bare', main: 'wood', under: 'clay', trim: 'wood' } }),
  base({ skin: 'skin5', face: 'round', backdrop: 'mist', brows: { shape: 'straight', color: 'hair_black.0' }, nose: 'broad',
    hair: { style: 'shaggy', color: 'black' }, headwear: { kind: 'rolled_scarf', main: 'straw' },
    outfit: { collar: 'quilted', main: 'water', under: 'paper' } }),
  base({ skin: 'skin2', face: 'narrow', build: 'slim', backdrop: 'mist', eyes: { shape: 'droopy', iris: 'plum' },
    brows: { shape: 'sparse', color: 'silver.1' }, mouth: { w: 4 }, expr: { neutral: { lid: 1, mouth: 'soft' } },
    hair: { style: 'long_straight', color: 'silver' }, outfit: { collar: 'coat', main: 'indigo', under: 'plum' } }),
  base({ skin: 'skin3', face: 'round', build: 'round', marks: [{ kind: 'rosy' }], eyes: { shape: 'round', iris: 'wood' },
    brows: { shape: 'thin', color: 'straw.1' }, nose: 'snub', expr: { neutral: { mouth: 'grin', cheek: 1 } },
    hair: { style: 'spiky_mop', color: 'straw' }, outfit: { collar: 'mason', main: 'autumn', under: 'paper' } }),
];

const isPortraitLook = (l: unknown): l is PortraitLook => !!l && typeof l === 'object' && 'eyes' in l && 'outfit' in l && typeof (l as PortraitLook).outfit === 'object' && 'collar' in (l as PortraitLook).outfit;

const has = (t: string, ...w: string[]): boolean => w.some((k) => t.includes(k));

/** Map the free-text CharacterLook onto the rig (keyword matching; unknown words fall back to a friendly default). */
export function lookFromCharacter(cl: CharacterLook, base: PortraitLook = PLAYER_PRESETS[0]): PortraitLook {
  const style = (cl.hair?.style ?? '').toLowerCase();
  let hs: HairStyle = base.hair.style;
  if (style in HAIR_STYLES) hs = style as HairStyle;
  else if (style) {
    const table: Array<[string[], HairStyle]> = [
      [['bald'], 'bald'], [['buzz', 'shaved'], 'buzz'], [['locs', 'dread'], 'shaggy'], [['twin'], 'twin_tails'], [['puff'], 'puff'], [['pony'], 'short_ponytail'],
      [['braid'], 'long_braid'], [['bun', 'knot'], 'bun_tight'], [['bob'], 'bob_blunt'], [['spik'], 'spiky_mop'], [['curl'], 'curls_short'],
      [['shag'], 'shaggy'], [['flop'], 'floppy'], [['wav'], 'wavy_shoulder'], [['long'], 'long_straight'], [['crop', 'short'], 'crop_top'],
      [['side'], 'side_part'], [['wild'], 'wild'], [['coil'], 'tall_coil'],
    ];
    hs = table.find(([ks]) => has(style, ...ks))?.[1] ?? 'side_part';
  }
  const face = (cl.face ?? []).join(' ').toLowerCase();
  const top = `${cl.outfit?.top ?? ''}`.toLowerCase();
  let collar: Collar = base.outfit.collar;
  const acc = (cl.accessories ?? []).join(' ').toLowerCase();
  const ct: Array<[string[], Collar]> = [[['sleeveless'], acc.includes('apron') ? 'apron_bare' : 'tee'], [['smock', 'tunic'], 'mason'], [['padded', 'quilt'], 'quilted'], [['apron'], 'pinafore'], [['robe'], 'robe'], [['coat'], 'coat'], [['vest'], 'vest'], [['cardigan', 'knit'], 'cardigan'], [['jacket'], 'jacket'], [['wrap', 'kimono'], 'wrap'], [['high'], 'high_neck'], [['tee', 'shirt'], 'tee']];
  collar = ct.find(([ks]) => has(top, ...ks))?.[1] ?? collar;
  if (collar !== 'apron_bare' && has(acc, 'apron')) collar = 'pinafore';
  const colors = (cl.outfit?.colors ?? []).filter((c) => hasRamp(c));
  const hat = (cl.hat ?? '').toLowerCase();
  const [hatKind, hatMain, hatTrim] = hat.split(':');
  const hw: Array<[string[], Headwear]> = [[['sunhat', 'straw'], 'straw_hat'], [['headband'], 'rolled_scarf'], [['cone'], 'cone_hat'], [['bandana'], 'bandana'], [['scarf'], 'rolled_scarf'], [['cap', 'knit'], 'knit_cap'], [['hood'], 'hood'], [['hat'], 'felt_hat']];
  const hk = hat ? hw.find(([ks]) => has(hatKind, ...ks))?.[1] : undefined;
  const build: Build = (cl.body as Build) ?? base.build;
  const look: PortraitLook = {
    ...base,
    skin: cl.skin && hasRamp(cl.skin) ? cl.skin : base.skin,
    build,
    face: build === 'child' ? 'child' : build === 'broad' ? 'square' : build === 'slim' ? 'narrow' : base.face,
    hair: { style: hs, color: cl.hair?.color ? hairColorFrom(cl.hair.color) : base.hair.color },
    outfit: { collar, main: colors[0] ?? 'cloth', under: colors[1] ?? base.outfit.under ?? 'paper', trim: colors[2] ?? base.outfit.trim },
    marks: [...(has(face, 'freckle') ? [{ kind: 'freckles' as const }] : []), ...(has(face, 'rosy') ? [{ kind: 'rosy' as const }] : [])],
    glasses: has(face, 'glasses', 'spectacles') ? { kind: 'round', color: 'iron' } : undefined,
    facialHair: has(face, 'beard_full', 'full_beard') ? { kind: 'full_beard' } : has(face, 'beard') ? { kind: 'short_beard' } : has(face, 'moustache', 'mustache') ? { kind: 'moustache' } : has(face, 'stubble') ? { kind: 'stubble' } : undefined,
    headwear: hk ? { kind: hk, main: hatMain && hasRamp(hatMain) ? hatMain : hk === 'straw_hat' || hk === 'cone_hat' ? 'straw' : colors[1] ?? 'indigo', trim: hatTrim && hasRamp(hatTrim) ? hatTrim : 'vermilion' } : undefined,
    brows: has(face, 'brows_thick') ? { shape: 'thick' } : base.brows,
    eyes: has(face, 'sleepy') ? { ...base.eyes, shape: 'droopy' } : base.eyes,
    expr: has(face, 'grin') ? { neutral: { mouth: 'grin', cheek: 1 } } : base.expr,
  };
  return look;
}

/** Bake a 48x48 portrait with the 6 emotion anims for any look (PortraitLook or CharacterLook). */
export function bakePortrait(look: PortraitLook | CharacterLook, id = 'portrait.player'): BakedSprite {
  const pl = isPortraitLook(look) ? look : lookFromCharacter(look);
  const frames = EMOTIONS.map((e) => drawPortrait(pl, e).toImage());
  return { id, w: S, h: S, anchor: [0, 0], frames, anims: { ...EMOTION_ANIMS } as Record<string, AnimDef>, meta: { portrait: true, emotions: [...EMOTIONS] } };
}

/** Sheet with all presets: frames preset*6 + emotion; anims `neutral`.. (default farmer) and `<presetId>.<emotion>` (e.g. `smith.happy`). */
export function playerPresetSheet(id = 'portrait.player'): BakedSprite {
  const frames = PLAYER_PRESETS.flatMap((p) => EMOTIONS.map((e) => drawPortrait(p, e).toImage()));
  const anims: Record<string, AnimDef> = { ...(EMOTION_ANIMS as Record<string, AnimDef>) };
  PLAYER_PRESETS.forEach((_, k) => EMOTIONS.forEach((e, i) => { anims[`${PLAYER_PRESET_IDS[k]}.${e}`] = { frames: [k * EMOTIONS.length + i], fps: 1, loop: false }; }));
  return { id, w: S, h: S, anchor: [0, 0], frames, anims, meta: { portrait: true, emotions: [...EMOTIONS], presets: PLAYER_PRESETS.length } };
}

