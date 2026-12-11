/**
 * `cloudgate` — Cloudgate Pass, the First Step (owner: map-wilds-b). 56×56, region 'pass'.
 *
 * The summit above the clouds. A tongue of bare rock rises out of a sea of cloud (unreachable `snow` beyond cliff
 * edges, heavy `mist` zones at the rim). The last switchbacks of the Hollen stair zig-zag up between rock bands
 * (Tilly's Cairn at the last, steepest turn), pass through the natural rock arch that gives the pass its name, and
 * come out on the saddle: a wide ceremonial platform of old flagstones under snow, the Moon Lantern on its
 * nine-stepped plinth, the Kindling Stone before it, Hush's snowbank beside it, prayer flags and cairns along the edge.
 *
 * Finale staging (lore.md §10.6): `finale.1..28` = two arcs facing the lantern south of the Kindling Stone (inner
 * 1-12, outer 13-28, numbered west→east); `warden.<key>` = nine stations on an arc north of / behind the lantern
 * (brumble … hush, the order of the Kindling Song, west→east); `hush.sleep` = the snowbank that is Hush's back.
 *   exit: S (x26-28) → shrine_ruins
 * README: src/content/maps/README_wilds_b.md
 */
import type { MapDef } from '@/core/schema/world';
import { Mask, noiseField, trailMask, type Pt } from './_lib/wilds_b/grid';
import { tree } from './_lib/wilds_b/flora';
import { exit } from './_lib/wilds_b/poi';
import { WARDENS } from './_lib/wilds_b/required';
import { Kit, R, greatLanternAt, sign, sprinkle, windGrass } from './_lib/wilds_b/kit';

const ID = 'cloudgate';
const W = 56, H = 56;
/** Centre of the platform (the Kindling Stone sits just north of it). */
const CX = 28, CY = 12;

