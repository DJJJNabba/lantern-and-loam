/**
 * Authoritative character looks for the 28 villagers (realising the "Look" blocks of docs/design/cast.md).
 * The free-text `look` fields in src/content/npcs/*.ts stay as writer notes; THIS table is what the rig bakes into
 * `char.<npcId>` and what the portrait artist and NPC system should read. Every entry uses exact option names
 * (validateLook() reports none) — see src/art/characters/README.md for the vocabulary.
 * The comment on each line names the signature silhouette feature the look must protect.
 */
import type { CharacterLook } from '@/core/schema/npc';

export const CAST_LOOKS: Record<string, CharacterLook> = {
  // long narrow ankle apron + neat bob
  wren: { body: 'slim', height: -1, skin: 'skin2', hair: { style: 'bob', color: 'black' }, face: ['brows_thin'], outfit: { top: 'shirt_high', bottom: 'trousers', colors: ['paper', 'paper', 'indigo'], shoes: 'shoes' }, accessories: ['apron_long:indigo', 'sleeve_cords:vermilion', 'hairpin', 'pencil'] },
  // huge shoulders + bells on the apron strings
  tobin: { body: 'broad', height: 2, skin: 'skin4', hair: { style: 'curls_short', color: 'black' }, face: ['grin', 'brows_thick', 'soot'], outfit: { top: 'sleeveless', bottom: 'trousers', colors: ['vermilion', 'vermilion', 'iron'], shoes: 'boots' }, hat: 'bandana:indigo', accessories: ['apron_leather:wood', 'apron_bells'] },
  // basket hump + long coat tails
  sorrel: { body: 'slim', height: 2, skin: 'skin1', hair: { style: 'bun_messy', color: 'auburn' }, face: ['freckles', 'smile', 'eyes_narrow'], outfit: { top: 'coat_long', bottom: 'trousers_tucked', colors: ['moss', 'paper', 'earth'], shoes: 'boots_tall' }, accessories: ['basket', 'twig_pin'] },
  // the L of the carpenter's square at the hip
  ilka: { body: 'broad', skin: 'skin3', hair: { style: 'braid', color: 'blonde' }, face: ['sunburn', 'scar', 'brows_thick'], outfit: { top: 'smock', bottom: 'trousers', colors: ['clay', 'clay', 'stone'], shoes: 'boots' }, hat: 'headscarf:indigo', accessories: ['apron_leather:wood', 'belt', 'carpenter_square'] },
  // the reed hat wider than his shoulders
  kesh: { body: 'average', skin: 'skin5', hair: { style: 'undercut', color: 'black' }, face: ['eyes_narrow', 'earring', 'brow_scar'], outfit: { top: 'vest_padded', bottom: 'trousers_rolled', colors: ['water', 'indigo', 'indigo'], shoes: 'sandals' }, hat: 'sunhat_wide:straw', accessories: ['floats'] },
  // headscarf bow + steamer stack
  maribel: { body: 'round', skin: 'skin3', hair: { style: 'curls', color: 'chestnut' }, face: ['rosy', 'flour', 'smile'], outfit: { top: 'shirt', bottom: 'trousers', colors: ['paper', 'paper', 'indigo'], shoes: 'clogs' }, hat: 'headscarf_bow:vermilion', accessories: ['apron:straw', 'steamers', 'chopsticks'] },
  // lanky long coat + furled umbrella
  dorian: { body: 'slim', height: 3, posture: 'hunch', skin: 'skin1', hair: { style: 'floppy', color: 'brown' }, face: ['glasses'], outfit: { top: 'scholar_coat', bottom: 'trousers', colors: ['slate', 'plum', 'slate'], shoes: 'shoes' }, accessories: ['umbrella:navy', 'satchel:wood:paper'] },
  // lighting pole + hood
  lune: { body: 'average', skin: 'skin2', hair: { style: 'waves', color: 'white' }, face: ['eyes_sleepy', 'paint'], outfit: { top: 'coat_hooded', bottom: 'leggings', colors: ['indigo', 'plum', 'plum'], shoes: 'felt_boots' }, hat: 'hood:indigo', accessories: ['lantern_pole'] },
  // staff + flat reeve's hat
  oriel: { body: 'elder', height: 2, skin: 'skin5', hair: { style: 'buzz', color: 'white' }, face: ['beard_short', 'wrinkles', 'brows_thin'], outfit: { top: 'coat_long', bottom: 'skirt_long', colors: ['indigo', 'plum', 'plum'], shoes: 'felt_boots' }, hat: 'reeve_hat:indigo', accessories: ['office_cord:vermilion', 'staff_bell'] },
  // enormous hat on a tiny frame + crooked stick
  posy: { body: 'elder', height: -2, skin: 'skin2', hair: { style: 'cloud', color: 'white' }, face: ['rosy', 'wrinkles', 'smile'], outfit: { top: 'quilted_jacket', bottom: 'skirt_wrap', colors: ['tea', 'tea', 'indigo'], shoes: 'sandals' }, hat: 'sunhat_flower:straw', accessories: ['branch_stick'] },
  // bald dome + beard braid + hammer
  hale: { body: 'broad', skin: 'skin4', hair: { style: 'bald', color: 'grey' }, face: ['beard_braid', 'brows_thick', 'soot'], outfit: { top: 'sleeveless', bottom: 'trousers', colors: ['iron', 'iron', 'charcoal'], shoes: 'boots' }, idle: 'arms_crossed', accessories: ['apron_leather:wood', 'neckerchief:vermilion', 'hammer'] },
  // ledger under the arm + looping glasses chain
  odessa: { body: 'average', skin: 'skin3', hair: { style: 'bun', color: 'chestnut' }, face: ['glasses_half', 'glasses_chain', 'eyes_narrow'], outfit: { top: 'shop_coat', bottom: 'skirt_long', colors: ['indigo', 'paper', 'earth'], shoes: 'shoes' }, accessories: ['ledger:clay', 'keys', 'pencil'] },
  // spikes + stick held up like a sword
  pim: { body: 'child', skin: 'skin3', hair: { style: 'spiky', color: 'chestnut' }, face: ['grin', 'scar'], outfit: { top: 'jacket_short', bottom: 'shorts', colors: ['vermilion', 'paper', 'earth'], shoes: 'boots' }, idle: 'bounce', accessories: ['stick_sword'] },
  // upright bug net + hair puff
  juno: { body: 'child', height: -1, skin: 'skin5', hair: { style: 'puff', color: 'black' }, face: ['brows_thick'], outfit: { top: 'pinafore', bottom: 'shorts', colors: ['moss', 'paper', 'moss'], shoes: 'boots:straw' }, accessories: ['bug_net', 'jar'] },
  // the towering pack-frame
  fen: { body: 'average', skin: 'skin3', hair: { style: 'braid_side', color: 'auburn' }, face: ['smile', 'earrings', 'wrinkles'], outfit: { top: 'patchwork_coat', bottom: 'trousers', colors: ['earth', 'plum', 'clay', 'indigo', 'straw'], shoes: 'boots' }, hat: 'felt_hat:earth:vermilion', accessories: ['pack_frame'] },
  // rope sash + long broom
  yew: { body: 'average', height: 2, skin: 'skin4', hair: { style: 'buzz', color: 'silver' }, face: ['eyes_sleepy', 'smile'], outfit: { top: 'vestments', bottom: 'trousers_wide', colors: ['paper', 'vermilion', 'paper'], shoes: 'sandals' }, accessories: ['rope_sash:straw', 'beads', 'broom'] },
  // pompadour + moustache + raised ladle
  berto: { body: 'round', skin: 'skin2', hair: { style: 'pompadour', color: 'auburn' }, face: ['moustache_curled', 'rosy', 'brows_thick'], outfit: { top: 'waistcoat', bottom: 'trousers', colors: ['plum', 'paper', 'earth'], shoes: 'shoes' }, idle: 'gesture', accessories: ['apron_chef:white', 'neckerchief:vermilion', 'ladle'] },
  // wide hat + raised gauntlet arm
  hollis: { body: 'broad', height: 1, skin: 'skin4', hair: { style: 'crop', color: 'ash' }, face: ['brow_scar', 'wrinkles', 'eyes_narrow'], outfit: { top: 'oilskin_coat', bottom: 'trousers_tucked', colors: ['cedar', 'cedar', 'earth'], shoes: 'boots_tall' }, hat: 'brim_hat:cedar:wood', idle: 'gesture', accessories: ['gauntlet:wood'] },
  // tall wrapped hair + satchel at the hip
  maren: { body: 'average', skin: 'skin5', hair: { style: 'locs', color: 'black' }, face: ['glasses_half', 'earring'], outfit: { top: 'coat_long', bottom: 'trousers', colors: ['paper', 'plum', 'plum'], shoes: 'felt_boots:earth' }, hat: 'headwrap_tall:indigo', accessories: ['satchel:wood:vermilion'] },
  // the star-chart tube across the back
  linnet: { body: 'slim', skin: 'skin1', hair: { style: 'crop_spiky', color: 'blonde' }, face: ['freckles', 'eyes_wide', 'flour'], outfit: { top: 'cardigan', bottom: 'skirt_long', colors: ['sky', 'paper', 'indigo'], shoes: 'boots' }, accessories: ['chart_tube', 'pencil'] },
  // helmet lamp + beard in the belt + pick
  garrick: { body: 'elder', height: 1, posture: 'hunch', skin: 'skin3', hair: { style: 'wild', color: 'white' }, face: ['eye_milky', 'beard_long', 'wrinkles', 'brows_bushy'], outfit: { top: 'delver_coat', bottom: 'trousers', colors: ['slate', 'copper', 'charcoal'], shoes: 'boots' }, hat: 'delver_helmet:iron', accessories: ['pick_cane'] },
  // peaked hood + mask + trailing shawl
  sable: { body: 'slim', height: 2, skin: 'skin2', hair: { style: 'long', color: 'white' }, face: ['mask'], outfit: { top: 'shawls', bottom: 'none', colors: ['indigo', 'indigo', 'mist'], shoes: 'barefoot' }, hat: 'hood_peaked:mist--', gait: 'glide' },
  // crook + rounded shoulders + cap
  bram: { body: 'broad', height: 3, posture: 'hunch', skin: 'skin1', hair: { style: 'shaggy', color: 'auburn' }, face: ['beard_big', 'rosy', 'eyes_sleepy'], outfit: { top: 'vest_fleece', bottom: 'trousers', colors: ['paper', 'plum', 'earth'], shoes: 'boots' }, hat: 'knit_cap:indigo', accessories: ['crook', 'flower'] },
  // the satchel + the hair sweep
  nessa: { body: 'slim', skin: 'skin4', hair: { style: 'swept', color: 'black' }, face: ['sunburn', 'eyes_wide'], outfit: { top: 'courier_jacket', bottom: 'leggings', colors: ['indigo', 'straw', 'earth'], shoes: 'boots_tall' }, gait: 'brisk', accessories: ['courier_sash:vermilion', 'mail_satchel:wood:slate'] },
  // flat wide straw hat (+ duck, separate sprite)
  anselm: { body: 'average', skin: 'skin3', hair: { style: 'ponytail_short', color: 'brown' }, face: ['grin', 'stubble', 'sunburn'], outfit: { top: 'waistcoat', bottom: 'trousers_rolled', colors: ['earth', 'paper', 'bamboo', 'earth'], shoes: 'barefoot:earth' }, hat: 'paddy_hat:straw', accessories: ['belt:straw'] },
  // headscarf knot + long apron + crossed arms
  thessaly: { body: 'round', height: -1, skin: 'skin5', hair: { style: 'crop', color: 'grey' }, face: ['grin', 'wrinkles', 'earring'], outfit: { top: 'sleeveless', bottom: 'trousers', colors: ['paper', 'paper', 'charcoal'], shoes: 'boots:charcoal' }, hat: 'headscarf_knot:water', idle: 'arms_crossed', accessories: ['apron_bib:navy'] },
  // upright column + hair coil + long sleeves
  ysolde: { body: 'slim', height: 1, skin: 'skin1', hair: { style: 'coil', color: 'white' }, face: ['brows_thin', 'eyes_narrow'], outfit: { top: 'robe', bottom: 'none', colors: ['plum', 'indigo', 'plum'], shoes: 'slippers:plum' }, accessories: ['crane_pin'] },
  // cane + eyebrows
  stellan: { body: 'elder', skin: 'skin3', hair: { style: 'balding', color: 'grey' }, face: ['brows_bushy', 'wrinkles'], outfit: { top: 'mason_jacket', bottom: 'trousers_baggy', colors: ['stone', 'stone', 'earth'], shoes: 'slippers:plum' }, idle: 'tremble', accessories: ['scarf:clay', 'cane'] },
};

export const CAST_NAMES: Record<string, string> = {
  wren: 'Wren', tobin: 'Tobin', sorrel: 'Sorrel', ilka: 'Ilka', kesh: 'Kesh', maribel: 'Maribel', dorian: 'Dorian', lune: 'Lune',
  oriel: 'Oriel', posy: 'Posy', hale: 'Hale', odessa: 'Odessa', pim: 'Pim', juno: 'Juno', fen: 'Fen', yew: 'Yew', berto: 'Berto',
  hollis: 'Hollis', maren: 'Maren', linnet: 'Linnet', garrick: 'Garrick', sable: 'Sable', bram: 'Bram', nessa: 'Nessa',
  anselm: 'Anselm', thessaly: 'Thessaly', ysolde: 'Ysolde', stellan: 'Stellan', player: 'Player',
};
