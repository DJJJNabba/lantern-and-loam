/**
 * Character-creator state (pure): a flat set of option fields over the character rig vocabulary, stepping, presets,
 * randomise, and conversion to / from a CharacterLook. Unit-tested in look-editor.test.ts.
 */
import type { CharacterLook } from '@/core/schema/npc';
import { PLAYER_LOOK, PLAYER_PRESETS } from '@/art/characters/player-looks';

export const BODY_OPTS = ['average', 'slim', 'broad', 'round', 'elder'] as const;
export const SKIN_OPTS = ['skin1', 'skin2', 'skin3', 'skin4', 'skin5'] as const;
export const HAIR_OPTS = [
  'crop', 'crop_spiky', 'spiky', 'buzz', 'curls_short', 'curls', 'parted', 'floppy', 'undercut', 'swept', 'pompadour', 'shaggy',
  'wild', 'bob', 'bob_short', 'long', 'waves', 'ponytail', 'ponytail_short', 'braid', 'braid_side', 'twin_braids', 'pigtails',
  'bun', 'bun_messy', 'topknot', 'coil', 'puff', 'cloud', 'locs', 'balding', 'bald',
] as const;
export const HAIR_COLOR_OPTS = ['black', 'brown', 'chestnut', 'auburn', 'copper', 'blonde', 'ash', 'grey', 'white', 'silver', 'plum', 'indigo'] as const;
export const TOP_OPTS = [
  'wrap_jacket', 'tunic', 'shirt', 'shirt_high', 'shirt_billowy', 'sleeveless', 'smock', 'pinafore', 'jacket_short',
  'quilted_jacket', 'vest_padded', 'vest_fleece', 'waistcoat', 'cardigan', 'coat_long', 'coat_hooded', 'oilskin_coat',
  'patchwork_coat', 'robe', 'poncho', 'shawls',
] as const;
export const BOTTOM_OPTS = ['trousers', 'trousers_wide', 'trousers_rolled', 'trousers_tucked', 'trousers_baggy', 'shorts', 'leggings', 'skirt', 'skirt_long', 'skirt_wrap'] as const;
export const SHOE_OPTS = ['boots', 'boots_tall', 'shoes', 'sandals', 'clogs', 'felt_boots', 'slippers', 'barefoot'] as const;
export const HAT_OPTS = [
  'none', 'sunhat', 'sunhat_wide', 'sunhat_flower', 'paddy_hat', 'brim_hat', 'felt_hat', 'cap', 'knit_cap', 'bandana',
  'headscarf', 'headscarf_bow', 'headscarf_knot', 'headwrap_tall', 'hood', 'headband',
] as const;
/** Cloth colours (dyeable `cloth` first = undyed). */
export const COLOR_OPTS = [
  'cloth', 'paper', 'white', 'straw', 'autumn', 'clay', 'vermilion', 'blossom', 'plum', 'indigo', 'navy', 'blue', 'sky', 'water',
  'mist', 'moss', 'tea', 'bamboo', 'cedar', 'earth', 'wood', 'slate', 'stone', 'charcoal', 'black',
] as const;
/** Face options: single tokens or '+'-joined pairs. */
export const FACE_OPTS = [
  'none', 'rosy', 'freckles', 'freckles+rosy', 'lashes', 'eyes_sleepy', 'eyes_wide', 'glasses', 'glasses+freckles', 'grin',
  'grin+rosy', 'brows_thick', 'stubble', 'beard_short', 'beard', 'beard_short+brows_thick', 'moustache', 'wrinkles', 'earring', 'earrings', 'sunburn',
] as const;
export const EXTRA_OPTS = [
  'none', 'scarf', 'neckerchief', 'apron', 'apron_long', 'apron_leather', 'sash', 'belt', 'tool_belt', 'satchel', 'basket', 'beads', 'flower',
  'hairpin', 'crane_pin', 'umbrella', 'bug_net',
] as const;

export interface LookState {
  body: string; skin: string; hair: string; hairColor: string;
  top: string; topColor: string; trimColor: string; bottom: string; bottomColor: string; shoes: string;
  hat: string; hatColor: string; face: string; extra: string; extraColor: string;
}
export type LookField = keyof LookState;

export interface FieldSpec { key: LookField; label: string; options: readonly string[]; color?: boolean; group: 'body' | 'clothes' | 'extras' }

