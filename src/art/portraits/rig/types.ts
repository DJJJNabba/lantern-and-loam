/**
 * Portrait rig vocabulary. A `PortraitLook` describes one person; `drawPortrait(look, emotion)` paints a 48x48 bust.
 * Everything is palette-indexed: colours are palette names ('skin3', 'indigo', 'hair_auburn' ...), never RGB.
 * See ../README.md for what each option looks like.
 */
import type { PixelCanvas } from '@/art/kit';
import type { Geo } from './geom';

export const EMOTIONS = ['neutral', 'happy', 'sad', 'angry', 'surprised', 'blush'] as const;
export type Emotion = (typeof EMOTIONS)[number];

export type FaceShape = 'oval' | 'round' | 'long' | 'square' | 'heart' | 'weathered' | 'child' | 'elder' | 'broad' | 'narrow';
export type EyeShape = 'almond' | 'round' | 'narrow' | 'droopy' | 'upturned' | 'deepset' | 'bead' | 'big' | 'heavy' | 'monolid';
export type BrowShape = 'thin' | 'thick' | 'arched' | 'heavy' | 'sparse' | 'straight' | 'bushy' | 'huge';
export type NoseShape = 'button' | 'straight' | 'long' | 'hooked' | 'broad' | 'knuckle' | 'crooked' | 'small' | 'pointed' | 'snub';
export type EarShape = 'normal' | 'small' | 'big' | 'none';
export type Build = 'slim' | 'average' | 'broad' | 'child' | 'elder' | 'huge' | 'round';

export type HairStyle =
  | 'bald' | 'buzz' | 'stubble' | 'bob_blunt' | 'curls_short' | 'messy_knot' | 'braid_crown' | 'crop_top' | 'floppy'
  | 'long_waves' | 'close_crop' | 'cloud' | 'bun_tight' | 'spiky_mop' | 'puff' | 'long_braid' | 'pompadour'
  | 'crop_flat' | 'tufty_crop' | 'wild' | 'shaggy' | 'undercut_sweep' | 'short_ponytail' | 'grey_crop' | 'tall_coil'
  | 'bald_fringe' | 'long_straight' | 'twin_tails' | 'side_part' | 'wavy_shoulder' | 'hidden';
export type HairColor =
  | 'black' | 'brown' | 'chestnut' | 'auburn' | 'straw' | 'grey' | 'white' | 'silver' | 'copper' | 'ash' | 'plum';

export type FacialHair =
  | 'stubble' | 'short_beard' | 'full_beard' | 'braid_beard' | 'moustache' | 'curled_moustache' | 'long_beard' | 'soft_beard' | 'goatee';

export type Collar =
  | 'high_neck' | 'wrap' | 'apron_bare' | 'coat' | 'robe' | 'vest' | 'quilted' | 'shop_coat' | 'pinafore' | 'tee' | 'oilskin'
  | 'cardigan' | 'fleece' | 'jacket' | 'patchwork' | 'shawl' | 'mason' | 'delver';

export type Headwear =
  | 'bandana' | 'reed_hat' | 'scarf_bow' | 'reeve_hat' | 'straw_hat' | 'rolled_scarf' | 'felt_hat' | 'brim_hat' | 'wrap'
  | 'helmet' | 'hood_peak' | 'knit_cap' | 'cone_hat' | 'scale_scarf' | 'hood';

export type MarkKind =
  | 'freckles' | 'mole' | 'scar_brow' | 'scar_chin' | 'soot' | 'sunburn' | 'flour' | 'plaster' | 'dark_circles' | 'paint'
  | 'chalk' | 'scab' | 'ink' | 'windburn' | 'stubble_shadow' | 'milky_eye' | 'hook_nick' | 'rosy';

export interface Mark { kind: MarkKind; color?: string; side?: 'near' | 'far' }

/** Mouth kinds an expression can ask for. */
export type MouthKind =
  | 'flat' | 'pressed' | 'smile' | 'soft' | 'grin' | 'laugh' | 'frown' | 'wobble' | 'o' | 'gasp' | 'teeth' | 'smirk' | 'half' | 'pout' | 'shout';

