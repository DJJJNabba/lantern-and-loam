/**
 * The NINE GREAT LANTERNS (lore.md §4) — `obj.struct.lantern_<warden>`, frame 0 = dark, frame 1 = lit — plus the
 * offering stone (`obj.struct.offering_stone`, frame 1 = nine-dot glowing) and the Ninefold Ring witness lanterns
 * (`obj.struct.ring_<warden>`, dark/lit). Each great lantern has its own foot / stem / heart / hat per the lore.
 * The lit heart uses the warden's emissive accent; meta.light gives the suggested glow.
 */
import { Mask, box3q, hash3, shadeCylinder, stoneWall, type PixelCanvas } from '@/art/kit';
import { structure } from './kit';

type Glow = 'amber' | 'spirit' | 'firefly' | 'ember';
const GLOW_RGB: Record<Glow, [number, number, number]> = {
  amber: [1, 0.66, 0.32], spirit: [0.5, 0.9, 1], firefly: [0.85, 1, 0.5], ember: [1, 0.48, 0.25],
};

/** Lantern heart (fire-box) with mistglass panes. Dark: cold grey-blue glass; lit: emissive glow ramp. */
function heart(c: PixelCanvas, x: number, y: number, w: number, h: number, lit: boolean, glow: Glow, ramp = 'stone', bars = 1): void {
  box3q(c, x, y, w, 0, h, { ramp, steps: [4, 3, 3, 2, 1] });
  const px = x + 2, py = y + 2, pw = w - 4, ph = h - 3;
  const top = glow === 'firefly' ? 2 : 3;
  for (let j = 0; j < ph; j++)
    for (let i = 0; i < pw; i++) {
      let col: string;
      if (lit) {
        const edge = i === 0 || i === pw - 1 || j === ph - 1;
        col = j === 0 ? `${glow}.0` : edge ? `${glow}.1` : `${glow}.${Math.min(top, 2 + (i < pw / 2 && j < ph / 2 ? 1 : 0))}`;
      } else col = j === 0 ? 'ink.0' : (i + j) % 5 === 0 ? 'mist.0' : i < pw / 2 ? 'slate.1' : 'slate.0';
      c.set(px + i, py + j, col);
    }
  for (let b = 1; b <= bars; b++) c.vline(px + Math.round((pw * b) / (bars + 1)), py, py + ph - 1, `${ramp}.1`);
  if (lit) { c.set(px + 1, py + 1, `${glow}.${top}`); c.set(px + 1, py + 2, `${glow}.${top}`); }
}

const mossOn = (c: PixelCanvas, pts: [number, number][]): void => { for (const [x, y] of pts) c.set(x, y, hash3(x, y, 2) < 0.5 ? 'moss.3' : 'moss.4'); };

// 1 Loam — squat and wide; foot = coiled toad; hat = tilted lily-pad disc with a frog-mouth notch.
function loam(c: PixelCanvas, lit: boolean): void {
  const cx = 20, base = c.h - 2;
  // toad foot: round low body with eyes and folded legs
  c.ellipse(cx, base - 5, 15, 6, (x, y) => (y < base - 8 ? (x < cx ? 'stone.4' : 'stone.3') : x < cx + 4 ? 'stone.3' : 'stone.2'));
  c.ellipse(cx - 12, base - 2, 4, 2.5, (x) => (x < cx - 12 ? 'stone.3' : 'stone.2')); c.ellipse(cx + 12, base - 2, 4, 2.5, 'stone.2');
  for (const ex of [cx - 7, cx + 6]) { c.ellipse(ex, base - 10, 2.5, 2, 'stone.4'); c.set(ex, base - 10, 'ink.1'); }
  c.hline(cx - 6, cx + 5, base - 6, 'stone.1'); // smile
  // short stem + heart
  shadeCylinder(c, cx - 4, base - 15, 8, 4, { ramp: 'stone', from: 1, to: 4 });
  heart(c, cx - 7, base - 24, 14, 10, lit, 'amber');
  // lily-pad hat: broad flat disc, slightly tilted, with a notch
  c.ellipse(cx + 0.5, base - 27, 17, 4.5, (x, y) => (y < base - 28 ? (x < cx + 3 ? 'moss.4' : 'moss.3') : y < base - 26 ? 'moss.2' : 'moss.1'));
  for (let y = base - 32; y < base - 24; y++) for (let x = cx + 1; x < cx + 5; x++) if (y < base - 26 && Math.abs(x - (cx + 3)) < (base - 26 - y) * 0.6) c.set(x, y, 0);
  c.hline(cx - 12, cx - 2, base - 30, 'moss.5'); c.set(cx + 12, base - 28, 'moss.4');
  if (lit) { c.set(cx - 7, base - 10, 'straw.3'); c.set(cx + 6, base - 10, 'straw.3'); }
}

