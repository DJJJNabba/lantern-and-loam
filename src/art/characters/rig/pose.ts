/**
 * Skeleton (landmarks for one frame) and the pose table for every animation in ARCHITECTURE §9.
 * Geometry is authored for the FRONT (down), BACK (up) and canonical SIDE (facing LEFT) views; the right facing is the
 * mirrored left geometry. Rows: the bottom row of the feet is y = 31 (anchor bottom-centre).
 */
import type { Pt } from './frame';
import type { Build, Gait, Idle, Posture, ResolvedLook } from './options';

export type View = 'front' | 'back' | 'side';
export type Facing = 'down' | 'up' | 'left' | 'right';
export const FACINGS: readonly Facing[] = ['down', 'up', 'left', 'right'];
export const viewOf = (f: Facing): View => (f === 'down' ? 'front' : f === 'up' ? 'back' : 'side');

export interface BuildSpec {
  /** Half widths (front): shoulders/torso, hips. Side: torso half depth. */
  torsoHalf: number; hipHalf: number; depth: number;
  armW: number; legW: number; torsoH: number; legH: number; child: boolean; belly: number;
}
export const BUILD_SPECS: Readonly<Record<Build, BuildSpec>> = {
  average: { torsoHalf: 5, hipHalf: 5, depth: 4, armW: 3, legW: 4, torsoH: 8, legH: 4, child: false, belly: 0 },
  slim: { torsoHalf: 4, hipHalf: 4, depth: 3.5, armW: 2, legW: 3, torsoH: 8, legH: 5, child: false, belly: 0 },
  broad: { torsoHalf: 6, hipHalf: 5, depth: 5, armW: 3, legW: 4, torsoH: 9, legH: 4, child: false, belly: 0 },
  round: { torsoHalf: 5, hipHalf: 6, depth: 5, armW: 3, legW: 5, torsoH: 8, legH: 3, child: false, belly: 1 },
  child: { torsoHalf: 4, hipHalf: 4, depth: 3.5, armW: 2, legW: 3, torsoH: 6, legH: 3, child: true, belly: 0 },
  elder: { torsoHalf: 5, hipHalf: 5, depth: 4, armW: 3, legW: 4, torsoH: 8, legH: 4, child: false, belly: 0 },
};

export interface Foot { dx: number; lift: number }
export type Eyes = 'open' | 'closed' | 'happy' | 'squeeze';
export type Mouth = 'idle' | 'open' | 'smile';

export interface Skel {
  view: View;
  b: BuildSpec;
  cx: number;
  ground: number;
  legTop: number;
  torsoTop: number;
  torsoBot: number;
  torsoH: number;
  legH: number;
  headT: number;
  headRows: number;
  rx: number;
  ry: number;
  /** Head centre x (continuous). */
  hx: number;
  stoop: number;
  lean: number;
  armLen: number;
  /** [0] viewer-left (front/back) or near (side); [1] viewer-right or far. */
  shoulder: [Pt, Pt];
  hand: [Pt, Pt];
  /** Draw depth per arm (frame Z). */
  armZ: [number, number];
  feet: [Foot, Foot];
  sit: boolean;
  lie: boolean;
  eyes: Eyes;
  mouth: Mouth;
  /** Hands hold the (game-drawn) tool: held props are hidden. */
  busy: boolean;
  crossed: boolean;
  /** Breathing / idle phase 0..1 (for small accessory motion). */
  phase: number;
}

interface PoseSpec {
  dy?: number; jump?: number; headDy?: number; lean?: number; sit?: boolean; lie?: boolean; eyes?: Eyes; mouth?: Mouth; busy?: boolean;
  feet?: [Foot, Foot]; crossed?: boolean; phase?: number;
  /** Hands as a function of the (posed) skeleton; omitted = rest. */
  hands?: (k: Skel) => [Pt, Pt];
  armZ?: [number, number];
}

