/**
 * The six biomes of the Hollow Stair (GDD §9). Floors 1–60, ten per biome; floor 10/20/…/60 is a boss floor.
 *
 * `gen` keys (read by the depths generator; all optional, defaults in docs/design/depths.md §9):
 *   style          generator layout style: 'warren' | 'gallery' | 'halls' | 'caverns' | 'rifts' | 'hollow'
 *   width,height   floor size in tiles
 *   rooms          0..1 room density (share of the map carved as rooms vs corridors)
 *   corridor       corridor width in tiles
 *   water          0..1 share of open floor given to cave pools (terrain `waterTerrain`)
 *   waterTerrain   terrain id for pools
 *   darkness       0..1 (0 = ambient is enough to see, 1 = nothing visible beyond carried light)
 *   fog            0..1 visibility-reducing fog density (Mistglass Seams)
 *   hazards        comma-separated hazard object ids placed by the generator
 *   hazardCount    hazards per floor at the biome's first floor (+1 every 3 floors deeper)
 *   lanternNiches  dead vault lanterns per floor (behaviour 'vault_lantern')
 *   rocks          0..1 density of breakable nodes on open floor
 *   monsters       base monster count at the first floor of the biome (+1 per 2 floors)
 *   chestChance    chance a non-boss floor has a treasure chest
 *   stairRockChance base chance a broken rock reveals the stairs (see §8 stair rules)
 *   sealedUntil    shared flag required to enter (lower Stair opens with the Stone lantern)
 *   packSize       spawn points come in packs of up to this many (same budget, fewer bigger encounters)
 *   aggroMult      × every regular's aggro radius (combat `pressureOf`; fix-depths QD-09)
 *   pack           px: a monster that spots you calls idle neighbours in this radius (packs converge; 0 = off)
 *   tempo          attack cooldowns run this much faster (telegraphs unchanged)
 *   bite           × regular monster damage (default 1)
 *   noise          px: a rock breaking is heard this far; idle monsters come to look (no line of sight needed)
 *   stun           × the 0.25 s hit-stun a player's hit inflicts (deeper monsters answer a flurry)
 * Owner: depthsdata.
 */
import type { BiomeDef } from '@/core/schema';

