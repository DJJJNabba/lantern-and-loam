/**
 * `wild.yak_butter` — Butter, Fen's pack-yak: shaggy straw-cream coat, clay-red saddle blanket, pack frame with
 * bundles, a pot and a little bell; up-curving pale horns, a hump at the shoulders. 32x32, standard layout (_lib.ts):
 * idle.<dir>, walk.<dir> (6 fps, a slow plod), eat, sleep, happy. Also `wild.yak` (plain, no tack) for wild herds.
 */
import { contactLine } from '@/art/kit';
import { Rig, creature, type Pose } from '../animals/_lib';
import { coatFill, drawQuad, type Geo, type QuadSpec } from '../animals/_quad';

const Y = 'paper';

function yakHead(r: Rig, g: Geo): void {
  const { hx, hy, view, sleep, tick } = g;
  const flick = g.p.act === 'idle' && tick ? -1 : 0;
  const shag = { coat: Y, coatFrom: 1, coatTo: 4, shaggy: true, shagSeed: 13 } as QuadSpec;
  if (view === 'side') {
    r.blob(r.ell(hx - 2.4, hy - 0.4 + flick, 1.6, 0.9), Y, { from: 1, to: 3 });
    const skull = r.ell(hx, hy, 3, 2.8).union(r.ell(hx + 2.2, hy + 1.6, 2, 1.9));
    coatFill(r, shag, skull, 0.12);
    contactLine(r.c, skull, g.body, -2);
    r.blob(r.ell(hx + 3.2, hy + 2, 1.3, 1.2), 'stone', { from: 1, to: 3 }); // dark muzzle
    r.dot(Math.round(hx + 4), Math.round(hy + 1.6), 'ink.1');
    // horn: up and forward, pale with dark tip
    const x0 = Math.round(hx - 1.5), y0 = Math.round(hy - 2.4);
    r.dots([[x0, y0], [x0 + 1, y0 - 1], [x0 + 1, y0 - 2], [x0 + 2, y0 - 3]], 'stone.4');
    r.dots([[x0 + 1, y0], [x0 + 2, y0 - 1]], 'stone.2');
    r.dot(x0 + 2, y0 - 4, 'wood.1');
    // forelock + eye
    r.vl(Math.round(hx - 0.6), Math.round(hy - 2.4), Math.round(hy), `${Y}.4`);
    r.vl(Math.round(hx + 0.4), Math.round(hy - 2.2), Math.round(hy - 0.4), `${Y}.3`);
    if (sleep) r.hl(Math.round(hx + 1), Math.round(hx + 2), Math.round(hy), 'ink.1');
    else { r.dot(Math.round(hx + 1), Math.round(hy - 0.2), 'ink.0'); r.dot(Math.round(hx + 2), Math.round(hy - 0.2), `${Y}.1`); }
    return;
  }
  const front = view === 'front';
  r.blob(r.ell(hx - 4, hy - 0.4 + flick, 1.6, 1), Y, { from: 1, to: 3 });
  r.blob(r.ell(hx + 3, hy - 0.4, 1.6, 1), Y, { from: 1, to: 3 });
  const y0 = Math.round(hy - 2.4);
  for (const sgn of [-1, 1]) {
    const px = (d: number): number => Math.round(hx - 0.5 + sgn * (d + 0.5));
    r.dots([[px(2), y0], [px(3), y0 - 1], [px(4), y0 - 2], [px(4), y0 - 3]], 'stone.4');
    r.dots([[px(3), y0], [px(4), y0 - 1]], 'stone.2');
    r.dot(px(3), y0 - 4, 'wood.1');
  }
  const face = r.ell(hx, hy, 3.1, 2.9).union(r.ell(hx, hy + 2, 2.4, 2.2));
  coatFill(r, shag, face, 0.12);
  if (front) contactLine(r.c, face, g.body, -2);
  if (!front) return;
  r.blob(r.ell(hx, hy + 3.2, 2.2, 1.4), 'stone', { from: 1, to: 3 });
  r.dots([[Math.round(hx - 1.4), Math.round(hy + 3.2)], [Math.round(hx + 0.4), Math.round(hy + 3.2)]], 'ink.1');
  const ey = Math.round(hy - 0.4);
  if (sleep) r.dots([[Math.round(hx - 2), ey], [Math.round(hx + 1), ey]], `${Y}.1`);
  else r.dots([[Math.round(hx - 2), ey], [Math.round(hx + 1), ey]], 'ink.0');
  for (let x = Math.round(hx - 2); x <= Math.round(hx + 1); x++) r.dot(x, ey - 2, x % 2 ? `${Y}.4` : `${Y}.3`); // forelock
}

