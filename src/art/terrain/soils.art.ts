/**
 * Outdoor soils: mud, sand, gravel, snow (dual-grid, frame = variant*16 + corner mask).
 * Dense textures (gravel) share ONE wrapped base across variants so neighbouring variants never cut a pebble;
 * variants only add accents kept 3 px from the tile border.
 */
import { PixelCanvas, hash3, rng, type Ink } from '@/art/kit';
import { T, dryStone, richTileset, stampAt, type DecoCtx } from './shared';

const place = (c: PixelCanvas, R: ReturnType<typeof rng>, rows: readonly string[], legend: Record<string, Ink>, m = 3): boolean => {
  for (let t = 0; t < 12; t++) if (stampAt(c, R.int(m, T - m - rows[0].length), R.int(m, T - m - rows.length), rows, legend, m)) return true;
  return false;
};

// ---------------------------------------------------------------------------------------------- mud

const MUD_INK: Record<string, Ink> = { a: 'earth.0', b: 'earth.1', c: 'earth.2', d: 'earth.3', w: 'water.1', W: 'water.2', s: 'sky.1', g: 'grass.2' };
const PUDDLES = [
  ['..bbbbb..', '.bwwwWWd.', 'bwwWWsWdd', '.dbwWWdd.', '...dddd..'],
  ['.bbbbb...', 'bwwWWWbb.', '.dwWWsWWd', '..ddddd..'],
];
/** Wet ruts / sheen: lit streaks catch the sky. */
const SHEEN = [['dd.', '.dd'], ['.dd', 'dd.'], ['ddd']];
const PRINTS = [['b.', 'bb', '..', '.b', 'bb']];

function mudFill(c: PixelCanvas, v: number): void {
  c.rect(0, 0, T, T, 'earth.2');
  // soft darker wet patches (shared wrapped noise so variants join)
  const R = rng(`mud-${v}`);
  // a darker wet hollow in some variants (kept off the border so tiles never show a grid)
  if (v % 2 === 0) place(c, R, ['.aaaa..', 'aaaaaaa', '.aaaaa.', '..aa...'], { a: 'earth.1' });
  const recipe = [['puddle'], ['sheen', 'sheen'], ['sheen'], ['prints', 'sheen'], ['sheen'], []][v % 6];
  for (const r of recipe) {
    if (r === 'puddle') place(c, R, R.pick(PUDDLES), MUD_INK);
    else if (r === 'sheen') place(c, R, R.pick(SHEEN), MUD_INK, 2);
    else place(c, R, PRINTS[0], MUD_INK);
  }
}

// ---------------------------------------------------------------------------------------------- sand

const SAND_INK: Record<string, Ink> = { r: 'paper.1', R: 'earth.4', l: 'paper.3', s: 'mist.4', S: 'blossom.3', p: 'stone.3', k: 'stone.1' };
const RIPPLES = [['rr...', '..rrr'], ['..rr', 'rr..'], ['rrr..', '...rr', '.....', '.rrr.']];
const SAND_BITS = [['s', 'S'], ['ps', 'kk'], ['lR']];

function sandFill(c: PixelCanvas, v: number): void {
  c.rect(0, 0, T, T, 'paper.2');
  // wind ripples: a shared wrapped wave so long ripples flow across tiles
  for (let x = 0; x < T; x++) {
    const y0 = Math.round(4 + Math.sin((x / T) * Math.PI * 2) * 1.5);
    if ((x + 3) % 7 < 4) c.set(x, y0, 'paper.1');
    const y1 = Math.round(12 + Math.sin((x / T) * Math.PI * 2 + 2) * 1.2);
    if ((x + 1) % 6 < 3) c.set(x, y1, 'paper.1');
  }
  const R = rng(`sand-${v}`);
  const recipe = [['grain'], ['ripple', 'bit'], ['grain', 'grain'], ['bit'], []][v % 5];
  for (const r of recipe) {
    if (r === 'ripple') place(c, R, R.pick(RIPPLES), SAND_INK);
    else if (r === 'bit') place(c, R, R.pick(SAND_BITS), SAND_INK);
    else place(c, R, ['lR'], SAND_INK);
  }
}

// ---------------------------------------------------------------------------------------------- gravel