// 2 Leaf — tall and slender; stem wrapped in carved vines; foot of three sitting monkeys; hat = a curled tea leaf.
function leaf(c: PixelCanvas, lit: boolean): void {
  const cx = 12, base = c.h - 2;
  box3q(c, cx - 10, base - 9, 20, 2, 7, { ramp: 'stone' });
  for (const mx of [cx - 8, cx - 2, cx + 4]) { // three monkeys: round heads with cups
    c.ellipse(mx + 2, base - 5, 2.5, 2.5, (x) => (x < mx + 2 ? 'stone.4' : 'stone.3')); c.set(mx + 1, base - 5, 'stone.1'); c.set(mx + 3, base - 5, 'stone.1');
    c.set(mx + 2, base - 2, 'stone.5');
  }
  shadeCylinder(c, cx - 3, base - 38, 6, 29, { ramp: 'stone', from: 1, to: 4 });
  for (let y = base - 38; y < base - 9; y++) { const x = cx - 3 + Math.round(2.5 + 2.5 * Math.sin(y * 0.45)); c.set(x, y, 'moss.2'); if (y % 4 === 0) c.set(x + 1, y, 'moss.3'); }
  box3q(c, cx - 6, base - 41, 12, 1, 2, { ramp: 'stone' });
  heart(c, cx - 5, base - 52, 10, 11, lit, 'firefly');
  // tea-leaf hat: pointed leaf curling up at the tip, with a vein
  const hat = new Mask(c.w, c.h).addPolygon([[cx - 10, base - 51], [cx - 2, base - 58], [cx + 6, base - 59], [cx + 11, base - 63], [cx + 9, base - 55], [cx + 9, base - 51]]);
  hat.each((x, y) => c.set(x, y, y > base - 53 ? 'stone.2' : x < cx ? 'stone.4' : 'stone.3'));
  c.line(cx - 7, base - 52, cx + 9, base - 59, 'stone.1');
  mossOn(c, [[cx - 6, base - 55], [cx - 5, base - 55], [cx - 8, base - 9], [cx - 7, base - 9]]);
}

// 3 Stream — tall narrow pillar; foot like a heron's splayed toes; hat = a folded wing with a crest-stone.
function stream(c: PixelCanvas, lit: boolean): void {
  const cx = 12, base = c.h - 2;
  for (const [dx, len] of [[-1, 10], [0, 3], [1, 10]] as const) { c.line(cx, base - 4, cx + dx * len, base - 1, 'stone.3'); c.line(cx, base - 3, cx + dx * len, base, 'stone.1'); }
  c.line(cx, base - 3, cx - 4, base - 6, 'stone.2');
  box3q(c, cx - 4, base - 8, 8, 1, 4, { ramp: 'stone' });
  shadeCylinder(c, cx - 3, base - 42, 6, 34, { ramp: 'stone', from: 1, to: 4 });
  for (let y = base - 40; y < base - 8; y += 7) { c.hline(cx - 3, cx + 2, y, 'stone.1'); c.hline(cx - 3, cx + 2, y + 1, 'stone.4'); }
  heart(c, cx - 5, base - 53, 10, 11, lit, 'spirit', 'stone');
  // folded wing hat: sweeping back to the right
  const hat = new Mask(c.w, c.h).addPolygon([[cx - 8, base - 52], [cx - 4, base - 57], [cx + 4, base - 59], [cx + 11, base - 56], [cx + 7, base - 52]]);
  hat.each((x, y) => c.set(x, y, y > base - 54 ? 'stone.1' : x < cx ? 'stone.4' : 'stone.3'));
  for (let i = 0; i < 3; i++) c.line(cx - 3 + i * 3, base - 56 + i, cx + 7, base - 53, 'stone.2');
  c.rect(cx - 2, base - 62, 3, 4, (x) => (x === cx - 2 ? 'ink.2' : 'ink.1')); // dark crest-stone
}

