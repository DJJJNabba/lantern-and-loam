/**
 * Bosses, part 2: The Unlit Keeper (floor 30) and The Fogwright (floor 40). Same anim naming as bosses-a.
 */
import { Mask, PixelCanvas } from '@/art/kit';
import { C, E, P, blob, curve, dots, hold, isEmissive, monster, shockRing, withP2, type Pose } from './lib';

// ---------------------------------------------------------------------------------------------- the unlit keeper 64x64
/**
 * An empty lamplighter's coat and hat. a pole pose: 'rest' | 'raise' | 's1' | 's2' | 's3' (sweep) | 'thrust' | 'up'
 * · k coat swell (inhale, 0..2) · g hook glint · y bob · v 'pile' (collapsed coat) / 'rise' (k 0..2) / 'kick' /
 * 'douse' (exhale burst) · line (hook line drawn) · p2 blue fire in the cage, eyes lit.
 */
interface KeeperPose extends Pose { a?: string; line?: number }
const POLE: Record<string, { hand: [number, number]; ang: number; up: number; down: number }> = {
  rest: { hand: [21, 40], ang: -12, up: 34, down: 14 },
  raise: { hand: [27, 30], ang: 28, up: 28, down: 12 },
  s1: { hand: [22, 34], ang: -62, up: 26, down: 10 },
  s2: { hand: [20, 40], ang: -100, up: 24, down: 8 },
  s3: { hand: [24, 44], ang: -140, up: 22, down: 8 },
  thrust: { hand: [22, 38], ang: -90, up: 22, down: 12 },
  up: { hand: [22, 36], ang: -4, up: 34, down: 12 },
};
function keeper(c: PixelCanvas, p: KeeperPose): void {
  const lift = p.y ?? 0, k = p.k ?? 0, dx = p.x ?? 0, v = p.v;
  const cx = 34 + dx, hem = 60 - lift;
  if (v === 'pile' || (v === 'rise' && (p.k ?? 0) < 1)) {
    const h = v === 'rise' ? 6 : 3;
    const pile = E(c, cx, 60 - h / 2, 13, h).union(E(c, cx - 6, 59, 6, 2.5));
    blob(c, pile, 'indigo', { from: 0, to: 3, ambient: 0.3 });
    c.line(cx - 10, 59, cx + 9, 58, 'straw.2');
    const hat = E(c, cx + 5, 55 - h, 9, 2.4).union(E(c, cx + 5, 52 - h, 4.5, 3.2));
    blob(c, hat, 'wood', { from: 0, to: 3, flat: 0.5 });
    c.hline(cx + 1, cx + 9, 53 - h, 'straw.2');
    // the pole lying beside it, cage on its side
    c.line(4, 61, 46, 62, 'wood.2'); c.line(4, 62, 46, 63, 'wood.1');
    return;
  }
  const swell = k * 1.6;
  // --- pole (behind the sleeve)
  const pose = POLE[p.a ?? 'rest'];
  const [hx0, hy0] = pose.hand;
  const hx = hx0 + dx, hy = hy0 - lift;
  const rad = (pose.ang * Math.PI) / 180;
  const ux = Math.sin(rad), uy = -Math.cos(rad);
  const tx = hx + ux * pose.up, ty = hy + uy * pose.up, bx = hx - ux * pose.down, by = hy - uy * pose.down;
  const pole = C(c, bx, by, tx, ty, 1, 0.8);
  blob(c, pole, 'wood', { from: 1, to: 4 });
  // hook + hanging lamp-cage
  const hk = new Mask(c.w, c.h);
  curve(hk, [tx, ty], [tx - 3, ty - 2], [tx - 4, ty + 1], 0.7, 0.6);
  blob(c, hk, 'iron', { from: 0, to: 3 });
  if (p.g) dots(c, [[Math.round(tx - 4), Math.round(ty - 2), 'white'], [Math.round(tx - 5), Math.round(ty - 1), 'snow.2'], [Math.round(tx - 3), Math.round(ty - 3), 'snow.2']]);
  const kx = Math.round(tx - 4), ky = Math.round(ty + 2);
  c.vline(kx, ky - 1, ky, 'iron.1');
  const cage = { x: kx - 3, y: ky + 1, w: 7, h: 8 };
  if (p.p2) {
    const fire = E(c, kx + 0.5, cage.y + 4.5, 2.6, 3.4);
    blob(c, fire, 'spirit', { from: 0, to: 3 });
    dots(c, [[kx, cage.y + 3, 'white'], [kx + 1, cage.y + 1, 'spirit.3'], [kx - 1, cage.y + 2, 'spirit.2']]);
  }
  c.strokeRect(cage.x, cage.y, cage.w, cage.h, 'iron.2');
  c.vline(kx, cage.y, cage.y + cage.h - 1, 'iron.1');
  c.hline(cage.x - 1, cage.x + cage.w, cage.y - 1, 'iron.3');
  c.hline(cage.x, cage.x + cage.w - 1, cage.y + cage.h, 'iron.1');
  if (p.line) for (let x = Math.round(kx - 4); x >= 0; x -= 2) c.set(x, ky + 4, p.line > 1 ? 'paper.4' : 'paper.2');
  // --- coat: long, flared, tattered hem floating above the floor
  const coat = P(c, [[cx - 6 - swell, 23 - lift], [cx + 6 + swell, 23 - lift], [cx + 9 + swell, 38 - lift], [cx + 11 + swell * 1.5, hem], [cx - 11 - swell * 1.5, hem], [cx - 9 - swell, 38 - lift]]);
  let hemCut = new Mask(c.w, c.h);
  for (let i = -3; i <= 3; i++) hemCut = hemCut.union(P(c, [[cx + i * 3.4 - 1.6, hem + 1], [cx + i * 3.4, hem - 3], [cx + i * 3.4 + 1.6, hem + 1]]));
  const coatM = coat.subtract(hemCut);
  blob(c, coatM, 'indigo', { from: 0, to: 4, ambient: 0.3 });
  // front opening with straw piping and the dark inside
  c.line(cx - 2, 26 - lift, cx - 3, hem - 2, 'straw.2');
  c.line(cx - 1, 27 - lift, cx - 1, hem - 2, 'ink.0');
  for (const yy of [30, 36, 42]) c.set(cx - 3, yy - lift, 'straw.3');
  if (p.p2) for (let x = -11; x <= 11; x += 2) if (coatM.has(cx + x, hem - 2)) c.set(cx + x, hem - 1 - ((x + 11) % 4 ? 0 : 1), 'spirit.1');
  // --- sleeve to the pole hand, empty cuff
  const sleeve = C(c, cx - 4, 26 - lift, hx + 1.5, hy + (p.a === 'raise' ? 1 : -1), 3.2, 2.6);
  blob(c, sleeve, 'indigo', { from: 1, to: 4, ambient: 0.32 });
  c.paintMask(E(c, hx + 0.5, hy, 1.6, 1.6), 'ink.0');
  // far sleeve hanging empty (kick: flung out)
  const far = v === 'kick' ? C(c, cx + 5, 26 - lift, cx + 14, 36 - lift, 2.6, 2.2) : C(c, cx + 5, 26 - lift, cx + 7, 40 - lift, 2.6, 2.2);
  blob(c, far.subtract(coatM), 'indigo', { from: 0, to: 2 });
  // --- collar, hat, and the dark under the brim
  const hatY = 14 - lift - (k ? 1 : 0) - (v === 'douse' ? 2 : 0);
  const collar = E(c, cx, 23 - lift, 6.5 + swell * 0.5, 2.6);
  blob(c, collar, 'indigo', { from: 2, to: 4 });
  c.paintMask(E(c, cx - 1, 20 - lift, 5, 3.4), 'ink.0');
  const ey = 20 - lift, eyeC = p.e === 'x' ? 'ink.1' : p.p2 ? 'spirit.3' : k ? 'paper.4' : 'paper.2';
  dots(c, [[cx - 4, ey, eyeC], [cx, ey, eyeC]]);
  if (p.p2 && p.e !== 'x') dots(c, [[cx - 4, ey + 1, 'spirit.1'], [cx, ey + 1, 'spirit.1']]);
  const brim = E(c, cx, hatY + 3, 11, 2.6);
  const crown = E(c, cx + 0.5, hatY - 1, 5.4, 4.2);
  blob(c, crown, 'wood', { from: 0, to: 3, ambient: 0.3 });
  blob(c, brim, 'wood', { from: 0, to: 4, flat: 1, ambient: 0.3 });
  c.hline(cx - 5, cx + 5, hatY + 1, 'straw.2');
  c.set(cx - 5, hatY + 1, 'straw.3');
  // inhale / exhale motes
  if (k) for (let i = 0; i < 8; i++) {
    const a = i * 0.8, r = 22 - k * 6;
    dots(c, [[Math.round(cx + Math.cos(a) * r), Math.round(32 - lift + Math.sin(a) * r * 0.8), 'ink.0']]);
  }
  if (v === 'douse') for (let i = 0; i < 10; i++) {
    const a = i * 0.63, r = 24;
    dots(c, [[Math.round(cx + Math.cos(a) * r), Math.round(30 + Math.sin(a) * r * 0.8), 'indigo.1'], [Math.round(cx + Math.cos(a) * (r - 3)), Math.round(30 + Math.sin(a) * (r - 3) * 0.8), 'ink.1']]);
  }
}
function keeperAlpha(c: PixelCanvas, p: KeeperPose): void {
  if (p.v === 'rise' && (p.k ?? 0) >= 1 && (p.k ?? 0) < 2) c.mask().each((x, y) => { if (!isEmissive(c.get(x, y))) c.setAlpha(x, y, 200); });
}

