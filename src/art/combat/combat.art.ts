/**
 * Combat fx sprites (owner: combat). Light-coloured masks tinted at draw time unless noted.
 *   fx.combat.arc.<blade|sickle|staff|mallet>.<r|d>  5-frame swing crescents facing east (r) / south-east (d), 72×72, centre anchor
 *   fx.combat.ring.<r> (frame 0 solid, 1 dashed) / fx.combat.disc.<r> (dithered fill) for telegraph markers, r in RING_R
 *   fx.combat.dash, fx.combat.chevron (line telegraphs) · fx.combat.tell ("!" over a winding-up monster)
 *   fx.combat.crack / .crack.big (mallet ground cracks, 4 frames) · projectiles · fx.combat.votive · ui.combat.dodge
 *   combat.blob.<s|m|l|xl>: placeholder monster bodies (2 frames) until the monster sheets land.
 */
import { sheet, sprite, type PixelCanvas } from '@/art/kit';

const RING_R = [8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 40, 48, 56, 64, 72, 80];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bayer = (x: number, y: number) => BAYER[(y & 3) * 4 + (x & 3)] / 16;

// ------------------------------------------------------------------ swing crescents
interface ArcStyle { r0: number; r1: number; sweep: number; thick: number; kind: 'arc' | 'thrust' }
const STYLES: Record<string, ArcStyle> = {
  blade: { r0: 13, r1: 32, sweep: 140, thick: 8, kind: 'arc' },
  sickle: { r0: 10, r1: 27, sweep: 220, thick: 5, kind: 'arc' },
  mallet: { r0: 8, r1: 30, sweep: 70, thick: 10, kind: 'arc' },
  staff: { r0: 6, r1: 50, sweep: 0, thick: 2, kind: 'thrust' },
};
const PROG = [0.45, 0.8, 1, 1, 1];
const FADE = [0, 0, 0, 0.45, 0.8];

function drawArc(c: PixelCanvas, st: ArcStyle, axisDeg: number, f: number): void {
  const S = 72, cx = S / 2, cy = S / 2;
  const ax = (axisDeg * Math.PI) / 180;
  const p = PROG[f], fade = FADE[f];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
    if (fade > 0 && bayer(x, y) < fade) continue;
    if (st.kind === 'thrust') {
      const u = dx * Math.cos(ax) + dy * Math.sin(ax), v = -dx * Math.sin(ax) + dy * Math.cos(ax);
      const len = st.r0 + (st.r1 - st.r0) * p;
      if (u < st.r0 || u > len) continue;
      const k = (u - st.r0) / Math.max(1, len - st.r0);
      const w = 0.6 + 1.6 * k * (1 - fade * 0.7);
      if (Math.abs(v) > w) continue;
      c.set(x, y, Math.abs(v) < 0.8 || k > 0.9 ? 'white' : 'mist.4');
      continue;
    }
    const r = Math.hypot(dx, dy);
    if (r < st.r0 - 0.5 || r > st.r1 + 0.5) continue;
    let th = (Math.atan2(dy, dx) - ax) * (180 / Math.PI);
    while (th > 180) th -= 360;
    while (th < -180) th += 360;
    const start = -st.sweep / 2, lead = start + st.sweep * p;
    if (th < start || th > lead) continue;
    const u = (th - start) / Math.max(1, lead - start);
    const thick = Math.max(1, st.thick * (0.2 + 0.8 * u) * (1 - fade * 0.6));
    if (r < st.r1 - thick) continue;
    const edge = r > st.r1 - 1.2;
    c.set(x, y, edge || u > 0.9 ? 'white' : r < st.r1 - thick + 1.2 ? 'mist.3' : 'mist.4');
  }
}

const arcs = Object.entries(STYLES).flatMap(([fam, st]) => (['r', 'd'] as const).map((o) => sheet({
  id: `fx.combat.arc.${fam}.${o}`, w: 72, h: 72, frames: 5, anchor: 'c',
  draw: (c, f) => drawArc(c, st, o === 'r' ? 0 : 45, f),
})));

// ------------------------------------------------------------------ telegraph markers
function ringPoints(r: number, cb: (x: number, y: number, a: number) => void): void {
  const c = r + 1.5;
  const steps = Math.max(24, Math.ceil(r * 8));
  const seen = new Set<string>();
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const x = Math.round(c + Math.cos(a) * r - 0.5), y = Math.round(c + Math.sin(a) * r - 0.5);
    const k = `${x},${y}`;
    if (seen.has(k)) continue;
    seen.add(k);
    cb(x, y, a);
  }
}

