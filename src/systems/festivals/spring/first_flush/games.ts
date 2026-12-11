/** First Flush minigames (client): the picking contest (also the children's fastest-flag race) and the blind tasting. */
import type { Rect, RGBA } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import { C, alpha, disc, frame, glow, pop, reduceMotion } from '../../core/draw';
import type { Minigame, PlayView } from '../../core/types';
import {
  BUSHES, CULTIVARS, CULTIVAR_NAMES, GRADES, RETURN_TEXT, SLOTS_PER_BUSH, TRAITS, applyPick, cups, sprigs, traitOf,
  type Cultivar, type Cup, type PickRun, type Shoot, type Sprig, type TasteRun,
} from './logic';

interface Float { x: number; y: number; text: string; color: RGBA; t: number }
interface Flying { x: number; y: number; kind: Shoot; t: number; tx: number; ty: number }

// ================================================================ picking
export class PickGame implements Minigame {
  private readonly all: Sprig[];
  private readonly local: PickRun;
  private floats: Float[] = [];
  private flying: Flying[] = [];
  private shake = 0;
  private readonly calm: boolean;

  constructor(private readonly v: PlayView<PickRun>, private readonly seconds: number) {
    const r = v.run();
    this.all = sprigs(r?.seed ?? 1, seconds);
    this.local = { seed: r?.seed ?? 1, picked: [], score: 0, flags: 0, misses: 0, bud: false, streak: 0, best: 0, ...(r?.target ? { target: r.target } : {}) };
    this.calm = reduceMotion(v.game);
  }

  hint(): string { return this.v.touch ? 'Tap the flags: a bud and ONE leaf. Not two. Never three.' : 'Click (or focus + Use) the flags: a bud and one leaf.'; }
  status(): string {
    const r = this.v.run() ?? this.local;
    if (r.target) return `Flags ${Math.min(r.flags, r.target)} / ${r.target}`;
    return `Flags ${r.flags}   Score ${r.score}`;
  }

  update(dt: number): void {
    for (const f of this.floats) f.t += dt;
    this.floats = this.floats.filter((f) => f.t < 0.9);
    for (const f of this.flying) f.t += dt * 2.2;
    this.flying = this.flying.filter((f) => f.t < 1);
    this.shake = Math.max(0, this.shake - dt * 6);
    const r = this.v.run();
    const t = this.v.elapsed();
    if (r && !r.done && (t >= this.seconds + 0.3 || (r.target && this.local.done))) this.v.finish();
  }

  private geom(area: Rect): { bw: number; R: number; base: number } {
    const bw = area.w / BUSHES;
    const R = Math.max(16, Math.min(bw * 0.42, (area.h - 46) * 0.5));
    return { bw, R, base: area.y + area.h - 28 };
  }

  private slotPos(area: Rect, slot: number): { x: number; y: number } {
    const b = Math.floor(slot / SLOTS_PER_BUSH), k = slot % SLOTS_PER_BUSH;
    const { bw, R, base } = this.geom(area);
    const cx = area.x + bw * b + bw / 2, cy = base - R * 0.8;
    const off = [[-0.62, -0.42], [0, -0.92], [0.62, -0.42]][k]!;
    return { x: Math.round(cx + off[0]! * R), y: Math.round(cy + off[1]! * R) };
  }

