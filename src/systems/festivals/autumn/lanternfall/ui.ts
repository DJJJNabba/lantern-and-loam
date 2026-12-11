/**
 * Lanternfall minigames (client): the lantern-making table (paper, frame, ink, a tiny pixel canvas, two written
 * lines) and "Whose lantern?" (guess the painter of three lanterns drifting by).
 */
import type { Rect, RGBA } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import type { Minigame, PlayView } from '../../core/types';
import { C, alpha, frame, glow } from '../../core/draw';
import { sfx } from '../stage';
import {
  FRAMES, HOPE, INKS, INK_COLORS, LET_GO, MOTIF_H, MOTIF_W, PAPERS, PAPER_COLORS, STAMPS, emptyBits, frameMask, getBit, setBit, stampBits,
  type LanternDesign, type Paper,
} from './design';
import { PAINTERS, PAINTER_STYLE, whoseSet, type Painter } from './ledger';

export interface MakingRun { seed: number; design: LanternDesign | null; known: Paper[]; [k: string]: unknown }

/** Draw a paper lantern with its motif in UI space: body cell size `cell`, top-left (x, y). */
export function drawLanternUi(f: UiFrame, col: (name: string) => RGBA, d: LanternDesign, x: number, y: number, cell: number, lit = 1, t = 0): void {
  const [light, mid] = PAPER_COLORS[d.paper];
  const colorOf = (_f: UiFrame, n: string): RGBA => col(n);
  const bodyW = MOTIF_W * cell, bodyH = MOTIF_H * cell;
  glow(f, x + bodyW / 2, y + bodyH / 2, Math.round(bodyW * 0.75), colorOf(f, 'amber.3'), 0.35 * lit * (0.9 + 0.1 * Math.sin(t * 3)));
  // rims and cord
  f.draw.rect(x + bodyW / 2 - 1, y - cell * 2, 2, cell, colorOf(f, 'ink.1'));
  f.draw.rect(x + cell * 2, y - cell, bodyW - cell * 4, cell, colorOf(f, 'ink.1'));
  f.draw.rect(x + cell * 2, y + bodyH, bodyW - cell * 4, cell, colorOf(f, 'ink.1'));
  const ink = colorOf(f, INK_COLORS[d.ink]);
  const lightC = colorOf(f, light), midC = colorOf(f, mid);
  for (let cy = 0; cy < MOTIF_H; cy++) for (let cx = 0; cx < MOTIF_W; cx++) {
    if (!frameMask(d.frame, cx, cy)) continue;
    const edge = !frameMask(d.frame, cx - 1, cy) || !frameMask(d.frame, cx + 1, cy);
    f.draw.rect(x + cx * cell, y + cy * cell, cell, cell, getBit(d.bits, cx, cy) ? ink : edge ? midC : lightC);
  }
  // bamboo ribs
  for (let k = 1; k < 4; k++) f.draw.rect(x, y + Math.round((bodyH * k) / 4), bodyW, 1, alpha(midC, 0.35));
}

/** Palette colour by name through the UI (flat paper if unavailable). */
export function uiColor(g: PlayView<unknown>['game']): (n: string) => RGBA {
  return (n) => { try { return g.ui.color(n); } catch { return C.paper; } };
}

