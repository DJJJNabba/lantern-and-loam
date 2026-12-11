/** Parametric mammal head for the wildlife rig (not an art module). Side heads face right; Rig mirrors for left. */
import type { Ink } from '@/art/kit';
import type { Rig } from '../animals/_lib';
import type { Geo } from '../animals/_quad';

export interface HeadOpts {
  coat: string; from?: number; to?: number;
  rx: number; ry: number;
  /** snout length / depth (side) */
  snout: number; snoutH: number;
  ear: 'point' | 'flop' | 'round';
  earH: number;
  earInner?: Ink;
  cream?: string; creamFrom?: number;
  eye: Ink; eyeLit?: Ink;
  nose: Ink;
  /** extra hook after the head (horns, markings) */
  extra?(r: Rig, g: Geo): void;
}

const R = Math.round;

export function mammalHead(r: Rig, g: Geo, o: HeadOpts): void {
  const { hx, hy, view, sleep, tick } = g;
  const f = o.from ?? 1, t = o.to ?? 4;
  const flick = g.p.act === 'idle' && tick ? 1 : 0;
  const closed = sleep || (g.p.act === 'happy' && (g.p.f === 1 || g.p.f === 2));
  if (view === 'side') {
    // far ear
    if (o.ear === 'point') r.blob(r.poly([[hx + 0.2, hy - o.ry + 1], [hx + 0.6, hy - o.ry - o.earH], [hx + 2, hy - o.ry + 1.2]]), o.coat, { from: f, to: t - 1 });
    const skull = r.ell(hx, hy, o.rx, o.ry);
    const snout = r.poly([[hx, hy - o.ry * 0.3], [hx + o.rx + o.snout, hy + o.ry * 0.25], [hx + o.rx + o.snout - 0.4, hy + o.ry * 0.25 + o.snoutH], [hx, hy + o.ry * 0.9]]);
    r.blob(skull.union(snout), o.coat, { from: f, to: t, bias: 0.06 });
    if (o.cream) r.blob(r.poly([[hx + 0.4, hy + o.ry * 0.45], [hx + o.rx + o.snout - 0.6, hy + o.ry * 0.45], [hx + o.rx + o.snout - 0.8, hy + o.ry * 0.25 + o.snoutH], [hx, hy + o.ry]]), o.cream, { from: o.creamFrom ?? 2, to: 4 });
    // near ear
    if (o.ear === 'point') {
      r.blob(r.poly([[hx - 1.6, hy - o.ry + 1.2], [hx - 1 - flick * 0.6, hy - o.ry - o.earH], [hx + 0.6, hy - o.ry + 0.8]]), o.coat, { from: f, to: t });
      if (o.earInner) r.dot(R(hx - 1), R(hy - o.ry - o.earH * 0.3), o.earInner);
    } else if (o.ear === 'flop') {
      r.blob(r.ell(hx - 1.2, hy + 0.3 - flick * 0.4, 1.3, o.earH), o.coat, { from: Math.max(0, f - 1), to: t - 2 });
    } else r.blob(r.ell(hx - 0.8, hy - o.ry + 0.2, 1.3, o.earH), o.coat, { from: f, to: t });
    const ex = R(hx + o.rx * 0.45), ey = R(hy - o.ry * 0.25);
    if (closed) r.hl(ex, ex + 1, ey + (sleep ? 0 : -0), `${o.coat}.${f}`);
    else { r.dot(ex, ey, o.eye); if (o.eyeLit) r.dot(ex + 1, ey, o.eyeLit); }
    r.dot(R(hx + o.rx + o.snout - 0.8), R(hy + o.ry * 0.25), o.nose);
    if (g.p.act === 'happy' && !sleep) r.dot(R(hx + o.rx + o.snout - 1.6), R(hy + o.ry * 0.25 + o.snoutH), 'blossom.2'); // tongue
    o.extra?.(r, g);
    return;
  }
  const front = view === 'front';
  const ear = (sgn: number): void => {
    const x = hx + sgn * (o.rx - 0.7) - (sgn > 0 ? 0 : 0);
    if (o.ear === 'point') {
      const tip = hy - o.ry - o.earH + (sgn < 0 ? flick : 0);
      r.blob(r.poly([[x - 1.3, hy - o.ry + 1.4], [x + sgn * 0.4, tip], [x + 1.3, hy - o.ry + 1.4]]), o.coat, { from: f, to: t });
      if (o.earInner && front) r.dot(R(x - 0.5 + sgn * 0.2), R(hy - o.ry - o.earH * 0.2), o.earInner);
    } else if (o.ear === 'flop') r.blob(r.ell(hx + sgn * (o.rx + 0.2), hy + 0.6 - (sgn < 0 ? flick * 0.5 : 0), 1.2, o.earH), o.coat, { from: Math.max(0, f - 1), to: t - 2 });
    else r.blob(r.ell(x, hy - o.ry + 0.3, 1.3, o.earH), o.coat, { from: f, to: t });
  };
  if (o.ear !== 'flop') { ear(-1); ear(1); }
  r.blob(r.ell(hx, hy, o.rx, o.ry), o.coat, { from: f, to: t, bias: 0.06 });
  if (o.ear === 'flop') { ear(-1); ear(1); }
  if (!front) { o.extra?.(r, g); return; }
  const my = hy + o.ry * 0.45;
  if (o.cream) r.blob(r.ell(hx, my, Math.max(1.4, o.rx * 0.55), Math.max(1, o.ry * 0.45)), o.cream, { from: o.creamFrom ?? 2, to: 4 });
  const ey = R(hy - o.ry * 0.2);
  const exL = R(hx - o.rx * 0.5 - 0.5), exR = R(hx + o.rx * 0.5 - 0.5);
  if (closed) { r.dot(exL, ey, `${o.coat}.${f}`); r.dot(exR, ey, `${o.coat}.${f}`); }
  else { r.dot(exL, ey, o.eye); r.dot(exR, ey, o.eye); }
  const nx = hx - 0.5;
  r.dot(R(nx), R(my - 0.2), o.nose);
  if (g.p.act === 'happy') r.dot(R(nx), R(my + 0.8), 'blossom.2');
  o.extra?.(r, g);
}
