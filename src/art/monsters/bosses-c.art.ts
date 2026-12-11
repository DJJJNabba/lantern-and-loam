/**
 * Bosses, part 3: Old Kilnback (floor 50) and The Delving Dream (floor 60). Same anim naming as bosses-a. The
 * Dream is calmed, not killed: `calm` (lie down, curl up, fade) replaces a death; `die` plays the same frames.
 */
import { Mask, PixelCanvas } from '@/art/kit';
import { C, E, R, blob, curve, dots, hold, isEmissive, monster, shockRing, withP2, type Pose } from './lib';

/** Shift columns vertically: dy = (pivotX - x) * k (positive k lifts the left side). */
function tiltInto(c: PixelCanvas, src: PixelCanvas, k: number, pivotX: number): void {
  for (let x = 0; x < src.w; x++) {
    const dy = Math.round((pivotX - x) * k);
    for (let y = 0; y < src.h; y++) {
      const v = src.get(x, y);
      if (!v) continue;
      c.set(x, y - dy, v);
      if (src.alpha) c.setAlpha(x, y - dy, src.alpha[y * src.w + x]);
    }
  }
}

// ---------------------------------------------------------------------------------------------- old kilnback 64x56
/**
 * Tortoise with a brick kiln grown into its shell, facing left. g chimney glow (0..2) · v 'rear' (front lifted) /
 * 'stomp' (w dust ring) / 'slide' (head + legs in, t streaks) / 'belch' (coals flying) / 'tuck' · t gait · e eyes ·
 * p2 overheated: glowing seams, rear kiln door open and burning.
 */
