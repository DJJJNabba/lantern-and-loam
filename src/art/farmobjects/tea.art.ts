/**
 * Tea-craft machines (GDD §6): withering rack → rolling table → oxidation basket → firing pan, plus the stone tea
 * mill and the tea cellar shelf. Each is a 6-frame machine sheet: idle [0] · working [1-3] · done [4-5].
 * Owner: art-farmobjects.
 */
import { Mask, PixelCanvas, box3q, hash3, shadeBlob, shadeCylinder } from '@/art/kit';
import { beamH, ellipseFace, fireMouth, leafHeap, machine, postV, potBody, steam, weave, type MState } from './_lib';

// ---------------------------------------------------------------------------------------------- withering rack

/** Bamboo frame with three woven trays; leaves wilt from bright green to olive. 16x26. */
function witheringRack(c: PixelCanvas, s: MState, t: number): void {
  // dark cedar uprights behind, little thatched cap on top
  postV(c, 2, 4, 24, 'wood', 2, 1);
  postV(c, 12, 4, 24, 'wood', 2, 1);
  for (let x = 1; x <= 14; x++) {
    c.set(x, 2, x < 7 ? 'straw.4' : 'straw.3');
    c.set(x, 3, (x & 1) ? 'straw.2' : 'straw.1');
  }
  c.hline(3, 12, 1, 'straw.3'); c.hline(4, 8, 1, 'straw.4');
  c.hline(5, 10, 0, 'straw.2');
  for (const [i, ty] of [[0, 8], [1, 14], [2, 20]] as const) {
    // round woven tray: lit rim, woven floor, dark underside lip
    const m = Mask.rect(c.w, c.h, 1, ty, 14, 2);
    weave(c, m, 'straw', 0, 2, 2);
    c.hline(1, 14, ty, 'straw.3');
    c.hline(1, 14, ty + 2, 'wood.1');
    c.set(1, ty + 1, 'straw.2'); c.set(14, ty + 1, 'straw.0');
    if (s === 'idle') continue;
    // leaves heaped on the tray: a lumpy band 2-3 px tall above the tray top
    const heap = new Mask(c.w, c.h);
    for (let x = 3; x <= 12; x++) {
      const sway = s === 'working' ? Math.round(Math.sin((x + t * 2 + i) * 1.3) * 0.6) : 0;
      const hgt = 1 + (hash3(x, i, 3) > 0.45 ? 1 : 0) + (x > 4 && x < 11 && hash3(x, i, 9) > 0.7 ? 1 : 0) + sway;
      for (let k = 1; k <= Math.max(1, hgt); k++) heap.set(x, ty - k + 1);
    }
    if (s === 'working') leafHeap(c, heap, 'tea', 11 + i, [2, 3, 4]);
    else leafHeap(c, heap, 'tea', 11 + i, [1, 2, 3]);
    if (s === 'done') heap.each((x, y) => { if (hash3(x, y, 5) > 0.7) c.set(x, y, 'straw.2'); });
  }
  // a single leaf tumbling down while it works
  if (s === 'working') c.set(5 + t * 2, 11 + t * 3, 'tea.4');
}

// ---------------------------------------------------------------------------------------------- rolling table

