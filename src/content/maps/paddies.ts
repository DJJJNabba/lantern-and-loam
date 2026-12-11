/**
 * `paddies` — Reed's Commons (owner: map-wilds-b). 80×64, region 'paddies'.
 *
 * A broad basin under the Long Step, stepping DOWN from north to south in three tiers of flooded paddies held by
 * low dry-stone walls. One grid of grassy dykes runs through every tier (spines x6, 16, 26, 38, 50, 60) so the
 * commons read as shared, surveyed land. Water comes from the river (the Long Pour, E) through the Sharing Sluice
 * (nine wooden gates, NE) into a head channel, then down feeder channels beside the dykes, spilling through the walls.
 *
 *   y0-2    cliff of the Long Step; N exit stairs (x37-39) → mirror_tarn
 *   y3-9    the upper bank: birch and reeds, the road, the Sharing Sluice (x51-59, y10)
 *   y10     head channel ─────────────────────────────────────── ← river
 *   y11-24  TIER A  paddies · Heron Stones islet (E) · Linnet's roof deck behind the farmstead (W)
 *   y25-26  wall · stairs x6-7, x26-27
 *   y27-41  TIER B  Anselm's farmstead + duck ponds (W) · paddies (E) split by the y34 dyke
 *   y42-43  wall · stairs x26-27, x50-51
 *   y44-60  TIER C  paddies · the scare-chime line along the y50 dyke · W exit (y50-52) → farm · rice mill ruin (E)
 *   y61-63  wooded south rim; the river leaves SE
 * README: src/content/maps/README_wilds_b.md
 */
import type { MapDef } from '@/core/schema/world';
import { Mask, noiseField, type Pt } from './_lib/wilds_b/grid';
import { thicket, tree, understory } from './_lib/wilds_b/flora';
import { building, exit } from './_lib/wilds_b/poi';
import { festivalSpots } from './_lib/festival_spots';
import { dressShore, isWaterId, stream } from './_lib/wilds_b/water';
import { Kit, R, band, fenceLine, flowerDrift, sign, sprinkle } from './_lib/wilds_b/kit';

const ID = 'paddies';
const W = 80, H = 64;
/** The dyke spines shared by every tier (each dyke = columns x and x+1). */
const SPINES = [6, 16, 26, 38, 50, 60];

