/**
 * Interior light sources. Every sheet: frame 0 = unlit, frames 1..3 = lit flicker (anims `unlit`, `lit`).
 * Lit pixels use emissive ramps (amber; ember for red paper and coals; spirit for the blue lamp).
 */
import { Mask, type PixelCanvas } from '@/art/kit';
import type { SpriteSource } from '@/core/art';
import { coals, dots, fill, flame, fw, leg, litAnims, objSheet, steam } from './lib';

type Glow = 'amber' | 'ember' | 'spirit';

/** Paper surface shade: lit → glow ramp (hot core, darker rim), unlit → paper. u in -1..1 across the shade. */
function paperPx(lit: boolean, u: number, rib: boolean, glow: Glow = 'amber', f = 1, unlitRamp = 'paper'): string {
  if (!lit) {
    const s = u < -0.4 ? 4 : u < 0.4 ? 3 : 2;
    const r = unlitRamp === 'paper' ? s : Math.max(0, s - 1);
    return rib ? `${unlitRamp}.${Math.max(0, r - 2)}` : `${unlitRamp}.${r}`;
  }
  const top = glow === 'amber' ? 4 : 3;
  const core = Math.abs(u + 0.15 + (f === 2 ? 0.08 : 0)) < 0.45;
  let s = Math.abs(u) > 0.8 ? top - 2 : core ? top : top - 1;
  if (rib) s = Math.max(0, s - 2);
  return `${glow}.${s}`;
}

// ---------------------------------------------------------------------------------------------- floor lamps

/** Round paper floor lamp on three thin legs with a wooden lid. */
function lampPaper(c: PixelCanvas, f: number): void {
  const lit = f > 0, cx = 9, by = c.h - 2;
  // legs
  c.line(cx - 4, by, cx - 3, by - 8, 'wood.1'); c.line(cx + 4, by, cx + 3, by - 8, 'wood.0'); c.vline(cx, by - 8, by, 'wood.1');
  c.hline(cx - 3, cx + 3, by - 4, 'wood.1');
  // shade: a soft cylinder
  for (let y = by - 22; y <= by - 8; y++)
    for (let x = cx - 5; x <= cx + 5; x++) {
      const u = (x + 0.5 - cx) / 5.5;
      const rib = (y - (by - 22)) % 5 === 4;
      c.set(x, y, paperPx(lit, u, rib, 'amber', f));
    }
  // lid + base ring
  fill(c, cx - 6, by - 24, 13, 2, (i, j) => (j === 0 ? (i < 7 ? 'wood.3' : 'wood.2') : 'wood.1'));
  c.hline(cx - 5, cx + 5, by - 7, 'wood.1');
  c.set(cx, by - 25, 'wood.2');
}

/** Tall square lamp: four corner posts, paper panels with a lattice, a cross-tied top. */
function lampSquare(c: PixelCanvas, f: number): void {
  const lit = f > 0, x = 4, w = 10, by = c.h - 2;
  for (let y = by - 24; y <= by - 4; y++)
    for (let i = 0; i < w; i++) {
      const u = (i + 0.5 - w / 2) / (w / 2);
      const rib = (y - (by - 24)) % 7 === 6 || i === Math.floor(w / 2);
      c.set(x + i, y, paperPx(lit, u, rib, 'amber', f));
    }
  leg(c, x - 1, by - 27, 28, 1, 'wood', 1); leg(c, x + w, by - 27, 28, 1, 'wood', 0);
  c.hline(x - 1, x + w, by - 27, 'wood.3'); c.hline(x - 1, x + w, by - 25, 'wood.1');
  c.hline(x - 1, x + w, by - 3, 'wood.2'); c.hline(x - 1, x + w, by - 2, 'wood.0');
  dots(c, [[x - 1, by], [x + w, by]], 'wood.0');
  if (lit) c.hline(x, x + w - 1, by - 1, 'amber.0'); // spill on the floor rail
}

// ---------------------------------------------------------------------------------------------- hanging / wall

