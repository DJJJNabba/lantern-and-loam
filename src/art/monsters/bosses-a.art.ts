/**
 * Bosses of the upper Stair, part 1: The Brine Crock (floor 10) and Old Gutterwhisker (floor 20).
 * Anim names: idle, move, intro, phase, hurt, die, and per attack `<attackId>.windup` (held telegraph, loop:false)
 * + `<attackId>` (events). Phase two: every anim also as `p2.<name>`. See README.md.
 */
import { Mask, PixelCanvas } from '@/art/kit';
import { contactLine } from '@/art/kit';
import { C, E, P, R, blob, curve, dots, hold, monster, shearInto, shockRing, withP2, type Pose } from './lib';

// ---------------------------------------------------------------------------------------------- the brine crock 48x48
/**
 * k lid lift (px) · g eye glow (0..2) · s squash · y hop height · r lid rattle offset · v 'sealed' (intro, eyes hidden)
 * / 'tilt' (k2 = tilt amount) / 'spray' / 'call' (lid flung high) / 'broken' (death) · t feet · w shockwave ring ·
 * p2 cracked lid, seeping brine.
 */
interface CrockPose extends Pose { r?: number; w?: number; tilt?: number }
function crockBody(c: PixelCanvas, p: CrockPose): void {
  const sq = p.s ?? 0, lift = p.y ?? 0, dx = p.x ?? 0, lid = p.k ?? 2, g = p.g ?? 0, t = p.t ?? 0;
  const cx = 24 + dx, base = 44.5 - lift;
  const ry = 13.5 * (1 + sq * 0.22), rx = 13.5 * (1 - sq * 0.16), cy = base - ry;
  // stubby clay feet
  for (const [fx, ph] of [[-8, 0], [7, 1]] as const) {
    const up = (t + ph) % 2 && t ? 1 : 0;
    blob(c, E(c, cx + fx, base + 0.5 - up, 3.2, 2.2), 'clay', { from: ph ? 0 : 1, to: ph ? 2 : 3 });
  }
  const body = E(c, cx, cy, rx, ry).union(E(c, cx, cy - ry * 0.3, rx + 1, ry * 0.65));
  blob(c, body, 'clay', { ambient: 0.28 });
  // glaze over the shoulder with drips
  const gy = cy - ry * 0.5;
  const glaze = body.intersect(Mask.fromFn(c.w, c.h, (x, y) => y < gy + [0, 3, 1, 5, 0, 2, 4, 1, 0][(x - Math.round(dx) + 90) % 9]));
  blob(c, glaze, p.p2 ? ['ink.1', 'earth.0', 'earth.1', 'earth.2', 'earth.3'] : 'earth', { from: 0, to: 4, ambient: 0.3 });
  // painted band: ring-and-dot crest of the builders
  const bandY = Math.round(cy + ry * 0.35);
  for (let x = Math.round(cx - rx + 3); x <= Math.round(cx + rx - 3); x++) if (body.has(x, bandY)) c.set(x, bandY, x % 6 === 0 ? 'paper.3' : 'clay.0');
  dots(c, [[cx - 1, bandY + 2, 'paper.3'], [cx, bandY + 2, 'paper.3'], [cx - 2, bandY + 3, 'paper.2'], [cx + 1, bandY + 3, 'paper.2'], [cx - 1, bandY + 4, 'paper.3'], [cx, bandY + 4, 'paper.3'], [cx - 1, bandY + 3, 'vermilion.2'], [cx, bandY + 3, 'vermilion.2']]);
  // phase two: a crack down the belly seeping brine
  if (p.p2) {
    const cracks: Array<Array<[number, number]>> = [
      [[cx + 5, cy - 10], [cx + 3, cy - 6], [cx + 6, cy - 2], [cx + 4, cy + 2], [cx + 6, cy + 6]],
      [[cx - 8, cy - 7], [cx - 6, cy - 3], [cx - 9, cy + 1]],
    ];
    for (const cr of cracks) for (let i = 0; i < cr.length - 1; i++) c.line(Math.round(cr[i][0]), Math.round(cr[i][1]), Math.round(cr[i + 1][0]), Math.round(cr[i + 1][1]), 'ink.0');
    // brine weeping out of the cracks, pooling at the feet
    dots(c, [[cx + 6, Math.round(cy + 7), 'bamboo.4'], [cx + 6, Math.round(cy + 8), 'bamboo.3'], [cx + 7, Math.round(cy - 1), 'bamboo.4'], [cx + 7, Math.round(cy), 'bamboo.3'], [cx - 9, Math.round(cy + 2), 'bamboo.4'], [cx - 9, Math.round(cy + 3), 'bamboo.3']]);
    if (!lift) for (let x = -10; x <= 12; x++) if (!c.get(cx + x, Math.round(base + 1))) c.set(cx + x, Math.round(base + 1), Math.abs(x) > 8 ? 'bamboo.2' : 'bamboo.3');
  }
  // neck + rope
  const ny = Math.round(cy - ry + 1);
  blob(c, R(c, Math.round(cx - 7), ny - 2, 14, 3), 'clay', { from: 1, to: 3, flat: 1 });
  for (let x = Math.round(cx - 7); x < Math.round(cx + 7); x++) c.set(x, ny, x % 2 ? 'straw.2' : 'straw.3');
  dots(c, [[cx + 6, ny + 1, 'straw.2'], [cx + 6, ny + 2, 'straw.3'], [cx + 7, ny + 3, 'straw.2']]);
  // gap under the lid + eyes
  const lidY = ny - 3 - lid;
  if (lid > 0) {
    c.rect(Math.round(cx - 7), lidY + 2, 14, lid + 1, 'ink.0');
    if (p.v !== 'sealed' && p.e !== 'h') {
      const ey = lidY + 2 + Math.max(0, Math.floor((lid - 2) / 2));
      const col = p.e === 'x' ? 'clay.0' : p.p2 ? (g >= 2 ? 'ember.3' : 'ember.2') : g >= 2 ? 'amber.4' : g ? 'amber.3' : 'amber.2';
      for (const ex of [cx - 4, cx + 2]) {
        if (p.e === 'x') { dots(c, [[ex, ey, col], [ex + 1, ey + 1, col], [ex + 1, ey, col], [ex, ey + 1, col]]); continue; }
        c.rect(ex, ey, 2, Math.min(2, lid), col);
        if (g >= 2) { c.set(ex - 1, ey, p.p2 ? 'ember.1' : 'amber.2'); c.set(ex + 2, ey, p.p2 ? 'ember.1' : 'amber.2'); }
      }
    }
  }
  // wooden lid, rattling, with the wax toad seal
  const lx = cx + (p.r ?? 0);
  const lidM = E(c, lx, lidY + 1, 9.6, 3);
  blob(c, lidM, 'wood', { from: 1, to: 5, flat: 1 });
  c.hline(Math.round(lx - 8), Math.round(lx + 8), lidY + 3, 'wood.1');
  if (p.p2) {
    // a bite out of the lid's right side and a crack across it
    c.paintMask(P(c, [[lx + 3, lidY - 3], [lx + 10, lidY - 3], [lx + 10, lidY + 4], [lx + 6, lidY + 4], [lx + 5, lidY + 1]]).intersect(lidM), 0);
    c.line(Math.round(lx - 2), lidY, Math.round(lx + 5), lidY + 2, 'wood.0');
  }
  // the wax toad: a squat red-wax toad sculpted on top of the lid
  const tx = Math.round(lx - 1), ty = lidY - 1;
  const toad = E(c, tx, ty, 3.6, 2.2).union(E(c, tx - 2, ty - 2, 1.2, 1.1)).union(E(c, tx + 1.5, ty - 2, 1.2, 1.1));
  blob(c, toad, 'vermilion', { from: 1, to: 4 });
  dots(c, [[tx - 2, ty - 2, 'ink.0'], [tx + 1, ty - 2, 'ink.0'], [tx - 1, ty + 1, 'vermilion.1']]);
}
function brineCrock(c: PixelCanvas, p: CrockPose): void {
  if (p.v === 'tilt' || p.v === 'spray') {
    const tmp = new PixelCanvas(c.w, c.h);
    crockBody(tmp, p);
    shearInto(c, tmp, (p.tilt ?? 0.18), 44);
    if (p.v === 'spray') {
      // brine jet from the tipped mouth toward the front-left
      const mx = 12 - (p.tilt ?? 0.18) * 10, my = 12;
      const jet = new Mask(c.w, c.h);
      curve(jet, [mx + 6, my + 2], [mx - 2, my + 6], [1, my + 16 + (p.k ?? 0)], 2.2, 3.2);
      blob(c, jet, ['water.2', 'water.3', 'water.4', 'bamboo.4', 'water.5'], { ambient: 0.4 });
      dots(c, [[3, my + 10, 'water.5'], [6, my + 20, 'bamboo.4'], [1, my + 22, 'water.4'], [9, my + 23, 'water.5']]);
    }
  } else crockBody(c, p);
  if (p.w) shockRing(c, 24, 45, 11 + p.w * 6, 2 + p.w, ['paper.3', 'earth.3']);
  if (p.v === 'call') dots(c, [[10, 6, 'straw.4'], [9, 8, 'straw.3'], [38, 6, 'straw.4'], [39, 8, 'straw.3'], [24, 1, 'straw.4']]);
}

