/**
 * UI skin — the title logo "Lantern & Loam". Letters are swept with a slanted calligraphic nib along hand-placed
 * paths (thick downstrokes, thin hairlines, brush-cut terminals), filled cream with a vermilion lacquer extrusion and
 * an ink outline. The "o" of Loam is a lit paper lantern (emissive amber) hanging on its cord; a terrace line with a
 * tea sprout runs beneath. `ui.logo` 200x64, `ui.logo.small` 96x28 (same paths, smaller nib).
 */
import { Mask, PixelCanvas, outline, sprite } from '@/art/kit';
import type { SpriteSource } from '@/core/art';

type Pt = [number, number];
type Path = Pt[];
/** Letter = paths in a 0..22 cap-height space (x-height top at y=8, baseline y=22) + advance width. */
interface Glyph { w: number; paths: Path[] }

const G: Record<string, Glyph> = {
  L: { w: 13, paths: [[[0, 1.2], [3, 0]], [[2.5, 0], [2.2, 11], [2, 21.5]], [[2, 21.5], [7, 21.2], [12.5, 20.2]]] },
  a: { w: 13, paths: [[[10, 10.5], [7.5, 8.6], [4, 9.2], [1.5, 13], [1.3, 18], [3.2, 21.8], [6.5, 21.6], [10, 17.5]], [[10.4, 8.4], [10.2, 16], [10.6, 21.4], [12.6, 20.6]]] },
  n: { w: 12, paths: [[[0.2, 9.4], [1.6, 8.4], [1.6, 22]], [[1.6, 12.5], [4.2, 9], [7.6, 8.7], [9.6, 11.5], [9.6, 21.4], [11.6, 20.6]]] },
  t: { w: 9, paths: [[[3.6, 2.2], [3.4, 13], [3.6, 20.4], [5.6, 21.8], [8.6, 20.6]], [[0, 9.4], [4, 8.8], [8.6, 8.4]]] },
  e: { w: 11, paths: [[[1.4, 14.2], [9.8, 13.6]], [[9.8, 13.6], [9.4, 10.4], [6.6, 8.6], [3.4, 9.2], [1.3, 13], [1.3, 18], [3.6, 21.8], [7.2, 21.8], [10, 19.4]]] },
  r: { w: 9, paths: [[[0.2, 9.4], [1.6, 8.4], [1.6, 22]], [[1.6, 12.8], [3.8, 9.4], [6.4, 8.6], [8.6, 10]]] },
  m: { w: 17, paths: [[[0.2, 9.4], [1.6, 8.4], [1.6, 22]], [[1.6, 12.5], [3.6, 9], [6.2, 8.8], [7.8, 11.5], [7.8, 22]], [[7.8, 12.5], [9.8, 9], [12.6, 8.8], [14.2, 11.5], [14.2, 21.4], [16.4, 20.6]]] },
  '&': { w: 14, paths: [[[13, 22], [4.4, 11.6], [3.2, 7], [4.2, 3.6], [6.6, 2.8], [8.6, 4.6], [8.2, 8], [2.6, 13.4], [1.2, 17.4], [2.8, 21], [6.4, 22], [9.6, 19.8], [12.4, 14.6]]] },
  ' ': { w: 3.5, paths: [] },
  o: { w: 14, paths: [] }, // the lantern takes this place
};

const NIB_ANGLE = (36 * Math.PI) / 180;

/** Sweep a slanted nib of length `nib` along a polyline (scaled by s, offset ox/oy) into mask m. */
function sweep(m: Mask, path: Path, s: number, ox: number, oy: number, nib: number): void {
  const nx = Math.cos(NIB_ANGLE) * nib, ny = -Math.sin(NIB_ANGLE) * nib;
  for (let i = 0; i < path.length - 1; i++) {
    const [ax, ay] = path[i], [bx, by] = path[i + 1];
    const len = Math.hypot(bx - ax, by - ay) * s, steps = Math.max(1, Math.ceil(len * 4));
    for (let k = 0; k <= steps; k++) {
      const u = k / steps, px = ox + (ax + (bx - ax) * u) * s, py = oy + (ay + (by - ay) * u) * s;
      for (let t = -0.5; t <= 0.5; t += 0.05) {
        const x = Math.floor(px + nx * t), y = Math.floor(py + ny * t);
        if (x >= 0 && y >= 0 && x < m.w && y < m.h) m.data[y * m.w + x] = 1;
      }
    }
  }
}

interface LogoSpec { w: number; h: number; s: number; nib: number; x0: number; base: number; depth: number; lantern: number; terrace: number; small: boolean; gap: number; sprout: number }