interface KilnPose extends Pose { w?: number }
function kilnBody(c: PixelCanvas, p: KilnPose): void {
  const dx = p.x ?? 0, t = p.t ?? 0, g = p.g ?? 0, v = p.v, p2 = !!p.p2;
  const tucked = v === 'slide' || v === 'tuck';
  const gy = 53.5;
  const skin = ['earth.0', 'earth.1', 'earth.2', 'moss.2', 'moss.3'];
  // legs: thick stumps
  if (!tucked)
    for (const [lx, ph, back] of [[22, 0, 1], [48, 1, 1], [18, 1, 0], [44, 0, 0]] as const) {
      const up = (t + ph) % 2 && t ? 1 : 0;
      const leg = R(c, lx + dx - 3, gy - 12, 7, 12 - up);
      blob(c, leg, back ? skin.slice(0, 3) : skin.slice(1), { ambient: 0.3 });
      dots(c, [[lx + dx - 3, gy - up, 'earth.0'], [lx + dx, gy - up, 'paper.2'], [lx + dx + 2, gy - up, 'paper.2']]);
    }
  // head + wrinkled neck
  if (!tucked) {
    const head = C(c, 22 + dx, gy - 14, 10 + dx, gy - 17, 5, 4.4).union(E(c, 7 + dx, gy - 17, 5, 4));
    blob(c, head, skin, { ambient: 0.3 });
    for (const nx of [15, 18]) c.vline(nx + dx, gy - 19, gy - 13, 'earth.1');
    dots(c, [[2 + dx, gy - 16, 'earth.0'], [3 + dx, gy - 15, 'earth.0'], [4 + dx, gy - 15, 'earth.1']]); // beak line
    const ex = 6 + dx, ey = gy - 19;
    if (p.e === 'x') dots(c, [[ex, ey, 'ink.0'], [ex + 1, ey + 1, 'ink.0'], [ex + 2, ey, 'ink.0']]);
    else { c.rect(ex, ey, 2, 2, 'ink.0'); c.set(ex, ey, p2 || g >= 2 ? 'ember.3' : 'paper.4'); c.hline(ex - 1, ex + 2, ey - 1, 'earth.0'); }
  } else c.paintMask(E(c, 16 + dx, gy - 15, 3, 3), 'ink.0');
  // shell: dome with scutes, rim
  const shell = E(c, 36 + dx, gy - 13, 22, 14).subtract(R(c, 0, gy - 9, 64, 12));
  blob(c, shell, ['wood.0', 'wood.1', 'wood.2', 'earth.3', 'earth.4'], { ambient: 0.3 });
  const rim = R(c, 14 + dx, gy - 11, 44, 3).intersect(E(c, 36 + dx, gy - 10, 22.5, 4));
  blob(c, rim, 'wood', { from: 1, to: 3, flat: 1 });
  for (const sx of [20, 28, 44, 52]) c.line(sx + dx, gy - 13, sx + dx + (sx < 36 ? -2 : 2), gy - 20, 'wood.0');
  // the kiln: brick dome on top with a chimney at the front and a door at the rear
  const kiln = R(c, 27 + dx, gy - 35, 20, 14).union(E(c, 37 + dx, gy - 35, 10, 5));
  blob(c, kiln, 'clay', { ambient: 0.3, flat: 0.5 });
  kiln.each((x, y) => {
    const row = Math.floor((y - (gy - 40)) / 3), off = row % 2 ? 2 : 0;
    if ((y - Math.round(gy - 40)) % 3 === 0 || (x - dx + off) % 5 === 0) c.set(x, y, p2 && (x + y) % 3 === 0 ? 'ember.1' : 'paper.1');
  });
  if (p2) dots(c, [[31 + dx, gy - 30, 'ember.2'], [35 + dx, gy - 27, 'ember.3'], [40 + dx, gy - 31, 'ember.2'], [43 + dx, gy - 25, 'ember.2']]);
  // rear door (arch): shut, or open and roaring in phase two
  const door = R(c, 42 + dx, gy - 30, 5, 7).union(E(c, 44.5 + dx, gy - 30, 2.5, 2));
  if (p2) { blob(c, door, 'ember', { from: 1, to: 3 }); c.vline(44 + dx, gy - 29, gy - 25, 'ember.3'); }
  else { blob(c, door, ['ink.0', 'ink.1', 'wood.1'], {}); c.vline(46 + dx, gy - 29, gy - 24, 'iron.2'); }
  // chimney
  const ch = R(c, 27 + dx, gy - 46, 6, 12);
  blob(c, ch, 'clay', { from: 0, to: 3, flat: 1 });
  c.hline(26 + dx, 33 + dx, gy - 46, 'clay.3');
  const mouth = g >= 1 || p2 ? (g >= 2 ? 'ember.3' : 'ember.2') : 'ink.0';
  c.hline(28 + dx, 31 + dx, gy - 47, mouth);
  if (g >= 1) {
    // the chimney heats from the top down: the tell for Kiln Belch
    const hot = g >= 2 ? 6 : 3;
    for (let j = 0; j < hot; j++) c.hline(27 + dx, 32 + dx, Math.round(gy - 46 + j), j < hot - 2 ? (j % 2 ? 'ember.1' : 'ember.2') : 'clay.3');
    if (g >= 2) dots(c, [[26 + dx, Math.round(gy - 50), 'ember.3'], [33 + dx, Math.round(gy - 52), 'ember.2'], [30 + dx, Math.round(gy - 54), 'amber.4']]);
  }
  // smoke
  const smoke = p2 ? ['ink.1', 'stone.1', 'stone.2', 'stone.3'] : ['stone.2', 'mist.0', 'mist.1', 'mist.2'];
  const puffs = v === 'belch' ? 0 : 2;
  for (let i = 0; i < puffs; i++) blob(c, E(c, 28 + dx - i * 4 + (t % 2), gy - 50 - i * 3, 2.6 + i, 2 + i * 0.5), smoke, { ambient: 0.4 });
  if (v === 'belch') for (const [bx, by] of [[22, 2], [30, 0], [36, 4], [18, 6], [26, 5]] as const) dots(c, [[bx + dx, by, 'ember.3'], [bx + dx + 1, by, 'ember.2'], [bx + dx, by + 1, 'ember.1']]);
}
function kilnback(c: PixelCanvas, p: KilnPose): void {
  if (p.v === 'rear') {
    const tmp = new PixelCanvas(c.w, c.h);
    kilnBody(tmp, p);
    tiltInto(c, tmp, 0.22 * (p.k ?? 1), 50);
  } else kilnBody(c, p);
  if (p.w) shockRing(c, 30, 53, 20 + p.w * 6, 2.5, p.p2 ? ['ember.2', 'stone.3'] : ['paper.3', 'stone.3']);
  if (p.v === 'slide') for (let i = 0; i < 4; i++) c.hline(52 + (p.t ?? 0) % 2 + i, 62, 44 + i * 3, 'paper.2');
}
function smokeAlpha(c: PixelCanvas): void {
  c.mask().each((x, y) => { if (y < 7 && !isEmissive(c.get(x, y))) c.setAlpha(x, y, 170); });
}

