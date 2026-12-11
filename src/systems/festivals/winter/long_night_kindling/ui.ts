/**
 * Long Night Kindling (client): the Reflections scroll (the year in a few lines, then sit beside a villager and
 * share one thing you're glad of), and the carried-flame HUD (flame meter, wind warning, the Kindling Song verse).
 */
import type { Rect } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import type { Minigame, PlayView } from '../../core/types';
import { C, alpha, glow } from '../../core/draw';
import { sfx } from '../../autumn/stage';
import { playerAnswers, scrollLines, scrollTitle, type YearStats } from './reflections';

export interface ReflectRun {
  seed: number; stats: YearStats; neighbours: { npc: string; name: string; line: string }[];
  sat: string | null; answer: number; [k: string]: unknown;
}

export class ReflectionsScroll implements Minigame {
  private t = 0;
  private pick = -1;
  private sent = false;
  constructor(private readonly v: PlayView<ReflectRun>) {}
  update(dt: number): void { this.t += dt; }
  status(): string { return 'The year, on paper'; }
  hint(): string { const r = this.v.run(); return r?.sat ? 'Light kept.' : this.pick < 0 ? 'Read your year. Then sit beside someone.' : 'Say one thing you are glad of.'; }
  draw(f: UiFrame, a: Rect): void {
    const r = this.v.run(); if (!r) return;
    const g = this.v.game;
    // fire-lit night behind the scroll
    f.draw.rect(a.x, a.y, a.w, a.h, [0.07, 0.06, 0.12, 1]);
    glow(f, a.x + a.w - 40, a.y + a.h - 20, 60, C.amber, 0.6 + 0.1 * Math.sin(this.t * 4));
    // the scroll unrolls
    const lines = scrollLines(r.stats);
    const open = Math.min(1, this.t / 1.2);
    const sw = Math.round(a.w * 0.56), sx = a.x + 8, sy = a.y + 4, sh = Math.round((a.h - 8) * open);
    f.draw.rect(sx, sy, sw, sh, [0.95, 0.9, 0.78, 1]);
    f.draw.rect(sx - 3, sy - 2, sw + 6, 4, [0.55, 0.36, 0.2, 1]);
    f.draw.rect(sx - 3, sy + sh - 2, sw + 6, 4, [0.55, 0.36, 0.2, 1]);
    if (open >= 1) {
      f.text(`{b}${scrollTitle(r.stats)}{/b}`, sx + 6, sy + 6, { font: 'small', align: 'center', color: 'vermilion.1', wrap: sw - 12 });
      let y = sy + 22;
      lines.forEach((l, i) => {
        const k = Math.max(0, Math.min(1, (this.t - 1.2 - i * 0.45) * 2));
        if (k <= 0) return;
        f.sprite(l.icon, sx + 6, y, { alpha: k });
        const m = f.text(l.text, sx + 22, y + 1, { font: 'small', color: 'ink.0', wrap: sw - 28, alpha: k });
        y += Math.max(14, m.h + 3);
      });
    }
    // right: sit beside someone
    const px = sx + sw + 10, pw = a.x + a.w - px - 6;
    if (this.t < 1.2 + lines.length * 0.45) return;
    if (r.sat) {
      const nb = r.neighbours.find((n) => n.npc === r.sat);
      f.text(`You sit beside {b}${nb?.name ?? r.sat}{/b}.`, px, a.y + 10, { font: 'small', color: 'paper.4', wrap: pw });
      f.text(`"${nb?.line ?? ''}"`, px, a.y + 26, { font: 'small', color: 'amber.4', wrap: pw });
      f.text(`You: "${playerAnswers(r.stats)[r.answer] ?? ''}"`, px, a.y + 100, { font: 'small', color: 'paper.3', wrap: pw });
      return;
    }
    if (this.pick < 0) {
      f.text('Sit beside…', px, a.y + 6, { font: 'small', color: 'paper.3' });
      r.neighbours.forEach((n, i) => {
        if (f.button(`nb${n.npc}`, { x: px, y: a.y + 18 + i * 22, w: pw, h: 20 }, n.name)) { this.pick = i; sfx(g, 'ui.click'); }
      });
      return;
    }
    const nb = r.neighbours[this.pick]!;
    f.text(`${nb.name}:`, px, a.y + 6, { font: 'small', color: 'paper.3' });
    const m = f.text(`"${nb.line}"`, px, a.y + 18, { font: 'small', color: 'amber.4', wrap: pw });
    const ans = playerAnswers(r.stats);
    ans.forEach((t, i) => {
      if (f.button(`ans${i}`, { x: px, y: a.y + 26 + m.h + i * 22, w: pw, h: 20 }, t, { disabled: this.sent })) {
        this.sent = true; sfx(g, 'ui.confirm');
        void this.v.send({ npc: nb.npc, answer: i }).then((res) => { if (res === null) this.sent = false; });
      }
    });
  }
}

/** HUD for whoever is carrying a flame. Pure drawing; the caller passes the state. */
export function drawFlameHud(f: UiFrame, s: { flame: number; wind: 'calm' | 'warn' | 'gust'; lit: number; total: number; gutters: number; t: number },
  verse: { lines: string[]; age: number } | null): void {
  const x = 6, y = Math.round(f.h * 0.3);
  f.panel({ x, y, w: 64, h: 62 }, 'dark');
  // the taper
  const h = Math.round(36 * Math.max(0, s.flame));
  f.draw.rect(x + 12, y + 14, 6, 40, [0.9, 0.86, 0.74, 1]);
  if (s.flame > 0) {
    const wob = s.wind === 'gust' ? Math.sin(s.t * 30) * 2 : Math.sin(s.t * 6) * 0.6;
    glow(f, x + 15 + wob, y + 10, 8 + Math.round(6 * s.flame), C.amber, 0.9);
    f.draw.rect(Math.round(x + 14 + wob), y + 6, 3, 6, [1, 0.85, 0.4, 1]);
  } else f.draw.rect(x + 14, y + 10, 2, 3, [0.4, 0.4, 0.45, 1]);
  f.draw.rect(x + 26, y + 14, 6, 40, alpha(C.ink, 0.5));
  f.draw.rect(x + 26, y + 54 - h, 6, h, s.flame < 0.25 ? C.red : C.amber);
  f.text(`${s.lit}/${s.total}`, x + 50, y + 16, { font: 'small', align: 'center', color: 'paper.4' });
  f.text('lit', x + 50, y + 26, { font: 'small', align: 'center', color: 'paper.3' });
  if (s.wind !== 'calm') f.text(s.wind === 'warn' ? 'Wind!' : 'Shelter!', x + 50, y + 42, { font: 'small', align: 'center', color: s.wind === 'gust' ? 'vermilion.4' : 'amber.4' });
  if (s.flame <= 0) f.text('Relight at a lit lantern', x + 2, y + 66, { font: 'small', color: 'amber.4', outline: 'ink.0' });
  if (verse && verse.age < 7) {
    const k = Math.min(1, verse.age * 2) * Math.min(1, (7 - verse.age) * 1.5);
    const w = 280, vx = Math.round(f.w / 2 - w / 2), vy = Math.round(f.h - 66);
    f.draw.rect(vx, vy, w, 30, [0.08, 0.06, 0.12, 0.55 * k]);
    verse.lines.forEach((l, i) => f.text(l, f.w / 2, vy + 4 + i * 12, { font: 'small', align: 'center', color: 'amber.4', alpha: k, outline: 'ink.0' }));
  }
}
