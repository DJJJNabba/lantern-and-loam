/**
 * Wild fish icons — river, lake, pond and paddy species (src/content/items/wild_fish.ts).
 * Every species is the parametric `fish()` body plan from ./lib plus hand-placed pixels in `post`
 * (barbels, eyes on stalks, duckweed caps ...). All face left with a slight upward tilt.
 */
import type { SpriteSource } from '@/core/art';
import { dots, dotsOn, fish, hash, wicon, type FishSpec } from './lib';

const SILVER_BELLY: [string, string, string] = ['silver.2', 'snow.1', 'snow.2'];

/** Fish icon from a spec. */
const F = (id: string, spec: FishSpec): SpriteSource => wicon(`item.${id}`, (c) => { fish(c, spec); });

export default [
  // ------------------------------------------------------------------ river (silvers and olives)
  F('pebble_loach', {
    len: 11, depth: 3.6, peak: 0.3, snout: 0.5, ped: 2.2, y0: 7, tail: 'round', tailLen: 2.6, tailSpan: 1.8,
    dorsal: [{ a: 0.45, b: 0.62, h: 1.3, shape: 'sail' }],
    colours: { back: ['stone.1', 'earth.2', 'earth.3'], flank: ['earth.2', 'earth.3', 'earth.4'], belly: ['stone.3', 'paper.1', 'paper.2'], fin: ['earth.2', 'earth.3', 'earth.4'] },
    mark: (u, t, x, y) => (u > 0.2 && hash(x, y, 3) > 0.62 ? (t > 0.4 ? 'stone.3' : 'earth.1') : undefined),
    post: (c, P) => { const [x, y] = P(0, 0.4); dots(c, 'earth.2', [x - 1, y + 1]); },
  }),
  F('bridge_shiner', {
    len: 10, depth: 4.4, peak: 0.38, snout: 0.85, y0: 6.8, tail: 'deepfork', tailSpan: 2.6,
    dorsal: [{ a: 0.42, b: 0.6, h: 1.8 }], anal: [{ a: 0.72, b: 0.86, h: 1 }],
    colours: { back: ['moss.1', 'moss.2', 'moss.3'], flank: ['silver.1', 'silver.2', 'silver.3'], belly: SILVER_BELLY, fin: ['mist.0', 'mist.1', 'mist.2'] },
    mark: (u, t) => (u > 0.28 && u < 0.92 && t > -0.2 && t < 0.12 ? 'snow.3' : undefined),
    eye: { iris: 'silver.3' },
    post: (c, P) => { const [x, y] = P(0.45, -0.05); dots(c, 'white', [x, y]); },
  }),
  F('bellstone_sculpin', {
    len: 10.5, depth: 6, peak: 0.13, snout: 0.45, belly: 0.45, ped: 2, y0: 6.6, tilt: 0.25, tail: 'round', tailLen: 3, tailSpan: 2.2,
    dorsal: [{ a: 0.3, b: 0.48, h: 1.4, shape: 'spiny' }, { a: 0.52, b: 0.9, h: 1.5, shape: 'flat' }],
    pectoral: { u: 0.27, len: 4, drop: 0.2 },
    colours: { back: ['earth.1', 'stone.2', 'stone.3'], flank: ['earth.2', 'earth.3', 'stone.3'], belly: ['paper.1', 'paper.2', 'paper.3'], fin: ['earth.1', 'earth.2', 'earth.3'] },
    mark: (u, t) => (t < 0.3 && ((u > 0.4 && u < 0.5) || (u > 0.68 && u < 0.78)) ? 'earth.1' : undefined),
    eye: { u: 0.12, t: -0.55, iris: 'straw.2' },
    post: (c, P) => { const [x, y] = P(0, 0.15); dots(c, 'earth.0', [x, y], [x + 1, y], [x + 2, y + 1]); },
  }),
  F('rush_barb', {
    len: 10.5, depth: 5, peak: 0.4, snout: 0.7, y0: 6.8, tail: 'fork', tailSpan: 2.6,
    dorsal: [{ a: 0.35, b: 0.55, h: 2.2 }], anal: [{ a: 0.74, b: 0.88, h: 1.3 }], pelvic: 0.5,
    colours: { back: ['moss.1', 'moss.2', 'moss.3'], flank: ['straw.1', 'straw.2', 'straw.3'], belly: ['paper.1', 'paper.2', 'paper.3'], fin: ['clay.0', 'clay.1', 'clay.2'] },
    mark: (u, t) => (u > 0.88 && Math.abs(t) < 0.5 ? 'moss.0' : undefined),
    post: (c, P) => { const [x, y] = P(0.02, 0.55); dots(c, 'straw.1', [x - 1, y + 1], [x, y + 2]); dots(c, 'straw.2', [x - 1, y + 2]); },
  }),
  F('lanternfin_char', {
    len: 11, depth: 5, peak: 0.38, y0: 6.6, tail: 'square', tailSpan: 2.6,
    dorsal: [{ a: 0.35, b: 0.56, h: 2, shape: 'sail' }], anal: [{ a: 0.72, b: 0.86, h: 1.6 }], pelvic: 0.52,
    colours: { back: ['cedar.0', 'cedar.1', 'cedar.2'], flank: ['cedar.2', 'moss.2', 'moss.3'], belly: ['autumn.2', 'autumn.3', 'autumn.4'], fin: ['autumn.2', 'autumn.3', 'autumn.4'] },
    mark: (u, t, x, y) => (u > 0.28 && t < 0.35 && hash(x, y, 7) > 0.7 ? (hash(x, y, 8) > 0.6 ? 'vermilion.3' : 'paper.3') : undefined),
  }),
  F('copperback_trout', {
    len: 11, depth: 5, peak: 0.4, y0: 6.6, tail: 'notch', tailSpan: 2.6,
    dorsal: [{ a: 0.36, b: 0.56, h: 1.8, shape: 'sail' }, { a: 0.82, b: 0.88, h: 0.9 }], anal: [{ a: 0.72, b: 0.86, h: 1.3 }], pelvic: 0.52,
    colours: { back: ['earth.1', 'copper.1', 'copper.2'], flank: ['silver.1', 'silver.2', 'silver.3'], belly: SILVER_BELLY, fin: ['earth.1', 'earth.2', 'copper.2'], bands: [-0.3, 0.45] },
    mark: (u, t, x, y) => (u > 0.25 && t < 0.2 && hash(x, y, 11) > 0.72 ? 'earth.0' : t < -0.6 && hash(x, y, 2) > 0.7 ? 'moss.3' : undefined),
  }),
  F('rainfleck_minnow', {
    len: 9, depth: 3.6, x0: 2.5, y0: 7, tail: 'fork', tailSpan: 2,
    dorsal: [{ a: 0.42, b: 0.6, h: 1.4 }],
    colours: { back: ['slate.1', 'slate.2', 'slate.3'], flank: ['silver.1', 'silver.2', 'silver.3'], belly: SILVER_BELLY, fin: ['mist.0', 'mist.1', 'mist.2'] },
    mark: (u, t, x, y) => (u > 0.22 && t < 0.5 && hash(x, y, 5) > 0.7 ? (t < -0.3 ? 'sky.2' : 'snow.3') : undefined),
  }),
  F('whiskered_mudcat', {
    len: 11, depth: 5, peak: 0.2, snout: 0.35, x0: 3, y0: 7.2, tilt: 0.14, ped: 2.2, tail: 'round', tailLen: 2.6, tailSpan: 2.2,
    dorsal: [{ a: 0.28, b: 0.38, h: 1.6 }, { a: 0.76, b: 0.84, h: 0.8, shape: 'sail' }], anal: [{ a: 0.6, b: 0.97, h: 1.2, shape: 'flat' }],
    colours: { back: ['slate.0', 'slate.1', 'slate.2'], flank: ['slate.1', 'slate.2', 'slate.3'], belly: ['stone.3', 'paper.1', 'paper.2'], fin: ['slate.0', 'slate.1', 'slate.2'] },
    eye: { u: 0.13, t: -0.35, iris: 'straw.2' },
    post: (c, P) => {
      const [x, y] = P(0, -0.1);
      // long whiskers: one curls up over the head, one sweeps down and back
      dots(c, 'slate.3', [x - 1, y], [x - 2, y - 1], [x - 2, y - 2], [x - 1, y - 3], [x, y - 3]);
      dots(c, 'slate.2', [x - 1, y + 2], [x - 2, y + 3], [x - 1, y + 4]);
    },
  }),
  F('glowgill_minnow', {
    len: 9, depth: 3.8, x0: 2.5, y0: 7, tail: 'fork', tailSpan: 2,
    dorsal: [{ a: 0.42, b: 0.6, h: 1.4 }],
    colours: { back: ['tea.0', 'tea.1', 'tea.2'], flank: ['moss.2', 'moss.3', 'moss.4'], belly: ['mist.0', 'mist.1', 'mist.2'], fin: ['moss.1', 'moss.2', 'moss.3'] },
    gill: 0.22,
    mark: (u, t) => (u > 0.25 && u < 0.38 && t > -0.5 && t < 0.6 ? (t < 0 ? 'firefly.2' : 'firefly.1') : undefined),
  }),
  F('thunderhead_eel', {
    len: 13.5, depth: 3.2, x0: 1, y0: 5.5, tilt: 0.12, peak: 0.18, snout: 0.7, ped: 1.4, tail: 'eel',
    curve: (u) => -1.7 * Math.sin(u * Math.PI * 2),
    dorsal: [{ a: 0.35, b: 1, h: 1, shape: 'flat' }], anal: [{ a: 0.5, b: 1, h: 1, shape: 'flat' }],
    colours: { back: ['indigo.0', 'indigo.1', 'indigo.2'], flank: ['indigo.1', 'slate.2', 'slate.3'], belly: ['straw.1', 'straw.2', 'straw.3'], fin: ['indigo.0', 'indigo.1', 'indigo.2'] },
    gill: 0.14,
    mark: (u, t) => {
      const zig = Math.abs(((u * 9) % 2) - 1) * 0.9 - 0.55;
      return u > 0.2 && u < 0.95 && Math.abs(t - zig) < 0.28 ? 'straw.4' : undefined;
    },
  }),
  F('frostlip_gudgeon', {
    len: 10, depth: 4, peak: 0.3, snout: 0.55, belly: 0.55, y0: 7, tail: 'fork', tailSpan: 2.2,
    dorsal: [{ a: 0.3, b: 0.48, h: 1.8, shape: 'sail' }], pelvic: 0.45,
    colours: { back: ['stone.1', 'stone.2', 'stone.3'], flank: ['earth.3', 'earth.4', 'earth.5'], belly: ['paper.2', 'paper.3', 'paper.4'], fin: ['stone.1', 'stone.2', 'stone.3'] },
    mark: (u, t, x) => (u > 0.28 && u < 0.95 && t > -0.15 && t < 0.35 && x % 3 === 0 ? 'stone.1' : undefined),
    post: (c, P) => { const [x, y] = P(0, 0.1); dots(c, 'sky.2', [x, y], [x, y + 1]); dots(c, 'sky.1', [x - 1, y + 2]); },
  }),
  F('snowmelt_smelt', {
    len: 11, depth: 3.4, peak: 0.4, snout: 1, y0: 6.8, tail: 'deepfork', tailSpan: 2.2,
    dorsal: [{ a: 0.45, b: 0.6, h: 1.4 }], anal: [{ a: 0.72, b: 0.86, h: 0.9 }],
    colours: { back: ['tea.2', 'tea.3', 'tea.4'], flank: ['mist.0', 'mist.1', 'mist.2'], belly: ['snow.0', 'snow.1', 'snow.2'], fin: ['tea.2', 'tea.3', 'mist.2'] },
    mark: (u, t) => (u > 0.25 && u < 0.95 && t > -0.12 && t < 0.18 ? 'snow.3' : undefined),
    eye: { iris: 'silver.3', size: 2, t: -0.4 },
  }),

  // ------------------------------------------------------------------ lake (golds)
  F('tarn_perch', {
    len: 10.5, depth: 5.6, peak: 0.4, snout: 0.75, y0: 7, tail: 'fork', tailSpan: 2.6,
    dorsal: [{ a: 0.24, b: 0.5, h: 2.2, shape: 'spiny' }, { a: 0.54, b: 0.78, h: 1.6, shape: 'sail' }],
    anal: [{ a: 0.7, b: 0.85, h: 1.3 }], pelvic: 0.42,
    colours: { back: ['moss.1', 'moss.2', 'moss.3'], flank: ['straw.1', 'straw.2', 'straw.3'], belly: ['paper.2', 'paper.3', 'paper.4'], fin: ['vermilion.1', 'vermilion.2', 'autumn.3'], dorsal: ['moss.0', 'moss.1', 'moss.2'] },
    mark: (u, t, x) => (u > 0.28 && u < 0.92 && t < 0.45 && (x % 3 === 0) ? 'moss.1' : undefined),
  }),
  F('moonscale_carp', {
    len: 11, depth: 7, peak: 0.42, snout: 0.6, ped: 2.4, y0: 7.4, tilt: 0.2, tail: 'fork', tailLen: 3.2, tailSpan: 3,
    dorsal: [{ a: 0.36, b: 0.85, h: 1.5, shape: 'flat' }], anal: [{ a: 0.78, b: 0.9, h: 1.4 }], pelvic: 0.5,
    colours: { back: ['silver.0', 'silver.1', 'silver.2'], flank: ['silver.1', 'silver.2', 'silver.3'], belly: ['silver.2', 'snow.2', 'snow.3'], fin: ['silver.0', 'silver.1', 'silver.2'] },
    mark: (u, t, x, y) => (u > 0.28 && t < 0.7 && y % 2 === 0 && (x + (y % 4 === 0 ? 0 : 1)) % 2 === 0 ? 'snow.3' : undefined),
    post: (c, P) => { const [x, y] = P(0, 0.4); dots(c, 'silver.1', [x - 1, y + 1]); },
  }),
  F('cascade_jumper', {
    len: 11, depth: 4.6, peak: 0.42, snout: 0.9, y0: 6.6, tail: 'ragged', tailSpan: 2.8,
    dorsal: [{ a: 0.36, b: 0.56, h: 1.8, shape: 'sail' }, { a: 0.82, b: 0.88, h: 0.9 }], anal: [{ a: 0.72, b: 0.86, h: 1.2 }],
    colours: { back: ['water.0', 'water.1', 'water.2'], flank: ['silver.2', 'silver.3', 'snow.2'], belly: ['snow.0', 'snow.1', 'snow.2'], fin: ['water.1', 'water.2', 'water.3'] },
    mark: (u, t, x, y) => (u > 0.25 && t > -0.15 && t < 0.25 ? 'blossom.3' : t < -0.4 && hash(x, y, 4) > 0.72 ? 'water.0' : undefined),
  }),
  F('ferrywake_bream', {
    len: 10.5, depth: 7, peak: 0.48, snout: 0.85, ped: 1.8, y0: 7.6, tilt: 0.18, tail: 'deepfork', tailSpan: 3,
    dorsal: [{ a: 0.4, b: 0.6, h: 2 }], anal: [{ a: 0.55, b: 0.95, h: 1.3, shape: 'flat' }],
    colours: { back: ['earth.2', 'earth.3', 'straw.1'], flank: ['straw.1', 'paper.1', 'paper.2'], belly: ['paper.1', 'paper.2', 'paper.3'], fin: ['earth.1', 'earth.2', 'earth.3'] },
  }),
  F('starwatch_goby', {
    len: 10, depth: 4, peak: 0.22, snout: 0.4, belly: 0.6, x0: 2, y0: 7.6, tail: 'round', tailSpan: 2,
    dorsal: [{ a: 0.36, b: 0.52, h: 1.6, shape: 'sail' }, { a: 0.58, b: 0.86, h: 1.4, shape: 'flat' }], pelvic: 0.3,
    colours: { back: ['indigo.1', 'indigo.2', 'indigo.3'], flank: ['indigo.2', 'plum.2', 'plum.3'], belly: ['paper.1', 'paper.2', 'paper.3'], fin: ['indigo.1', 'indigo.2', 'indigo.3'] },
    mark: (u, t, x, y) => (u > 0.25 && t < 0.4 && hash(x, y, 9) > 0.8 ? 'snow.3' : undefined),
    eye: false,
    post: (c, P) => {
      // eyes perched on top of the head, looking up
      const [x, y] = P(0.13, -1);
      dots(c, 'indigo.3', [x, y], [x + 1, y]);
      dots(c, 'straw.4', [x, y - 1], [x + 1, y - 1]);
      dots(c, 'ink.0', [x + 1, y - 2]);
      dots(c, 'snow.3', [x, y - 2]);
    },
  }),
  F('dusk_smelt', {
    len: 11, depth: 3.4, peak: 0.4, snout: 1, y0: 6.8, tail: 'deepfork', tailSpan: 2.2,
    dorsal: [{ a: 0.45, b: 0.6, h: 1.4 }], anal: [{ a: 0.72, b: 0.86, h: 0.9 }],
    colours: { back: ['autumn.2', 'autumn.3', 'autumn.4'], flank: ['autumn.4', 'autumn.5', 'straw.4'], belly: ['straw.3', 'straw.4', 'paper.4'], fin: ['autumn.2', 'autumn.3', 'autumn.4'] },
    mark: (u, t) => (u > 0.22 && u < 0.98 && t > -0.12 && t < 0.15 ? 'autumn.3' : undefined),
    eye: { iris: 'straw.4', size: 2, t: -0.4 },
  }),
  F('reedmouth_pike', {
    len: 13, depth: 3.8, peak: 0.6, snout: 1.4, x0: 0.8, y0: 6.6, tilt: 0.16, tail: 'fork', tailLen: 2.6, tailSpan: 2.2,
    dorsal: [{ a: 0.78, b: 0.93, h: 1.6, shape: 'sail' }], anal: [{ a: 0.8, b: 0.93, h: 1.3 }], pelvic: 0.58,
    colours: { back: ['leaf.0', 'leaf.1', 'leaf.2'], flank: ['leaf.2', 'leaf.3', 'tea.3'], belly: ['paper.2', 'paper.3', 'paper.4'], fin: ['leaf.1', 'leaf.2', 'leaf.3'] },
    gill: 0.3,
    eye: { u: 0.2, t: -0.4 },
    mark: (u, t, x, y) => (u > 0.32 && t < 0.4 && hash(x, y, 6) > 0.68 ? 'tea.4' : undefined),
    post: (c, P) => { const [x, y] = P(0.02, 0.2); dots(c, 'leaf.0', [x + 1, y], [x + 2, y], [x + 3, y]); },
  }),
  F('veilfin', {
    len: 9, depth: 4.6, peak: 0.4, x0: 1.5, y0: 6.6, tail: 'veil', tailLen: 4.5, tailSpan: 4,
    dorsal: [{ a: 0.3, b: 0.85, h: 3, shape: 'sail' }], anal: [{ a: 0.55, b: 0.95, h: 2.5, shape: 'sail' }],
    colours: { back: ['plum.2', 'plum.3', 'plum.4'], flank: ['mist.0', 'mist.1', 'mist.2'], belly: ['mist.1', 'mist.3', 'snow.2'], fin: ['plum.3', 'plum.4', 'mist.2'] },
    eye: { iris: 'spirit.2' },
    post: (c, _P, g) => {
      // fins fade into the mist: outer fin pixels become a faint spirit dither
      const src = c.clone();
      for (let y = 0; y < 16; y++)
        for (let x = 0; x < 16; x++) {
          if (!src.get(x, y) || g.body(x, y)) continue;
          const edge = !src.get(x - 1, y) || !src.get(x + 1, y) || !src.get(x, y - 1) || !src.get(x, y + 1);
          if (edge && (x + y) % 2 === 0) c.set(x, y, 'spirit.2');
          else if (edge) c.set(x, y, 'mist.3');
        }
    },
  }),
  F('whiskerjaw', {
    len: 11, depth: 6, peak: 0.24, snout: 0.4, belly: 0.55, x0: 2, y0: 6.6, tilt: 0.16, ped: 2.2, tail: 'round', tailLen: 2.6, tailSpan: 2.4,
    dorsal: [{ a: 0.3, b: 0.42, h: 1.6 }], anal: [{ a: 0.6, b: 0.96, h: 1.2, shape: 'flat' }],
    colours: { back: ['wood.1', 'wood.2', 'wood.3'], flank: ['wood.2', 'wood.3', 'straw.2'], belly: ['paper.2', 'paper.3', 'paper.4'], fin: ['wood.1', 'wood.2', 'wood.3'] },
    mark: (u, t, x, y) => (t < 0.35 && hash(x, y, 12) > 0.7 ? 'wood.1' : undefined),
    eye: { u: 0.12, t: -0.3, iris: 'straw.3' },
    post: (c, P) => {
      // a beard of chin barbels hanging down
      const [x, y] = P(0.05, 1);
      dots(c, 'wood.2', [x, y + 1], [x, y + 2], [x + 2, y + 1], [x + 2, y + 2], [x + 2, y + 3]);
      dots(c, 'wood.3', [x - 1, y - 1], [x - 2, y]);
    },
  }),
  F('glassback_whitefish', {
    len: 11, depth: 5.8, peak: 0.4, snout: 0.85, y0: 7, tail: 'deepfork', tailSpan: 2.8,
    dorsal: [{ a: 0.38, b: 0.55, h: 1.8 }, { a: 0.83, b: 0.89, h: 0.8 }], anal: [{ a: 0.72, b: 0.86, h: 1.1 }],
    colours: { back: ['snow.0', 'snow.1', 'snow.2'], flank: ['silver.1', 'silver.2', 'silver.3'], belly: ['snow.1', 'snow.2', 'snow.3'], fin: ['mist.0', 'mist.1', 'mist.2'], bands: [-0.3, 0.5] },
    eye: { iris: 'sky.1' },
  }),
  F('hoarfrost_char', {
    len: 11, depth: 5, peak: 0.38, y0: 6.6, tail: 'square', tailSpan: 2.6,
    dorsal: [{ a: 0.35, b: 0.56, h: 2, shape: 'sail' }], anal: [{ a: 0.72, b: 0.86, h: 1.6 }], pelvic: 0.52,
    colours: { back: ['indigo.1', 'slate.1', 'slate.2'], flank: ['slate.1', 'slate.2', 'slate.3'], belly: ['vermilion.2', 'vermilion.3', 'vermilion.4'], fin: ['vermilion.2', 'vermilion.3', 'snow.2'] },
    mark: (u, t, x, y) => (u > 0.25 && t < 0.35 && hash(x, y, 13) > 0.64 ? 'snow.2' : undefined),
  }),

  // ------------------------------------------------------------------ pond and paddy
  F('duckweed_loach', {
    len: 11, depth: 3.2, peak: 0.3, snout: 0.5, ped: 2, y0: 7.6, tail: 'round', tailLen: 2.6, tailSpan: 1.6,
    dorsal: [{ a: 0.5, b: 0.64, h: 1.1, shape: 'sail' }],
    colours: { back: ['earth.1', 'earth.2', 'earth.3'], flank: ['earth.2', 'earth.3', 'earth.4'], belly: ['straw.2', 'straw.3', 'paper.3'], fin: ['earth.1', 'earth.2', 'earth.3'] },
    post: (c, P) => {
      const [x, y] = P(0.12, -1);
      // a cap of duckweed: three bright round fronds sitting on the head
      dots(c, 'tea.4', [x - 1, y], [x, y - 1], [x + 2, y - 1], [x + 3, y]);
      dots(c, 'tea.3', [x, y], [x + 1, y], [x + 2, y]);
      dots(c, 'tea.5', [x, y - 1]);
      const [bx, by] = P(0, 0.4); dots(c, 'earth.2', [bx - 1, by + 1]);
    },
  }),
  F('gilt_crucian', {
    len: 9.5, depth: 7, peak: 0.42, snout: 0.55, ped: 2.4, x0: 2, y0: 7.4, tail: 'fork', tailLen: 3, tailSpan: 2.8,
    dorsal: [{ a: 0.38, b: 0.82, h: 1.5, shape: 'flat' }], anal: [{ a: 0.76, b: 0.9, h: 1.2 }], pelvic: 0.5,
    colours: { back: ['straw.1', 'straw.2', 'straw.3'], flank: ['straw.2', 'straw.3', 'straw.4'], belly: ['straw.3', 'straw.4', 'paper.4'], fin: ['autumn.3', 'autumn.4', 'straw.3'] },
    mark: (u, t, x, y) => (u > 0.3 && t > -0.6 && t < 0.4 && y % 2 === 1 && (x + (y % 4 === 1 ? 0 : 1)) % 2 === 0 ? 'straw.4' : undefined),
    post: (c, P) => { const [x, y] = P(0, 0); dots(c, 'straw.0', [x, y]); },
  }),
  F('blushing_bitterling', {
    len: 9, depth: 5.4, peak: 0.42, x0: 2.5, y0: 7.2, tail: 'fork', tailSpan: 2.4,
    dorsal: [{ a: 0.4, b: 0.75, h: 1.3, shape: 'flat' }], anal: [{ a: 0.55, b: 0.85, h: 1.2, shape: 'flat' }],
    colours: { back: ['water.1', 'water.2', 'water.3'], flank: ['silver.2', 'silver.3', 'snow.2'], belly: ['snow.1', 'snow.2', 'snow.3'], fin: ['blossom.2', 'blossom.3', 'blossom.4'] },
    mark: (u, t) => (u > 0.12 && u < 0.34 && t > -0.2 && t < 0.6 ? 'blossom.3' : u > 0.5 && t > -0.12 && t < 0.15 ? 'water.3' : undefined),
  }),
  F('ricestraw_loach', {
    len: 11, depth: 3.4, peak: 0.3, snout: 0.5, ped: 2, y0: 7.2, tail: 'round', tailLen: 2.6, tailSpan: 1.6,
    dorsal: [{ a: 0.48, b: 0.62, h: 1.1, shape: 'sail' }],
    colours: { back: ['straw.0', 'straw.1', 'straw.2'], flank: ['straw.2', 'straw.3', 'straw.4'], belly: ['paper.2', 'paper.3', 'paper.4'], fin: ['straw.1', 'straw.2', 'straw.3'] },
    mark: (u, t) => (u > 0.2 && t > -0.45 && t < -0.1 ? 'wood.3' : u > 0.2 && t > 0.15 && t < 0.45 ? 'earth.3' : undefined),
    post: (c, P) => { const [x, y] = P(0, 0.4); dots(c, 'straw.1', [x - 1, y + 1]); },
  }),
  F('seedling_minnow', {
    len: 7.5, depth: 3, x0: 3.5, y0: 7.6, tail: 'fork', tailLen: 2.5, tailSpan: 1.8,
    dorsal: [{ a: 0.45, b: 0.62, h: 1.1 }],
    colours: { back: ['tea.1', 'tea.2', 'tea.3'], flank: ['tea.3', 'tea.4', 'tea.5'], belly: ['bamboo.3', 'bamboo.4', 'paper.4'], fin: ['tea.2', 'tea.3', 'tea.4'] },
    gill: false,
  }),
  F('bankhopper', {
    len: 11, depth: 4.4, peak: 0.2, snout: 0.35, belly: 0.6, x0: 1.5, y0: 8, tilt: 0.12, tail: 'round', tailSpan: 2.2,
    dorsal: [{ a: 0.42, b: 0.66, h: 3, shape: 'sail' }],
    colours: { back: ['earth.1', 'earth.2', 'earth.3'], flank: ['earth.2', 'earth.3', 'earth.4'], belly: ['paper.1', 'paper.2', 'paper.3'], fin: ['earth.1', 'earth.2', 'earth.3'] },
    mark: (u, t, x, y) => (t < 0.3 && hash(x, y, 14) > 0.75 ? 'earth.1' : undefined),
    eye: false,
    post: (c, P) => {
      // goggle eyes on top
      const [x, y] = P(0.1, -1);
      dots(c, 'earth.3', [x, y], [x + 1, y]);
      dots(c, 'snow.2', [x, y - 1]); dots(c, 'ink.0', [x + 1, y - 1]);
      // propping pectoral fin like an elbow
      const [px, py] = P(0.3, 1);
      dots(c, 'earth.2', [px, py + 1], [px + 1, py + 1], [px - 1, py + 2], [px, py + 2]);
      // blue spots in the sail fin
      dotsOn(c, 'sky.1', [Math.floor(P(0.5, -1)[0]), P(0.5, -1)[1] - 1], [Math.floor(P(0.58, -1)[0]), P(0.58, -1)[1] - 2]);
    },
  }),
];