const kilnAnims = withP2<KilnPose>({
  idle: { fps: 2, poses: [{ t: 0 }, { t: 0, g: 0, x: 0, k: 1 }] },
  move: { fps: 5, poses: [{ t: 1 }, { t: 2, x: -1 }, { t: 3, x: -1 }, { t: 4 }] },
  'kiln_belch.windup': { fps: 8, loop: false, poses: hold([{ g: 1 }], { g: 2, k: 1 }, { g: 2, x: 1 }) },
  kiln_belch: { fps: 8, loop: false, events: { 1: 'fire' }, poses: [{ g: 2 }, { v: 'belch', g: 2 }, { v: 'belch', g: 1 }, { g: 1 }, {}] },
  'stomp_quake.windup': { fps: 6, loop: false, poses: hold([{ v: 'rear', k: 0.5 }], { v: 'rear', k: 1, e: 'w' }, { v: 'rear', k: 1.1, e: 'w', x: 1 }) },
  stomp_quake: { fps: 10, loop: false, events: { 1: 'impact' }, poses: [{ v: 'rear', k: 0.3 }, { v: 'stomp', w: 1 }, { v: 'stomp', w: 2 }, { v: 'stomp', w: 3 }, {}] },
  'shell_slide.windup': { fps: 8, loop: false, poses: hold([{ t: 0 }], { v: 'tuck' }, { v: 'tuck', x: 1 }) },
  shell_slide: { fps: 12, events: { 0: 'impact' }, poses: [{ v: 'slide', t: 0 }, { v: 'slide', t: 1 }] },
  hurt: { fps: 8, loop: false, poses: [{ v: 'tuck', x: 1 }, { e: 'x' }] },
});
const kilnSrc = monster<KilnPose>({
  id: 'monster.old_kilnback', w: 64, h: 56, draw: kilnback, after: smokeAlpha,
  meta: { shadowW: 48, boss: true, muzzle: [-2, -50], projectile: 'fx.proj.ember_coal', light: { radius: 34, color: [1.0, 0.5, 0.2], intensity: 0.35 } },
  anims: {
    ...kilnAnims,
    intro: { fps: 5, loop: false, events: { 3: 'roar' }, poses: [{ v: 'tuck' }, { v: 'tuck', g: 1 }, { g: 1 }, { v: 'rear', k: 0.8, g: 2 }, { v: 'stomp', w: 1 }, {}] },
    phase: { fps: 6, loop: false, events: { 2: 'overheat' }, poses: [{ v: 'tuck', g: 1 }, { v: 'tuck', g: 2 }, { p2: true, g: 2 }, { p2: true, v: 'belch', g: 2 }, { p2: true }] },
  },
  die: { pose: { v: 'tuck', p2: true }, poof: 'spark', inks: ['ember.3', 'ember.1', 'stone.2'], frames: 6, fps: 8, r: 20 },
});

// ---------------------------------------------------------------------------------------------- the delving dream 64x56
/**
 * Dolm's restless sleep: a huge black-and-silver badger, half there. v 'dig' (claws down, cracks) / 'sink' (k 0..3)
 * / 'erupt' / 'paw' (k 1 near paw raised, 2 far paw) / 'rake' (k paw, slash arcs) / 'rear' (dream swell tell) /
 * 'howl' (moon rings) / 'curl' (k 0..3 lying down -> curled -> fading) · t breathing · e eyes · p2 remembers the
 * lanterns: warm votive lights around it, stripes glowing.
 */