/** Hanging paper lantern on a long cord (overhead layer). glow 'amber' = cream paper, 'ember' = red paper. */
function lanternHanging(c: PixelCanvas, f: number, glow: Glow): void {
  const lit = f > 0, cx = 9;
  c.vline(cx, 0, 12, 'wood.1');
  c.hline(cx - 2, cx + 1, 13, 'wood.2'); c.hline(cx - 3, cx + 2, 14, 'wood.1');
  const body = new Mask(c.w, c.h).addEllipse(cx, 21, 5.5, 6.5);
  const unlitRamp = glow === 'ember' ? 'vermilion' : 'paper';
  body.each((x, y) => {
    const u = (x + 0.5 - cx) / 5.5;
    const rib = y === 17 || y === 20 || y === 23 || y === 26;
    c.set(x, y, paperPx(lit, u, rib, glow, f, unlitRamp));
  });
  // painted crest: a leaf-in-ring (invented)
  if (glow === 'amber') dots(c, [[cx, 19], [cx - 1, 20], [cx + 1, 20], [cx - 1, 21], [cx + 1, 21], [cx, 22]], lit ? 'vermilion.1' : 'vermilion.2');
  else dots(c, [[cx - 1, 21], [cx, 20], [cx + 1, 21], [cx, 22]], lit ? 'amber.4' : 'straw.3');
  c.hline(cx - 3, cx + 2, 28, 'wood.1'); c.hline(cx - 2, cx + 1, 29, 'wood.0');
  c.vline(cx, 30, 32, glow === 'ember' ? 'straw.2' : 'vermilion.2'); c.set(cx - 1, 31, glow === 'ember' ? 'straw.3' : 'vermilion.3');
}

/** Wall-mounted bracket lantern on a 32 px wall canvas: iron arm, small box lantern. */
function lanternWall(c: PixelCanvas, f: number): void {
  const lit = f > 0, cx = 9;
  // back plate + arm
  fill(c, cx - 2, 6, 4, 9, (i) => (i === 0 ? 'wood.3' : i === 3 ? 'wood.0' : 'wood.2'));
  c.hline(cx - 1, cx + 3, 8, 'iron.1');
  // box lantern hanging from the arm tip
  const x = cx, y = 9;
  fill(c, x - 1, y, 9, 2, (i, j) => (j === 0 ? 'iron.3' : i > 5 ? 'iron.0' : 'iron.2'));
  for (let j = 0; j < 8; j++)
    for (let i = 0; i < 7; i++) {
      const u = (i + 0.5 - 3.5) / 3.5;
      const rib = i === 3 || j === 3;
      c.set(x + i, y + 2 + j, paperPx(lit, u, rib, 'amber', f));
    }
  c.vline(x - 1, y + 2, y + 9, 'iron.1'); c.vline(x + 7, y + 2, y + 9, 'iron.0');
  fill(c, x - 1, y + 10, 9, 1, () => 'iron.1');
  c.set(x + 3, y + 11, 'iron.1');
}

// ---------------------------------------------------------------------------------------------- candles

function candle(c: PixelCanvas, x: number, by: number, h: number, f: number, lit: boolean): void {
  fill(c, x, by - h + 1, 2, h, (i, j) => (j === 0 ? 'paper.4' : i === 0 ? 'paper.4' : 'paper.2'));
  c.set(x + 1, by - h, 'ink.1');
  if (lit) flame(c, x + 1, by - h - 1, f, 1);
}

/**
 * Floor candle stand (punch list C11: the old tall post + cross bar read as a sword stuck in the floor). Now low and
 * domestic: a round turned-wood foot, a short stem with a knop, a brass drip dish and a fat wax candle with a drip;
 * the flame (amber, lit frames only) is the only emissive part.
 */
function candleStand(c: PixelCanvas, f: number): void {
  const cx = 8, by = c.h - 2;
  // foot: a low turned disc
  fill(c, cx - 3, by - 2, 8, 3, (i, j) => (j === 0 ? (i < 4 ? 'wood.4' : 'wood.3') : j === 2 ? 'wood.0' : i < 2 ? 'wood.3' : i > 5 ? 'wood.1' : 'wood.2'));
  // stem with a knop
  fill(c, cx, by - 8, 2, 6, (i) => (i === 0 ? 'wood.3' : 'wood.1'));
  fill(c, cx - 1, by - 6, 4, 2, (i, j) => (j === 0 ? 'wood.4' : i === 3 ? 'wood.0' : 'wood.2'));
  // brass drip dish
  fill(c, cx - 3, by - 10, 8, 2, (i, j) => (j === 0 ? (i < 4 ? 'straw.4' : 'straw.3') : i === 0 || i === 7 ? 'straw.1' : 'straw.2'));
  // a fat wax candle (3 px), a drip running down its lit side
  fill(c, cx - 1, by - 16, 3, 6, (i, j) => (j === 0 ? 'paper.4' : i === 0 ? 'paper.4' : i === 2 ? 'paper.2' : 'paper.3'));
  c.set(cx - 2, by - 13, 'paper.4'); c.set(cx - 2, by - 12, 'paper.3');
  c.set(cx, by - 17, 'ink.1');
  if (f > 0) flame(c, cx, by - 18, f, 1);
}

