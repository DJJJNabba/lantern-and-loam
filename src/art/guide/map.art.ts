/**
 * The painted valley map for the Map tab (owner: onboarding): an ink-and-wash schematic of the Grandmother's
 * shoulder on worn mulberry paper. Places sit at the node positions of ./layout.ts; the Map tab draws state on top
 * (fog over unvisited places, pins, players). Sprites:
 *   guide.map.valley  248x156  the base map (no labels)
 *   guide.map.glade   50x32    the Spirit Glade + its mist path, drawn at GLADE_AT once found
 *   guide.map.fog     34x20    a soft cloud (per-pixel alpha) laid over places not yet visited
 */
import { bayer4, fbm, hash3, rng, sprite, type PixelCanvas } from '@/art/kit';
import type { SpriteSource } from '@/core/art';
import { GLADE_AT, MAP_EDGES, MAP_H, MAP_W, nodeOf } from './layout';

const bayer = (x: number, y: number): number => bayer4(x, y);
const N = (id: string): { x: number; y: number } => nodeOf(id) ?? { x: 0, y: 0 };

function paper(c: PixelCanvas): void {
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
    const n = fbm(x, y, { scale: 22, seed: 11, octaves: 3 });
    const edge = Math.min(x, y, MAP_W - 1 - x, MAP_H - 1 - y);
    const wear = edge + (hash3(x, y, 5) * 3 - 1.5) + (n - 0.5) * 4;
    const h = hash3(x, y, 2);
    let ink: string = n > 0.7 && h < 0.5 ? 'paper.4' : n < 0.26 && h < 0.6 ? 'paper.2' : 'paper.3';
    if (wear < 1.5) ink = 'paper.1';
    else if (wear < 4) ink = 'paper.2';
    c.set(x, y, ink);
  }
  // torn corners
  for (const [cx, cy] of [[0, 0], [MAP_W - 1, 0], [0, MAP_H - 1], [MAP_W - 1, MAP_H - 1]]) {
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      if (x + y < 3 + (hash3(x, y, cx + cy) > 0.5 ? 1 : 0)) c.set(cx === 0 ? x : MAP_W - 1 - x, cy === 0 ? y : MAP_H - 1 - y, 0);
    }
  }
}

/** The Grandmother: a broad wash with hatched shade on the right flank and snow on the crown. */
function mountain(c: PixelCanvas): void {
  const peak = N('cloudgate');
  for (let y = 4; y < 96; y++) {
    const spread = (y - 6) * 1.35 + 6 + Math.sin(y * 0.4) * 2;
    for (let x = Math.floor(peak.x - spread); x <= peak.x + spread; x++) {
      if (x < 2 || x >= MAP_W - 2) continue;
      const fade = (y - 60) / 36; // the foot dissolves into the paper
      if (fade > 0 && hash3(x, y, 21) < fade) continue;
      const right = x > peak.x + (y * 0.1);
      const hatch = right && (x + y) % 5 === 0 && hash3(x, y, 8) < 0.7;
      const snow = y < 22 + Math.sin(x * 0.5) * 2;
      if (snow) c.set(x, y, hatch ? 'snow.0' : (x + y) % 7 === 0 ? 'snow.1' : 'snow.2');
      else if (fade > -0.2 && bayer(x, y) < fade + 0.2) continue;
      else if (hatch) c.set(x, y, 'mist.0');
      else c.set(x, y, right ? 'mist.2' : 'mist.3');
    }
  }
  // ridge lines (ink, slightly broken like a brush)
  const R = rng('guide.ridge');
  for (const side of [-1, 1]) {
    let x = peak.x, y = 6;
    while (y < 70) {
      if (R.chance(0.86)) c.set(Math.round(x), y, y < 22 ? 'slate.2' : 'stone.2');
      y++; x += side * (1.2 + R.range(-0.4, 0.6));
    }
  }
}

function clouds(c: PixelCanvas, cx: number, cy: number, w: number): void {
  for (let i = 0; i < w; i += 5) {
    const r = 3 + (i % 3);
    for (let y = -r; y <= 0; y++) for (let x = -r; x <= r; x++) {
      if (x * x + y * y > r * r) continue;
      c.set(cx + i + x, cy + y, y === 0 ? 'mist.1' : y > -2 ? 'mist.3' : 'mist.4');
    }
  }
}

function river(c: PixelCanvas, pts: [number, number][], w: number): void {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps, x = x0 + (x1 - x0) * t + Math.sin((y0 + (y1 - y0) * t) * 0.35) * 1.2, y = y0 + (y1 - y0) * t;
      for (let k = -w; k <= w; k++) c.set(Math.round(x + k), Math.round(y), Math.abs(k) === w ? 'water.2' : 'water.3');
    }
  }
}