export interface AnimSpec { name: string; frames: number; fps: number; loop?: boolean; events?: Record<number, string>; dirs: boolean }
export const ANIMS: readonly AnimSpec[] = [
  { name: 'idle', frames: 2, fps: 2, dirs: true },
  { name: 'walk', frames: 4, fps: 8, dirs: true, events: { 0: 'step', 2: 'step' } },
  { name: 'use', frames: 4, fps: 12, loop: false, events: { 2: 'impact' }, dirs: true },
  { name: 'water', frames: 2, fps: 4, loop: false, dirs: true },
  { name: 'cast', frames: 3, fps: 8, loop: false, dirs: true },
  { name: 'hold', frames: 2, fps: 2, dirs: true },
  { name: 'carry', frames: 2, fps: 2, dirs: true },
  { name: 'carrywalk', frames: 4, fps: 8, dirs: true, events: { 0: 'step', 2: 'step' } },
  { name: 'sit', frames: 2, fps: 1, dirs: true },
  { name: 'sleep', frames: 2, fps: 1, dirs: false },
  { name: 'hurt', frames: 2, fps: 8, loop: false, dirs: false },
  { name: 'cheer', frames: 2, fps: 4, dirs: false },
];

const Z_ARM = 62, Z_FAR = 10, Z_BEHIND_HEAD = 36, Z_OVER = 66;

/** Front/back walk legs (lift) and side walk legs (foot dx, lift) for frame f. */
function walkFeet(view: View, f: number, stride: number): [Foot, Foot] {
  if (view !== 'side') {
    const L = [0, 0, 2, 0][f], R = [2, 0, 0, 0][f];
    return [{ dx: 0, lift: L }, { dx: 0, lift: R }];
  }
  const s = stride;
  const near: Foot[] = [{ dx: -s, lift: 0 }, { dx: 0, lift: 0 }, { dx: s, lift: 0 }, { dx: -1, lift: 2 }];
  const far: Foot[] = [{ dx: s, lift: 0 }, { dx: -1, lift: 2 }, { dx: -s, lift: 0 }, { dx: 0, lift: 0 }];
  return [near[f], far[f]];
}

function restHands(k: Skel): [Pt, Pt] {
  return [[k.shoulder[0][0], k.shoulder[0][1] + k.armLen], [k.shoulder[1][0], k.shoulder[1][1] + k.armLen]];
}

function walkHands(view: View, f: number, swing: number): (k: Skel) => [Pt, Pt] {
  return (k) => {
    const [a, b] = restHands(k);
    if (view !== 'side') {
      // f0: right leg steps -> left arm forward (lower), right arm back (higher)
      const d = [1, 0, -1, 0][f];
      return [[a[0], a[1] + d], [b[0], b[1] - d]];
    }
    const s = [swing, 0, -swing, 0][f];
    const lift = Math.abs(s) > 1.5 ? -1 : 0;
    return [[a[0] + s, a[1] + lift], [b[0] - s, b[1] + lift]];
  };
}

/** Points relative to the head / torso for action poses. */
const P = {
  aboveHead: (k: Skel, dx: number, dy = 0): Pt => [k.cx + dx, k.headT + dy],
  chest: (k: Skel, dx: number, dy = 0): Pt => [k.cx + dx, k.torsoTop + 4 + dy],
  waist: (k: Skel, dx: number, dy = 0): Pt => [k.cx + dx, k.torsoBot + dy],
  side: (k: Skel, dx: number, y: number): Pt => [k.shoulder[0][0] + dx, y],
};