function gravelBase(c: PixelCanvas): void {
  dryStone(c, {
    w: T, h: T, px: T, py: T, size: 2.7, aspect: 0.85, seed: 77, gap: 'stone.2', gapW: 0.7,
    steps: ['stone.2', 'stone.3', 'stone.3', 'stone.4'],
    tint: (x, y, i) => {
      const k = Math.floor(hash3(i.id, 1, 78) * 11);
      if (k === 0) return i.step >= 2 ? 'paper.1' : 'stone.3';
      if (k === 1) return i.step >= 2 ? 'slate.4' : 'slate.3';
      return undefined;
    },
  });
}
const GRAVEL_INK: Record<string, Ink> = { a: 'stone.5', b: 'stone.4', c: 'stone.3', k: 'stone.1', g: 'grass.3', G: 'grass.4', e: 'earth.2' };
const GRAVEL_BITS = [['.ab.', 'abbc', '.ckk'], ['G.G', '.g.'], ['ee.', '.ee'], ['ab', 'ck']];

function gravelFill(c: PixelCanvas, v: number): void {
  gravelBase(c);
  const R = rng(`gravel-${v}`);
  const recipe = [[], [0], [1], [2], [3, 1], []][v % 6];
  for (const k of recipe) place(c, R, GRAVEL_BITS[k], GRAVEL_INK);
}

/** Loose stones spill a little beyond the gravel edge. */
function gravelDeco(c: PixelCanvas, { I, h }: DecoCtx): void {
  for (let y = 0; y < T - 1; y++)
    for (let x = 0; x < T - 1; x++) {
      if (I(x, y) || I(x + 1, y)) continue;
      const near = I(x - 1, y) || I(x + 2, y) || I(x, y - 1) || I(x, y + 1) || I(x + 1, y + 1);
      if (near && h(x, y) < 0.09) { c.set(x, y, 'stone.4'); c.set(x + 1, y, 'stone.3'); c.set(x + 1, y + 1, 'stone.1'); }
    }
}

// ---------------------------------------------------------------------------------------------- snow

const SNOW_INK: Record<string, Ink> = { l: 'snow.3', m: 'snow.2', s: 'snow.1', d: 'snow.0', w: 'straw.1', k: 'wood.1', p: 'stone.2', P: 'stone.3' };
/** Wind-sculpted drift crescents: lit top, blue shadow on the lower right. */
const DRIFTS = [['.lll..', 'lmmmls', '.sssss'], ['.ll.', 'lmms', '.ss.'], ['..lll', '.lmms', 'sss..']];
const SNOW_BITS = [['w.w', '.ww', '.k.'], ['.PP', 'pPp', 'ss.'], ['l.', '.l']];

function snowFill(c: PixelCanvas, v: number): void {
  c.rect(0, 0, T, T, 'snow.2');
  const R = rng(`snow-${v}`);
  if (v % 3 === 1) place(c, R, ['..ss...', '.sssss.', 'sssssss', '..sss..'], { s: 'snow.1' });
  const recipe = [['drift'], ['bit0'], ['drift', 'spark'], ['bit1'], ['spark'], []][v % 6];
  for (const r of recipe) {
    if (r === 'drift') place(c, R, R.pick(DRIFTS), SNOW_INK);
    else if (r === 'bit0') place(c, R, SNOW_BITS[0], SNOW_INK);
    else if (r === 'bit1') place(c, R, SNOW_BITS[1], SNOW_INK);
    else place(c, R, SNOW_BITS[2], SNOW_INK, 2);
  }
}

export default [
  richTileset({ id: 'terrain.mud', variants: 6, fill: mudFill, edge: { amp: 0.44, scale: 5, seed: 31, top: ['earth.3'], bottom: ['earth.1'], lip: ['earth.0'] } }),
  richTileset({ id: 'terrain.sand', variants: 5, fill: sandFill, edge: { amp: 0.42, scale: 7, seed: 17, top: ['paper.3'], bottom: ['paper.1'], lip: ['earth.3'] } }),
  richTileset({ id: 'terrain.gravel', variants: 6, fill: gravelFill, edge: { amp: 0.4, scale: 4, seed: 43, bottom: ['stone.1'], lip: ['earth.1'] }, deco: gravelDeco }),
  richTileset({ id: 'terrain.snow', variants: 6, fill: snowFill, edge: { amp: 0.46, scale: 6, seed: 57, top: ['snow.3'], bottom: ['snow.1'], lip: ['snow.0', 'mist.0'] } }),
];
