/**
 * Facial hair, skin marks (freckles, scars, soot, flour, paint ...), glasses and small accessories.
 */
import { Mask, pal, type PixelCanvas } from '@/art/kit';
import { at, HAIR, skinInks } from './colors';
import { S, type Geo } from './geom';
import { shadeHair } from './hair';
import type { Expr, PortraitLook } from './types';

const h01 = (a: number, b: number): number => {
  let n = (a * 374761393 + b * 668265263) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};

// ---------------------------------------------------------------------------------------------- facial hair

export function paintFacialHair(c: PixelCanvas, g: Geo, look: PortraitLook, x: Expr): void {
  const fh = look.facialHair;
  if (!fh) return;
  const r = HAIR[fh.color ?? look.hair.color];
  const sk = skinInks(look.skin);
  const my = g.mouthY, mw = look.mouth?.w ?? 5;
  const mx0 = g.FX - Math.ceil(mw / 2), mx1 = mx0 + mw - 1;
  const mouthHole = (xx: number, yy: number): boolean => {
    const v = c.get(xx, yy);
    return yy >= my - 2 && yy <= my + 2 && xx >= mx0 - 1 && xx <= mx1 + 1 && (v === sk[0] || v === pal('plum.0') || v === pal('paper.4') || v === pal('blossom.2'));
  };
  const jaw = (below: number, startY: number, widen = 0): Mask => {
    const m = new Mask(S, S);
    for (let y = startY; y <= g.chin + below; y++) {
      const yy = Math.min(y, g.chin);
      const t = Math.max(0, y - g.chin);
      let l = g.L[yy] - widen, rr = g.R[yy] + widen;
      if (t > 0) { l += t * 1.2 + 1; rr -= t * 1.2 + 1; }
      for (let xx = Math.round(l); xx <= Math.round(rr); xx++) m.set(xx, y);
    }
    return m;
  };
  const moustache = (curl: boolean): void => {
    const y = my - 1;
    for (let xx = mx0 - 1; xx <= mx1 + 1; xx++) { c.set(xx, y, xx < g.FX ? r[3] : r[2]); c.set(xx, y - 1, xx < g.FX - 1 ? r[2] : r[1]); }
    c.set(g.FX - 1, y - 1, r[1]); c.set(g.FX, y - 1, sk[1]);
    c.set(mx0 - 2, y + 1, r[2]); c.set(mx1 + 2, y + 1, r[1]);
    if (curl) {
      c.set(mx0 - 3, y + 1, r[2]); c.set(mx0 - 4, y, r[3]); c.set(mx0 - 4, y - 1, r[2]);
      c.set(mx1 + 3, y + 1, r[1]); c.set(mx1 + 4, y, r[1]); c.set(mx1 + 4, y - 1, r[2]);
    }
  };
  switch (fh.kind) {
    case 'stubble': {
      const m = jaw(0, my - 3);
      m.each((xx, yy) => {
        if (mouthHole(xx, yy)) return;
        if ((xx + yy * 2) % 3 === 0 || (yy > my + 1 && (xx + yy) % 2 === 0)) c.set(xx, yy, sk[1]);
      });
      break;
    }
    case 'goatee': {
      for (let yy = my + 1; yy <= g.chin + 1; yy++) for (let xx = mx0; xx <= mx1; xx++) if (!mouthHole(xx, yy)) c.set(xx, yy, xx < g.FX ? r[2] : r[1]);
      moustache(false);
      break;
    }
    case 'moustache': moustache(false); break;
    case 'curled_moustache': moustache(true); break;
    case 'soft_beard': case 'short_beard': case 'full_beard': case 'braid_beard': case 'long_beard': {
      const below = { soft_beard: 1, short_beard: 2, full_beard: 4, braid_beard: 3, long_beard: 6 }[fh.kind];
      const startY = fh.kind === 'soft_beard' ? my - 1 : g.noseY + 1;
      const m = jaw(below, startY, fh.kind === 'full_beard' || fh.kind === 'long_beard' ? 1 : 0);
      // keep the upper cheeks clear on the near side
      const mm = Mask.fromFn(S, S, (xx, yy) => m.has(xx, yy) && !(yy < my - 1 && xx > g.L[yy] + 3 && xx < mx0 - 1) && !(yy < my - 1 && xx > mx1 + 1 && xx < g.R[yy] - 1));
      if (fh.kind === 'long_beard') for (let yy = g.chin; yy < S; yy++) for (let xx = g.FX - 7 + Math.floor((yy - g.chin) / 3); xx <= g.FX + 3 - Math.floor((yy - g.chin) / 4); xx++) mm.set(xx, yy);
      if (fh.kind === 'braid_beard') for (let yy = g.chin + 3; yy <= g.chin + 9; yy++) for (let xx = g.FX - 3; xx <= g.FX - 1; xx++) mm.set(xx, yy);
      const tmp = c.clone();
      shadeHair(tmp, mm, r, g, look, { px: g.FX - 1, py: g.noseY - 6, clumps: 9, tex: fh.kind === 'full_beard' ? 'wavy' : 'smooth', cx: g.FX - 2, cy: g.chin - 4, rx: 10, ry: 9 });
      mm.each((xx, yy) => { if (!mouthHole(xx, yy)) c.set(xx, yy, tmp.get(xx, yy)); });
      // lips stay visible: the mouth line sits in a small skin gap
      moustache(false);
      if (fh.kind === 'braid_beard') {
        for (let yy = g.chin + 3; yy <= g.chin + 9; yy++) c.set(g.FX - 2 + ((yy % 2) ? 0 : -1), yy, r[1]);
        const wire = pal('copper.2'), wire2 = pal('copper.3');
        c.set(g.FX - 3, g.chin + 7, wire); c.set(g.FX - 2, g.chin + 7, wire2); c.set(g.FX - 1, g.chin + 7, wire);
      }
      break;
    }
  }
  void x;
}

