/**
 * The CharacterLook vocabulary: every option name the rig knows, keyword lists used to map free text onto options,
 * and `resolveLook()` / `validateLook()`. Unknown strings fall back to the nearest default and are reported.
 */
import type { CharacterLook } from '@/core/schema/npc';
import { CLOTH, CLOTH_ALIASES, HAIR_ALIASES, HAIR_COLORS, SKINS } from './materials';

type KW = Readonly<Record<string, readonly string[]>>;

export const BUILDS = ['average', 'slim', 'broad', 'round', 'child', 'elder'] as const;
export type Build = (typeof BUILDS)[number];
const BUILD_KW: KW = {
  slim: ['slim', 'thin', 'lanky', 'lean', 'narrow', 'wiry'], broad: ['broad', 'strong', 'big', 'burly', 'tall'],
  round: ['round', 'stout', 'barrel', 'plump', 'soft', 'short'], child: ['child', 'kid', 'small'], elder: ['elder', 'old', 'stooped'],
  average: ['average', 'medium'],
};

export const HAIR_STYLES = [
  'bald', 'balding', 'buzz', 'crop', 'crop_spiky', 'spiky', 'curls_short', 'curls', 'parted', 'floppy', 'undercut', 'swept',
  'pompadour', 'shaggy', 'wild', 'bob', 'bob_short', 'long', 'waves', 'ponytail', 'ponytail_short', 'braid', 'braid_side',
  'twin_braids', 'pigtails', 'bun', 'bun_messy', 'topknot', 'coil', 'puff', 'cloud', 'locs',
] as const;
export type HairStyle = (typeof HAIR_STYLES)[number];
const HAIR_KW: KW = {
  bald: ['bald', 'shining dome', 'shaved head'], balding: ['balding', 'bald crown', 'fringe round the back'],
  buzz: ['buzz', 'shaved close', 'stubble hair', 'shaved'], crop: ['crop', 'cropped', 'short hair'],
  crop_spiky: ['sticks up', 'crown', 'tuft'], spiky: ['spiky', 'spikes', 'mop', 'uncombable'],
  curls_short: ['tight curls', 'short curls'], curls: ['curls', 'curly'], parted: ['parted', 'side part', 'neat'],
  floppy: ['floppy', 'in his eyes', 'in her eyes'], undercut: ['cropped at the sides', 'longer on top', 'undercut'],
  swept: ['asymmetric', 'sweep', 'swept over'], pompadour: ['pompadour', 'swept-up', 'quiff'], shaggy: ['shaggy', 'unkempt'],
  wild: ['wild'], bob: ['bob', 'chin-length'], bob_short: ['short bob', 'pageboy'], long: ['long loose', 'long straight', 'long hair'],
  waves: ['waves', 'wavy'], ponytail: ['ponytail'], ponytail_short: ['stubby', 'short ponytail'],
  braid: ['braid', 'plait'], braid_side: ['over the shoulder', 'side braid', 'long braid'], twin_braids: ['two braids', 'twin braids'],
  pigtails: ['pigtails', 'bunches'], bun: ['bun'], bun_messy: ['messy knot', 'loose knot', 'messy bun', 'knot'],
  topknot: ['topknot', 'top knot'], coil: ['coil', 'tall smooth'], puff: ['puff'], cloud: ['cloud', 'fluffy'],
  locs: ['locs', 'dreadlocks', 'wrapped high'],
};

