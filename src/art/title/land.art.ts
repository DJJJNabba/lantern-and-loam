/**
 * Title diorama land layers, back to front: far peaks (the Grandmother's summit), the near range, the terraced flank
 * with its lantern switchback, Kettlewick on its ledge, a terrace of tea rows and the foreground dry-stone wall.
 * Every layer is LAND_W wide, anchored bottom-centre; geometry comes from ./layout (shared with the title system).
 */
import type { SpriteSource } from '@/core/art';
import { PixelCanvas, bayer4, fbm, pal, sprite, stoneWall } from '@/art/kit';
import {
  FLANK_LAMPS, FLANK_PATH, HOUSES, LAND_W, LAYERS, SUMMIT_U, VILLAGE_LANTERNS, farRidge, flankTop, houseWindows,
  nearRidge, terraceLip, type HouseSpec,
} from './layout';
import { farTree, fillBelow, h01 } from './lib';

const CX = LAND_W / 2;

// ------------------------------------------------------------------------------------------------ far peaks

const peaksFar = sprite({
  id: LAYERS.peaksFar.id, w: LAND_W, h: LAYERS.peaksFar.h,
  draw(c) {
    const H = c.h;
    const top = (x: number) => H - farRidge(x - CX);
    fillBelow(c, top, H, (x, y, d) => {
      const u = x - CX, v = H - y;
      // ridge striations: the face direction drifts with depth so sub-ridges run diagonally down the slopes
      const sl = farRidge(u + 2 + d * 0.35) - farRidge(u - 2 + d * 0.35);
      const n = fbm(u * 1.6 + d * 1.2, d * 0.6, { seed: 17, scale: 10, octaves: 2 }) - 0.5;
      const lit = sl * 0.22 + n * 1.3;
      const snowLine = 96 + (fbm(u, 0, { seed: 4, scale: 9 }) - 0.5) * 16 - Math.max(0, 40 - Math.abs(u - SUMMIT_U)) * 0.2;
      if (v > snowLine) {
        const s = lit > 0.35 ? 'snow.2' : lit > -0.25 ? 'snow.1' : 'mist.2';
        return pal(s);
      }
      // aerial haze: lower down the range dissolves into mist
      const haze = Math.min(1, Math.max(0, (d - 30) / 70));
      const base = lit > 0.45 ? 'mist.2' : lit > -0.3 ? 'mist.1' : 'mist.0';
      const hz = lit > 0.45 ? 'mist.3' : 'mist.2';
      return bayer4(x, y) < haze * 0.85 ? pal(hz) : pal(base);
    });
    // ridge highlight: the top pixel of lit slopes
    for (let x = 1; x < c.w - 1; x++) {
      const u = x - CX, t = Math.round(top(x));
      if (farRidge(u + 1) > farRidge(u - 1) + 0.3 && t >= 0 && t < H) c.set(x, t, farRidge(u) > 100 ? 'snow.3' : 'mist.3');
    }
  },
});

// ------------------------------------------------------------------------------------------------ near range

const peaksNear = sprite({
  id: LAYERS.peaksNear.id, w: LAND_W, h: LAYERS.peaksNear.h,
  draw(c) {
    const H = c.h;
    const top = (x: number) => H - nearRidge(x - CX);
    fillBelow(c, top, H, (x, y, d) => {
      const u = x - CX;
      const sl = nearRidge(u + 2 + d * 0.5) - nearRidge(u - 2 + d * 0.5);
      const n = fbm(u * 1.4 + d, d * 0.8, { seed: 29, scale: 9, octaves: 2 }) - 0.5;
      const lit = sl * 0.3 + n * 1.2;
      const haze = Math.min(1, Math.max(0, (d - 14) / 46));
      const base = lit > 0.4 ? 'slate.4' : lit > -0.35 ? 'slate.3' : 'slate.2';
      return bayer4(x, y) < haze ? pal(lit > 0 ? 'mist.1' : 'mist.0') : pal(base);
    });
    // a fringe of distant cedars along the ridge
    for (let i = 0; i < 70; i++) {
      const x = Math.floor(h01(i, 1, 51) * c.w);
      const t = Math.round(top(x));
      if (h01(i, 2, 51) < 0.35) continue;
      farTree(c, x, t + 3, 4 + Math.floor(h01(i, 3, 51) * 4), 'cedar', 51 + i);
    }
    // recolour those trees to the hazy slate of the range
    for (let y = 0; y < H; y++) for (let x = 0; x < c.w; x++) {
      const v = c.get(x, y);
      if (v === pal('cedar.0')) c.set(x, y, 'slate.1');
      else if (v === pal('cedar.1')) c.set(x, y, 'slate.2');
      else if (v === pal('cedar.2')) c.set(x, y, 'slate.3');
    }
  },
});

