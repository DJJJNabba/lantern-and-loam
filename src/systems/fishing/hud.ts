/**
 * HUD for the LOCAL angler (UI px, drawn by a HUD element so it never blocks the world):
 *  - cast power meter while the rod is charged,
 *  - THE TENSION ARC during a fight: an arc around the angler — slack zone · safe band · strain zone — with the
 *    tension bead, the reel (progress) inner arc, the fish glyph that telegraphs rests/surges/leaps, and the fish's
 *    stamina bar; big and clear on touch,
 *  - the catch card (name, size, quality, New!/Record!/Perfect) and the legendary title card.
 * Reads stores and the local fight; never mutates state.
 */
import type { Game } from '@/core/game';
import type { UiFrame } from '@/core/ui';
import type { RGBA } from '@/core/types';
import type { LocalAngler } from './local';
import type { FightView } from './tension';
import { formatCm } from './quality';

const A0 = (165 * Math.PI) / 180;
const A1 = (15 * Math.PI) / 180;

interface Colors { slack: RGBA; band: RGBA; bandHi: RGBA; danger: RGBA; dangerHi: RGBA; track: RGBA; reel: RGBA; reelBg: RGBA; ink: RGBA; paper: RGBA; amber: RGBA; white: RGBA; stamina: RGBA }

function colors(game: Game): Colors {
  const c = (n: string, a = 1): RGBA => { let v: RGBA; try { v = game.ui.color(n); } catch { v = [1, 1, 1, 1]; } return [v[0], v[1], v[2], a]; };
  return {
    slack: c('slate.3', 0.9), band: c('leaf.4'), bandHi: c('leaf.5'), danger: c('vermilion.2'), dangerHi: c('vermilion.4'),
    track: c('ink.1', 0.75), reel: c('amber.3'), reelBg: c('ink.0', 0.6), ink: c('ink.0'), paper: c('paper.4'), amber: c('amber.4'),
    white: c('snow.3'), stamina: c('water.4'),
  };
}

const withA = (c: RGBA, a: number): RGBA => [c[0], c[1], c[2], c[3] * a];

/** Draw an arc band between radii r0..r1 over [t0, t1] (0..1 along the gauge) with small rects. */
function arc(f: UiFrame, cx: number, cy: number, r0: number, r1: number, t0: number, t1: number, col: RGBA, flip: number): void {
  if (t1 <= t0) return;
  const a0 = A0 + (A1 - A0) * t0, a1 = A0 + (A1 - A0) * t1;
  const len = Math.abs(a1 - a0) * r1;
  const n = Math.max(2, Math.ceil(len / 1.4));
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    const ca = Math.cos(a), sa = Math.sin(a) * flip;
    for (let r = r0; r <= r1; r += 1.6) f.draw.rect(Math.round(cx + ca * r - 1), Math.round(cy - sa * r - 1), 2, 2, col);
  }
}

function point(cx: number, cy: number, r: number, t: number, flip: number): { x: number; y: number } {
  const a = A0 + (A1 - A0) * Math.max(0, Math.min(1, t));
  return { x: cx + Math.cos(a) * r, y: cy - Math.sin(a) * r * flip };
}

export function playerUiPos(game: Game, wx: number, wy: number): { x: number; y: number } | null {
  try { return game.renderer.worldToUi(wx, wy); } catch { return null; }
}