export const TOPS = [
  'shirt', 'shirt_high', 'shirt_billowy', 'tunic', 'sleeveless', 'smock', 'smock_child', 'pinafore', 'wrap_jacket',
  'jacket_short', 'courier_jacket', 'quilted_jacket', 'vest_padded', 'vest_fleece', 'waistcoat', 'cardigan', 'coat_long',
  'scholar_coat', 'shop_coat', 'oilskin_coat', 'patchwork_coat', 'delver_coat', 'mason_jacket', 'coat_hooded', 'robe',
  'vestments', 'poncho', 'shawls',
] as const;
export type Top = (typeof TOPS)[number];
const TOP_KW: KW = {
  shirt: ['shirt'], shirt_high: ['high-necked', 'high neck', 'high collar'], shirt_billowy: ['billowy'], tunic: ['tunic'],
  sleeveless: ['sleeveless', 'undershirt'], smock: ['smock'], smock_child: ["child's smock"], pinafore: ['pinafore', 'dress'],
  wrap_jacket: ['wrap jacket', 'wrap'], jacket_short: ['short jacket', 'jacket'], courier_jacket: ['courier'],
  quilted_jacket: ['quilted jacket', 'patched elbows'], vest_padded: ['quilted', 'padded vest', 'sleeveless jacket'],
  vest_fleece: ['fleece'], waistcoat: ['waistcoat'], cardigan: ['cardigan', 'knitted'], coat_long: ['long coat', 'coat'],
  scholar_coat: ['lowland', 'scholar'], shop_coat: ['shop coat', 'buttons'], oilskin_coat: ['oilcloth', 'waxed'],
  patchwork_coat: ['patchwork'], delver_coat: ['delver'], mason_jacket: ['mason', 'chalk'], coat_hooded: ['hooded'],
  robe: ['robe'], vestments: ['vest', 'over-vest', 'wrap robe'], poncho: ['poncho'], shawls: ['shawl', 'shawls'],
};

export const BOTTOMS = ['trousers', 'trousers_wide', 'trousers_rolled', 'trousers_tucked', 'trousers_baggy', 'shorts', 'leggings', 'skirt', 'skirt_long', 'skirt_wrap', 'none'] as const;
export type Bottom = (typeof BOTTOMS)[number];
const BOTTOM_KW: KW = {
  trousers: ['trousers', 'pants'], trousers_wide: ['wide'], trousers_rolled: ['rolled'], trousers_tucked: ['tucked', 'tall boots'],
  trousers_baggy: ['baggy'], shorts: ['shorts'], leggings: ['leggings'], skirt: ['skirt'], skirt_long: ['long skirt', 'long indigo skirt'],
  skirt_wrap: ['wrap skirt'], none: ['robe', 'none'],
};

export const SHOES = ['boots', 'boots_tall', 'shoes', 'sandals', 'clogs', 'slippers', 'barefoot', 'felt_boots'] as const;
export type Shoe = (typeof SHOES)[number];
const SHOE_KW: KW = {
  boots: ['boots'], boots_tall: ['tall boots', 'high laced', 'laced boots'], shoes: ['shoes', 'city'], sandals: ['sandals'],
  clogs: ['clogs'], slippers: ['slippers'], barefoot: ['bare', 'barefoot'], felt_boots: ['felt', 'soft boots', 'wool socks'],
};

export const HATS = [
  'none', 'sunhat', 'sunhat_wide', 'sunhat_flower', 'paddy_hat', 'reeve_hat', 'brim_hat', 'felt_hat', 'cap', 'knit_cap',
  'bandana', 'headscarf', 'headscarf_bow', 'headscarf_knot', 'headwrap_tall', 'hood', 'hood_peaked', 'delver_helmet', 'headband',
] as const;
export type Hat = (typeof HATS)[number];
const HAT_KW: KW = {
  sunhat: ['sun hat', 'sunhat', 'straw hat'], sunhat_wide: ['very wide', 'reed hat', 'parasol', 'woven'],
  sunhat_flower: ['dried flowers', 'flower band'], paddy_hat: ['flat conical', 'conical', 'paddy'], reeve_hat: ['reeve', 'broad flat'],
  brim_hat: ['wide-brimmed', 'brimmed', 'ranger'], felt_hat: ['felt hat', 'floppy', 'feathers'], cap: ['cap'], knit_cap: ['knitted', 'knit'],
  bandana: ['bandana'], headscarf: ['rolled', 'headscarf'], headscarf_bow: ['bow'], headscarf_knot: ['fish-scale', 'knot'],
  headwrap_tall: ['wrapped', 'wrap'], hood: ['hood'], hood_peaked: ['peaked'], delver_helmet: ['helmet', 'delver'],
  headband: ['headband'], none: ['none', 'no hat', 'bareheaded'],
};