// 4 Grove — half-swallowed by cedar roots, the stem leans; hat ridged like a pinecone; a mossy fox on the foot.
function grove(c: PixelCanvas, lit: boolean): void {
  const cx = 18, base = c.h - 2;
  box3q(c, cx - 10, base - 10, 20, 2, 8, { ramp: 'stone' });
  // fox relief, mossed except for its eyes
  c.ellipse(cx, base - 5, 5, 3, 'moss.2'); c.set(cx - 4, base - 8, 'moss.3'); c.set(cx + 3, base - 8, 'moss.3');
  c.set(cx - 2, base - 5, 'stone.5'); c.set(cx + 2, base - 5, 'stone.5');
  // leaning stem
  for (let y = base - 34; y < base - 10; y++) { const off = Math.round((base - 10 - y) * 0.18); for (let i = 0; i < 6; i++) c.set(cx - 3 + off + i, y, i === 0 ? 'stone.4' : i < 3 ? 'stone.3' : i < 5 ? 'stone.2' : 'stone.1'); }
  const tx = cx + 4;
  heart(c, tx - 6, base - 45, 12, 11, lit, 'ember');
  // pinecone hat: stacked ridged scales
  for (let r = 0; r < 4; r++) { const w = 16 - r * 4, y = base - 47 - r * 3; for (let i = 0; i < w; i++) { c.set(tx - w / 2 + i, y, i % 3 === 0 ? 'stone.1' : i < w / 2 ? 'stone.4' : 'stone.2'); c.set(tx - w / 2 + i, y + 1, 'stone.1'); } }
  c.set(tx, base - 59, 'stone.3');
  // gripping roots (cedar wood) around foot and stem
  const roots: [number, number, number, number][] = [[cx - 17, base, cx - 6, base - 22], [cx + 16, base, cx + 6, base - 18], [cx - 14, base - 2, cx - 2, base - 30], [cx + 14, base - 1, cx + 8, base - 28]];
  for (const [x0, y0, x1, y1] of roots) { c.line(x0, y0, x1, y1, 'wood.2'); c.line(x0 + 1, y0, x1 + 1, y1, 'wood.1'); c.line(x0 - 1, y0, x1 - 1, y1, 'wood.3'); }
  mossOn(c, [[cx - 9, base - 10], [cx - 8, base - 10], [cx + 6, base - 10], [tx - 7, base - 47]]);
}

