/**
 * Wild fish icons — hot-spring oddities, pale cave fish, the Mirror Tarn deeps, the two newts, and the five legends.
 * Legends fill the frame and each carries one emissive accent (petal sparks, ember whiskers, lantern spots,
 * a crown of ice, moonstone eyes).
 */
import type { SpriteSource } from '@/core/art';
import type { PixelCanvas } from '@/art/kit';
import { blob, contactLine, dots, dotsOn, fish, hash, oval, path, pix, wicon, type FishSpec } from './lib';

const F = (id: string, spec: FishSpec, after?: (c: PixelCanvas) => void): SpriteSource => wicon(`item.${id}`, (c) => { fish(c, spec); }, after);

export default [
  // ------------------------------------------------------------------ paddy / pond extras
  F('ricefield_eel', {
    len: 13.5, depth: 2.8, x0: 1, y0: 7, tilt: 0.05, peak: 0.16, snout: 0.6, ped: 1.2, tail: 'eel',
    curve: (u) => 1.3 * Math.sin(u * Math.PI * 1.6) - 0.6,
    dorsal: [{ a: 0.55, b: 1, h: 0.8, shape: 'flat' }], anal: [{ a: 0.65, b: 1, h: 0.7, shape: 'flat' }],
    colours: { back: ['earth.1', 'earth.2', 'moss.2'], flank: ['earth.2', 'earth.3', 'earth.4'], belly: ['straw.2', 'straw.3', 'straw.4'], fin: ['earth.1', 'earth.2', 'earth.3'] },
    gill: false, eye: { u: 0.08, t: -0.3, iris: 'straw.4' },
  }),
  pix('item.mossback_newt', `
    ............c.
    ...........cbd
    .aabaaabbbbcd.
    abwkbabbbbbcd.
    bbbbbccccccd..
    .oooooppppd...
    ..dd....dd....
    .d.d...d.d....
  `, { a: 'moss.4', b: 'moss.3', c: 'moss.2', d: 'moss.1', o: 'autumn.4', p: 'autumn.3', k: 'ink.0', w: 'snow.3' }, {
    y: 5,
    // velvet speckle on the back, and the faint spirit glint that marks a mist-born newt
    post: (c) => { dots(c, 'moss.2', [6, 7], [9, 7]); dots(c, 'spirit.3', [7, 6]); },
  }),

  // ------------------------------------------------------------------ hot springs (warm tones)
  F('kettle_goby', {
    len: 10, depth: 4.6, peak: 0.2, snout: 0.4, belly: 0.6, x0: 2, y0: 7, tail: 'round', tailSpan: 2.2,
    dorsal: [{ a: 0.34, b: 0.5, h: 1.8, shape: 'sail' }, { a: 0.56, b: 0.86, h: 1.5, shape: 'flat' }],
    colours: { back: ['clay.0', 'clay.1', 'clay.2'], flank: ['clay.1', 'clay.2', 'clay.3'], belly: ['paper.2', 'paper.3', 'paper.4'], fin: ['copper.1', 'copper.2', 'copper.3'] },
    mark: (u, t, x, y) => (u > 0.25 && t < 0.3 && hash(x, y, 21) > 0.74 ? 'clay.0' : undefined),
    post: (c, P) => {
      // big pectoral fin spread like a cat by the stove
      const [x, y] = P(0.3, 0.6);
      dots(c, 'copper.3', [x, y], [x + 1, y], [x + 2, y]);
      dots(c, 'copper.2', [x - 1, y + 1], [x, y + 1], [x + 1, y + 1], [x + 2, y + 1], [x + 3, y + 1]);
      dots(c, 'copper.1', [x - 1, y + 2], [x + 1, y + 2], [x + 3, y + 2]);
    },
  }),
  F('steamfin', {
    len: 10, depth: 4.8, peak: 0.38, x0: 1.5, y0: 8.4, tail: 'fork', tailSpan: 2.6,
    dorsal: [{ a: 0.32, b: 0.7, h: 2.6, shape: 'sail' }], anal: [{ a: 0.68, b: 0.88, h: 1.6, shape: 'sail' }],
    colours: { back: ['vermilion.1', 'clay.1', 'clay.2'], flank: ['clay.2', 'clay.3', 'autumn.4'], belly: ['paper.2', 'paper.3', 'paper.4'], fin: ['blossom.2', 'blossom.3', 'blossom.4'] },
  }, (c) => {
    // wisps of steam curling off the sail fin (after the outline: steam has no edge)
    path(c, [[6, 2], [5, 1], [6, 0]], ['mist.2', 'mist.3']);
    path(c, [[10, 2], [11, 1], [10, 0]], ['mist.2', 'mist.3']);
  }),
  F('scaldjaw', {
    len: 11.5, depth: 7, peak: 0.3, snout: 0.4, belly: 0.55, ped: 2.4, x0: 1.5, y0: 7, tail: 'square', tailLen: 2.6, tailSpan: 3,
    dorsal: [{ a: 0.32, b: 0.78, h: 1.6, shape: 'spiny' }], anal: [{ a: 0.72, b: 0.88, h: 1.3 }], pelvic: 0.45,
    colours: { back: ['autumn.0', 'autumn.1', 'autumn.2'], flank: ['autumn.1', 'autumn.2', 'clay.2'], belly: ['clay.2', 'clay.3', 'straw.3'], fin: ['autumn.0', 'autumn.1', 'autumn.2'] },
    mark: (u, t, x, y) => (u > 0.3 && t < 0.3 && hash(x, y, 22) > 0.76 ? 'autumn.0' : undefined),
    eye: { u: 0.14, t: -0.45, iris: 'ember.3' },
    post: (c, P) => {
      // heavy underslung jaw with two teeth
      const [x, y] = P(0, 0.3);
      dots(c, 'autumn.1', [x - 1, y + 1], [x - 1, y + 2], [x, y + 2], [x + 1, y + 2]);
      dots(c, 'paper.4', [x - 1, y], [x + 1, y + 1]);
      dots(c, 'autumn.0', [x, y], [x, y + 1]);
    },
  }),
  F('bathhouse_pearlfin', {
    len: 9.5, depth: 5.4, peak: 0.4, x0: 1.5, y0: 7, tail: 'veil', tailLen: 4, tailSpan: 3.4,
    dorsal: [{ a: 0.35, b: 0.8, h: 2.2, shape: 'sail' }], anal: [{ a: 0.6, b: 0.9, h: 1.8, shape: 'sail' }],
    colours: { back: ['blossom.3', 'blossom.4', 'blossom.5'], flank: ['paper.3', 'paper.4', 'snow.3'], belly: ['snow.1', 'snow.2', 'snow.3'], fin: ['blossom.3', 'blossom.4', 'snow.2'] },
    mark: (u, t, x, y) => (u > 0.3 && t < 0.5 && (x + y) % 3 === 0 ? (hash(x, y, 23) > 0.5 ? 'sky.3' : 'blossom.4') : undefined),
    eye: { iris: 'blossom.3' },
  }),

  // ------------------------------------------------------------------ cave (pale, faint spirit glow)
  F('dripblind_fry', {
    len: 8.5, depth: 3.6, peak: 0.3, snout: 0.5, x0: 3, y0: 7.6, tail: 'round', tailLen: 2.6, tailSpan: 1.8,
    dorsal: [{ a: 0.5, b: 0.7, h: 1.1, shape: 'sail' }],
    colours: { back: ['blossom.3', 'blossom.4', 'skin1.3'], flank: ['skin1.2', 'skin1.3', 'blossom.5'], belly: ['blossom.4', 'blossom.5', 'snow.3'], fin: ['blossom.3', 'blossom.4', 'blossom.5'] },
    eye: false, gill: 0.28,
    mark: (u, t) => (u > 0.42 && u < 0.6 && t > 0.1 && t < 0.6 ? 'blossom.2' : undefined),
    post: (c, P) => { const [x, y] = P(0.12, -0.2); dots(c, 'skin1.2', [x, y]); dots(c, 'mist.3', [x, y - 1]); },
  }),
  F('lampmoss_loach', {
    len: 11, depth: 3.4, peak: 0.3, snout: 0.5, ped: 2, y0: 7.6, tail: 'round', tailLen: 2.6, tailSpan: 1.7,
    colours: { back: ['mist.0', 'mist.1', 'mist.2'], flank: ['mist.1', 'mist.2', 'mist.3'], belly: ['snow.1', 'snow.2', 'snow.3'], fin: ['mist.0', 'mist.1', 'mist.2'] },
    eye: { iris: 'mist.3' },
    mark: (u, t, x) => (u > 0.2 && t < -0.35 ? (x % 2 ? 'spirit.2' : 'spirit.1') : undefined),
    post: (c, _P, g) => {
      // fuzzy glow-moss tufts standing up along the spine
      for (let x = 5; x < 13; x += 2) {
        const u = (x + 0.5 - 1.5) / 11, y = Math.floor(g.cy(u) - g.top(u) - 0.5);
        c.set(x, y, x % 4 === 1 ? 'spirit.3' : 'spirit.2');
      }
    },
  }),
  F('echo_carp', {
    len: 10.5, depth: 6.6, peak: 0.4, snout: 0.6, ped: 2.2, y0: 7.2, tail: 'fork', tailLen: 3, tailSpan: 2.8,
    dorsal: [{ a: 0.36, b: 0.82, h: 1.4, shape: 'flat' }], anal: [{ a: 0.76, b: 0.9, h: 1.2 }], pelvic: 0.5,
    colours: { back: ['stone.3', 'stone.4', 'mist.1'], flank: ['mist.0', 'mist.1', 'mist.2'], belly: ['mist.2', 'mist.3', 'mist.4'], fin: ['stone.3', 'stone.4', 'mist.2'] },
    eye: { iris: 'mist.3', pupil: 'stone.2', glint: 'mist.4' },
    mark: (u, t, x) => (u > 0.3 && u < 0.95 && t > -0.12 && t < 0.12 && x % 2 === 0 ? 'spirit.1' : undefined),
    post: (c, P) => {
      // the little hollow click: two echo arcs in front of its mouth
      const [x, y] = P(0, 0);
      dots(c, 'spirit.1', [x - 1, y - 2], [x - 2, y - 1], [x - 2, y]);
    },
  }),
  pix('item.lantern_newt', `
    .aab..........
    abkbaaaabbb...
    abbbbbbbbbbbc.
    .byggybbbbcccd
    ..cyyccccd..dd
    ..dd...dd....d
    .d.d..d.d.....
  `, { a: 'paper.4', b: 'paper.3', c: 'paper.2', d: 'paper.1', k: 'ink.0', y: 'amber.2', g: 'amber.4' }, { y: 5 }),
  F('needle_eel', {
    len: 14, depth: 2.2, x0: 0.6, y0: 4.6, tilt: 0.42, peak: 0.12, snout: 1.6, ped: 1, tail: 'eel',
    curve: (u) => -1.8 * Math.sin(u * Math.PI * 2),
    dorsal: [{ a: 0.5, b: 1, h: 0.7, shape: 'flat' }],
    colours: { back: ['slate.2', 'slate.3', 'slate.4'], flank: ['slate.3', 'mist.0', 'mist.1'], belly: ['mist.1', 'mist.2', 'mist.3'], fin: ['slate.2', 'slate.3', 'slate.4'] },
    gill: false, eye: { u: 0.08, t: 0, iris: 'mist.3' },
  }),
  F('mistglass_minnow', {
    len: 9.5, depth: 4.4, x0: 2.5, y0: 7.2, tail: 'fork', tailSpan: 2.4,
    dorsal: [{ a: 0.42, b: 0.6, h: 1.5 }], anal: [{ a: 0.7, b: 0.85, h: 1 }],
    colours: { back: ['spirit.1', 'mist.2', 'snow.1'], flank: ['snow.1', 'snow.2', 'snow.3'], belly: ['snow.1', 'snow.2', 'snow.3'], fin: ['mist.1', 'spirit.2', 'snow.2'], bands: [-0.55, 0.6] },
    gill: false, eye: { iris: 'spirit.3' },
    mark: (u, t, x) => (u > 0.3 && Math.abs(t + 0.05) < 0.14 ? 'mist.0' : u > 0.35 && Math.abs(t - 0.4) < 0.22 && x % 2 === 0 ? 'mist.1' : undefined),
    post: (c, P) => { const [x, y] = P(0.3, 0.35); dots(c, 'amber.3', [x, y]); dots(c, 'amber.4', [x, y - 1]); },
  }),

  // ------------------------------------------------------------------ Mirror Tarn deeps
  F('tarn_sleeper', {
    len: 12, depth: 6.4, peak: 0.36, snout: 1.25, belly: 0.45, ped: 1.8, x0: 0.6, y0: 7, tilt: 0.2, tail: 'fork', tailLen: 3, tailSpan: 2.8,
    dorsal: [{ a: 0.8, b: 0.92, h: 1.3 }], anal: [{ a: 0.8, b: 0.92, h: 1.1 }], pelvic: 0.55,
    colours: { back: ['slate.0', 'slate.1', 'slate.2'], flank: ['slate.1', 'slate.2', 'stone.3'], belly: ['stone.3', 'stone.4', 'paper.2'], fin: ['slate.0', 'slate.1', 'slate.2'] },
    gill: 0.26, eye: { u: 0.15, t: -0.1, iris: 'stone.4' },
    mark: (u, t, x) => {
      // three rows of bony scutes
      if (u < 0.28) return;
      for (const row of [-0.78, -0.05, 0.62]) if (Math.abs(t - row) < 0.17) return x % 2 === 0 ? 'stone.4' : 'slate.0';
    },
    post: (c) => {
      // crust of tiny freshwater mussels on the back
      dotsOn(c, 'indigo.1', [6, 4], [9, 5], [7, 5]);
      dotsOn(c, 'indigo.3', [6, 3], [9, 4]);
      // barbels under the long snout
      dots(c, 'stone.3', [2, 9], [3, 9]);
    },
  }),
  F('lampjaw', {
    len: 10, depth: 7, peak: 0.3, snout: 0.35, belly: 0.55, ped: 2, x0: 4, y0: 8.6, tilt: 0.18, tail: 'round', tailLen: 2.4, tailSpan: 2.4,
    dorsal: [{ a: 0.5, b: 0.8, h: 1.2, shape: 'flat' }], anal: [{ a: 0.65, b: 0.88, h: 1.2, shape: 'flat' }],
    colours: { back: ['deep.0', 'deep.1', 'deep.2'], flank: ['deep.1', 'deep.2', 'indigo.2'], belly: ['indigo.2', 'indigo.3', 'indigo.4'], fin: ['deep.0', 'deep.1', 'deep.2'] },
    gill: 0.34, eye: { u: 0.2, t: -0.5, iris: 'spirit.1' },
    post: (c, P) => {
      // gaping jaw with needle teeth
      const [x, y] = P(0, 0.1);
      dots(c, 'ink.0', [x, y], [x + 1, y], [x + 2, y], [x, y + 1], [x + 1, y + 1]);
      dots(c, 'snow.2', [x, y - 1], [x + 2, y + 1], [x + 1, y + 2]);
      // lure: a stalk from the brow with a hanging bead of light
      const [bx, by] = P(0.15, -1);
      dots(c, 'indigo.3', [bx, by - 1], [bx, by - 2], [bx - 1, by - 3], [bx - 2, by - 3], [bx - 3, by - 2]);
      dots(c, 'amber.4', [bx - 3, by - 1]); dots(c, 'amber.3', [bx - 4, by - 1], [bx - 3, by]); dots(c, 'amber.2', [bx - 4, by]);
    },
  }),

  // ------------------------------------------------------------------ legends
  F('old_petalback', {
    len: 11, depth: 8, peak: 0.42, snout: 0.6, ped: 2.4, x0: 1, y0: 8, tilt: 0.18, tail: 'veil', tailLen: 4, tailSpan: 4,
    dorsal: [{ a: 0.28, b: 0.85, h: 2.6, shape: 'sail' }], anal: [{ a: 0.72, b: 0.92, h: 2, shape: 'sail' }], pelvic: 0.48,
    colours: { back: ['blossom.2', 'blossom.3', 'blossom.4'], flank: ['blossom.4', 'blossom.5', 'snow.3'], belly: ['paper.3', 'paper.4', 'snow.3'], fin: ['blossom.1', 'blossom.2', 'blossom.4'], dorsal: ['blossom.2', 'blossom.3', 'blossom.5'] },
    eye: { iris: 'straw.4', size: 2 },
    mark: (u, t, x, y) => {
      // petals lying across the back and flank: little two-tone ovals in a loose lattice
      if (u < 0.3 || t > 0.5) return;
      const k = (x + 2 * (y % 3)) % 4;
      if (y % 3 === 0 && k === 0) return 'snow.3';
      if (y % 3 === 0 && k === 1) return 'blossom.5';
      if (y % 3 === 1 && k === 1) return 'blossom.2';
    },
    post: (c, P) => {
      // long barbels and spirit sparks on the fin tips
      const [x, y] = P(0, 0.3);
      dots(c, 'blossom.2', [x - 1, y + 1], [x - 1, y + 2], [x, y + 3]);
      dots(c, 'spirit.3', [6, 1], [15, 6], [14, 13]);
      dots(c, 'spirit.2', [9, 1]);
    },
  }),
  F('emberwhisker', {
    len: 11.5, depth: 7, peak: 0.2, snout: 0.35, belly: 0.55, ped: 2.4, x0: 3, y0: 7.8, tilt: 0.14, tail: 'round', tailLen: 2.4, tailSpan: 2.8,
    dorsal: [{ a: 0.3, b: 0.42, h: 2 }, { a: 0.76, b: 0.86, h: 1, shape: 'sail' }], anal: [{ a: 0.6, b: 0.98, h: 1.4, shape: 'flat' }],
    colours: { back: ['ink.0', 'ink.1', 'ink.2'], flank: ['ink.1', 'ink.2', 'plum.1'], belly: ['plum.1', 'wood.2', 'wood.3'], fin: ['ink.0', 'ink.1', 'ink.2'] },
    eye: { u: 0.12, t: -0.35, iris: 'ember.3' },
    mark: (u, t, x, y) => (u > 0.45 && u < 0.85 && Math.abs((x - y) - 2) < 0.6 && t < 0.2 ? 'stone.2' : undefined),
    post: (c, P) => {
      const [x, y] = P(0, -0.1);
      // glowing whiskers: one arcs up over the head, one sweeps low and back, two short chin barbels
      dots(c, 'ember.2', [x - 1, y], [x - 2, y - 1], [x - 2, y - 2], [x - 2, y - 3], [x - 1, y - 4], [x, y - 5]);
      dots(c, 'ember.3', [x + 1, y - 5]);
      dots(c, 'ember.1', [x - 1, y + 1], [x - 2, y + 2], [x - 2, y + 3], [x - 1, y + 4], [x, y + 5]);
      dots(c, 'ember.3', [x + 1, y + 5]);
      dots(c, 'ember.1', [x + 1, y + 3], [x + 2, y + 4]);
      dots(c, 'firefly.2', [x - 2, y - 6 < 0 ? 0 : y - 6]);
    },
  }),
  F('lanternfall_king', {
    len: 11.5, depth: 7, peak: 0.36, snout: 0.9, ped: 2.2, x0: 1, y0: 7.4, tilt: 0.2, tail: 'square', tailLen: 3, tailSpan: 3.4,
    dorsal: [{ a: 0.3, b: 0.56, h: 2.6, shape: 'sail' }, { a: 0.82, b: 0.9, h: 1.2 }], anal: [{ a: 0.7, b: 0.86, h: 1.8 }], pelvic: 0.5,
    colours: { back: ['vermilion.0', 'vermilion.1', 'vermilion.2'], flank: ['vermilion.1', 'vermilion.2', 'vermilion.3'], belly: ['straw.2', 'straw.3', 'straw.4'], fin: ['vermilion.0', 'vermilion.1', 'vermilion.3'], bands: [-0.45, 0.35] },
    eye: { iris: 'straw.4', size: 2, t: -0.2 },
    mark: (u, t, x, y) => (u > 0.3 && t > -0.75 && t < 0.25 && (x + (y % 4 === 0 ? 2 : 0)) % 4 === 0 && y % 2 === 0 ? 'amber.3' : undefined),
    post: (c, P) => {
      // hooked spawning jaw (kype)
      const [x, y] = P(0, 0.4);
      dots(c, 'vermilion.1', [x, y + 1], [x - 1, y], [x - 1, y - 1]);
      dots(c, 'paper.4', [x + 1, y]);
      // white leading edges on the lower fins, a glowing ember edge on the dorsal
      dotsOn(c, 'amber.4', [6, 2], [7, 2]);
      dotsOn(c, 'amber.3', [8, 3]);
    },
  }),
  F('frostcrown', {
    len: 12.5, depth: 5, peak: 0.55, snout: 1.25, x0: 0.8, y0: 8.4, tilt: 0.14, tail: 'deepfork', tailLen: 2.8, tailSpan: 2.8,
    dorsal: [{ a: 0.76, b: 0.92, h: 1.8, shape: 'sail' }], anal: [{ a: 0.78, b: 0.92, h: 1.4 }], pelvic: 0.56,
    colours: { back: ['slate.1', 'slate.2', 'slate.3'], flank: ['silver.1', 'silver.2', 'silver.3'], belly: ['snow.1', 'snow.2', 'snow.3'], fin: ['silver.0', 'silver.1', 'snow.2'] },
    gill: 0.3, eye: { u: 0.2, t: -0.35, iris: 'spirit.2' },
    mark: (u, t, x, y) => {
      // three pale owl-talon scratches
      if (u > 0.42 && u < 0.72 && t > -0.7 && t < 0.4) for (const k of [0, 2, 4]) if (x - (16 - y) === k - 6) return 'snow.3';
    },
    post: (c, P) => {
      // a crest of ice spines over the head, tipped with spirit light
      for (const [u, h, lean] of [[0.14, 3, -1], [0.3, 4, 0], [0.46, 3, 1]] as const) {
        const [x, y] = P(u, -1);
        for (let k = 1; k < h; k++) c.set(x + (k === h - 1 ? lean : 0), y - k, k === 1 ? 'snow.1' : 'snow.3');
        c.set(x + lean, y - h, 'spirit.3');
      }
    },
  }),
  wicon('item.deepmother', (c) => {
    // an ancient eel coiled on herself: a heavy slate ring, the old head crossing over it, the tail trailing out
    const ring = oval(8.8, 8.8, 6, 5.4).subtract(oval(8.8, 8.8, 2.6, 2.2));
    blob(c, ring, ['slate.0', 'slate.1', 'slate.2', 'slate.3', 'stone.4']);
    // soft-finned outer edge with a spirit glimmer on the far side
    ring.edge().each((x, y) => { if (x + y > 20 && (x + y) % 2 === 0) c.set(x, y, 'indigo.1'); });
    // pale belly along the inside of the coil shows the body is a tube
    oval(8.8, 8.8, 3.6, 3.2).subtract(oval(8.8, 8.8, 2.6, 2.2)).each((x, y) => { if (ring.has(x, y)) c.set(x, y, y > 8 ? 'stone.3' : 'stone.4'); });
    dots(c, 'spirit.2', [14, 9], [12, 13]); dots(c, 'spirit.3', [9, 2]);
    // river-polished scars
    path(c, [[10, 4], [11, 5]], 'stone.4'); path(c, [[13, 7], [13, 8]], 'stone.4'); path(c, [[6, 12], [7, 13]], 'stone.3');
    // tail tip slipping out under the coil
    path(c, [[12, 13], [13, 14], [14, 14]], 'slate.1');
    // the head crosses over the coil at the upper left
    const head = oval(4.6, 5, 3.4, 2.6, -0.45);
    blob(c, head, ['slate.0', 'slate.1', 'slate.2', 'slate.3', 'stone.4']);
    contactLine(c, ring, head, -1);
    dots(c, 'slate.0', [2, 6], [3, 7]);
    // clouded moonstone eye
    dots(c, 'moonsteel.3', [4, 4], [5, 4]); dots(c, 'moonsteel.2', [5, 5]); dots(c, 'spirit.3', [4, 4]);
  }),
];