// ------------------------------------------------------------------------------------------------ flank

/** Which terrace band a point (u, v) is in, and how far above its lip. */
function terraceAt(u: number, v: number): { k: number; dv: number } {
  let k = 0;
  while (k < 30 && terraceLip(k + 1, u) <= v) k++;
  return { k, dv: k === 0 ? v : v - terraceLip(k, u) };
}

const flank = sprite({
  id: LAYERS.flank.id, w: LAND_W, h: LAYERS.flank.h,
  draw(c) {
    const H = c.h;
    const top = (x: number) => H - flankTop(x - CX);
    fillBelow(c, top, H, (x, y, d) => {
      const u = x - CX, v = H - y;
      const ft = flankTop(u);
      const far = Math.min(1, Math.max(0, (v - 20) / 130)); // higher = farther = hazier
      if (v > ft - 10 - (fbm(u, 0, { seed: 8, scale: 14 }) * 10)) {
        // wild upper slope: cedar forest texture
        const n = fbm(u * 1.3, v * 1.6, { seed: 12, scale: 5, octaves: 2 });
        const s = n > 0.62 ? 'cedar.3' : n > 0.42 ? 'cedar.2' : 'cedar.1';
        return d < 1 ? pal('cedar.3') : pal(s);
      }
      const { k, dv } = terraceAt(u, v);
      const next = terraceLip(k + 1, u) - terraceLip(k, u);
      // riser (stone front face) then field top; field gets row texture; shadow line under the next riser
      let s: string;
      if (dv < 2) s = dv < 1 ? 'stone.1' : 'stone.2';
      else if (dv > next - 1) s = 'moss.1';
      else {
        const row = Math.floor(dv) % 2 === 0;
        const n = fbm(u * 0.7, k * 9, { seed: 60, scale: 22, octaves: 2 });
        const tea = n > 0.45;
        const lip = dv < 3.2;
        s = tea ? (row ? 'tea.3' : 'tea.2') : (row ? 'moss.3' : 'moss.2');
        if (lip) s = tea ? 'tea.4' : 'moss.4';
        else if (h01(x, y, 3) < 0.05) s = tea ? 'tea.4' : 'moss.4';
      }
      // haze toward the top
      if (far > 0.35 && bayer4(x, y) < (far - 0.35) * 0.9) {
        s = s.startsWith('stone') ? 'mist.1' : 'moss.3';
      }
      return pal(s);
    });
    // a thread of a stream down the left terraces
    for (let v = 6; v < flankTop(-150) - 6; v++) {
      const u = -150 + Math.round(Math.sin(v * 0.21) * 2 + (fbm(0, v, { seed: 2, scale: 12 }) - 0.5) * 6);
      const x = CX + u, y = H - v;
      c.set(x, y, v % 9 < 2 ? 'water.5' : 'water.3');
      if (h01(x, y, 4) < 0.5) c.set(x + 1, y, 'water.2');
    }
    // the switchback path (packed earth) and the lamp posts
    for (let i = 0; i + 1 < FLANK_PATH.length; i++) {
      const [u0, v0] = FLANK_PATH[i], [u1, v1] = FLANK_PATH[i + 1];
      const n = Math.max(Math.abs(u1 - u0), Math.abs(v1 - v0));
      for (let s = 0; s <= n; s++) {
        const u = Math.round(u0 + ((u1 - u0) * s) / n), v = Math.round(v0 + ((v1 - v0) * s) / n);
        if (s % 3 !== 2) c.set(CX + u, H - v, 'earth.3');
      }
    }
    for (const [u, v] of FLANK_LAMPS) {
      c.set(CX + u, H - v, 'wood.0');
      c.set(CX + u, H - v + 1, 'wood.0');
    }
    // sparse cedars on the slope edges
    for (let i = 0; i < 40; i++) {
      const u = Math.floor(h01(i, 7, 91) * LAND_W) - CX;
      const ft = flankTop(u);
      const v = ft - 4 - Math.floor(h01(i, 8, 91) * 26);
      if (v < 30) continue;
      farTree(c, CX + u, H - v, 6 + Math.floor(h01(i, 9, 91) * 6), 'cedar', 91 + i);
    }
  },
});

// ------------------------------------------------------------------------------------------------ village