/** The pose table. `view` is front/back/side (side = facing left). */
function poseSpec(anim: string, f: number, view: View, look: ResolvedLook): PoseSpec {
  const side = view === 'side', back = view === 'back';
  const gait: Gait = look.gait;
  const stride = gait === 'stride' ? 4 : 3;
  const swing = gait === 'brisk' || gait === 'stride' ? 3 : 2.5;
  const glide = gait === 'glide';
  switch (anim) {
    case 'idle': {
      const idle: Idle = look.idle;
      if (idle === 'bounce') return { jump: f, phase: f };
      if (idle === 'arms_crossed') return { dy: f, crossed: true, phase: f };
      if (idle === 'hands_behind' && !side) return { dy: f, armZ: back ? [Z_ARM, Z_ARM] : [Z_FAR, Z_FAR], hands: (k) => { const [a, b] = restHands(k); return [[a[0] + 1, a[1] - 2], [b[0] - 1, b[1] - 2]]; }, phase: f };
      if (idle === 'tremble') return { dy: 0, phase: f, hands: (k) => { const [a, b] = restHands(k); return [a, [b[0] + (side ? 0 : f), b[1] - f]]; } };
      if (idle === 'gesture') return { dy: f, phase: f, hands: (k) => { const [a, b] = restHands(k); return side ? [[a[0] - 2 - f, a[1] - 3 - f], b] : [a, [b[0] + 1, b[1] - 3 - f]]; } };
      return { dy: f, phase: f };
    }
    case 'walk':
      return { dy: glide ? 0 : f % 2 ? -1 : 0, feet: walkFeet(view, f, stride), hands: walkHands(view, f, swing), phase: f / 4 };
    case 'carrywalk':
      return { dy: f % 2 ? -1 : 0, feet: walkFeet(view, f, stride), busy: true, armZ: [Z_BEHIND_HEAD, Z_BEHIND_HEAD], hands: carryHands(view, f % 2), phase: f / 4 };
    case 'carry':
      return { dy: f, busy: true, armZ: [Z_BEHIND_HEAD, Z_BEHIND_HEAD], hands: carryHands(view, f) };
    case 'use': {
      const busy = true;
      if (side) {
        const pts: Array<(k: Skel) => Pt> = [
          (k) => [k.shoulder[0][0] + 3, k.headT + 1], (k) => [k.shoulder[0][0] + 1, k.headT - 2],
          (k) => [k.shoulder[0][0] - 7, k.torsoBot + 1], (k) => [k.shoulder[0][0] - 5, k.torsoTop + 4],
        ];
        return { busy, dy: f === 2 ? 1 : 0, lean: f === 2 ? 1 : f === 0 ? -1 : 0, hands: (k) => [pts[f](k), pts[f](k)], armZ: f < 2 ? [Z_BEHIND_HEAD, Z_FAR] : [Z_ARM, Z_FAR] };
      }
      if (back) {
        const pts: Array<(k: Skel, s: number) => Pt> = [
          (k, s) => P.aboveHead(k, s * 1.5, -1), (k, s) => P.aboveHead(k, s, -3), (k, s) => P.waist(k, s * 1.5, 1), (k, s) => P.chest(k, s * 2, 0),
        ];
        return { busy, dy: f === 2 ? 1 : 0, hands: (k) => [pts[f](k, -1), pts[f](k, 1)], armZ: f < 2 ? [Z_BEHIND_HEAD, Z_BEHIND_HEAD] : [Z_FAR, Z_FAR] };
      }
      const pts: Array<(k: Skel, s: number) => Pt> = [
        (k, s) => P.aboveHead(k, s * 1.5, -1), (k, s) => P.aboveHead(k, s, -3), (k, s) => P.waist(k, s * 1.5, 2), (k, s) => P.chest(k, s * 2, 1),
      ];
      return { busy, dy: f === 2 ? 1 : 0, eyes: f === 2 ? 'squeeze' : 'open', hands: (k) => [pts[f](k, -1), pts[f](k, 1)], armZ: f < 2 ? [Z_BEHIND_HEAD, Z_BEHIND_HEAD] : [Z_OVER, Z_OVER] };
    }
    case 'water': {
      if (side) return { busy: true, lean: f, hands: (k) => { const p: Pt = [k.shoulder[0][0] - 5 - f, k.torsoTop + 4 + f]; return [p, p]; }, armZ: [Z_ARM, Z_FAR] };
      if (back) return { busy: true, dy: f, hands: (k) => [P.chest(k, -2, f), P.chest(k, 2, f)], armZ: [Z_FAR, Z_FAR] };
      return { busy: true, dy: f, hands: (k) => [P.chest(k, -1.5, 1 + f), P.chest(k, 1.5, 1 + f)], armZ: [Z_OVER, Z_OVER] };
    }
    case 'cast': {
      if (side) {
        const pts: Array<(k: Skel) => Pt> = [(k) => [k.shoulder[0][0] + 4, k.headT + 1], (k) => [k.shoulder[0][0] + 1, k.headT - 2], (k) => [k.shoulder[0][0] - 8, k.torsoTop + 2]];
        return { busy: true, lean: f === 2 ? 1 : f === 0 ? -1 : 0, hands: (k) => [pts[f](k), pts[f](k)], armZ: f === 2 ? [Z_ARM, Z_FAR] : [Z_BEHIND_HEAD, Z_FAR] };
      }
      const s = back ? -1 : 1;
      const pts: Array<(k: Skel, h: number) => Pt> = [(k, h) => P.aboveHead(k, s * (4 + h), 2), (k, h) => P.aboveHead(k, s * (1 + h * 2), -1), (k, h) => P.chest(k, h * 3 - 1.5, back ? 0 : 3)];
      return { busy: true, hands: (k) => [pts[f](k, 0), pts[f](k, 1)], armZ: f === 2 ? (back ? [Z_FAR, Z_FAR] : [Z_OVER, Z_OVER]) : [Z_BEHIND_HEAD, Z_BEHIND_HEAD] };
    }
    case 'hold': {
      if (side) return { busy: true, dy: f, hands: (k) => { const p: Pt = [k.shoulder[0][0] - 6, k.torsoTop + 4]; return [p, p]; }, armZ: [Z_ARM, Z_FAR] };
      return { busy: true, dy: f, hands: (k) => [P.chest(k, -1.5, back ? 0 : 2), P.chest(k, 1.5, back ? 0 : 2)], armZ: back ? [Z_FAR, Z_FAR] : [Z_OVER, Z_OVER] };
    }
    case 'sit': {
      if (side) return { sit: true, dy: 3 + f * 0, headDy: f ? 1 : 0, hands: (k) => { const p: Pt = [k.shoulder[0][0] - 2, k.torsoBot]; return [p, [p[0] + 1, p[1]]]; } };
      return { sit: true, dy: 3, headDy: f ? 1 : 0, hands: back ? undefined : (k) => [P.waist(k, -3, 1), P.waist(k, 3, 1)] };
    }
    case 'sleep':
      return { lie: true, eyes: 'closed', dy: 0, phase: f, headDy: 0 };
    case 'hurt':
      return { dy: f ? 0 : -1, eyes: 'squeeze', mouth: 'open', busy: true, hands: (k) => { const [a, b] = restHands(k); const o = f ? 1 : 2; return [[a[0] - o, a[1] - 3], [b[0] + o, b[1] - 3]]; } };
    case 'cheer':
      return { jump: f * 2, eyes: 'happy', mouth: 'open', busy: true, armZ: [Z_BEHIND_HEAD, Z_BEHIND_HEAD], hands: (k) => [P.aboveHead(k, -5 - f * 0.5, 1 - f), P.aboveHead(k, 5 + f * 0.5, 1 - f)] };
  }
  return {};
}

