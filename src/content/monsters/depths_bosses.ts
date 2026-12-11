/**
 * The six guardians of the Hollow Stair, one on the last floor of each biome. `ai: 'boss'` with
 * `aiProps.script` naming an entry of BOSS_SCRIPTS (arena, three attacks with timings, phase change, reward).
 * Owner: depthsdata. Design doc: docs/design/depths.md §4.3.
 */
import type { MonsterDef } from '@/core/schema';

export interface BossAttack {
  id: string; name: string;
  /** Seconds of telegraph before the hit lands. */
  windup: number;
  /** Seconds the hit is live. */
  active: number;
  /** Seconds the boss is open to punishment afterwards. */
  recover: number;
  cooldown: number;
  tell: string;
  desc: string;
}

export interface BossScript {
  id: string;
  arena: string;
  attacks: [BossAttack, BossAttack, BossAttack];
  /** HP fraction at which phase two starts. */
  phaseAt: number;
  phase: string;
  /** Monster ids this boss may summon. */
  adds?: string[];
  reward: string;
  /** Shared flag set when beaten. */
  flag: string;
}

export const BOSS_SCRIPTS: Record<string, BossScript> = {
  brine_crock: {
    id: 'brine_crock', phaseAt: 0.5, flag: 'depths.boss.brine_crock', adds: ['mossling', 'jar_mimic'],
    arena: 'A round store-room 14 tiles across ringed by eight sealed jars; the floor is sticky with old brine.',
    attacks: [
      { id: 'lid_slam', name: 'Lid Slam', windup: 0.9, active: 0.2, recover: 1.2, cooldown: 3.0, tell: 'shadow_grows',
        desc: 'Hops high; its shadow swells under the player; lands with a 40 px shockwave.' },
      { id: 'brine_spray', name: 'Brine Spray', windup: 0.7, active: 1.0, recover: 0.8, cooldown: 4.0, tell: 'tilt',
        desc: 'Tilts and sprays a 60° cone; leaves slowing brine puddles for 5 s.' },
      { id: 'call_the_jars', name: 'Call the Jars', windup: 1.0, active: 0.1, recover: 1.5, cooldown: 12.0, tell: 'rattle',
        desc: 'Rattles its lid; two wall jars crack open and release a jar mimic or 2 mosslings.' },
    ],
    phase: 'Lid cracks: Lid Slam becomes a double slam (second 0.6 s after the first); Brine Spray sweeps 90° while firing.',
    reward: 'Crock-Breaker mallet, Brine Crock Seal, 3 stone eggs; lights the floor-10 waypoint.',
  },
  old_gutterwhisker: {
    id: 'old_gutterwhisker', phaseAt: 0.5, flag: 'depths.boss.old_gutterwhisker', adds: ['drip_eft'],
    arena: 'A drowned gallery: one big black pool with four flat stepping-stone islands and a dry rim.',
    attacks: [
      { id: 'whisker_sweep', name: 'Whisker Sweep', windup: 0.8, active: 0.4, recover: 0.9, cooldown: 3.0, tell: 'bubbles_whiskers_rise',
        desc: 'Surfaces at the rim; two long barbels sweep a 180° arc, reach 56 px.' },
      { id: 'spit_volley', name: 'Spit Volley', windup: 0.6, active: 0.6, recover: 0.8, cooldown: 4.0, tell: 'throat_swell',
        desc: 'Three water beads in a 40° fan, 0.25 s apart; beads burst into slick puddles.' },
      { id: 'belly_flop', name: 'Belly Flop', windup: 1.1, active: 0.2, recover: 2.5, cooldown: 7.0, tell: 'shadow_on_island',
        desc: 'Leaps onto an island (48 px impact) and lies stranded for 2.5 s: the big damage window.' },
    ],
    phase: 'The pool drains through a crack: Gutterwhisker hunts on land (chase, 70 px/s) and dripstone falls from the ceiling at telegraphed spots (0.8 s shadow).',
    reward: 'Whisker Crescent sickle, Gutterwhisker\'s Barbel, 2 cave pearls; lights the floor-20 waypoint.',
  },
  unlit_keeper: {
    id: 'unlit_keeper', phaseAt: 0.5, flag: 'depths.boss.unlit_keeper', adds: ['gloom_wisp'],
    arena: 'A long pillared hall with six dead lantern niches. It takes +50% damage while standing inside a lit lantern circle.',
    attacks: [
      { id: 'pole_sweep', name: 'Pole Sweep', windup: 0.9, active: 0.35, recover: 1.0, cooldown: 3.0, tell: 'hook_glint',
        desc: 'Raises its lamp-pole; the hook glints; sweeps 270° at 56 px reach.' },
      { id: 'hook_pull', name: 'Hook and Pull', windup: 0.7, active: 0.3, recover: 1.2, cooldown: 6.0, tell: 'line_drawn',
        desc: 'A faint line marks the cast; hooks the player and pulls 64 px, then kicks 0.5 s later (dodge the kick).' },
      { id: 'great_douse', name: 'Great Douse', windup: 1.5, active: 0.1, recover: 2.0, cooldown: 15.0, tell: 'inhale_hall_dims',
        desc: 'Inhales; every lit lantern in the hall goes out and two gloom wisps rise.' },
    ],
    phase: 'Its empty cage fills with stolen blue light: four slow homing flames every 6 s, and Pole Sweep swings twice.',
    reward: 'Keeper\'s Pole staff, Keeper\'s Lamp-Cage, vault jade; lights the floor-30 waypoint.',
  },
  fogwright: {
    id: 'fogwright', phaseAt: 0.5, flag: 'depths.boss.fogwright', adds: ['prism_mite', 'glasswing'],
    arena: 'A domed crystal cavern around a central pillar; fog thickens and thins in a 10 s pulse.',
    attacks: [
      { id: 'fog_breath', name: 'Fog Breath', windup: 1.2, active: 2.0, recover: 1.0, cooldown: 9.0, tell: 'shell_inflates',
        desc: 'Exhales a mist bank across half the arena; visibility drops to 32 px for 2 s.' },
      { id: 'glass_spines', name: 'Glass Spines', windup: 0.6, active: 0.75, recover: 0.8, cooldown: 4.0, tell: 'fog_ripples',
        desc: 'Five spines erupt in a line toward the player, one every 0.15 s.' },
      { id: 'shell_spin', name: 'Shell Spin', windup: 1.0, active: 4.0, recover: 2.0, cooldown: 10.0, tell: 'withdraws',
        desc: 'Withdraws and spins around the arena, bouncing off walls; dizzy for 2 s after.' },
    ],
    phase: 'The shell cracks: the Fogwright glows (always visible) but the fog never clears; spines erupt in three lines; shell shards become prism mites.',
    reward: 'Seamcutter blade, Fogwright\'s Whorl charm, Fogwright\'s Shell Whorl; lights the floor-40 waypoint.',
  },
  old_kilnback: {
    id: 'old_kilnback', phaseAt: 0.5, flag: 'depths.boss.old_kilnback', adds: ['ash_puff'],
    arena: 'A basalt chamber lit by root-glow, a steam vent in each corner.',
    attacks: [
      { id: 'kiln_belch', name: 'Kiln Belch', windup: 1.0, active: 1.2, recover: 0.8, cooldown: 5.0, tell: 'chimney_glow',
        desc: 'The chimney on its back lobs five arcing coals that land as 3 s ember puddles (marked 0.6 s before landing).' },
      { id: 'stomp_quake', name: 'Stomp Quake', windup: 1.2, active: 0.25, recover: 1.5, cooldown: 7.0, tell: 'rears_up',
        desc: 'Rears up and stomps: 72 px shockwave, and all four corner vents burst at once.' },
      { id: 'shell_slide', name: 'Shell Slide', windup: 0.8, active: 1.5, recover: 2.5, cooldown: 8.0, tell: 'head_retracts',
        desc: 'Slides straight across the chamber; hitting a wall shakes loose falling rocks (0.8 s shadows).' },
    ],
    phase: 'The kiln overheats: its trail burns, damage +20%, but the kiln door at its rear stands open and hits there deal ×2.',
    reward: 'Kilnback Maul, Kilnback Brick, 2 gold bars, 3 embershards; lights the floor-50 waypoint.',
  },
  delving_dream: {
    id: 'delving_dream', phaseAt: 0.5, flag: 'depths.dream_calmed', adds: ['lullmoth'],
    arena: 'A perfectly round white hollow. The dream sleeps curled in the centre; it is calmed, not killed (HP is "unrest").',
    attacks: [
      { id: 'burrow_dive', name: 'Burrow Dive', windup: 0.9, active: 0.3, recover: 1.0, cooldown: 4.0, tell: 'ground_cracks',
        desc: 'Dives into the floor and erupts under the player: 40 px burst marked by spreading cracks.' },
      { id: 'claw_rake', name: 'Claw Rake', windup: 0.5, active: 0.2, recover: 1.0, cooldown: 3.5, tell: 'paw_raise',
        desc: 'Three rakes, left-right-left, each with its own 0.5 s paw raise; 48 px reach.' },
      { id: 'dream_swell', name: 'Dream Swell', windup: 1.4, active: 3.0, recover: 1.5, cooldown: 12.0, tell: 'room_dims',
        desc: 'The room dims, dream pools open, and rings of moonlight roll out from the centre with one gap each.' },
    ],
    phase: 'It remembers the lanterns: nine votive lights appear around the hollow. Touching a lit votive while the dream is within 64 px staggers it for 3 s; it relights after 20 s.',
    reward: 'Dolm\'s Claw charm, the Dreaming Wick, a Warden\'s Eye; Dolm\'s blessing (flag) and the Stair\'s ending scene.',
  },
};

