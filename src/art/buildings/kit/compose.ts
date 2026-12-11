/**
 * Building kit — the parametric generator. A `BuildingSpec` describes a building in tiles and materials; `building()`
 * turns it into SpriteSources: `<id>` (frame 0 = day, frame 1 = lit night) and `<id>@winter` (same frames, snow).
 *
 * Geometry (sprite px): the footprint's left edge is at x = `g.fx0`, its bottom edge is the sprite's anchor row
 * (`g.base` is the last footing row; one transparent row below holds the outline). Eaves overhang the footprint by
 * `g.ov` px on each side. `meta.door` = door tile [dx, dy] relative to the footprint's top-left; `meta.lights` =
 * suggested LightSpecs (dx/dy px from the anchor); `meta.smoke` = chimney mouths [dx, dy] px from the anchor.
 */
import { Mask, PixelCanvas, outline, sheet } from '@/art/kit';
import type { SpriteSource } from '@/core/art';
import type { SpriteMeta } from '@/core/art';
import {
  T, chimney, cornerPosts, door, eaveEdge, eaveShadow, footing, hangLantern, hangingSign, icicles, lightGlass, moss,
  nameBoard, ridgeCap, ridgeOrnament, roofFace, snowCaps, snowRoof, timberPost, wall, windowAt, LANTERN_LIGHT,
  type DoorKind, type LanternColor, type RidgeOrnament, type RoofMat, type WallMat, type WindowKind,
} from './paint';

export type RoofStyle = 'hip' | 'gable' | 'gablefront' | 'shed';

export interface WindowSpec { x: number; storey?: 0 | 1; kind?: WindowKind; w?: number; h?: number; y?: number; box?: boolean }
export interface LanternSpec { x: number; color?: LanternColor; storey?: 0 | 1; drop?: number }

export interface BuildingSpec {
  /** Sprite id, e.g. 'build.pantry'. */
  id: string;
  /** Footprint in tiles. */
  size: [number, number];
  storeys?: 1 | 2;
  wall: WallMat;
  upper?: WallMat;
  roof: { style: RoofStyle; mat: RoofMat; height?: number; ornament?: RidgeOrnament; overhang?: number };
  /** Optional second, smaller roof step (pent roof) between storeys. Default on for 2 storeys. */
  pent?: boolean;
  /** Door: tile column (0-based in the footprint), kind, width px (default 16 / 30 for barn doors). */
  door?: { tile: number; kind: DoorKind; w?: number; h?: number; cloth?: string; crest?: string; offset?: number };
  windows?: WindowSpec[];
  /** Timber posts (x in tiles, fractional ok) for plaster walls; default every tile boundary that is free. */
  posts?: number[];
  lanterns?: LanternSpec[];
  sign?: { kind: 'hang' | 'board'; x: number; symbol: string; dir?: 1 | -1; board?: string; ink?: string; w?: number };
  chimneys?: { x: number; mat?: 'stone' | 'clay'; h?: number }[];
  /** Covered veranda across footprint tiles [from, to] (posts + plank deck). */
  veranda?: [number, number];
  moss?: number;
  footH?: number;
  groundH?: number;
  upperH?: number;
  seed?: number;
  /** Extra painters. `facade` runs before the eave shadow; `front` after the roof (props, signs); `back` before walls. */
  back?(c: PixelCanvas, g: Geo, o: DrawOpts): void;
  facade?(c: PixelCanvas, g: Geo, o: DrawOpts): void;
  front?(c: PixelCanvas, g: Geo, o: DrawOpts): void;
  meta?: SpriteMeta;
  /** Extra sprite px above (tall ornaments, steam) and below nothing. */
  headroom?: number;
  /** Light colour used for the main light suggestion. */
  light?: [number, number, number];
}

export interface DrawOpts { lit: boolean; winter: boolean }

