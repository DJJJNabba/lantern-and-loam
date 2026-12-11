/**
 * Light budget (ARCHITECTURE §6: <= 64 lights per frame). When a scene submits more (a lantern-lined village at dusk),
 * lights that overlap on screen are MERGED first (centroid, max radius, summed intensity capped), then the rest are
 * capped nearest-to-the-view-centre first; the last few kept lights fade by rank so the cut never pops.
 * Works in place on the renderer's packed light buffer (LIGHT_FLOATS = 8: x y r halo r g b intensity).
 */
export const LIGHT_BUDGET = 64;
const LF = 8;
/** Lights closer than this fraction of the smaller radius merge. */
const MERGE_FRAC = 0.35;
const FADE_TAIL = 8;

let order = new Int32Array(256);
let dist = new Float64Array(256);
let alive = new Uint8Array(256);
let tmp = new Float32Array(256 * LF);

/** Returns the new light count (<= budget). `cx, cy` = view centre in world px. Allocation-free in steady state. */
export function cullLights(d: Float32Array, n: number, budget: number, cx: number, cy: number): number {
  if (n <= budget) return n;
  if (order.length < n) { order = new Int32Array(n * 2); dist = new Float64Array(n * 2); alive = new Uint8Array(n * 2); tmp = new Float32Array(n * 2 * LF); }
  // 1) merge near-coincident lights (scan in x order)
  const ord = order.subarray(0, n);
  for (let i = 0; i < n; i++) { ord[i] = i; alive[i] = 1; }
  ord.sort((a, b) => d[a * LF]! - d[b * LF]!);
  for (let ii = 0; ii < n; ii++) {
    const i = ord[ii]!;
    if (!alive[i]) continue;
    const io = i * LF;
    for (let jj = ii + 1; jj < n; jj++) {
      const j = ord[jj]!, jo = j * LF;
      const dx = d[jo]! - d[io]!;
      if (dx > d[io + 2]! * MERGE_FRAC) break;
      if (!alive[j]) continue;
      const lim = Math.min(d[io + 2]!, d[jo + 2]!) * MERGE_FRAC;
      if (Math.abs(dx) > lim || Math.abs(d[jo + 1]! - d[io + 1]!) > lim) continue;
      const wi = d[io + 7]!, wj = d[jo + 7]!, ws = wi + wj || 1;
      d[io] = (d[io]! * wi + d[jo]! * wj) / ws; d[io + 1] = (d[io + 1]! * wi + d[jo + 1]! * wj) / ws;
      d[io + 2] = Math.max(d[io + 2]!, d[jo + 2]!) * 1.08; d[io + 3] = Math.max(d[io + 3]!, d[jo + 3]!) * 1.08;
      for (let c = 4; c < 7; c++) d[io + c] = (d[io + c]! * wi + d[jo + c]! * wj) / ws;
      d[io + 7] = Math.min(1.6, wi + wj * 0.7);
      alive[j] = 0;
    }
  }
  // 2) nearest to the view centre first (distance to the light's edge, so big lights near the edge still count)
  let m = 0;
  for (let i = 0; i < n; i++) {
    if (!alive[i]) continue;
    dist[i] = Math.hypot(d[i * LF]! - cx, d[i * LF + 1]! - cy) - d[i * LF + 2]! * 0.5;
    order[m++] = i;
  }
  const idx = order.subarray(0, m);
  if (m > budget) idx.sort((a, b) => dist[a]! - dist[b]! || a - b);
  const keep = Math.min(budget, m);
  // 3) compact into the front of the buffer; fade the tail of a capped list
  for (let k = 0; k < keep; k++) { const o = idx[k]! * LF; for (let c = 0; c < LF; c++) tmp[k * LF + c] = d[o + c]!; }
  for (let k = 0; k < keep * LF; k++) d[k] = tmp[k]!;
  if (m > budget) for (let k = Math.max(0, keep - FADE_TAIL); k < keep; k++) d[k * LF + 7] *= (keep - k) / (FADE_TAIL + 1);
  return keep;
}