/** Editor rows in display order. */
export const FIELDS: readonly FieldSpec[] = [
  { key: 'body', label: 'Build', options: BODY_OPTS, group: 'body' },
  { key: 'skin', label: 'Skin', options: SKIN_OPTS, group: 'body' },
  { key: 'hair', label: 'Hair', options: HAIR_OPTS, group: 'body' },
  { key: 'hairColor', label: 'Hair colour', options: HAIR_COLOR_OPTS, group: 'body' },
  { key: 'face', label: 'Face', options: FACE_OPTS, group: 'body' },
  { key: 'top', label: 'Top', options: TOP_OPTS, group: 'clothes' },
  { key: 'topColor', label: 'Top colour', options: COLOR_OPTS, color: true, group: 'clothes' },
  { key: 'trimColor', label: 'Trim', options: COLOR_OPTS, color: true, group: 'clothes' },
  { key: 'bottom', label: 'Bottom', options: BOTTOM_OPTS, group: 'clothes' },
  { key: 'bottomColor', label: 'Bottom colour', options: COLOR_OPTS, color: true, group: 'clothes' },
  { key: 'shoes', label: 'Shoes', options: SHOE_OPTS, group: 'clothes' },
  { key: 'hat', label: 'Hat', options: HAT_OPTS, group: 'extras' },
  { key: 'hatColor', label: 'Hat colour', options: COLOR_OPTS, color: true, group: 'extras' },
  { key: 'extra', label: 'Accessory', options: EXTRA_OPTS, group: 'extras' },
  { key: 'extraColor', label: 'Its colour', options: COLOR_OPTS, color: true, group: 'extras' },
];

export const fieldSpec = (k: LookField): FieldSpec => FIELDS.find((f) => f.key === k)!;

