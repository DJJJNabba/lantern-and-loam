/**
 * Frame composition for the character rig. Layers add OPS (a mask + material + paint style, or a handful of detail
 * pixels) at a z depth; the frame is then transformed (mirror for the right facing, rotation for lying down) and only
 * THEN shaded, so light always comes from the upper-left. Finally a coloured outline is drawn and "post" ops (thin
 * props such as poles, which must not get a fat outline) are painted on top.
 */
import { Mask, PixelCanvas, outline } from '@/art/kit';
import type { Mat } from './materials';

export const FW = 24;
export const FH = 32;

/** Layer depths. Lower draws first. */
export const Z = {
  backFar: 2, hairBack: 6, propBack: 8, armFar: 10, legFar: 14, leg: 16, shoe: 18, skirt: 22, torso: 26, topDetail: 28,
  bodyAcc: 32, armBehindHead: 36, head: 40, face: 42, hair: 46, fringe: 48, beard: 50, faceAcc: 52, hat: 56, hatDetail: 58,
  arm: 62, handAcc: 64, armOver: 66, backNear: 70, prop: 80,
} as const;

export type Style = 'edge' | 'flat' | 'round' | 'band';
export type Pt = readonly [number, number];

export interface MaskOp { kind: 'mask'; m: Mask; mat: Mat; z: number; style: Style; frac: number; sep: boolean; rim: boolean; post: boolean; seq: number }
export interface PxOp { kind: 'px'; pts: Pt[]; ink: number; z: number; onlyOpaque: boolean; post: boolean; seq: number }
export type Op = MaskOp | PxOp;

export interface MaskOpts { style?: Style; frac?: number; sep?: boolean; rim?: boolean; post?: boolean }

/** Collects ops for one frame. */
export class FrameOps {
  readonly ops: Op[] = [];
  private seq = 0;
  constructor(readonly w = FW, readonly h = FH) {}
  mask(): Mask {
    return new Mask(this.w, this.h);
  }
  add(m: Mask, mat: Mat, z: number, o: MaskOpts = {}): this {
    if (m.count() === 0) return this;
    this.ops.push({ kind: 'mask', m, mat, z, style: o.style ?? 'edge', frac: o.frac ?? 0.3, sep: o.sep ?? false, rim: o.rim ?? true, post: o.post ?? false, seq: this.seq++ });
    return this;
  }
  px(pts: Pt[], ink: number, z: number, o: { onlyOpaque?: boolean; post?: boolean } = {}): this {
    if (!pts.length) return this;
    this.ops.push({ kind: 'px', pts: pts.map(([x, y]) => [Math.floor(x), Math.floor(y)] as const), ink, z, onlyOpaque: o.onlyOpaque ?? false, post: o.post ?? false, seq: this.seq++ });
    return this;
  }
  /** Mirror every op horizontally (the right facing is the mirrored left geometry, shaded afterwards). */
  flip(): this {
    for (const op of this.ops) {
      if (op.kind === 'mask') op.m = op.m.flipX();
      else op.pts = op.pts.map(([x, y]) => [this.w - 1 - x, y] as const);
    }
    return this;
  }
  /** Rotate 90° counter-clockwise (head to the left) and translate, for lying poses. */
  rotateCCW(offX: number, offY: number): this {
    const map = (x: number, y: number): Pt => [y - offX, this.w - 1 - x + offY];
    for (const op of this.ops) {
      if (op.kind === 'mask') {
        const m = new Mask(this.w, this.h);
        op.m.each((x, y) => { const [nx, ny] = map(x, y); m.set(nx, ny); });
        op.m = m;
      } else op.pts = op.pts.map(([x, y]) => map(x, y));
    }
    return this;
  }
  shiftAll(dx: number, dy: number): this {
    for (const op of this.ops) {
      if (op.kind === 'mask') op.m = op.m.shift(dx, dy);
      else op.pts = op.pts.map(([x, y]) => [x + dx, y + dy] as const);
    }
    return this;
  }
}

// ------------------------------------------------------------------------------------------------ painting

/**
 * Edge shading: per horizontal run, the right `frac` of the run is shadow, the leftmost pixel is lit; per vertical run,
 * the top pixel is lit (unless in shadow) and the bottom pixel is shadow. Crisp 3-4 tone clusters, light upper-left.
 */
function paintEdge(c: PixelCanvas, m: Mask, mat: Mat, frac: number, rim: boolean): void {
  const { w, h } = m;
  const tone = new Uint8Array(w * h); // 0 none, 1 s, 2 m, 3 l
  for (let y = 0; y < h; y++) {
    let x = 0;
    while (x < w) {
      if (!m.has(x, y)) { x++; continue; }
      let b = x;
      while (m.has(b + 1, y)) b++;
      const width = b - x + 1;
      const sw = width >= 2 ? Math.max(1, Math.round(width * frac)) : 0;
      for (let i = x; i <= b; i++) tone[y * w + i] = i > b - sw ? 1 : 2;
      if (rim && width >= 3 && tone[y * w + x] === 2) tone[y * w + x] = 3;
      x = b + 1;
    }
  }
  for (let x = 0; x < w; x++)
    for (let y = 0; y < h; y++) {
      if (!m.has(x, y)) continue;
      const k = y * w + x;
      if (rim && !m.has(x, y - 1) && tone[k] === 2 && m.has(x, y + 1)) tone[k] = 3;
      if (!m.has(x, y + 1) && m.has(x, y - 1)) tone[k] = 1;
    }
  m.each((x, y) => {
    const t = tone[y * w + x];
    c.set(x, y, t === 1 ? mat.s : t === 3 ? mat.l : mat.m);
  });
}