export default {
  id: ID,
  name: "Reed's Commons",
  kind: 'outdoor',
  region: 'paddies',
  width: W,
  height: H,
  ambience: ['birds', 'frogs'],
  build(m) {
    const k = new Kit(m, ID);
    const { L, open } = k;
    m.spot('default', 27, 34, 'down');   // spots[0]: the crossing of the spine and the tier-B dyke
    const lush = noiseField(L, 7);

    // ------------------------------------------------------------------ ground, the Long Step cliff, the river
    m.fill('grass');
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (lush(x, y) > 0.56) m.set(x, y, 'grass_lush');
    for (let x = 0; x < W; x++) band(m, 'cliff', x, x, 0, 3 + (lush(x * 3, 0) > 0.6 ? 1 : 0));
    const river = stream(L, [[61, 0], [61, 5], [64, 10], [67, 17], [67, 26], [69, 36], [71, 46], [73, 56], [74, 63]], 3, 0.5, 'water');
    river.grow(1).forEach((x, y) => { if (!river.has(x, y) && m.get(x, y) !== 'cliff') m.set(x, y, lush(x, y) > 0.5 ? 'mud' : 'gravel'); });
    const riverWest = (y: number): number => { for (let x = 0; x < W; x++) if (river.has(x, y)) return x; return W; };
    open.union(river.grow(1));

    // ------------------------------------------------------------------ terraces: walls and the paddy grid
    const wallTo = (y: number): number => riverWest(y) - 2;
    band(m, 'terrace_wall', 3, wallTo(25), 25, 2);
    band(m, 'terrace_wall', 3, wallTo(42), 42, 2);
    for (const [x, y] of [[6, 25], [26, 25], [26, 42], [50, 42]] as Pt[]) m.rect('stairs_stone', x, y, 2, 2);

    const paddyTiles = new Mask(W, H);
    /** Paddies between consecutive spines on rows y0..y1, corners rounded off (the dykes bulge into them). */
    const fallowTiles = new Mask(W, H);
    /** Paddies between consecutive spines on rows y0..y1: each bank wanders a tile in or out, corners rounded. */
    const tier = (y0: number, y1: number, xs: number[], fallow: number[] = []): void => {
      for (let i = 0; i < xs.length - 1; i++) {
        const x0 = xs[i]! + 2, x1 = xs[i + 1]! - 1;
        const bite = [L.rng.int(0, 2), L.rng.int(0, 2), L.rng.int(0, 2), L.rng.int(0, 2)];   // N E S W: where a bank juts in
        const at = [L.rng.int(x0 + 1, x1 - 1), L.rng.int(y0 + 1, y1 - 1)];
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const cx = x === x0 || x === x1, cy = y === y0 || y === y1;
          if (cx && cy) continue;
          if ((y === y0 && bite[0] === 2 && Math.abs(x - at[0]!) <= 1) || (y === y1 && bite[2] === 2 && Math.abs(x - at[0]!) <= 2)
            || (x === x1 && bite[1] === 2 && Math.abs(y - at[1]!) <= 1) || (x === x0 && bite[3] === 2 && Math.abs(y - at[1]!) <= 1)) continue;
          if (fallow.includes(i)) { m.set(x, y, lush(x * 2, y * 2) > 0.55 ? 'grass_lush' : 'mud'); fallowTiles.set(x, y); continue; }
          m.set(x, y, 'paddy'); paddyTiles.set(x, y);
        }
      }
    };
    tier(12, 20, [6, 16]);                    // the roof-garden paddy stops short of the deck
    tier(12, 23, [16, 26, 38, 50, 58]);
    tier(27, 33, [26, 38, 50, 60], [2]);       // fallow paddies: only the Reeds still farm the commons
    tier(36, 41, [26, 38, 50, 60], [1]);
    tier(44, 49, SPINES, [0, 4]);
    tier(52, 59, SPINES, [3]);
    // tier A's east paddy runs to the river bank; tier B/C's last paddies end at the spine
    tier(12, 23, [58, 63]);

    // ------------------------------------------------------------------ the head channel, the Sharing Sluice, feeders
    const water = (x: number, y: number): void => { if (m.get(x, y) !== 'cliff') m.set(x, y, 'water'); };
    m.rect('gravel', 48, 9, riverWest(10) - 48, 3);
    for (let x = 8; x < 51; x++) water(x, 10);
    for (let x = 60; x < riverWest(10); x++) water(x, 10);
    for (let i = 0; i < 9; i++) k.put('farm.flume_gate', 51 + i, 10, { flowing: true, gate: i + 1 });
    sign(m, 'struct.signpost', 49, 9, 'THE SHARING SLUICE · nine gates, nine families. Each gate wears its step-mark. '
      + '«Water for all nine. Open your gate, close your gate.»');
    k.spot('sharing_sluice', 49, 8, 'down');
    // feeders: beside spine 16 (A → farmstead ponds), spine 38 (A → B → C) and spine 26 (C, to the south drain)
    for (let y = 11; y <= 28; y++) water(17, y);
    for (let y = 11; y <= 43; y++) water(39, y);
    for (let y = 44; y <= 61; y++) water(27, y);
    for (let x = 28; x <= 33; x++) water(x, 61);
    // dyke paths along the grid, plank crossings over every channel
    const path = (x: number, y: number): void => {
      const t = m.get(x, y);
      if (t === 'water') m.set(x, y, 'bridge_wood');
      else if (t !== 'cliff' && t !== 'terrace_wall' && t !== 'stairs_stone' && t !== 'paddy' && t !== 'bridge_wood') m.set(x, y, 'dirt');
    };
    for (let x = 4; x <= 58; x++) path(x, 11);
    for (let x = 6; x <= 49; x++) path(x, 24);
    for (let x = 26; x <= 61; x++) path(x, 34);
    for (let x = 0; x <= 61; x++) path(x, 51);
    for (let y = 11; y <= 61; y++) path(26, y);
    for (let y = 44; y <= 60; y++) path(50, y);
    for (let y = 27; y <= 41; y++) path(38, y);
    for (let x = 26; x <= 51; x++) path(x, 41);
    // the N road: down the cliff stairs, over the head channel on a plank, onto the spine-38 dyke
    m.rect('stairs_stone', 37, 0, 3, 4);
    for (let y = 4; y <= 11; y++) { path(37, y); path(38, y); }
    m.set(37, 10, 'bridge_wood_ns'); m.set(38, 10, 'bridge_wood_ns');
    for (let y = 11; y <= 24; y++) path(38, y);
    open.rect(36, 0, 5, 12);
    for (const y of [11, 24, 34, 41, 51]) open.rect(0, y, W, 1);
    for (const x of [26, 38, 50]) open.rect(x, 11, 2, 50);

    // ------------------------------------------------------------------ exits
    exit(m, ID, 'farm', 'W', 50, 3);
    exit(m, ID, 'mirror_tarn', 'N', 37, 3);
    for (let y = 50; y <= 52; y++) for (let x = 0; x <= 3; x++) path(x, y);
    k.keep(0, 48, 6, 6);
    sign(m, 'struct.signpost', 4, 49, "REED'S COMMONS · Shared Since Always · Mind the Ducks · The Ducks Mind You");
    k.spot('commons_sign', 5, 50, 'left');
    k.spot('dyke.path.2', 38, 6, 'up');     // Linnet's commute: the road out toward the tarn and Kettlewick

    // ------------------------------------------------------------------ Anselm's farmstead (tier B, west)
    m.rect('grass', 3, 27, 23, 14);
    m.patches('grass_lush', R(3, 27, 23, 14), { scale: 3, threshold: 0.6 });
    const door = building(m, 'build.house_h', 9, 27, [3, 3], 'reed_farmstead');   // door (12,30) → front (12,31)
    k.keep(8, 27, 8, 5);
    for (let y = 31; y <= 40; y++) m.set(12, y, 'path_stone');
    m.set(11, 31, 'path_stone'); m.set(13, 31, 'path_stone');
    k.spot('farmstead.porch', door[0] - 1, door[1], 'down');
    k.put('furn.mailbox', 14, 31);
    k.lamp('lantern.hanging_pole', 8, 31);
    k.put('yard.water_trough', 4, 31, undefined, 2, 1);
    // the yard fence with its gate (open: the ducks commute) and Nessa's drop outside it
    fenceLine(m, 'fence.wood', 3, 40, 25, 40, [[12, 40]]);
    k.spot('farmstead.gate', 12, 41, 'up');
    // rice drying racks (rope lines on stakes) and straw stacks
    fenceLine(m, 'fence.rope', 4, 34, 8, 34);
    fenceLine(m, 'fence.rope', 4, 36, 8, 36);
    for (const [x, y] of [[4, 38], [5, 38], [7, 38], [9, 37]] as Pt[]) k.maybe('yard.hay_bale', x, y);
    k.maybe('yard.cart', 9, 34);
    k.maybe('yard.wood_pile', 15, 28);
    // the scarecrow in the teahouse apron
    k.put('yard.scarecrow_post', 15, 36, { text: 'The scarecrow wears a Kettle & Crane apron. Someone has given it a cup.' });
    // duck ponds (cold, still, named ducks) fed by the spine-16 channel
    m.ellipse('water_pond', 21, 30, 2.6, 1.7);
    m.ellipse('water_pond', 21, 37, 2.4, 1.6);
    for (const y of [27, 28, 29]) water(17, y);
    water(18, 29);
    k.keep(18, 28, 8, 12);
    k.put('yard.kennel', 18, 33, { text: 'THE DUCK HOUSE' });
    sign(m, 'struct.signpost', 20, 33, 'DUCK ROLL (in chalk): Plum · Dumpling · Admiral · Little Admiral · Bean · Sir Waddington (Retired). '
      + 'Painted on the duck-house wall beneath it, a planting song.', 'song_planting_call');
    k.spot('duck_roll', 21, 34, 'up');
    k.spot('duck_pond', 22, 33, 'up');
    k.spot('duck_pond.2', 24, 31, 'left');
    // Linnet's roof deck: the house backs onto the tier-A wall, so its flat roof meets the deck above
    m.rect('grass', 8, 21, 9, 3);
    m.rect('path_plank', 9, 22, 6, 3);
    k.put('furn.globe', 14, 22, { fixed: true, text: "Linnet's telescope, under a waxed cloth." });
    k.spot('farmstead.roof', 11, 23, 'up');
    k.spot('farmstead.roof.2', 12, 23, 'up');
    for (const [x, y, t] of [[4, 29, 'persimmon'], [24, 27, 'plum'], [5, 41, 'mulberry']] as [number, number, string][]) if (tree(m, t, x, y)) k.trees.set(x, y);

    // ------------------------------------------------------------------ the commons: named places
    k.spot('dyke.path', 27, 31, 'right');
    k.spot('paddy.north', 32, 17, 'down');
    k.spot('paddy.south', 34, 56, 'down');
    // the stretch of dyke Ilka keeps repairing (spine 16, tier C): slumped into mud, stones waiting
    for (let y = 53; y <= 58; y++) { m.set(16, y, 'mud'); m.set(17, y, y % 2 ? 'mud' : 'paddy'); }
    k.spot('dyke.path.3', 16, 55, 'right');
    k.maybe('node.rock_small', 17, 54); k.maybe('node.rock_small', 17, 57);
    k.maybe('yard.barrel', 15, 52);
    // the Heron Stones: an islet in the tier-A east paddy
    m.rect('gravel', 59, 16, 3, 2);
    sign(m, 'struct.marker_nine', 59, 16, 'Three standing stones in the paddy. Herons perch on them, always. Cut into the middle one: «Stand. Wait. Eat.»');
    k.put('struct.waystone', 61, 16, { dots: 3, text: 'A standing stone, white with herons.' });
    k.put('struct.waystone', 60, 17, { dots: 3, text: 'A standing stone. Something has left a fish head on top.' });
    k.spot('heron_stones', 60, 16, 'down', 0);
    // the scare-chime line along the tier-C dyke
    for (let x = 9; x <= 58; x += 5) if (m.get(x, 50) !== 'water' && m.get(x, 50) !== 'bridge_wood') k.maybe('farm.scare_chime', x, 50, { fixed: true });
    // the rice mill: a ruined water-mill on the river bank, wheel still turning slowly, grinding nothing
    const mx = riverWest(48) - 7;
    m.rect('floor_stone', mx, 46, 5, 5);
    band(m, 'wall_stone', mx, mx + 4, 45, 2);
    m.rect('wall_stone', mx, 47, 1, 2);
    sign(m, 'struct.ruin_wall', mx + 1, 49, 'Carved lintel, cracked across: "Quince & Reed Mill · 1022 · Grinds Fine"');
    k.put('struct.ruin_column_broken', mx + 4, 49);
    for (let x = mx + 5; x < riverWest(48); x++) water(x, 48);
    k.spot('rice_mill', mx + 2, 51, 'up');
    k.keep(mx - 1, 44, 9, 9);
    // lamps: few, and only where people walk after dark
    k.lamp('lantern.post', 51, 13);
    k.lamp('lantern.post', 25, 50);

    // ------------------------------------------------------------------ borders: woods W/S/E of the river, bank trees N
    const species = (x: number, y: number): string => { const v = lush(x * 3.1, y * 3.1); return v > 0.62 ? 'birch' : v > 0.5 ? 'maple' : v > 0.38 ? 'chestnut' : 'cedar'; };
    const rim = new Mask(W, H);
    rim.rect(0, 3, 3, 46).rect(0, 54, 3, 10).rect(0, 61, W, 3);
    for (let y = 3; y < H; y++) for (let x = riverWest(y) + 5; x < W; x++) rim.set(x, y);
    rim.subtract(open);
    rim.forEach((x, y) => { if (m.get(x, y) === 'paddy' || isWaterId(m.get(x, y))) rim.set(x, y, false); });
    rim.forEach((x, y) => { if (m.get(x, y) === 'dirt' || m.get(x, y) === 'gravel' || m.get(x, y) === 'mud') m.set(x, y, 'grass'); });
    thicket(m, rim, species, { placed: k.trees, extra: 0.35 });
    // the upper bank (y3-9): loose birch and maple, reeds
    for (let n = 0; n < 26; n++) {
      const x = L.rng.int(3, 56), y = L.rng.int(4, 8);
      if (open.has(x, y) || k.trees.has(x - 1, y) || k.trees.has(x + 1, y) || k.trees.has(x, y - 1)) continue;
      if (m.get(x, y) === 'grass' || m.get(x, y) === 'grass_lush') if (tree(m, lush(x, y) > 0.5 ? 'birch' : 'maple', x, y)) k.trees.set(x, y);
    }

    // ------------------------------------------------------------------ dressing: reeds, lotus, flowers, nodes
    dressShore(m, { lilies: ['water_pond'], reeds: 0.22, lilyChance: 0.3 });
    paddyTiles.forEach((x, y) => {
      if (m.get(x, y) !== 'paddy') return;
      const edge = !paddyTiles.has(x - 1, y) || !paddyTiles.has(x + 1, y) || !paddyTiles.has(x, y - 1) || !paddyTiles.has(x, y + 1);
      if (edge && m.rng.chance(0.05)) m.decor(m.rng.chance(0.3) ? 'decor.lily_pads.flower' : 'decor.lily_pads', x, y, { layer: 'detail', dx: m.rng.int(-3, 3), dy: m.rng.int(-4, 0) });
      else if (edge && m.rng.chance(0.04)) m.decor('decor.reeds', x, y, { sway: 1.4, dx: m.rng.int(-3, 3) });
    });
    // fallow paddies: rank grass, reeds and weeds where the water has been let go
    fallowTiles.forEach((x, y) => {
      if (m.rng.chance(0.18)) m.decor(m.rng.pick(['decor.tall_grass', 'decor.reeds', 'decor.cattails', 'decor.tuft.b']), x, y, { sway: 1.4, dx: m.rng.int(-3, 3) });
      else if (m.rng.chance(0.06) && !open.has(x, y)) m.object(m.rng.pick(['node.weeds', 'node.reed_bed', 'node.weeds']), x, y);
    });
    for (const [x, y] of [[57, 23], [62, 22], [62, 13], [57, 12], [63, 20]] as Pt[]) m.decor('decor.cattails', x, y, { sway: 1.3 });
    understory(m, R(0, 3, W, 8), { density: 0.6, flowers: true });
    understory(m, R(3, 27, 23, 14), { density: 0.4, flowers: true });
    const dykes = ['grass', 'grass_lush'];
    m.scatterDecor(['decor.tuft.a', 'decor.tuft.b', 'decor.clover'], R(0, 11, W, 50), { density: 0.08, on: dykes, sway: 1 });
    m.scatterDecor(['decor.wildflowers.white', 'decor.dandelions', 'decor.wildflowers.yellow'], R(0, 11, W, 50), { density: 0.025, on: dykes, sway: 1.1 });
    flowerDrift(m, 6, 45, 2, 3, ['decor.wildflowers.pink', 'decor.wildflowers.white'], 0.5, dykes);
    sprinkle(m, R(3, 3, 55, 7), open, 7, ['grass', 'grass_lush'], [['node.weeds', 4], ['node.twig', 2], ['node.rock_small', 2]]);
    sprinkle(m, R(52, 3, 22, 58), open, 9, ['mud', 'gravel'], [['node.reed_bed', 5], ['node.clay_deposit', 2], ['node.rock_small', 1]]);
    sprinkle(m, R(3, 12, 60, 49), open, 10, ['grass', 'grass_lush'], [['node.weeds', 5], ['node.reed_bed', 2]]);

    // ------------------------------------------------------------------ zones
    m.zone('mist.basin', R(3, 11, 60, 50), { mist: 0.3 });
    m.zone('ambience.frogs', R(3, 11, 62, 50), { ambience: { frogs: 0.8 } });
    m.zone('ambience.stream', R(56, 0, 24, H), { ambience: { stream: 0.7 } });
    m.zone('duck_ponds', R(18, 28, 7, 11), { fish: 'pond' });
    m.zone('forage.upper_bank', R(3, 3, 55, 7));
    m.zone('forage.river_bank', R(56, 11, 18, 50));
    m.zone('forage.farmstead', R(3, 27, 23, 13));
    m.zone('regrow.upper_bank', R(3, 3, 55, 7));
    m.zone('regrow.dykes', R(3, 11, 60, 50));
    festivalSpots(m, 'paddies');
  },
} satisfies MapDef;
