/**
 * Decor plants (non-interactive, scattered by map makers). Bottom-centre anchor. Plants drawn with grass/moss/bamboo
 * are `seasonal` (the season rows recolour them); flowers get `@autumn` (seed heads) and `@winter` (dry stalks).
 * (`decor.fern` lives in src/art/flora.) `meta.sway` = default wind sway in px at the top. Flat ground patches carry `meta.layer: 'detail'` as a hint.
 */
import { Mask, PixelCanvas, asciiSprite, hash3, outline, rng, sprite, type Ink } from '@/art/kit';
import type { SpriteSource } from '@/core/art';

const G = { a: 'grass.1', b: 'grass.2', c: 'grass.3', d: 'grass.4', e: 'grass.5' } as const;

// ---------------------------------------------------------------------------------------------- tufts

const tufts: SpriteSource[] = [
  asciiSprite({
    id: 'decor.tuft.a', meta: { seasonal: true, sway: 0.6, shadow: 'none' }, legend: G,
    rows: `
      ...e....e...
      ..d.d..dd...
      .d..dd.d..e.
      ..dcd.cdd.d.
      .dccdccdcd..
      ..bcbccbcb..
      ...abbabb...
    `,
  }),
  asciiSprite({
    id: 'decor.tuft.b', meta: { seasonal: true, sway: 0.5, shadow: 'none' }, legend: G,
    rows: `
      .e.......d......
      ..d..d..dd...e..
      .dd.d.d.d.d.d...
      d.cdcd.cdcdd.d..
      .bcbccbcbccbcd..
      ..abbaabbabba...
    `,
  }),
  asciiSprite({
    id: 'decor.tuft.c', meta: { seasonal: true, sway: 0.4, shadow: 'none' }, legend: G,
    rows: `
      ..e....
      .dd.d..
      d.cd.d.
      .bcbcd.
      ..abb..
    `,
  }),
];

// ---------------------------------------------------------------------------------------------- procedural blades

/** A blade from (x0, base) curving to height h with lean; tones from root to tip. */
function blade(c: PixelCanvas, x0: number, base: number, h: number, lean: number, inks: Ink[], tipInk?: Ink): void {
  for (let k = 0; k < h; k++) {
    const t = k / Math.max(1, h - 1);
    const x = Math.round(x0 + lean * t * t * h * 0.5), y = base - k;
    const ink = k === h - 1 && tipInk ? tipInk : inks[Math.min(inks.length - 1, Math.floor(t * inks.length))];
    c.set(x, y, ink);
  }
}

type DrySeason = 'base' | 'autumn' | 'winter';

/** Tall meadow grass clump with a few seed plumes. */
function tallGrass(c: PixelCanvas, s: DrySeason): void {
  const R = rng('tall-grass');
  const W = c.w, base = c.h - 1;
  const back = s === 'winter' ? ['wood.1', 'earth.2'] : ['grass.1', 'grass.2'];
  const front = s === 'winter' ? ['wood.2', 'earth.3', 'earth.4'] : ['grass.2', 'grass.3', 'grass.4'];
  for (let i = 0; i < 7; i++) blade(c, 3 + R.int(0, W - 7), base, R.int(9, 14), R.range(-1.2, 1.2), back);
  for (let i = 0; i < 9; i++) {
    const x = 2 + R.int(0, W - 5), h = R.int(7, 13), lean = R.range(-1.4, 1.4);
    blade(c, x, base, h, lean, front, s === 'winter' ? 'paper.1' : 'grass.5');
  }
  // seed plumes on two stems
  for (const [x, h] of [[5, 15], [10, 13]] as const) {
    blade(c, x, base, h, 0.4, s === 'winter' ? ['wood.2', 'earth.3'] : ['grass.2', 'grass.3']);
    const tx = Math.round(x + 0.4 * h * 0.5), ty = base - h;
    if (s === 'winter') { c.set(tx, ty, 'earth.3'); c.set(tx, ty - 1, 'snow.3'); c.set(tx + 1, ty, 'snow.1'); }
    else { c.set(tx, ty, 'straw.3'); c.set(tx + 1, ty, 'straw.2'); c.set(tx, ty - 1, 'straw.4'); c.set(tx + 1, ty + 1, 'straw.2'); }
  }
  for (let x = 2; x < W - 2; x++) if (c.get(x, base)) c.set(x, base, s === 'winter' ? 'wood.1' : 'grass.1');
  if (s === 'winter') for (let x = 3; x < W - 3; x++) if (hash3(x, 0, 3) < 0.6) c.set(x, base, x % 3 ? 'snow.2' : 'snow.1');
}

// ---------------------------------------------------------------------------------------------- flowers

