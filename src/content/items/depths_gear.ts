/**
 * Wearables for delving: 10 hats, 8 boots, 14 charms (GearSpec). One hat, one boots, two charm slots per player.
 * Stat keys follow BuffSpec ('defense','speed','luck','attack','mining','combat','magnet','warmth') plus
 * 'maxHealth' (flat HP) and 'crit' (added crit chance, 0.01 = 1%). `speed` 1 = +5% move speed.
 * Named `effect` ids are listed with required behaviour in GEAR_EFFECTS and docs/design/depths.md §6.
 * Owner: depthsdata.
 */
import type { GearSpec, ItemDef } from '@/core/schema';

/** Required behaviour for each named gear/weapon/tool `effect` id (implemented by the combat/delving systems). */
export const GEAR_EFFECTS: Record<string, string> = {
  glow: 'Wearer emits light; radius in px = item.effect.value if set, else 56. Counts as a light source for gloom wisps and vault rules.',
  mistsight: 'Visibility radius in mist (Mistglass Seams fog and mist weather) is doubled; mist_lurchers are always visible.',
  vent_ward: 'Steam vents and ember cracks deal no damage and apply no burn.',
  stair_sense: 'When the stairs down are hidden under a rock, a soft chime pulses with a direction arrow after every 5 rocks broken.',
  ore_luck: '+20% chance for any ore drop from a node to drop one extra ore.',
  gem_finder: 'Gem and mineral drop chances from nodes ×1.5; gem clusters show a sparkle through 4 tiles of wall.',
  relic_nose: 'Relic drop chances ×1.5; a buried relic spot (dig with hoe) appears on 1 floor in 4.',
  last_ember: 'Once per day, a lethal hit leaves the wearer at 1 HP with 1.5 s of invulnerability and an ember burst (knockback 64).',
  thorns: 'Contact attackers take 25% of the damage they dealt (before defense), min 1.',
  sure_foot: 'Ignore slow from drip slicks, glowsnail slime, dream pools and shallow water; no slip on wet floor.',
  dodge_light: 'Dodge-step costs no energy and travels 25% further.',
  quiet_step: 'Monster aggro radius against the wearer ×0.6; sleeping hollow stags do not wake from footsteps.',
  regen: 'Regenerate 1 HP every 4 s while no monster has hit the wearer for 6 s.',
  counter_step: 'A dodge-step that passes through an attack within its first 0.1 s makes the next swing a guaranteed crit.',
  jar_sense: 'Jar mimics tremble visibly (tell) when the wearer is within 5 tiles.',
  warden_favor: '+1 to the upper qty of every node drop roll; dead vault lanterns relight without fuel and their safety radius is +50%.',
};

const gear = (id: string, name: string, slot: GearSpec['slot'], price: number, description: string,
  spec: Omit<GearSpec, 'slot'>, obtain: string, extra: Partial<ItemDef> = {}): ItemDef => ({
  id, name, description, category: slot === 'charm' ? 'charm' : 'gear', price, stack: 1,
  tags: ['gear', `gear.${slot}`, `obtain.${obtain}`],
  gear: { slot, ...spec },
  ...extra,
});