function road(c: PixelCanvas, a: string, b: string): void {
  const p = N(a), q = N(b);
  const len = Math.hypot(q.x - p.x, q.y - p.y);
  const bend = (hash3(p.x, q.y, 3) - 0.5) * 10;
  const nx = -(q.y - p.y) / len, ny = (q.x - p.x) / len;
  for (let s = 0; s <= len; s += 1) {
    const t = s / len, k = Math.sin(t * Math.PI) * bend;
    const x = Math.round(p.x + (q.x - p.x) * t + nx * k), y = Math.round(p.y + (q.y - p.y) * t + ny * k);
    if (Math.floor(s) % 4 < 2) c.set(x, y, 'earth.1');
  }
}

function tree(c: PixelCanvas, x: number, y: number, h: number, ramp: 'cedar' | 'leaf' = 'cedar'): void {
  for (let k = 0; k < h; k++) {
    const half = Math.floor((k + 1) / 2.4);
    for (let i = -half; i <= half; i++) c.set(x + i, y - h + 1 + k, i === -half ? `${ramp}.0` : i > 0 ? `${ramp}.1` : `${ramp}.3`);
  }
  c.set(x, y + 1, 'wood.1');
}

function house(c: PixelCanvas, x: number, y: number, roof: string): void {
  c.rect(x - 1, y - 3, 5, 1, `${roof}.0`); c.rect(x - 1, y - 2, 5, 1, `${roof}.2`);
  c.rect(x, y - 1, 3, 2, 'paper.4'); c.set(x + 1, y, 'ink.1'); c.set(x - 1, y + 1, 'ink.2'); c.rect(x, y + 1, 4, 1, 'ink.2');
}