const keeperAnims = withP2<KeeperPose>({
  idle: { fps: 3, poses: [{ y: 1 }, { y: 2 }, { y: 1 }, {}] },
  move: { fps: 6, poses: [{ y: 1, a: 'up' }, { y: 2, a: 'up' }, { y: 1, a: 'rest' }, { a: 'rest' }] },
  'pole_sweep.windup': { fps: 8, loop: false, poses: hold([{ a: 'raise', y: 1 }], { a: 'raise', y: 2, g: 1 }, { a: 'raise', y: 2, g: 1, x: 1 }) },
  pole_sweep: { fps: 14, loop: false, events: { 1: 'impact' }, poses: [{ a: 's1', y: 1 }, { a: 's2' }, { a: 's3' }, { a: 's3', y: 1 }, { a: 'rest', y: 1 }] },
  'hook_pull.windup': { fps: 8, loop: false, poses: hold([{ a: 'thrust', line: 1 }], { a: 'thrust', line: 1, g: 1 }, { a: 'thrust', line: 2, g: 1, x: 1 }) },
  hook_pull: { fps: 10, loop: false, events: { 0: 'hook', 4: 'kick' }, poses: [{ a: 'thrust', line: 2, x: -1 }, { a: 'thrust', line: 2, x: 2 }, { a: 'rest', x: 2 }, { a: 'rest', x: 1 }, { a: 'rest', v: 'kick' }, { a: 'rest' }] },
  'great_douse.windup': { fps: 6, loop: false, poses: hold([{ a: 'up', k: 1 }], { a: 'up', k: 2, y: 1 }, { a: 'up', k: 2, y: 2 }) },
  great_douse: { fps: 8, loop: false, events: { 0: 'douse' }, poses: [{ a: 'up', v: 'douse', y: 2 }, { a: 'up', v: 'douse', y: 1 }, { a: 'up', y: 1 }, { a: 'rest' }] },
  hurt: { fps: 8, loop: false, poses: [{ e: 'x', x: 1, a: 'rest' }, { e: 'x', a: 'rest', y: 1 }] },
});
const keeperSrc = monster<KeeperPose>({
  id: 'monster.unlit_keeper', w: 64, h: 64, draw: keeper, after: keeperAlpha,
  meta: { shadowW: 22, boss: true, muzzle: [-28, -50], hover: 2 },
  anims: {
    ...keeperAnims,
    intro: { fps: 5, loop: false, events: { 3: 'roar' }, poses: [{ v: 'pile' }, { v: 'rise', k: 0 }, { v: 'rise', k: 1, y: -1 }, { a: 'up', k: 1 }, { a: 'rest' }] },
    phase: { fps: 6, loop: false, events: { 2: 'ignite' }, poses: [{ a: 'up', k: 1 }, { a: 'up', k: 2, g: 1 }, { a: 'up', p2: true, k: 1 }, { a: 'rest', p2: true, y: 1 }] },
  },
  die: { pose: { v: 'pile' }, poof: 'mote', inks: ['indigo.4', 'indigo.2', 'ink.2'], frames: 6, fps: 7, r: 16 },
});