function drawLogo(c: PixelCanvas, L: LogoSpec): void {
  const text = 'Lantern & Loam';
  const letters = new Mask(c.w, c.h);
  let x = L.x0, lanternX = 0;
  const capTop = L.base - 22 * L.s;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i], g = G[ch];
    if (ch === 'o' && i > 8) lanternX = x + (g.w * L.s) / 2;
    for (const p of g.paths) sweep(letters, p, L.s, x, capTop, L.nib);
    x += (g.w + L.gap) * L.s;
  }
  // terrace line beneath: three brush steps descending to the right, with a sprout
  const terr = new Mask(c.w, c.h);
  const ty = L.terrace, sx = L.s;
  const steps: Path[] = [
    [[0, 0], [52, -0.6]], [[52, -0.6], [53, 3]], [[53, 3], [104, 2.4]], [[104, 2.4], [105, 6]], [[105, 6], [150, 5.6]],
  ];
  for (const p of steps) sweep(terr, p, sx, L.x0 + 14 * sx, ty, Math.max(1.6, L.nib * 0.55));
  const sprout = new Mask(c.w, c.h);
  const spx = L.x0 + 14 * sx + L.sprout * sx, spy = ty + (L.sprout > 53 ? 2.4 : -0.4) * sx;
  sweep(sprout, [[0, 0], [0.2, -5], [-0.6, -8]], sx, spx, spy, Math.max(1.4, L.nib * 0.45));
  sweep(sprout, [[0.2, -4.6], [3.4, -7.4], [6.2, -7.6]], sx, spx, spy, Math.max(1.8, L.nib * 0.6));
  sweep(sprout, [[-0.4, -6.6], [-3.4, -9.2], [-5.6, -8.6]], sx, spx, spy, Math.max(1.6, L.nib * 0.5));

  // 1. lacquer extrusion behind the letters
  for (let d = L.depth; d >= 1; d--) letters.each((px, py) => { c.set(px + d, py + d, d === L.depth ? 'vermilion.0' : 'vermilion.1'); });
  // 2. letter faces: cream, lit top-left edges, warm shade on the lower right
  letters.each((px, py) => {
    const below = letters.has(px + 1, py + 1), above = letters.has(px - 1, py - 1);
    const lower = py > L.base - 7 * L.s;
    c.set(px, py, !above ? 'snow.3' : !below ? 'paper.2' : lower ? 'paper.3' : 'paper.4');
  });
  // 3. terrace + sprout (tea green with a darker lip)
  terr.each((px, py) => { c.set(px, py, terr.has(px, py - 1) ? 'tea.2' : 'tea.4'); });
  sprout.each((px, py) => { c.set(px, py, sprout.has(px - 1, py - 1) ? 'tea.4' : 'tea.5'); });
  // 4. ink outline around everything drawn so far
  outline(c, { color: 'ink.0' });

  // 5. the lantern (drawn after the outline so its own outline is exact): cord, caps, ribbed amber body, crest, tassel
  const lx = Math.round(lanternX), rw = L.lantern, rh = Math.round(rw * 1.12);
  const top = Math.round(L.base - 14 * L.s + (L.small ? 0 : 1)), cx = lx, cy = top + rh / 2;
  for (let y = Math.round(capTop) - 1; y < top - 1; y++) c.set(cx, y, 'ink.0'); // cord from cap height
  c.set(cx - 1, Math.round(capTop) - 1, 'ink.0'); c.set(cx + 1, Math.round(capTop) - 1, 'ink.0');
  for (let y = top - 1; y <= top + rh; y++) for (let xx = cx - rw; xx <= cx + rw; xx++) {
    const dx = (xx + 0.5 - cx) / (rw / 2 + 0.6), dy = (y + 0.5 - cy) / (rh / 2 + 0.4);
    const d = dx * dx + dy * dy;
    if (d > 1.06) continue;
    if (d > 0.78) { c.set(xx, y, 'ink.0'); continue; }
    const l = -dx * 0.6 - dy * 0.5;
    let v = l > 0.35 ? 'amber.4' : l > -0.15 ? 'amber.3' : l > -0.5 ? 'amber.2' : 'amber.1';
    const rib = Math.round((y + 0.5 - cy) * 10 / rh) % 3 === 0 && !L.small;
    if (rib && d > 0.08) v = l > 0 ? 'amber.3' : 'amber.1';
    c.set(xx, y, v);
  }
  // caps
  const capW = Math.max(2, Math.round(rw * 0.32));
  for (const [yy, col] of [[top - 1, 'wood.1'], [top + rh, 'wood.1']] as const) {
    for (let xx = cx - capW; xx <= cx + capW; xx++) c.set(xx, yy, col);
    c.set(cx - capW - 1, yy, 'ink.0'); c.set(cx + capW + 1, yy, 'ink.0');
    c.set(cx - capW, yy + (yy === top - 1 ? -1 : 1), 'ink.0');
    for (let xx = cx - capW; xx <= cx + capW; xx++) c.set(xx, yy + (yy === top - 1 ? -1 : 1), 'ink.0');
  }
  c.set(cx - capW + 1, top - 1, 'wood.3');
  // crest: ring-and-dot (vermilion) — the village lantern motif
  if (!L.small) {
    const r = rw * 0.24;
    for (let y = -3; y <= 3; y++) for (let xx = -3; xx <= 3; xx++) {
      const d = Math.hypot(xx, y);
      if (Math.abs(d - r) < 0.55) c.set(cx + xx, Math.round(cy) + y, 'vermilion.2');
    }
    c.set(cx, Math.round(cy), 'vermilion.2');
  } else c.set(cx, Math.round(cy), 'vermilion.2');
  // tassel
  const ty0 = top + rh + 2;
  c.set(cx, ty0 - 1, 'ink.0');
  for (let k = 0; k < (L.small ? 2 : 4); k++) { c.set(cx, ty0 + k, 'vermilion.2'); if (!L.small && k > 1) { c.set(cx - 1, ty0 + k, 'vermilion.1'); c.set(cx + 1, ty0 + k, 'vermilion.3'); } }
}

export default [
  sprite({
    id: 'ui.logo', w: 200, h: 64, anchor: 'tl', meta: { glow: 'amber' },
    draw: (c) => drawLogo(c, { w: 200, h: 64, s: 1, nib: 4.1, x0: 4, base: 38, depth: 3, lantern: 13, terrace: 52, small: false, gap: 2.3, sprout: 30 }),
  }),
  sprite({
    id: 'ui.logo.small', w: 96, h: 28, anchor: 'tl', meta: { glow: 'amber' },
    draw: (c) => drawLogo(c, { w: 96, h: 28, s: 0.47, nib: 2.0, x0: 2, base: 17, depth: 1, lantern: 6, terrace: 23.5, small: true, gap: 2.6, sprout: 30 }),
  }),
] satisfies SpriteSource[];