export interface Geo {
  w: number; h: number;
  fx0: number; fw: number; fdepth: number;
  base: number; footTop: number;
  groundTop: number; wallTop: number;
  eave: number; roofTop: number; ov: number;
  /** Rows of the roof (filled by the roof painter; used for moss/snow). */
  roof: Mask;
  /** Light points (sprite px) and smoke points collected while drawing. */
  lights: { x: number; y: number; color: [number, number, number]; radius: number }[];
  smoke: [number, number][];
  /** x px of a footprint tile's left edge. */
  tx(t: number): number;
}

function geo(s: BuildingSpec): Geo {
  const [W, H] = s.size;
  const ov = s.roof.overhang ?? 5;
  const fw = W * T;
  const footH = s.footH ?? 4;
  const groundH = s.groundH ?? 32;
  const upperH = s.storeys === 2 ? s.upperH ?? 24 : 0;
  const roofH = s.roof.height ?? Math.max(24, Math.min(66, Math.round(H * T * 0.4) + 11));
  const head = 10 + (s.headroom ?? 0);
  const w = fw + 2 * ov + 2;
  const h = 1 + head + roofH + upperH + groundH + footH + 1;
  const base = h - 2;
  const footTop = base - footH + 1;
  const groundTop = footTop - groundH;
  const wallTop = groundTop - upperH;
  const eave = wallTop + 2;
  const roofTop = eave - roofH;
  const fx0 = ov + 1;
  return {
    w, h, fx0, fw, fdepth: H * T, base, footTop, groundTop, wallTop, eave, roofTop, ov,
    roof: new Mask(w, h), lights: [], smoke: [],
    tx: (t: number) => fx0 + Math.round(t * T),
  };
}

// ------------------------------------------------------------------------------------------------- roofs