export const FACE = [
  'eyes_round', 'eyes_narrow', 'eyes_sleepy', 'eyes_wide', 'lashes', 'eye_milky', 'brows_thin', 'brows_thick', 'brows_bushy',
  'brow_scar', 'glasses', 'glasses_half', 'glasses_chain', 'freckles', 'rosy', 'sunburn', 'wrinkles', 'smile', 'grin', 'soot',
  'flour', 'paint', 'scar', 'stubble', 'beard', 'beard_short', 'beard_long', 'beard_braid', 'beard_big', 'moustache',
  'moustache_curled', 'earring', 'earrings', 'mask',
] as const;
export type Face = (typeof FACE)[number];
const FACE_KW: KW = {
  eyes_narrow: ['narrow', 'squint', 'long eyes', 'deep-set'], eyes_sleepy: ['sleepy', 'half-lidded', 'heavy-lidded', 'downcast'],
  eyes_wide: ['wide bright', 'wide eyes', 'bright small eyes', 'sharp quick'], lashes: ['lashes'], eye_milky: ['milky'],
  brows_thin: ['thin arched', 'thin brows', 'small straight brows'], brows_thick: ['thick brows', 'heavy brow', 'serious eyebrows', 'expressive eyebrows'],
  brows_bushy: ['bushy', 'enormous'], brow_scar: ['splitting', 'eyebrow scar', 'fishhook nick'], glasses: ['spectacles', 'glasses'],
  glasses_half: ['half-moon', 'reading glasses'], glasses_chain: ['on a chain'], freckles: ['freckle'], rosy: ['rosy', 'ruddy', 'round cheeks'],
  sunburn: ['sunburn', 'wind-chapped', 'sunburnt'], wrinkles: ['wrinkle', 'crow', 'laugh lines', 'sun-creased'],
  smile: ['smile', 'smirk'], grin: ['grin'], soot: ['soot'], flour: ['flour'], paint: ['paint smudge', 'chalk smudge', 'ink smudge'],
  scar: ['scar on her chin', 'nick of a scar', 'scabbed'], stubble: ['stubble'], beard: ['beard'], beard_short: ['short white beard', 'neat short'],
  beard_long: ['long white beard', 'tucked into'], beard_braid: ['braided into', 'beard braid'], beard_big: ['big soft', 'big beard'],
  moustache: ['moustache', 'mustache'], moustache_curled: ['curled moustache', 'twirls'], earring: ['hoop', 'earring'],
  earrings: ['earrings', 'three'], mask: ['mask'], eyes_round: ['eyes'],
};

export const ACCESSORIES = [
  'apron', 'apron_long', 'apron_chef', 'apron_leather', 'apron_bib', 'sash', 'courier_sash', 'office_cord', 'rope_sash', 'belt',
  'tool_belt', 'scarf', 'neckerchief', 'sleeve_cords', 'apron_bells', 'floats', 'keys', 'jar', 'satchel', 'mail_satchel', 'ledger',
  'gauntlet', 'basket', 'pack_frame', 'chart_tube', 'steamers', 'carpenter_square', 'hammer', 'staff_bell', 'crook', 'cane',
  'branch_stick', 'broom', 'umbrella', 'bug_net', 'stick_sword', 'ladle', 'lantern_pole', 'pick_cane', 'flower', 'crane_pin',
  'twig_pin', 'hairpin', 'pencil', 'chopsticks', 'beads',
] as const;
export type Accessory = (typeof ACCESSORIES)[number];
const ACC_KW: KW = {
  apron: ['apron'], apron_long: ['ankle-length apron', 'reaches her ankles', 'long apron'], apron_chef: ["chef's apron", 'white apron'],
  apron_leather: ['leather apron', "mason's apron"], apron_bib: ['bib apron', 'oilskin'], sash: ['sash'], courier_sash: ["courier's sash"],
  office_cord: ['cord of office'], rope_sash: ['rope sash'], belt: ['belt'], tool_belt: ['tool belt'], scarf: ['scarf'],
  neckerchief: ['neckerchief', 'neckscarf'], sleeve_cords: ['sleeves bound'], apron_bells: ['bells'], floats: ['floats'],
  keys: ['keys'], jar: ['jar'], satchel: ['satchel'], mail_satchel: ['mail satchel', 'oversized'], ledger: ['ledger'],
  gauntlet: ['gauntlet'], basket: ['basket'], pack_frame: ['pack-frame', 'pack frame'], chart_tube: ['chart tube', 'tube'],
  steamers: ['steamer'], carpenter_square: ["carpenter's square", 'square'], hammer: ['hammer'], staff_bell: ['staff'],
  crook: ['crook'], cane: ['cane'], branch_stick: ['walking stick', 'tea branch'], broom: ['broom'], umbrella: ['umbrella'],
  bug_net: ['bug net', 'net'], stick_sword: ['stick held up', 'like a sword', 'crooked stick'], ladle: ['ladle'],
  lantern_pole: ['lighting pole', 'pole', 'lantern on a pole'], pick_cane: ['walking pick', 'pick'], flower: ['flower', 'wildflower'],
  crane_pin: ['crane'], twig_pin: ['twig'], hairpin: ['hairpin', 'scoop'], pencil: ['pencil', 'chalk stub'], chopsticks: ['chopsticks'],
  beads: ['beads'],
};