  draw(f: UiFrame, area: Rect): void {
    const t = this.v.elapsed();
    const g = this.v.game;
    // Backdrop: misty sky, terraced tea rows climbing the mountain, the square's cobbles.
    f.draw.rect(area.x, area.y, area.w, area.h, [0.85, 0.89, 0.87, 1]);
    for (let x = 0; x < area.w; x += 3) {
      const hgt = 40 + Math.round(Math.sin(x * 0.013 + 1) * 18 + Math.sin(x * 0.041) * 7);
      f.draw.rect(area.x + x, area.y + 8 + (70 - hgt), 3, hgt, [0.66, 0.73, 0.74, 1]);
    }
    for (let i = 0; i < 7; i++) {
      const y = area.y + 36 + i * 11;
      f.draw.rect(area.x, y, area.w, 9, [0.3 + i * 0.02, 0.5 + i * 0.015, 0.3, 0.35 + i * 0.09]);
      for (let x = area.x + ((i * 7) % 14); x < area.x + area.w; x += 14) disc(f, x, y + 3, 4, [0.38, 0.6, 0.34, 0.5 + i * 0.07]);
      f.draw.rect(area.x, y + 8, area.w, 1, [0.45, 0.42, 0.38, 0.4 + i * 0.06]);
    }
    f.draw.rect(area.x, area.y + area.h - 26, area.w, 26, [0.55, 0.53, 0.56, 1]);
    for (let x = area.x; x < area.x + area.w; x += 10) for (let y = area.y + area.h - 24; y < area.y + area.h; y += 7) f.draw.rect(x + ((y >> 3) % 2) * 5, y, 8, 5, [0.62, 0.6, 0.62, 1]);
    // Pekoe's saucer (left) and the basket (right).
    const sx = area.x + 22, sy = area.y + area.h - 14;
    disc(f, sx, sy, 9, [0.9, 0.92, 0.9, 1]); disc(f, sx, sy - 1, 6, [0.97, 0.98, 0.96, 1]);
    f.text('Pekoe', sx + 16, sy - 2, { font: 'small', color: 'ink.1', align: 'center' });
    if ((this.v.run() ?? this.local).bud) { f.draw.rect(sx - 1, sy - 6, 3, 5, [0.82, 0.88, 0.84, 1]); f.draw.rect(sx, sy - 8, 1, 2, [0.6, 0.76, 0.5, 1]); }
    const bx = area.x + area.w - 30, by = area.y + area.h - 22;
    f.draw.rect(bx - 12, by, 24, 14, [0.72, 0.55, 0.28, 1]);
    for (let i = 0; i < 4; i++) f.draw.rect(bx - 12, by + 2 + i * 3, 24, 1, [0.55, 0.4, 0.2, 1]);
    frame(f, bx - 12, by, 24, 14, C.ink);
    // Bushes in pots.
    const { bw, R, base } = this.geom(area);
    for (let b = 0; b < BUSHES; b++) {
      const cx = Math.round(area.x + bw * b + bw / 2), cy = Math.round(base - R * 0.8);
      const sh = this.shake > 0 && !this.calm ? Math.round(Math.sin(g.now * 60 + b) * this.shake * 2) : 0;
      f.draw.rect(cx - 15, base + 6, 30, 18, [0.6, 0.27, 0.18, 1]);
      f.draw.rect(cx - 18, base + 2, 36, 6, [0.75, 0.4, 0.24, 1]);
      f.draw.rect(cx - 11, base + 9, 3, 13, [0.7, 0.36, 0.22, 1]);
      disc(f, cx + sh, cy + 2, Math.round(R), [0.1, 0.22, 0.15, 1]);
      disc(f, cx - 2 + sh, cy, Math.round(R * 0.93), [0.15, 0.32, 0.19, 1]);
      disc(f, cx - 4 + sh, cy - 3, Math.round(R * 0.72), [0.23, 0.44, 0.22, 1]);
      disc(f, cx - 7 + sh, cy - 7, Math.round(R * 0.4), [0.35, 0.57, 0.26, 1]);
      for (let k = 0; k < 7; k++) { const a = k * 0.9 + b; f.draw.rect(Math.round(cx + Math.cos(a) * R * 0.6), Math.round(cy + Math.sin(a) * R * 0.5), 3, 2, [0.42, 0.64, 0.3, 1]); }
    }
    // Shoots.
    const run = this.v.run() ?? this.local;
    const picked = new Set<number>([...this.local.picked, ...run.picked]);
    const active = new Map<number, Sprig>();
    for (const s of this.all) {
      if (s.t0 > t + 0.25 || s.t1 < t - 0.05 || picked.has(s.i)) continue;
      active.set(s.slot, s);
    }
    for (let slot = 0; slot < BUSHES * SLOTS_PER_BUSH; slot++) {
      const p = this.slotPos(area, slot);
      const s = active.get(slot);
      const hit = f.hit(`slot${slot}`, { x: p.x - 17, y: p.y - 30, w: 34, h: 40 }, { focusable: true });
      if (f.focused(`slot${slot}`)) frame(f, p.x - 16, p.y - 29, 32, 38, alpha(C.gold, 0.8));
      if (!s) continue;
      const age = t - s.t0, left = s.t1 - t;
      const grow = Math.min(1, Math.max(0, (age + 0.25) / 0.3));
      const wilt = left < 0.45 ? Math.max(0, left / 0.45) : 1;
      if (age >= 0) {
        const pulse = Math.sin(g.now * 9 + slot);
        glow(f, p.x, p.y - 14, 20 + Math.round(pulse * 2), s.kind === 'bud' ? [0.85, 0.95, 1, 1] : [1, 0.92, 0.5, 1], 0.8 * wilt);
        const rr = 15 + Math.round(pulse * 1.5);
        for (let k = 0; k < 16; k++) { const an = (k / 16) * Math.PI * 2 + g.now; f.draw.rect(Math.round(p.x + Math.cos(an) * rr), Math.round(p.y - 14 + Math.sin(an) * rr), 1, 1, alpha(C.paper, 0.7 * wilt)); }
      }
      drawShoot(f, p.x, p.y + 6, s.kind, 2 * grow * (0.85 + 0.15 * wilt), wilt);
      if (hit.clicked && age >= -0.2) this.pick(s, p, area);
    }
    // Flying leaves into the basket, floating numbers.
    for (const fl of this.flying) {
      const k = fl.t;
      const x = fl.x + (fl.tx - fl.x) * k, y = fl.y + (fl.ty - fl.y) * k - Math.sin(k * Math.PI) * 30;
      drawShoot(f, Math.round(x), Math.round(y), fl.kind, 1.4 * (1 - k * 0.5), 1);
    }
    for (const fl of this.floats) {
      const k = fl.t / 0.9;
      f.text(fl.text, fl.x, fl.y - k * 14, { font: 'body', color: fl.color, outline: 'ink.0', align: 'center', alpha: 1 - k * k, scale: fl.t < 0.12 ? 2 : 1 });
    }
    // Streak.
    if (this.local.streak >= 3) f.text(`streak x${this.local.streak}`, area.x + area.w - 6, area.y + 4, { font: 'small', color: 'vermilion.1', align: 'right' });
  }