function paintRoof(c: PixelCanvas, g: Geo, s: BuildingSpec, o: DrawOpts): void {
  const { style, mat } = s.roof;
  const x0 = 1, x1 = g.w - 2, E = g.eave, R = g.roofTop;
  const roofH = E - R;
  const orn = s.roof.ornament ?? (mat === 'thatch' ? 'plain' : 'curl');
  const seed = s.seed ?? 1;
  const add = (m: Mask): void => { m.each((x, y) => g.roof.set(x, y)); };
  const upturn = mat !== 'thatch';
  const lift = (x: number): number => (upturn ? Math.round(3 * Math.pow(Math.max(0, 7 - Math.min(x - x0, x1 - x)) / 7, 1.7)) : 0);

  if (style === 'hip' || style === 'gable' || style === 'shed') {
    const inset = style === 'hip' ? Math.round(Math.min(g.fdepth * 0.45, (x1 - x0) * 0.3)) : style === 'gable' ? 2 : 0;
    const side = style === 'hip' ? Math.round(roofH * 0.42) : 0;
    const top = R + 3;
    // front face
    const face = new Mask(c.w, c.h).addPolygon([[x0 + 0.5, E - 2], [x0 + inset + 0.5, top], [x1 - inset + 0.5, top], [x1 + 0.5, E - 2]]);
    // lifted corners: clip the face above the lifted eave
    roofFace(c, face, mat, 'v', 0, x0, E - 3, seed);
    add(face);
    if (style === 'hip') {
      // side faces: left lit, right shaded (they recede up-screen from the eave corners)
      const left = new Mask(c.w, c.h).addPolygon([[x0 + 0.5, E - 2], [x0 + 0.5, E - 2 - side], [x0 + inset + 0.5, top]]).subtract(face);
      const right = new Mask(c.w, c.h).addPolygon([[x1 + 0.5, E - 2], [x1 + 0.5, E - 2 - side], [x1 - inset + 0.5, top]]).subtract(face);
      roofFace(c, left, mat, 'v', 1, x0, E - 3, seed + 1);
      roofFace(c, right, mat, 'v', -1, x0, E - 3, seed + 2);
      add(left); add(right);
      // hip lines
      for (let y = top; y <= E - 3; y++) {
        const t = (y - top) / Math.max(1, E - 3 - top);
        c.set(Math.round(x0 + inset - inset * t), y, mat === 'thatch' ? 'straw.3' : `${mat === 'slate' ? 'slate' : mat === 'copper' ? 'cedar' : 'wood'}.4`);
        c.set(Math.round(x1 - inset + inset * t), y, mat === 'thatch' ? 'straw.0' : `${mat === 'slate' ? 'slate' : mat === 'copper' ? 'cedar' : 'wood'}.0`);
      }
    }
    if (style === 'gable' || style === 'shed') {
      // barge boards up the sides
      for (let y = top - 1; y <= E - 2; y++) {
        const t = (y - top) / Math.max(1, E - 2 - top);
        const xl = Math.round(x0 + inset - inset * t), xr = Math.round(x1 - inset + inset * t);
        c.set(xl, y, 'wood.3'); c.set(xl + 1, y, 'wood.2'); c.set(xr, y, 'wood.1'); c.set(xr - 1, y, 'wood.0');
        g.roof.set(xl, y); g.roof.set(xr, y);
      }
    }
    // eave (fascia) with upturned corners; clear pixels that the lift exposes
    for (let x = x0; x <= x1; x++) for (let k = 0; k < lift(x); k++) { c.set(x, E - k, 0); g.roof.set(x, E - k, false); }
    add(eaveEdge(c, x0, x1, E, mat, upturn));
    // ridge
    if (style === 'shed') {
      const rm = new Mask(c.w, c.h).addRect(x0, R + 1, x1 - x0 + 1, 2);
      rm.each((x, y) => c.set(x, y, y === R + 1 ? 'wood.3' : 'wood.1'));
      add(rm);
    } else {
      const rx0 = x0 + inset - 2, rx1 = x1 - inset + 2;
      add(ridgeCap(c, rx0, rx1, R, mat, 4));
      if (mat !== 'thatch' || orn !== 'plain') ridgeOrnament(c, rx0, rx1, R, orn, mat);
    }
  } else if (style === 'gablefront') {
    const cx = Math.floor((x0 + x1) / 2);
    const gH = Math.round(Math.min(roofH * 0.5, (x1 - x0) * 0.32));
    const dep = roofH - gH;
    const lm = new Mask(c.w, c.h).addPolygon([[x0, E + 0.5], [cx + 0.5, E - gH + 0.5], [cx + 0.5, R + 0.5], [x0, E - dep + 0.5]]);
    const rmk = new Mask(c.w, c.h).addPolygon([[x1 + 1, E + 0.5], [cx + 0.5, E - gH + 0.5], [cx + 0.5, R + 0.5], [x1 + 1, E - dep + 0.5]]);
    roofFace(c, lm, mat, 'h', 0, x0, E, seed);
    roofFace(c, rmk, mat, 'h', -1, x1, E, seed + 1);
    add(lm); add(rmk);
    // gable triangle (wall plane) under the rakes
    const tri = new Mask(c.w, c.h).addPolygon([[g.fx0 + 0.5, E + 1], [cx + 0.5, E - gH + 3], [g.fx0 + g.fw - 0.5, E + 1]]);
    const gm = s.upper ?? s.wall;
    tri.each((x, y) => c.set(x, y, gm === 'plank' || gm === 'log' || gm === 'slat' ? ((x - cx) % 4 === 0 ? 'wood.1' : 'wood.2') : gm === 'stone' ? 'stone.2' : 'paper.2'));
    // kingpost + vent
    // gable vent: a small round lattice vent under the apex, a short strut below it (no crossing beams)
    if (gH > 10) {
      const vy = E - Math.round(gH * 0.55);
      c.ellipse(cx + 1, vy, 3.5, 3, 'wood.1');
      c.ellipse(cx + 1, vy, 2.5, 2, (x, y) => ((x + y) % 2 ? 'ink.1' : 'wood.2'));
      c.vline(cx, vy + 3, E, 'wood.1'); c.vline(cx + 1, vy + 3, E, 'wood.0');
    } else { c.vline(cx, E - gH + 4, E, 'wood.1'); c.vline(cx + 1, E - gH + 4, E, 'wood.0'); }
    // rake barge boards
    for (let x = x0; x <= x1; x++) {
      const t = x <= cx ? (x - x0) / (cx - x0) : (x1 - x) / (x1 - cx);
      const y = Math.round(E - t * gH);
      const litSide = x <= cx;
      c.set(x, y, litSide ? 'wood.3' : 'wood.2'); c.set(x, y + 1, 'wood.1'); c.set(x, y + 2, 'ink.0');
      g.roof.set(x, y); g.roof.set(x, y + 1);
    }
    // upturned eave tips + apex finial
    c.set(x0, E - 1, 'wood.3'); c.set(x0, E - 2, 'wood.3'); c.set(x1, E - 1, 'wood.1'); c.set(x1, E - 2, 'wood.1');
    // ridge line up the middle
    for (let y = R; y <= E - gH; y++) { c.set(cx, y, mat === 'thatch' ? 'straw.3' : 'slate.4'.replace('slate', mat === 'slate' ? 'slate' : mat === 'copper' ? 'cedar' : 'wood')); c.set(cx + 1, y, mat === 'thatch' ? 'straw.1' : mat === 'slate' ? 'slate.1' : mat === 'copper' ? 'cedar.1' : 'wood.1'); g.roof.set(cx, y); }
    c.hline(cx - 1, cx + 2, R, mat === 'thatch' ? 'straw.3' : 'wood.3');
    // crossed finial at the apex
    c.set(cx - 1, E - gH - 1, 'wood.3'); c.set(cx + 2, E - gH - 1, 'wood.1'); c.set(cx - 2, E - gH - 2, 'wood.3'); c.set(cx + 3, E - gH - 2, 'wood.1');
  }

  // chimneys
  for (const ch of s.chimneys ?? []) {
    const x = g.tx(ch.x) - 3;
    const footY = style === 'gablefront' ? E - Math.round(roofH * 0.7) : Math.round((R + E) / 2);
    g.smoke.push(chimney(c, x, footY, ch.h ?? 11, ch.mat ?? 'stone', o.winter));
  }
}

