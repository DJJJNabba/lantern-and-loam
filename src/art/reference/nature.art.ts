/**
 * GOLDEN REFERENCE — nature: mature cedar, deciduous tree (4 seasons), tea bush, mossy rock.
 * Trees: bottom-centre anchor, trunk footprint ~1 tile, layered clustered canopies lit from the upper-left,
 * coloured outline (darkest step of the local ramp). Cast shadows are NOT baked (the renderer projects them).
 */
import { Mask, PixelCanvas, canopy, hash3, leafCluster, lightValue, outline, rng, shadeCylinder, sprite } from '@/art/kit';

// ---------------------------------------------------------------------------------------------- shared parts

/** Trunk with root flare and bark streaks. (cx = centre x, top..base = y range). */
function trunk(c: PixelCanvas, cx: number, top: number, base: number, w: number): void {
  const x0 = Math.round(cx - w / 2);
  shadeCylinder(c, x0, top, w, base - top, { ramp: 'wood', from: 0, to: 3, ambient: 0.15 });
  // bark: vertical dark streaks on the shaded half, a lit streak on the left
  for (let y = top; y < base; y++) {
    if (hash3(1, y, 3) < 0.55) c.set(x0 + Math.floor(w * 0.6) + (y % 3 === 0 ? 1 : 0), y, 'wood.0');
    if (hash3(2, y, 3) < 0.3) c.set(x0 + 1, y, 'wood.3');
  }
  // root flare: two little roots spreading over the ground
  c.set(x0 - 1, base - 1, 'wood.2'); c.set(x0 - 2, base - 1, 'wood.1'); c.set(x0 - 1, base - 2, 'wood.2');
  c.set(x0 + w, base - 1, 'wood.1'); c.set(x0 + w + 1, base - 1, 'wood.0'); c.set(x0 + w, base - 2, 'wood.1');
}

// ---------------------------------------------------------------------------------------------- cedar

/**
 * Mature highland cedar: a tall, slightly irregular cone of drooping tiers. Every tier is a row of stretched frond
 * clumps whose tips droop; upper tiers hang over lower ones. Each clump's light level comes from the whole cone.
 */
function drawCedar(c: PixelCanvas): void {
  const W = c.w, H = c.h, cx = W / 2;
  trunk(c, cx, H - 16, H - 1, 6);
  const R = rng('cedar-tiers');
  const tiers = 7, topY = 8, botY = H - 20;
  const cone = new Mask(W, H);
  cone.addPolygon([[cx, topY - 4], [cx + W / 2 - 6, botY + 2], [cx - W / 2 + 6, botY + 2]]);
  c.paintMask(cone.shrink(3), 'cedar.0');
  for (let t = tiers - 1; t >= 0; t--) {
    const k = Math.pow(t / (tiers - 1), 0.92);
    const ty = topY + (botY - topY) * k;
    const hw = 3 + k * (W / 2 - 9) + R.range(-1, 1);
    const clumps: [number, number, number][] = [];
    const step = 4.2;
    for (let x = -hw; x <= hw + 0.01; x += step) {
      const f = Math.abs(x) / Math.max(1, hw);
      clumps.push([cx + x + R.range(-0.8, 0.8), ty + f * f * 4 + R.range(-0.6, 0.6), 2.6 + k * 1.3 + (1 - f) * 1.2]);
    }
    clumps.sort((a, b2) => Math.abs(b2[0] - cx) - Math.abs(a[0] - cx));
    for (const [x, y, r] of clumps) {
      const u = (x - cx) / (W / 2), v = (y - (topY + botY) / 2) / ((botY - topY) / 2);
      const g = lightValue([u * 1.1, v * 0.5 - 0.15, 0.8], { ambient: 0.05 });
      const level = 0.18 + g * 0.72 - k * 0.1 + R.range(-0.05, 0.05);
      leafCluster(c, x, y, r, { ramp: 'cedar', level, stretch: 1.5, seed: R.int(0, 1e6), lit: 0.2 });
    }
  }
  // spire
  const sx = Math.floor(cx);
  c.set(sx, topY - 5, 'cedar.2'); c.set(sx, topY - 4, 'cedar.3'); c.set(sx, topY - 3, 'cedar.3'); c.set(sx - 1, topY - 2, 'cedar.3');
  c.set(sx, topY - 2, 'cedar.2'); c.set(sx + 1, topY - 2, 'cedar.1');
  outline(c, {});
}

// ---------------------------------------------------------------------------------------------- deciduous