/** "wrap_jacket" -> "Wrap jacket", "beard_short+brows_thick" -> "Short beard, thick brows". */
export function optionLabel(v: string): string {
  if (v === 'none') return 'None';
  const nice: Record<string, string> = {
    skin1: 'Tone 1', skin2: 'Tone 2', skin3: 'Tone 3', skin4: 'Tone 4', skin5: 'Tone 5', cloth: 'Undyed',
    beard_short: 'short beard', brows_thick: 'thick brows', eyes_sleepy: 'sleepy eyes', eyes_wide: 'wide eyes', crop_spiky: 'spiky crop',
    curls_short: 'short curls', bob_short: 'short bob', ponytail_short: 'short ponytail', braid_side: 'side braid',
    twin_braids: 'twin braids', bun_messy: 'messy bun', sunhat_wide: 'wide sunhat', sunhat_flower: 'flower sunhat',
    paddy_hat: 'paddy hat', brim_hat: 'brimmed hat', felt_hat: 'felt hat', knit_cap: 'knit cap', headscarf_bow: 'scarf with bow',
    headscarf_knot: 'knotted scarf', headwrap_tall: 'tall headwrap', shirt_high: 'high collar', shirt_billowy: 'billowy shirt',
    jacket_short: 'short jacket', quilted_jacket: 'quilted jacket', vest_padded: 'padded vest', vest_fleece: 'fleece vest',
    coat_long: 'long coat', coat_hooded: 'hooded coat', oilskin_coat: 'oilskin coat', patchwork_coat: 'patchwork coat',
    trousers_wide: 'wide trousers', trousers_rolled: 'rolled trousers', trousers_tucked: 'tucked trousers', trousers_baggy: 'baggy trousers',
    skirt_long: 'long skirt', skirt_wrap: 'wrap skirt', boots_tall: 'tall boots', felt_boots: 'felt boots', apron_long: 'long apron',
    tool_belt: 'tool belt', apron_leather: 'leather apron', crane_pin: 'crane pin', bug_net: 'bug net', wrap_jacket: 'wrap jacket',
  };
  const words = v.split('+').map((p) => nice[p] ?? p.replace(/_/g, ' '));
  const s = words.join(', ');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const pick = <T extends string>(opts: readonly T[], v: string | undefined, d: T): string => (v && (opts as readonly string[]).includes(v) ? v : d);

/** Parse a CharacterLook (e.g. a preset) into editor fields; unknown values snap to defaults. */
export function fromLook(look: CharacterLook): LookState {
  const colors = look.outfit?.colors ?? [];
  const [hat, hatColor] = (look.hat ?? 'none').split(':');
  const acc = (look.accessories ?? [])[0] ?? 'none';
  const [extra, extraColor] = acc.split(':');
  const faceTokens = (look.face ?? []).filter((t) => t);
  const faceKey = faceTokens.length ? faceTokens.join('+') : 'none';
  const face = (FACE_OPTS as readonly string[]).includes(faceKey) ? faceKey
    : faceTokens.find((t) => (FACE_OPTS as readonly string[]).includes(t)) ?? 'none';
  return {
    body: pick(BODY_OPTS, look.body, 'average'), skin: pick(SKIN_OPTS, look.skin, 'skin2'),
    hair: pick(HAIR_OPTS, look.hair?.style, 'crop'), hairColor: pick(HAIR_COLOR_OPTS, look.hair?.color, 'chestnut'),
    top: pick(TOP_OPTS, look.outfit?.top, 'wrap_jacket'), topColor: pick(COLOR_OPTS, colors[0], 'cloth'),
    trimColor: pick(COLOR_OPTS, colors[1], 'paper'), bottom: pick(BOTTOM_OPTS, look.outfit?.bottom, 'trousers'),
    bottomColor: pick(COLOR_OPTS, colors[2], 'slate'), shoes: pick(SHOE_OPTS, look.outfit?.shoes, 'boots'),
    hat: pick(HAT_OPTS, hat, 'none'), hatColor: pick(COLOR_OPTS, hatColor, 'straw'),
    face, extra: pick(EXTRA_OPTS, extra, 'none'), extraColor: pick(COLOR_OPTS, extraColor, 'vermilion'),
  };
}

/** Editor fields -> CharacterLook for the rig / portrait / save. */
export function toLook(s: LookState): CharacterLook {
  const look: CharacterLook = {
    body: s.body as CharacterLook['body'], skin: s.skin,
    hair: { style: s.hair, color: s.hairColor },
    face: s.face === 'none' ? [] : s.face.split('+'),
    outfit: { top: s.top, bottom: s.bottom, colors: [s.topColor, s.trimColor, s.bottomColor, 'wood'], shoes: s.shoes },
    accessories: s.extra === 'none' ? [] : [`${s.extra}:${s.extraColor}`],
  };
  if (s.hat !== 'none') look.hat = `${s.hat}:${s.hatColor}`;
  return look;
}

/** Step one field by +-1 (wrapping). Returns a new state. */
export function step(s: LookState, key: LookField, dir: number): LookState {
  const opts = fieldSpec(key).options;
  const i = Math.max(0, opts.indexOf(s[key]));
  const n = opts.length;
  return { ...s, [key]: opts[(((i + Math.sign(dir || 1)) % n) + n) % n] };
}

/** Set a field (ignored if the value is not an option). */
export function setField(s: LookState, key: LookField, v: string): LookState {
  return fieldSpec(key).options.includes(v) ? { ...s, [key]: v } : s;
}

/** Index of the preset this state equals, or -1. */
export function presetIndex(s: LookState): number {
  return PLAYER_PRESETS.findIndex((p) => sameLook(fromLook(p.look), s));
}

export const presetState = (i: number): LookState => fromLook(PLAYER_PRESETS[((i % PLAYER_PRESETS.length) + PLAYER_PRESETS.length) % PLAYER_PRESETS.length].look);

export function sameLook(a: LookState, b: LookState): boolean {
  return FIELDS.every((f) => a[f.key] === b[f.key]);
}

/** Pleasant colour families for coherent random outfits. */
const PALETTES: readonly (readonly string[])[] = [
  ['indigo', 'paper', 'slate', 'straw'], ['moss', 'straw', 'earth', 'clay'], ['vermilion', 'paper', 'charcoal', 'straw'],
  ['plum', 'blossom', 'indigo', 'paper'], ['tea', 'paper', 'wood', 'autumn'], ['water', 'white', 'navy', 'straw'],
  ['clay', 'straw', 'cedar', 'paper'], ['cloth', 'vermilion', 'slate', 'straw'], ['autumn', 'paper', 'earth', 'moss'],
];

/** A random but tasteful look. `rnd` returns [0, 1) (Math.random by default: cosmetic, local). */
export function randomLook(rnd: () => number = Math.random): LookState {
  const any = <T>(a: readonly T[]): T => a[Math.floor(rnd() * a.length) % a.length];
  const pal = any(PALETTES);
  const hatOn = rnd() < 0.45;
  const extraOn = rnd() < 0.55;
  return {
    body: any(BODY_OPTS.slice(0, 4)), skin: any(SKIN_OPTS), hair: any(HAIR_OPTS.slice(0, 30)), hairColor: any(HAIR_COLOR_OPTS.slice(0, 10)),
    top: any(TOP_OPTS), topColor: pal[0], trimColor: pal[1], bottom: any(BOTTOM_OPTS), bottomColor: pal[2], shoes: any(SHOE_OPTS.slice(0, 6)),
    hat: hatOn ? any(HAT_OPTS.slice(1)) : 'none', hatColor: pal[3], face: any(FACE_OPTS), extra: extraOn ? any(EXTRA_OPTS.slice(1)) : 'none',
    extraColor: pal[1 + Math.floor(rnd() * 3)],
  };
}

/** Stable short key for caching baked previews. */
export const lookKey = (s: LookState): string => FIELDS.map((f) => s[f.key]).join('|');

/** The default farmer as editor fields. */
export const DEFAULT_STATE: Readonly<LookState> = fromLook(PLAYER_LOOK);