const crockAnims = withP2<CrockPose>({
  idle: { fps: 3, poses: [{ k: 3 }, { k: 4, s: -0.03 }] },
  move: { fps: 8, poses: [{ k: 3, t: 1 }, { k: 4, t: 2, y: 2 }, { k: 3, t: 3 }, { k: 4, t: 4, y: 2 }] },
  'lid_slam.windup': { fps: 10, loop: false, poses: hold([{ k: 4, s: -0.2, g: 1 }], { k: 5, s: -0.38, g: 2, r: -1 }, { k: 5, s: -0.38, g: 2, r: 1 }, 10) },
  lid_slam: { fps: 10, loop: false, events: { 3: 'impact' }, poses: [{ k: 4, s: 0.3, y: 6, g: 2 }, { k: 6, s: 0.2, y: 10, g: 2 }, { k: 4, y: 4, g: 1 }, { k: 1, s: -0.35, w: 1 }, { k: 2, s: -0.15, w: 2 }, { k: 2 }] },
  'brine_spray.windup': { fps: 8, loop: false, poses: hold([{ v: 'tilt', tilt: 0.1, k: 3, g: 1 }], { v: 'tilt', tilt: 0.2, k: 4, g: 2 }, { v: 'tilt', tilt: 0.22, k: 4, g: 2, r: -1 }) },
  brine_spray: { fps: 10, events: { 0: 'fire' }, poses: [{ v: 'spray', tilt: 0.22, k: 5, g: 2 }, { v: 'spray', tilt: 0.24, k: 6, g: 2 }, { v: 'spray', tilt: 0.22, k: 5, g: 2, r: 1 }] },
  'call_the_jars.windup': { fps: 12, loop: false, poses: hold([{ k: 3, g: 1 }], { k: 5, r: -2, g: 2 }, { k: 2, r: 2, g: 2, x: 1 }, 14) },
  call_the_jars: { fps: 8, loop: false, events: { 1: 'summon' }, poses: [{ k: 8, g: 2, s: 0.15 }, { v: 'call', k: 10, g: 2, s: 0.2 }, { k: 6, g: 1 }, { k: 2 }] },
  hurt: { fps: 8, loop: false, poses: [{ k: 4, e: 'x', s: -0.12, x: 1 }, { k: 3, e: 'x' }] },
});
const crockSrc = monster<CrockPose>({
  id: 'monster.brine_crock', w: 48, h: 48, draw: brineCrock,
  meta: { shadowW: 30, boss: true, muzzle: [-14, -32], light: { radius: 30, color: [1.0, 0.72, 0.35], intensity: 0.35 } },
  anims: {
    ...crockAnims,
    intro: { fps: 6, loop: false, events: { 4: 'roar' }, poses: [{ v: 'sealed', k: 0 }, { v: 'sealed', k: 0, r: -1 }, { v: 'sealed', k: 0, r: 1 }, { k: 3, g: 1 }, { k: 6, g: 2, s: 0.15 }, { k: 2 }] },
    phase: { fps: 6, loop: false, events: { 2: 'crack' }, poses: [{ k: 3, e: 'x', s: -0.2 }, { k: 5, g: 2, s: 0.1 }, { k: 2, g: 2, p2: true, s: -0.1 }, { k: 2, g: 1, p2: true }] },
  },
  die: { pose: { k: 0, e: 'h', p2: true }, poof: 'shard', inks: ['clay.3', 'clay.2', 'earth.2'], frames: 6, fps: 8, r: 14 },
});