const DEFS: MonsterDef[] = [
  {
    id: 'brine_crock', name: 'The Brine Crock', hp: 380, damage: 10, defense: 1, speed: 30, xp: 80, ai: 'boss', boss: true,
    aggro: 999, size: [28, 24], aiProps: { script: 'brine_crock', weight: 1 },
    drops: [{ item: 'crock_breaker' }, { item: 'crock_seal' }, { item: 'stone_egg', qty: 3 }],
    spawn: [{ biome: ['root_cellars'], floors: [10, 10], weight: 1 }],
    lore: 'The largest jar in the cellars, sealed by the builders with a wax toad and never opened. Something inside '
      + 'kept the pickles going. When it hops, the whole floor smells of plums.',
  },
  {
    id: 'old_gutterwhisker', name: 'Old Gutterwhisker', hp: 600, damage: 14, defense: 3, speed: 50, xp: 160, ai: 'boss', boss: true,
    aggro: 999, size: [36, 18], aiProps: { script: 'old_gutterwhisker', weight: 1 },
    drops: [{ item: 'whisker_crescent' }, { item: 'gutter_whisker' }, { item: 'cave_pearl', qty: 2 }],
    spawn: [{ biome: ['drip_galleries'], floors: [20, 20], weight: 1 }],
    lore: 'A blind cave salamander as long as a boat, with barbels like wet rope. It has lived in the same pool since '
      + 'before the Galleries had a name and regards everyone as a draught.',
  },
  {
    id: 'unlit_keeper', name: 'The Unlit Keeper', hp: 720, damage: 18, defense: 5, speed: 40, xp: 260, ai: 'boss', boss: true,
    aggro: 999, size: [20, 32], aiProps: { script: 'unlit_keeper', weight: 1 },
    drops: [{ item: 'keepers_pole' }, { item: 'keepers_lamp_cage' }, { item: 'vault_jade' }],
    spawn: [{ biome: ['lantern_vaults'], floors: [30, 30], weight: 1 }],
    lore: 'A lamplighter\'s coat and hat walking with nobody in them, carrying a pole with an empty lamp-cage. It still '
      + 'walks the vault round every night, putting out lights it no longer knows how to keep.',
  },
  {
    id: 'fogwright', name: 'The Fogwright', hp: 1500, damage: 19, defense: 6, speed: 26, xp: 380, ai: 'boss', boss: true,
    aggro: 999, size: [36, 28], aiProps: { script: 'fogwright', weight: 1 },
    drops: [{ item: 'seamcutter' }, { item: 'charm_fogwright_shell' }, { item: 'fogwright_whorl' }],
    spawn: [{ biome: ['mistglass_seams'], floors: [40, 40], weight: 1 }],
    lore: 'A snail the size of a cart, with a shell of whorled mistglass that breathes out fog. It weaves the Seams\' '
      + 'weather, slowly and with great care, and does not like to be interrupted.',
  },
  {
    id: 'old_kilnback', name: 'Old Kilnback', hp: 2500, damage: 23, defense: 9, speed: 34, xp: 520, ai: 'boss', boss: true,
    aggro: 999, size: [40, 30], aiProps: { script: 'old_kilnback', weight: 1 },
    drops: [{ item: 'kilnback_maul' }, { item: 'kilnback_brick' }, { item: 'gold_bar', qty: 2 }, { item: 'embershard', qty: 3 }],
    spawn: [{ biome: ['ember_roots'], floors: [50, 50], weight: 1 }],
    lore: 'An ancient tortoise with a brick kiln grown into its shell and a chimney that never stops smoking. The first '
      + 'terrace tea was fired on its back, and it has been cross about the noise ever since.',
  },
  {
    id: 'delving_dream', name: 'The Delving Dream', hp: 3900, damage: 25, defense: 10, speed: 60, xp: 800, ai: 'boss', boss: true,
    aggro: 999, size: [40, 28], aiProps: { script: 'delving_dream', weight: 1, calmNotKill: true },
    drops: [{ item: 'charm_dolms_claw' }, { item: 'dream_lantern_wick' }, { item: 'warden_eye' }],
    spawn: [{ biome: ['sleeping_deep'], floors: [60, 60], weight: 1 }],
    lore: 'The shape of Dolm the Delving Badger\'s restless sleep: huge, black-and-silver, half there. It does not '
      + 'want to hurt you. It wants to know the lanterns are being kept, and it will test whether you mean it.',
  },
];

export default DEFS;