const DEFS: BiomeDef[] = [
  {
    id: 'root_cellars', name: 'Root Cellars', floors: [1, 10],
    floor: 'cave_floor', wall: 'cave_wall', music: 'depths_cellars', ambient: [0.36, 0.30, 0.24],
    gen: {
      style: 'warren', width: 40, height: 30, rooms: 0.45, corridor: 2, water: 0.02, waterTerrain: 'cave_water',
      darkness: 0.35, fog: 0, hazards: 'depths.loose_ceiling', hazardCount: 1, lanternNiches: 0,
      rocks: 0.22, monsters: 3, chestChance: 0.15, stairRockChance: 0.03, packSize: 1, aggroMult: 1.25, pack: 0, tempo: 1.1, stun: 0.8, noise: 96,
    },
    description:
      'The top of the Stair was the terrace-builders\' pantry. Low earthen tunnels braced with blackened cedar run '
      + 'between storage rooms where rows of clay jars still stand, some sealed, some cracked, one or two watching. '
      + 'Roots hang through the ceiling and drip soil when something walks overhead. The air smells of cold earth and '
      + 'old pickles. Copper shows green in the walls, the creatures are small and mostly curious, and the dark is a '
      + 'warm brown that a hand lantern pushes back easily.',
  },
  {
    id: 'drip_galleries', name: 'Drip Galleries', floors: [11, 20],
    floor: 'cave_floor_moss', wall: 'cave_wall_limestone', music: 'depths_galleries', ambient: [0.20, 0.30, 0.32],
    gen: {
      style: 'gallery', width: 48, height: 34, rooms: 0.55, corridor: 3, water: 0.14, waterTerrain: 'cave_water',
      darkness: 0.5, fog: 0, hazards: 'depths.drip_slick', hazardCount: 3, lanternNiches: 0,
      rocks: 0.2, monsters: 4, chestChance: 0.18, stairRockChance: 0.025, packSize: 3, aggroMult: 1.7, pack: 112, tempo: 1.5, stun: 0.4, noise: 160,
    },
    description:
      'Below the cellars the earth gives way to wet limestone. Long galleries open under ceilings bristling with '
      + 'dripstone, and every surface ticks and patters. Glow-moss paints the walls a soft blue-green and lights the '
      + 'still cave pools from beneath, where pale fish turn slowly. Floors are slick; bats hang in clusters like dark '
      + 'fruit. Iron runs in rusty seams along the water line. It is beautiful, cold, and never quite quiet.',
  },
  {
    id: 'lantern_vaults', name: 'Lantern Vaults', floors: [21, 30],
    floor: 'vault_floor', wall: 'vault_wall', music: 'depths_vaults', ambient: [0.10, 0.09, 0.14],
    gen: {
      style: 'halls', width: 50, height: 36, rooms: 0.6, corridor: 2, water: 0.0, waterTerrain: 'cave_water',
      darkness: 0.85, fog: 0, hazards: '', hazardCount: 0, lanternNiches: 4,
      rocks: 0.16, monsters: 4, chestChance: 0.3, stairRockChance: 0.025, packSize: 3, aggroMult: 1.9, pack: 144, tempo: 1.65, stun: 0.3, noise: 192,
    },
    description:
      'Here the builders stopped digging and started building. Square halls of fitted stone, flagged floors worn into '
      + 'shallow paths, pillars carved with mason\'s marks, and in every wall a niche holding a dead lantern. The '
      + 'dark here is deep and nearly blue, and the things that live in it dislike light. Relight a lantern with coal '
      + 'or tallow and its glow becomes a safe circle where gloom wisps will not cross. Silver gleams in the old '
      + 'quarry faces, and the vaults hold more chests than anywhere else on the Stair.',
  },
  {
    id: 'mistglass_seams', name: 'Mistglass Seams', floors: [31, 40],
    floor: 'cave_floor_crystal', wall: 'cave_wall_mistglass', music: 'depths_seams', ambient: [0.34, 0.36, 0.42],
    gen: {
      style: 'caverns', width: 52, height: 40, rooms: 0.65, corridor: 3, water: 0.05, waterTerrain: 'cave_water',
      darkness: 0.25, fog: 0.75, hazards: 'depths.mist_bank', hazardCount: 3, lanternNiches: 1,
      rocks: 0.2, monsters: 2, chestChance: 0.2, stairRockChance: 0.02, packSize: 3, aggroMult: 2.0, pack: 176, tempo: 1.9, stun: 0.2, noise: 224, sealedUntil: 'rite.stone',
    },
    description:
      'The lower Stair, sealed until the Stone lantern burns again. Vast caverns of milky crystal breathe a cold fog '
      + 'that pools knee-deep and rolls in slow banks across the floor. It is bright here, but nothing is clear: '
      + 'shapes drift in and out at the edge of sight, and sound comes back from the wrong direction. Mistglass grows '
      + 'in seams like frozen smoke. The danger is not the dark but the not-knowing; carry a light that cuts fog, '
      + 'or listen for the chime of glass.',
  },
  {
    id: 'ember_roots', name: 'Ember Roots', floors: [41, 50],
    floor: 'cave_floor_ember', wall: 'cave_wall_basalt', music: 'depths_embers', ambient: [0.42, 0.22, 0.14],
    gen: {
      style: 'rifts', width: 50, height: 38, rooms: 0.5, corridor: 2, water: 0.04, waterTerrain: 'cave_water',
      darkness: 0.4, fog: 0, hazards: 'depths.steam_vent,depths.ember_crack', hazardCount: 4, lanternNiches: 0,
      rocks: 0.22, monsters: 3, chestChance: 0.2, stairRockChance: 0.02, packSize: 3, aggroMult: 2.0, pack: 176, tempo: 1.6, stun: 0.35, noise: 224, sealedUntil: 'rite.stone',
    },
    description:
      'Warm deep rock, dark basalt veined with orange. The mountain\'s roots run through these rifts as glowing cords '
      + 'of living stone, and the air shimmers. Steam vents hiss on a slow breath you can learn to count, and cracks '
      + 'in the floor flare red before they spit. Gold and embershard crowd the walls. The hot springs of Steamrest are '
      + 'fed from somewhere down here; the water in the few pools is warm enough to steep tea.',
  },
  {
    id: 'sleeping_deep', name: 'The Sleeping Deep', floors: [51, 60],
    floor: 'cave_floor_moonmilk', wall: 'cave_wall_heart', music: 'depths_deep', ambient: [0.22, 0.20, 0.34],
    gen: {
      style: 'hollow', width: 56, height: 42, rooms: 0.7, corridor: 3, water: 0.08, waterTerrain: 'cave_water',
      darkness: 0.6, fog: 0.2, hazards: 'depths.dream_pool', hazardCount: 3, lanternNiches: 2,
      rocks: 0.18, monsters: 3, chestChance: 0.25, stairRockChance: 0.02, packSize: 3, aggroMult: 2.1, pack: 192, tempo: 1.8, stun: 0.25, noise: 240, sealedUntil: 'rite.stone',
    },
    description:
      'The mountain\'s heart. Smooth white hollows shaped like the inside of a shell, floors soft with moonmilk, '
      + 'walls that rise and fall very slowly, as if breathing. Things sleep here that have slept since the Bargain. '
      + 'Moonsteel lies in pale blue knots, dream pools show other times, and the silence has a pulse. At the bottom, '
      + 'Dolm\'s dream waits to be met, not beaten: calm it, and the Stair is yours.',
  },
];

export default DEFS;
