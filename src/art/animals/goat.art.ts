/**
 * `animal.goat` — Ledge Goat: shaggy cream coat, short back-swept horns, a straw-gold eye with a sly bar pupil,
 * chin tuft. 24x24 (kid `animal.goat.baby` 24x24 frame, smaller body, horn buds). Standard layout (_lib.ts).
 * Coats: base Cream (paper), v2 Russet (clay), v3 Slate Pied (stone). Goats are milked (pail), never shorn.
 */
import { Rig, creature, type Pose } from './_lib';
import { drawQuad, type Geo, type QuadSpec } from './_quad';

function goatHead(r: Rig, g: Geo, kid: boolean): void {
  const C = 'paper';
  const k = kid ? 0.82 : 1;
  const { hx, hy, view, sleep, eat, tick } = g;
  if (view === 'side') {
    // ear (behind), sticking out sideways-back; flicks on idle tick
    const ey = Math.round(hy - 0.5);
    r.hl(Math.round(hx - 3), Math.round(hx - 1), ey + (g.p.act === 'idle' && tick ? -1 : 0), 'paper.2');
    r.dot(Math.round(hx - 3), ey + 1 + (g.p.act === 'idle' && tick ? -1 : 0), 'paper.1');
    // skull + muzzle wedge
    const skull = r.ell(hx, hy, 2.4 * k, 2.1 * k);
    const muzzle = r.poly([[hx, hy - 1.2], [hx + 3.6 * k, hy + 0.4], [hx + 3.4 * k, hy + 2.2 * k], [hx, hy + 2]]);
    r.blob(skull.union(muzzle), C, { from: 1, to: 4 });
    // nose + mouth
    r.dot(Math.round(hx + 3.2 * k), Math.round(hy + 0.6), 'stone.1');
    r.dot(Math.round(hx + 2.4 * k), Math.round(hy + 1.8 * k), 'paper.1');
    // horns: short, swept back
    if (!kid) {
      r.dots([[Math.round(hx - 0.4), Math.round(hy - 2.6)], [Math.round(hx - 1.4), Math.round(hy - 3.4)], [Math.round(hx - 2.4), Math.round(hy - 3.6)]], 'stone.3');
      r.dots([[Math.round(hx + 0.6), Math.round(hy - 2.6)], [Math.round(hx - 0.4), Math.round(hy - 3.4)]], 'stone.4');
    } else r.dot(Math.round(hx), Math.round(hy - 2.4), 'stone.3');
    // eye: straw-gold with a bar pupil (closed when sleeping / eating)
    const ex = Math.round(hx + 0.4), eyY = Math.round(hy - 0.6);
    if (sleep || eat) r.hl(ex, ex + 1, eyY, 'paper.1');
    else { r.dot(ex, eyY, 'straw.3'); r.dot(ex + 1, eyY, 'ink.0'); }
    // beard tuft
    if (!kid) r.dots([[Math.round(hx + 1.6), Math.round(hy + 2.6)], [Math.round(hx + 1.6), Math.round(hy + 3.4)], [Math.round(hx + 2.4), Math.round(hy + 2.6)]], 'paper.3');
    return;
  }
  const front = view === 'front';
  const x = hx, y = hy;
  // ears out to the sides
  const fl = g.p.act === 'idle' && tick ? -1 : 0;
  r.hl(Math.round(x - 4 * k), Math.round(x - 2.6 * k), Math.round(y - 1) + fl, 'paper.2');
  r.hl(Math.round(x + 2.6 * k) - 1, Math.round(x + 4 * k) - 1, Math.round(y - 1), 'paper.2');
  const face = r.ell(x, y, 2.5 * k, 2.6 * k).union(r.ell(x, y + 1.6 * k, 1.8 * k, 2 * k));
  r.blob(face, C, { from: 1, to: 4 });
  if (!kid) {
    r.dots([[Math.round(x - 2), Math.round(y - 3)], [Math.round(x - 2), Math.round(y - 4)], [Math.round(x + 1), Math.round(y - 3)], [Math.round(x + 1), Math.round(y - 4)]], 'stone.3');
    r.dots([[Math.round(x - 3), Math.round(y - 4)], [Math.round(x + 2), Math.round(y - 4)]], 'stone.2');
  } else r.dots([[Math.round(x - 2), Math.round(y - 3)], [Math.round(x + 1), Math.round(y - 3)]], 'stone.3');
  if (!front) return;
  const ey = Math.round(y - 0.4);
  if (sleep) r.dots([[Math.round(x - 2), ey], [Math.round(x + 1), ey]], 'paper.1');
  else {
    // mischievous: one eye a touch lower ("the look")
    r.dot(Math.round(x - 2), ey, 'straw.3'); r.dot(Math.round(x + 1), ey + (g.p.act === 'idle' && tick ? 0 : 0), 'straw.3');
    r.dot(Math.round(x - 2), ey + 1, 'ink.1'); r.dot(Math.round(x + 1), ey + 1, 'ink.1');
  }
  r.dots([[Math.round(x - 1), Math.round(y + 2.4 * k)], [Math.round(x), Math.round(y + 2.4 * k)]], 'stone.1'); // nostrils
  if (!kid) r.dots([[Math.round(x - 1), Math.round(y + 4)], [Math.round(x), Math.round(y + 4)], [Math.round(x), Math.round(y + 5)]], 'paper.3');
}

function goatTail(r: Rig, g: Geo): void {
  const up = g.p.act === 'happy' || (g.p.act === 'idle' && g.tick) ? 1 : 0;
  if (g.view === 'side') r.dots([[Math.round(g.bx - g.brx), Math.round(g.by - g.bry + 1 - up)], [Math.round(g.bx - g.brx) - 1, Math.round(g.by - g.bry - up)]], 'paper.3');
  else if (g.view === 'back') r.dots([[Math.round(g.bx) - 1, Math.round(g.by - g.bry + 1 - up)], [Math.round(g.bx) - 1, Math.round(g.by - g.bry + 2 - up)]], 'paper.4');
}

const spec = (kid: boolean): QuadSpec => ({
  coat: 'paper', coatFrom: 1, coatTo: 4, shaggy: !kid, shagSeed: 11,
  len: kid ? 4.4 : 6.4, depth: kid ? 2.6 : 3.5, width: kid ? 3.4 : 4.8, bodyX: kid ? 10.5 : 10,
  legLen: kid ? 5 : 6, legW: kid ? 1 : 2, legInk: ['paper.3', 'paper.1'], hoof: 'stone.1',
  headDX: kid ? 5.4 : 7.6, headDY: kid ? -3.6 : -4.8, neckR: kid ? 1.4 : 1.8, frontHeadDY: kid ? -3.2 : -4.4, hop: 3,
  head: (r, g) => goatHead(r, g, kid), tail: goatTail,
});

const draw = (kid: boolean) => (r: Rig, p: Pose): void => { drawQuad(r, p, spec(kid)); };

export default [
  ...creature({ id: 'animal.goat', w: 24, h: 24, draw: draw(false), coats: { v2: { paper: 'clay' }, v3: { paper: 'stone' } } }),
  ...creature({ id: 'animal.goat.baby', w: 24, h: 24, draw: draw(true) }),
];