// ---------------------------------------------------------------------------------------------- marks

export function paintMarks(c: PixelCanvas, g: Geo, look: PortraitLook, x: Expr, pass: 'under' | 'over'): void {
  const sk = skinInks(look.skin);
  for (const m of look.marks ?? []) {
    const col = m.color ? pal(m.color) : -1;
    const far = m.side === 'far';
    const cy = g.EY + 4;
    if (pass === 'under') {
      switch (m.kind) {
        case 'freckles': {
          const pts: Array<[number, number]> = [[-7, 4], [-5, 5], [-4, 3], [-2, 4], [2, 3], [5, 4], [6, 5], [-6, 6]];
          for (const [dx, dy] of pts) {
            const xx = g.FX + dx, yy = g.EY + dy;
            if (g.head.has(xx, yy) && c.get(xx, yy) !== sk[0]) c.set(xx, yy, col >= 0 ? col : pal(look.skin === 'skin1' ? 'clay.3' : `${look.skin}.1`));
          }
          break;
        }
        case 'sunburn': case 'windburn': {
          const t = pal(m.kind === 'sunburn' ? 'clay.3' : 'blossom.3');
          for (const [dx, dy] of [[-7, 4], [-6, 4], [-5, 5], [-6, 5], [0, 3], [1, 4], [5, 4], [6, 4]] as const) c.set(g.FX + dx, g.EY + dy, t);
          break;
        }
        case 'dark_circles': {
          const t = sk[1];
          for (const dx of [-4, -3, -2, -1]) c.set(g.nearEyeX + dx + 1, g.EY + 3, t);
          c.set(g.farEyeX + 1, g.EY + 3, t); c.set(g.farEyeX + 2, g.EY + 3, t);
          break;
        }
        case 'stubble_shadow':
          g.head.each((xx, yy) => { if (yy >= g.mouthY - 2 && yy <= g.chin && (xx + yy) % 2 === 0 && c.get(xx, yy) === sk[2]) c.set(xx, yy, sk[1]); });
          break;
        default: break;
      }
    } else {
      switch (m.kind) {
        case 'mole': c.set(far ? g.FX + 4 : g.FX - 2, g.mouthY - 1, sk[0]); break;
        case 'scar_chin': c.set(g.FX - 2, g.chin - 1, sk[3]); c.set(g.FX - 1, g.chin - 2, sk[3]); break;
        case 'scar_brow': {
          const bx = far ? g.farEyeX + 2 : g.nearEyeX - 2;
          for (let yy = g.EY - 5; yy <= g.EY - 1; yy++) if (c.get(bx, yy) !== pal('paper.4')) c.set(bx, yy, yy === g.EY - 1 ? sk[1] : sk[3]);
          break;
        }
        case 'hook_nick': {
          const bx = far ? g.farEyeX + 2 : g.nearEyeX - 2;
          const by = g.EY - 3 - Math.round(x.browUp);
          c.set(bx, by, sk[2]); c.set(bx, by + 1, sk[2]);
          break;
        }
        case 'soot': {
          const s1 = pal('stone.1'), s2 = pal('stone.2');
          const sx = far ? g.farEyeX + 2 : g.nearEyeX - 4;
          c.set(sx, cy + 2, s2); c.set(sx + 1, cy + 2, s1); c.set(sx + 2, cy + 3, s2); c.set(sx + 1, cy + 3, s2); c.set(sx - 1, cy + 3, s2);
          break;
        }
        case 'flour': { const f = pal('paper.4'); c.set(g.FX, g.noseY - 1, f); c.set(g.FX - 1, g.noseY - 2, pal('paper.3')); break; }
        case 'chalk': { const f = pal('paper.4'), f2 = pal('mist.3'); const sx = g.nearEyeX - 5; c.set(sx, cy + 2, f); c.set(sx + 1, cy + 2, f2); c.set(sx + 1, cy + 3, f); break; }
        case 'paint': { const p = col >= 0 ? col : pal('spirit.1'); const sx = g.FX - 3; c.set(sx, g.chin - 1, p); c.set(sx + 1, g.chin - 1, p); c.set(sx + 1, g.chin - 2, p); break; }
        case 'ink': { const p = pal('indigo.1'); c.set(g.nearEyeX - 4, cy + 3, p); break; }
        case 'scab': { const p = pal('vermilion.1'); c.set(g.FX + 1, g.noseY - 1, p); c.set(g.FX + 2, g.noseY - 1, pal('clay.2')); break; }
        case 'plaster': { const p = pal('paper.3'), p2 = pal('paper.2'); const sx = g.farEyeX + 2; c.set(sx, cy + 2, p); c.set(sx + 1, cy + 2, p); c.set(sx + 1, cy + 1, p2); c.set(sx + 2, cy + 1, p2); break; }
        case 'milky_eye': {
          const ex = far ? g.farEyeX : g.nearEyeX - 4;
          for (let xx = ex; xx < ex + 5; xx++) for (let yy = g.EY - 1; yy <= g.EY + 2; yy++) {
            const v = c.get(xx, yy);
            const r = at(look.eyes.iris, 0), r1 = at(look.eyes.iris, 1), r2 = at(look.eyes.iris, 2);
            if (v === r || v === r1 || v === r2) c.set(xx, yy, pal(v === r ? 'mist.1' : 'mist.2'));
          }
          break;
        }
        default: break;
      }
    }
  }
}

