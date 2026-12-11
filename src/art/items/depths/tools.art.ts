/**
 * Tool icons: six tiered tools x five tiers (baked per tier by remapping the `tool` ramp) + four single tools.
 * All held diagonally: handle butt at the bottom-left, head upper-right, hand at GRIP (3,12). See README.
 */
import { type PixelCanvas } from '@/art/kit';
import type { SpriteSource } from '@/core/art';
import { GRIP, TIERS, ai, handle, overlay, toolIcon, toolLegend, type Tier, TIER_ACCENT } from './lib';

type Acc = (typeof TIER_ACCENT)[Tier];

/** Shared haft: worn = hand-darkened ash, silver = vermilion-lacquered grip, moonsteel = pale ash + plum wrap. */
function haft(c: PixelCanvas, tier: Tier, top: number, x0 = 1, y0 = 14): void {
  const g: Record<Tier, [string, string, [string, string] | undefined]> = {
    worn: ['wood.3', 'wood.2', ['wood.2', 'wood.1']],
    copper: ['wood.4', 'wood.2', undefined],
    iron: ['wood.4', 'wood.2', ['indigo.3', 'indigo.1']],
    silver: ['wood.4', 'wood.2', ['vermilion.3', 'vermilion.1']],
    moonsteel: ['wood.5', 'wood.3', ['plum.3', 'plum.1']],
  };
  const [lit, dark, grip] = g[tier];
  handle(c, { top, lit, dark, grip, x0, y0 });
}

/** Paint by diagonal coordinates: s = x - y (along the handle, to the upper-right), p = x + y (across, to the lower-right). */
function diag(c: PixelCanvas, fn: (s: number, p: number, x: number, y: number) => string | null): void {
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const v = fn(x - y, x + y, x, y);
      if (v) c.set(x, y, v);
    }
}

/** Tier flourish dots: rust (worn) and the moonsteel spirit glint. */
function rust(c: PixelCanvas, tier: Tier, pts: Array<[number, number]>): void {
  if (tier !== 'worn') return;
  for (const [x, y] of pts) if (c.get(x, y)) c.set(x, y, 'clay.1');
}
function moonGlow(c: PixelCanvas, tier: Tier, x: number, y: number): void {
  if (tier === 'moonsteel') c.set(x, y, 'spirit.3');
}

// ------------------------------------------------------------------------------------------------ hoe
/** Hoe: a bent gooseneck plate dropping down-right from the haft top; bright honed edge at the bottom. */
function hoe(c: PixelCanvas, tier: Tier, acc: Acc): void {
  haft(c, tier, 6);
  overlay(c, toolLegend(acc), `
    ................
    ................
    ..........332...
    .........3..21..
    .........2.3321.
    ..........kK321.
    ............321.
    ...........3321.
    ...........3221.
    ...........g333.
    ................`);
  if (tier === 'worn') { c.set(14, 9, 0); c.set(13, 7, 'clay.1'); c.set(12, 5, 'clay.1'); c.set(13, 8, 'clay.2'); }
  if (tier === 'iron' || tier === 'silver') { c.set(12, 3, acc.r); }
  if (tier === 'copper') { c.set(9, 4, acc.K); }
  if (tier === 'moonsteel') { c.set(12, 6, 'spirit.2'); c.set(13, 9, 'spirit.3'); c.set(10, 2, 'spirit.3'); }
}

// ------------------------------------------------------------------------------------------------ kettle-can
/** Kettle-can: round-bellied kettle, long spout to the upper-right with a rose, wooden grip at the lower-left. */
function can(c: PixelCanvas, tier: Tier, acc: Acc): void {
  overlay(c, toolLegend(acc, { w: 'wood.4', W: 'wood.2', n: 'tool.0' }), `
    ................
    .............33.
    ............3321
    ...ww......321..
    ..w..WkKk..21...
    .w..3332221.1...
    .w.332222221....
    .w33222222211...
    .Wkkkkkkkkkkr...
    .W32222222211...
    .W3222222221n...
    ..W2222222211...
    ....1111111.....
    ................`);
  // rose holes
  c.set(13, 1, 'tool.2'); c.set(14, 2, 'tool.1');
  if (tier === 'worn') { c.set(4, 7, 'clay.1'); c.set(9, 10, 'clay.1'); c.set(10, 6, 'tool.1'); c.set(5, 11, 'tool.1'); }
  if (tier === 'moonsteel') { c.set(4, 6, 'spirit.3'); c.set(13, 1, 'spirit.2'); }
  if (tier === 'silver' || tier === 'iron') { c.set(3, 8, acc.r); c.set(11, 8, acc.r); }
}

