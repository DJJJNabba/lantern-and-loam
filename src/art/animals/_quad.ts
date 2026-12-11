/**
 * Quadruped rig (not an art module): body + four legs + neck/head + tail, posed per frame. Species supply the head,
 * tail and decorations through hooks; the rig handles gait, eating, sleeping, hopping and view changes.
 * Side views are authored facing right; `Rig` mirrors geometry for left (shading stays upper-left).
 */
import { Mask, ink, shift, type Ink } from '@/art/kit';
import { shade } from '@/art/palette';
import { Rig, fluff, type Pose } from './_lib';

export type View = 'side' | 'front' | 'back';
export interface Geo {
  p: Pose;
  view: View;
  /** body centre and radii (side: rx = half length) */
  bx: number; by: number; brx: number; bry: number;
  /** head centre */
  hx: number; hy: number;
  ground: number;
  eat: boolean; sleep: boolean;
  /** 0/1 alternating for idle ear flicks / breathing */
  tick: number;
  /** the body mask (after pose) */
  body: Mask;
}

export interface QuadSpec {
  ground?: number;
  coat: string; coatFrom?: number; coatTo?: number;
  shaggy?: boolean; shagSeed?: number;
  /** side-view body half length / half depth; front-view half width */
  len: number; depth: number; width: number;
  /** body centre x in side view */
  bodyX: number;
  legLen: number; legW: number;
  legInk: [Ink, Ink]; hoof: Ink;
  /** leg spread from body centre (fraction of len) */
  hip?: number;
  /** stride px */
  stride?: number;
  /** head offset from body centre (side view, standing) */
  headDX: number; headDY: number;
  /** neck thickness radius */
  neckR: number;
  /** front view: head centre dy from body centre */
  frontHeadDY: number;
  head(r: Rig, g: Geo): void;
  tail?(r: Rig, g: Geo): void;
  /** drawn after the body, before neck/head (saddle, bundles, markings) */
  deco?(r: Rig, g: Geo): void;
  /** happy hop height */
  hop?: number;
  /** sleep curled into a ball (cats, foxes, dogs) instead of lying flat */
  curl?: boolean;
}

/** Capsule (thick segment) mask. */
export function capsule(r: Rig, x0: number, y0: number, x1: number, y1: number, rad: number): Mask {
  let m = r.empty();
  const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
  const rr = Math.max(0.8, rad);
  for (let i = 0; i <= n; i++) m = m.union(r.ell(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, rr, rr));
  return m;
}

export function coatFill(r: Rig, s: QuadSpec, m: Mask, bias = 0, seed = 0): void {
  if (s.shaggy) fluff(r.c, m, s.coat, { from: s.coatFrom, to: s.coatTo, seed: (s.shagSeed ?? 5) + seed, density: 0.6, bias });
  else r.blob(m, s.coat, { from: s.coatFrom, to: s.coatTo, bias });
}

