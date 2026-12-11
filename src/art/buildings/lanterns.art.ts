/**
 * Placeable lanterns (`obj.lantern.<kind>`; frame 0 = unlit, frame 1 = lit, emissive) and their item icons
 * (`item.lantern_<kind>`, 16x16). Objects: src/content/objects/lantern_placeable.ts; items: src/content/items/lanterns.ts.
 */
import { Mask, box3q, icon, outline, shadeCylinder, type PixelCanvas } from '@/art/kit';
import { LANTERN_LIGHT, structure, type LanternColor } from './kit';

const INKS: Record<LanternColor, { u: [string, string, string]; l: [string, string, string, string] }> = {
  amber: { u: ['paper.2', 'paper.3', 'paper.4'], l: ['amber.1', 'amber.2', 'amber.3', 'amber.4'] },
  red: { u: ['vermilion.1', 'vermilion.2', 'vermilion.3'], l: ['ember.0', 'ember.1', 'ember.2', 'ember.3'] },
  blue: { u: ['indigo.2', 'indigo.3', 'indigo.4'], l: ['spirit.0', 'spirit.1', 'spirit.2', 'spirit.3'] },
  green: { u: ['tea.2', 'tea.3', 'tea.4'], l: ['firefly.0', 'firefly.0', 'firefly.1', 'firefly.2'] },
  pink: { u: ['blossom.2', 'blossom.3', 'blossom.4'], l: ['blossom.3', 'amber.2', 'amber.3', 'amber.4'] },
};

/** Ribbed round paper body centred on cx, top row `top`, w x h. */
function paperBody(c: PixelCanvas, cx: number, top: number, w: number, h: number, col: LanternColor, lit: boolean, mark = true): void {
  const I = INKS[col];
  const m = Mask.ellipse(c.w, c.h, cx, top + h / 2, w / 2, h / 2);
  m.each((x, y) => {
    const u = (x + 0.5 - cx) / (w / 2);
    const rib = (y - top) % 3 === 2;
    let s: number;
    if (lit) { s = Math.abs(u) > 0.75 ? 1 : u < 0.15 && Math.abs(y - top - h / 2) < h * 0.35 ? 3 : 2; if (rib) s = Math.max(0, s - 1); c.set(x, y, I.l[s]); }
    else { s = u < -0.4 ? 2 : u < 0.35 ? 1 : 0; if (rib) s = Math.max(0, s - 1); c.set(x, y, I.u[s]); }
  });
  c.hline(Math.round(cx - w / 4), Math.round(cx + w / 4) - 1, top - 1, 'wood.1');
  c.hline(Math.round(cx - w / 4), Math.round(cx + w / 4) - 1, top + h, 'wood.1');
  if (mark && col === 'amber') { // ring-and-dot mark
    const my = top + Math.floor(h / 2) - 1, mx = Math.round(cx) - 1;
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 1], [2, 1], [0, 2], [1, 2]] as const) c.set(mx + dx, my + dy, lit ? 'amber.1' : 'vermilion.2');
  }
}

function paperOnStand(col: LanternColor) {
  return (c: PixelCanvas, lit: boolean): void => {
    const b = c.h - 2;
    // bamboo shepherd's-crook stand
    c.vline(3, b - 30, b, 'bamboo.3'); c.vline(4, b - 30, b, 'bamboo.1');
    for (let y = b - 26; y < b; y += 7) c.hline(3, 4, y, 'bamboo.0');
    c.hline(3, 10, b - 31, 'bamboo.3'); c.hline(4, 10, b - 30, 'bamboo.1'); c.vline(10, b - 30, b - 28, 'wood.0');
    c.rect(1, b - 1, 6, 2, 'stone.3'); c.hline(1, 6, b - 1, 'stone.4');
    paperBody(c, 10.5, b - 25, 11, 12, col, lit);
    c.vline(10, b - 12, b - 10, col === 'amber' ? 'vermilion.2' : 'paper.3');
  };
}

function stoneSmall(c: PixelCanvas, lit: boolean): void {
  const b = c.h - 2;
  box3q(c, 2, b - 4, 12, 1, 3, { ramp: 'stone' });
  c.rect(5, b - 9, 6, 5, (x) => (x < 7 ? 'stone.4' : x < 9 ? 'stone.3' : 'stone.2'));
  box3q(c, 3, b - 15, 10, 0, 6, { ramp: 'stone', steps: [4, 3, 3, 2, 1] });
  c.rect(5, b - 14, 6, 3, lit ? 'amber.3' : 'stone.0'); if (lit) { c.set(5, b - 14, 'amber.4'); c.hline(5, 10, b - 11, 'amber.0'); }
  c.vline(8, b - 14, b - 12, 'stone.1');
  c.polygon([[1, b - 15], [5, b - 19], [10, b - 19], [14, b - 15]], (x) => (x < 7 ? 'stone.4' : 'stone.3')); c.hline(1, 14, b - 15, 'stone.2');
  c.set(7, b - 20, 'stone.4'); c.set(2, b - 4, 'moss.3'); c.set(3, b - 4, 'moss.4');
}