const rings = RING_R.map((r) => sheet({
  id: `fx.combat.ring.${r}`, w: 2 * r + 3, h: 2 * r + 3, frames: 2, anchor: 'c',
  draw(c, f) {
    ringPoints(r, (x, y, a) => {
      if (f === 1 && Math.floor((a * r) / 4) % 2 === 1) return;
      c.set(x, y, 'white');
    });
    if (f === 0 && r >= 12) ringPoints(r - 1, (x, y) => { if (!c.get(x + 1, y + 1)) c.set(x + 1, y + 1, 'mist.3'); });
  },
}));

const discs = RING_R.map((r) => sprite({
  id: `fx.combat.disc.${r}`, w: 2 * r + 3, h: 2 * r + 3, anchor: 'c',
  draw(c) {
    const cc = r + 1.5;
    for (let y = 0; y < 2 * r + 3; y++) for (let x = 0; x < 2 * r + 3; x++) {
      const d = Math.hypot(x + 0.5 - cc, y + 0.5 - cc);
      if (d > r) continue;
      if (d > r - 1.5 || (x + y) % 2 === 0) c.set(x, y, 'white');
    }
  },
}));

const markers = [
  sprite({ id: 'fx.combat.dash', w: 4, h: 2, anchor: 'c', draw: (c) => { c.rect(0, 0, 4, 2, 'white'); } }),
  sprite({ id: 'fx.combat.chevron', w: 5, h: 7, anchor: 'c', draw: (c) => {
    for (let i = 0; i < 4; i++) { c.set(i, i, 'white'); c.set(i, 6 - i, 'white'); c.set(i + 1, i, 'white'); c.set(i + 1, 6 - i, 'white'); }
  } }),
  sprite({ id: 'fx.combat.tell', w: 5, h: 11, anchor: 'bc', draw: (c) => {
    c.rect(1, 0, 3, 7, 'ink.0'); c.rect(1, 8, 3, 3, 'ink.0');
    c.rect(2, 1, 1, 5, 'amber.4'); c.set(2, 9, 'amber.4');
  } }),
];

// ------------------------------------------------------------------ ground cracks (mallet)
function crack(c: PixelCanvas, w: number, h: number, f: number, arms: number, len: number): void {
  let seed = 17 + arms * 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const cx = w / 2, cy = h / 2;
  const grow = [0.5, 1, 1, 1][f];
  for (let a = 0; a < arms; a++) {
    let x = cx, y = cy;
    const base = (a / arms) * Math.PI * 2 + rnd() * 0.5;
    const n = Math.round(len * (0.6 + rnd() * 0.4) * grow);
    for (let i = 0; i < n; i++) {
      const ang = base + (rnd() - 0.5) * 0.9;
      x += Math.cos(ang); y += Math.sin(ang) * 0.5;
      const px = Math.round(x), py = Math.round(y);
      if (px < 0 || py < 0 || px >= w || py >= h) break;
      if (f === 3 && bayer(px, py) < 0.5) continue;
      c.set(px, py, 'ink.1');
      if (i % 3 === 0 && py + 1 < h) c.set(px, py + 1, 'stone.4');
    }
  }
  if (f < 2) for (let i = 0; i < 6; i++) c.set(Math.round(cx + (rnd() - 0.5) * w * 0.5), Math.round(cy + (rnd() - 0.5) * h * 0.5), 'stone.5');
}
const cracks = [
  sheet({ id: 'fx.combat.crack', w: 26, h: 14, frames: 4, anchor: 'c', draw: (c, f) => crack(c, 26, 14, f, 5, 11) }),
  sheet({ id: 'fx.combat.crack.big', w: 40, h: 22, frames: 4, anchor: 'c', draw: (c, f) => crack(c, 40, 22, f, 7, 18) }),
];

