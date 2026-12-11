/** NPC, schedule and dialogue schemas. Owner: orchestrator; the NPC system agent may extend additively. */
import type { Dir, Season } from '../types';
import type { Condition } from './common';

/**
 * Character look, consumed by the character rig generator (src/art/characters) to produce the walk sheet and portrait.
 * The rig agent owns the exact option vocabularies and documents them (with a rendered swatch sheet) in
 * src/art/characters/README.md. Every string field also accepts free text: the rig maps it to the nearest option by
 * keyword and `validateLook()` (src/art/characters/rig) reports what it could not match.
 *
 * Gear strings may carry colours: `'<option>[:<colour>[:<colour2>]]'`, e.g. `'sunhat_wide:straw'`,
 * `'apron_long:indigo'`, `'coat_long:moss:paper'`. Colours are cloth colour names (indigo, paper, vermilion, moss ...).
 */
export interface CharacterLook {
  body?: CharacterBuild;
  /** Palette ramp name for skin, 'skin1' (palest) .. 'skin5' (deepest). */
  skin?: string;
  hair?: { style: HairStyleName; color: string };
  /** Face tokens: eyes, brows, glasses, beards/moustaches, freckles, wrinkles, scars, earrings ... */
  face?: FaceToken[];
  /** colors: [top main, top trim/under layer, bottom, shoes] (cloth colour names). */
  outfit?: { top: TopName; bottom?: BottomName; colors?: string[]; shoes?: ShoeName };
  hat?: HatName;
  accessories?: AccessoryName[];
  /** Free-text art direction used when hand-tuning. */
  notes?: string;
  /** (rig) Height offset in px, -3..3 (legs first, then torso). */
  height?: number;
  /** (rig) Idle mannerism. */
  idle?: 'still' | 'arms_crossed' | 'bounce' | 'tremble' | 'hands_behind' | 'gesture' | (string & {});
  /** (rig) Walk style: 'brisk' = faster cycle, 'glide' = no bob. */
  gait?: 'normal' | 'brisk' | 'glide' | 'stride' | (string & {});
  /** (rig) Upper-body posture. Elders default to 'stoop'. */
  posture?: 'upright' | 'stoop' | 'hunch' | (string & {});
}

/** Body builds. 'round' (stout/soft) is a rig addition. Children are visibly smaller, elders slightly stooped. */
export type CharacterBuild = 'slim' | 'average' | 'broad' | 'child' | 'elder' | 'round';
/** Option names known to the rig (see src/art/characters/README.md). Any other string is matched by keyword. */
export type HairStyleName =
  | 'bald' | 'balding' | 'buzz' | 'crop' | 'crop_spiky' | 'spiky' | 'curls_short' | 'curls' | 'parted' | 'floppy'
  | 'undercut' | 'swept' | 'pompadour' | 'shaggy' | 'wild' | 'bob' | 'bob_short' | 'long' | 'waves' | 'ponytail'
  | 'ponytail_short' | 'braid' | 'braid_side' | 'twin_braids' | 'pigtails' | 'bun' | 'bun_messy' | 'topknot' | 'coil'
  | 'puff' | 'cloud' | 'locs' | (string & {});
export type TopName =
  | 'shirt' | 'shirt_high' | 'shirt_billowy' | 'tunic' | 'sleeveless' | 'smock' | 'smock_child' | 'pinafore'
  | 'wrap_jacket' | 'jacket_short' | 'courier_jacket' | 'quilted_jacket' | 'vest_padded' | 'vest_fleece' | 'waistcoat'
  | 'cardigan' | 'coat_long' | 'scholar_coat' | 'shop_coat' | 'oilskin_coat' | 'patchwork_coat' | 'delver_coat'
  | 'mason_jacket' | 'coat_hooded' | 'robe' | 'vestments' | 'poncho' | 'shawls' | (string & {});
export type BottomName =
  | 'trousers' | 'trousers_wide' | 'trousers_rolled' | 'trousers_tucked' | 'trousers_baggy' | 'shorts' | 'leggings'
  | 'skirt' | 'skirt_long' | 'skirt_wrap' | 'none' | (string & {});
export type ShoeName = 'boots' | 'boots_tall' | 'shoes' | 'sandals' | 'clogs' | 'slippers' | 'barefoot' | 'felt_boots' | (string & {});
export type HatName =
  | 'none' | 'sunhat' | 'sunhat_wide' | 'sunhat_flower' | 'paddy_hat' | 'reeve_hat' | 'brim_hat' | 'felt_hat' | 'cap'
  | 'knit_cap' | 'bandana' | 'headscarf' | 'headscarf_bow' | 'headscarf_knot' | 'headwrap_tall' | 'hood' | 'hood_peaked'
  | 'delver_helmet' | 'headband' | (string & {});