/** Low cedar table with a bamboo mat; a T-handled rolling block works a ball of leaf back and forth. 16x20. */
function rollingTable(c: PixelCanvas, s: MState, t: number): void {
  // legs
  postV(c, 2, 15, 18, 'wood', 2, 0);
  postV(c, 12, 15, 18, 'wood', 2, 0);
  // table: top face (mat) + front apron
  box3q(c, 1, 9, 14, 5, 2, { ramp: 'wood', steps: [4, 3, 3, 2, 1] });
  const mat = Mask.rect(c.w, c.h, 2, 9, 12, 4);
  mat.each((x, y) => c.set(x, y, ((x + (y >> 1)) & 1) ? 'bamboo.3' : 'bamboo.2'));
  c.hline(2, 13, 9, 'bamboo.4');
  // a heavy cedar rolling pin pushed fore and aft over the leaf (y moves); parked at the back when idle
  const py = s === 'working' ? [8, 10, 9][t] : 7;
  if (s === 'working') {
    const ball = Mask.ellipse(c.w, c.h, 8, 11.5, 5.5, 2.2);
    leafHeap(c, ball, 'tea', 4 + t, [2, 3, 4]);
    c.set(3, 12, 'tea.3'); c.set(12, 11, 'tea.2');
  }
  if (s === 'done') {
    const pile = Mask.ellipse(c.w, c.h, 8, 11.5, 4.5, 1.8);
    pile.each((x, y) => c.set(x, y, hash3(x, y, 8) > 0.6 ? 'tea.3' : hash3(x, y, 2) > 0.4 ? 'tea.1' : 'tea.2'));
    c.set(6, 11, 'tea.4'); c.set(9, 12, 'tea.4');
  }
  for (let x = 4; x < 12; x++) { c.set(x, py, x < 8 ? 'wood.5' : 'wood.4'); c.set(x, py + 1, 'wood.3'); c.set(x, py + 2, 'wood.1'); }
  c.set(11, py + 1, 'wood.2');
  // thin grips past the ends
  c.hline(2, 3, py + 1, 'wood.2'); c.hline(12, 13, py + 1, 'wood.1');
}

// ---------------------------------------------------------------------------------------------- oxidation basket

/** Wide shallow bamboo basket on a stand; working = covered with a damp breathing cloth. 16x18. */
function oxidationBasket(c: PixelCanvas, s: MState, t: number): void {
  // legs
  c.line(3, 12, 2, 16, 'bamboo.2'); c.line(12, 12, 13, 16, 'bamboo.1'); c.vline(8, 13, 16, 'bamboo.1');
  // basket body: woven bowl seen from above-front
  const bowl = Mask.ellipse(c.w, c.h, 8, 10, 7, 4.5);
  weave(c, bowl, 'bamboo', 1, 3, 2);
  // lower half darker (front underside)
  bowl.each((x, y) => { if (y >= 12) c.set(x, y, (x & 1) ? 'bamboo.1' : 'bamboo.2'); });
  // rim ring + interior
  const rim = Mask.ellipse(c.w, c.h, 8, 9, 7, 3);
  rim.each((x, y) => c.set(x, y, x < 8 ? 'bamboo.4' : 'bamboo.3'));
  const inside = Mask.ellipse(c.w, c.h, 8, 9, 5.6, 2);
  inside.each((x, y) => c.set(x, y, y < 9 ? 'bamboo.0' : 'bamboo.1'));
  if (s === 'working') {
    // damp cloth dome that slowly rises and falls (the leaves are breathing)
    const lift = [0, 1, 0][t];
    const cloth = Mask.ellipse(c.w, c.h, 8, 8 - lift * 0.5, 6.3, 3 + lift);
    shadeBlob(c, cloth, { ramp: 'cloth', from: 1, to: 4, ambient: 0.3 });
    c.hline(4, 6, 7 - lift, 'cloth.4');
    // hanging corner of the cloth over the rim
    c.set(13, 10, 'cloth.2'); c.set(13, 11, 'cloth.1'); c.set(2, 10, 'cloth.3');
  }
  if (s === 'done') {
    // cloth folded back to the right; copper-red oxidised leaves revealed
    const leaves = Mask.ellipse(c.w, c.h, 7, 8.6, 5, 2.2);
    leaves.each((x, y) => c.set(x, y, hash3(x, y, 4) > 0.65 ? 'autumn.4' : hash3(x, y, 1) > 0.35 ? 'autumn.3' : 'autumn.2'));
    const fold = Mask.ellipse(c.w, c.h, 12, 8.5, 2.6, 2.6);
    shadeBlob(c, fold, { ramp: 'cloth', from: 1, to: 4, ambient: 0.3 });
  }
}

// ---------------------------------------------------------------------------------------------- firing pan