// ------------------------------------------------------------------------------------------------- facade

function defaultPosts(s: BuildingSpec, g: Geo, doorX: number | null, doorW: number): number[] {
  if (s.posts) return s.posts.map((t) => g.tx(t) - 1);
  const out: number[] = [];
  for (let t = 1; t < s.size[0]; t++) {
    const x = g.tx(t) - 1;
    if (t % 2) continue;
    if (doorX != null && x > doorX - 6 && x < doorX + doorW + 4) continue;
    out.push(x);
  }
  return out;
}

function draw(c: PixelCanvas, s: BuildingSpec, g: Geo, o: DrawOpts): void {
  const seed = s.seed ?? 1;
  const fx1 = g.fx0 + g.fw - 1;
  s.back?.(c, g, o);
  // footing
  footing(c, g.fx0, g.footTop, g.fw, g.base - g.footTop + 1, seed + 11);
  // door geometry
  const dW = s.door ? s.door.w ?? (s.door.kind === 'double' || s.door.kind === 'barn' ? 28 : 16) : 0;
  const dH = s.door ? s.door.h ?? Math.min(26, (g.footTop - g.groundTop) - 6) : 0;
  const dX = s.door ? g.tx(s.door.tile) + Math.round((T - dW) / 2) + (s.door.offset ?? 0) + (dW > 20 ? Math.round(T / 2) : 0) : null;
  // walls
  const upperMat = s.upper ?? s.wall;
  const posts = defaultPosts(s, g, dX, dW);
  wall(c, g.fx0, g.groundTop, g.fw, g.footTop - g.groundTop, s.wall, { seed, posts, beam: s.wall === 'plaster' ? g.groundTop + 12 : null });
  if (s.storeys === 2) wall(c, g.fx0, g.wallTop, g.fw, g.groundTop - g.wallTop, upperMat, { seed: seed + 3, posts, beam: null });
  if (s.wall !== 'stone' && s.wall !== 'whitestone') cornerPosts(c, g.fx0, fx1, g.groundTop, g.footTop - 1);
  if (s.storeys === 2 && upperMat !== 'stone' && upperMat !== 'whitestone') cornerPosts(c, g.fx0, fx1, g.wallTop, g.groundTop - 1);
  // sill beam on the footing
  if (s.wall !== 'stone') c.hline(g.fx0, fx1, g.footTop - 1, 'wood.1');
  // veranda: plank deck + posts
  if (s.veranda) {
    const [a, b] = s.veranda;
    const vx0 = g.tx(a), vx1 = g.tx(b + 1) - 1;
    c.rect(vx0 - 2, g.footTop - 2, vx1 - vx0 + 5, 3, (x, y) => (y === g.footTop - 2 ? 'wood.4' : x % 5 === 0 ? 'wood.1' : y === g.footTop ? 'wood.1' : 'wood.3'));
  }
  // windows
  for (const wd of s.windows ?? []) {
    const ww = wd.w ?? (wd.kind === 'round' ? 13 : wd.kind === 'slit' ? 5 : 13), wh = wd.h ?? (wd.kind === 'round' ? 13 : wd.kind === 'tall' ? 16 : 10);
    const top = wd.y != null ? wd.y : wd.storey === 1 ? g.wallTop + 7 : g.groundTop + 8;
    const x = g.tx(wd.x) - Math.floor(ww / 2);
    windowAt(c, x, top, ww, wh, wd.kind ?? 'lattice', o.winter);
    if (wd.box && !o.winter) {
      c.rect(x, top + wh + 2, ww, 3, (px, py) => (py === top + wh + 2 ? 'clay.3' : px < x + ww / 2 ? 'clay.2' : 'clay.1'));
      for (let i = 0; i < ww; i += 2) { c.set(x + i, top + wh + 1, i % 4 ? 'leaf.3' : 'leaf.4'); if (i % 6 === 2) c.set(x + i, top + wh, 'blossom.3'); }
    }
  }
  // door
  if (s.door && dX != null) {
    door(c, dX, g.footTop - dH, dW, dH, s.door.kind, { lit: o.lit, cloth: s.door.cloth, crest: s.door.crest });
  }
  s.facade?.(c, g, o);
  // eave shadow band(s)
  eaveShadow(c, g.fx0, fx1, g.wallTop, [[2, -2], [2, -1]]);
  if (s.storeys === 2) eaveShadow(c, g.fx0, fx1, g.groundTop, [[1, -2], [2, -1]]);
  // pent roof between storeys
  if (s.storeys === 2 && s.pent !== false) {
    const py = g.groundTop + 2;
    const pm = new Mask(c.w, c.h).addPolygon([[g.fx0 - 3, py - 1], [g.fx0 - 1, py - 6], [fx1 + 2, py - 6], [fx1 + 4, py - 1]]);
    roofFace(c, pm, s.roof.mat, 'v', 0, g.fx0, py - 2, seed + 7);
    pm.each((x, y) => g.roof.set(x, y));
    const em = eaveEdge(c, g.fx0 - 3, fx1 + 3, py + 1, s.roof.mat, s.roof.mat !== 'thatch');
    em.each((x, y) => g.roof.set(x, y));
  }
  // veranda posts (in front of the wall, under the eave)
  if (s.veranda) {
    const [a, b] = s.veranda;
    for (const px of [g.tx(a) - 2, g.tx(b + 1) - 1]) timberPost(c, px, g.wallTop, g.footTop - 2);
  }
  paintRoof(c, g, s, o);
  // sign
  if (s.sign) {
    const sg = s.sign;
    const sy = (s.storeys === 2 ? g.groundTop + 4 : g.wallTop + 5);
    if (sg.kind === 'hang') hangingSign(c, g.tx(sg.x), sy, sg.symbol, { dir: sg.dir, board: sg.board, ink: sg.ink, w: sg.w });
    else nameBoard(c, g.tx(sg.x) - Math.floor((sg.w ?? 30) / 2), sy - 1, sg.w ?? 30, sg.symbol, sg.ink ?? 'paper.4', sg.board ?? 'wood');
  }
  // eave lanterns
  for (const l of s.lanterns ?? []) {
    const x = g.tx(l.x);
    const hook = (l.storey === 1 ? g.eave : s.storeys === 2 ? g.groundTop + 3 : g.eave) + 1;
    const [lx, ly] = hangLantern(c, x, hook, l.color ?? 'amber', o.lit, l.drop ?? 2);
    g.lights.push({ x: lx, y: ly, color: LANTERN_LIGHT[l.color ?? 'amber'], radius: 48 });
  }
  s.front?.(c, g, o);
  // moss on roof lower courses and footing
  const mossAmt = s.moss ?? 0.25;
  moss(c, g.roof, mossAmt * 0.55, seed + 21, [g.roofTop + Math.round((g.eave - g.roofTop) * 0.45), g.eave - 4]);
  const footM = Mask.rect(c.w, c.h, g.fx0, g.footTop, g.fw, 2);
  moss(c, footM, mossAmt, seed + 22);
}