export function drawQuad(r: Rig, p: Pose, s: QuadSpec): Geo {
  const G = s.ground ?? r.h - 1;
  const view: View = p.dir === 'down' ? 'front' : p.dir === 'up' ? 'back' : 'side';
  const sleep = p.act === 'sleep', eat = p.act === 'eat', happy = p.act === 'happy';
  const walk = p.act === 'walk';
  const tick = p.f % 2;
  const hopY = happy ? [1, -Math.ceil((s.hop ?? 3) / 2), -(s.hop ?? 3), -1][p.f] : 0;
  const bobY = walk && p.f % 2 === 1 ? -1 : 0;
  const breath = (p.act === 'idle' || sleep) && tick ? 0.35 : 0;
  const legLen = sleep ? 1 : happy && (p.f === 1 || p.f === 2) ? s.legLen - 1 : happy && p.f === 0 ? s.legLen - 1 : s.legLen;
  const lift = happy ? hopY : 0;
  const by = G + lift - legLen - s.depth * 0.75 + bobY + (sleep ? 0.6 : 0);
  const stride = s.stride ?? Math.max(1, Math.round(s.legW * 0.9));
  // leg foot offsets per frame: pair A (near-front + far-hind), pair B (far-front + near-hind)
  const swing = walk ? [stride, 0, -stride, 0][p.f] : 0;
  const liftA = walk && p.f === 1 ? 1 : 0, liftB = walk && p.f === 3 ? 1 : 0;
  const footY = G + lift;
  const [lL, lD] = s.legInk;
  const farInk = shade(ink(lD), -1);
  const leg = (hipX: number, topY: number, off: number, up: number, far: boolean): void => {
    const bottom = Math.round(footY - up);
    const top = Math.round(topY);
    for (let y = top; y <= bottom; y++) {
      const t = (y - top) / Math.max(1, bottom - top);
      const x0 = Math.round(hipX + off * t - s.legW / 2);
      for (let i = 0; i < s.legW; i++) {
        let k: Ink = y === bottom ? s.hoof : i === 0 && s.legW > 1 ? lL : lD;
        if (s.legW === 1) k = y === bottom ? s.hoof : lL;
        r.dot(x0 + i, y, k);
        if (far) r.dot(x0 + i, y, y === bottom ? s.hoof : farInk);
      }
    }
  };
  const brx = s.len + breath * 0.3, bry = s.depth + breath;
  let g: Geo;
  const special = p.act === 'sit' || p.act === 'stretch' || p.act === 'bound' || (sleep && s.curl);
  if (view === 'side' && special) {
    const bx = s.bodyX, hip = (s.hip ?? 0.62) * s.len;
    const L = s.len, D = s.depth;
    let rear: [number, number], fore: [number, number];
    let hx: number, hy: number;
    const fl: Array<[number, number, number, number, boolean]> = []; // hipX, topY, footOffset, lift, far
    let body: Mask;
    let yOff = 0;
    if (sleep) {
      const R = D * 1.3 + breath * 0.4;
      body = r.ell(bx, G - R + 0.5, R * 1.25, R);
      g = { p, view, bx, by: G - R, brx: R * 1.25, bry: R, hx: bx + R * 0.8, hy: G - R * 0.55, ground: G, eat, sleep, tick, body };
      coatFill(r, s, body);
      s.deco?.(r, g);
      s.tail?.(r, g);
      s.head(r, g);
      return g;
    }
    if (p.act === 'sit') {
      rear = [bx - L * 0.15, G - D * 0.95];
      fore = [bx + L * 0.35, G - legLen - D * 1.25 - D * 0.6 * tick * 0];
      hx = fore[0] + s.headDX * 0.45; hy = fore[1] + s.headDY - 0.5;
      fl.push([fore[0] + 1 + L * 0.15, fore[1] + D * 0.4, 0, 0, true], [fore[0] + L * 0.15, fore[1] + D * 0.4, 0, 0, false]);
    } else if (p.act === 'stretch') {
      // play-bow / morning stretch: chest down, rump up, forelegs reaching forward
      const k = [0.4, 1, 0.6][p.f % 3];
      rear = [bx - L * 0.4, by - k * 1.5];
      fore = [bx + L * 0.4, by + k * 2];
      hx = fore[0] + s.headDX * 0.6; hy = fore[1] + s.headDY * 0.4 + k;
      fl.push([bx - hip + 1, rear[1] + D * 0.35, 0, 0, true], [bx + hip + 1, fore[1] + D * 0.3, 2 * k + 1, 0, true]);
      fl.push([bx - hip, rear[1] + D * 0.35, 0, 0, false], [bx + hip, fore[1] + D * 0.3, 2 * k + 2, 0, false]);
    } else {
      // bound: gather, launch, flight, land
      const f = p.f % 4;
      yOff = [0, -2, -4, -1][f];
      const tilt = [0, -1.5, 0, 1.5][f];
      rear = [bx - L * 0.4, by + yOff - tilt * 0.5];
      fore = [bx + L * 0.4, by + yOff + tilt * 0.5];
      hx = bx + s.headDX; hy = by + s.headDY + yOff - (f === 1 ? 1 : 0);
      const sp = [[-1, 1], [-3, 4], [-4, 4], [2, 3]][f];
      fl.push([bx - hip + 1, rear[1] + D * 0.35, sp[0] * 0.5, f === 3 ? 2 : -yOff, true], [bx + hip + 1, fore[1] + D * 0.35, sp[1] * 0.6, f === 1 || f === 0 ? 0 : -yOff + 1, true]);
      fl.push([bx - hip, rear[1] + D * 0.35, sp[0], f === 3 ? 2 : -yOff, false], [bx + hip, fore[1] + D * 0.35, sp[1], f === 0 ? 0 : -yOff + 1, false]);
    }
    for (const L0 of fl) if (L0[4]) leg(L0[0], L0[1], L0[2], L0[3], true);
    body = r.ell(rear[0], rear[1], L * 0.62, D).union(r.ell(fore[0], fore[1], L * 0.62, D));
    g = { p, view, bx, by: (rear[1] + fore[1]) / 2, brx: L, bry: D, hx, hy, ground: G, eat, sleep, tick, body };
    s.tail?.(r, g);
    coatFill(r, s, body);
    for (const L0 of fl) if (!L0[4]) leg(L0[0], L0[1], L0[2], L0[3], false);
    if (p.act === 'sit') r.blob(r.ell(rear[0] + 1, G - 1, 2, 1), s.coat, { from: s.coatFrom, to: s.coatTo }); // hind paw
    s.deco?.(r, g);
    coatFill(r, s, capsule(r, fore[0] + L * 0.25, fore[1] - D * 0.3, hx - 0.5, hy + 0.5, s.neckR), 0.05, 2);
    s.head(r, g);
    return g;
  }
  if (view === 'side') {
    const bx = s.bodyX;
    const hip = (s.hip ?? 0.62) * s.len;
    const legTop = by + bry * 0.35;
    if (!sleep) {
      leg(bx + hip + 1, legTop, swing * -1, liftB, true); // far front
      leg(bx - hip + 1, legTop, swing, liftA, true); // far hind
    }
    const body = r.ell(bx, by, brx, bry);
    g = { p, view, bx, by, brx, bry, hx: 0, hy: 0, ground: G, eat, sleep, tick, body };
    // head position
    let hx = bx + s.headDX, hy = by + s.headDY;
    if (eat) { hx = bx + s.len + 2; hy = G - 2 - (p.f % 2 ? 0 : 1); }
    if (sleep) { hx = bx + s.len * 0.75; hy = by - s.depth * 0.5; }
    g.hx = hx; g.hy = hy;
    s.tail?.(r, g);
    coatFill(r, s, body);
    if (!sleep) {
      leg(bx + hip, legTop, swing, liftA, false); // near front
      leg(bx - hip, legTop, -swing, liftB, false); // near hind
    } else {
      // folded legs: small tucks under the body
      r.dots([[Math.round(bx + hip - 1), Math.round(by + bry)], [Math.round(bx + hip), Math.round(by + bry)]], s.legInk[1]);
    }
    s.deco?.(r, g);
    // neck
    const nx0 = bx + s.len * 0.62, ny0 = by - s.depth * 0.25;
    if (!sleep) coatFill(r, s, capsule(r, nx0, ny0, hx - 0.5, hy + 0.5, s.neckR), 0.05, 2);
    s.head(r, g);
    return g;
  }
  // front / back
  const cx = r.w / 2;
  const sx = s.width;
  // ¾ top-down: from the front/back we also see the back, so the body reads deeper and sits lower on the legs
  const sitF = p.act === 'sit';
  const fry = bry * (sitF ? 1.6 : 1.3), fby = by - bry * 0.05 + 0.5 + (sitF ? legLen * 0.5 : 0);
  const legTop = fby + fry * 0.4;
  const front = view === 'front';
  const aUp = liftA, bUp = liftB;
  g = { p, view, bx: cx, by: fby, brx: sx, bry: fry, hx: cx, hy: fby + s.frontHeadDY, ground: G, eat, sleep, tick, body: r.empty() };
  if (eat) g.hy = fby + s.frontHeadDY + s.depth * 0.9;
  if (sleep) g.hy = fby + s.frontHeadDY + 1.5;
  if (!front) s.head(r, g);
  if (!sleep) {
    // rear pair (further away, shorter, darker), then near pair
    // far (hind) legs at the flanks, near (front) legs tucked a little under the chest: the stance tapers instead of
    // reading as four posts under a box
    const inner = Math.max(2, sx - s.legW / 2 - 0.5);
    const outer = Math.max(1.5, sx - s.legW - 1);
    const lp = (x: number, up: number, far: boolean): void => leg(x, legTop, 0, up + (far ? 1 : 0), far);
    lp(cx - inner, front ? bUp : aUp, true);
    lp(cx + inner, front ? aUp : bUp, true);
    lp(cx - outer, front ? aUp : bUp, false);
    lp(cx + outer, front ? bUp : aUp, false);
  }
  // barrel seen end-on: broad across the back, narrowing towards the chest / rump below
  const body = r.ell(cx, fby - fry * 0.15, sx + breath * 0.3, fry * 0.85).union(r.ell(cx, fby + fry * 0.25, sx * 0.8 + breath * 0.3, fry * 0.75));
  g.body = body;
  if (!front) {
    coatFill(r, s, body);
    s.deco?.(r, g);
    s.tail?.(r, g);
  } else {
    s.tail?.(r, g);
    coatFill(r, s, body);
    s.deco?.(r, g);
    s.head(r, g);
  }
  return g;
}

/** Darken a mask region one step (far-side parts, shadows under fringes). */
export const darkenIn = (r: Rig, m: Mask, steps = 1): void => { shift(r.c, m, -steps); };