// ---------------------------------------------------------------------------------------------- the fogwright 64x56
/**
 * Giant snail with a whorled mistglass shell. k shell swell (0..2) · v 'in' (withdrawn) / 'spin' (t rotation 0..3)
 * / 'breath' (fog plume) / 'press' (spines: body pressed, ripple) / 'dizzy' · t stalk sway · e eyes · p2 cracked,
 * always glowing.
 */
function fogwright(c: PixelCanvas, p: Pose): void {
  const dx = p.x ?? 0, k = p.k ?? 0, v = p.v, t = p.t ?? 0, p2 = !!p.p2;
  const withdrawn = v === 'in' || v === 'spin';
  const gy = 53.5;
  if (!withdrawn) {
    // foot + neck, pale lilac-grey
    const press = v === 'press' ? 1 : 0;
    const foot = C(c, 8 + dx, gy - 3 + press, 60 + dx, gy - 2, 4.4 + press, 3);
    const neck = C(c, 11 + dx, gy - 4, 10 + dx, gy - 16 + press * 3, 5.4, 4.6);
    blob(c, foot.union(neck), ['plum.1', 'slate.3', 'mist.0', 'mist.1', 'mist.2', 'mist.3'], { ambient: 0.3 });
    // a wavy frilled skirt along the foot and soft speckles
    for (let x = 4; x < 62; x++) if (foot.has(x + dx, gy + 0) || foot.has(x + dx, gy - 1)) c.set(x + dx, Math.round(gy + (x % 4 < 2 ? 0 : -1)), x % 4 < 2 ? 'plum.2' : 'slate.3');
    for (const [fx, fy] of [[16, -4], [22, -3], [52, -3], [57, -2], [9, -10], [12, -13]]) c.set(fx + dx, Math.round(gy + fy), 'mist.0');
    // eye stalks and a small mouth
    const sy = gy - 19 + press * 3, sw = [0, 1, 0, -1][t];
    const st = new Mask(c.w, c.h);
    curve(st, [8 + dx, sy + 2], [6 + dx + sw, sy - 4], [4 + dx + sw * 2, sy - 9], 1.1, 0.8);
    curve(st, [12 + dx, sy + 2], [13 + dx + sw, sy - 4], [12 + dx + sw * 2, sy - 10], 1.1, 0.8);
    blob(c, st, ['slate.3', 'mist.0', 'mist.2'], {});
    const eyeInk = p.e === 'x' ? 'slate.1' : p2 || k >= 2 ? 'spirit.3' : 'ink.0';
    for (const [ex, ey] of [[4 + dx + sw * 2, sy - 10], [12 + dx + sw * 2, sy - 11]] as const) {
      c.rect(Math.round(ex) - 1, Math.round(ey), 2, 2, eyeInk);
      if (v === 'dizzy') c.set(Math.round(ex), Math.round(ey), 'white');
      else if (!p2) c.set(Math.round(ex) - 1, Math.round(ey), 'white');
    }
    c.hline(5 + dx, 8 + dx, Math.round(sy + 6), 'plum.1');
    dots(c, [[6 + dx, Math.round(sy + 4), 'blossom.3'], [13 + dx, Math.round(sy + 4), 'blossom.3']]);
    if (v === 'dizzy') dots(c, [[2 + dx, Math.round(sy - 14), 'straw.4'], [10 + dx, Math.round(sy - 16), 'spirit.3'], [16 + dx, Math.round(sy - 13), 'straw.4']]);
  }
  // shell: whorled mistglass
  const sr = 16 + k * 1.5, scx = 37 + dx - (withdrawn ? 6 : 0), scy = gy - 3 - sr * 0.95;
  const shell = E(c, scx, scy, sr, sr * 0.95);
  blob(c, shell, p2 ? ['indigo.1', 'indigo.2', 'indigo.3', 'sky.0', 'sky.1', 'sky.2'] : ['indigo.3', 'sky.0', 'sky.1', 'sky.2', 'mist.3', 'snow.2'], { ambient: 0.35 });
  // whorl bands: each turn of the spiral is a slightly different facet tone
  const rot = v === 'spin' ? t * (Math.PI / 2) : 0;
  shell.each((x, y) => {
    const ddx = x + 0.5 - scx, ddy = (y + 0.5 - scy) / 0.95;
    const r = Math.hypot(ddx, ddy), a = Math.atan2(ddy, ddx) - rot;
    const turn = (r / (sr / 3.2) - a / (Math.PI * 2) + 10) % 1;
    if (turn < 0.12) c.set(x, y, p2 ? 'spirit.2' : 'indigo.3');
    else if (turn < 0.22) c.set(x, y, p2 ? 'indigo.3' : 'sky.0');
  });
  // glints and fog vents on top
  dots(c, [[Math.round(scx - sr * 0.5), Math.round(scy - sr * 0.55), 'white'], [Math.round(scx - sr * 0.5) + 1, Math.round(scy - sr * 0.55), 'snow.3'], [Math.round(scx - sr * 0.55), Math.round(scy - sr * 0.45), 'snow.2']]);
  for (const vx of [-5, 3]) {
    const x = Math.round(scx + vx), y = Math.round(scy - sr * 0.92);
    c.set(x, y, k ? 'spirit.2' : 'indigo.2'); c.set(x + 1, y, k ? 'spirit.1' : 'indigo.2');
  }
  if (p2) {
    const cracks: Array<Array<[number, number]>> = [[[-12, -7], [-7, -3], [-9, 3], [-4, 7], [-5, 11]], [[5, -13], [8, -8], [12, -5], [14, 1]], [[2, 4], [6, 8], [4, 12]]];
    for (const cr of cracks)
      for (let i = 0; i < cr.length - 1; i++) {
        c.line(Math.round(scx + cr[i][0]), Math.round(scy + cr[i][1]), Math.round(scx + cr[i + 1][0]), Math.round(scy + cr[i + 1][1]), 'spirit.3');
        c.line(Math.round(scx + cr[i][0]) + 1, Math.round(scy + cr[i][1]), Math.round(scx + cr[i + 1][0]) + 1, Math.round(scy + cr[i + 1][1]), 'spirit.1');
      }
  }
  if (v === 'spin') for (let i = 0; i < 4; i++) c.set(Math.round(scx + sr + 2 + (i % 2)), Math.round(scy - 6 + i * 4), 'mist.4');
  if (v === 'press') shockRing(c, 32, gy, 26, 2.5, ['mist.4', 'sky.2']);
  // fog plumes
  if (k || v === 'breath') {
    const big = v === 'breath' ? 2 : k;
    const n = 2 + big * 2;
    for (let i = 0; i < n; i++) {
      const px = scx - 4 - i * 5, py = scy - sr - 2 - (i % 2) * 2 + (v === 'breath' ? i * 1.5 : 0);
      blob(c, E(c, px, py, 3 + big, 2.4 + big * 0.6), ['mist.1', 'mist.2', 'mist.3', 'mist.4'], { ambient: 0.5 });
    }
  }
}
function fogAlpha(c: PixelCanvas): void {
  // fog puffs above the shell are translucent; the glass shell itself a little
  c.mask().each((x, y) => {
    const v = c.get(x, y);
    if (isEmissive(v)) return;
    if (y < 14) c.setAlpha(x, y, 150);
  });
}