export function drawFightHud(f: UiFrame, game: Game, la: LocalAngler, now: number): void {
  const fight = la.fight;
  const L = la.localLine();
  if (!fight || !L || L.phase !== 'fight' && now - fight.doneAt > 0.8) return;
  const e = game.player.entity;
  const pos = playerUiPos(game, e.x, e.y - 10);
  if (!pos) return;
  const v: FightView = fight.view;
  const touch = f.touch;
  const R = touch ? 40 : 36;
  const T = touch ? 7 : 5.5;
  const s = f.safe;
  // above the head unless the line goes up (or there is no room above): then it hangs below the feet
  const room = R + T + (touch ? 32 : 28);
  let flip = L.dir === 'up' ? -1 : 1;
  // keep clear of the hotbar strip at the bottom
  let tl: { hotbar?: { y: number } } | undefined;
  try { tl = game.ui.touchLayout; } catch { tl = undefined; }
  const bottom = Math.min(s.y + s.h, touch && tl?.hotbar ? tl.hotbar.y : f.h - 30);
  if (flip > 0 && pos.y - 16 - s.y < room) flip = -1;
  else if (flip < 0 && bottom - (pos.y + 8) < room) flip = 1;
  const cx = Math.max(s.x + R + 8, Math.min(s.x + s.w - R - 8, pos.x));
  const cy = flip > 0 ? Math.max(s.y + room, Math.min(bottom - 6, pos.y - 16)) : Math.max(s.y + R + 8, Math.min(bottom - room, pos.y + 8));
  const C = colors(game);
  const faint = L.fight?.mods.faint ?? 0;

  // track + zones
  arc(f, cx, cy, R - 1.5, R + T + 1.5, 0, 1, C.track, flip);
  const pulse = (k: number) => 0.6 + 0.4 * Math.sin(now * (8 + k * 14)) * k;
  arc(f, cx, cy, R, R + T, 0, v.lo, withA(C.slack, 0.55 + v.slack * 0.45 * pulse(v.slack)), flip);
  arc(f, cx, cy, R, R + T, v.lo, v.hi, v.tension >= v.lo && v.tension <= v.hi ? C.bandHi : C.band, flip);
  arc(f, cx, cy, R, R + T, v.hi, 1, v.strain > 0 ? withA(C.dangerHi, 0.6 + 0.4 * pulse(v.strain)) : C.danger, flip);

  // reel (progress) inner arc
  const ri = R - 4;
  arc(f, cx, cy, ri - 3, ri, 0, 1, C.reelBg, flip);
  arc(f, cx, cy, ri - 3, ri, 0, v.progress, C.reel, flip);
  // the reel's end: a bright knot that creeps toward the right end
  const kp = point(cx, cy, ri - 1.5, v.progress, flip);
  f.draw.rect(Math.round(kp.x - 2), Math.round(kp.y - 2), 4, 4, C.amber);

  // tension bead
  const bp = point(cx, cy, R + T / 2, v.tension, flip);
  const bs = touch ? 7 : 6;
  const shake = v.strain > 0.4 ? (Math.random() - 0.5) * 2 * v.strain : 0;
  f.draw.rect(Math.round(bp.x - bs / 2 - 1 + shake), Math.round(bp.y - bs / 2 - 1), bs + 2, bs + 2, C.ink);
  f.draw.rect(Math.round(bp.x - bs / 2 + shake), Math.round(bp.y - bs / 2), bs, bs, v.holding ? C.white : C.paper);

  // fish glyph at the apex: telegraphs the rhythm
  const apex = point(cx, cy, R + T + 9, 0.5, flip);
  const tellA = v.phase === 'tell' ? 1 - faint * 0.85 : 1;
  let gx = apex.x, gy = apex.y;
  let frame = 0;
  if (v.phase === 'tell') { frame = 1; gx += Math.sin(now * 50) * 1.5 * tellA; }
  else if (v.phase === 'surge') { frame = 2; gx += Math.sin(now * 70) * 2.2; gy += Math.cos(now * 60) * 1; }
  else if (v.phase === 'leap') { frame = 2; gx += Math.sin(v.phaseT * Math.PI) * 10; gy -= Math.sin(v.phaseT * Math.PI) * 4 * flip; }
  else gy += Math.sin(now * 3) * 1;
  const glyphAlpha = v.phase === 'tell' ? 0.35 + 0.65 * tellA : 1;
  f.sprite('ui.fishing.fish', Math.round(gx), Math.round(gy), { frame, center: true, alpha: glyphAlpha, scale: touch ? 2 : 1 });
  if (v.phase === 'tell' && tellA > 0.3) f.text('{b}!{/b}', Math.round(gx + (touch ? 16 : 10)), Math.round(gy - 10), { color: 'amber.4', outline: true, alpha: tellA });
  if (v.phase === 'leap') f.text('{b}TAP!{/b}', Math.round(apex.x + (touch ? 26 : 16)), Math.round(apex.y - (touch ? 12 : 6)), { color: 'amber.4', outline: 'ink.0', scale: touch ? 2 : 1 });
  if (v.leapResult !== 0 && v.step - v.leapStep < 50) {
    f.text(v.leapResult > 0 ? 'Bowed!' : 'Lost line!', Math.round(apex.x), Math.round(apex.y - 20 * flip), { color: v.leapResult > 0 ? 'leaf.5' : 'vermilion.4', outline: 'ink.0', align: 'center', font: 'small' });
  }

  // the fish's stamina: a small bar just beyond its glyph
  const sw = touch ? 30 : 22;
  const sy = Math.round(apex.y - (touch ? 16 : 11) * flip - 1);
  f.draw.rect(Math.round(apex.x - sw / 2 - 1), sy - 1, sw + 2, 5, C.ink);
  f.draw.rect(Math.round(apex.x - sw / 2), sy, Math.round(sw * v.stamina), 3, C.stamina);

  // hint
  if (la.showHint()) {
    const mode = game.input.mode;
    const txt = mode === 'touch' ? 'Hold right side to reel — ease off on surges' : mode === 'gamepad' ? 'Hold (X) to reel — ease off on surges' : 'Hold USE / click to reel — ease off on surges';
    f.text(txt, Math.round(cx), Math.round(cy + (flip > 0 ? 14 : -R - 30)), { font: 'small', color: 'paper.4', outline: 'ink.0', align: 'center' });
  }
  if (touch && L.phase === 'fight') {
    // a soft marker of the hold zone (right half)
    const zx = s.x + s.w - 64, zy = s.y + s.h * 0.42;
    f.text(v.holding ? '{b}REELING{/b}' : 'HOLD', zx, zy, { color: v.holding ? 'amber.4' : 'paper.3', outline: 'ink.0', align: 'center', alpha: 0.85 });
  }
  // local outcome flash until the authority answers
  if (v.outcome && L.phase === 'fight') {
    const word = v.outcome === 'caught' ? 'Landed!' : v.outcome === 'snap' ? 'Snap!' : 'Slipped...';
    f.text(`{b}${word}{/b}`, Math.round(cx), Math.round(cy - R - 34 * flip), { color: v.outcome === 'caught' ? 'amber.4' : 'vermilion.4', outline: 'ink.0', align: 'center', scale: 2 });
  }
}