function stoneTall(c: PixelCanvas, lit: boolean): void {
  const b = c.h - 2;
  box3q(c, 1, b - 5, 16, 2, 3, { ramp: 'stone' });
  shadeCylinder(c, 6, b - 22, 6, 17, { ramp: 'stone', from: 1, to: 4, ambient: 0.2 });
  c.hline(6, 11, b - 14, 'stone.4');
  box3q(c, 2, b - 25, 14, 1, 3, { ramp: 'stone' });
  box3q(c, 3, b - 32, 12, 0, 7, { ramp: 'stone', steps: [4, 3, 3, 2, 1] });
  c.rect(6, b - 31, 6, 5, lit ? 'amber.3' : 'stone.0');
  if (lit) { c.set(6, b - 31, 'amber.4'); c.set(6, b - 30, 'amber.4'); c.hline(6, 11, b - 26, 'amber.0'); }
  c.vline(9, b - 31, b - 27, 'stone.1');
  c.polygon([[0.5, b - 32], [6, b - 37], [12, b - 37], [17.5, b - 32]], (x) => (x < 7 ? 'stone.4' : x < 12 ? 'stone.3' : 'stone.2'));
  c.hline(1, 16, b - 32, 'stone.2'); c.set(0, b - 33, 'stone.3'); c.set(17, b - 33, 'stone.2');
  c.set(8, b - 39, 'stone.4'); c.set(8, b - 38, 'stone.3'); c.set(9, b - 38, 'stone.2');
  for (const [x, y] of [[2, b - 5], [3, b - 5], [14, b - 5], [3, b - 34], [4, b - 35]] as const) c.set(x, y, 'moss.3');
}

/** Village lantern post (the lamplighter's round): timber post with a glazed box lamp and a little roof. */
function post(c: PixelCanvas, lit: boolean): void {
  const b = c.h - 2;
  c.rect(5, b - 26, 4, 26, (x) => (x === 5 ? 'wood.3' : x === 6 ? 'wood.2' : 'wood.1'));
  c.rect(3, b - 2, 8, 2, 'stone.3'); c.hline(3, 10, b - 2, 'stone.4');
  c.rect(2, b - 35, 10, 9, (x, y) => (x === 2 || x === 11 || y === b - 27 ? 'wood.1' : lit ? (y < b - 32 ? 'amber.2' : x < 6 ? 'amber.4' : 'amber.3') : y < b - 33 ? 'slate.0' : (x + y) % 5 === 0 ? 'slate.2' : 'slate.1'));
  c.vline(7, b - 34, b - 28, 'wood.1');
  c.polygon([[0.5, b - 35], [4, b - 38], [10, b - 38], [13.5, b - 35]], (x) => (x < 7 ? 'slate.3' : 'slate.2'));
  c.hline(0, 13, b - 35, 'wood.1'); c.set(7, b - 39, 'straw.2');
  c.set(11, b - 22, 'iron.2'); c.set(12, b - 22, 'iron.1'); // the lamplighter's hook
}

function hangingPole(c: PixelCanvas, lit: boolean): void {
  const b = c.h - 2;
  c.rect(2, b - 34, 3, 34, (x) => (x === 2 ? 'wood.3' : x === 3 ? 'wood.2' : 'wood.1'));
  c.line(4, b - 34, 14, b - 32, 'wood.2'); c.line(4, b - 33, 14, b - 31, 'wood.1');
  c.vline(13, b - 31, b - 29, 'wood.0');
  paperBody(c, 13.5, b - 27, 9, 11, 'amber', lit);
  c.vline(13, b - 15, b - 13, 'vermilion.2');
  c.rect(0, b - 1, 7, 2, 'stone.3');
}

/** Standing paper floor lamp: a square paper box on four legs. */
function floorLamp(c: PixelCanvas, lit: boolean): void {
  const b = c.h - 2;
  for (const x of [2, 11]) c.vline(x, b - 18, b, 'wood.1');
  c.rect(2, b - 17, 10, 12, (x, y) => {
    if (x === 2 || x === 11 || y === b - 17 || y === b - 6 || x === 7 || y === b - 12) return 'wood.1';
    if (lit) return x < 5 ? 'amber.4' : x < 7 ? 'amber.3' : 'amber.2';
    return x < 7 ? 'paper.4' : 'paper.3';
  });
  c.hline(1, 12, b - 18, 'wood.3'); c.hline(2, 11, b - 3, 'wood.2');
}

function candleCluster(c: PixelCanvas, lit: boolean): void {
  const b = c.h - 2;
  c.ellipse(7.5, b - 1, 7, 2, (x, y) => (y < b - 1 ? 'stone.4' : 'stone.2'));
  for (const [x, h] of [[3, 6], [7, 9], [11, 5]] as const) {
    c.rect(x, b - 2 - h, 2, h, (px) => (px === x ? 'paper.4' : 'paper.3'));
    c.set(x, b - 3 - h, 'ink.1');
    if (lit) { c.set(x, b - 4 - h, 'amber.4'); c.set(x, b - 5 - h, 'amber.3'); c.set(x + 1, b - 4 - h, 'amber.2'); }
  }
}