function places(c: PixelCanvas): void {
  const R = rng('guide.places');
  // ---- waters first (everything else sits on top)
  const tarn = N('mirror_tarn');
  river(c, [[N('kettlewick').x + 6, N('kettlewick').y + 2], [150, 70], [tarn.x - 16, tarn.y]], 1);
  river(c, [[tarn.x + 2, tarn.y + 8], [tarn.x + 4, 104], [N('paddies').x + 8, 120], [206, 156]], 1);
  river(c, [[112, 50], [106, 76], [102, 100], [100, 126], [96, 156]], 0);
  for (let y = -10; y <= 10; y++) for (let x = -19; x <= 19; x++) {
    const d = (x * x) / 361 + (y * y) / 100;
    if (d > 1) continue;
    c.set(tarn.x + x, tarn.y + y, d > 0.82 ? 'earth.3' : d > 0.62 ? 'water.2' : (y === -3 && x > -8 && x < 2) || (y === 2 && x > 4 && x < 10) ? 'water.5' : 'water.3');
  }
  // waterfall from the springs down to the tarn
  for (let y = N('steamrest').y + 5; y < tarn.y - 9; y++) c.set(tarn.x - 4 + (y % 3 === 0 ? 1 : 0), y, y % 2 ? 'water.4' : 'water.5');

  // ---- Cloudgate: clouds about the summit
  const cg = N('cloudgate');
  clouds(c, cg.x - 34, cg.y + 6, 16); clouds(c, cg.x + 16, cg.y + 2, 20);

  // ---- Shrine ruins: a stone terrace, a stone lantern, steps
  const sh = N('shrine_ruins');
  c.rect(sh.x - 8, sh.y + 1, 17, 3, 'stone.3'); c.rect(sh.x - 8, sh.y + 4, 17, 1, 'stone.1');
  for (let i = 0; i < 3; i++) c.rect(sh.x - 2 + i, sh.y + 5 + i, 5 - i * 2 + 2, 1, 'stone.2');
  c.rect(sh.x - 1, sh.y - 5, 3, 1, 'stone.1'); c.rect(sh.x - 2, sh.y - 4, 5, 1, 'stone.2'); c.rect(sh.x - 1, sh.y - 3, 3, 2, 'amber.3'); c.rect(sh.x, sh.y - 1, 1, 2, 'stone.2');

  // ---- Steamrest: a hot pool with curling steam
  const st = N('steamrest');
  for (let y = -3; y <= 3; y++) for (let x = -7; x <= 7; x++) if ((x * x) / 49 + (y * y) / 9 <= 1) c.set(st.x + x, st.y + 2 + y, Math.abs(y) === 3 || Math.abs(x) >= 6 ? 'stone.3' : 'water.4');
  for (const dx of [-4, 0, 4]) for (let k = 0; k < 6; k++) c.set(st.x + dx + (k % 2), st.y - 2 - k, 'mist.2');

  // ---- Kettlewick: roofs about the square, lamp dots
  const kw = N('kettlewick');
  const roofs: [number, number, string][] = [[-14, -6, 'slate'], [-6, -9, 'vermilion'], [4, -7, 'slate'], [12, -3, 'vermilion'], [-16, 3, 'vermilion'], [-8, 6, 'slate'], [8, 7, 'slate'], [16, 5, 'vermilion']];
  for (const [dx, dy, r] of roofs) house(c, kw.x + dx, kw.y + dy, r);
  c.rect(kw.x - 3, kw.y - 1, 7, 4, 'earth.4');
  for (const [dx, dy] of [[-10, 0], [6, 1], [0, -4], [-3, 9]]) c.set(kw.x + dx, kw.y + dy, 'amber.3');

  // ---- Terrace road: the Switchback zig-zag
  const tr = N('terrace_road');
  const zig: [number, number][] = [[tr.x, tr.y + 22], [tr.x + 8, tr.y + 15], [tr.x - 8, tr.y + 7], [tr.x + 8, tr.y - 1], [tr.x - 8, tr.y - 9], [tr.x + 4, tr.y - 16], [kw.x, kw.y + 11]];
  for (let i = 0; i < zig.length - 1; i++) {
    const [x0, y0] = zig[i], [x1, y1] = zig[i + 1], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let s = 0; s <= n; s++) c.set(Math.round(x0 + (x1 - x0) * s / n), Math.round(y0 + (y1 - y0) * s / n), s % 3 === 2 ? 'earth.3' : 'earth.2');
  }

  // ---- High pasture: rolling meadow, goats, flowers
  const hp = N('high_pasture');
  for (let y = -9; y <= 9; y++) for (let x = -20; x <= 20; x++) {
    const d = (x * x) / 400 + (y * y) / 81;
    if (d > 1 || hash3(x, y, 31) < d * 0.5) continue;
    c.set(hp.x + x, hp.y + y, (y + Math.round(Math.sin(x * 0.3) * 2)) % 5 === 0 ? 'grass.3' : 'grass.4');
  }
  for (let i = 0; i < 6; i++) { const x = hp.x + R.int(-14, 14), y = hp.y + R.int(-5, 6); c.rect(x, y, 2, 1, 'paper.4'); c.set(x - 1, y, 'ink.1'); }
  for (let i = 0; i < 10; i++) c.set(hp.x + R.int(-18, 18), hp.y + R.int(-7, 7), R.pick(['blossom.3', 'straw.3', 'snow.3']));

  // ---- Hollow Stair: a rocky knoll with a timbered mouth
  const hs = N('hollow_stair');
  for (let y = -8; y <= 4; y++) for (let x = -12; x <= 12; x++) {
    const d = (x * x) / 144 + (y * y) / (y < 0 ? 64 : 16);
    if (d > 1) continue;
    c.set(hs.x + x, hs.y + y, x - y > 6 ? 'stone.2' : hash3(x, y, 41) < 0.2 ? 'stone.4' : 'stone.3');
  }
  c.rect(hs.x - 3, hs.y - 2, 6, 5, 'wood.1'); c.rect(hs.x - 2, hs.y - 1, 4, 4, 'ink.0');

  // ---- Cedarhush: a crowd of dark cedars
  const ch = N('cedarhush');
  const cedars: [number, number][] = [];
  for (let i = 0; i < 40 && cedars.length < 22; i++) {
    const x = ch.x + R.int(-24, 24), y = ch.y + R.int(-10, 12);
    if ((x - ch.x) ** 2 / 576 + (y - ch.y) ** 2 / 144 > 1) continue;
    if (cedars.some(([a, b]) => Math.abs(a - x) < 5 && Math.abs(b - y) < 4)) continue;
    cedars.push([x, y]);
  }
  cedars.sort((a, b) => a[1] - b[1]).forEach(([x, y]) => tree(c, x, y, R.int(7, 10)));

  // ---- Whisperstalk: bamboo strokes
  const ws = N('whisperstalk');
  for (let i = 0; i < 15; i++) {
    const x = ws.x - 14 + i * 2 + R.int(0, 1), top = ws.y - 12 + R.int(0, 4), bot = Math.min(MAP_H - 4, ws.y + 7);
    for (let y = top; y <= bot; y++) c.set(x, y, (y - top) % 4 === 3 ? 'bamboo.0' : i % 2 ? 'bamboo.1' : 'bamboo.2');
    c.set(x + 1, top + 2, 'bamboo.3'); c.set(x - 1, top + 5, 'bamboo.3');
  }

  // ---- Reed's Commons: a grid of flooded paddies
  const pd = N('paddies');
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
    const x = pd.x - 15 + i * 8, y = pd.y - 8 + j * 5;
    c.rect(x, y, 7, 4, 'earth.3'); c.rect(x + 1, y + 1, 5, 2, 'water.3');
    c.set(x + 2, y + 1, 'leaf.3'); c.set(x + 4, y + 2, 'leaf.4');
  }

  // ---- Ninth Step Farm: three terraces stepping down, the farmhouse, the lantern nook
  const fm = N('farm');
  for (let k = 0; k < 3; k++) {
    const y0 = fm.y - 13 + k * 7, half = 14 + k * 5;
    for (let x = -half; x <= half; x++) {
      const curve = Math.round((x * x) / (half * 9));
      for (let y = 0; y < 5; y++) c.set(fm.x + x, y0 + y + curve, y === 4 ? 'stone.2' : k === 0 ? 'tea.3' : k === 1 ? ((x + y) % 4 === 0 ? 'water.4' : 'moss.3') : ((x + y) % 3 === 0 ? 'earth.4' : 'leaf.4'));
      c.set(fm.x + x, y0 + 5 + curve, 'stone.1');
    }
  }
  house(c, fm.x - 5, fm.y + 4, 'slate');
  c.set(fm.x - 9, fm.y - 3, 'amber.3'); c.set(fm.x - 9, fm.y - 2, 'stone.1');
}

