/** Alloc-free instance writer (see batch.ts for the layout). */
import type { Frame } from '@/core/art';
import type { RGB, RGBA } from '@/core/types';
import { InstanceList } from './batch';

/** Virtual page -> [layer, x, y] of the uploaded texture array (see buildAtlasLayers). null = identity. */
let pageMap: Int32Array | null = null;
/** Installed by the renderer whenever it uploads an atlas (one live renderer per page). */
export function setPageMap(map: Int32Array | null): void { pageMap = map; }

export function writeInstance(
  list: InstanceList, sortKey: number, f: Frame,
  x: number, y: number, z: number, sway: number,
  ax: number, ay: number, sx: number, sy: number,
  rot: number, alpha: number, flash: number, phase: number,
  tint: RGB | undefined, flags: number,
  rowA: number, rowB: number, mix: number,
  outline: RGBA | null | undefined,
  fx = f.x, fy = f.y, fw = f.w, fh = f.h,
): number {
  const o = list.push(sortKey);
  const d = list.data;
  d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = sway;
  const pg = f.page, m = pageMap;
  if (m !== null && pg * 3 + 2 < m.length) { d[o + 4] = fx + m[pg * 3 + 1]!; d[o + 5] = fy + m[pg * 3 + 2]!; d[o + 23] = m[pg * 3]!; }
  else { d[o + 4] = fx; d[o + 5] = fy; d[o + 23] = pg; }
  d[o + 6] = fw; d[o + 7] = fh;
  d[o + 8] = ax; d[o + 9] = ay; d[o + 10] = sx; d[o + 11] = sy;
  d[o + 12] = rot; d[o + 13] = alpha; d[o + 14] = flash; d[o + 15] = phase;
  if (tint) { d[o + 16] = tint[0]; d[o + 17] = tint[1]; d[o + 18] = tint[2]; }
  else { d[o + 16] = 1; d[o + 17] = 1; d[o + 18] = 1; }
  d[o + 19] = flags;
  d[o + 20] = rowA; d[o + 21] = rowB; d[o + 22] = mix;
  if (outline) { d[o + 24] = outline[0]; d[o + 25] = outline[1]; d[o + 26] = outline[2]; d[o + 27] = outline[3]; }
  else { d[o + 24] = 0; d[o + 25] = 0; d[o + 26] = 0; d[o + 27] = 0; }
  return o;
}