/** Build the SpriteSources for a spec: `<id>` and `<id>@winter`, each with frames [day, lit]. */
export function building(s: BuildingSpec): SpriteSource[] {
  const g0 = geo(s);
  const make = (winter: boolean): SpriteSource => sheet({
    id: winter ? `${s.id}@winter` : s.id,
    w: g0.w, h: g0.h, frames: 2, anchor: [g0.fx0 + g0.fw / 2, g0.base + 1],
    meta: metaFor(s),
    draw: (c, f) => {
      const g = geo(s);
      const o = { lit: f === 1, winter };
      draw(c, s, g, o);
      if (winter) { snowRoof(c, g.roof, (s.seed ?? 1) + 5); snowCaps(c); }
      if (o.lit) lightGlass(c);
      outline(c, {});
      if (winter) icicles(c, g.roof, (s.seed ?? 1) + 7);
    },
  });
  return [make(false), make(true)];
}

/** Meta for a spec: door tile, light suggestions and smoke points relative to the anchor. */
export function metaFor(s: BuildingSpec): SpriteMeta {
  const g = geo(s);
  // dry-run to collect lights/smoke positions (cheap: one draw)
  const c = new PixelCanvas(g.w, g.h);
  draw(c, s, g, { lit: true, winter: false });
  const ax = g.fx0 + g.fw / 2, ay = g.base + 1;
  const m: SpriteMeta = {
    shadow: 'cast', seasonal: true, footprint: s.size,
    lights: g.lights.map((l) => ({ dx: Math.round(l.x - ax), dy: Math.round(l.y - ay), radius: l.radius, color: l.color, flicker: 0.25 })),
    smoke: g.smoke.map(([x, y]) => [Math.round(x - ax), Math.round(y - ay)]),
    ...(s.meta ?? {}),
  };
  if (s.door) m.door = [s.door.tile + ((s.door.w ?? 0) > 20 || s.door.kind === 'double' || s.door.kind === 'barn' ? 0 : 0), s.size[1] - 1];
  return m;
}