  private pick(s: Sprig, p: { x: number; y: number }, area: Rect): void {
    const t = Math.max(0, this.v.elapsed());
    const pts = applyPick(this.local, this.all, s.i, t);
    if (pts === null) return;
    void this.v.send({ i: s.i });
    const a = this.v.game.audio;
    const good = s.kind === 'flag' || (s.kind === 'bud' && pts > 0);
    try {
      if (s.kind === 'flag') a?.sfx(`harvest.pop.${Math.min(7, Math.max(0, this.local.streak - 1))}`, { local: true });
      else if (s.kind === 'bud') a?.sfx(pts > 0 ? 'harvest.quality' : 'harvest.pop', { local: true });
      else a?.sfx('ui.invalid', { local: true });
    } catch { /* */ }
    if (!good && s.kind !== 'bud') this.shake = 1;
    const label = s.kind === 'flag' ? '+1' : s.kind === 'bud' ? (pts > 0 ? '+3 Pekoe!' : 'bud') : s.kind === 'pair' ? '-1 greed' : '-1 coarse';
    this.floats.push({ x: p.x, y: p.y - 34, text: label, color: good ? C.green : s.kind === 'bud' ? C.ink : C.red, t: 0 });
    const target = s.kind === 'bud' && pts > 0 ? { tx: area.x + 22, ty: area.y + area.h - 20 } : { tx: area.x + area.w - 30, ty: area.y + area.h - 22 };
    this.flying.push({ x: p.x, y: p.y, kind: s.kind, t: 0, ...target });
  }
}