export const IDLES = ['still', 'arms_crossed', 'bounce', 'tremble', 'hands_behind', 'gesture'] as const;
export type Idle = (typeof IDLES)[number];
export const GAITS = ['normal', 'brisk', 'glide', 'stride'] as const;
export type Gait = (typeof GAITS)[number];
export const POSTURES = ['upright', 'stoop', 'hunch'] as const;
export type Posture = (typeof POSTURES)[number];

/** A gear choice with its colours. */
export interface Gear<T extends string> { id: T; colors: string[] }

export interface ResolvedLook {
  build: Build;
  height: number;
  skin: string;
  hair: { style: HairStyle; color: string };
  face: Set<Face>;
  top: Gear<Top>;
  bottom: Gear<Bottom>;
  shoes: Gear<Shoe>;
  hat: Gear<Hat>;
  acc: Gear<Accessory>[];
  idle: Idle;
  gait: Gait;
  posture: Posture;
}

export interface LookIssue { field: string; value: string; used: string }

// ------------------------------------------------------------------------------------------------ matching

const norm = (s: string): string => s.toLowerCase().replace(/[_]+/g, ' ').trim();

/** Exact option, else best keyword match (longest keyword wins), else undefined. */
function match<T extends string>(raw: string, options: readonly T[], kw: KW): T | undefined {
  const s = raw.trim().toLowerCase();
  if ((options as readonly string[]).includes(s)) return s as T;
  const text = ` ${norm(s)} `;
  let best: T | undefined, bestLen = 0;
  for (const o of options) {
    for (const k of [o.replace(/_/g, ' '), ...(kw[o] ?? [])]) {
      const kk = norm(k);
      if (kk.length > bestLen && text.includes(kk)) { best = o; bestLen = kk.length; }
    }
  }
  return best;
}

/** Split 'name:colour:colour' (only when the parts after ':' are colour names). */
function splitSpec(spec: string): [string, string[]] {
  const parts = spec.split(':');
  if (parts.length > 1 && parts.slice(1).every((p) => isColorWord(p))) return [parts[0], parts.slice(1).map((p) => p.trim())];
  return [spec, []];
}
const isColorWord = (w: string): boolean => {
  const b = w.trim().toLowerCase().replace(/[+-]+$/, '');
  return b in CLOTH || b in CLOTH_ALIASES;
};
/** Colour words that appear inside free text, in order. */
function colorsIn(text: string): string[] {
  const out: string[] = [];
  for (const word of text.toLowerCase().split(/[^a-z]+/)) {
    if (!word) continue;
    const c = word in CLOTH ? word : CLOTH_ALIASES[word];
    if (c && !out.includes(c)) out.push(c);
  }
  return out;
}