export class LanternEditor implements Minigame {
  private d: LanternDesign;
  private painting: boolean | null = null;
  private sent = false;
  private t = 0;
  constructor(private readonly v: PlayView<MakingRun>) {
    const r = v.run();
    this.d = r?.design ? { ...r.design } : { paper: 'amber', frame: 'round', ink: 'ink', bits: stampBits('flame'), letGo: 0, hope: 0 };
  }
  update(dt: number): void { this.t += dt; }
  status(): string { return this.v.run()?.design ? 'Painted!' : 'Paint your lantern'; }
  hint(): string { return this.v.run()?.design ? 'Keep it safe until the bell at eight.' : 'Tap squares to paint. Stamps help. Then write your two lines.'; }
  draw(f: UiFrame, a: Rect): void {
    const g = this.v.game;
    const colorFn = uiColor(g);
    f.draw.rect(a.x, a.y, a.w, a.h, [0.2, 0.17, 0.24, 1]);
    const run = this.v.run();
    const done = !!run?.design;
    const d = done ? run!.design! : this.d;
    // canvas (left)
    const cell = Math.min(12, Math.floor((a.h - 40) / MOTIF_H));
    const cx0 = a.x + 14, cy0 = a.y + 22;
    drawLanternUi(f, colorFn, d, cx0, cy0, cell, 1, this.t);
    frame(f, cx0 - 2, cy0 - 2, MOTIF_W * cell + 4, MOTIF_H * cell + 4, alpha(C.paper, 0.15));
    if (!done) {
      for (let y = 0; y < MOTIF_H; y++) for (let x = 0; x < MOTIF_W; x++) {
        if (!frameMask(d.frame, x, y)) continue;
        const hit = f.hit(`px${x}_${y}`, { x: cx0 + x * cell, y: cy0 + y * cell, w: cell, h: cell });
        if (hit.down) {
          if (this.painting === null) this.painting = !getBit(this.d.bits, x, y);
          if (getBit(this.d.bits, x, y) !== this.painting) { this.d.bits = setBit(this.d.bits, x, y, this.painting); sfx(g, 'tool.brush'); }
        }
      }
      if (!f.hit('canvas', { x: cx0, y: cy0, w: MOTIF_W * cell, h: MOTIF_H * cell }).down) this.painting = null;
    }
    const lines = `{c:paper.3}Let go of:{/c} ${LET_GO[d.letGo]}\n{c:paper.3}Hope for:{/c} ${HOPE[d.hope]}`;
    f.text(lines, cx0, cy0 + MOTIF_H * cell + 10, { font: 'small', color: 'paper.4', wrap: MOTIF_W * cell + 40 });
    // controls (right)
    const px = cx0 + MOTIF_W * cell + 22, pw = a.x + a.w - px - 6;
    if (done) {
      f.text('{b}Your lantern is ready.{/b}', px, a.y + 24, { color: 'amber.4' });
      f.text('Lune ties a cord to it and writes your name on the base, very small. "Carry it down."', px, a.y + 40, { font: 'small', color: 'paper.4', wrap: pw });
      return;
    }
    let y = a.y + 6;
    f.text('Paper', px, y, { font: 'small', color: 'paper.3' }); y += 10;
    const sw = f.touch ? 20 : 18;
    PAPERS.forEach((p, i) => {
      const known = (run?.known ?? ['amber']).includes(p);
      const r = { x: px + i * (sw + 3), y, w: sw, h: sw };
      f.draw.rect(r.x, r.y, r.w, r.h, colorFn(PAPER_COLORS[p][0]));
      if (!known) f.draw.rect(r.x, r.y, r.w, r.h, [0.1, 0.08, 0.14, 0.7]);
      if (this.d.paper === p) frame(f, r.x - 1, r.y - 1, r.w + 2, r.h + 2, C.gold);
      if (f.hit(`paper${p}`, r, { focusable: true, tip: known ? p : `${p} (paint more papers with Lune to learn it)` }).clicked && known) { this.d.paper = p; sfx(g, 'ui.click'); }
    });
    y += sw + 5;
    f.text('Frame', px, y, { font: 'small', color: 'paper.3' });
    FRAMES.forEach((fr, i) => { if (f.button(`frame${fr}`, { x: px + 34 + i * 46, y: y - 3, w: 44, h: 16 }, fr, { style: this.d.frame === fr ? 'choice.selected' : undefined })) this.d.frame = fr; });
    y += 17;
    f.text('Ink', px, y, { font: 'small', color: 'paper.3' });
    INKS.forEach((ink, i) => {
      const r = { x: px + 34 + i * 22, y: y - 3, w: 18, h: 14 };
      f.draw.rect(r.x, r.y, r.w, r.h, colorFn(INK_COLORS[ink]));
      if (this.d.ink === ink) frame(f, r.x - 1, r.y - 1, r.w + 2, r.h + 2, C.gold);
      if (f.hit(`ink${ink}`, r, { focusable: true, tip: ink }).clicked) this.d.ink = ink;
    });
    y += 16;
    f.text('Stamps', px, y, { font: 'small', color: 'paper.3' }); y += 10;
    const names = Object.keys(STAMPS);
    const bw = Math.floor((pw - 6) / 5);
    [...names, 'clear'].forEach((n, i) => {
      if (f.button(`st${n}`, { x: px + (i % 5) * bw, y: y + Math.floor(i / 5) * 18, w: bw - 2, h: 16 }, n)) { this.d.bits = n === 'clear' ? emptyBits() : stampBits(n); sfx(g, 'tool.brush'); }
    });
    y += 38;
    if (f.button('letgo', { x: px, y, w: pw, h: 16 }, `Let go of: ${LET_GO[this.d.letGo]}`)) this.d.letGo = (this.d.letGo + 1) % LET_GO.length;
    y += 18;
    if (f.button('hope', { x: px, y, w: pw, h: 16 }, `Hope for: ${HOPE[this.d.hope]}`)) this.d.hope = (this.d.hope + 1) % HOPE.length;
    y += 20;
    if (f.button('done', { x: px + pw - 80, y: Math.min(y, a.y + a.h - 20), w: 80, h: 18 }, 'Finished!', { disabled: this.sent })) {
      this.sent = true; sfx(g, 'ui.confirm');
      void this.v.send({ design: this.d as never }).then((r) => { if (r === null) this.sent = false; });
    }
  }
}

