/**
 * Water sets (dual-grid layout, frame = variant*16 + mask) and the flooded paddy (a seasonal dual GROUND set).
 *
 * The worldview draws water terrains as the full-tile UNDERLAY of the water shader (frame variant*16 + 15), so open
 * water is calm: a flat body tone and sparse light caustic flecks the shader animates (no blotches: any per-tile
 * pattern in open water would show the grid).
 * Edge frames (mask 1..14) carry the shore for an optional overlay pass: an earth bank face + dark waterline on the
 * north shore, a pale foam line and lighter shallows on the other shores, and pebbles in the shallows.
 */
import { PixelCanvas, hash3, rng, type Ink } from '@/art/kit';
import { T, richTileset, stampAt, type DecoCtx } from './shared';
import type { EdgeProfile } from '@/art/kit';

interface WaterLook {
  id: string;
  body: Ink;
  /** Reserved darker tone of the body (used by the shore band of some looks). */
  pocket: Ink;
  fleck: Ink;
  crest: Ink;
  extra?: (c: PixelCanvas, v: number, R: ReturnType<typeof rng>) => void;
  edge: EdgeProfile;
  /** Shore pebbles. */
  pebbles?: boolean;
}

const FLECKS = [['ab', '..'], ['abb'], ['.a', 'ab'], ['aab..', '...ab']];

function waterFill(c: PixelCanvas, v: number, L: WaterLook): void {
  c.rect(0, 0, T, T, L.body);
  const R = rng(`${L.id}-${v}`);
  const n = [2, 1, 3, 2][v % 4];
  for (let i = 0; i < n; i++) {
    const s = R.pick(FLECKS);
    for (let t = 0; t < 10; t++) if (stampAt(c, R.int(2, T - 2 - s[0].length), R.int(2, T - 2 - s.length), s, { a: L.fleck, b: L.crest }, 2)) break;
  }
  L.extra?.(c, v, R);
}

/** Pebbles resting in the shallows just inside the shore (south/side shores). */
function shorePebbles(c: PixelCanvas, { I, h }: DecoCtx): void {
  for (let y = 1; y < T - 1; y++)
    for (let x = 1; x < T - 2; x++) {
      if (!I(x, y) || !I(x + 1, y) || !I(x, y + 1)) continue;
      let shore = false;
      for (let d = 2; d <= 3; d++) if (!I(x, y + d) || !I(x - d, y) || !I(x + d + 1, y)) shore = true;
      if (shore && I(x, y - 3) && h(x, y, 7) < 0.05) { c.set(x, y, 'stone.3'); c.set(x + 1, y, 'stone.2'); c.set(x, y + 1, 'water.1'); c.set(x + 1, y + 1, 'water.1'); }
    }
}

const SHORE: EdgeProfile = { amp: 0.32, scale: 6, seed: 13, top: ['earth.2', 'earth.1', 'water.0'], bottom: ['water.4', 'water.3'], side: ['water.4', 'water.3'] };

const LOOKS: WaterLook[] = [
  { id: 'terrain.water', body: 'water.2', pocket: 'water.1', fleck: 'water.3', crest: 'water.4', edge: SHORE, pebbles: true },
  { id: 'terrain.water_lake', body: 'water.1', pocket: 'water.0', fleck: 'water.2', crest: 'water.3', edge: { ...SHORE, seed: 19, bottom: ['water.3', 'water.2'], side: ['water.3', 'water.2'] }, pebbles: true },
  {
    id: 'terrain.water_pond', body: 'water.2', pocket: 'water.1', fleck: 'water.3', crest: 'water.4', pebbles: true,
    edge: { ...SHORE, seed: 23, top: ['earth.2', 'earth.1', 'moss.1'], bottom: ['moss.3', 'water.3'], side: ['moss.3', 'water.3'] },
    // a little floating duckweed in one variant
    extra: (c, v, R) => { if (v % 4 === 1) for (let t = 0; t < 10; t++) if (stampAt(c, R.int(3, 10), R.int(3, 11), ['.gG', 'gg.'], { g: 'moss.3', G: 'moss.4' }, 3)) break; },
  },
  {
    // hot spring: milky turquoise with pale mineral swirls and a few rising bubbles
    id: 'terrain.water_spring', body: 'water.4', pocket: 'water.3', fleck: 'water.5', crest: 'mist.4',
    edge: { ...SHORE, seed: 29, top: ['stone.3', 'stone.1', 'water.2'], bottom: ['mist.3', 'water.5'], side: ['mist.3', 'water.5'] },
    extra: (c, v, R) => {
      if (v % 2 === 0) for (let t = 0; t < 10; t++) if (stampAt(c, R.int(3, 10), R.int(3, 10), ['.m.', 'm.m', '.m.'], { m: 'mist.4' }, 3)) break;
      if (v % 4 === 1) for (let t = 0; t < 10; t++) if (stampAt(c, R.int(3, 10), R.int(3, 10), ['mm..', '.mmm'], { m: 'water.5' }, 3)) break;
    },
  },
  { id: 'terrain.deep_water', body: 'deep.1', pocket: 'deep.0', fleck: 'deep.2', crest: 'water.1', edge: { ...SHORE, seed: 37, bottom: ['water.2', 'water.1'], side: ['water.2', 'water.1'] } },
  {
    // Mirror Tarn: nearly black-blue and glassy; a few pale star-like glints instead of flecks
    id: 'terrain.tarn_deep', body: 'deep.0', pocket: 'indigo.1', fleck: 'deep.1', crest: 'deep.2',
    edge: { ...SHORE, seed: 41, top: ['stone.2', 'stone.0', 'ink.0'], bottom: ['deep.2', 'deep.1'], side: ['deep.2', 'deep.1'] },
    extra: (c, v, R) => { if (v % 2 === 1) { const x = R.int(3, 12), y = R.int(3, 12); c.set(x, y, 'mist.2'); c.set(x + 1, y, 'deep.2'); } },
  },
];