function candelabra(c: PixelCanvas, f: number): void {
  const cx = 9, by = c.h - 2;
  fill(c, cx - 4, by - 2, 9, 3, (i, j) => (j === 0 ? 'wood.4' : i > 6 ? 'wood.1' : 'wood.2'));
  c.vline(cx, by - 12, by - 3, 'wood.2'); c.vline(cx + 1, by - 12, by - 3, 'wood.1');
  // curved arms
  c.line(cx, by - 9, cx - 5, by - 12, 'wood.1'); c.line(cx + 1, by - 9, cx + 6, by - 12, 'wood.0');
  for (const [x, y] of [[cx - 6, by - 13], [cx, by - 14], [cx + 5, by - 13]] as const) {
    fill(c, x, y, 3, 1, () => 'straw.2');
    candle(c, x + 0, y - 1, 4, f + x, f > 0);
  }
}

// ---------------------------------------------------------------------------------------------- small lamps

/** Little table/floor box lantern with a lattice window. */
function tableLantern(c: PixelCanvas, f: number): void {
  const lit = f > 0, x = 5, by = c.h - 2;
  fill(c, x - 1, by - 1, 10, 2, (i, j) => (j === 0 ? 'wood.3' : 'wood.1'));
  for (let j = 0; j < 8; j++)
    for (let i = 0; i < 8; i++) c.set(x + i, by - 9 + j, paperPx(lit, (i + 0.5 - 4) / 4, i === 0 || i === 7 || j === 4, 'amber', f));
  fill(c, x - 1, by - 11, 10, 2, (i, j) => (j === 0 ? (i < 6 ? 'wood.3' : 'wood.2') : 'wood.1'));
  c.hline(x + 2, x + 5, by - 13, 'wood.2'); c.set(x + 2, by - 12, 'wood.1'); c.set(x + 5, by - 12, 'wood.1');
}

/** Blue glass spirit lamp: a mistglass globe on a brass foot (spirit glow). */
function spiritLamp(c: PixelCanvas, f: number): void {
  const lit = f > 0, cx = 9, by = c.h - 2;
  fill(c, cx - 4, by - 2, 9, 3, (i, j) => (j === 0 ? 'straw.3' : i > 6 ? 'straw.0' : 'straw.1'));
  c.vline(cx, by - 6, by - 3, 'straw.2');
  const g = new Mask(c.w, c.h).addEllipse(cx + 0.5, by - 11, 5, 5);
  g.each((x, y) => {
    const u = (x + 0.5 - cx) / 5, v = (y + 0.5 - (by - 11)) / 5;
    const d = Math.hypot(u + 0.25, v + 0.25 + (f === 2 ? 0.1 : 0));
    if (lit) c.set(x, y, d < 0.35 ? 'spirit.3' : d < 0.8 ? 'spirit.2' : 'spirit.1');
    else c.set(x, y, d < 0.35 ? 'sky.3' : d < 0.8 ? 'water.2' : 'water.1');
  });
  c.hline(cx - 2, cx + 3, by - 16, 'straw.2');
  c.set(cx, by - 17, 'straw.3'); c.set(cx + 1, by - 17, 'straw.1');
}

// ---------------------------------------------------------------------------------------------- hearth pit

/**
 * Sunken square hearth pit (2x2): wooden floor rim, river-stone lining, ash bed with coals, iron trivet with a kettle,
 * and a hanging pot-pole from the ceiling with a carved cloud-shaped catch (an invented design).
 */