// ── Whose lantern? ──────────────────────────────────────────────────────────────────────────────────────────────

export interface WhoseRun { seed: number; guesses: string[]; [k: string]: unknown }

export class WhoseGame implements Minigame {
  private t = 0;
  private sel = 0;
  constructor(private readonly v: PlayView<WhoseRun>) {}
  update(dt: number): void { this.t += dt; }
  hint(): string { return 'Who painted each one? Lune, Juno or Wren?'; }
  status(): string { const r = this.v.run(); return r ? `${r.guesses.length} / 3 guessed` : ''; }
  draw(f: UiFrame, a: Rect): void {
    const run = this.v.run(); if (!run) return;
    const g = this.v.game;
    const col = uiColor(g);
    // night river
    f.draw.rect(a.x, a.y, a.w, a.h, [0.06, 0.08, 0.18, 1]);
    for (let k = 0; k < 14; k++) {
      const yy = a.y + 20 + k * 11, ph = Math.sin(this.t * 0.8 + k);
      f.draw.rect(a.x + 10 + ((k * 37 + Math.round(this.t * 8)) % (a.w - 60)), yy, 30 + Math.round(ph * 8), 1, [0.2, 0.3, 0.5, 0.6]);
    }
    const set = whoseSet(run.seed);
    const cw = Math.floor(a.w / 3);
    set.lanterns.forEach((l, i) => {
      const cell = 5;
      const x = a.x + i * cw + Math.round((cw - 50) / 2), y = a.y + 22 + Math.round(Math.sin(this.t * 1.4 + i * 2) * 3);
      drawLanternUi(f, col, l.design, x, y, cell, 1, this.t + i);
      const guess = run.guesses[i];
      if (guess) {
        const ok = guess === l.painter;
        f.text(`${name(g, guess)} — ${ok ? '{c:tea.4}yes!{/c}' : `{c:vermilion.4}no, ${name(g, l.painter)}{/c}`}`, a.x + i * cw + cw / 2, y + 56, { font: 'small', align: 'center', color: 'paper.4' });
      } else if (i === run.guesses.length) {
        frame(f, a.x + i * cw + 6, a.y + 8, cw - 12, 92, alpha(C.gold, 0.8));
        PAINTERS.forEach((p, k) => {
          if (f.button(`g${i}${p}`, { x: a.x + i * cw + 8, y: a.y + 104 + k * 20, w: cw - 16, h: 18 }, name(g, p), { tip: PAINTER_STYLE[p].hint })) {
            sfx(g, 'ui.click'); void this.v.send({ i, painter: p });
          }
        });
      }
    });
    void this.sel;
  }
}

function name(g: PlayView<unknown>['game'], p: string): string { return (g.content.npcs.find(p)?.name ?? p).split(' ')[0]!; }

export const isPainter = (p: string): p is Painter => (PAINTERS as readonly string[]).includes(p);