function dream(c: PixelCanvas, p: Pose): void {
  const dx = p.x ?? 0, v = p.v, k = p.k ?? 0, t = p.t ?? 0, p2 = !!p.p2;
  const gy = 53.5;
  const fur = ['ink.0', 'ink.1', 'ink.2', 'indigo.2', 'indigo.3'];
  const silver = p2 ? ['moonsteel.1', 'moonsteel.2', 'moonsteel.3', 'snow.3'] : ['mist.1', 'snow.1', 'snow.2', 'snow.3'];
  if (v === 'curl') {
    // lying down, then curled into a sleeping ring
    const body = k >= 1 ? E(c, 32 + dx, gy - 9, 20 - k, 10 - k * 0.5) : E(c, 34 + dx, gy - 10, 22, 10);
    blob(c, body, fur, { ambient: 0.3 });
    const hx = k >= 1 ? 20 + dx + k * 3 : 12 + dx, hy = gy - (k >= 1 ? 10 : 9);
    const head = E(c, hx, hy, 7, 5);
    blob(c, head, fur, { ambient: 0.3 });
    c.line(Math.round(hx - 6), Math.round(hy), Math.round(hx + 6), Math.round(hy - 3), silver[2]);
    c.line(Math.round(hx - 6), Math.round(hy + 1), Math.round(hx + 6), Math.round(hy - 2), silver[1]);
    c.hline(Math.round(hx - 3), Math.round(hx - 1), Math.round(hy - 1), 'ink.0');
    if (k >= 1) { const tail = E(c, 46 + dx - k, gy - 8, 5, 3); blob(c, tail, fur, {}); }
    dots(c, [[Math.round(hx - 4), Math.round(hy - 9 - (t % 2)), 'moonsteel.2'], [Math.round(hx - 7), Math.round(hy - 12 - (t % 2)), 'moonsteel.1']]);
    return;
  }
  const rear = v === 'rear' || v === 'howl' ? 1 : 0, sink = v === 'sink' ? k : 0;
  const by = gy - 8 + sink * 4;
  // legs + quartz claws (near paw may be raised)
  const paw = v === 'paw' || v === 'rake' ? k : 0;
  const legs: Array<[number, number, number]> = [[22, 1, 0], [46, 0, 1], [18, 2, 0], [42, 0, 0]];
  legs.forEach(([lx, which, back]) => {
    const raised = (which === 1 && paw === 1) || (which === 2 && paw === 2) || (rear && lx < 30);
    const x = lx + dx + (v === 'rake' && raised ? -6 : 0), y0 = by - 2 - rear * 8;
    const y1 = raised ? (v === 'rake' ? gy - 4 : gy - 22) : v === 'dig' && lx < 30 ? gy + 1 : gy;
    const leg = C(c, x, y0, x - (raised ? 4 : 1), y1, 3.6, 3);
    blob(c, leg, back ? fur.slice(0, 3) : fur.slice(1), { ambient: 0.3 });
    for (let i = 0; i < 3; i++) dots(c, [[Math.round(x - (raised ? 6 : 3) + i * 2), Math.round(y1 + (raised ? -1 : 1)), 'sky.2'], [Math.round(x - (raised ? 6 : 3) + i * 2), Math.round(y1 + (raised ? 0 : 0)), 'snow.3']]);
  });
  // body: a great low mound, dissolving at the edges
  const body = E(c, 38 + dx, by - 10 - rear * 4, 21, 12);
  blob(c, body, fur, { ambient: 0.28 });
  // silver back stripe
  const stripe = new Mask(c.w, c.h);
  curve(stripe, [18 + dx, by - 18 - rear * 10], [36 + dx, by - 24 - rear * 5], [56 + dx, by - 12], 1.8, 1);
  blob(c, stripe.intersect(body.grow(1)), silver, { ambient: 0.4 });
  // head: wedge with the striped face
  const hx = 13 + dx, hy = by - 12 - rear * 12 + (v === 'dig' ? 6 : 0);
  const head = E(c, hx + 2, hy, 9, 7).union(C(c, hx, hy + 1, hx - 9, hy + 3 + (v === 'dig' ? 2 : 0), 4, 2));
  blob(c, head, fur, { ambient: 0.3 });
  const faceStripe = new Mask(c.w, c.h);
  curve(faceStripe, [hx - 8, hy + 2], [hx - 1, hy - 3], [hx + 9, hy - 5], 1.6, 2);
  blob(c, faceStripe.intersect(head), silver, {});
  dots(c, [[Math.round(hx + 6), Math.round(hy - 7), fur[3]], [Math.round(hx + 7), Math.round(hy - 7), fur[2]]]); // ear
  c.set(Math.round(hx - 10), Math.round(hy + 3 + (v === 'dig' ? 2 : 0)), 'ink.0'); // nose
  const ex = Math.round(hx - 3), ey = Math.round(hy);
  const glow = rear || v === 'howl' ? 'moonsteel.3' : p2 ? 'amber.3' : 'snow.3';
  if (p.e === 'x') dots(c, [[ex, ey, 'ink.0'], [ex + 1, ey + 1, 'ink.0']]);
  else if (p.e === 'c') c.hline(ex, ex + 2, ey + 1, 'ink.0');
  else dots(c, [[ex, ey, 'ink.0'], [ex + 1, ey, glow], [ex, ey + 1, 'ink.0'], [ex + 1, ey + 1, 'ink.0']]);
  // effects
  if (v === 'dig' || v === 'sink') {
    for (const [cx0, len] of [[10, 8], [30, 10], [50, 6]] as const)
      c.line(cx0 + dx - len / 2, gy + 1, cx0 + dx + len / 2, gy + 1 - (len % 3), p2 ? 'amber.1' : 'plum.2');
  }
  if (v === 'erupt') {
    shockRing(c, 32, gy, 24, 2.5, ['plum.4', 'stone.3']);
    for (const [rx, ry] of [[8, 30], [56, 28], [14, 20], [50, 18]] as const) blob(c, E(c, rx, ry, 2, 1.6), 'stone', { from: 1, to: 3 });
  }
  if (v === 'rake') {
    for (let i = 0; i < 3; i++) for (let a = 0; a < 10; a++) c.set(Math.round(4 + a * 1.4), Math.round(28 + i * 4 + a * 0.9), a < 8 ? 'snow.3' : 'moonsteel.2');
  }
  if (v === 'howl') for (const r of [10, 16]) for (let a = -2.8; a < -0.3; a += 0.1) c.set(Math.round(hx + Math.cos(a) * r), Math.round(hy - 2 + Math.sin(a) * r * 0.8), r === 10 ? 'moonsteel.3' : 'moonsteel.2');
  if (rear && v !== 'howl') dots(c, [[hx - 6, hy - 10, 'moonsteel.2'], [hx + 4, hy - 13, 'moonsteel.3'], [hx + 12, hy - 9, 'moonsteel.2']]);
  // phase two: small votive lights orbiting it
  if (p2) for (let i = 0; i < 3; i++) {
    const a = t * 0.5 + i * 2.1, lx = Math.round(36 + dx + Math.cos(a) * 26), ly = Math.round(30 + Math.sin(a) * 10);
    dots(c, [[lx, ly, 'amber.4'], [lx, ly + 1, 'amber.2'], [lx - 1, ly + 1, 'paper.3'], [lx + 1, ly + 1, 'paper.3']]);
  }
}
/** Half there: body alpha 225, the lower rim and the sinking part thin into dream mist. */
function dreamAlpha(c: PixelCanvas, p: Pose): void {
  const fadeK = p.v === 'curl' ? Math.max(0, (p.k ?? 0) - 1) : 0;
  const m = c.mask(), edge = m.edge();
  m.each((x, y) => {
    const v = c.get(x, y);
    if (isEmissive(v)) return;
    let a = edge.has(x, y) ? 150 : 228;
    if (y > 50) a = Math.min(a, 150);
    if (p.v === 'sink') a = Math.min(a, 228 - (p.k ?? 0) * 40);
    c.setAlpha(x, y, Math.round(a * (1 - fadeK * 0.4)));
  });
}