// ---------------------------------------------------------------------------------------------- old gutterwhisker 64x48
/**
 * Blind cave salamander, facing left. b barbel angle (-1 raised .. 0 hanging .. 1 swept back) · g throat swell /
 * tell glow · v 'swim' (only the back above the water line) / 'rear' (k height) / 'spit' / 'flat' (stranded) ·
 * t gait · w splash ring · p2 on land, drier and angrier.
 */
interface WhiskerPose extends Pose { b?: number; w?: number }
function gutterwhisker(c: PixelCanvas, p: WhiskerPose): void {
  const dx = p.x ?? 0, v = p.v ?? 'stand', rear = v === 'rear' ? p.k ?? 1 : 0, t = p.t ?? 0, g = p.g ?? 0, flat = v === 'flat';
  const skin = p.p2 ? ['earth.1', 'clay.1', 'blossom.1', 'blossom.2', 'blossom.3', 'paper.2'] : ['blossom.1', 'blossom.2', 'blossom.3', 'blossom.4', 'blossom.5', 'paper.4'];
  const gy = 45.5;
  const draw = (cv: PixelCanvas): void => {
    // legs (stubby, splayed)
    if (!flat)
      for (const [lx, ph, back] of [[22, 0, 0], [46, 1, 0], [26, 1, 1], [50, 0, 1]] as const) {
        const up = (t + ph) % 2 && t ? 1 : 0;
        const leg = C(cv, lx + dx, gy - 6 - rear * (lx < 30 ? 4 : 0), lx + dx - 2 + up, gy - up, 2.2, 1.6);
        blob(cv, leg, back ? skin.slice(0, 3) : skin.slice(1, 5), { ambient: 0.3 });
        dots(cv, [[lx + dx - 4 + up, gy - up, skin[2]], [lx + dx - 2 + up, gy + 0 - up, skin[3]], [lx + dx + 0 + up, gy - up, skin[2]]]);
      }
    // tail, body, head (body arches up when rearing)
    const bodyY = gy - 8 + (flat ? 3 : 0);
    const tail = new Mask(cv.w, cv.h);
    curve(tail, [50 + dx, bodyY], [58 + dx, bodyY - 1 + (t % 2)], [63, bodyY - 6 + (t % 2) * 2], 5.5, 1.2);
    const body = C(cv, 27 + dx, bodyY - rear * 6, 50 + dx, bodyY, flat ? 9 : 8, 6.5);
    blob(cv, tail.union(body), skin, { ambient: 0.3, flat: flat ? 0.5 : 0 });
    // mottling along the back
    for (const [mx, my] of [[29, -6], [34, -3], [37, -6], [43, -5], [47, -2], [50, -5], [56, -3]]) {
      const yy = bodyY + my - (mx < 34 ? rear * 4 : 0);
      dots(cv, [[mx + dx, yy, skin[1]], [mx + dx + 1, yy, skin[1]], [mx + dx, yy + 1, skin[0]], [mx + dx + 1, yy + 1, skin[1]], [mx + dx + 2, yy, skin[2]]]);
    }
    // pale belly line
    cv.hline(Math.round(26 + dx), Math.round(48 + dx), Math.round(bodyY + 5), skin[5]);
    // broad flat head
    const hx = 16 + dx, hy = bodyY - 2 - rear * 10;
    const head = E(cv, hx, hy, 11, flat ? 5.5 : 6.5).union(E(cv, hx - 4, hy + 1.5, 8, flat ? 4.5 : 5));
    blob(cv, head, skin, { ambient: 0.32, flat: 0.4 });
    contactLine(cv, head, tail.union(body), -2);
    // feathery gill frills behind the head (accent)
    for (let i = 0; i < 3; i++) {
      const fx = hx + 9 + i * 1.5, fy = hy - 5 + i * 3.5;
      const droop = p.p2 ? 2 : 0;
      const frill = C(cv, fx, fy, fx + 4, fy - 3 + i * 2 + droop, 1.4, 0.6);
      blob(cv, frill, 'vermilion', { from: 1, to: 4 });
    }
    // wide mouth, open for spit
    const my = Math.round(hy + 2.5);
    if (v === 'spit') { cv.paintMask(P(cv, [[hx - 11, my - 1], [hx + 1, my], [hx - 9, my + 3]]), 'ink.0'); dots(cv, [[hx - 13, my - 1, 'water.5'], [hx - 14, my - 1, 'water.4'], [hx - 13, my, 'water.4']]); }
    else { cv.line(Math.round(hx - 11), my + 1, Math.round(hx + 4), my + 2, 'blossom.0'); cv.set(Math.round(hx + 5), my + 1, 'blossom.0'); }
    // small milky blind eyes, ringed
    const ex = Math.round(hx - 5), ey = Math.round(hy - 4);
    if (p.e === 'x') dots(cv, [[ex, ey, 'blossom.0'], [ex + 1, ey + 1, 'blossom.0'], [ex + 2, ey, 'blossom.0']]);
    else {
      const ec = p.p2 && g ? 'ember.3' : 'mist.4';
      dots(cv, [[ex - 1, ey, 'blossom.1'], [ex, ey - 1, 'blossom.1'], [ex + 1, ey - 1, 'blossom.1'], [ex + 2, ey, 'blossom.1'], [ex, ey, ec], [ex + 1, ey, ec], [ex, ey + 1, 'mist.2'], [ex + 1, ey + 1, ec]]);
    }
    // throat sac
    if (g && v !== 'swim') blob(cv, E(cv, hx - 2, hy + 5 + g, 5 + g, 2.4 + g), ['blossom.2', 'blossom.3', 'blossom.4', 'paper.4'], {});
    // barbels: two long wet ropes from the mouth corners
    const b = p.b ?? 0;
    for (const [ox, len] of [[-10, 18], [-5, 13]] as const) {
      const bx = hx + ox, by = my + 1;
      const tipA = b < 0 ? [bx - 4 - len * 0.2, by - 16 * -b] : [bx - len * (1 - b * 0.55), by + 7 - b * 10];
      const bar = new Mask(cv.w, cv.h);
      curve(bar, [bx, by], [bx - len * 0.55, by + 4 + b * -5], [Math.max(1, tipA[0]), Math.min(gy + 1, tipA[1])], 1.6, 0.7);
      blob(cv, bar, ['vermilion.0', 'vermilion.1', 'blossom.1', 'blossom.2'], { ambient: 0.3 });
    }
  };
  if (v === 'swim') {
    const tmp = new PixelCanvas(c.w, c.h);
    draw(tmp);
    const wl = 38;
    c.blit(tmp, 0, 0, { mask: Mask.fromFn(c.w, c.h, (_x, y) => y < wl) });
    for (let x = 2; x < 62; x++) if (tmp.get(x, wl) || tmp.get(x, wl - 1)) c.set(x, wl, (x + t) % 4 ? 'water.4' : 'water.5');
    dots(c, [[6, wl - 1, 'water.5'], [58, wl - 1, 'water.5']]);
    if (g) dots(c, [[8, wl - 4, 'water.5'], [10, wl - 7, 'water.4'], [20, wl - 5, 'water.5'], [44, wl - 4, 'water.5']]);
  } else draw(c);
  if (p.w) shockRing(c, 32, 45, 18 + p.w * 6, 2 + p.w, ['water.5', 'water.4']);
}

