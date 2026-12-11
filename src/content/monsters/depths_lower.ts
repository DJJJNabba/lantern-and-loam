/**
 * Regular monsters of the lower Stair: Mistglass Seams (31–40), Ember Roots (41–50), the Sleeping Deep (51–60).
 * aiProps conventions: see depths_upper.ts and docs/design/depths.md §10.
 * Owner: depthsdata.
 */
import type { MonsterDef } from '@/core/schema';

const DEFS: MonsterDef[] = [
  // ── Mistglass Seams ────────────────────────────────────────────────────────
  {
    id: 'mist_lurcher', name: 'Mist Lurcher', hp: 195, damage: 15, defense: 3, speed: 70, xp: 20, ai: 'chase', aggro: 140, size: [16, 10],
    aiProps: {
      telegraph: 0.55, tell: 'eyes_glint', cooldown: 1.6, lunge: 40, stealth: true, visibleWithin: 40, circles: true, weight: 0.4,
    },
    drops: [{ item: 'lurcher_fur', chance: 0.55 }, { item: 'silver_ore', qty: [1, 3], chance: 0.3 }, { item: 'relic_votive_serow', chance: 0.006 }],
    spawn: [{ biome: ['mistglass_seams'], weight: 7 }],
    lore: 'A long, thin, fog-coloured hound that is only ever seen up close. It circles at the edge of sight, and the '
      + 'first sign of it is two pale eyes glinting low in the mist. It means no harm; it simply wants your lantern.',
  },
  {
    id: 'prism_mite', name: 'Prism Mite', hp: 70, damage: 12, defense: 2, speed: 50, xp: 10, ai: 'hop', aggro: 96, size: [10, 8],
    aiProps: {
      telegraph: 0.4, tell: 'refract_glow', cooldown: 1.4, hopDist: 32, hopTime: 0.3, splitInto: 'prism_mite', splitCount: 2,
      splitHp: 18, splitGenerations: 1, weight: 0.1,
    },
    drops: [{ item: 'prism_dust', chance: 0.5 }, { item: 'mistglass', chance: 0.1 }, { item: 'fogspar', chance: 0.01 }],
    spawn: [{ biome: ['mistglass_seams'], weight: 8 }],
    lore: 'A crystal tick that hops in quick bright arcs and throws rainbows on the fog. Crack one and it becomes two '
      + 'smaller ones, slightly offended. The small ones do not split again.',
  },
  {
    id: 'glasswing', name: 'Glasswing', hp: 150, damage: 14, defense: 3, speed: 95, xp: 18, ai: 'swoop', aggro: 130, flying: true, size: [14, 10],
    aiProps: {
      telegraph: 0.55, tell: 'wing_chime', cooldown: 1.8, swoopDist: 96, invisibleInFog: true, chimeBeforeSwoop: true, weight: 0,
    },
    drops: [{ item: 'glasswing_scale', chance: 0.55 }, { item: 'mistglass', chance: 0.15 }, { item: 'glasswing_sickle', chance: 0.012 }],
    spawn: [{ biome: ['mistglass_seams'], floors: [33, 40], weight: 6 }],
    lore: 'A dragonfly-like flier with four wings of clear glass. In fog it is invisible, but it cannot stop its wings '
      + 'from chiming just before it dives. Delvers in the Seams learn to fight with their ears.',
  },
  {
    id: 'seam_eel', name: 'Seam Eel', hp: 210, damage: 16, defense: 4, speed: 85, xp: 22, ai: 'burrow', aggro: 120, size: [18, 8],
    aiProps: {
      telegraph: 0.65, tell: 'fog_ripple', burrowTime: 2.0, surfaceTime: 1.2, cooldown: 1.4, medium: 'mist', weight: 0.5,
      surfaceNearPlayer: 24,
    },
    drops: [{ item: 'seam_eel_fin', chance: 0.55 }, { item: 'mistglass', qty: [1, 2], chance: 0.25 }, { item: 'mist_egg', chance: 0.06 }],
    spawn: [{ biome: ['mistglass_seams'], floors: [35, 40], weight: 5 }],
    lore: 'A pale eel that swims through mist banks as if they were water. A ripple runs across the fog toward you, '
      + 'stops, and then it rises in a long bite. Out of the mist it flops and gasps, and is easy to hit.',
  },

  // ── Ember Roots ────────────────────────────────────────────────────────────
  {
    id: 'ember_beetle', name: 'Ember Beetle', hp: 225, damage: 20, defense: 7, speed: 120, xp: 28, ai: 'charge', aggro: 112, size: [14, 12],
    aiProps: {
      telegraph: 0.6, tell: 'shell_glow', chargeDist: 96, leavesEmbers: 2.0, recover: 1.0, cooldown: 2.0, weight: 0.7,
      backVulnerable: 1.5,
    },
    drops: [{ item: 'beetle_carapace', chance: 0.55 }, { item: 'gold_ore', qty: [1, 3], chance: 0.3 }, { item: 'embershard', chance: 0.08 }],
    spawn: [{ biome: ['ember_roots'], weight: 8 }],
    lore: 'A round beetle with a lacquered shell that glows like a coal when it is about to charge. It leaves a short '
      + 'trail of embers. Its back is soft; delvers wait for it to overshoot, then strike.',
  },
  {
    id: 'ash_puff', name: 'Ash Puff', hp: 165, damage: 17, defense: 3, speed: 30, xp: 24, ai: 'wander', aggro: 64, flying: true, size: [12, 12],
    aiProps: {
      telegraph: 0.9, tell: 'swell', cooldown: 3.0, deathCloud: true, cloudRadius: 32, cloudBlind: 2.0, cloudDamage: 6,
      bounceWhenHit: true, weight: 0,
    },
    drops: [{ item: 'ash_down', chance: 0.65 }, { item: 'coal', qty: [1, 2], chance: 0.4 }, { item: 'relic_votive_bear', chance: 0.005 }],
    spawn: [{ biome: ['ember_roots'], weight: 6 }],
    lore: 'A drifting ball of warm grey fluff that bumbles about the rifts like a dandelion head. When cornered it '
      + 'swells and bursts into a cloud of hot ash. It reforms later, a little smaller, none the wiser.',
  },
  {
    id: 'slag_spitter', name: 'Slag Spitter', hp: 200, damage: 19, defense: 5, speed: 35, xp: 26, ai: 'ranged', aggro: 140, size: [14, 10],
    aiProps: {
      telegraph: 0.7, tell: 'cheek_glow', cooldown: 2.2, range: 128, projectile: 'slag_glob', projectileSpeed: 95,
      arc: true, puddle: 3.0, keepAway: 64, weight: 0.5,
    },
    drops: [{ item: 'slag_bead', chance: 0.6 }, { item: 'gold_ore', chance: 0.2 }, { item: 'smokeglass', chance: 0.04 }],
    spawn: [{ biome: ['ember_roots'], floors: [43, 50], weight: 5 }],
    lore: 'A squat lizard with cheeks that glow orange when full. It lobs globs of molten slag in high arcs that cool '
      + 'into short-lived hot puddles. It likes to sit on gold veins, which makes it very unpopular.',
  },
  {
    id: 'kindling_wyrm', name: 'Kindling Wyrm', hp: 255, damage: 20, defense: 6, speed: 90, xp: 30, ai: 'burrow', aggro: 120, size: [20, 8],
    aiProps: {
      telegraph: 0.7, tell: 'floor_cracks_glow', burrowTime: 2.2, surfaceTime: 1.6, cooldown: 1.4, surfaceArc: true,
      weight: 0.7, surfaceNearPlayer: 24,
    },
    drops: [{ item: 'wyrm_scale', chance: 0.55 }, { item: 'embershard', chance: 0.12 }, { item: 'ember_egg', chance: 0.06 }],
    spawn: [{ biome: ['ember_roots'], floors: [45, 50], weight: 4 }],
    lore: 'A long, charcoal-scaled worm that swims through hot rock. The floor cracks glow in a line just before it '
      + 'breaches in an arc. It is the reason the deep roots are hollow, and it is still at work.',
  },

  // ── The Sleeping Deep ──────────────────────────────────────────────────────
  {
    id: 'hollow_stag', name: 'Hollow Stag', hp: 360, damage: 25, defense: 8, speed: 140, xp: 40, ai: 'charge', aggro: 96, size: [20, 16],
    aiProps: {
      telegraph: 0.8, tell: 'antler_lower', chargeDist: 128, sleeps: true, wakeRadius: 56, recover: 1.4, cooldown: 2.4,
      weight: 0.9,
    },
    drops: [
      { item: 'root_antler', chance: 0.5 }, { item: 'moonsteel_ore', qty: [1, 2], chance: 0.25 },
      { item: 'hat_antler_circlet', chance: 0.015 }, { item: 'relic_votive_owl', chance: 0.004 },
    ],
    spawn: [{ biome: ['sleeping_deep'], weight: 6 }],
    lore: 'A great pale stag with antlers of root and a body hollow as a lantern, a slow light moving inside. Most '
      + 'sleep standing. Wake one and it lowers its antlers, scrapes once, and charges straight and true.',
  },
  {
    id: 'lullmoth', name: 'Lullmoth', hp: 240, damage: 22, defense: 5, speed: 50, xp: 34, ai: 'haunt', aggro: 140, flying: true, size: [16, 12],
    aiProps: {
      telegraph: 0.7, tell: 'wing_hush', cooldown: 2.8, fadeTime: 1.2, visibleTime: 2.4, dustCloud: 'drowsy', drowsyFor: 2.0,
      phaseThroughWalls: true, weight: 0,
    },
    drops: [{ item: 'lull_dust', chance: 0.6 }, { item: 'dreamstone', chance: 0.02 }, { item: 'moonsteel_ore', chance: 0.12 }],
    spawn: [{ biome: ['sleeping_deep'], weight: 7 }],
    lore: 'A violet moth the size of a shawl that sings without sound. It folds its wings in a hush before shedding a '
      + 'cloud of dust that makes your limbs heavy. Sable says they are the mountain\'s lullabies, given wings.',
  },
  {
    id: 'vein_knot', name: 'Vein Knot', hp: 315, damage: 24, defense: 10, speed: 10, xp: 38, ai: 'ranged', aggro: 150, size: [16, 16],
    aiProps: {
      telegraph: 0.75, tell: 'vein_brighten', cooldown: 2.4, range: 144, projectile: 'ore_shard', projectileSpeed: 130,
      fan: 3, rooted: true, keepAway: 0, weight: 1,
    },
    drops: [
      { item: 'vein_core', chance: 0.5 }, { item: 'moonsteel_ore', qty: [1, 3], chance: 0.45 }, { item: 'gold_ore', qty: [2, 3], chance: 0.3 },
    ],
    spawn: [{ biome: ['sleeping_deep'], floors: [53, 60], weight: 4 }],
    lore: 'A knot of living ore rooted to the floor like a stump, braided from every metal the Stair holds. Its veins '
      + 'brighten in sequence before it flings a fan of shards. Mallets ring off it beautifully.',
  },
  {
    id: 'pale_leveret', name: 'Pale Leveret', hp: 225, damage: 23, defense: 6, speed: 65, xp: 34, ai: 'hop', aggro: 112, size: [12, 10],
    aiProps: {
      telegraph: 0.45, tell: 'ears_flatten', cooldown: 1.4, hopDist: 40, hopTime: 0.3, blink: true, blinkDist: 48,
      blinkCooldown: 3.0, weight: 0.2,
    },
    drops: [{ item: 'leveret_tuft', chance: 0.6 }, { item: 'moonmilk_stone', chance: 0.05 }, { item: 'heart_egg', chance: 0.04 }],
    spawn: [{ biome: ['sleeping_deep'], floors: [55, 60], weight: 5 }],
    lore: 'A moon-white hare with ink-dark eyes that hops between one place and another without crossing the middle. '
      + 'It flattens its ears before every leap. The Deep\'s children\'s tale says it carries messages for Hush.',
  },
];

export default DEFS;
