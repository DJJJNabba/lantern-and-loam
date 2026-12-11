/**
 * Required spots per map (owner: map-wilds-b): cast.md Appendix B + lore.md gazetteer POIs + arrival/door/boon spots,
 * and the world-graph edges (ARCHITECTURE §10). Used by the tests; also a handy index for other agents.
 */
export const FINALE = Array.from({ length: 28 }, (_, i) => `finale.${i + 1}`);
export const WARDENS = ['brumble', 'pekoe', 'sill', 'russet', 'oben', 'dolm', 'tuft', 'vesper', 'hush'].map((w) => `warden.${w}`);

export const REQUIRED: Record<string, string[]> = {
  paddies: [
    'duck_pond', 'duck_pond.2', 'dyke.path', 'dyke.path.2', 'dyke.path.3', 'farmstead.gate', 'farmstead.porch', 'farmstead.roof',
    'farmstead.roof.2', 'paddy.north', 'paddy.south',
    'commons_sign', 'sharing_sluice', 'heron_stones', 'rice_mill', 'duck_roll',
    'door.reed_farmstead', 'from.farm', 'from.mirror_tarn', 'default',
  ],
  high_pasture: [
    'cattle.meadow', 'goat.fold', 'pasture_hut.bench', 'pasture_hut.porch', 'pasture_hut.porch.2', 'singing.rock', 'singing.rock.2',
    'stargazing.rock', 'stargazing.rock.2', 'stargazing.rock.3', 'wildflower.slope',
    'pasture_sign', 'lantern_herd', 'amberside_house', 'wind_pines', 'cloudwall',
    'upper_meadow.gate', 'upper_meadow.out', 'boon.herd',
    'door.pasture_hut', 'from.kettlewick', 'from.hollow_stair', 'default',
  ],
  steamrest: [
    'bathhouse.terrace', 'footbath', 'footbath.2', 'inn.door', 'springs.edge',
    'inn_sign', 'lantern_hearth', 'egg_pool', 'bathhouse_door', 'pool_nine', 'kettle_stone', 'oben_shrine', 'dye_rocks',
    'bathhouse.inside', 'boon.hearth', 'from.shrine_ruins', 'default',
  ],
  shrine_ruins: [
    'courtyard', 'courtyard.gate', 'inscription.wall', 'inscription.wall.2', 'ruins.hall', 'shrine.bell', 'shrine.steps', 'shrine.steps.2',
    'shrine.steps.3', 'stone_table', 'stone_table.2',
    'shrine_gate', 'keepers_wall', 'panel_kindling', 'ledger', 'shrine_plum', 'kindling_brazier', 'almanac_board', 'processional_way',
    'door.shrine_hall', 'from.kettlewick', 'from.steamrest', 'from.cloudgate', 'default',
  ],
  hollow_stair: [
    'lodge.door', 'lodge.porch', 'lodge.porch.chair', 'mine.mouth', 'mine.mouth.edge',
    'lodge_sign', 'stair_arch', 'lantern_stone', 'tally_board', 'stair_sluice', 'lantern_rack', 'lodge_bed',
    'door.lodge', 'boon.stone', 'from.high_pasture', 'from.cedarhush', 'default',
  ],
  cloudgate: [
    'kindling_stone', 'lantern_moon', 'hushwell', 'tilly_cairn', 'cloud_sea', 'cloud_arch', 'hush.sleep', 'boon.moon',
    ...FINALE, ...WARDENS, 'from.shrine_ruins', 'default',
  ],
};

/** Walk exits: [neighbour map, edge of THIS map]. */
export const EDGES: Record<string, [string, 'N' | 'S' | 'E' | 'W'][]> = {
  paddies: [['farm', 'W'], ['mirror_tarn', 'N']],
  high_pasture: [['kettlewick', 'E'], ['hollow_stair', 'S']],
  steamrest: [['shrine_ruins', 'W']],
  shrine_ruins: [['kettlewick', 'S'], ['steamrest', 'E'], ['cloudgate', 'N']],
  hollow_stair: [['high_pasture', 'N'], ['cedarhush', 'S']],
  cloudgate: [['shrine_ruins', 'S']],
};