function hearthPit(c: PixelCanvas, f: number): void {
  const lit = f > 0, x = 1, W = 32, by = c.h - 2, top = by - 31;
  // wooden rim, flush with the floor: only its top face shows (lit on the north/west sides)
  fill(c, x, top + 2, W, 30, (i, j) => (j === 0 || i === 0 ? 'wood.4' : j === 29 || i === W - 1 ? 'wood.2' : j < 3 || i < 3 || j > 26 || i > W - 4 ? 'wood.3' : 0));
  // the pit's far (north) inner wall faces us: two courses of dark stone; the near wall is hidden
  fill(c, x + 3, top + 5, W - 6, 6, (i, j) => (j === 0 ? 'ink.1' : (j === 3 || (i + (j > 3 ? 3 : 0)) % 6 === 0) ? 'stone.0' : j < 3 ? 'stone.1' : 'stone.2'));
  // ash floor of the pit (in shadow under the north wall)
  fill(c, x + 3, top + 11, W - 6, 16, (i, j) => (j === 0 ? 'stone.0' : (i * 7 + j * 3) % 13 === 0 ? 'stone.2' : i < 1 ? 'stone.0' : 'stone.1'));
  coals(c, x + 10, top + 17, 12, 5, f, lit);
  if (lit) { flame(c, x + 14, top + 17, f, 2); flame(c, x + 18, top + 17, f + 2, 1); flame(c, x + 12, top + 18, f + 1, 1); }
  // trivet legs
  c.line(x + 10, top + 21, x + 12, top + 14, 'iron.1'); c.line(x + 22, top + 21, x + 20, top + 14, 'iron.0');
  // iron kettle on the trivet / hook
  const k = new Mask(c.w, c.h).addEllipse(x + 16, top + 11, 6, 4.5);
  k.each((px, py) => c.set(px, py, py < top + 9 ? (px < x + 16 ? 'iron.3' : 'iron.2') : px < x + 13 ? 'iron.2' : px > x + 19 ? 'iron.0' : 'iron.1'));
  c.hline(x + 13, x + 19, top + 7, 'iron.0');
  fill(c, x + 15, top + 5, 3, 2, () => 'iron.2');
  dots(c, [[x + 22, top + 10], [x + 23, top + 9]], 'iron.1');
  // pot-pole: a bamboo pole down from above with a carved cloud-shaped wooden catch
  for (let y = 0; y < top + 5; y++) { c.set(x + 16, y, 'wood.3'); c.set(x + 17, y, 'wood.1'); }
  for (let y = 4; y < top + 5; y += 7) { c.set(x + 16, y, 'wood.0'); c.set(x + 17, y, 'wood.0'); }
  fill(c, x + 11, 6, 11, 4, (i, j) => (j === 0 ? (i > 1 && i < 9 ? 'wood.4' : 0) : j === 3 ? (i > 1 && i < 9 ? 'wood.1' : 0) : i === 0 || i === 10 ? 'wood.2' : 'wood.3'));
  dots(c, [[x + 13, 8], [x + 19, 8]], 'wood.1');
}

function hearthSteam(c: PixelCanvas, f: number): void {
  if (f > 0) steam(c, 1 + 23, c.h - 2 - 31 + 8, f, 7);
}

export default [
  objSheet('furn.lamp_paper', fw(1), 30, 4, lampPaper, { anims: litAnims(3) }),
  objSheet('furn.lamp_square', fw(1), 32, 4, lampSquare, { anims: litAnims(3), }),
  objSheet('furn.lantern_hanging', fw(1), 36, 4, (c, f) => lanternHanging(c, f, 'amber'), { anims: litAnims(3), meta: { layer: 'overhead' } }),
  objSheet('furn.lantern_hanging_red', fw(1), 36, 4, (c, f) => lanternHanging(c, f, 'ember'), { anims: litAnims(3), meta: { layer: 'overhead' } }),
  objSheet('furn.lantern_wall', fw(1), 32, 4, lanternWall, { anims: litAnims(3), meta: { wall: true } }),
  objSheet('furn.candle_stand', fw(1), 26, 4, candleStand, { anims: litAnims(3), }),
  objSheet('furn.candelabra', fw(1), 24, 4, candelabra, { anims: litAnims(3) }),
  objSheet('furn.lantern_table', fw(1), 18, 4, tableLantern, { anims: litAnims(3) }),
  objSheet('furn.spirit_lamp', fw(1), 22, 4, spiritLamp, { anims: litAnims(3, 4), outline: (f) => (f ? { color: 'spirit.0' } : true) }),
  objSheet('furn.hearth_pit', fw(2), 48, 4, hearthPit, { anims: litAnims(3), post: hearthSteam }),
] satisfies SpriteSource[];