/** A tea shoot: stem, bud, and leaves by kind (x, y = base of the stem). `scale` ~2 in the minigame; alpha for wilting. */
export function drawShoot(f: UiFrame, x: number, y: number, kind: Shoot, scale: number, a: number): void {
  const s = Math.max(0.2, scale);
  const R = (dx: number, dy: number, w: number, h: number, c: RGBA): void => {
    f.draw.rect(Math.round(x + dx * s), Math.round(y + dy * s), Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)), alpha(c, a));
  };
  /** A leaf: an oval of rows from (dx, dy) pointing right (dir 1) or left (-1), length len. */
  const leaf = (dx: number, dy: number, len: number, dir: number, c: RGBA, hi: RGBA, vein: RGBA): void => {
    for (let i = 0; i < len; i++) {
      const k = i / (len - 1 || 1);
      const half = Math.max(0.5, Math.sin(Math.PI * Math.min(0.92, k * 0.85 + 0.08)) * len * 0.28);
      const xx = dx + dir * i - (dir < 0 ? 1 : 0), yy = dy - i * 0.45;
      R(xx, yy - half, 1, half * 2, c);
      if (i > 0 && i < len - 1) { R(xx, yy - half, 1, Math.max(0.5, half * 0.7), hi); R(xx, yy, 1, 0.5, vein); }
    }
  };
  const coarse = kind === 'coarse';
  const lc: RGBA = coarse ? [0.13, 0.28, 0.18, 1] : [0.36, 0.62, 0.27, 1];
  const lh: RGBA = coarse ? [0.2, 0.37, 0.22, 1] : [0.56, 0.78, 0.36, 1];
  const lv: RGBA = coarse ? [0.09, 0.2, 0.13, 1] : [0.28, 0.5, 0.22, 1];
  R(0, -13, 1, 13, [0.32, 0.46, 0.2, 1]);
  if (coarse) { leaf(0, -3, 9, -1, lc, lh, lv); leaf(1, -6, 9, 1, lc, lh, lv); leaf(0, -10, 8, -1, lc, lh, lv); return; }
  // The bud: silver-green, furred tip.
  R(-1, -20, 3, 8, [0.72, 0.84, 0.74, 1]); R(0, -21, 1, 2, [0.94, 1, 0.94, 1]); R(-1, -19, 1, 5, [0.86, 0.95, 0.88, 1]);
  if (kind === 'bud') { glowDots(f, x, y - 20 * s, s, a); return; }
  leaf(1, -10, 9, 1, lc, lh, lv);              // the flag's one leaf
  if (kind === 'pair') leaf(0, -6, 9, -1, lc, lh, lv);
}

function glowDots(f: UiFrame, x: number, y: number, s: number, a: number): void {
  for (const [dx, dy] of [[-3, -2], [3, -3], [0, -5]] as const) f.draw.rect(Math.round(x + dx * s), Math.round(y + dy * s), 1, 1, [1, 1, 1, 0.8 * a]);
}

// ================================================================ tasting
export class TasteGame implements Minigame {
  private readonly cups: Cup[];
  private c: Cultivar | null = null;
  private g: number | null = null;
  private notes = false;
  private reveal: { k: number; t: number; okC: boolean; okG: boolean } | null = null;
  private answered: { c: Cultivar; g: number }[] = [];

  constructor(private readonly v: PlayView<TasteRun>) {
    const r = v.run();
    this.cups = cups(r?.seed ?? 1, r?.tc ?? 0);
  }

  hint(): string { return 'Two remarks name the cultivar. The Return names the grade.'; }
  status(): string { return `Cup ${Math.min(9, this.answered.length + 1)} of 9`; }

  update(dt: number): void {
    if (this.reveal) { this.reveal.t += dt; if (this.reveal.t > 1.6) this.reveal = null; }
    const r = this.v.run();
    if (r && r.answers.length >= 9 && !this.reveal) this.v.finish();
  }

