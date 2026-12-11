/**
 * Shoulders and clothing. The torso is a rounded trapezoid in 3/4 view (near shoulder on the left is broader), lit
 * from the upper-left. Collar recipes are built from a few primitives: a V opening, lapels, a band collar, straps,
 * a bib, a diagonal sash, a scarf, buttons and a hood bunched behind the neck.
 */
import { Mask, lightValue, pal, shade, type PixelCanvas } from '@/art/kit';
import { at, skinInks } from './colors';
import { S, type Geo } from './geom';
import type { Build, PortraitLook } from './types';

export interface Body { m: Mask; TX: number; SY: number; sw: number; neckL: number; neckR: number; top: number }

const SW: Record<Build, number> = { slim: 14, average: 16, broad: 19, child: 11, elder: 15, huge: 21, round: 18 };

export function bodyShape(g: Geo, build: Build): Body {
  const TX = g.HX + 1;
  const sw = SW[build];
  const top = g.chin + 2 - g.dy; // the body does not move with head nudges
  const SY = top + (build === 'elder' ? 4 : build === 'child' ? 5 : 2);
  const nh = { slim: 4, average: 4.5, broad: 5.5, child: 3.5, elder: 4, huge: 6, round: 5 }[build];
  const slope = build === 'elder' ? 1.7 : 1;
  const m = new Mask(S, S).addPolygon([
    [TX - nh, top], [TX - nh - 3, top + 1.2 * slope], [TX - sw + 2.5, SY + 1.6 * slope], [TX - sw - 0.5, SY + 4 * slope], [TX - sw - 1.5, SY + 8],
    [TX - sw - 2, S + 1], [TX + sw - 1, S + 1], [TX + sw - 2, SY + 7], [TX + sw - 3, SY + 3 * slope], [TX + sw - 5.5, SY + 1.2 * slope],
    [TX + nh + 3, top + 1.3 * slope], [TX + nh, top],
  ]);
  return { m, TX, SY, sw, neckL: Math.round(TX - nh), neckR: Math.round(TX + nh), top };
}

/** Shade a cloth mask on a ramp (steps lo..hi) as part of the torso volume. */
function shadeCloth(c: PixelCanvas, m: Mask, rampName: string, b: Body, lo = 0, hi = -1, bias = 0): void {
  const r = rampName.includes('.') ? [pal(rampName)] : (Array.from({ length: 6 }, (_, i) => at(rampName, i)).filter((v, i, a) => a.indexOf(v) === i));
  // the lightest step of saturated ramps glares on cloth; keep it for pale fabrics only
  const pale = ['paper', 'mist', 'cloth', 'snow', 'silver', 'stone'].some((n) => rampName.startsWith(n)) || rampName.startsWith('skin');
  const cap = r.length >= 5 && !pale ? r.length - 2 : r.length - 1;
  const top = hi < 0 ? cap : Math.min(hi, cap);
  const inks = r.slice(lo, top + 1);
  const cx = b.TX - 1, cy = b.SY + 14, rx = b.sw + 3, ry = 18;
  m.each((x, y) => {
    const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry;
    const r2 = Math.min(0.95, u * u + v * v);
    let val = lightValue([u * 1.2, v, Math.sqrt(1 - r2)], { ambient: 0.25 }) + bias;
    // soft fold under the near shoulder and down the far side
    if (x > cx + b.sw - 5) val -= 0.12;
    const s = Math.max(0, Math.min(inks.length - 1, Math.round(val * (inks.length - 1) - 0.15)));
    c.set(x, y, inks[s]);
  });
}

const shadeStep = (v: number): number => shade(v, -1);
const V = (b: Body, depth: number, w = 0): Mask => new Mask(S, S).addPolygon([[b.neckL - w - 0.5, b.top - 1], [b.neckR + w + 0.5, b.top - 1], [b.TX + 1 + w * 0.3, b.top + depth]]);

function band(c: PixelCanvas, b: Body, ink: number, ink2: number, h = 2): void {
  for (let y = b.top - 1; y < b.top - 1 + h; y++) for (let x = b.neckL - 1; x <= b.neckR + 1; x++) c.set(x, y, x < b.TX ? ink : ink2);
}

function strap(c: PixelCanvas, x: number, y0: number, y1: number, a: number, b2: number, lean = 0): void {
  for (let y = y0; y <= y1; y++) {
    const xx = Math.round(x + (y - y0) * lean);
    c.set(xx, y, a); c.set(xx + 1, y, b2);
  }
}