// ------------------------------------------------------------------ projectiles and props
const projectiles = [
  sheet({ id: 'fx.combat.water_bead', w: 7, h: 7, frames: 2, anchor: 'c', outline: { color: 'water.0' }, draw(c, f) {
    c.ellipse(3.5, 3.5, f ? 2.6 : 2.4, f ? 2.2 : 2.5, 'water.4'); c.set(3, 4, 'water.3'); c.set(4, 4, 'water.3'); c.set(2, 2, 'white');
  } }),
  sprite({ id: 'fx.combat.ore_shard', w: 9, h: 5, anchor: 'c', outline: { color: 'indigo.0' }, draw(c) {
    c.hline(1, 7, 2, 'silver.3'); c.hline(2, 6, 1, 'moonsteel.3'); c.hline(2, 5, 3, 'silver.1'); c.set(7, 2, 'white');
  } }),
  sheet({ id: 'fx.combat.slag_glob', w: 8, h: 8, frames: 2, anchor: 'c', outline: { color: 'ink.0' }, draw(c, f) {
    c.circle(4, 4, 2.8, 'ember.1'); c.circle(3.6, 3.6, 1.8, 'ember.3'); c.set(3, 3, f ? 'amber.4' : 'amber.3');
  } }),
  sprite({ id: 'fx.combat.coal', w: 8, h: 7, anchor: 'c', outline: { color: 'ink.0' }, draw(c) {
    c.ellipse(4, 3.5, 3, 2.5, 'ink.2'); c.set(3, 3, 'ember.3'); c.set(5, 4, 'ember.2'); c.set(4, 2, 'amber.4');
  } }),
  sheet({ id: 'fx.combat.homing_flame', w: 8, h: 10, frames: 2, anchor: 'c', draw(c, f) {
    c.ellipse(4, 6.5, 2.8, 3, 'spirit.1'); c.ellipse(4, 6.5, 1.8, 2.2, 'spirit.2');
    c.set(f ? 3 : 4, 2, 'spirit.2'); c.set(4, 3, 'spirit.2'); c.set(4, 6, 'spirit.3'); c.set(4, 5, 'white');
  } }),
  sheet({ id: 'fx.combat.votive', w: 9, h: 15, frames: 2, anchor: 'bc', outline: { color: 'ink.0' }, draw(c, f) {
    c.rect(1, 12, 7, 2, 'stone.2'); c.rect(2, 5, 5, 7, 'stone.3'); c.rect(1, 3, 7, 2, 'stone.4');
    c.rect(3, 7, 3, 3, f ? 'ink.1' : 'amber.4'); if (!f) c.set(4, 8, 'white');
    c.set(4, 1, 'stone.3'); c.rect(3, 2, 3, 1, 'stone.4');
  } }),
  sprite({ id: 'ui.combat.dodge', w: 16, h: 16, anchor: 'tl', draw(c) {
    c.hline(1, 6, 5, 'paper.3'); c.hline(0, 4, 8, 'paper.2'); c.hline(2, 6, 11, 'paper.3');
    c.ellipse(11, 8, 3.5, 4.5, 'paper.4'); c.ellipse(11.5, 8.5, 2, 3, 'white'); c.rect(9, 12, 6, 2, 'paper.4');
  } }),
];

// ------------------------------------------------------------------ placeholder monster blobs
function blob(c: PixelCanvas, w: number, h: number, f: number): void {
  const squash = f ? 1 : 0;
  const rx = w / 2 - 1 + squash * 0.5, ry = h / 2 - 1 - squash * 0.6;
  const cx = w / 2, cy = h - ry - 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
    const d = nx * nx + ny * ny;
    if (d > 1) continue;
    const light = -nx * 0.5 - ny * 0.8;
    c.set(x, y, d > 0.82 ? 'mist.2' : light > 0.45 ? 'white' : light > -0.1 ? 'snow.3' : 'mist.3');
  }
  const ey = Math.round(cy - ry * 0.15), ex = Math.max(2, Math.round(rx * 0.4));
  const es = w >= 20 ? 2 : 1;
  for (const sx of [-1, 1]) {
    const x = Math.round(cx + sx * ex - es / 2);
    c.rect(x, ey, es, es + 1, 'ink.0');
    c.set(x, ey, 'white');
  }
}
const BLOBS: [string, number, number][] = [['s', 12, 10], ['m', 16, 14], ['l', 24, 19], ['xl', 38, 30]];
const blobs = BLOBS.map(([n, w, h]) => sheet({
  id: `combat.blob.${n}`, w: w + 2, h: h + 2, frames: 2, anchor: 'bc', outline: true,
  anims: { idle: { frames: [0, 1], fps: 3 }, move: { frames: [0, 1], fps: 8 } },
  draw: (c, f) => blob(c, w + 2, h + 1, f),
}));

export default [...arcs, ...rings, ...discs, ...markers, ...cracks, ...projectiles, ...blobs];