const fogAnims = withP2<Pose>({
  idle: { fps: 3, poses: [{ t: 0 }, { t: 1 }, { t: 0 }, { t: 3 }] },
  move: { fps: 5, poses: [{ t: 0 }, { t: 1, x: -1 }, { t: 0, x: -1 }, { t: 3 }] },
  'fog_breath.windup': { fps: 6, loop: false, poses: hold([{ k: 1 }], { k: 2, t: 1 }, { k: 2, t: 3 }) },
  fog_breath: { fps: 6, events: { 0: 'fire' }, poses: [{ v: 'breath', k: 1 }, { v: 'breath', k: 0, t: 1 }] },
  'glass_spines.windup': { fps: 8, loop: false, poses: hold([{ v: 'press', t: 0 }], { v: 'press', t: 1, k: 1 }, { v: 'press', t: 3, k: 1 }) },
  glass_spines: { fps: 10, loop: false, events: { 0: 'fire' }, poses: [{ v: 'press', k: 0, e: 'w' }, {}, { t: 1 }] },
  'shell_spin.windup': { fps: 8, loop: false, poses: hold<Pose>([{ t: 1 }, { v: 'in' }], { v: 'in', x: 1 }, { v: 'in', x: -1 }) },
  shell_spin: { fps: 14, events: { 0: 'impact' }, poses: [{ v: 'spin', t: 0 }, { v: 'spin', t: 1 }, { v: 'spin', t: 2 }, { v: 'spin', t: 3 }] },
  'shell_spin.dizzy': { fps: 4, poses: [{ v: 'dizzy', t: 0 }, { v: 'dizzy', t: 2 }] },
  hurt: { fps: 8, loop: false, poses: [{ v: 'in', x: 1 }, { e: 'x' }] },
});
const fogSrc = monster<Pose>({
  id: 'monster.fogwright', w: 64, h: 56, draw: fogwright, after: fogAlpha,
  meta: { shadowW: 44, boss: true, muzzle: [-6, -46], light: { radius: 40, color: [0.55, 0.85, 1.0], intensity: 0.3 } },
  anims: {
    ...fogAnims,
    intro: { fps: 5, loop: false, events: { 3: 'roar' }, poses: [{ v: 'in' }, { v: 'in', k: 1 }, { t: 1, k: 1 }, { v: 'breath', k: 2 }, {}] },
    phase: { fps: 6, loop: false, events: { 2: 'crack' }, poses: [{ v: 'in', x: 1 }, { v: 'in', k: 1 }, { v: 'in', p2: true, k: 2 }, { p2: true, k: 1 }] },
  },
  die: { pose: { v: 'in', p2: true }, poof: 'shard', inks: ['snow.3', 'sky.2', 'spirit.2'], frames: 6, fps: 8, r: 18 },
});

export default [keeperSrc, fogSrc];