/** One expression = a parameter set for brows, lids, gaze, mouth and cheeks. The same face changes, nothing swaps. */
export interface Expr {
  /** Brow height (-1 lower .. +2 raised). */
  browUp: number;
  /** Brow tilt at the inner end: + = worried/sad (inner end up), - = angry (inner end down). */
  browTilt: number;
  /** Upper-lid droop 0..2 rows (sleepy, sad, sly). */
  lid: number;
  /** Lower-lid lift 0..1 (smiling eyes / squint). */
  squint: number;
  /** Eyes wide open: adds a row of white above the iris. */
  wide: boolean;
  /** Closed eyes: 'smile' = happy arcs (^ ^), 'calm' = lowered lids. */
  closed?: 'smile' | 'calm';
  /** Gaze offset in px (x: + right, y: + down). */
  gazeX: number;
  gazeY: number;
  mouth: MouthKind;
  /** Mouth shift sideways (px). */
  mouthX?: number;
  /** Cheek lift (happy: 1) and blush tint (blush: 1-2). */
  cheek: number;
  blush: number;
  /** Whole head nudge (sad: down 1). */
  headDY: number;
  /** Small pupils (shock). */
  shrink?: boolean;
  /** Extra raise of the NEAR brow only (a cocked eyebrow). */
  browNear?: number;
  /** Extra raise of the FAR brow only. */
  browFar?: number;
}

export interface Outfit {
  collar: Collar;
  /** Main garment ramp (palette ramp name). */
  main: string;
  /** Under-layer / shirt ramp. */
  under?: string;
  /** Trim, cord, sash or strap ramp. */
  trim?: string;
  /** Extra accent ramp (buttons, badge, bells). */
  accent?: string;
}

export interface HairSpec {
  style: HairStyle;
  color: HairColor;
  /** Grey streaks: at the temples, a single lock, or salt-and-pepper through the mass. */
  streak?: 'temples' | 'lock' | 'salt';
  /** Tie / ribbon / cord ramp for knots, braids, puffs, ribbons. */
  tie?: string;
}

export interface HeadwearSpec { kind: Headwear; main: string; trim?: string; accent?: string; /** Pull the hat down (+) or push it back (-), px. */ dy?: number }

export type Accessory =
  | { kind: 'earring'; color: string; style?: 'hoop' | 'stud' | 'triple' | 'hook' }
  | { kind: 'hairpin'; color: string; style?: 'scoop' | 'crane' | 'twig' | 'pencil' }
  | { kind: 'pencil_ear' }
  | { kind: 'flower'; color: string }
  | { kind: 'chopsticks' }
  | { kind: 'glasses_chain'; color: string }
  | { kind: 'pipe' }
  | { kind: 'bells'; color: string };

export interface PortraitLook {
  /** Skin ramp: 'skin1'..'skin5'. */
  skin: string;
  face: FaceShape;
  build: Build;
  /** Age lines 0 (none) .. 3 (deep). */
  age: number;
  eyes: { shape: EyeShape; iris: string; lash?: string };
  brows: { shape: BrowShape; color?: string };
  nose: NoseShape;
  /** Mouth width in px (default 5) and optional lip tint ramp step. */
  mouth?: { w?: number; lip?: string; gap?: boolean; missing?: 'front' | 'side' };
  ears?: EarShape;
  facialHair?: { kind: FacialHair; color?: HairColor };
  marks?: Mark[];
  glasses?: { kind: 'round' | 'half'; color: string };
  hair: HairSpec;
  outfit: Outfit;
  headwear?: HeadwearSpec;
  accessories?: Accessory[];
  /** Backdrop ramp ('paper' | 'mist' | 'blossom' | 'sky' | ...); the rig uses its light steps with a vignette. */
  backdrop?: string;
  /** Per-emotion look overrides (hat off when sad, glasses pushed up when happy ...), shallow-merged. */
  vary?: Partial<Record<Emotion, Partial<Omit<PortraitLook, 'vary'>>>>;
  /** Hair shaved on one side (undercuts). */
  shaved?: 'far' | 'near';
  /** Per-emotion expression overrides (merged over the defaults). */
  expr?: Partial<Record<Emotion, Partial<Expr>>>;
  /** Hand-tuning hook: paint over the finished bust (before the backdrop is composited). */
  tune?: (c: PixelCanvas, g: Geo, e: Emotion, x: Expr) => void;
  /** Hand-tuning hook run after the backdrop composite (for things that touch the frame edge, e.g. hats). */
  tuneTop?: (c: PixelCanvas, g: Geo, e: Emotion, x: Expr) => void;
}