// ---------------------------------------------------------------------------------------------- glasses

export function paintGlasses(c: PixelCanvas, g: Geo, look: PortraitLook, x: Expr): void {
  const gl = look.glasses;
  if (!gl) return;
  const f = pal(`${gl.color}.1`), f2 = pal(`${gl.color}.2`);
  const glint = pal('white');
  const fog = x.blush >= 1.5;
  if (gl.kind === 'round') {
    const ring = (cx: number, cy: number, rx: number, ry: number): void => {
      const m = Mask.ellipse(S, S, cx, cy, rx, ry);
      const inner = m.shrink(1);
      m.each((xx, yy) => { if (!inner.has(xx, yy)) c.set(xx, yy, yy < cy ? f2 : f); });
      if (fog) inner.each((xx, yy) => { if ((xx + yy) % 2 === 0 || yy < cy) c.set(xx, yy, pal('paper.4')); });
      else c.set(Math.round(cx - rx + 1.5), Math.round(cy - ry + 1.5), glint);
    };
    ring(g.nearEyeX - 1.5, g.EY + 0.8, 3.6, 3.1);
    ring(g.farEyeX + 2, g.EY + 0.8, 2.9, 3.1);
    c.set(g.FX - 1, g.EY, f2); c.set(g.FX, g.EY, f2);
    for (let xx = g.L[g.EY + 1]; xx < g.nearEyeX - 5; xx++) c.set(xx, g.EY, f);
  } else {
    // half-moon readers, low on the nose
    const y0 = g.EY + 2;
    for (let xx = g.nearEyeX - 4; xx <= g.nearEyeX + 1; xx++) c.set(xx, y0, f2);
    c.set(g.nearEyeX - 4, y0 - 1, f); c.set(g.nearEyeX + 1, y0 - 1, f);
    for (let xx = g.farEyeX; xx <= g.farEyeX + 3; xx++) c.set(xx, y0, f2);
    c.set(g.farEyeX + 3, y0 - 1, f);
    c.set(g.FX - 1, y0 - 1, f); c.set(g.FX, y0 - 1, f);
    for (let xx = g.L[g.EY + 1]; xx < g.nearEyeX - 4; xx++) c.set(xx, y0 - 1, f);
    if (!fog) c.set(g.nearEyeX - 2, y0, glint);
  }
}