const dreamAnims = withP2<Pose>({
  idle: { fps: 3, poses: [{ t: 0 }, { t: 1 }, { t: 2 }, { t: 3 }] },
  move: { fps: 7, poses: [{ t: 0, x: 0 }, { t: 1, x: -1 }, { t: 2, x: -1 }, { t: 3 }] },
  'burrow_dive.windup': { fps: 8, loop: false, poses: hold([{ v: 'dig' }], { v: 'dig', t: 1, x: 1 }, { v: 'dig', t: 2 }) },
  burrow_dive: { fps: 10, loop: false, events: { 3: 'submerge' }, poses: [{ v: 'sink', k: 1 }, { v: 'sink', k: 2 }, { v: 'sink', k: 3 }, { v: 'sink', k: 4 }] },
  'burrow_dive.erupt': { fps: 10, loop: false, events: { 0: 'impact' }, poses: [{ v: 'erupt', e: 'w' }, { v: 'erupt' }, { t: 1 }] },
  'claw_rake.windup': { fps: 8, loop: false, poses: hold([{ v: 'paw', k: 1 }], { v: 'paw', k: 1, t: 1 }, { v: 'paw', k: 1, t: 2, x: 1 }) },
  claw_rake: { fps: 12, loop: false, events: { 1: 'impact' }, poses: [{ v: 'rake', k: 1 }, { v: 'rake', k: 1, x: -1 }, { t: 0 }] },
  'claw_rake.windup2': { fps: 8, loop: false, poses: hold([{ v: 'paw', k: 2 }], { v: 'paw', k: 2, t: 1 }, { v: 'paw', k: 2, t: 2, x: 1 }) },
  claw_rake2: { fps: 12, loop: false, events: { 1: 'impact' }, poses: [{ v: 'rake', k: 2 }, { v: 'rake', k: 2, x: -1 }, { t: 0 }] },
  'dream_swell.windup': { fps: 6, loop: false, poses: hold([{ v: 'rear', t: 0 }], { v: 'rear', t: 1 }, { v: 'rear', t: 2 }) },
  dream_swell: { fps: 6, events: { 0: 'fire' }, poses: [{ v: 'howl', t: 0 }, { v: 'howl', t: 1 }] },
  hurt: { fps: 8, loop: false, poses: [{ e: 'c', x: 1 }, { e: 'c' }] },
});
const calmPoses: Pose[] = [{ e: 'c' }, { v: 'curl', k: 0 }, { v: 'curl', k: 1 }, { v: 'curl', k: 2 }, { v: 'curl', k: 3 }, { v: 'curl', k: 4, t: 1 }];
const dreamSrc = monster<Pose>({
  id: 'monster.delving_dream', w: 64, h: 56, draw: dream, after: dreamAlpha,
  meta: { shadowW: 46, boss: true, translucent: true, calmNotKill: true, light: { radius: 44, color: [0.75, 0.8, 1.0], intensity: 0.3 } },
  anims: {
    ...dreamAnims,
    intro: { fps: 4, loop: false, events: { 4: 'roar' }, poses: [{ v: 'curl', k: 1 }, { v: 'curl', k: 1, t: 1 }, { v: 'curl', k: 0 }, { e: 'c' }, { v: 'rear' }, {}] },
    phase: { fps: 5, loop: false, events: { 2: 'remember' }, poses: [{ e: 'c' }, { v: 'rear', e: 'c' }, { v: 'rear', p2: true }, { p2: true, t: 1 }] },
    calm: { fps: 3, loop: false, events: { 5: 'calmed' }, poses: calmPoses },
    die: { fps: 3, loop: false, events: { 5: 'calmed' }, poses: calmPoses },
  },
});

export default [kilnSrc, dreamSrc];