// 5 Hearth — wide and round; heart set in a beehive-skep body with bands; dome hat with a little bear asleep on top.
function hearth(c: PixelCanvas, lit: boolean): void {
  const cx = 20, base = c.h - 2;
  // Kettle Stone base (dark rock)
  c.ellipse(cx, base - 3, 18, 4, (x, y) => (y < base - 4 ? 'ink.2' : 'ink.1'));
  // skep body
  c.ellipse(cx, base - 16, 14, 13, (x, y) => { const u = x - cx, v = y - (base - 16); const l = -u * 0.6 - v * 0.5; return l > 5 ? 'stone.4' : l > -2 ? 'stone.3' : l > -8 ? 'stone.2' : 'stone.1'; });
  for (let k = 0; k < 4; k++) { const y = base - 26 + k * 6; for (let x = cx - 14; x <= cx + 14; x++) if (c.get(x, y)) c.set(x, y, x < cx ? 'stone.2' : 'stone.1'); }
  heart(c, cx - 6, base - 22, 12, 11, lit, 'amber');
  // dome hat + sleeping bear curl
  c.ellipse(cx, base - 30, 11, 5, (x, y) => (y < base - 32 ? (x < cx ? 'stone.5' : 'stone.4') : y < base - 30 ? 'stone.3' : 'stone.1'));
  c.ellipse(cx + 1, base - 36, 5, 3, (x, y) => (y < base - 37 ? 'stone.4' : x < cx + 2 ? 'stone.3' : 'stone.2'));
  c.set(cx - 3, base - 38, 'stone.4'); c.set(cx - 2, base - 39, 'stone.3'); c.set(cx - 2, base - 36, 'ink.1'); c.hline(cx + 2, cx + 4, base - 36, 'stone.1');
}

// 6 Stone — cut into the cliff: a deep niche with a jutting brow, a squared heart, a foot of three chosen stones, iron rings.
function stoneLantern(c: PixelCanvas, lit: boolean): void {
  const W = c.w, base = c.h - 2, cx = Math.floor(W / 2);
  const cliff = Mask.rect(c.w, c.h, 1, 4, W - 2, base - 3);
  stoneWall(c, { mask: cliff, size: 9, aspect: 0.7, gap: 1.2, seed: 61, steps: [0, 1, 1, 2, 2], wrap: false, moss: 0.2 });
  // niche
  c.rect(cx - 9, base - 46, 18, 34, (x, y) => (y < base - 42 ? 'ink.0' : x < cx - 6 ? 'stone.0' : 'ink.1'));
  // foot: three stacked uncarved stones
  c.ellipse(cx, base - 5, 9, 4, (x, y) => (y < base - 7 ? 'stone.4' : x < cx ? 'stone.3' : 'stone.2'));
  c.ellipse(cx - 1, base - 11, 6, 3, (x, y) => (y < base - 12 ? 'stone.4' : 'stone.2'));
  c.ellipse(cx + 1, base - 15, 4, 2, (x, y) => (y < base - 16 ? 'stone.5' : 'stone.3'));
  // squared heart
  heart(c, cx - 7, base - 33, 14, 15, lit, 'spirit', 'stone', 1);
  // jutting brow hat
  box3q(c, cx - 13, base - 40, 26, 3, 4, { ramp: 'stone', steps: [5, 4, 3, 2, 1] });
  // iron rings for delvers' lamps
  for (const rx of [cx - 15, cx + 13]) { c.ellipse(rx + 1, base - 30, 2, 2.5, 'iron.2'); c.ellipse(rx + 1, base - 30, 1, 1.5, 0); c.set(rx + 1, base - 33, 'iron.1'); }
  c.hline(1, W - 2, 4, 'stone.3');
}

// 7 Herd — tall, thin, slightly tilted; hat of two swept-back horns; a bronze wind-bell in the heart.
function herd(c: PixelCanvas, lit: boolean): void {
  const cx = 12, base = c.h - 2;
  c.ellipse(cx, base - 3, 10, 3, (x, y) => (y < base - 4 ? 'stone.3' : 'stone.1')); // knuckle-top rock
  for (let y = base - 40; y < base - 4; y++) { const off = Math.round((base - 4 - y) * 0.08); for (let i = 0; i < 5; i++) c.set(cx - 2 + off + i, y, i === 0 ? 'stone.4' : i < 3 ? 'stone.3' : 'stone.1'); }
  const hx = cx + 3;
  heart(c, hx - 6, base - 52, 12, 12, lit, 'spirit');
  // wind-bell inside
  c.vline(hx, base - 50, base - 48, 'straw.0'); c.rect(hx - 1, base - 47, 3, 3, lit ? 'straw.4' : 'straw.1'); c.set(hx, base - 44, 'straw.2');
  box3q(c, hx - 7, base - 54, 14, 2, 1, { ramp: 'stone' });
  // swept-back horns
  for (const dir of [-1, 1] as const) {
    for (let k = 0; k < 9; k++) {
      const x = hx + dir * (2 + Math.floor(k * 0.7)), y = base - 55 - k + Math.floor((k * k) / 14);
      c.set(x, y, dir < 0 ? 'paper.3' : 'paper.2'); c.set(x + dir, y, dir < 0 ? 'paper.2' : 'paper.1');
      if (k % 2 === 0) c.set(x, y, 'paper.1');
    }
  }
}

