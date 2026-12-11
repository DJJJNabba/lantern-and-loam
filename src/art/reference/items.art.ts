/**
 * GOLDEN REFERENCE — item icons. 16x16, top-left anchor, drawn inside the central 14x14, then a 1 px coloured
 * outline (darkest step of the local ramp). Chunky silhouettes, top-left highlight, 3-4 tones per material.
 * Mix of procedural (leafShape, shadeBlob) and hand-placed ASCII (gem) — both are first-class.
 */
import { Mask, asciiSprite, contactLine, glint, icon, leafShape, shadeBlob, shadeCylinder, type PixelCanvas } from '@/art/kit';

/** Fresh tea: a two-leaves-and-a-bud sprig. Overlapping leaves are separated by a dark contact line. */
function teaLeaf(c: PixelCanvas): void {
  c.line(4, 14, 7, 10, 'wood.2');
  const a = leafShape(c, 6, 10, 1, 4, 5, { ramp: 'tea', steps: [1, 2, 3, 4] });
  const b = leafShape(c, 7, 10, 14, 7, 5, { ramp: 'tea', steps: [1, 2, 3, 4] });
  contactLine(c, b, a, -2);
  const bud = leafShape(c, 7, 9, 9, 1, 3.4, { ramp: 'tea', steps: [2, 3, 4, 5], vein: false });
  contactLine(c, bud, a.union(b), -2);
  glint(c, 8, 3, 'tea.5');
}

/** Turnip: purple shoulder fading to a cream root, three leaves, a root tail. */
function turnip(c: PixelCanvas): void {
  leafShape(c, 7, 6, 3, 1, 4, { ramp: 'leaf', steps: [1, 2, 3, 4] });
  leafShape(c, 8, 6, 12, 1, 4, { ramp: 'leaf', steps: [1, 2, 3, 4] });
  leafShape(c, 8, 6, 8, 1, 3, { ramp: 'leaf', steps: [2, 3, 4, 5] });
  const bulb = Mask.ellipse(16, 16, 8, 10, 5, 4.6);
  shadeBlob(c, bulb, { ramp: ['plum.1', 'plum.2', 'plum.3', 'blossom.3'], ambient: 0.2 });
  // lower half: cream root
  bulb.each((x, y) => {
    if (y < 11) return;
    const v = c.get(x, y), lit = v === c.get(6, 9) || x < 8;
    c.set(x, y, y >= 13 ? 'paper.2' : lit ? 'paper.4' : 'paper.3');
  });
  c.set(8, 15, 'paper.2'); c.set(9, 14, 'paper.2');
  glint(c, 5, 8, 'blossom.5');
}

/** River fish: dark back, silver belly, spotted flank, forked tail, amber eye. */
function fish(c: PixelCanvas): void {
  const body = Mask.ellipse(16, 16, 7, 8, 5.6, 3.6);
  shadeBlob(c, body, { ramp: ['water.0', 'water.1', 'water.3', 'mist.2'], ambient: 0.15 });
  // belly: silver
  body.each((x, y) => { if (y >= 9) c.set(x, y, y === 11 ? 'mist.0' : 'mist.2'); });
  // tail
  c.polygon([[12, 8], [15, 5], [15.5, 6.5], [14, 8], [15.5, 9.5], [15, 11]], 'water.1');
  c.set(14, 6, 'water.2'); c.set(14, 10, 'water.0');
  // dorsal fin
  c.polygon([[5, 5], [9, 4], [10, 5.5]], 'water.1');
  // spots
  for (const [x, y] of [[6, 6], [8, 7], [10, 6], [9, 9]] as const) c.set(x, y, 'water.0');
  // eye
  c.set(3, 7, 'ink.0'); c.set(3, 6, 'straw.3');
  glint(c, 4, 6, 'snow.3');
}

/** Copper ore: a faceted stone chunk with copper nuggets. */
function copperOre(c: PixelCanvas): void {
  const rock = new Mask(16, 16).addPolygon([[2, 11], [3, 6], [6, 3], [11, 3], [14, 7], [14, 12], [10, 14], [4, 14]]);
  rock.each((x, y) => {
    const topFace = y < 8 - (x > 10 ? x - 10 : 0) * 0.5;
    c.set(x, y, topFace ? (x < 8 ? 'stone.4' : 'stone.3') : x < 6 ? 'stone.2' : x < 11 ? 'stone.2' : 'stone.1');
  });
  c.line(3, 8, 13, 8, 'stone.3'); // facet ridge
  c.hline(4, 10, 14, 'stone.0');
  // nuggets
  for (const [x, y] of [[5, 5], [9, 9], [11, 5], [6, 11]] as const) {
    c.set(x, y, 'copper.3'); c.set(x + 1, y, 'copper.2'); c.set(x, y + 1, 'copper.2'); c.set(x + 1, y + 1, 'copper.1');
  }
  glint(c, 5, 5, 'copper.3');
  glint(c, 6, 4, 'stone.5');
}