function floating(c: PixelCanvas, lit: boolean): void {
  const b = c.h - 2;
  c.rect(1, b - 3, 14, 3, (x, y) => (y === b - 3 ? 'wood.4' : x < 8 ? 'wood.2' : 'wood.1'));
  c.hline(2, 13, b, 'water.4');
  c.rect(4, b - 11, 8, 8, (x, y) => (x === 4 || x === 11 || y === b - 11 ? 'bamboo.1' : lit ? (x < 7 ? 'amber.4' : 'amber.3') : x < 8 ? 'paper.4' : 'paper.3'));
  c.hline(3, 12, b - 12, 'vermilion.2');
}

function stringPost(c: PixelCanvas, lit: boolean): void {
  const b = c.h - 2;
  c.rect(2, b - 30, 3, 30, (x) => (x === 2 ? 'wood.3' : x === 3 ? 'wood.2' : 'wood.1'));
  c.rect(0, b - 1, 7, 2, 'stone.3');
  for (let x = 5; x < 22; x++) c.set(x, b - 28 + Math.round(Math.sin(((x - 5) / 17) * Math.PI) * 4), 'ink.1');
  const cols: LanternColor[] = ['red', 'amber', 'blue'];
  [8, 13, 18].forEach((x, k) => {
    const y = b - 27 + Math.round(Math.sin(((x - 5) / 17) * Math.PI) * 4);
    const I = INKS[cols[k]];
    c.rect(x - 1, y, 3, 4, lit ? I.l[2] : I.u[1]); c.set(x - 1, y, lit ? I.l[3] : I.u[2]); c.hline(x - 1, x + 1, y + 4, 'wood.1');
  });
}

interface Kind { id: string; w: number; h: number; draw(c: PixelCanvas, lit: boolean): void; color: [number, number, number]; dy: number; radius: number }
const PAPER: LanternColor[] = ['amber', 'red', 'blue', 'green', 'pink'];
export const KINDS: Kind[] = [
  ...PAPER.map((col) => ({ id: `paper_${col}`, w: 18, h: 34, draw: paperOnStand(col), color: LANTERN_LIGHT[col], dy: -20, radius: 56 })),
  { id: 'stone_small', w: 16, h: 24, draw: stoneSmall, color: LANTERN_LIGHT.amber, dy: -13, radius: 48 },
  { id: 'stone_tall', w: 19, h: 42, draw: stoneTall, color: LANTERN_LIGHT.amber, dy: -29, radius: 72 },
  { id: 'post', w: 15, h: 42, draw: post, color: LANTERN_LIGHT.amber, dy: -31, radius: 72 },
  { id: 'hanging_pole', w: 20, h: 38, draw: hangingPole, color: LANTERN_LIGHT.amber, dy: -22, radius: 60 },
  { id: 'floor_lamp', w: 14, h: 22, draw: floorLamp, color: [1, 0.72, 0.4], dy: -12, radius: 44 },
  { id: 'candle_cluster', w: 16, h: 16, draw: candleCluster, color: [1, 0.66, 0.32], dy: -10, radius: 32 },
  { id: 'floating', w: 16, h: 16, draw: floating, color: LANTERN_LIGHT.amber, dy: -7, radius: 44 },
  { id: 'string_post', w: 24, h: 34, draw: stringPost, color: [1, 0.55, 0.4], dy: -24, radius: 56 },
];

const objects = KINDS.flatMap((k) => structure({
  id: `obj.lantern.${k.id}`, w: k.w, h: k.h,
  meta: { shadow: k.id === 'floating' ? 'none' : 'cast', light: { radius: k.radius, color: k.color, dx: 0, dy: k.dy, flicker: 0.2 } },
  draw: (c, o) => k.draw(c, o.lit),
}));

/** Icons: the unlit sprite fitted into 16x16 (shrunk by row/column dropping when taller than 15 px). */
const icons = KINDS.map((k) => icon({
  id: `item.lantern_${k.id}`,
  outline: false,
  draw: (c) => {
    const src = new (c.constructor as new (w: number, h: number) => PixelCanvas)(k.w, k.h);
    k.draw(src, true);
    const bb = src.bounds() ?? { x: 0, y: 0, w: k.w, h: k.h };
    const sc = Math.max(1, Math.max(bb.w / 14, bb.h / 14));
    const ow = Math.round(bb.w / sc), oh = Math.round(bb.h / sc);
    const ox = Math.floor((16 - ow) / 2), oy = Math.floor((16 - oh) / 2);
    for (let y = 0; y < oh; y++) for (let x = 0; x < ow; x++) {
      const v = src.get(bb.x + Math.floor(x * sc), bb.y + Math.floor(y * sc));
      if (v) c.set(ox + x, oy + y, v);
    }
    outline(c, {});
  },
}));

export default [...objects, ...icons];