/** Round (ellipsoid) shading onto s/m/l for heads and blobs. */
function paintRound(c: PixelCanvas, m: Mask, mat: Mat): void {
  const b = m.bounds();
  if (!b) return;
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  m.each((x, y) => {
    const u = (x + 0.5 - cx) / (b.w / 2), v = (y + 0.5 - cy) / (b.h / 2);
    const lit = -0.62 * u - 0.5 * v; // towards the upper-left
    c.set(x, y, lit > 0.42 ? mat.l : lit < -0.38 ? mat.s : mat.m);
  });
}

/** Horizontal bands (folds): alternate m / s rows every 2 px — used for quilting and knit. */
function paintBand(c: PixelCanvas, m: Mask, mat: Mat, frac: number): void {
  paintEdge(c, m, mat, frac, true);
  m.each((x, y) => { if (y % 3 === 0 && m.has(x, y - 1) && m.has(x, y + 1) && c.get(x, y) !== mat.s) c.set(x, y, mat.s); });
}

function paintMaskOp(c: PixelCanvas, op: MaskOp, owner: Int16Array, ramps: string[]): void {
  if (op.style === 'flat') op.m.each((x, y) => c.set(x, y, op.mat.m));
  else if (op.style === 'round') paintRound(c, op.m, op.mat);
  else if (op.style === 'band') paintBand(c, op.m, op.mat, op.frac);
  else paintEdge(c, op.m, op.mat, op.frac, op.rim);
  if (op.sep) {
    // contact line: where this part overlaps an earlier part of the SAME ramp, darken this part's edge
    // only on the shadow sides (right / below) so the overlapping part keeps a lit left edge
    const N4: Pt[] = [[1, 0], [0, 1]];
    op.m.each((x, y) => {
      for (const [dx, dy] of N4) {
        const nx = x + dx, ny = y + dy;
        if (op.m.has(nx, ny) || nx < 0 || ny < 0 || nx >= c.w || ny >= c.h) continue;
        const o = owner[ny * c.w + nx];
        if (o >= 0 && ramps[o] === op.mat.ramp) { c.set(x, y, op.mat.d); return; }
      }
    });
  }
  const id = ramps.length;
  ramps.push(op.mat.ramp);
  op.m.each((x, y) => { if (x >= 0 && y >= 0 && x < c.w && y < c.h) owner[y * c.w + x] = id; });
}

function paintPx(c: PixelCanvas, op: PxOp): void {
  for (const [x, y] of op.pts) if (!op.onlyOpaque || c.opaque(x, y)) c.set(x, y, op.ink);
}

/** Paint all ops (z order, stable), outline, then post ops. */
export function render(f: FrameOps): PixelCanvas {
  const c = new PixelCanvas(f.w, f.h);
  const owner = new Int16Array(f.w * f.h).fill(-1);
  const ramps: string[] = [];
  const sorted = [...f.ops].sort((a, b) => a.z - b.z || a.seq - b.seq);
  for (const op of sorted) {
    if (op.post) continue;
    if (op.kind === 'mask') paintMaskOp(c, op, owner, ramps);
    else paintPx(c, op);
  }
  outline(c, {});
  for (const op of sorted) {
    if (!op.post) continue;
    if (op.kind === 'mask') paintMaskOp(c, op, owner, ramps);
    else paintPx(c, op);
  }
  return c;
}

// ------------------------------------------------------------------------------------------------ shape helpers

/** Capsule (thick segment) from a to b, radius r, tested at pixel centres. */
export function capsule(w: number, h: number, a: Pt, b: Pt, r: number): Mask {
  const m = new Mask(w, h);
  const [ax, ay] = a, [bx, by] = b;
  const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-6;
  const x0 = Math.floor(Math.min(ax, bx) - r - 1), x1 = Math.ceil(Math.max(ax, bx) + r + 1);
  const y0 = Math.floor(Math.min(ay, by) - r - 1), y1 = Math.ceil(Math.max(ay, by) + r + 1);
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5;
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L2));
      const qx = ax + dx * t - px, qy = ay + dy * t - py;
      if (qx * qx + qy * qy <= r * r + 0.01) m.set(x, y);
    }
  return m;
}

/** Parameter t (0 at a, 1 at b) of the pixel centre projected on segment a-b. */
export function along(a: Pt, b: Pt, x: number, y: number): number {
  const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1e-6;
  return ((x + 0.5 - a[0]) * dx + (y + 0.5 - a[1]) * dy) / L2;
}

export const rect = (x: number, y: number, w: number, h: number): Mask => Mask.rect(FW, FH, Math.round(x), Math.round(y), Math.round(w), Math.round(h));
export const ell = (cx: number, cy: number, rx: number, ry: number): Mask => Mask.ellipse(FW, FH, cx, cy, rx, ry);
export const poly = (pts: ReadonlyArray<Pt>): Mask => new Mask(FW, FH).addPolygon(pts);
export const empty = (): Mask => new Mask(FW, FH);
export const rows = (m: Mask, y0: number, y1: number): Mask => m.intersect(Mask.rect(FW, FH, 0, y0, FW, y1 - y0 + 1));
export const cols = (m: Mask, x0: number, x1: number): Mask => m.intersect(Mask.rect(FW, FH, x0, 0, x1 - x0 + 1, FH));
/** 1-px line as a mask. */
export function lineMask(a: Pt, b: Pt): Mask {
  const c = new PixelCanvas(FW, FH);
  c.line(a[0], a[1], b[0], b[1], 1);
  return c.mask();
}
