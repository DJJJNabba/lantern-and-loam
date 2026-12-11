/**
 * Named colours for the character rig. A material is four palette indices: d (deep fold / contact), s (shadow),
 * m (base), l (lit edge). Cloth colours are named (indigo, paper, moss ...) and may carry '+' / '-' suffixes to shift
 * one step lighter / darker along the ramp ('indigo+', 'paper--').
 */
import { pal, ramp } from '@/art/palette';

export interface Mat { d: number; s: number; m: number; l: number; ramp: string }

/** Cloth colour name -> [ramp, steps d,s,m,l]. */
export const CLOTH: Readonly<Record<string, readonly [string, readonly [number, number, number, number]]>> = {
  indigo: ['indigo', [0, 1, 2, 3]],
  navy: ['indigo', [0, 0, 1, 2]],
  blue: ['indigo', [1, 2, 3, 4]],
  sky: ['sky', [0, 0, 1, 2]],
  paper: ['paper', [1, 2, 3, 4]],
  white: ['snow', [0, 1, 2, 3]],
  vermilion: ['vermilion', [0, 1, 2, 3]],
  clay: ['clay', [0, 1, 2, 3]],
  plum: ['plum', [0, 1, 2, 3]],
  blossom: ['blossom', [1, 2, 3, 4]],
  moss: ['moss', [1, 2, 3, 4]],
  cedar: ['cedar', [0, 1, 2, 3]],
  tea: ['tea', [1, 2, 3, 4]],
  bamboo: ['bamboo', [0, 1, 2, 3]],
  straw: ['straw', [0, 1, 2, 3]],
  autumn: ['autumn', [1, 2, 3, 4]],
  earth: ['earth', [1, 2, 3, 4]],
  wood: ['wood', [1, 2, 3, 4]],
  slate: ['slate', [0, 1, 2, 3]],
  stone: ['stone', [1, 2, 3, 4]],
  charcoal: ['stone', [0, 0, 1, 2]],
  iron: ['iron', [0, 1, 2, 3]],
  mist: ['mist', [0, 1, 2, 3]],
  water: ['water', [1, 2, 3, 4]],
  copper: ['copper', [0, 1, 2, 3]],
  silver: ['silver', [0, 1, 2, 3]],
  black: ['ink', [0, 0, 1, 2]],
  cloth: ['cloth', [1, 2, 3, 4]],
  amber: ['amber', [1, 2, 3, 4]],
  spirit: ['spirit', [0, 1, 2, 3]],
};

/** Free colour words -> cloth names. */
export const CLOTH_ALIASES: Readonly<Record<string, string>> = {
  cream: 'paper', ivory: 'paper', undyed: 'cloth', dyeable: 'cloth', red: 'vermilion', crimson: 'vermilion', lacquer: 'vermilion',
  rust: 'clay', terracotta: 'clay', purple: 'plum', violet: 'plum', pink: 'blossom', rose: 'blossom', green: 'moss',
  forest: 'cedar', olive: 'bamboo', yellow: 'straw', gold: 'straw', brass: 'straw', ochre: 'straw', orange: 'autumn',
  brown: 'earth', bark: 'earth', leather: 'wood', tan: 'wood', grey: 'stone', gray: 'stone', ash: 'stone', dark: 'charcoal',
  teal: 'water', aqua: 'water', ember: 'vermilion', snow: 'white', pale: 'mist', fog: 'mist', ink: 'black',
};

export const SKINS = ['skin1', 'skin2', 'skin3', 'skin4', 'skin5'] as const;