export type FaceToken =
  | 'eyes_round' | 'eyes_narrow' | 'eyes_sleepy' | 'eyes_wide' | 'lashes' | 'eye_milky' | 'brows_thin' | 'brows_thick'
  | 'brows_bushy' | 'brow_scar' | 'glasses' | 'glasses_half' | 'glasses_chain' | 'freckles' | 'rosy' | 'sunburn'
  | 'wrinkles' | 'smile' | 'grin' | 'soot' | 'flour' | 'paint' | 'scar' | 'stubble' | 'beard' | 'beard_short'
  | 'beard_long' | 'beard_braid' | 'beard_big' | 'moustache' | 'moustache_curled' | 'earring' | 'earrings' | 'mask'
  | (string & {});
export type AccessoryName =
  | 'apron' | 'apron_long' | 'apron_chef' | 'apron_leather' | 'apron_bib' | 'sash' | 'courier_sash' | 'office_cord'
  | 'rope_sash' | 'belt' | 'tool_belt' | 'scarf' | 'neckerchief' | 'sleeve_cords' | 'apron_bells' | 'floats' | 'keys'
  | 'jar' | 'satchel' | 'mail_satchel' | 'ledger' | 'gauntlet' | 'basket' | 'pack_frame' | 'chart_tube' | 'steamers'
  | 'carpenter_square' | 'hammer' | 'staff_bell' | 'crook' | 'cane' | 'branch_stick' | 'broom' | 'umbrella' | 'bug_net'
  | 'stick_sword' | 'ladle' | 'lantern_pole' | 'pick_cane' | 'flower' | 'crane_pin' | 'twig_pin' | 'hairpin'
  | 'pencil' | 'chopsticks' | 'beads' | (string & {});

export interface NpcDef {
  /** lowercase id, e.g. 'wren'. */
  id: string;
  name: string;
  fullName?: string;
  /** Short role line: "Tea apprentice". */
  role: string;
  age: 'child' | 'adult' | 'elder';
  birthday: { season: Season; day: number };
  romanceable?: boolean;
  /** Home map + spot name where they sleep. */
  home: { map: string; spot: string };
  look?: CharacterLook;
  /** Sprite sheet id (default `char.<id>`) and portrait id (default `portrait.<id>`). */
  sprite?: string;
  portrait?: string;
  /** One-paragraph biography (almanac + writer reference). */
  bio: string;
  /** Personality keywords for writers. */
  traits?: string[];
  /** Gift tastes: item ids, or 'tag:<tag>' / 'category:<cat>' selectors. Unlisted items are neutral. */
  gifts?: { love?: string[]; like?: string[]; dislike?: string[]; hate?: string[] };
  /** Other NPC ids -> relation label ('mother', 'mentor', 'rival', 'friend'). */
  relations?: Record<string, string>;
  /** Shop id they run, if any. */
  shop?: string;
  schedules?: ScheduleDef[];
}

/** A day plan. The highest-priority schedule whose `when` holds is used for the day. */
export interface ScheduleDef {
  id?: string;
  when?: Condition;
  /** Higher wins. Default 0. */
  priority?: number;
  stops: ScheduleStop[];
}

export interface ScheduleStop {
  /** Minutes since midnight when the NPC leaves for this stop. */
  time: number;
  map: string;
  /** Named spot on that map (maps declare spots with `m.spot(name, tx, ty)`). */
  spot: string;
  facing?: Dir;
  /** Idle animation / activity at the stop: 'sit','sweep','read','tend','fish','hammer','drink_tea','sleep', ... */
  doing?: string;
}

/** All talk lines for one NPC. One file per NPC in src/content/dialogue/<npc>.ts. */
export interface DialogueDef {
  /** NPC id (also the registry id). */
  id: string;
  /** Candidate lines; the system picks by priority, then randomly among those whose condition holds. */
  lines: DialogueLine[];
  /** Reactions to gifts by taste; {item} is replaced by the item name. */
  gift?: { love?: string[]; like?: string[]; neutral?: string[]; dislike?: string[]; hate?: string[]; birthday?: string[] };
  /** First meeting. */
  intro?: string[];
  /** Short lines for a second chat on the same day (one is picked at random). */
  again?: string[];
}

export interface DialogueLine {
  /** One string per dialogue box page. Inline markup: {player}, {farm}, {c:amber}text{/c}, {e:happy} to switch portrait emotion. */
  text: string[];
  when?: Condition;
  /** Higher beats lower when several lines qualify. Default 0. */
  priority?: number;
  /** Only ever shown once per player. */
  once?: boolean;
  /** Portrait emotion: 'neutral' | 'happy' | 'sad' | 'angry' | 'surprised' | 'blush'. */
  emotion?: string;
  /** Optional player choices; each can branch to follow-up pages and grant friendship. */
  choices?: { text: string; reply: string[]; friendship?: number; flag?: string }[];
}