/** Wooden hoe (starter tier): diagonal handle; a broad blade set perpendicular to it, lashed with straw cord. */
function woodenHoe(c: PixelCanvas): void {
  // handle: two-tone so it reads as round (lit upper-left edge)
  for (let i = 0; i < 10; i++) { c.set(1 + i, 14 - i, 'wood.4'); c.set(2 + i, 14 - i, 'wood.2'); }
  // blade: a slanted plate perpendicular to the handle; lit top face, dark cutting edge
  const blade = new Mask(16, 16).addPolygon([[8, 3.5], [13.5, 9], [15.5, 7], [10, 1.5]]);
  blade.each((x, y) => {
    const across = (x - y) - 6; // distance across the blade towards its back edge
    c.set(x, y, across > 1.5 ? 'wood.4' : across > -0.5 ? 'wood.3' : 'wood.1');
  });
  c.line(9, 4, 13, 8, 'wood.2');
  // lashing where the handle meets the blade
  c.set(10, 5, 'straw.3'); c.set(11, 5, 'straw.2'); c.set(10, 6, 'straw.2'); c.set(11, 4, 'straw.3');
  glint(c, 11, 3, 'wood.5');
}

/** Clay storage jar sealed with paper and cord. */
function clayJar(c: PixelCanvas): void {
  const body = new Mask(16, 16).addEllipse(8, 10, 5.5, 4.6).addRect(4, 6, 8, 5);
  shadeBlob(c, body, { ramp: 'clay', ambient: 0.25 });
  // neck and paper seal
  shadeCylinder(c, 5, 3, 6, 3, { ramp: 'paper', from: 1, to: 4 });
  c.hline(5, 10, 2, 'paper.4'); c.set(10, 2, 'paper.3');
  // cord
  c.hline(4, 11, 5, 'straw.2'); c.set(4, 5, 'straw.3'); c.set(11, 6, 'straw.1'); c.set(12, 7, 'straw.1');
  // glaze band
  for (let x = 3; x < 14; x++) if (body.has(x, 9)) c.set(x, 9, x < 7 ? 'clay.1' : 'clay.0');
  glint(c, 5, 8, 'clay.3');
  glint(c, 5, 7, 'paper.4');
}

/** Steamed bun: soft dome, pleat swirl, a red stamp. */
function bun(c: PixelCanvas): void {
  const dome = new Mask(16, 16).addEllipse(8, 10, 6.5, 4.5).addEllipse(8, 8.5, 5, 4);
  shadeBlob(c, dome, { ramp: ['straw.1', 'paper.2', 'paper.3', 'paper.4'], ambient: 0.25 });
  for (let x = 2; x < 15; x++) if (dome.has(x, 13)) c.set(x, 13, 'straw.1');
  // pleats
  c.set(7, 5, 'paper.2'); c.set(8, 5, 'paper.2'); c.set(6, 6, 'paper.2'); c.set(9, 6, 'paper.2'); c.set(8, 6, 'paper.3');
  c.set(7, 6, 'paper.1');
  // stamp
  c.set(10, 9, 'vermilion.2'); c.set(11, 9, 'vermilion.3'); c.set(10, 10, 'vermilion.1');
  glint(c, 5, 7, 'paper.4');
}

export default [
  icon({ id: 'ref.item.tea_leaf', draw: teaLeaf }),
  icon({ id: 'ref.item.turnip', draw: turnip }),
  icon({ id: 'ref.item.fish', draw: fish }),
  icon({ id: 'ref.item.copper_ore', draw: copperOre }),
  icon({ id: 'ref.item.wooden_hoe', draw: woodenHoe }),
  icon({ id: 'ref.item.clay_jar', draw: clayJar }),
  icon({ id: 'ref.item.bun', draw: bun }),
  // Hand-placed ASCII: crisp facets are easier to place by hand than to compute.
  asciiSprite({
    id: 'ref.item.gem',
    anchor: 'tl',
    outline: true,
    legend: { w: 'white', a: 'plum.4', b: 'plum.3', c: 'plum.2', d: 'plum.1', e: 'plum.0', s: 'blossom.4' },
    rows: [
      '................',
      '................',
      '................',
      '.....bawabb.....',
      '....bbaaabbc....',
      '...bbbaaabbcc...',
      '..ccbbbaabbccd..',
      '..sbbccbbccdde..',
      '...bbcccccdde...',
      '....bccccdde....',
      '.....bccdde.....',
      '......bcde......',
      '.......cd.......',
      '................',
      '................',
      '................',
    ],
  }),
];