function drawHouse(c: PixelCanvas, hs: HouseSpec): void {
  const H = c.h;
  const x0 = Math.round(CX + hs.u - hs.w / 2), x1 = x0 + hs.w - 1;
  const yb = H - hs.v; // bottom row (exclusive)
  const yt = yb - hs.h; // top of the body
  const tiers = hs.kind === 'tower' ? 3 : 1;
  const tierH = hs.kind === 'tower' ? Math.round(hs.h / 3) : hs.h;
  for (let t = 0; t < tiers; t++) {
    const shrink = hs.kind === 'tower' ? t * 2 : 0;
    const bx0 = x0 + shrink, bx1 = x1 - shrink;
    const by1 = yb - t * tierH, by0 = by1 - tierH + (hs.kind === 'tower' ? 3 : 0);
    // body: plaster, timber posts, stone footing
    for (let y = by0; y < by1; y++) for (let x = bx0; x <= bx1; x++) {
      let s = x - bx0 < (bx1 - bx0) * 0.55 ? 'paper.3' : 'paper.2';
      if (y === by1 - 1 && t === 0) s = 'stone.2';
      else if (x === bx0 || x === bx1 || (x - bx0) % 7 === 0) s = 'wood.1';
      else if (y === by0) s = 'wood.0';
      c.set(x, y, s);
    }
    // roof
    const over = hs.kind === 'shed' ? 2 : 3;
    const rh = hs.kind === 'tower' ? 4 : hs.roof;
    const rx0 = bx0 - over, rx1 = bx1 + over;
    const ridgeHalf = Math.max(2, Math.round((rx1 - rx0) * (hs.kind === 'hall' ? 0.3 : 0.2)));
    const mid = (rx0 + rx1) / 2;
    for (let r = 0; r < rh; r++) {
      const y = by0 - 1 - r;
      const f = r / Math.max(1, rh - 1);
      const half = (rx1 - rx0) / 2 - f * ((rx1 - rx0) / 2 - ridgeHalf) - (r === 0 ? 0 : 0.5);
      for (let x = Math.round(mid - half); x <= Math.round(mid + half); x++) {
        const left = x < mid;
        let s: string;
        if (hs.kind === 'shed') s = r % 2 ? 'straw.1' : (left ? 'straw.2' : 'straw.1');
        else s = r === rh - 1 ? 'slate.3' : r % 2 === 1 ? 'slate.1' : (left ? 'slate.3' : 'slate.2');
        c.set(x, y, s);
      }
    }
    // upturned eave tips + eave shadow
    if (hs.kind !== 'shed') {
      c.set(rx0 - 1, by0 - 2, 'slate.3'); c.set(rx1 + 1, by0 - 2, 'slate.2');
      c.set(rx0, by0 - 1, 'slate.2'); c.set(rx1, by0 - 1, 'slate.1');
    }
    for (let x = bx0; x <= bx1; x++) if (by0 < by1) c.set(x, by0, 'ink.1');
    if (hs.kind === 'hall') { c.set(Math.round(mid - ridgeHalf), by0 - rh - 1, 'vermilion.2'); c.set(Math.round(mid + ridgeHalf), by0 - rh - 1, 'vermilion.2'); }
    if (hs.kind === 'tower' && t === tiers - 1) { c.set(Math.round(mid), by0 - rh - 1, 'straw.3'); c.set(Math.round(mid), by0 - rh - 2, 'straw.2'); }
  }
  // windows: glass (the windows.lit palette row turns them amber at dusk)
  for (const [u, v] of houseWindows(hs)) {
    const x = Math.round(CX + u), y = H - v;
    c.set(x - 1, y - 1, 'glass.1'); c.set(x, y - 1, 'glass.2');
    c.set(x - 1, y, 'glass.0'); c.set(x, y, 'glass.1');
  }
}

const village = sprite({
  id: LAYERS.village.id, w: LAND_W, h: LAYERS.village.h,
  draw(c) {
    const H = c.h;
    // the ledge: a broad stepped terrace under the village
    const ledgeTop = (u: number) => (u < -80 || u > 270 ? -1 : 16 + Math.round(Math.sin((u + 80) / 350 * Math.PI) * 4));
    for (let x = 0; x < c.w; x++) {
      const u = x - CX, t = ledgeTop(u);
      if (t < 0) continue;
      const edge = Math.min(u + 80, 270 - u);
      const tt = Math.min(t, Math.round(edge * 0.6));
      for (let v = 0; v < tt; v++) {
        const y = H - 1 - v;
        c.set(x, y, v > tt - 3 ? (v === tt - 1 ? 'moss.4' : 'moss.3') : 'stone.2');
      }
    }
    stoneWall(c, { x: Math.round(CX - 80), y: H - 13, w: 350, h: 11, size: 5, aspect: 0.55, seed: 4, wrap: false, moss: 0.4, mask: c.mask((v) => v === pal('stone.2')) });
    // cedars and a broadleaf or two behind the roofs
    const trees: [number, number, number, 'cedar' | 'moss'][] = [[4, 30, 16, 'cedar'], [76, 44, 14, 'cedar'], [104, 42, 12, 'moss'], [166, 48, 15, 'cedar'], [222, 36, 13, 'moss'], [-46, 18, 14, 'cedar'], [250, 22, 16, 'cedar']];
    for (const [u, v, h, r] of trees) farTree(c, CX + u, H - v, h, r, u + 7);
    for (const hs of HOUSES) drawHouse(c, hs);
    // lantern posts (the lit heads are drawn live by the title system)
    for (const [u, v] of VILLAGE_LANTERNS) for (let k = 0; k < 6; k++) c.set(CX + u, H - v - k, k === 5 ? 'wood.2' : 'wood.0');
  },
});