/** A building made of several parts sharing one baseline (main block + wing). Parts are drawn in order. */
export interface CompositeSpec {
  id: string;
  size: [number, number];
  parts: { spec: Omit<BuildingSpec, 'id'>; at: number }[];
  /** Painter over the finished composite (sprite px; `fx0` = footprint left, `base` = last footing row). */
  front?(c: PixelCanvas, g: { fx0: number; base: number; w: number; h: number }, o: DrawOpts): void;
  meta?: SpriteMeta;
}

function compositeLayout(s: CompositeSpec): { w: number; h: number; fx0: number; base: number; geos: Geo[] } {
  const geos = s.parts.map((p) => geo({ ...p.spec, id: s.id }));
  const ovL = Math.max(...geos.map((g, i) => g.ov - s.parts[i].at * T), 0);
  const fx0 = ovL + 1;
  const right = Math.max(...geos.map((g, i) => fx0 + s.parts[i].at * T + g.fw + g.ov + 1), fx0 + s.size[0] * T + 1);
  const hh = Math.max(...geos.map((g) => g.h));
  return { w: right + 1, h: hh, fx0, base: hh - 2, geos };
}

function drawComposite(c: PixelCanvas, s: CompositeSpec, o: DrawOpts, lights: Geo['lights'], smoke: Geo['smoke']): Mask {
  const L = compositeLayout(s);
  const roof = new Mask(c.w, c.h);
  s.parts.forEach((p, i) => {
    const g = geo({ ...p.spec, id: s.id });
    const pc = new PixelCanvas(g.w, g.h);
    draw(pc, { ...p.spec, id: s.id }, g, o);
    const dx = L.fx0 + p.at * T - g.fx0, dy = L.base - g.base;
    c.blit(pc, dx, dy);
    g.roof.each((x, y) => roof.set(x + dx, y + dy));
    for (const l of g.lights) lights.push({ ...l, x: l.x + dx, y: l.y + dy });
    for (const [x, y] of g.smoke) smoke.push([x + dx, y + dy]);
    void i;
  });
  s.front?.(c, { fx0: L.fx0, base: L.base, w: L.w, h: L.h }, o);
  return roof;
}