export function paintBody(c: PixelCanvas, g: Geo, look: PortraitLook, neck: Mask): Body {
  const b = bodyShape(g, look.build);
  const o = look.outfit;
  const main = o.main, under = o.under ?? 'paper', trim = o.trim ?? main;
  const sk = skinInks(look.skin);
  const lit = (r: string, i: number): number => at(r, i);
  shadeCloth(c, b.m, main, b, 1);
  const { TX, top } = b;
  // --- opening / layers
  const showUnder = (depth: number, w = 0, skin = false): Mask => {
    const v = V(b, depth, w).intersect(b.m.union(neck));
    if (skin) v.each((x, y) => c.set(x, y, y < top + 2 ? sk[1] : sk[2]));
    else shadeCloth(c, v, under, b, 1, -1, 0.1);
    return v;
  };
  const vEdges = (v: Mask, ink: number, ink2: number): void => {
    v.each((x, y) => {
      if (!v.has(x - 1, y) && b.m.has(x - 1, y)) c.set(x - 1, y, ink);
      if (!v.has(x + 1, y) && b.m.has(x + 1, y)) c.set(x + 1, y, ink2);
    });
  };
  switch (o.collar) {
    case 'high_neck': {
      // shirt to the chin with a band collar; apron straps
      band(c, b, lit(main, -2), lit(main, -3), 3);
      for (let x = b.neckL; x <= b.neckR; x++) c.set(x, top + 2, lit(main, 1));
      if (o.trim) { strap(c, b.neckL - 3, top + 2, S - 1, lit(trim, 2), lit(trim, 1), -0.25); strap(c, b.neckR + 2, top + 2, S - 1, lit(trim, 1), lit(trim, 0), 0.2); }
      break;
    }
    case 'wrap': case 'robe': {
      const v = showUnder(o.collar === 'robe' ? 6 : 9, 0, !o.under);
      // crossed collar bands (the near panel overlaps the far one)
      vEdges(v, lit(trim, -1), lit(trim, 1));
      v.each((x, y) => { if (!v.has(x - 2, y) && b.m.has(x - 2, y) && !v.has(x - 1, y)) c.set(x - 2, y, lit(trim, -2)); });
      break;
    }
    case 'coat': case 'shop_coat': case 'cardigan': case 'jacket': case 'delver': case 'patchwork': {
      const v = showUnder(o.collar === 'cardigan' ? 9 : 8, 0.5, false);
      // lapels: darker fold along the opening, light edge on the near lapel
      v.each((x, y) => {
        if (!v.has(x - 1, y) && b.m.has(x - 1, y)) { c.set(x - 1, y, lit(main, -2)); c.set(x - 2, y, lit(main, 2)); }
        if (!v.has(x + 1, y) && b.m.has(x + 1, y)) { c.set(x + 1, y, lit(main, 1)); c.set(x + 2, y, lit(main, 0)); }
      });
      if (o.collar === 'shop_coat' || o.collar === 'delver') for (let y = top + 9; y < S; y += 3) c.set(TX + 2, y, lit(o.accent ?? 'straw', 3));
      if (o.collar === 'cardigan') for (let y = top + 10; y < S; y += 2) c.set(TX + 1, y, lit(main, 0));
      break;
    }
    case 'vest': case 'fleece': case 'quilted': {
      const v = showUnder(10, 2, false);
      vEdges(v, lit(main, -1), lit(main, 0));
      if (o.collar === 'fleece') b.m.each((x, y) => { if (!v.has(x, y) && (x * 3 + y * 5) % 7 === 0) c.set(x, y, lit(main, -1)); });
      if (o.collar === 'quilted') b.m.each((x, y) => { if (!v.has(x, y) && ((x + y) % 6 === 0 || (x - y + 60) % 6 === 0) && y > top + 2) c.set(x, y, shadeStep(c.get(x, y))); });
      break;
    }
    case 'tee': showUnder(3, 0, true); break;
    case 'apron_bare': {
      // bare shoulders, sleeveless undershirt, heavy bib apron with a neck strap
      shadeCloth(c, b.m, look.skin, b, 1, 3);
      const shirt = new Mask(S, S).addPolygon([[b.neckL - 2, top], [b.neckR + 2, top], [TX + 8, top + 6], [TX + 8, S], [TX - 9, S], [TX - 9, top + 6]]).intersect(b.m);
      shadeCloth(c, shirt, under, b, 1, 3);
      const bib = new Mask(S, S).addPolygon([[TX - 6, top + 7], [TX + 6, top + 7], [TX + 7, S], [TX - 7, S]]).intersect(b.m);
      shadeCloth(c, bib, trim, b, 1, 3, -0.05);
      bib.each((x, y) => { if (!bib.has(x, y - 1)) c.set(x, y, lit(trim, 3)); else if (!bib.has(x - 1, y)) c.set(x, y, lit(trim, 3)); });
      strap(c, TX - 3, top, top + 7, lit(trim, 2), lit(trim, 1), -0.43);
      strap(c, TX + 2, top, top + 7, lit(trim, 1), lit(trim, 0), 0.43);
      // burn pocks
      for (const [dx, dy] of [[-3, 11], [2, 14], [4, 10], [-1, 16]] as const) if (bib.has(TX + dx, top + dy)) c.set(TX + dx, top + dy, lit(trim, 0));
      break;
    }
    case 'pinafore': {
      // shirt with a round collar; pinafore bib on halter straps
      shadeCloth(c, b.m, under, b, 1);
      for (let x = b.neckL - 1; x <= b.neckR + 1; x++) { c.set(x, top, lit(under, x < TX ? -1 : -2)); c.set(x, top + 1, lit(under, -2)); }
      c.set(b.neckL - 2, top + 1, lit(under, -2)); c.set(b.neckR + 2, top + 1, lit(under, -3));
      const bib = new Mask(S, S).addPolygon([[TX - 5, top + 6], [TX + 5, top + 6], [TX + 6, top + 9], [TX + 7, S], [TX - 8, S], [TX - 6, top + 9]]).intersect(b.m);
      shadeCloth(c, bib, main, b, 1);
      bib.each((x, y) => { if (!bib.has(x, y - 1)) c.set(x, y, lit(main, -2)); });
      strap(c, TX - 4, top + 1, top + 6, lit(main, 2), lit(main, 1), -0.25);
      strap(c, TX + 3, top + 1, top + 6, lit(main, 1), lit(main, 0), 0.25);
      if (o.accent) for (const [dx, dy] of [[-3, 10], [2, 10]] as const) c.set(TX + dx, top + dy, lit(o.accent, 3));
      break;
    }
    case 'oilskin': {
      // rolled sleeves (bare shoulders + upper arms), shirt under, deep bib apron
      shadeCloth(c, b.m, under, b, 1);
      const arms = b.m.intersect(Mask.fromFn(S, S, (x) => x < TX - 9 || x > TX + 10));
      shadeCloth(c, arms, look.skin, b, 1, 3);
      const bib = new Mask(S, S).addPolygon([[TX - 5, top + 5], [TX + 5, top + 5], [TX + 7, S], [TX - 7, S]]).intersect(b.m);
      shadeCloth(c, bib, main, b, 1, -1, 0.05);
      strap(c, TX - 5, top, top + 5, lit(main, 2), lit(main, 1), 0);
      strap(c, TX + 4, top, top + 5, lit(main, 2), lit(main, 1), 0);
      showUnder(3, 0, true);
      break;
    }
    case 'shawl': {
      // layered drapes: three soft bands crossing the shoulders
      b.m.each((x, y) => {
        const k = Math.floor((y - top + (x - TX) * 0.35) / 4);
        if ((y - top + (x - TX) * 0.35) % 4 < 1 && y > top + 2) c.set(x, y, lit(main, k % 2 ? 1 : 0));
      });
      break;
    }
    case 'mason': {
      const v = showUnder(5, 0, false);
      vEdges(v, lit(main, -1), lit(main, 0));
      if (o.trim) {
        const bib = new Mask(S, S).addPolygon([[TX - 6, top + 8], [TX + 6, top + 8], [TX + 7, S], [TX - 7, S]]).intersect(b.m);
        shadeCloth(c, bib, trim, b, 1, 3);
        strap(c, TX - 7, top + 1, top + 8, lit(trim, 2), lit(trim, 1), 0.1);
        strap(c, TX + 6, top + 1, top + 8, lit(trim, 1), lit(trim, 0), -0.1);
      }
      break;
    }
  }
  return b;
}