export default {
  id: ID,
  name: 'Cloudgate Pass',
  kind: 'outdoor',
  region: 'pass',
  width: W,
  height: H,
  ambience: ['wind', 'night.hush'],
  build(m) {
    const k = new Kit(m, ID);
    const { L, open } = k;
    m.spot('default', 27, 50, 'up');
    const n = noiseField(L, 5);

    // ------------------------------------------------------------------ the cloud sea and the rock
    m.fill('snow');
    const rock = new Mask(W, H).poly([[15, 56], [41, 56], [44, 45], [47, 33], [49, 21], [50, 10], [46, 4], [10, 4], [6, 10], [7, 21], [9, 33], [12, 45]]);
    rock.grow(2).forEach((x, y) => { if (!rock.has(x, y)) m.set(x, y, 'cliff'); });
    rock.forEach((x, y) => {
      const snowy = n(x, y) + (34 - Math.min(34, y)) * 0.02;   // more snow toward the summit
      m.set(x, y, snowy > 0.7 ? 'snow' : y > 38 && n(x * 2, y * 2) > 0.64 ? 'grass' : 'gravel');
    });
    for (let x = 0; x < W; x++) for (let y = 0; y < 2; y++) if (m.get(x, y) === 'cliff') m.set(x, y, 'snow');

    // ------------------------------------------------------------------ switchbacks: rock bands, the path between
    const bandRow = (y: number, x0: number, x1: number): void => { for (let x = x0; x <= x1; x++) if (rock.has(x, y)) { m.set(x, y, 'cliff'); m.set(x, y + 1, 'cliff'); } };
    bandRow(44, 0, 33);
    bandRow(36, 22, W - 1);
    bandRow(28, 0, 33);
    // the arch: two pillars of rock with the path through the gap; a lintel band above that the eye reads as a span
    m.rect('cliff', 20, 21, 6, 3); m.rect('cliff', 31, 21, 6, 3);
    const path = trailMask(L, [[27, 55], [27, 48], [32, 47], [38, 46], [39, 40], [33, 39], [20, 38], [17, 34], [19, 31], [30, 31], [39, 31], [40, 27], [36, 25], [28, 24], [28, 19]], 2, 0.3);
    path.forEach((x, y) => { if (m.get(x, y) !== 'cliff') m.set(x, y, n(x * 3, y * 3) > 0.66 ? 'snow' : y < 30 && n(x * 5, y * 5) > 0.45 ? 'path_stone' : 'dirt'); });
    m.rect('stairs_stone', 26, 49, 3, 3);   // the old stair, last flights
    m.rect('path_stone', 26, 52, 3, 4);
    open.union(path.grow(1));
    exit(m, ID, 'shrine_ruins', 'S', 26, 3);
    k.keep(24, 48, 7, 8);
    k.spot('cloud_arch', 28, 22, 'up', 0);
    m.decor('decor.snow_drift', 25, 21, { dy: -2 }); m.decor('decor.snow_drift', 32, 21, { dy: -2 });
    // Tilly's Cairn, at the last and steepest switchback
    sign(m, 'struct.waystone', 41, 32, 'A small cairn at the last switchback. On a flat stone, scratched: "Far enough, Tilly. — H." Something is tucked between the stones.', 'note_moon_lantern', { dots: 1 });
    k.spot('tilly_cairn', 40, 33, 'right', 0);
    // the Hushwell, iced, in its cupped-hand basin just below the saddle
    m.ellipse('gravel', 14, 24, 3, 2.2);
    m.ellipse('water_pond', 14, 24, 1.6, 1.1);
    sign(m, 'struct.marker_nine', 16, 22, 'The Hushwell: a basin carved like a cupped hand, the water under a skin of ice.', 'inscription_hushwell');
    k.spot('hushwell', 16, 25, 'left', 0);
    const well = trailMask(L, [[20, 31], [16, 28], [15, 26]], 1, 0.2);
    well.forEach((x, y) => { if (m.get(x, y) !== 'cliff' && m.get(x, y) !== 'water_pond') m.set(x, y, 'path_stone'); });
    open.union(well.grow(1));
    k.keep(11, 21, 7, 7);

    // ------------------------------------------------------------------ the saddle: platform, lantern, Kindling Stone
    const plat = new Mask(W, H).ellipse(CX, CY + 1, 15, 7.5);
    plat.forEach((x, y) => { if (rock.has(x, y)) m.set(x, y, 'snow'); });
    new Mask(W, H).ellipse(CX, CY + 1, 11, 5.5).forEach((x, y) => m.set(x, y, n(x * 4, y * 4) > 0.72 ? 'snow' : 'path_stone'));
    m.rect('path_stone', CX - 3, CY - 7, 7, 5);
    open.union(plat);
    greatLanternAt(k, 'moon', [CX - 1, CY - 5], [CX - 1, CY - 2], [CX, CY - 1], '«Last to sing, first to wake.»', [3, 2]);
    k.spot('kindling_stone', CX - 1, CY - 1, 'up', 0);
    for (let i = 0; i < 9; i++) m.decor('decor.pebbles.a', CX - 4 + i, CY - 3, { layer: 'detail', dy: 2 });
    sign(m, 'struct.marker_nine', CX + 3, CY - 3, 'The plinth\'s nine steps, one word cut in each: «Loam · Leaf · Stream · Grove · Hearth · Stone · Herd · Craft · Moon»', 'song_kindling_song');
    // Hush's snowbank: drifts piled against the lantern's east side (the snow is its back)
    for (const [x, y, dx] of [[CX + 4, CY - 5, 0], [CX + 5, CY - 5, -4], [CX + 5, CY - 4, 2], [CX + 6, CY - 4, -2], [CX + 4, CY - 4, 4], [CX + 6, CY - 5, 3]] as [number, number, number][]) {
      m.set(x, y, 'snow');
      m.decor('decor.snow_drift', x, y, { dx });
    }
    k.spot('hush.sleep', CX + 5, CY - 4, 'left', 0);
    // the Wardens: nine stations on an arc behind the lantern, in the order of the Kindling Song
    WARDENS.forEach((name, i) => {
      const t = Math.PI * (i + 0.5) / 9;
      const x = Math.round(CX - 12 * Math.cos(t)), y = Math.round(CY - 1 - 5.5 * Math.sin(t));
      m.set(x, y, 'snow');
      k.spot(name, x, y, 'down', 0);
    });
    // the village: two arcs south of the Kindling Stone, facing it
    const taken = new Set<string>();
    const arc = (count: number, rx: number, ry: number, first: number): void => {
      for (let i = 0; i < count; i++) {
        const t = Math.PI * (i + 0.5) / count;
        let x = Math.round(CX - rx * Math.cos(t)), y = Math.round(CY + 1 + ry * Math.sin(t));
        while (taken.has(`${x},${y}`)) y++;
        taken.add(`${x},${y}`);
        k.spot(`finale.${first + i}`, x, y, 'up', 0);
      }
    };
    arc(12, 6.5, 3.2, 1);
    arc(16, 10.5, 5.2, 13);
    k.spot('cloud_sea', 44, 12, 'right', 0);
    k.spot('boon.moon', CX, CY + 4, 'up', 0);
    m.zone('finale', plat.bbox(0), { name: 'The Saddle' });

    // ------------------------------------------------------------------ prayer flags and cairns along the edge
    const flags = (x0: number, x1: number, y: number): void => { for (let x = x0; x <= x1; x++) if (!open.has(x, y) || !plat.has(x, y)) k.maybe('struct.bunting', x, y); };
    flags(9, 13, 9); flags(43, 47, 9); flags(11, 14, 18); flags(42, 45, 18);
    for (const [x, y] of [[10, 14], [46, 14], [21, 26], [36, 42], [14, 40], [43, 26]] as Pt[]) {
      if (rock.has(x, y) && m.isFree(x, y)) k.maybe('struct.waystone', x, y, { dots: 3, text: 'A cairn of flat stones. Each pilgrim added one.' });
    }
    // windswept pines on the lower switchbacks
    for (const [x, y] of [[15, 49], [40, 50], [12, 40], [44, 40], [11, 32], [45, 30]] as Pt[]) if (rock.has(x, y) && !open.has(x, y) && tree(m, 'pine', x, y)) k.trees.set(x, y);

    // ------------------------------------------------------------------ dressing: the cloud sea, the bare rock
    const sea = new Mask(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m.get(x, y) === 'snow' && !rock.grow(2).has(x, y)) sea.set(x, y);
    sea.forEach((x, y) => { if (m.rng.chance(0.35)) m.decor('decor.snow_drift', x, y, { dx: m.rng.int(-6, 6), dy: m.rng.int(-4, 4) }); });
    windGrass(m, R(6, 20, 44, 34), ['grass'], 1);
    m.scatterDecor(['decor.pebbles.a', 'decor.pebbles.b', 'decor.pebbles.c'], R(0, 0, W, H), { density: 0.09, on: ['gravel'], layer: 'detail' });
    m.scatterDecor('decor.snow_drift', R(6, 4, 44, 50), { density: 0.03, on: ['snow', 'gravel'] });
    const inner = new Mask(W, H); rock.forEach((x, y) => { if (!open.has(x, y)) inner.set(x, y); });
    sprinkle(m, R(6, 20, 44, 32), inner, 10, ['gravel', 'grass'], [['node.rock_small', 3], ['node.rock_large', 2], ['node.rock_mossy', 1]]);

    // ------------------------------------------------------------------ zones
    m.zone('mist.cloud_sea.w', R(0, 0, 12, H), { mist: 0.95 });
    m.zone('mist.cloud_sea.e', R(44, 0, 12, H), { mist: 0.95 });
    m.zone('mist.cloud_sea.n', R(12, 0, 32, 4), { mist: 0.9 });
    m.zone('mist.switchbacks', R(12, 20, 32, 36), { mist: 0.5 });
    m.zone('ambience.wind', R(0, 0, W, H), { ambience: { wind: 1 } });
    m.zone('forage', R(8, 20, 40, 30));
  },
} satisfies MapDef;