/** Cast power meter beside the angler while the rod charges (from the local controller's swing state). */
export function drawCastMeter(f: UiFrame, game: Game, charge: number, max: number, t: number): void {
  const e = game.player.entity;
  const pos = playerUiPos(game, e.x + 12, e.y - 6);
  if (!pos) return;
  const C = colors(game);
  const seg = f.touch ? 6 : 5;
  const n = max + 1;
  const h = n * (seg + 1) + 1;
  const x = Math.round(pos.x), y = Math.round(pos.y - h);
  f.draw.rect(x - 1, y - 1, 7, h + 2, C.ink);
  for (let i = 0; i < n; i++) {
    const filled = i <= charge;
    const yy = y + h - (i + 1) * (seg + 1);
    const partial = i === charge + 1 ? ((t % 0.5) / 0.5) : 0;
    f.draw.rect(x, yy, 5, seg, filled ? (i === max ? C.amber : C.reel) : C.reelBg);
    if (partial > 0) f.draw.rect(x, yy + seg - Math.round(seg * partial), 5, Math.round(seg * partial), withA(C.reel, 0.5));
  }
}

const QUALITY_ICON = ['', '{i:ui.quality.1}', '{i:ui.quality.2}', '{i:ui.quality.3}'];

/** Catch card above the angler's head (local) for `landed`. */
export function drawCatchCard(f: UiFrame, game: Game, la: LocalAngler, now: number): void {
  const L = la.localLine();
  const tl = la.timeline(game.player.id);
  if (!L || !tl || L.phase !== 'landed' || !tl.result?.item) return;
  const age = now - tl.since;
  if (age < 0.45) return;
  const res = tl.result;
  const def = game.content.items.find(res.item!);
  const e = game.player.entity;
  const pos = playerUiPos(game, e.x, e.y - 50);
  if (!pos) return;
  const name = def?.name ?? res.item!;
  const lines: string[] = [`{b}${name}{/b}`];
  if (res.outcome === 'caught') {
    const tags: string[] = [];
    if (res.isNew) tags.push('{c:vermilion.2}New!{/c}');
    if (res.record) tags.push('{c:indigo.3}Record!{/c}');
    if (res.perfect) tags.push('{c:leaf.2}Perfect{/c}');
    lines.push(`${res.size !== undefined ? formatCm(res.size) : ''} ${QUALITY_ICON[res.quality ?? 0] ?? ''}`.trim());
    if (tags.length) lines.push(tags.join('  '));
    if (res.treasure?.length) lines.push(`{c:wood.2}+ ${res.treasure.map((t) => `${game.content.items.find(t.id)?.name ?? t.id}${t.qty > 1 ? ` x${t.qty}` : ''}`).join(', ')}{/c}`);
  }
  const text = lines.join('\n');
  const m = f.measure(text, { font: 'small' });
  const w = Math.max(56, m.w + 14), h = m.h + 10;
  const k = Math.min(1, (age - 0.45) / 0.18);
  const s = f.safe;
  const x = Math.round(Math.max(s.x + 2, Math.min(s.x + s.w - w - 2, pos.x - w / 2)));
  const y = Math.round(Math.max(s.y + 2, pos.y - h - (1 - k) * 6));
  f.panel({ x, y, w, h }, 'paper');
  f.text(text, x + w / 2, y + 5, { font: 'small', align: 'center', color: 'ink.1' });
  if (res.legendary) {
    const tk = Math.min(1, (age - 0.4) / 0.5);
    const cxs = s.x + s.w / 2;
    f.text('{b}A LEGEND, LANDED{/b}', cxs, s.y + 26 - (1 - tk) * 10, { font: 'title', align: 'center', color: 'amber.4', outline: 'ink.0', alpha: tk });
    f.text(name, cxs, s.y + 44, { font: 'body', align: 'center', color: 'paper.4', outline: 'ink.0', alpha: tk });
  }
}