// 8 Craft — hangs from a stone arch: a tall paper-and-bamboo lantern; dark = tattered paper, lit = mended + painted.
function craft(c: PixelCanvas, lit: boolean): void {
  const W = c.w, base = c.h - 2, cx = Math.floor(W / 2);
  for (const px of [3, W - 10]) {
    const m = Mask.rect(c.w, c.h, px, 10, 7, base - 9);
    stoneWall(c, { mask: m, size: 5, aspect: 0.8, gap: 1, seed: px, steps: [1, 2, 3, 3, 4], wrap: false, moss: 0.4 });
    c.vline(px + 6, 10, base, 'stone.1');
  }
  box3q(c, 1, 4, W - 2, 3, 5, { ramp: 'stone', steps: [5, 4, 3, 2, 1] });
  c.set(cx - 1, 9, 'stone.5'); c.set(cx + 1, 9, 'stone.5'); c.set(cx, 10, 'stone.5'); // keystone mark
  // cord + bamboo top hoop
  c.vline(cx, 12, 16, 'wood.0');
  c.hline(cx - 6, cx + 6, 17, 'bamboo.3'); c.hline(cx - 6, cx + 6, 18, 'bamboo.1');
  // body: tall cylinder of paper with bamboo ribs
  const top = 19, bot = base - 12;
  for (let y = top; y <= bot; y++)
    for (let x = cx - 7; x <= cx + 7; x++) {
      const u = (x - cx) / 7;
      const t = (y - top) / (bot - top);
      const w = 7 * Math.sin(Math.PI * (0.15 + 0.7 * t)) + 1;
      if (Math.abs(x - cx) > w) continue;
      const rib = (y - top) % 6 === 0;
      if (!lit && hash3(x >> 1, y >> 1, 41) < 0.28 && !rib) { if (hash3(x, y, 2) < 0.4) c.set(x, y, 'paper.1'); continue; } // tattered holes
      let col: string;
      if (lit) col = rib ? 'amber.1' : u < -0.6 ? 'amber.2' : u < 0.3 ? 'amber.4' : 'amber.3';
      else col = rib ? 'bamboo.1' : u < -0.4 ? 'paper.3' : u < 0.4 ? 'paper.2' : 'paper.1';
      c.set(x, y, col);
    }
  if (lit) { // painted strokes (plum), one left unfinished ("Vesper's stroke")
    c.line(cx - 4, top + 8, cx + 3, top + 14, 'plum.2'); c.line(cx - 3, top + 20, cx + 1, top + 23, 'plum.3');
    c.ellipse(cx - 2, top + 30, 2, 2, 'plum.2'); c.set(cx - 2, top + 30, 'amber.4');
  }
  c.hline(cx - 5, cx + 5, bot + 1, 'bamboo.1'); c.vline(cx, bot + 2, bot + 6, 'vermilion.2'); c.set(cx, bot + 7, 'vermilion.1');
  // altar stone beneath
  box3q(c, cx - 8, base - 4, 16, 1, 3, { ramp: 'stone' });
}

