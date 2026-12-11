/**
 * Headwear: hats, scarves, hoods, a delver's helmet. Drawn over the front hair. Hats with brims also shade the skin
 * just under the brim (one ramp step), which is what makes a brim read at 48 px.
 *
 * Primitives: `clothCap` (fabric hugging the skull down to a line), `brim` (flat ellipse seen nearly edge-on: lit top
 * surface + dark underside), `crown` (the hat's dome/cylinder), `knot` (tails at the back of the head).
 */
import { Mask, lightValue, pal, rampOf, shade, type PixelCanvas } from '@/art/kit';
import { at } from './colors';
import { S, type Geo } from './geom';
import type { Emotion, Expr, PortraitLook } from './types';

const h01 = (a: number, b: number): number => {
  let n = (a * 374761393 + b * 668265263) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};

/** Shade a mask on a ramp as a volume centred at (cx,cy) with radii (rx,ry). */
export function shadeVol(c: PixelCanvas, m: Mask, rampName: string, cx: number, cy: number, rx: number, ry: number, lo = 0, hi = 9, bias = 0): void {
  const inks: number[] = [];
  for (let i = lo; i <= hi; i++) { const v = at(rampName, i); if (!inks.includes(v)) inks.push(v); }
  m.each((x, y) => {
    const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry;
    const r2 = Math.min(0.96, u * u + v * v);
    const val = lightValue([u, v, Math.sqrt(1 - r2)], { ambient: 0.25 }) + bias;
    const s = Math.max(0, Math.min(inks.length - 1, Math.round(val * (inks.length - 1) - 0.1)));
    c.set(x, y, inks[s]);
  });
}

/** Darken skin pixels (only skin ramps) inside a mask by one step: brim and hood shadows. */
export function shadeSkin(c: PixelCanvas, m: Mask, steps = -1): void {
  m.each((x, y) => {
    const v = c.get(x, y);
    const r = rampOf(v);
    if (r && (r.name.startsWith('skin') || r.name === 'paper' && v === pal('paper.4'))) c.set(x, y, shade(v, steps));
  });
}

function capMask(g: Geo, lineAt: (x: number) => number, vol = 1.2): Mask {
  const m = Mask.ellipse(S, S, g.HX + 0.4, g.HY - vol * 0.5, g.rx + vol, g.ry + vol);
  return Mask.fromFn(S, S, (x, y) => m.has(x, y) && y < lineAt(x));
}

function brim(c: PixelCanvas, cx: number, cy: number, rx: number, ry: number, r: string, under: boolean, weave = false): Mask {
  const m = Mask.ellipse(S, S, cx, cy, rx, ry);
  m.each((x, y) => {
    const top = y < cy - 0.2;
    let v = top ? (x < cx - rx * 0.2 ? at(r, 3) : at(r, 2)) : at(r, 1);
    if (!top && y >= cy + ry - 1.2) v = at(r, 0);
    if (!top && under && y < cy + 1) v = at(r, 2);
    if (weave && top && (x + Math.floor(y * 0.5)) % 3 === 0) v = at(r, 1);
    if (weave && !top && x % 3 === 0) v = at(r, 0);
    c.set(x, y, v);
  });
  return m;
}