/** Clay stove with a wide iron pan; working = live embers and steam off the leaves. 16x22. */
function firingPan(c: PixelCanvas, s: MState, t: number): void {
  // stove body: clay block with a darker plinth
  box3q(c, 2, 11, 12, 1, 8, { ramp: 'clay', steps: [3, 3, 2, 1, 0] });
  box3q(c, 1, 19, 14, 1, 1, { ramp: 'stone', steps: [3, 3, 2, 1, 1] });
  // fire mouth arch
  const level = s === 'working' ? 2 : s === 'done' ? 1 : 0;
  fireMouth(c, 6, 14, 4, 4, t, level);
  c.hline(6, 9, 13, 'clay.0'); c.set(5, 14, 'clay.0'); c.set(10, 14, 'clay.0');
  // iron pan: wide shallow ellipse on the stove top
  ellipseFace(c, 8, 10, 7.4, 2.9, ['iron.1', 'iron.2', 'iron.3']);
  const bowl = Mask.ellipse(c.w, c.h, 8, 10, 5.8, 1.9);
  bowl.each((x, y) => c.set(x, y, x > 9 ? 'iron.0' : 'ink.1'));
  // pan handles
  c.set(0, 10, 'wood.2'); c.set(15, 10, 'wood.1');
  if (s !== 'idle') {
    const leaves = Mask.ellipse(c.w, c.h, 8, 10, 4.5, 1.4);
    leaves.each((x, y) => {
      const h = hash3(x, y, 6 + (s === 'working' ? t : 9));
      c.set(x, y, s === 'working' ? (h > 0.6 ? 'tea.3' : h > 0.25 ? 'tea.2' : 'tea.1') : h > 0.6 ? 'wood.3' : 'tea.1');
    });
  }
  // a stoking stick poking out of the mouth
  c.set(10, 17, 'wood.3'); c.set(11, 18, 'wood.2');
}

// ---------------------------------------------------------------------------------------------- stone mill

/** Two-stone hand mill on a wooden tray; working = the peg handle turns and jade powder sifts out. 16x20. */
function stoneMill(c: PixelCanvas, s: MState, t: number): void {
  // tray
  box3q(c, 1, 13, 14, 3, 3, { ramp: 'wood', steps: [4, 3, 3, 2, 1] });
  c.hline(2, 13, 14, 'wood.2'); c.hline(2, 13, 15, 'wood.2'); // tray well
  // spout at the front
  c.rect(7, 18, 2, 1, 'wood.2');
  if (s === 'done') {
    const heap = Mask.ellipse(c.w, c.h, 8, 15, 4, 1.5);
    heap.each((x, y) => c.set(x, y, y < 15 ? 'tea.5' : 'tea.4'));
    c.set(6, 14, 'tea.5'); c.set(10, 15, 'tea.3');
  }
  // lower stone: short cylinder with a lit top ring
  shadeCylinder(c, 3, 10, 10, 4, { ramp: 'stone', from: 1, to: 4, ambient: 0.2 });
  ellipseFace(c, 8, 10, 5, 1.6, ['stone.3', 'stone.4', 'stone.5']);
  // upper stone
  shadeCylinder(c, 4, 6, 8, 4, { ramp: 'stone', from: 1, to: 4, ambient: 0.2 });
  ellipseFace(c, 8, 6, 4, 1.4, ['stone.3', 'stone.4', 'stone.5']);
  c.set(8, 6, 'stone.1'); // feed hole
  // groove where the stones meet
  c.hline(4, 11, 10, 'stone.1');
  if (s === 'working') {
    // powder sifting out at the seam
    c.set(3 + t, 11, 'tea.4'); c.set(12 - t, 11, 'tea.5'); c.set(5 + t * 2, 13, 'tea.4');
  }
  // peg handle: idle/done parked right; working orbits front-left → front-right → back-right
  const peg = s === 'working' ? ([[5, 7], [10, 7], [11, 5]] as const)[t] : ([10, 7] as const);
  c.vline(peg[0], peg[1] - 4, peg[1], 'wood.3');
  c.set(peg[0], peg[1] - 4, 'wood.5');
  c.vline(peg[0] + 1, peg[1] - 3, peg[1], 'wood.1');
}

// ---------------------------------------------------------------------------------------------- tea cellar shelf