/** Canopy silhouette of the broadleaf tree: a union of lobes (big cloud form, not a circle). */
function broadleafShape(W: number, H: number): Mask {
  const cx = W / 2;
  return new Mask(W, H)
    .addEllipse(cx, 38, 26, 21)
    .addEllipse(cx - 16, 46, 13, 11)
    .addEllipse(cx + 16, 45, 13, 11)
    .addEllipse(cx - 5, 23, 15, 12)
    .addEllipse(cx + 9, 27, 13, 11)
    .addEllipse(cx + 1, 52, 17, 9);
}

function drawBroadleaf(c: PixelCanvas): void {
  const W = c.w, H = c.h, cx = W / 2;
  trunk(c, cx, H - 22, H - 1, 7);
  const shape = broadleafShape(W, H);
  c.paintMask(shape.shrink(2), 'leaf.0');
  canopy(c, shape, { ramp: 'leaf', clump: 6.2, spacing: 1.08, seed: 17 });
  outline(c, {});
}

function drawBroadleafSpring(c: PixelCanvas): void {
  drawBroadleaf(c);
  // sparse blossom sprigs on the lit upper half (each a 3-4 px cluster, not single specks)
  const R = rng('spring-blossom');
  const inner = c.mask().shrink(2);
  for (let i = 0; i < 26; i++) {
    const x = R.int(8, c.w - 9), y = R.int(8, 44);
    if (!inner.has(x, y) || !inner.has(x + 1, y + 1) || (x > c.w * 0.6 && R.chance(0.5))) continue;
    c.set(x, y, 'blossom.4'); c.set(x + 1, y, 'blossom.3'); c.set(x, y + 1, 'blossom.3'); c.set(x + 1, y + 1, 'blossom.1');
    if (R.chance(0.5)) c.set(x - 1, y, 'blossom.5');
  }
}

/** Winter: bare crown — thick limbs forking into finer twigs (the same silhouette as the summer canopy), snow
 * lying on the upper side of the big limbs and in the fork. */
function drawBroadleafWinter(c: PixelCanvas): void {
  const W = c.w, H = c.h, cx = W / 2;
  trunk(c, cx, H - 22, H - 1, 7);
  const R = rng('winter-crown-5');
  const bounds = broadleafShape(W, H).shrink(3);
  const limb = (x: number, y: number, ang: number, len: number, th: number, depth: number): void => {
    let x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
    // keep twigs inside the canopy silhouette so the winter tree has the same footprint
    for (let k = 0; k < 6 && !bounds.has(Math.round(x2), Math.round(y2)); k++) { x2 = (x2 + x) / 2 + (x2 - x) * 0.25; y2 = (y2 + y) / 2 + (y2 - y) * 0.25; }
    for (let k = 0; k < th; k++) c.line(x + k - (th >> 1), y, x2 + k - (th >> 1), y2, th === 1 ? 'wood.1' : k === th - 1 ? 'wood.0' : k === 0 ? 'wood.3' : 'wood.2');
    if (th >= 2 && Math.sin(ang) < -0.3) {
      for (let t = 0.1; t < 0.55; t += 0.07) c.set(Math.round(x + (x2 - x) * t - (th >> 1)), Math.round(y + (y2 - y) * t) - 1, t < 0.3 ? 'snow.2' : 'snow.1');
    }
    if (depth >= 3) return;
    const kids = 2;
    for (let i = 0; i < kids; i++) {
      const spread = (i - (kids - 1) / 2) * (depth === 2 ? 0.45 : 0.6);
      limb(x2, y2, ang + spread + R.range(-0.12, 0.12), len * R.range(0.6, 0.74), Math.max(1, th - 1), depth + 1);
    }
  };
  limb(cx - 1, H - 21, -Math.PI / 2 - 0.6, 14, 3, 0);
  limb(cx + 1, H - 21, -Math.PI / 2 + 0.56, 13, 3, 0);
  limb(cx, H - 22, -Math.PI / 2 - 0.04, 16, 3, 0);
  // snow cushion in the main fork
  for (const [x, col] of [[cx - 2, 'snow.1'], [cx - 1, 'snow.2'], [cx, 'snow.3'], [cx + 1, 'snow.2']] as const) c.set(x, H - 23, col);
  // outline only the trunk and big limbs: outlining 1 px twigs would turn the crown into dark blobs
  outline(c, { color: 'wood.0', mask: Mask.rect(W, H, 0, H - 30, W, 30) });
}

// ---------------------------------------------------------------------------------------------- tea bush, rock

