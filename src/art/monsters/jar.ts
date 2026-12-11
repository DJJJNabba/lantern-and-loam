/**
 * The Root Cellars storage jar, shared by the jar mimic's `hide` pose so the disguise matches the jar node.
 * The Depths object artist can import `drawStorageJar(c, {})` for `obj.depths.storage_jar` (16x24 canvas, base on
 * row 22) so the two stay identical. Clay body, rope band at the neck, a wooden lid with a wax-seal dot.
 */
import { Mask, type PixelCanvas } from '@/art/kit';
import { C, E, R, blob, dots, eye, type Pose } from './lib';

export interface JarOpts {
  x?: number;
  lift?: number;
  squash?: number;
  /** Lid lift in px (0 = closed). */
  lid?: number;
  /** 1 = tipped forward (spray). */
  tilt?: number;
  /** -1 no feet (node), 0 stand, 1..4 scoot cycle. */
  feet?: number;
  /** Eyes in the gap under the lid (mimic only). */
  eyes?: Pose['e'];
  /** 1 = eyes glow amber (rattle telegraph). */
  glow?: number;
  /** Body ramp (default clay); variants of the node may pass 'earth'. */
  ramp?: string;
}

export function drawStorageJar(c: PixelCanvas, o: JarOpts = {}): void {
  const dx = o.x ?? 0, lift = o.lift ?? 0, sq = o.squash ?? 0, lid = o.lid ?? 0, feet = o.feet ?? -1;
  const ramp = o.ramp ?? 'clay';
  const base = (feet >= 0 ? 21.6 : 22.8) - lift;
  const cx = 8 + dx;
  const ry = 7.2 * (1 + sq * 0.25), rx = 5.9 * (1 - sq * 0.2);
  const cy = base - ry;
  // feet (behind the body), two visible at the front
  if (feet >= 0) {
    const ph = feet % 2 === 1 ? 1 : 0, ph2 = feet === 2 || feet === 4 ? 1 : 0;
    const f1 = C(c, cx - 3.5, base - 1, cx - 4 - ph, base + 1.2 - ph * 0.5, 1.3);
    const f2 = C(c, cx + 3.2, base - 1, cx + 3.6 + ph2, base + 1.2 - ph2 * 0.5, 1.3);
    blob(c, f1, ramp, { from: 1, to: 3 });
    blob(c, f2, ramp, { from: 0, to: 2 });
  }
  // body: an ovoid that is widest above the middle
  const body = E(c, cx, cy, rx, ry).union(E(c, cx, cy - ry * 0.25, rx + 0.4, ry * 0.7));
  blob(c, body, ramp, { ambient: 0.28, rim: 0 });
  // dark glaze poured over the shoulder, dripping in a wavy edge
  const gy = cy - ry * 0.15;
  const glaze = body.intersect(Mask.fromFn(c.w, c.h, (x, y) => y < gy + ((Math.round(x - dx) * 7) % 5 === 1 ? 2.5 : (Math.round(x - dx) % 4 === 0 ? 1.2 : 0))));
  blob(c, glaze, 'earth', { from: 1, to: 4, ambient: 0.3 });
  glaze.edge().each((x, y) => { if (!glaze.has(x, y + 1) && body.has(x, y + 1)) c.set(x, y, 'earth.1'); });
  // neck + rope band
  const ny = Math.round(cy - ry + 0.6);
  const neck = R(c, Math.round(cx - 3), ny - 1, 6, 2);
  blob(c, neck, ramp, { from: 1, to: 3, flat: 1 });
  for (let x = Math.round(cx - 3); x < Math.round(cx + 3); x++) c.set(x, ny, x % 2 ? 'straw.2' : 'straw.3');
  // gap + eyes under a lifted lid
  const lidY = ny - 2 - lid;
  if (lid > 0) {
    const gap = R(c, Math.round(cx - 3), lidY + 2, 6, Math.max(1, lid));
    c.paintMask(gap, 'ink.0');
    if (o.eyes && o.eyes !== 'h') {
      const ey = Math.min(ny - 1, lidY + 2 + Math.floor((lid - 1) / 2));
      const gl = o.glow ? 'amber.4' : 'paper.4';
      if (o.eyes === 'x' || o.eyes === 'c') dots(c, [[Math.round(cx - 2), ey, 'clay.0'], [Math.round(cx + 1), ey, 'clay.0']]);
      else {
        eye(c, Math.round(cx - 2), ey, 'o', { size: 1, dark: gl });
        eye(c, Math.round(cx + 1), ey, 'o', { size: 1, dark: gl });
        if (o.glow) { c.set(Math.round(cx - 1), ey, 'amber.2'); c.set(Math.round(cx + 2), ey, 'amber.2'); }
      }
    }
  }
  // wooden lid: lit top over a darker rim, wax seal dot
  const lx = Math.round(cx - 4), tilt = o.tilt ?? 0;
  const lidM = E(c, cx - tilt, lidY + 0.5, 4.2, 1.6);
  blob(c, lidM, 'wood', { from: 2, to: 5, flat: 1 });
  for (let x = lx; x < lx + 8; x++) if (c.get(x, lidY + 1)) c.set(x, lidY + 2, x < cx ? 'wood.2' : 'wood.1');
  c.set(Math.round(cx - tilt), lidY, 'vermilion.2');
  c.set(Math.round(cx - tilt) - 1, lidY, 'vermilion.3');
}