// 9 Moon — tallest, pale near-white granite, nine-sided; a barrel-sized mistglass heart; hat flared like owl wings; nine-stepped plinth.
function moon(c: PixelCanvas, lit: boolean): void {
  const cx = 22, base = c.h - 2;
  // nine-stepped plinth (shown as 5 visible tiers, dots on each)
  for (let k = 0; k < 5; k++) {
    const w = 42 - k * 6, y = base - 3 - k * 3;
    box3q(c, cx - w / 2, y, w, 1, 2, { ramp: 'mist', steps: [4, 3, 2, 1, 0] });
    for (let i = 0; i < 9 && k < 3; i++) if (i < w / 4) c.set(cx - w / 2 + 2 + i * 4, y + 2, lit ? 'spirit.2' : 'mist.0');
  }
  // nine-sided stem: faceted bands
  for (let y = base - 46; y < base - 17; y++) for (let x = cx - 5; x <= cx + 5; x++) { const f = Math.floor((x - cx + 5) / 2.4); c.set(x, y, ['snow.3', 'snow.2', 'mist.3', 'mist.2', 'mist.1'][Math.min(4, f)]); }
  // mistglass heart (big block)
  const hy = base - 66;
  box3q(c, cx - 11, hy - 2, 22, 2, 2, { ramp: 'mist', steps: [4, 3, 2, 1, 0] });
  for (let j = 0; j < 18; j++) for (let i = 0; i < 18; i++) {
    const x = cx - 9 + i, y = hy + 2 + j;
    const d = Math.hypot(i - 7, j - 7) / 12;
    c.set(x, y, lit ? (d < 0.35 ? 'spirit.3' : d < 0.7 ? 'spirit.2' : 'spirit.1') : (d < 0.4 ? 'mist.2' : (i + j) % 6 === 0 ? 'mist.3' : 'mist.1'));
  }
  for (const x of [cx - 10, cx + 9]) c.vline(x, hy + 1, hy + 20, 'mist.0');
  box3q(c, cx - 11, hy + 20, 22, 1, 2, { ramp: 'mist', steps: [4, 3, 2, 1, 0] });
  // owl-wing hat: flared, feathered tips
  const hat = new Mask(c.w, c.h).addPolygon([[cx - 21, hy - 2], [cx - 14, hy - 8], [cx - 3, hy - 12], [cx + 3, hy - 12], [cx + 14, hy - 8], [cx + 21, hy - 2]]);
  hat.each((x, y) => c.set(x, y, y > hy - 4 ? 'mist.1' : x < cx ? 'snow.2' : 'mist.3'));
  for (let x = cx - 20; x <= cx + 20; x += 4) { c.set(x, hy - 1, 'mist.0'); c.set(x + 1, hy - 1, x < cx ? 'snow.1' : 'mist.2'); }
  c.ellipse(cx, hy - 14, 3, 3, (x, y) => (y < hy - 14 ? 'snow.3' : 'mist.2'));
  if (lit) { c.set(cx - 1, hy - 15, 'moonsteel.3'); }
}

const LANTERNS: [string, number, number, (c: PixelCanvas, lit: boolean) => void, Glow, number][] = [
  ['loam', 42, 36, loam, 'amber', -20],
  ['leaf', 26, 66, leaf, 'firefly', -46],
  ['stream', 26, 66, stream, 'spirit', -47],
  ['grove', 38, 62, grove, 'ember', -39],
  ['hearth', 42, 44, hearth, 'amber', -17],
  ['stone', 44, 62, stoneLantern, 'spirit', -25],
  ['herd', 26, 68, herd, 'spirit', -45],
  ['craft', 40, 80, craft, 'amber', -40],
  ['moon', 46, 86, moon, 'spirit', -58],
];

const great = LANTERNS.flatMap(([name, w, h, fn, glow, dy]) => structure({
  id: `obj.struct.lantern_${name}`, w, h,
  meta: { light: { radius: name === 'moon' ? 120 : 88, color: GLOW_RGB[glow], dx: 0, dy, flicker: 0.15 }, warden: name },
  draw: (c, o) => fn(c, o.lit),
}));