export function paintHeadwear(c: PixelCanvas, g0: Geo, look: PortraitLook, x: Expr, e: Emotion): void {
  const hw = look.headwear;
  if (!hw) return;
  const d = hw.dy ?? 0;
  const g: Geo = d ? { ...g0, HY: g0.HY + d, EY: g0.EY + d } : g0;
  const top = g.HY - g.ry;
  const main = hw.main, trim = hw.trim ?? hw.main;
  switch (hw.kind) {
    case 'bandana': case 'rolled_scarf': case 'scale_scarf': case 'scarf_bow': {
      const line = hw.kind === 'rolled_scarf'
        ? (xx: number): number => g.EY - 7 + Math.round((xx - g.HX) * 0.12)
        : (xx: number): number => g.EY - 5 + (xx < g.HX - 7 ? Math.round((g.HX - 7 - xx) * 0.6) : 0) + (xx > g.FX + 4 ? -1 : 0);
      let m = capMask(g, line, hw.kind === 'scarf_bow' ? 1.8 : 1.3);
      if (hw.kind === 'rolled_scarf') m = Mask.fromFn(S, S, (xx, yy) => m.has(xx, yy) && yy >= line(xx) - 3);
      shadeVol(c, m, main, g.HX, g.HY - 2, g.rx + 2, g.ry + 2, 0, 4, -0.05);
      // lower hem: darker roll
      m.each((xx, yy) => { if (!m.has(xx, yy + 1)) c.set(xx, yy, at(main, 1)); if (!m.has(xx, yy + 2) && m.has(xx, yy + 1) && hw.kind !== 'rolled_scarf') c.set(xx, yy, at(main, xx < g.HX ? 3 : 2)); });
      if (hw.kind === 'rolled_scarf') m.each((xx, yy) => { if ((xx + yy) % 4 === 0) c.set(xx, yy, at(main, 1)); });
      if (hw.kind === 'scale_scarf') m.each((xx, yy) => { const k = (xx + (Math.floor(yy / 2) % 2) * 2) % 4; if (yy % 2 === 0 && k === 0) c.set(xx, yy, at(trim, -1)); else if (yy % 2 === 1 && (k === 1 || k === 3)) c.set(xx, yy, at(main, 1)); });
      if (hw.kind === 'bandana') {
        // scorch marks
        for (const [dx, dy] of [[-3, 4], [2, 2], [5, 5], [-6, 3]] as const) if (m.has(g.HX + dx, top + dy)) c.set(g.HX + dx, top + dy, pal('ink.1'));
      }
      // knot + tails at the back of the head
      const kx = g.HX - g.rx - 0.5, ky = g.EY - 6;
      if (hw.kind !== 'scarf_bow') {
        const k = new Mask(S, S).addEllipse(kx + 1, ky, 2, 1.8).addPolygon([[kx, ky], [kx - 3, ky + 4], [kx - 2, ky + 6], [kx + 1, ky + 1]]).addPolygon([[kx, ky], [kx - 4, ky + 1], [kx - 4, ky + 3], [kx + 1, ky + 1]]);
        shadeVol(c, k, main, kx, ky, 4, 4, 0, 3);
        c.set(Math.round(kx + 1), Math.round(ky), at(main, 3));
      } else {
        // big bow on top
        const bx = g.HX + 1, by = top - 2;
        const bow = new Mask(S, S).addEllipse(bx - 4, by - 1, 4, 2.6).addEllipse(bx + 4, by - 1.5, 3.6, 2.4).addEllipse(bx, by + 0.5, 1.8, 1.8);
        shadeVol(c, bow, main, bx - 2, by - 2, 7, 4, 1, 4);
        c.set(bx - 1, by, at(main, 1)); c.set(bx + 1, by, at(main, 1)); c.set(bx, by - 1, at(main, 3));
        c.set(bx - 4, by - 1, at(main, 1)); c.set(bx + 4, by - 1, at(main, 1));
      }
      break;
    }
    case 'reed_hat': case 'cone_hat': {
      // wide woven cone: brim far wider than the head, shading the eyes
      const wide = hw.kind === 'reed_hat';
      const cy = g.EY - (wide ? 6 : 7);
      const cone = new Mask(S, S).addPolygon([[g.HX + 1, top - (wide ? 4 : 6)], [g.HX - (wide ? 19 : 17), cy + 1], [g.HX + (wide ? 22 : 19), cy + 1]]);
      cone.each((xx, yy) => {
        const t = (xx - g.HX) / 20;
        let v = at(main, t < -0.25 ? 3 : t < 0.35 ? 2 : 1);
        if ((xx * 2 + yy * 3) % 7 === 0) v = at(main, t < 0 ? 2 : 1);
        if (yy % 3 === 0 && (xx + yy) % 2 === 0) v = at(main, 1);
        c.set(xx, yy, v);
      });
      c.set(g.HX + 1, top - (wide ? 4 : 6), at(main, 0));
      const b = brim(c, g.HX + 1.5, cy + 1.5, wide ? 24 : 20, 1.6, main, true, true);
      // band
      for (let xx = g.HX - 9; xx <= g.HX + 12; xx++) if (cone.has(xx, cy - 1) && !b.has(xx, cy - 1)) c.set(xx, cy - 1, at(trim, 1));
      shadeSkin(c, Mask.fromFn(S, S, (xx, yy) => yy > cy + 2 && yy <= cy + (wide ? 5 : 3)));
      break;
    }
    case 'reeve_hat': {
      const cy = top + 4;
      const crown = new Mask(S, S).addEllipse(g.HX + 0.5, cy - 2, 8, 3.4).addRect(Math.round(g.HX - 7.5), cy - 3, 16, 3);
      shadeVol(c, crown, main, g.HX - 1, cy - 4, 9, 5, 1, 4);
      for (let xx = 0; xx < S; xx++) if (crown.has(xx, cy - 1)) c.set(xx, cy - 1, at(trim, 2));
      brim(c, g.HX + 1, cy + 0.5, 15, 1.8, main, true);
      shadeSkin(c, Mask.fromFn(S, S, (xx, yy) => yy > cy + 2 && yy <= cy + 4));
      break;
    }
    case 'straw_hat': case 'felt_hat': case 'brim_hat': {
      const big = hw.kind === 'straw_hat';
      const cy = g.EY - (big ? 7 : 6);
      const crown = new Mask(S, S).addEllipse(g.HX + 0.5, cy - 4, big ? 9 : 9.5, big ? 5.5 : 6).subtract(Mask.rect(S, S, 0, cy, S, S));
      if (hw.kind === 'felt_hat') crown.addEllipse(g.HX - 2, cy - 6, 6, 3.5);
      shadeVol(c, crown, main, g.HX - 2, cy - 7, 10, 7, 0, 4, hw.kind === 'brim_hat' ? -0.05 : 0);
      if (big) crown.each((xx, yy) => { if ((xx + yy * 2) % 5 === 0) c.set(xx, yy, at(main, 1)); });
      if (hw.kind === 'brim_hat') crown.each((xx, yy) => { if (yy === cy - 6 && xx > g.HX - 5 && xx < g.HX + 6) c.set(xx, yy, at(main, 0)); });
      // band
      for (let xx = 0; xx < S; xx++) for (const yy of [cy - 2, cy - 1]) if (crown.has(xx, yy)) c.set(xx, yy, at(trim, yy === cy - 2 ? 2 : 1));
      if (hw.accent) {
        // dried flowers / feathers on the band
        if (big) for (const [dx, col] of [[-6, 3], [-3, 2], [0, 3], [3, 2]] as const) { c.set(g.HX + dx, cy - 2, at(hw.accent, col)); c.set(g.HX + dx + 1, cy - 2, at(hw.accent, col - 1)); c.set(g.HX + dx, cy - 3, at(hw.accent, col)); }
        else { for (let i = 0; i < 6; i++) { c.set(g.HX - 7 - Math.floor(i * 0.4), cy - 3 - i, at(hw.accent, i < 3 ? 2 : 3)); c.set(g.HX - 6 - Math.floor(i * 0.4), cy - 3 - i, at(hw.accent, 1)); } c.set(g.HX - 5, cy - 1, pal('straw.3')); c.set(g.HX - 5, cy, pal('straw.1')); }
      }
      brim(c, g.HX + 1, cy + 0.5, big ? 22 : hw.kind === 'brim_hat' ? 17 : 16, big ? 2.6 : 2, main, true, big);
      shadeSkin(c, Mask.fromFn(S, S, (xx, yy) => yy > cy + 2 && yy <= cy + (big ? 5 : 4)));
      break;
    }
    case 'knit_cap': {
      const line = (xx: number): number => g.EY - 4 + (xx < g.HX - 6 ? Math.round((g.HX - 6 - xx) * 0.5) : 0);
      const m = capMask(g, line, 1.8);
      shadeVol(c, m, main, g.HX - 1, g.HY - 4, g.rx + 3, g.ry + 2, 0, 4);
      m.each((xx, yy) => { if (xx % 2 === 0 && yy < line(xx) - 2) c.set(xx, yy, shade(c.get(xx, yy), -1)); });
      // ribbed fold
      m.each((xx, yy) => { if (yy >= line(xx) - 2) c.set(xx, yy, at(main, (xx % 2 === 0 ? 2 : 3) - (yy === line(xx) - 1 ? 1 : 0))); });
      break;
    }
    case 'wrap': {
      // tall wrapped cloth holding locs: rises above and behind the crown
      const m = capMask(g, (xx) => g.EY - 6 + (xx < g.HX - 6 ? Math.round((g.HX - 6 - xx) * 0.7) : 0), 1.4)
        .union(new Mask(S, S).addEllipse(g.HX - 3, top - 2, 8, 6.5));
      shadeVol(c, m, main, g.HX - 4, top - 3, 10, 11, 0, 4);
      // wrap folds: diagonal bands
      m.each((xx, yy) => { if ((xx + yy * 2) % 7 === 0) c.set(xx, yy, at(main, 1)); if ((xx + yy * 2) % 7 === 1 && xx < g.HX) c.set(xx, yy, at(main, 3)); });
      break;
    }
    case 'helmet': {
      const line = (xx: number): number => g.EY - 5 + (xx < g.HX - 6 ? 2 : 0);
      const m = capMask(g, line, 1.6);
      shadeVol(c, m, main, g.HX - 2, g.HY - 6, g.rx + 2, g.ry, 0, 3);
      // rim and rivets, a dent
      m.each((xx, yy) => { if (!m.has(xx, yy + 1)) c.set(xx, yy, at(main, 1)); if (!m.has(xx, yy + 2) && m.has(xx, yy + 1)) c.set(xx, yy, at(main, 3)); });
      for (const dx of [-8, -4, 8]) if (m.has(g.HX + dx, line(g.HX + dx) - 2)) c.set(g.HX + dx, line(g.HX + dx) - 2, at(main, 3));
      c.set(g.HX - 3, top + 2, at(main, 1)); c.set(g.HX - 2, top + 3, at(main, 1)); c.set(g.HX - 2, top + 2, at(main, 3));
      // brass lamp on the front (lit: amber is emissive)
      const lx = g.FX + 3, ly = g.EY - 9;
      const lamp = new Mask(S, S).addRect(lx - 2, ly - 1, 5, 4);
      shadeVol(c, lamp, trim, lx - 1, ly - 1, 3, 3, 1, 4);
      c.set(lx - 1, ly, pal('amber.3')); c.set(lx, ly, pal('amber.4')); c.set(lx + 1, ly, pal('amber.3')); c.set(lx, ly + 1, pal('amber.2')); c.set(lx - 1, ly + 1, pal('amber.2'));
      break;
    }
    case 'hood': case 'hood_peak': {
      // raised hood: frames the face, peaks above for Sable
      const peak = hw.kind === 'hood_peak';
      const outer = new Mask(S, S).addEllipse(g.HX, g.HY - 0.5, g.rx + 3, g.ry + 3);
      if (peak) outer.addPolygon([[g.HX - 9, top + 4], [g.HX + 1, top - 12], [g.HX + 9, top + 4]]);
      for (let yy = g.HY; yy < S; yy++) for (let xx = g.HX - g.rx - 3 - Math.floor((yy - g.HY) * 0.25); xx <= g.R[Math.min(yy, g.chin)] + 4 + Math.floor((yy - g.HY) * 0.15); xx++) if (yy < g.chin + 6) outer.set(xx, yy);
      // face opening
      const open = new Mask(S, S).addEllipse(g.FX + 1, g.EY + 3, 8.5, 11);
      const m = outer.subtract(open);
      shadeVol(c, m, main, g.HX - 3, g.HY - 6, g.rx + 6, g.ry + 8, 0, 4);
      // inner edge shadow + lit rim
      m.each((xx, yy) => { if (open.has(xx + 1, yy) || open.has(xx, yy + 1)) c.set(xx, yy, at(main, 0)); else if (open.has(xx + 2, yy)) c.set(xx, yy, at(main, 1)); });
      if (peak) m.each((xx, yy) => { if (yy < top + 2 && (xx === g.HX - 1 + Math.floor((yy - top + 12) * 0.05))) c.set(xx, yy, at(main, 1)); });
      // hood shadow on the forehead/face edge
      shadeSkin(c, Mask.fromFn(S, S, (xx, yy) => open.has(xx, yy) && (!open.has(xx, yy - 2) || !open.has(xx + 2, yy))));
      break;
    }
  }
  void x; void e; void h01;
}