const waterSet = (L: WaterLook) => richTileset({
  id: L.id, variants: 4, meta: { water: true }, fill: (c, v) => waterFill(c, v, L), edge: L.edge,
  deco: L.pebbles ? shorePebbles : undefined,
});

// ---------------------------------------------------------------------------------------------- paddy

type PSeason = 'base' | 'autumn' | 'winter';

/** Shallow flooded field: sky-tinted water over mud with faint planting ridges (shared rows so tiles join). */
function paddyFill(c: PixelCanvas, v: number, s: PSeason): void {
  const body: Ink = s === 'winter' ? 'mist.2' : 'water.3', ridge: Ink = s === 'winter' ? 'mist.1' : 'water.2', ridgeLit: Ink = s === 'winter' ? 'mist.3' : 'water.4';
  c.rect(0, 0, T, T, body);
  // ridges every 4 px, broken so they read as soft mud furrows under the water
  for (const ry of [1, 5, 9, 13])
    for (let x = 0; x < T; x++) {
      const hsh = hash3(x >> 1, ry, 7);
      if (hsh < 0.6) c.set(x, ry, hash3(x, ry, 8) < 0.18 && s === 'base' ? 'earth.2' : ridge);
      else if (hsh < 0.7) c.set(x, ry - 1, ridgeLit);
    }
  const R = rng(`paddy-${s}-${v}`);
  if (s === 'base') {
    // sky glint and an occasional water-strider ring
    if (v % 2 === 0) stampAt(c, R.int(3, 10), R.int(2, 3) * 4 + 3 - 1, ['ss'], { s: 'water.5' }, 2);
    if (v % 4 === 1) stampAt(c, R.int(3, 10), 6, ['.w.', 'w.w', '.w.'], { w: 'water.4' }, 2);
  } else if (s === 'autumn') {
    // harvested: rows of cut straw stubble standing in the mud
    // stubble along the planting rows, irregularly spaced (shared hash so neighbouring tiles agree)
    for (const ry of [3, 7, 11])
      for (let x = 1; x < T - 2; x++) {
        if (hash3(x, ry, 61) > 0.16 || hash3(x - 1, ry, 61) <= 0.16) continue;
        c.set(x, ry, 'straw.2'); c.set(x + 1, ry, 'straw.1'); c.set(x, ry - 1, hash3(x, ry, 62) < 0.5 ? 'straw.3' : 'straw.2');
      }
  } else {
    // frozen: pale ice streaks and a frosted patch
    for (let t = 0; t < 10; t++) if (stampAt(c, R.int(2, 9), R.int(2, 11), ['ii..', '.iii'], { i: 'snow.2' }, 2)) break;
    if (v === 1) for (let t = 0; t < 10; t++) if (stampAt(c, R.int(2, 9), R.int(2, 10), ['.sss.', 'sssss', '.sss.'], { s: 'snow.2' }, 2)) break;
  }
}

const paddySet = (s: PSeason) => richTileset({
  id: s === 'base' ? 'terrain.paddy' : `terrain.paddy@${s}`, variants: 4, meta: { seasonal: true },
  fill: (c, v) => paddyFill(c, v, s),
  // sunken field: the bank above casts a dark rim along the north edge; mud shows at the south lip
  edge: { amp: 0.3, scale: 6, seed: 83, top: ['earth.1', 'earth.2'], bottom: ['earth.3'], side: ['earth.2'], lip: ['earth.1'] },
});

export default [...LOOKS.map(waterSet), paddySet('base'), paddySet('autumn'), paddySet('winter')];