function carryHands(view: View, f: number): (k: Skel) => [Pt, Pt] {
  if (view === 'side') return (k) => { const p: Pt = [k.hx - 0.5, k.headT - 1 + f * 0]; return [p, [p[0] + 1, p[1]]]; };
  return (k) => [P.aboveHead(k, -3, -1), P.aboveHead(k, 3, -1)];
}

/** Build the skeleton for one frame. */
export function skeleton(look: ResolvedLook, anim: string, f: number, view: View): Skel {
  const b = BUILD_SPECS[look.build];
  const h = look.height;
  const hLeg = Math.sign(h) * Math.ceil(Math.abs(h) / 2), hTorso = h - hLeg;
  const legH = Math.max(1, b.legH + hLeg), torsoH = Math.max(4, b.torsoH + hTorso);
  const p = poseSpec(anim, f, view, look);
  const posture: Posture = look.posture;
  const stoop = posture === 'upright' ? 0 : 1;
  const jump = p.jump ?? 0, dy = (p.dy ?? 0) - jump;
  const cx = 12;
  const legTop0 = 30 - legH;
  const torsoTop = legTop0 - torsoH + dy;
  const headRows = b.child ? 11 : 12;
  const rx = b.child ? 5 : 6, ry = b.child ? 5.5 : 6;
  const lean = (p.lean ?? 0) + (view === 'side' ? stoop * (posture === 'hunch' ? 1 : 0) : 0);
  const headT = torsoTop - headRows + stoop + (p.headDy ?? 0);
  const hx = view === 'side' ? cx - 0.5 - lean - stoop : cx;
  const aw = b.armW;
  const shoulder: [Pt, Pt] = view === 'side'
    ? [[cx + 0.5 - lean - (aw % 2 ? 0 : 0.5), torsoTop + 1.5], [cx + 1.5 - lean - (aw % 2 ? 0 : 0.5), torsoTop + 1.5]]
    : [[cx - b.torsoHalf - aw / 2, torsoTop + 1.5], [cx + b.torsoHalf + aw / 2, torsoTop + 1.5]];
  const k: Skel = {
    view, b, cx, ground: 31 - jump, legTop: legTop0 + dy, torsoTop, torsoBot: torsoTop + torsoH - 1, torsoH, legH,
    headT, headRows, rx, ry, hx, stoop, lean, armLen: torsoH - 2 + (b.child ? 0 : 0), shoulder, hand: [[0, 0], [0, 0]],
    armZ: p.armZ ?? (view === 'side' ? [Z_ARM, Z_FAR] : view === 'back' ? [Z_ARM, Z_ARM] : [Z_ARM, Z_ARM]),
    feet: p.feet ?? [{ dx: 0, lift: 0 }, { dx: 0, lift: 0 }], sit: p.sit ?? false, lie: p.lie ?? false,
    eyes: p.eyes ?? 'open', mouth: p.mouth ?? 'idle', busy: p.busy ?? false, crossed: p.crossed ?? false, phase: p.phase ?? 0,
  };
  k.hand = p.hands ? p.hands(k) : restHands(k);
  return k;
}