const whiskerAnims = withP2<WhiskerPose>({
  idle: { fps: 3, poses: [{ b: 0 }, { b: 0.15, t: 0 }] },
  move: { fps: 6, poses: [{ t: 1, b: 0.3 }, { t: 2, b: 0.4, x: -1 }, { t: 3, b: 0.3, x: -1 }, { t: 4, b: 0.2 }] },
  'whisker_sweep.windup': { fps: 8, loop: false, poses: hold([{ v: 'swim', g: 1, b: -0.4 }], { g: 1, b: -1, e: 'w' }, { g: 1, b: -1, x: 1, e: 'w' }) },
  whisker_sweep: { fps: 12, loop: false, events: { 1: 'impact' }, poses: [{ b: -0.5 }, { b: 0 }, { b: 0.5 }, { b: 1 }, { b: 0.5 }] },
  'spit_volley.windup': { fps: 8, loop: false, poses: hold([{ g: 1 }], { g: 2 }, { g: 2, x: 1 }) },
  spit_volley: { fps: 8, loop: false, events: { 0: 'fire', 2: 'fire', 4: 'fire' }, poses: [{ v: 'spit', g: 1 }, { g: 1 }, { v: 'spit', g: 1, x: 1 }, { g: 1 }, { v: 'spit' }, {}] },
  'belly_flop.windup': { fps: 8, loop: false, poses: hold([{ v: 'rear', k: 0.5 }], { v: 'rear', k: 1, b: -0.5 }, { v: 'rear', k: 1.1, b: -0.6, x: 1 }) },
  belly_flop: { fps: 10, loop: false, events: { 1: 'impact' }, poses: [{ v: 'rear', k: 1.3 }, { v: 'flat', w: 1, b: 1 }, { v: 'flat', w: 2, b: 1 }, { v: 'flat', e: 'x', b: 1 }] },
  'belly_flop.stranded': { fps: 3, poses: [{ v: 'flat', e: 'x', b: 1 }, { v: 'flat', e: 'x', b: 0.8, t: 1 }] },
  swim: { fps: 4, poses: [{ v: 'swim', t: 0 }, { v: 'swim', t: 1 }, { v: 'swim', t: 2 }, { v: 'swim', t: 3 }] },
  hurt: { fps: 8, loop: false, poses: [{ e: 'x', x: 1, b: 0.6 }, { e: 'x', b: 0.3 }] },
});
const whiskerSrc = monster<WhiskerPose>({
  id: 'monster.old_gutterwhisker', w: 64, h: 48, draw: gutterwhisker,
  meta: { shadowW: 44, boss: true, muzzle: [-24, -20], projectile: 'fx.proj.water_bead' },
  anims: {
    ...whiskerAnims,
    intro: { fps: 6, loop: false, events: { 3: 'roar' }, poses: [{ v: 'swim', t: 0 }, { v: 'swim', t: 1, g: 1 }, { b: -0.6, g: 1 }, { v: 'rear', k: 0.6, b: -1, g: 2 }, { b: 0 }] },
    phase: { fps: 6, loop: false, events: { 2: 'drain' }, poses: [{ v: 'swim', t: 2, e: 'x' }, { v: 'flat', e: 'x', b: 1 }, { v: 'rear', k: 0.8, p2: true, g: 1, b: -1 }, { p2: true, g: 1 }] },
  },
  die: { pose: { v: 'flat', e: 'x', b: 1, p2: true }, poof: 'drop', inks: ['water.5', 'blossom.4', 'blossom.2'], frames: 6, fps: 8, r: 18 },
});

export default [crockSrc, whiskerSrc];