const DEFS: ItemDef[] = [
  // ── Hats (10) ──────────────────────────────────────────────────────────────
  gear('hat_reed_cap', 'Reed Delver\'s Cap', 'hat', 40, 'A woven reed cap that smells of dry summer grass.',
    { defense: 1 }, 'shop', { buyPrice: 200 }),
  gear('hat_lamp_brim', 'Lamp-Brim Hat', 'hat', 160, 'A wide hat with a tiny candle cup on the brim that drips warm wax on your ear.',
    { defense: 1, effect: 'glow' }, 'shop', { buyPrice: 900 }),
  gear('hat_felt_hood', 'Bat-Felt Hood', 'hat', 120, 'A soft hood of drip-bat felt that mutes the sound of dripping water.',
    { defense: 2, stats: { speed: 1 } }, 'craft'),
  gear('hat_crab_helm', 'Crab-Plate Helm', 'hat', 240, 'A helm of overlapping stone-crab plates that clack when you nod.',
    { defense: 4 }, 'craft'),
  gear('hat_vault_cowl', 'Vault Cowl', 'hat', 300, 'A dusty black cowl that smells faintly of snuffed candles.',
    { defense: 3, effect: 'quiet_step' }, 'chest'),
  gear('hat_mistglass_visor', 'Mistglass Visor', 'hat', 420, 'A band of thin mistglass that cools your brow and clears the fog ahead.',
    { defense: 3, effect: 'mistsight' }, 'craft'),
  gear('hat_ember_hood', 'Ember Hood', 'hat', 520, 'A quilted hood lined with ash-puff down that stays warm and smells of toast.',
    { defense: 5, stats: { warmth: 2, maxHealth: 10 } }, 'chest'),
  gear('hat_antler_circlet', 'Root-Antler Circlet', 'hat', 680, 'A ring of hollow-stag antler that creaks like a branch in wind.',
    { defense: 5, stats: { attack: 2 } }, 'drop'),
  gear('hat_dreamers_cap', 'Dreamer\'s Cap', 'hat', 750, 'A violet cap stitched with lull-moth thread that makes your ears tingle.',
    { defense: 3, stats: { luck: 2 }, effect: 'relic_nose' }, 'chest'),
  gear('hat_moonsteel_helm', 'Moonsteel Helm', 'hat', 1100, 'A close moonsteel helm that never fogs and rings softly when tapped.',
    { defense: 7, stats: { maxHealth: 15 } }, 'forge'),

  // ── Boots (8) ──────────────────────────────────────────────────────────────
  gear('boots_straw_sandals', 'Straw Sandals', 'boots', 30, 'Plaited straw sandals that crunch gently on gravel.',
    { defense: 1, stats: { speed: 1 } }, 'shop', { buyPrice: 150 }),
  gear('boots_cellar_clogs', 'Cellar Clogs', 'boots', 90, 'Wooden clogs with iron studs that clack on stone like a slow drum.',
    { defense: 2 }, 'shop', { buyPrice: 500 }),
  gear('boots_eft_skin', 'Eft-Skin Boots', 'boots', 200, 'Supple boots of drip-eft skin that grip wet rock like bare toes.',
    { defense: 2, effect: 'sure_foot' }, 'craft'),
  gear('boots_vault_greaves', 'Vault Greaves', 'boots', 340, 'Heavy bronze greaves that smell of old lamp oil.',
    { defense: 4, stats: { maxHealth: 10 } }, 'chest'),
  gear('boots_glasswing', 'Glasswing Boots', 'boots', 460, 'Light boots scaled with glasswing that tinkle when you step quickly.',
    { defense: 3, stats: { speed: 1 }, effect: 'dodge_light' }, 'craft'),
  gear('boots_cinderwalk', 'Cinderwalk Boots', 'boots', 580, 'Thick-soled boots of beetle carapace that tick as they cool.',
    { defense: 5, effect: 'vent_ward' }, 'chest'),
  gear('boots_leveret', 'Leveret-Fur Boots', 'boots', 700, 'Boots lined with pale leveret fur so soft your steps make no sound.',
    { defense: 4, stats: { speed: 2 }, effect: 'quiet_step' }, 'craft'),
  gear('boots_moonsteel', 'Moonsteel Sabatons', 'boots', 1000, 'Jointed moonsteel boots that leave faint frost prints on warm stone.',
    { defense: 6, stats: { speed: 1 } }, 'forge'),

  // ── Charms (14) ────────────────────────────────────────────────────────────
  gear('charm_brass_chime', 'Brass Chime Charm', 'charm', 60, 'A single pierced chime on red cord that tinkles when you run.',
    { stats: { luck: 1 } }, 'shop', { buyPrice: 400 }),
  gear('charm_moss_knot', 'Moss Knot', 'charm', 140, 'A knot of living moss that smells of rain on a warm path.',
    { effect: 'regen' }, 'craft'),
  gear('charm_lodestone', 'Lodestone Bead', 'charm', 160, 'A dark bead that tugs iron filings out of your pocket seams.',
    { stats: { magnet: 2 } }, 'chest'),
  gear('charm_jar_eye', 'Jar-Eye Charm', 'charm', 180, 'A painted clay eye that feels cold when something nearby is pretending.',
    { effect: 'jar_sense' }, 'drop'),
  gear('charm_wick_bead', 'Wick Bead', 'charm', 120, 'A bead of wick-moth dust in resin that glows like a coal in a cupped hand.',
    { effect: 'glow' }, 'craft', { effect: { id: 'glow', value: 40 } }),
  gear('charm_crab_claw', 'Crab-Claw Charm', 'charm', 260, 'A stone-crab claw on a thong that pinches your collar when you are struck.',
    { defense: 1, effect: 'thorns' }, 'craft'),
  gear('charm_stair_compass', 'Stair Compass', 'charm', 300, 'A bronze disc with a needle of ochre that always leans gently downward.',
    { effect: 'stair_sense' }, 'shop', { buyPrice: 2500 }),
  gear('charm_echo_bell', 'Echo Bell', 'charm', 340, 'A tiny bell from a bell-hermit\'s shell that rings a moment after it moves.',
    { effect: 'counter_step' }, 'craft'),
  gear('charm_ore_bead', 'Prospector\'s Bead', 'charm', 360, 'A bead strung with flakes of five metals that click like teeth.',
    { stats: { mining: 1 }, effect: 'ore_luck' }, 'chest'),
  gear('charm_fogwright_shell', 'Fogwright\'s Whorl', 'charm', 600, 'A spiral of glass shell that breathes a thin cool mist against your wrist.',
    { defense: 2, effect: 'mistsight' }, 'boss'),
  gear('charm_relic_thread', 'Archivist\'s Thread', 'charm', 400, 'A loop of faded tally cord that knots itself near buried things.',
    { effect: 'relic_nose' }, 'gift'),
  gear('charm_ember_heart', 'Ember Heart', 'charm', 800, 'An embershard set in brass that beats warm against your chest.',
    { stats: { maxHealth: 10 }, effect: 'last_ember' }, 'craft'),
  gear('charm_dolms_claw', 'Dolm\'s Claw', 'charm', 1500, 'A curved black claw that scratches a faint map into anything you rest it on.',
    { defense: 2, stats: { mining: 2 }, effect: 'gem_finder' }, 'boss', { tags: ['gear', 'gear.charm', 'obtain.boss', 'spirit', 'rare'] }),
  gear('charm_ninefold_knot', 'Ninefold Knot', 'charm', 1200, 'Nine coloured cords tied in one knot that hums when lanterns are near.',
    { stats: { luck: 3 }, effect: 'warden_favor' }, 'archive', { tags: ['gear', 'gear.charm', 'obtain.archive', 'spirit'] }),
];

export default DEFS;