/** Hair colour name -> [ramp, steps d,s,m,l]. */
export const HAIR_COLORS: Readonly<Record<string, readonly [string, readonly [number, number, number, number]]>> = {
  black: ['hair_black', [0, 0, 1, 2]],
  brown: ['hair_brown', [0, 0, 1, 2]],
  chestnut: ['hair_chestnut', [0, 0, 1, 2]],
  auburn: ['hair_auburn', [0, 0, 1, 2]],
  copper: ['copper', [0, 1, 2, 3]],
  blonde: ['hair_straw', [0, 0, 1, 2]],
  ash: ['stone', [0, 1, 2, 3]],
  grey: ['hair_grey', [0, 0, 1, 2]],
  white: ['hair_white', [0, 0, 1, 2]],
  silver: ['silver', [0, 1, 2, 3]],
  plum: ['plum', [0, 1, 2, 3]],
  indigo: ['indigo', [0, 1, 2, 3]],
};
export const HAIR_ALIASES: Readonly<Record<string, string>> = {
  'black-blue': 'black', blue: 'indigo', dark: 'black', straw: 'blonde', blond: 'blonde', fair: 'blonde', yellow: 'blonde',
  red: 'auburn', ginger: 'copper', orange: 'copper', gray: 'grey', 'grey-brown': 'ash', salt: 'grey', silvery: 'silver',
  snow: 'white', purple: 'plum', mouse: 'ash', hazel: 'chestnut',
};

function build(r: string, steps: readonly number[], shift: number): Mat {
  const list = ramp(r);
  const at = (s: number): number => list[Math.max(0, Math.min(list.length - 1, s + shift))];
  return { d: at(steps[0]), s: at(steps[1]), m: at(steps[2]), l: at(steps[3]), ramp: r };
}

/** Parse 'indigo+' / 'paper--' into [name, shift]. */
function parseShift(name: string): [string, number] {
  const m = /^(.*?)([+-]*)$/.exec(name.trim().toLowerCase())!;
  let shift = 0;
  for (const ch of m[2]) shift += ch === '+' ? 1 : -1;
  return [m[1], shift];
}

export function isCloth(name: string): boolean {
  const [n] = parseShift(name);
  return n in CLOTH || n in CLOTH_ALIASES;
}

/** Material for a cloth colour (unknown -> 'cloth'). */
export function cloth(name: string | undefined, fallback = 'cloth'): Mat {
  const [raw, shift] = parseShift(name ?? fallback);
  const n = raw in CLOTH ? raw : CLOTH_ALIASES[raw] ?? fallback;
  const [r, steps] = CLOTH[n] ?? CLOTH.cloth;
  return build(r, steps, shift);
}

export function skinMat(skin: string): Mat {
  const r = (SKINS as readonly string[]).includes(skin) ? skin : 'skin2';
  return build(r, [0, 1, 2, 3], 0);
}

export function hairMat(color: string): Mat {
  const [r, steps] = HAIR_COLORS[color] ?? HAIR_COLORS.brown;
  return build(r, steps, 0);
}

/** A material from explicit colour names (props, details). */
export function matOf(d: string, s: string, m: string, l: string): Mat {
  return { d: pal(d), s: pal(s), m: pal(m), l: pal(l), ramp: d.split('.')[0] };
}

/** Fixed prop materials. */
export const PROP = {
  wood: (): Mat => matOf('wood.0', 'wood.1', 'wood.3', 'wood.4'),
  darkwood: (): Mat => matOf('wood.0', 'wood.0', 'wood.1', 'wood.2'),
  leather: (): Mat => matOf('wood.0', 'wood.1', 'wood.2', 'wood.3'),
  straw: (): Mat => matOf('straw.0', 'straw.1', 'straw.2', 'straw.3'),
  brass: (): Mat => matOf('straw.0', 'straw.1', 'straw.3', 'straw.4'),
  iron: (): Mat => matOf('iron.0', 'iron.1', 'iron.2', 'iron.3'),
  copper: (): Mat => matOf('copper.0', 'copper.1', 'copper.2', 'copper.3'),
  bamboo: (): Mat => matOf('bamboo.0', 'bamboo.1', 'bamboo.2', 'bamboo.3'),
  paper: (): Mat => matOf('paper.1', 'paper.2', 'paper.3', 'paper.4'),
  amber: (): Mat => matOf('amber.1', 'amber.2', 'amber.3', 'amber.4'),
  stone: (): Mat => matOf('stone.1', 'stone.2', 'stone.4', 'stone.5'),
};