// ------------------------------------------------------------------------------------------------ axe
/** Axe: a flared wedge on the upper-left of the haft top with a curved honed bit; a short poll lower-right. */
function axe(c: PixelCanvas, tier: Tier, acc: Acc): void {
  haft(c, tier, 5);
  diag(c, (s, p) => {
    // wedge from the bit (p small) to the eye (p ~ 16); centre line s = 6
    if (p < 8 || p > 18) return null;
    const half = p <= 10 ? 3.6 : p <= 15 ? 3.6 - (p - 10) * 0.5 : 1.1;
    if (Math.abs(s - 6.5) > half) return null;
    if (p <= 9) return 'tool.3';
    if (p >= 17) return 'tool.1';
    return s - 6.5 > half - 1.2 ? 'tool.1' : p <= 11 ? 'tool.2' : 'tool.2';
  });
  // eye + binding wedge where the haft passes through
  overlay(c, toolLegend(acc), `
    ................
    ................
    ................
    ................
    ..........k.....
    .........kK.....`);
  c.set(6, 3, 'tool.3'); c.set(7, 2, 'tool.3'); c.set(8, 1, acc.g);
  rust(c, tier, [[9, 4], [8, 6]]);
  if (tier === 'worn') c.set(6, 4, 0);
  moonGlow(c, tier, 7, 3);
}

// ------------------------------------------------------------------------------------------------ pickaxe
/** Pickaxe: a crescent bar across the haft top, both points honed, curving towards the upper-right. */
function pickaxe(c: PixelCanvas, tier: Tier, acc: Acc): void {
  haft(c, tier, 5);
  const head = (s: number, p: number): number | null => {
    if (p < 8 || p > 24) return null;
    const t = (p - 16) / 8;
    const d = s - (7.2 - t * t * 4.2);
    return Math.abs(d) > 1.6 - Math.abs(t) * 0.9 ? null : d;
  };
  diag(c, (s, p) => {
    const d = head(s, p);
    if (d === null) return null;
    if (Math.abs(p - 16) > 6.4) return 'tool.3';
    if (head(s + 1, p - 1) === null && p > 9 && p < 23) return 'tool.3'; // upper edge catches the light
    return d < -0.6 ? 'tool.1' : 'tool.2';
  });
  overlay(c, toolLegend(acc), `
    ................
    ................
    ................
    ................
    ..........k.....
    .........kK.....`);
  rust(c, tier, [[12, 7], [9, 2]]);
  moonGlow(c, tier, 10, 3);
}

// ------------------------------------------------------------------------------------------------ sickle
/** Sickle: short haft and a crescent hook arcing up and over to the right; inner (cutting) edge bright. */
const SICKLE_END = 385;
function sickle(c: PixelCanvas, tier: Tier, acc: Acc): void {
  haft(c, tier, 9);
  const cx = 10.2, cy = 7.2;
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const dx = x - cx, dy = y - cy;
      const r = Math.hypot(dx, dy);
      // screen angle, 0 = right, 90 = down; unwrap so the blade runs 135 (at the haft) -> 270 (top) -> 380 (tip)
      const a0 = Math.atan2(dy, dx) * 180 / Math.PI;
      const ang = a0 < 135 ? a0 + 360 : a0;
      const u = (ang - 135) / (SICKLE_END - 135);
      if (u < 0 || u > 1) continue;
      const outer = 5.3 - u * 1.1, inner = outer - (0.9 + 2.1 * Math.sin(Math.PI * Math.min(1, u * 0.95 + 0.12)));
      if (r > outer || r < inner) continue;
      c.set(x, y, r < inner + 0.9 ? 'tool.3' : r > outer - 0.9 ? 'tool.1' : 'tool.2');
    }
  overlay(c, toolLegend(acc), `
    ................
    ................
    ................
    ................
    ................
    ................
    ................
    ................
    ......kK........`);
  rust(c, tier, [[7, 4], [11, 2]]);
  moonGlow(c, tier, 8, 3);
}