function hangHair(r: Rig, g: Geo): void {
  for (let x = 0; x < r.w; x++) {
    let yb = -1;
    for (let y = r.h - 1; y >= 0; y--) if (g.body.has(r.PX(x), y)) { yb = y; break; }
    if (yb < 0) continue;
    const h = Math.sin(x * 9.7 + 1.3) * 999;
    const l = h - Math.floor(h) < 0.5 ? 3 : 2;
    for (let j = 1; j <= l; j++) r.dot(x, yb + j, j === l ? 'straw.1' : 'straw.2');
  }
}

function tack(r: Rig, g: Geo): void {
  if (g.sleep && g.view !== 'side') return;
  const { bx, by, brx, bry, view } = g;
  if (view === 'side') {
    // saddle blanket: clay with a straw border, hanging below the pack
    const bl = r.poly([[bx - brx * 0.45, by - bry * 0.8], [bx + brx * 0.4, by - bry * 0.8], [bx + brx * 0.45, by + bry * 0.45], [bx - brx * 0.5, by + bry * 0.45]]).intersect(g.body.grow(1));
    r.blob(bl, 'clay', { from: 0, to: 3, flat: 0.6 });
    const b = bl.bounds();
    if (b) { r.c.hline(b.x, b.x + b.w - 1, b.y + b.h - 1, 'straw.3'); for (let x = b.x + 1; x < b.x + b.w; x += 3) r.c.set(x, b.y + b.h - 2, 'straw.2'); }
    // pack frame + bundles on top
    const top = Math.round(by - bry - 1);
    r.blob(r.ell(bx - 2.5, top - 0.5, 3, 2.2), 'cloth', { from: 1, to: 4 });
    r.blob(r.ell(bx + 2.2, top - 1, 2.6, 2.6), 'indigo', { from: 1, to: 4 });
    r.hl(Math.round(bx - 5), Math.round(bx + 4), top + 1, 'wood.2');
    r.vl(Math.round(bx - 0.2), top - 3, top + 1, 'wood.1'); // rope
    r.blob(r.ell(bx + 5.2, top + 2.6, 1.4, 1.4), 'clay', { from: 0, to: 3 }); // a pot on the side
    r.dot(Math.round(bx + 4.4), top + 1, 'ink.1');
    // bell under the throat
    if (!g.sleep) r.dots([[Math.round(g.hx - 1.4), Math.round(g.hy + 3.4)], [Math.round(g.hx - 1.4), Math.round(g.hy + 4.2)]], 'straw.3');
    return;
  }
  const top = Math.round(by - bry + 0.5);
  r.blob(r.ell(bx - 0.5, by - bry * 0.1, brx * 0.95, bry * 0.55).intersect(g.body), 'clay', { from: 0, to: 3 });
  r.blob(r.ell(bx - 3, top, 2.4, 2), 'cloth', { from: 1, to: 4 });
  r.blob(r.ell(bx + 2.4, top - 0.4, 2.4, 2.2), 'indigo', { from: 1, to: 4 });
  r.hl(Math.round(bx - 5), Math.round(bx + 4), top + 2, 'wood.2');
}

function yakTail(r: Rig, g: Geo): void {
  const sw = g.p.act === 'walk' ? g.p.f % 2 : g.p.act === 'idle' ? g.tick : 0;
  if (g.view === 'side') {
    const x = Math.round(g.bx - g.brx) + 1, y = Math.round(g.by - g.bry * 0.3);
    for (let j = 0; j < 6; j++) r.dots([[x - 1 - (j > 3 ? sw : 0), y + j], [x - (j > 3 ? sw : 0), y + j]], j > 3 ? `${Y}.4` : `${Y}.2`);
  } else if (g.view === 'back') {
    const x = Math.round(g.bx) - 1, y = Math.round(g.by);
    for (let j = 0; j < 6; j++) r.dots([[x + (j > 3 ? sw : 0), y + j], [x + 1 + (j > 3 ? sw : 0), y + j]], j > 3 ? `${Y}.4` : `${Y}.2`);
  }
}

const spec = (packed: boolean): QuadSpec => ({
  coat: Y, coatFrom: 1, coatTo: 4, shaggy: true, shagSeed: 8,
  len: 9.4, depth: 5.2, width: 7, bodyX: 12, legLen: 5, legW: 3, legInk: [`${Y}.3`, `${Y}.2`], hoof: 'ink.1',
  headDX: 11.6, headDY: 0.4, neckR: 3.2, frontHeadDY: -1.6, hop: 2,
  head: yakHead, tail: yakTail,
  deco: (r, g) => { if (!g.sleep) hangHair(r, g); if (packed) tack(r, g); },
});

export default [
  ...creature({ id: 'wild.yak_butter', w: 32, h: 32, timing: { walk: 6 }, draw: (r: Rig, p: Pose) => { drawQuad(r, p, spec(true)); } }),
  ...creature({ id: 'wild.yak', w: 32, h: 32, timing: { walk: 6 }, draw: (r: Rig, p: Pose) => { drawQuad(r, p, spec(false)); }, coats: { v2: { paper: 'earth' } } }),
];