/** Resolve a look to concrete options, collecting issues for anything that was not an exact option name. */
export function resolveLook(look: CharacterLook = {}): { look: ResolvedLook; issues: LookIssue[] } {
  const issues: LookIssue[] = [];
  const pick = <T extends string>(field: string, raw: string | undefined, options: readonly T[], kw: KW, dflt: T): T => {
    if (raw === undefined || raw === '') return dflt;
    const exact = (options as readonly string[]).includes(raw);
    const m = match(raw, options, kw);
    if (!exact) issues.push({ field, value: raw, used: m ?? dflt });
    return m ?? dflt;
  };
  const gear = <T extends string>(field: string, spec: string | undefined, options: readonly T[], kw: KW, dflt: T, fallbackColors: string[]): Gear<T> => {
    if (!spec) return { id: dflt, colors: fallbackColors };
    const [name, cols] = splitSpec(spec);
    const id = pick(field, name, options, kw, dflt);
    const colors = cols.length ? cols : (options as readonly string[]).includes(name) ? fallbackColors : [...colorsIn(name), ...fallbackColors];
    return { id, colors };
  };

  const build = pick('body', look.body, BUILDS, BUILD_KW, 'average');
  let skin = look.skin ?? 'skin2';
  if (!(SKINS as readonly string[]).includes(skin)) { issues.push({ field: 'skin', value: skin, used: 'skin2' }); skin = 'skin2'; }

  const style = pick('hair.style', look.hair?.style, HAIR_STYLES, HAIR_KW, 'crop');
  let hc = (look.hair?.color ?? 'brown').toLowerCase();
  if (!(hc in HAIR_COLORS)) {
    const a = HAIR_ALIASES[hc] ?? Object.keys(HAIR_COLORS).find((k) => hc.includes(k)) ?? Object.entries(HAIR_ALIASES).find(([k]) => hc.includes(k))?.[1];
    issues.push({ field: 'hair.color', value: hc, used: a ?? 'brown' });
    hc = a ?? 'brown';
  }

  const face = new Set<Face>();
  for (const f of look.face ?? []) {
    const m = pick('face', f, FACE, FACE_KW, 'eyes_round');
    if (m !== 'eyes_round' || /eye/.test(f)) face.add(m);
  }

  const oc = look.outfit?.colors ?? [];
  const top = gear('outfit.top', look.outfit?.top, TOPS, TOP_KW, 'shirt', [oc[0] ?? 'cloth', oc[1] ?? 'paper']);
  if (!top.colors.length) top.colors = ['cloth', 'paper'];
  const bottom = gear('outfit.bottom', look.outfit?.bottom, BOTTOMS, BOTTOM_KW, 'trousers', [oc[2] ?? 'earth', oc[3] ?? oc[0] ?? 'earth']);
  const shoeSpec = look.outfit?.shoes ?? (look.outfit?.bottom && /bare|sandal|clog|slipper|boot|shoe/.test(look.outfit.bottom) ? look.outfit.bottom : undefined);
  const shoes = gear('outfit.shoes', shoeSpec, SHOES, SHOE_KW, build === 'child' ? 'shoes' : 'boots', [oc[3] ?? 'wood']);
  const hat = gear('hat', look.hat, HATS, HAT_KW, 'none', []);
  const acc: Gear<Accessory>[] = [];
  for (const a of look.accessories ?? []) {
    const [name] = splitSpec(a);
    const m = match(name, ACCESSORIES, ACC_KW);
    if (!m) { issues.push({ field: 'accessories', value: a, used: '(dropped)' }); continue; }
    if (!(ACCESSORIES as readonly string[]).includes(name)) issues.push({ field: 'accessories', value: a, used: m });
    if (!acc.some((g) => g.id === m)) acc.push(gear('accessories', a, ACCESSORIES, ACC_KW, m, []));
  }

  const idle = pick('idle', look.idle, IDLES, {}, 'still');
  const gait = pick('gait', look.gait, GAITS, {}, 'normal');
  const posture = pick('posture', look.posture, POSTURES, {}, build === 'elder' ? 'stoop' : 'upright');
  const height = Math.max(-3, Math.min(3, Math.round(look.height ?? 0)));
  return { look: { build, height, skin, hair: { style, color: hc }, face, top, bottom, shoes, hat, acc, idle, gait, posture }, issues };
}

/**
 * Validate a look. Returns `ok` when every string was an exact option name; otherwise `issues` lists each value that
 * was mapped by keyword or fell back to a default (field, original value, option used).
 */
export function validateLook(look: CharacterLook): { ok: boolean; issues: LookIssue[] } {
  const { issues } = resolveLook(look);
  return { ok: issues.length === 0, issues };
}