  draw(f: UiFrame, area: Rect): void {
    const k = Math.min(this.answered.length, 8);
    const cup = this.cups[this.reveal ? this.reveal.k : k]!;
    // Left: the cup and Ysolde's remarks.
    const lw = 170;
    f.draw.rect(area.x, area.y, area.w, area.h, [0.93, 0.89, 0.8, 1]);
    f.draw.rect(area.x, area.y, lw, area.h, [0.88, 0.83, 0.72, 1]);
    const cx = area.x + 30, cy = area.y + 28;
    disc(f, cx, cy + 6, 17, [0.78, 0.76, 0.72, 1]);
    disc(f, cx, cy + 4, 15, [0.98, 0.98, 0.96, 1]);
    const liquor: RGBA = !cup.said.includes('liquor') && !this.reveal ? [0.8, 0.78, 0.74, 1]
      : cup.cultivar === 'silvertip' || cup.cultivar === 'kettlewick' ? [0.92, 0.82, 0.48, 1]
        : cup.cultivar === 'cloud_needle' || cup.cultivar === 'red_terrace' ? [0.76, 0.42, 0.2, 1] : [0.36, 0.56, 0.3, 1];
    disc(f, cx, cy + 3, 11, liquor);
    if (!this.v.game.settings.get<boolean>('reduceMotion', false)) for (let i = 0; i < 3; i++) {
      const sx = cx - 6 + i * 6 + Math.round(Math.sin(this.v.game.now * 2 + i) * 2), sy = cy - 14 - ((this.v.game.now * 8 + i * 5) % 10);
      f.draw.rect(sx, sy, 1, 3, [1, 1, 1, 0.45]);
    }
    f.text(`Cup ${(this.reveal ? this.reveal.k : k) + 1}`, cx + 24, area.y + 8, { font: 'body', color: 'ink.0' });
    f.text('Madam Ysolde:', cx + 24, area.y + 20, { font: 'small', color: 'vermilion.1' });
    let y = area.y + 50;
    const order: ('leaf' | 'liquor' | 'nose')[] = ['leaf', 'liquor', 'nose'];
    for (const j of order) {
      const said = cup.said.includes(j) || !!this.reveal;
      const label = j === 'leaf' ? 'Leaf' : j === 'liquor' ? 'Liquor' : 'Nose';
      f.text(`{b}${label}{/b}`, area.x + 6, y, { font: 'small', color: said ? 'ink.0' : 'ink.1' });
      const m = f.text(said ? traitOf(cup.cultivar, j).text : '"…" (she says nothing)', area.x + 40, y, { font: 'small', color: said ? 'ink.0' : 'ink.1', wrap: lw - 44 });
      y += Math.max(10, m.h) + 3;
    }
    f.text('{b}Return{/b}', area.x + 6, y, { font: 'small', color: 'ink.0' });
    const m = f.text(RETURN_TEXT[cup.grade]!, area.x + 40, y, { font: 'small', color: 'ink.0', wrap: lw - 44 });
    y += m.h + 4;
    // Madam Ysolde herself, judging.
    if (this.v.game.sprites?.has('portrait.ysolde') && area.y + area.h - y > 52) {
      const px = area.x + lw - 54, py = area.y + area.h - 50;
      f.draw.sprite('portrait.ysolde', px, py, { topLeft: true, frame: 0 });
    }
    if (cup.posy && !this.reveal) f.text(`Posy, from her chair: "It's ${CULTIVAR_NAMES[cup.posy]}!"`, area.x + 6, y, { font: 'small', color: 'tea.1', wrap: lw - 10 });

    // Right: answers or notes.
    const rx = area.x + lw + 6, rw = area.w - lw - 10;
    if (this.reveal) {
      const ok = (b: boolean): string => (b ? '{c:tea.2}right{/c}' : '{c:vermilion.1}wrong{/c}');
      f.text(`{b}${CULTIVAR_NAMES[cup.cultivar]}{/b} ${ok(this.reveal.okC)}`, rx + rw / 2, area.y + 50, { font: 'body', color: 'ink.0', align: 'center' });
      f.text(`${GRADES[cup.grade]} grade ${ok(this.reveal.okG)}`, rx + rw / 2, area.y + 66, { font: 'body', color: 'ink.0', align: 'center' });
      f.text(this.reveal.okC && this.reveal.okG ? '"…Adequate."' : this.reveal.okC || this.reveal.okG ? '"Half. Halves are honest."' : '"It is honest. You are not."', rx + rw / 2, area.y + 88, { font: 'small', color: 'ink.1', align: 'center' });
      return;
    }
    if (f.button('notes', { x: rx + rw - 48, y: area.y + 2, w: 46, h: 14 }, this.notes ? 'Cups' : 'Notes', { tip: 'Ysolde\'s grading notes' })) this.notes = !this.notes;
    if (this.notes) { this.drawNotes(f, rx, area.y + 18, rw); return; }
    f.text('Cultivar', rx, area.y + 4, { font: 'small', color: 'ink.1' });
    const bh = this.v.touch ? 20 : 17, bw = Math.floor((rw - 6) / 2);
    CULTIVARS.forEach((c, i) => {
      const x = rx + (i % 2) * (bw + 4), yy = area.y + 18 + Math.floor(i / 2) * (bh + 3);
      const grey = cup.grey === c;
      if (this.c === c) f.draw.rect(x - 2, yy - 2, bw + 4, bh + 4, alpha(C.amber, 0.9));
      if (f.button(`c${c}`, { x, y: yy, w: bw, h: bh }, CULTIVAR_NAMES[c], { disabled: grey, tip: grey ? 'Your Teacraft says: not this one.' : undefined })) this.c = c;
    });
    const gy = area.y + 18 + 3 * (bh + 3) + 12;
    f.text('Grade', rx, gy - 10, { font: 'small', color: 'ink.1' });
    const gw = Math.floor((rw - 9) / 4);
    GRADES.forEach((gname, i) => {
      const x = rx + i * (gw + 3);
      if (this.g === i) f.draw.rect(x - 2, gy - 2, gw + 4, bh + 4, alpha(C.amber, 0.9));
      if (f.button(`g${i}`, { x, y: gy, w: gw, h: bh }, gname)) this.g = i;
    });
    const ready = this.c !== null && this.g !== null;
    if (f.button('pour', { x: rx + rw / 2 - 40, y: gy + bh + 6, w: 80, h: bh }, k >= 8 ? 'Last cup' : 'Next cup', { disabled: !ready })) this.answer(k);
  }