const PETALS: Record<string, [Ink, Ink, Ink, Ink]> = {
  // light, mid, shade, centre
  pink: ['blossom.4', 'blossom.3', 'blossom.1', 'straw.3'],
  yellow: ['straw.4', 'straw.3', 'straw.1', 'earth.3'],
  white: ['mist.4', 'mist.3', 'mist.1', 'straw.3'],
  violet: ['plum.4', 'plum.3', 'plum.1', 'straw.4'],
  blue: ['sky.2', 'sky.1', 'sky.0', 'mist.4'],
};

/** A small clump of wildflowers: leafy base, 4-5 stems, five-petal heads (plus shape) lit from the upper left. */
function wildflowers(c: PixelCanvas, colour: string, s: DrySeason): void {
  const [li, mi, sh, ce] = PETALS[colour];
  const base = c.h - 1;
  const R = rng(`wf-${colour}`);
  const stems: Array<[number, number, number]> = [[4, 7, -0.6], [7, 10, 0.1], [10, 8, 0.5], [12, 5, 0.9], [6, 5, -0.2]];
  const stemInk = s === 'winter' ? ['wood.1', 'straw.1'] : ['grass.1', 'grass.2', 'grass.3'];
  // leafy base rosette
  if (s !== 'winter') for (const [x, y, k] of [[3, 0, 'b'], [4, 1, 'c'], [5, 0, 'c'], [6, 1, 'd'], [9, 1, 'c'], [10, 0, 'b'], [11, 1, 'd'], [12, 0, 'c'], [7, 0, 'b'], [8, 0, 'a']] as const) c.set(x, base - y, G[k]);
  for (const [x, h, lean] of stems) {
    blade(c, x, base, h, lean, stemInk);
    const hx = Math.round(x + lean * h * 0.5), hy = base - h;
    if (s === 'base') {
      c.set(hx, hy - 1, li); c.set(hx - 1, hy, li); c.set(hx + 1, hy, mi); c.set(hx, hy + 1, sh); c.set(hx, hy, ce);
    } else if (s === 'autumn') {
      c.set(hx, hy, 'straw.2'); c.set(hx, hy - 1, 'straw.3'); c.set(hx + 1, hy, 'earth.2');
    } else {
      c.set(hx, hy, 'wood.2'); c.set(hx, hy - 1, 'snow.3'); c.set(hx - 1, hy - 1, 'snow.2');
    }
    // a leaf pair on the taller stems
    if (h >= 7 && s !== 'winter') { c.set(Math.round(x + lean) - 1, base - 3, 'grass.3'); c.set(Math.round(x + lean) + 1, base - 4, 'grass.4'); }
  }
  void R;
}

function dandelions(c: PixelCanvas, s: DrySeason): void {
  const base = c.h - 1;
  // jagged basal rosette
  if (s !== 'winter') {
    const ros = ['..d.d.d.d..', '.dcdcdcdcd.', 'bcbcbcbcbcb', '.bab.aba.b.'];
    ros.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') c.set(2 + i, base - 3 + j, G[ch as keyof typeof G]); }));
  }
  const stem = s === 'winter' ? ['wood.1'] : ['grass.2', 'grass.3'];
  // two flowers and one seed clock
  for (const [x, h] of [[4, 6], [9, 5]] as const) {
    blade(c, x, base - 2, h, 0, stem);
    const y = base - 2 - h;
    if (s === 'base') { c.set(x - 1, y, 'straw.3'); c.set(x, y, 'straw.4'); c.set(x + 1, y, 'straw.3'); c.set(x, y - 1, 'straw.4'); c.set(x, y + 1, 'straw.1'); c.set(x - 1, y - 1, 'straw.3'); c.set(x + 1, y + 1, 'straw.2'); }
    else c.set(x, y, s === 'winter' ? 'wood.2' : 'straw.1');
  }
  blade(c, 7, base - 2, 9, 0.3, stem);
  if (s !== 'winter') {
    const x = 8, y = base - 12;
    for (const [dx, dy, k] of [[0, -2, 'mist.4'], [-1, -1, 'mist.4'], [0, -1, 'mist.3'], [1, -1, 'mist.3'], [-2, 0, 'mist.3'], [-1, 0, 'mist.2'], [0, 0, 'straw.1'], [1, 0, 'mist.2'], [2, 0, 'mist.1'], [-1, 1, 'mist.2'], [0, 1, 'mist.1'], [1, 1, 'mist.1'], [0, 2, 'mist.0']] as const) c.set(x + dx, y + dy, k);
  }
}

// ---------------------------------------------------------------------------------------------- water-edge plants