// ------------------------------------------------------------------------------------------------- offering stone

const offering = structure({
  id: 'obj.struct.offering_stone', w: 30, h: 14, meta: { shadow: 'blob' },
  draw: (c, o) => {
    const base = c.h - 2;
    c.ellipse(15, base - 4, 13, 5, (x, y) => (y < base - 6 ? (x < 15 ? 'stone.4' : 'stone.3') : y < base - 3 ? 'stone.2' : 'stone.1'));
    c.ellipse(15, base - 6, 9, 2.5, 'stone.3');
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) c.set(11 + i * 4, base - 8 + j * 2, o.lit ? 'spirit.3' : 'stone.1');
    c.set(4, base - 6, 'moss.3'); c.set(5, base - 7, 'moss.4'); c.set(24, base - 3, 'moss.2');
  },
}).concat(structure({
  // frames 0..9: n of nine dots glowing (rite progress / which lanterns are lit)
  id: 'obj.struct.offering_stone_dots', w: 30, h: 14, frames: 10, litFrames: [], meta: { shadow: 'blob' }, winter: false,
  draw: (c, o) => {
    const base = c.h - 2;
    c.ellipse(15, base - 4, 13, 5, (x, y) => (y < base - 6 ? (x < 15 ? 'stone.4' : 'stone.3') : y < base - 3 ? 'stone.2' : 'stone.1'));
    c.ellipse(15, base - 6, 9, 2.5, 'stone.3');
    for (let k = 0; k < 9; k++) c.set(11 + (k % 3) * 4, base - 8 + Math.floor(k / 3) * 2, k < o.frame ? 'spirit.3' : 'stone.1');
  },
}));

// ------------------------------------------------------------------------------------------------- Ninefold Ring witness lanterns

/** Each witness lantern carries its warden's mark (3x3 glyph) on the plinth. */
const MARKS: Record<string, string[]> = {
  loam: ['.#.', '###', '#.#'], leaf: ['..#', '.#.', '#..'], stream: ['#.#', '.#.', '.#.'], grove: ['#.#', '###', '.#.'],
  hearth: ['.#.', '#.#', '###'], stone: ['###', '#.#', '###'], herd: ['#.#', '#.#', '.#.'], craft: ['#.#', '.#.', '#.#'], moon: ['.#.', '#.#', '.#.'],
};
const RING_GLOW: Record<string, Glow> = { loam: 'amber', leaf: 'firefly', stream: 'spirit', grove: 'ember', hearth: 'amber', stone: 'spirit', herd: 'spirit', craft: 'amber', moon: 'spirit' };

const ring = Object.keys(MARKS).flatMap((name) => structure({
  id: `obj.struct.ring_${name}`, w: 16, h: 24,
  meta: { light: { radius: 40, color: GLOW_RGB[RING_GLOW[name]], dx: 0, dy: -14, flicker: 0.1 }, warden: name },
  draw: (c, o) => {
    const base = c.h - 2;
    box3q(c, 2, base - 7, 12, 1, 6, { ramp: 'stone' });
    MARKS[name].forEach((r, j) => { for (let i = 0; i < 3; i++) if (r[i] === '#') c.set(6 + i, base - 5 + j, 'stone.5'); });
    heart(c, 4, base - 16, 8, 8, o.lit, RING_GLOW[name], 'stone', 0);
    c.polygon([[1, base - 16], [5, base - 20], [10, base - 20], [14, base - 16]], (x) => (x < 7 ? 'stone.4' : 'stone.3'));
    c.hline(1, 14, base - 16, 'stone.2'); c.set(7, base - 21, 'stone.4'); c.set(0, base - 17, 'stone.3'); c.set(15, base - 17, 'stone.2');
  },
}));

export default [...great, ...offering, ...ring];