/** Small clay storage jar on a shelf (x = left, y = base row). */
function jar(c: PixelCanvas, x: number, y: number, sealed: boolean, tagPhase: number, open = false): void {
  potBody(c, x + 3, y - 3, 3.2, 3.4, 'clay');
  c.hline(x + 1, x + 4, y - 7, 'clay.1');
  if (open) { c.hline(x + 1, x + 4, y - 7, 'wood.1'); c.set(x + 5, y - 9, 'paper.3'); c.set(x + 4, y - 9, 'paper.4'); }
  else if (sealed) {
    c.hline(x + 1, x + 4, y - 8, 'paper.4'); c.hline(x + 1, x + 4, y - 7, 'paper.2');
    c.set(x + 5, y - 6 + tagPhase, 'vermilion.2'); // hanging tag
  } else c.hline(x + 1, x + 4, y - 8, 'clay.3');
}

/** Paper-wrapped tea brick (x = left, y = base row). */
function brick(c: PixelCanvas, x: number, y: number): void {
  box3q(c, x, y - 4, 6, 2, 2, { ramp: 'paper', steps: [4, 3, 3, 2, 1] });
  c.vline(x + 3, y - 4, y - 1, 'vermilion.1'); // string
}

/** Cedar shelving, 2 tiles wide: jars sealed with paper, pressed tea bricks. 32x30. */
function cellarShelf(c: PixelCanvas, s: MState, t: number): void {
  // back panel (dark), shelves, uprights
  c.rect(2, 3, 28, 24, 'wood.1');
  for (let x = 3; x < 30; x += 4) c.vline(x, 3, 26, 'wood.0');
  for (const y of [10, 19, 27]) beamH(c, 1, 30, y, 2, 'wood', 4);
  postV(c, 1, 1, 28, 'wood', 3, 2);
  postV(c, 29, 1, 28, 'wood', 2, 1);
  beamH(c, 0, 31, 1, 2, 'wood', 4);
  const tag = s === 'working' ? [0, 1, 0][t] : 0;
  // shelf 1 (y base 10)
  jar(c, 4, 10, s !== 'idle', tag);
  jar(c, 11, 10, s !== 'idle', tag === 1 ? 0 : 1);
  if (s !== 'idle') brick(c, 19, 10);
  if (s === 'done') { jar(c, 24, 10, false, 0, true); }
  // shelf 2 (y base 19)
  jar(c, 4, 19, s !== 'idle', tag);
  if (s !== 'idle') { brick(c, 11, 19); brick(c, 18, 19); }
  else jar(c, 18, 19, false, 0);
  jar(c, 24, 19, s !== 'idle', tag);
  // shelf 3 (base 27)
  if (s !== 'idle') { jar(c, 4, 27, true, tag === 1 ? 0 : 1); brick(c, 12, 27); }
  jar(c, 22, 27, false, 0);
}

export default [
  machine({ id: 'obj.machine.withering_rack', w: 16, h: 26, draw: witheringRack, flag: [11, 9] }),
  machine({ id: 'obj.machine.rolling_table', w: 16, h: 20, draw: rollingTable, flag: [12, 9], fps: 4 }),
  machine({ id: 'obj.machine.oxidation_basket', w: 16, h: 18, draw: oxidationBasket, flag: [3, 9], fps: 2,
    fx: (c, s, t) => { if (s === 'working') steam(c, 9, 5, t, 2); } }),
  machine({ id: 'obj.machine.firing_pan', w: 16, h: 22, draw: firingPan, flag: [13, 11], fps: 6,
    fx: (c, s, t) => { if (s === 'working') { steam(c, 6, 8, t); steam(c, 10, 8, (t + 1) % 3, 2); } },
    meta: { light: { radius: 28, color: [1, 0.55, 0.25] } } }),
  machine({ id: 'obj.machine.stone_mill', w: 16, h: 20, draw: stoneMill, flag: [13, 13], fps: 4 }),
  machine({ id: 'obj.machine.tea_cellar_shelf', w: 32, h: 30, draw: cellarShelf, flag: [27, 9], fps: 2 }),
];