/** Reeds: tall bamboo-ramp blades with two seed tassels. */
function reeds(c: PixelCanvas): void {
  const R = rng('reeds');
  const base = c.h - 1, W = c.w;
  for (let i = 0; i < 6; i++) blade(c, 3 + R.int(0, W - 7), base, R.int(12, 18), R.range(-1, 1), ['bamboo.0', 'bamboo.1']);
  for (let i = 0; i < 7; i++) blade(c, 2 + R.int(0, W - 5), base, R.int(9, 16), R.range(-1.6, 1.6), ['bamboo.1', 'bamboo.2', 'bamboo.3'], 'bamboo.4');
  for (const [x, h, l] of [[5, 20, -0.5], [9, 18, 0.7]] as const) {
    blade(c, x, base, h, l, ['bamboo.1', 'bamboo.2']);
    const tx = Math.round(x + l * h * 0.5), ty = base - h;
    c.set(tx, ty, 'straw.3'); c.set(tx, ty + 1, 'straw.2'); c.set(tx - 1, ty + 1, 'straw.3'); c.set(tx, ty + 2, 'straw.1'); c.set(tx + 1, ty + 2, 'straw.2');
  }
  for (let x = 3; x < W - 3; x++) if (c.get(x, base)) c.set(x, base, 'bamboo.0');
}

/** Cattails: strap leaves and velvety brown heads on stiff stems. */
function cattails(c: PixelCanvas): void {
  const R = rng('cattails');
  const base = c.h - 1, W = c.w;
  for (let i = 0; i < 8; i++) blade(c, 2 + R.int(0, W - 5), base, R.int(8, 15), R.range(-2, 2), ['bamboo.0', 'bamboo.1', 'bamboo.2'], 'bamboo.3');
  for (const [x, h] of [[5, 21], [8, 17], [11, 19]] as const) {
    c.vline(x, base - h + 6, base, 'bamboo.1');
    // head: 2x6 brown velvet with a lit left edge and a spike above
    for (let k = 0; k < 6; k++) { c.set(x, base - h + 1 + k, k < 2 ? 'wood.3' : 'wood.2'); c.set(x + 1, base - h + 1 + k, k < 1 ? 'wood.2' : 'wood.1'); }
    c.set(x, base - h, 'bamboo.2'); c.set(x, base - h - 1, 'bamboo.3');
  }
  outline(c, { mask: Mask.rect(W, c.h, 0, 0, W, 10) });
}

// ---------------------------------------------------------------------------------------------- flat patches

const clover = asciiSprite({
  id: 'decor.clover', meta: { seasonal: true, shadow: 'none', layer: 'detail' },
  legend: { ...G, w: 'mist.4', p: 'blossom.4', q: 'mist.2' },
  rows: `
    .....wp...........
    ..e..qw...e..d....
    .ddd..b..dde.ddd..
    ..bd.d.e..bd..bdd.
    .e.bdddd.d.b...b..
    dddd.bd.ddd..ee...
    .bb...b..bb.ddd...
    ..b......b...b....
  `,
});

const mossPatch = sprite({
  id: 'decor.moss_patch', w: 18, h: 9, meta: { seasonal: true, shadow: 'none', layer: 'detail' },
  draw: (c) => {
    // several small cushions, each lit on its upper-left and dark on its lower-right
    const cushions: Array<[number, number, number, number]> = [[5, 5, 3.4, 2.6], [10, 4, 3.2, 2.4], [13.5, 6, 2.8, 2.2], [8, 6.6, 3, 2], [3, 7, 2.2, 1.6]];
    for (const [cx, cy, rx, ry] of cushions) {
      const m = new Mask(18, 9).addEllipse(cx, cy, rx, ry);
      m.each((x, y) => {
        const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry;
        c.set(x, y, u + v < -0.7 ? 'moss.4' : u + v < 0.2 ? 'moss.3' : u + v < 0.9 ? 'moss.2' : 'moss.1');
      });
      c.set(Math.round(cx - rx * 0.4), Math.round(cy - ry * 0.5), 'moss.5');
    }
  },
});

// ---------------------------------------------------------------------------------------------- export

const seasonalFlowers = (id: string, w: number, h: number, draw: (c: PixelCanvas, s: DrySeason) => void, sway: number): SpriteSource[] =>
  (['base', 'autumn', 'winter'] as const).map((s) => sprite({
    id: s === 'base' ? id : `${id}@${s}`, w, h, meta: { seasonal: true, sway, shadow: 'none' }, draw: (c) => draw(c, s),
  }));

export default [
  ...tufts,
  ...seasonalFlowers('decor.tall_grass', 16, 18, tallGrass, 1.4).filter((s) => !s.id.endsWith('@autumn')),
  ...Object.keys(PETALS).flatMap((k) => seasonalFlowers(`decor.wildflowers.${k}`, 16, 13, (c, s) => wildflowers(c, k, s), 0.9)),
  ...seasonalFlowers('decor.dandelions', 14, 15, dandelions, 0.8),
  clover,
  mossPatch,
  sprite({ id: 'decor.reeds', w: 16, h: 22, meta: { seasonal: true, sway: 1.6, shadow: 'none' }, draw: reeds }),
  sprite({ id: 'decor.cattails', w: 16, h: 24, meta: { seasonal: true, sway: 1.2, shadow: 'none' }, draw: cattails }),
];