export function compositeBuilding(s: CompositeSpec): SpriteSource[] {
  const L = compositeLayout(s);
  const lights: Geo['lights'] = [], smoke: Geo['smoke'] = [];
  drawComposite(new PixelCanvas(L.w, L.h), s, { lit: true, winter: false }, lights, smoke);
  const ax = L.fx0 + (s.size[0] * T) / 2, ay = L.base + 1;
  const dp = s.parts.find((p) => p.spec.door);
  const meta: SpriteMeta = {
    shadow: 'cast', seasonal: true, footprint: s.size,
    lights: lights.map((l) => ({ dx: Math.round(l.x - ax), dy: Math.round(l.y - ay), radius: l.radius, color: l.color, flicker: 0.25 })),
    smoke: smoke.map(([x, y]) => [Math.round(x - ax), Math.round(y - ay)]),
    ...(dp ? { door: [dp.at + dp.spec.door!.tile, s.size[1] - 1] } : {}),
    ...(s.meta ?? {}),
  };
  const make = (winter: boolean): SpriteSource => sheet({
    id: winter ? `${s.id}@winter` : s.id, w: L.w, h: L.h, frames: 2, anchor: [ax, ay], meta,
    draw: (c, f) => {
      const o = { lit: f === 1, winter };
      const roof = drawComposite(c, s, o, [], []);
      if (winter) { snowRoof(c, roof, 11); snowCaps(c); }
      if (o.lit) lightGlass(c);
      outline(c, {});
      if (winter) icicles(c, roof, 17);
    },
  });
  return [make(false), make(true)];
}

/** Light spec for ObjectDef.light from the first lantern of a spec (or a fallback over the door). */
export function mainLight(s: BuildingSpec): { radius: number; color: [number, number, number]; dx: number; dy: number; flicker: number } | undefined {
  const m = metaFor(s);
  const l = (m.lights as { dx: number; dy: number; radius: number; color: [number, number, number] }[])[0];
  if (!l) return undefined;
  return { radius: 64, color: l.color, dx: l.dx, dy: l.dy, flicker: 0.25 };
}

export { Mask, PixelCanvas };
