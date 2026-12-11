/**
 * `animal.angora_rabbit` — a cloud of wool with ears. 16x16, standard layout (_lib.ts). Walk = a soft hop cycle.
 * Product state: `animal.angora_rabbit[.v2|.v3].shorn` (sleek, after shearing; wool regrows → woolly sheet again).
 * Coats: base Cream (paper), v2 Mist Grey (stone), v3 Cinnamon (wood). Baby: `animal.angora_rabbit.baby`.
 */
import type { Mask } from '@/art/kit';
import { Rig, creature, fluff, type Pose } from './_lib';

const W = 'paper';

/** Notched, wispy silhouette: grow a few tufts on the outer edge of a fluff mask. */
function wisps(r: Rig, m: Mask, seed: number): Mask {
  const out = m.clone();
  m.edge().each((x, y) => {
    const h = Math.sin(x * 91.3 + y * 17.1 + seed) * 9999;
    if (h - Math.floor(h) < 0.22 && y < r.h - 2 && x > 0 && x < r.w - 1) {
      const dx = x < r.w / 2 ? -1 : 1;
      if (!m.has(x + dx, y)) out.set(x + dx, y);
    }
  });
  return out;
}

function rabbit(r: Rig, p: Pose, wool: number, baby = false): void {
  const k = baby ? 0.68 : 1;
  const sleep = p.act === 'sleep';
  // hop cycle for walk: crouch, push (up 2), float (up 1), land
  const hopY = p.act === 'walk' ? [0, -2, -1, 0][p.f] : p.act === 'happy' ? [1, -3, -4, -1][p.f] : 0;
  const stretch = p.act === 'walk' && (p.f === 1 || p.f === 2) ? 0.6 : 0;
  const squash = (p.act === 'walk' && p.f === 0) || (p.act === 'happy' && p.f === 0) ? 0.5 : 0;
  r.oy = hopY;
  const fur = (m: Mask, seed: number, bias = 0): void => {
    if (wool > 0.5) fluff(r.c, wisps(r, m, seed), W, { from: 1, to: 4, seed, density: 0.7, bias });
    else r.blob(m, W, { from: 1, to: 4, bias });
  };
  const B = (wool > 0.5 ? 1 : 0.82) * k;
  const breath = (p.act === 'idle' || sleep) && p.f === 1 ? 0.3 : 0;
  if (p.dir === 'right' || p.dir === 'left') {
    const eat = p.act === 'eat';
    const by = 15 - 3.8 * B + squash * 0.6 - (baby ? 0 : 0.3);
    const body = r.ell(7.2 - stretch * 0.3, by, 4.9 * B + stretch + breath * 0.5, 3.8 * B - squash * 0.5 + breath + (sleep ? -0.3 : 0));
    // ears behind the head (drawn first) unless sleeping (laid back on the body)
    const hx = (eat ? 11.6 : 10.8) * (baby ? 0.95 : 1) + (baby ? 0.4 : 0) + stretch;
    const hy = (eat ? by + 1.6 : by - 2.6 * B) + (sleep ? 1.2 : 0) + (eat && p.f % 2 ? 0.4 : 0);
    const earLen = baby ? 3 : 4.6;
    const flick = p.act === 'idle' && p.f === 1 ? 0.8 : 0;
    const ears = (): void => {
      if (sleep) {
        r.blob(r.poly([[hx - 1, hy - 1.4], [hx - 5.5, hy - 1.6], [hx - 5.5, hy - 0.4], [hx - 1, hy]]), W, { from: 1, to: 3 });
        return;
      }
      const back = eat ? 2.2 : 0.8;
      for (const [ex, lean] of [[hx - 1.2, -back - flick], [hx + 0.2, -back + 0.6]] as Array<[number, number]>) {
        const top: [number, number] = [ex + lean, hy - 1.5 - earLen];
        r.blob(r.poly([[ex - 0.9, hy - 1.2], [top[0] - 0.9, top[1] + 0.6], [top[0], top[1] - 0.3], [top[0] + 0.9, top[1] + 0.6], [ex + 1, hy - 1.2]]), W, { from: 1, to: 4 });
      }
      // pink inner ear on the near ear
      const ix = hx + 0.2 - back + 0.6;
      r.vl(Math.round(ix - 0.4), Math.round(hy - earLen + 0.2), Math.round(hy - 2.2), 'blossom.3');
    };
    ears();
    fur(body, 3, 0);
    if (wool < 0.5) r.dots([[3, Math.round(by) - 2], [4, Math.round(by) - 3]], 'paper.4'); // a tuft left after shearing
    // tail puff
    r.blob(r.ell(2.6 + (B < 0.8 ? 1.2 : 0) - stretch, by - 0.6, 1.4, 1.3), W, { from: 2, to: 4 });
    const head = r.ell(hx, hy, 2.9 * (baby ? 0.85 : 1) * (wool > 0.5 ? 1 : 0.85), 2.6 * (baby ? 0.85 : 1));
    fur(head, 7, 0.08);
    const ex = Math.round(hx + 0.4), ey = Math.round(hy - 0.6);
    if (sleep) r.hl(ex, ex + 1, ey + 1, 'ink.1');
    else { r.dot(ex, ey, 'ink.0'); r.dot(ex + 1, ey, 'ink.0'); r.dot(ex, ey - 1, 'ink.1'); }
    // nose (twitches while eating)
    const nx = Math.round(hx + 2.4) + (eat && p.f % 2 ? 0 : 0);
    r.dot(nx, ey + 1 + (eat && p.f % 2 ? 1 : 0), 'blossom.2');
    // front paws (only when standing)
    if (!sleep && !baby) r.dots([[Math.round(hx - 1), 15 + hopY - r.oy - (p.act === 'walk' && p.f === 1 ? 1 : 0)]], 'paper.2');
    return;
  }
  const up = p.dir === 'up';
  const by = 15 - 3.9 * B + squash * 0.6;
  const body = r.ell(8, by, 4.9 * B + squash * 0.6 + breath * 0.4, 3.8 * B - squash * 0.5 + breath * 0.4);
  const hy = by - 3.4 * B;
  const earLen = baby ? 3 : 4.6;
  const flick = p.act === 'idle' && p.f === 1 ? 1 : 0;
  const ear = (x: number, lean: number): void => {
    r.blob(r.poly([[x - 1, hy - 1], [x - 1 + lean, hy - 1 - earLen], [x + lean, hy - 1.5 - earLen], [x + 1 + lean, hy - 1 - earLen], [x + 1, hy - 1]]), W, { from: 1, to: 4 });
  };
  const happyFlop = p.act === 'happy' && p.f >= 1 ? 1.5 : 0;
  ear(5.6, -0.6 - happyFlop);
  ear(10.4, 0.6 + happyFlop - flick * 0.0 + (p.act === 'idle' && p.f === 1 ? 0.8 : 0));
  if (!up) {
    r.vl(5, Math.round(hy - earLen + 0.5), Math.round(hy - 2), 'blossom.3');
    r.vl(11, Math.round(hy - earLen + 0.5), Math.round(hy - 2), 'blossom.3');
  }
  if (up) fur(r.ell(8, hy + 0.4, 2.9 * (baby ? 0.85 : 1), 2.4), 7, 0.05);
  fur(body, 3, 0);
  if (up) { r.blob(r.ell(8, by + 1.4 * B, 1.5, 1.2), W, { from: 3, to: 4 }); return; }
  const head = r.ell(8, hy + 0.8, 3.1 * (baby ? 0.85 : 1) * (wool > 0.5 ? 1 : 0.85), 2.6 * (baby ? 0.85 : 1));
  fur(head, 7, 0.08);
  const ey = Math.round(hy + 0.6);
  if (sleep) { r.dots([[6, ey], [10, ey]], 'ink.1'); }
  else { r.dots([[6, ey], [10, ey]], 'ink.0'); r.dots([[6, ey - 1], [10, ey - 1]], 'ink.1'); }
  r.dot(8, ey + 1, 'blossom.2');
  if (wool < 0.5) r.dots([[8, ey - 2], [7, ey - 2]], 'paper.4');
}

const COATS = { v2: { paper: 'stone' }, v3: { paper: 'wood' } };
const TIMING = { walk: 8, happy: 8 };

export default [
  ...creature({ id: 'animal.angora_rabbit', w: 16, h: 16, timing: TIMING, coats: COATS, draw: (r, p) => rabbit(r, p, 1) }),
  ...creature({ id: 'animal.angora_rabbit', suffix: '.shorn', w: 16, h: 16, timing: TIMING, coats: COATS, draw: (r, p) => rabbit(r, p, 0) }),
  ...creature({ id: 'animal.angora_rabbit.baby', w: 16, h: 16, timing: TIMING, draw: (r, p) => rabbit(r, p, 1, true) }),
];