  private drawNotes(f: UiFrame, x: number, y: number, w: number): void {
    f.text('{b}Ysolde\'s notes{/b} (each remark fits two)', x, y, { font: 'small', color: 'ink.0' });
    let yy = y + 12;
    for (const c of CULTIVARS) {
      f.text(`{b}${CULTIVAR_NAMES[c]}{/b}`, x, yy, { font: 'small', color: 'ink.0' });
      f.text(`${traitOf(c, 'leaf').tag}, ${traitOf(c, 'liquor').tag}, ${traitOf(c, 'nose').tag}`, x + w, yy, { font: 'small', color: 'ink.1', align: 'right' });
      yy += 11;
    }
    yy += 3;
    f.text('Return: none Kitchen, brief Guest, warm Festival, a full minute Lantern', x, yy, { font: 'small', color: 'ink.1', wrap: w });
    void TRAITS;
  }

  private answer(k: number): void {
    if (this.c === null || this.g === null) return;
    const cup = this.cups[k]!;
    const a = { c: this.c, g: this.g };
    this.answered.push(a);
    this.reveal = { k, t: 0, okC: a.c === cup.cultivar, okG: a.g === cup.grade };
    try { this.v.game.audio?.sfx(this.reveal.okC && this.reveal.okG ? 'harvest.quality' : this.reveal.okC || this.reveal.okG ? 'ui.confirm' : 'ui.invalid', { local: true }); } catch { /* */ }
    this.c = null; this.g = null;
    void this.v.send(a);
  }
}

export { pop };