/** Clipped tea bush: a low dome of small glossy leaf clumps with pale fresh shoots on top. */
function drawTeaBush(c: PixelCanvas): void {
  const W = c.w, H = c.h;
  const shape = new Mask(W, H).addEllipse(W / 2, H - 8, W / 2 - 1, 7).addEllipse(W / 2 - 4, H - 11, 7, 6).addEllipse(W / 2 + 5, H - 10, 6, 6);
  c.paintMask(shape.shrink(1), 'tea.0');
  canopy(c, shape, { ramp: 'tea', steps: [0, 1, 2, 3, 4], clump: 3.6, spacing: 1.0, seed: 4, bias: -0.05 });
  // fresh shoots: pale 2-px tips standing on the top surface (the bit you pick)
  const R = rng('tea-shoots');
  const m = c.mask();
  for (let i = 0; i < 7; i++) {
    const x = R.int(3, W - 5);
    let y = 0;
    while (y < H && !m.has(x, y)) y++;
    if (y >= H - 7) continue;
    c.set(x, y, 'tea.4'); c.set(x, y - 1, 'tea.5');
  }
  // contact shade at the base
  for (let x = 0; x < W; x++) { if (c.get(x, H - 2)) c.set(x, H - 2, 'tea.1'); if (c.get(x, H - 1)) c.set(x, H - 1, 'tea.0'); }
  outline(c, {});
}

/**
 * Mossy boulder in ¾ view: an angular silhouette, a lit TOP face and a darker SOUTH face (not pillow shading),
 * a facet crack, a thick cushion of moss on the top face that creeps down the crack, a dark foot.
 */
function drawMossyRock(c: PixelCanvas): void {
  const W = c.w, H = c.h;
  const shape = new Mask(W, H).addPolygon([[1.5, H - 2], [1, H - 7], [4, H - 11], [9, H - 14], [15, H - 14.5], [20, H - 12], [W - 1, H - 7], [W - 1.5, H - 3], [W - 4, H - 1], [4, H - 1]]);
  const top: number[] = [];
  for (let x = 0; x < W; x++) { let y = 0; while (y < H && !shape.has(x, y)) y++; top[x] = y; }
  const faceY = (x: number): number => top[x] + Math.max(2, Math.floor((H - 1 - top[x]) * 0.5));
  shape.each((x, y) => {
    const u = x / W;
    let s: number;
    if (y < faceY(x)) s = u < 0.4 ? 4 : u < 0.75 ? 3 : 2; // top face, lit from the left
    else s = u < 0.25 ? 2 : u < 0.8 ? 1 : 0; // south face
    if (y >= H - 2) s = Math.max(0, s - 1);
    c.set(x, y, `stone.${s}`);
  });
  // lit edge where the top face turns down into the south face
  for (let x = 1; x < W - 3; x++) { const y = faceY(x); if (shape.has(x, y - 1)) c.set(x, y - 1, x < W * 0.45 ? 'stone.5' : 'stone.4'); }
  // facet crack down the south face
  c.line(14, faceY(14), 15, H - 4, 'stone.0');
  c.set(16, H - 3, 'stone.0');
  // moss cushion: thick on the top face, lighter rim on its upper edge, creeping into the crack
  shape.each((x, y) => {
    const d = y - top[x];
    const depth = 2 + Math.floor(hash3(x, 0, 2) * 2) + (x > 7 && x < 18 ? 1 : 0);
    if (d < depth && x > 2 && x < W - 3) c.set(x, y, d === 0 ? (x < W * 0.55 ? 'moss.5' : 'moss.4') : d === depth - 1 ? 'moss.2' : x < W * 0.55 ? 'moss.4' : 'moss.3');
  });
  for (let y = faceY(14); y < faceY(14) + 3; y++) c.set(15, y, 'moss.2');
  c.set(6, faceY(6), 'moss.2'); c.set(6, faceY(6) + 1, 'moss.1');
  outline(c, {});
}

export default [
  sprite({ id: 'ref.tree.cedar', w: 48, h: 84, meta: { sway: 1.2, shadow: 'cast' }, draw: drawCedar }),
  sprite({ id: 'ref.tree.deciduous', w: 64, h: 80, meta: { seasonal: true, sway: 1.6, shadow: 'cast' }, draw: drawBroadleaf }),
  sprite({ id: 'ref.tree.deciduous@spring', w: 64, h: 80, meta: { seasonal: true, sway: 1.6, shadow: 'cast' }, draw: drawBroadleafSpring }),
  sprite({ id: 'ref.tree.deciduous@winter', w: 64, h: 80, meta: { seasonal: true, sway: 0.6, shadow: 'cast' }, draw: drawBroadleafWinter }),
  sprite({ id: 'ref.bush.tea', w: 24, h: 20, meta: { seasonal: true, sway: 0.4, shadow: 'blob' }, draw: drawTeaBush }),
  sprite({ id: 'ref.rock.mossy', w: 24, h: 18, meta: { shadow: 'blob' }, draw: drawMossyRock }),
];