// ------------------------------------------------------------------------------------------------ fishing rod
/** Fishing rod: long bamboo rod to the top-right corner, cork grip, reel and guides in tool metal, line + float. */
function rod(c: PixelCanvas, tier: Tier, acc: Acc): void {
  // rod: thick at the butt, a single px towards the tip
  for (let i = 0; i <= 13; i++) {
    const x = 1 + i, y = 14 - i;
    c.set(x, y, i < 4 ? 'wood.4' : 'bamboo.3');
    if (i < 8) c.set(x + 1, y, i < 4 ? 'wood.2' : 'bamboo.1');
  }
  c.set(1, 14, 'wood.3'); c.set(2, 14, 'wood.1');
  // ferrule bands and guides
  for (const [x, y] of [[6, 9], [10, 5]] as const) { c.set(x, y, 'tool.3'); c.set(x + 1, y, 'tool.1'); }
  c.set(9, 7, 'bamboo.1');
  // reel hanging under the grip
  c.set(5, 12, 'tool.3'); c.set(6, 12, 'tool.2'); c.set(5, 13, 'tool.2'); c.set(6, 13, 'tool.1'); c.set(7, 13, 'tool.2');
  c.set(14, 9, 'vermilion.3'); c.set(13, 10, 'vermilion.2'); c.set(14, 10, 'vermilion.2'); c.set(15, 10, 'vermilion.1');
  c.set(14, 11, 'paper.4'); c.set(13, 11, 'paper.3'); c.set(15, 11, 'paper.2');
  if (tier === 'worn') { c.set(10, 5, 'straw.2'); c.set(11, 5, 'straw.0'); }
  if (tier === 'moonsteel') { c.set(14, 9, 'spirit.3'); c.set(13, 10, 'spirit.2'); c.set(14, 10, 'spirit.2'); c.set(15, 10, 'spirit.1'); }
  void acc;
}

/** The fishing line, drawn after the outline so it stays a single hair-thin pixel column. */
function rodLine(c: PixelCanvas): void {
  for (let y = 2; y <= 8; y++) c.set(14, y, 'mist.1');
}

// ------------------------------------------------------------------------------------------------ single tools
const shears = ai('item.shears', {
  3: 'iron.3', 2: 'iron.2', 1: 'iron.1', k: 'vermilion.2', K: 'vermilion.1', r: 'straw.3', b: 'iron.2', B: 'iron.1',
}, `
    ................
    ............3...
    ...........32...
    ..........321...
    .........321..3.
    ........321..32.
    .......321..321.
    ......r21..321..
    .....k1...321...
    ....kK...r21....
    ...kK...k1......
    ..kK...kK.......
    .bK...kK........
    .b...kK.........
    .BbbbK..........
    ................`, { meta: { grip: [3, 11] } });

const pail = ai('item.milk_pail', {
  a: 'cedar.4', b: 'cedar.3', c: 'cedar.2', d: 'cedar.1', h: 'straw.3', H: 'straw.2', j: 'straw.1', i: 'iron.2', I: 'iron.1', m: 'mist.4', M: 'mist.3', n: 'mist.2',
}, `
    ................
    .....hHHHHh.....
    ....h......j....
    ...h........j...
    ..H..........j..
    ..hmmmmmmmmmnj..
    ..abMmmmmmmnccj.
    ..abbbbbbbbccd..
    ..iiiiiiiiiiIi..
    ...abbbbbbccd...
    ...abbbbbbccd...
    ...iiiiiiiiIi...
    ....abbbbbcd....
    ....dddddddd....
    ................
    ................`);

const net = ai('item.bug_net', {
  a: 'bamboo.4', b: 'bamboo.2', g: 'mist.4', G: 'mist.3', h: 'mist.2', r: 'bamboo.3', R: 'bamboo.1', k: 'vermilion.2',
}, `
    ................
    .........rrrr...
    ........rgggGr..
    .......rggGgGhR.
    .......rgGgGhhR.
    .......rGgGhhhR.
    .......rgGhhhR..
    ........kRhRR...
    .......ab.......
    ......ab........
    .....ab.........
    ....ab..........
    ...ab...........
    ..ab............
    .ab.............
    ................`, { meta: { grip: [...GRIP] } });

const lantern = ai('item.hand_lantern', {
  a: 'bamboo.4', b: 'bamboo.2', s: 'straw.2', S: 'straw.0', A: 'amber.4', B: 'amber.3', C: 'amber.2', D: 'amber.1', r: 'vermilion.2', R: 'vermilion.1', w: 'wood.1', y: 'amber.0',
}, `
    ................
    ........abbbbs..
    .......ab....s..
    ......ab....wSw.
    .....ab....BAAB.
    ....ab....BAABCC
    ...ab.....yyyyyy
    ..ab......BAABCD
    .ab.......BABCCD
    ab.........BCCD.
    ...........wSw..
    ............r...
    ............R...
    ................
    ................
    ................`, { meta: { grip: [1, 8], light: { radius: 80, color: 'amber' } } });

const KINDS: Record<string, (c: PixelCanvas, tier: Tier, acc: Acc) => void> = {
  hoe, watering_can: can, axe, pickaxe, sickle, fishing_rod: rod,
};
const tiered: SpriteSource[] = [];
for (const [kind, fn] of Object.entries(KINDS))
  for (const t of TIERS) tiered.push(toolIcon(`item.${kind}_${t}`, t, fn, kind === 'watering_can' ? { grip: [1, 8] } : {}, kind === 'fishing_rod' ? rodLine : undefined));

export default [...tiered, shears, pail, net, lantern];