function compass(c: PixelCanvas): void {
  const x = MAP_W - 16, y = MAP_H - 20;
  for (let i = -5; i <= 5; i++) { c.set(x + i, y, 'ink.1'); c.set(x, y + i, 'ink.1'); }
  c.rect(x - 1, y - 6, 3, 2, 'vermilion.2');
  // N
  c.vline(x - 2, y - 13, y - 9, 'ink.0'); c.vline(x + 2, y - 13, y - 9, 'ink.0');
  c.set(x - 1, y - 12, 'ink.0'); c.set(x, y - 11, 'ink.0'); c.set(x + 1, y - 10, 'ink.0');
}

function valley(c: PixelCanvas): void {
  paper(c);
  mountain(c);
  for (const [a, b] of MAP_EDGES) road(c, a, b);
  places(c);
  compass(c);
}

function glade(c: PixelCanvas): void {
  const [ox, oy] = GLADE_AT;
  const a = N('cedarhush'), b = N('spirit_glade');
  // mist path: dotted spirit-blue
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  for (let s = 4; s < len; s += 1) {
    const t = s / len, x = Math.round(a.x + (b.x - a.x) * t - ox + Math.sin(t * 9) * 2), y = Math.round(a.y + (b.y - a.y) * t - oy);
    if (Math.floor(s) % 3 === 0) c.set(x, y, 'spirit.2');
  }
  // the clearing: a ring of pale trees around soft glow
  const cx = b.x - ox, cy = b.y - oy;
  for (let y = -6; y <= 6; y++) for (let x = -10; x <= 10; x++) {
    const d = (x * x) / 100 + (y * y) / 36;
    if (d <= 1) c.set(cx + x, cy + y, d < 0.3 ? 'spirit.3' : d < 0.6 ? 'moss.5' : 'moss.4');
  }
  const R = rng('guide.glade');
  for (let i = 0; i < 7; i++) { const ang = (i / 7) * Math.PI * 2; tree(c, Math.round(cx + Math.cos(ang) * 12), Math.round(cy + Math.sin(ang) * 7), R.int(5, 7), 'leaf'); }
  for (let i = 0; i < 5; i++) c.set(cx + R.int(-6, 6), cy + R.int(-3, 3), 'firefly.2');
}

function fog(c: PixelCanvas): void {
  for (let y = 0; y < 20; y++) for (let x = 0; x < 34; x++) {
    const n = fbm(x, y, { scale: 6, seed: 4, octaves: 2 });
    const d = Math.hypot((x + 0.5 - 17) / 17, (y + 0.5 - 10) / 10) + (n - 0.5) * 0.5;
    if (d >= 1) continue;
    c.set(x, y, n > 0.55 ? 'mist.4' : n > 0.4 ? 'mist.3' : 'mist.2');
    c.setAlpha(x, y, Math.round(Math.min(1, (1 - d) * 2.2) * 235));
  }
}

export default [
  sprite({ id: 'guide.map.valley', w: MAP_W, h: MAP_H, anchor: 'tl', draw: valley }),
  sprite({ id: 'guide.map.glade', w: 50, h: 32, anchor: 'tl', draw: glade }),
  sprite({ id: 'guide.map.fog', w: 34, h: 20, anchor: 'tl', draw: fog }),
] satisfies SpriteSource[];