// ---------------------------------------------------------------------------------------------- accessories

export function paintAccessories(c: PixelCanvas, g: Geo, look: PortraitLook, x: Expr): void {
  const earX = g.L[g.EY + 3] - 1, lobeY = g.EY + 6;
  for (const a of look.accessories ?? []) {
    switch (a.kind) {
      case 'earring': {
        const e2 = pal(`${a.color}.2`), e3 = at(a.color, -1), e1 = pal(`${a.color}.1`);
        if (a.style === 'hoop') { c.set(earX, lobeY + 1, e2); c.set(earX - 1, lobeY + 2, e1); c.set(earX, lobeY + 3, e1); c.set(earX + 1, lobeY + 2, e3); }
        else if (a.style === 'triple') { c.set(earX, lobeY, e3); c.set(earX - 1, lobeY - 2, e2); c.set(earX - 1, lobeY - 4, e2); c.set(earX, lobeY + 1, e1); }
        else if (a.style === 'hook') { c.set(earX, lobeY + 1, e3); c.set(earX, lobeY + 2, e2); c.set(earX + 1, lobeY + 3, e2); c.set(earX + 1, lobeY + 2, e1); }
        else { c.set(earX, lobeY + 1, e3); c.set(earX, lobeY + 2, e1); }
        break;
      }
      case 'pencil_ear': {
        const y = g.EY;
        for (let i = 0; i < 6; i++) c.set(earX - 2 + i, y - 1 - Math.floor(i / 2), i < 1 ? pal('wood.4') : i < 5 ? pal('straw.3') : pal('straw.2'));
        c.set(earX - 3, y, pal('ink.1'));
        break;
      }
      case 'chopsticks': {
        for (let i = 0; i < 9; i++) { c.set(earX - 3 + i, g.EY - 3 - Math.floor(i * 0.6), pal(i % 4 === 0 ? 'wood.2' : 'wood.4')); c.set(earX - 2 + i, g.EY - 2 - Math.floor(i * 0.6), pal('wood.3')); }
        break;
      }
      case 'flower': {
        const fx = earX - 1, fy = g.EY - 6;
        const p = pal(`${a.color}.3`), p2 = pal(`${a.color}.2`), cen = pal('straw.3');
        c.set(fx, fy - 1, p); c.set(fx - 1, fy, p); c.set(fx + 1, fy, p2); c.set(fx, fy + 1, p2); c.set(fx, fy, cen);
        break;
      }
      case 'hairpin': {
        const col = pal(`${a.color}.3`), col2 = pal(`${a.color}.2`);
        const hx = g.HX - 4, hy = g.HY - g.ry + 4;
        if (a.style === 'twig') {
          for (let i = 0; i < 9; i++) c.set(hx - 4 + i, hy - 6 + Math.floor(i * 0.5), pal(i % 3 === 0 ? 'wood.2' : 'wood.3'));
          c.set(hx + 5, hy - 3, pal('leaf.3')); c.set(hx + 6, hy - 3, pal('leaf.4')); c.set(hx - 3, hy - 7, pal('leaf.3'));
        } else if (a.style === 'crane') {
          const cx = g.HX + 3, cy = g.HY - g.ry - 7;
          c.set(cx, cy, col); c.set(cx + 1, cy - 1, col); c.set(cx + 2, cy - 2, col2); c.set(cx - 1, cy + 1, col2); c.set(cx + 1, cy, col2); c.set(cx + 2, cy, col);
          c.set(cx + 3, cy - 2, pal('vermilion.2'));
        } else {
          c.set(hx, hy, col); c.set(hx + 1, hy, col2); c.set(hx + 2, hy + 1, col2); c.set(hx - 1, hy - 1, col);
        }
        break;
      }
      case 'glasses_chain': {
        const col = pal(`${a.color}.2`);
        for (let y = g.EY + 2; y < g.chin + 6; y++) if (y % 2 === 0) c.set(g.L[Math.min(y, g.chin)] - 1 + Math.floor((y - g.EY) / 6), y, col);
        break;
      }
      case 'pipe': {
        const w = pal('wood.2'), w2 = pal('wood.3');
        const y = g.mouthY;
        for (let i = 1; i < 5; i++) c.set(g.FX + 2 + i, y + Math.floor(i / 2), w2);
        c.set(g.FX + 6, y + 1, w); c.set(g.FX + 7, y, w); c.set(g.FX + 7, y + 1, w); c.set(g.FX + 6, y, pal('ember.2'));
        break;
      }
      case 'bells': break;
    }
  }
  void x;
}