/** Frame layout: [anim][dir] -> frame indices, plus the anim table for the baked sprite. */
export function animLayout(gait: Gait): { count: number; index: Array<{ anim: string; facing: Facing | null; f: number }>; anims: Record<string, { frames: number[]; fps: number; loop?: boolean; events?: Record<number, string> }> } {
  const index: Array<{ anim: string; facing: Facing | null; f: number }> = [];
  const anims: Record<string, { frames: number[]; fps: number; loop?: boolean; events?: Record<number, string> }> = {};
  for (const a of ANIMS) {
    const fps = (a.name === 'walk' || a.name === 'carrywalk') && gait === 'brisk' ? 10 : a.fps;
    const facings: Array<Facing | null> = a.dirs ? [...FACINGS] : [null];
    for (const d of facings) {
      const frames: number[] = [];
      for (let f = 0; f < a.frames; f++) { frames.push(index.length); index.push({ anim: a.name, facing: d, f }); }
      const def: { frames: number[]; fps: number; loop?: boolean; events?: Record<number, string> } = { frames, fps };
      if (a.loop === false) def.loop = false;
      if (a.events) def.events = { ...a.events };
      anims[d ? `${a.name}.${d}` : a.name] = def;
    }
  }
  // undirected aliases for systems that do not track facing
  anims.idle = anims['idle.down'];
  anims.walk = anims['walk.down'];
  return { count: index.length, index, anims };
}