// ------------------------------------------------------------------------------------------------ tea terrace

const tea = sprite({
  id: LAYERS.tea.id, w: LAND_W, h: LAYERS.tea.h,
  draw(c) {
    const H = c.h;
    // soil between rows
    for (let y = 8; y < H; y++) for (let x = 0; x < c.w; x++) c.set(x, y, (y + (x >> 3)) % 7 === 0 ? 'earth.2' : 'earth.1');
    const rows = 5;
    for (let j = 0; j < rows; j++) {
      const base = 15 + j * 11 + Math.floor(j * j * 0.4); // row baseline (canvas y)
      const ht = 6 + j * 2, bw = 7 + j * 3;
      const back = 1 - j / (rows - 1);
      for (let x = 0; x < c.w; x++) {
        const k = (x + j * 5) / bw;
        const fr = k - Math.floor(k);
        const bump = Math.sin(fr * Math.PI) ** 0.5;
        const n = fbm(x, j * 17, { seed: 33, scale: 5, octaves: 2 });
        const topY = Math.round(base - ht * (0.8 + 0.2 * bump) - (n - 0.5) * 2.4);
        for (let y = Math.max(0, topY); y <= base && y < H; y++) {
          const dy = (y - topY) / Math.max(1, base - topY);
          const leaf = fbm(x * 2.2, y * 2.2, { seed: 41, scale: 3 }) - 0.5;
          const lit = (1 - dy) * 1.25 - (fr - 0.5) * 0.7 + leaf * 1.1;
          let s = lit > 1.0 ? 4 : lit > 0.55 ? 3 : lit > 0.1 ? 2 : 1;
          if (dy > 0.82) s = 1;
          if (y === topY) s = Math.max(s, 3);
          // dark seams between bushes in the lower half
          if (dy > 0.45 && (fr < 0.06 || fr > 0.96)) s = 0;
          let col = pal(`tea.${s}`);
          if (y === topY && h01(x, y, 6) < 0.22) col = pal('tea.5');
          if (back > 0.2 && bayer4(x, y) < back * 0.5) col = pal(s >= 3 ? 'moss.3' : s >= 2 ? 'moss.2' : 'moss.1');
          c.set(x, y, col);
        }
        // shadow cast onto the soil just below the row
        if (base + 1 < H) c.set(x, base + 1, 'earth.0');
      }
    }
  },
});

// ------------------------------------------------------------------------------------------------ foreground wall

const wall = sprite({
  id: LAYERS.wall.id, w: LAND_W, h: LAYERS.wall.h,
  draw(c) {
    const H = c.h;
    const lip = (x: number) => 9 + Math.round((fbm(x, 0, { seed: 77, scale: 18, octaves: 2 }) - 0.5) * 4);
    // wall face
    stoneWall(c, { x: 0, y: 8, w: c.w, h: H - 8, size: 9, aspect: 0.55, seed: 12, moss: 0.55, wrap: false });
    // grass lip: overhanging turf with tufts
    for (let x = 0; x < c.w; x++) {
      const l = lip(x);
      const hang = Math.round(fbm(x * 3, 1, { seed: 78, scale: 5 }) * 4);
      for (let y = 0; y < l + hang; y++) {
        if (y < l - 6 + Math.round(fbm(x * 2, 5, { seed: 79, scale: 4 }) * 4)) continue;
        const dl = y - (l - 6);
        c.set(x, y, y >= l + hang - 1 ? 'grass.1' : dl < 2 ? 'grass.4' : dl < 5 ? 'grass.3' : 'grass.2');
      }
    }
    // tall grass blades on the lip
    for (let i = 0; i < 160; i++) {
      const x = Math.floor(h01(i, 1, 81) * c.w), hgt = 2 + Math.floor(h01(i, 2, 81) * 5);
      const top = lip(x) - 6;
      for (let k = 0; k < hgt; k++) c.set(x + (k > 2 ? 1 : 0) * (i % 2 ? 1 : -1), top - k, k === hgt - 1 ? 'grass.5' : 'grass.3');
    }
    // dark contact line under the turf
    for (let x = 0; x < c.w; x++) { const y = lip(x) + 4; if (c.get(x, y) && c.get(x, y) !== pal('grass.1')) c.set(x, y, 'stone.0'); }
  },
});


export default [peaksFar, peaksNear, flank, village, tea, wall] satisfies SpriteSource[];
