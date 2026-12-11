/**
 * Harvest Table minigames (client): the dish picker (potluck), Setting the Table, and the Chestnut Roast.
 * They render the same pure logic the authority scores (potluck.ts, table-setting.ts, chestnut-roast.ts).
 */
import type { ItemStack, Rect, RGBA } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import type { Minigame, PlayView } from '../../core/types';
import { C, alpha, disc, frame, glow } from '../../core/draw';
import { sfx } from '../stage';
import { createChestnutRoast, nutLook, pullNut, stepChestnutRoast, REPLAY_DT, type ChestnutRoast, type NutResult } from './chestnut-roast';
import { createTableSetting, orderLine, pickDish, readyToServe, serveGuest, stepTableSetting, type TableSetting, type TsDish, type TsGuest } from './table-setting';

// ── potluck: pick a dish ────────────────────────────────────────────────────────────────────────────────────────

export interface PotluckRun { seed: number; dish: { id: string; name: string; quality: number } | null; skipped?: boolean; warmth: number; book: number; [k: string]: unknown }

export function isDish(view: { game: PlayView<unknown>['game'] }, s: ItemStack | null): boolean {
  if (!s) return false;
  const d = view.game.content.items.find(s.id);
  return !!d && d.category === 'cooked' && !!d.tags?.includes('dish');
}

export class PotluckPicker implements Minigame {
  private sel = -1;
  private sent = false;
  constructor(private readonly v: PlayView<PotluckRun>) {}
  hint(): string { return this.v.run()?.dish ? 'The judges come round at one o\'clock.' : 'Choose one cooked dish to set on the long table.'; }
  status(): string { const r = this.v.run(); return r?.dish ? r.dish.name : 'Bring a dish'; }
  draw(f: UiFrame, a: Rect): void {
    const run = this.v.run();
    f.draw.rect(a.x, a.y, a.w, a.h, [0.5, 0.33, 0.2, 1]);
    for (let y = a.y + 6; y < a.y + a.h; y += 12) f.draw.rect(a.x, y, a.w, 1, [0.42, 0.27, 0.16, 1]);
    if (run?.dish) {
      // the plate on the table
      const cx = a.x + a.w / 2, cy = a.y + a.h / 2 - 6;
      disc(f, cx, cy + 4, 30, alpha(C.ink, 0.25));
      disc(f, cx, cy, 30, [0.93, 0.9, 0.82, 1]); disc(f, cx, cy, 24, [0.86, 0.82, 0.72, 1]);
      f.item({ id: run.dish.id, qty: 1, ...(run.dish.quality ? { quality: run.dish.quality as 0 } : {}) }, cx - 16, cy - 16, { scale: 2, qty: false });
      f.text(`{b}${run.dish.name}{/b} is on the table.`, cx, a.y + a.h - 34, { align: 'center', color: 'paper.4', outline: 'ink.0' });
      f.text('Berto, Posy and Elder Oriel judge at one. Kindly.', cx, a.y + a.h - 20, { font: 'small', align: 'center', color: 'paper.3', outline: 'ink.0' });
      return;
    }
    if (run?.skipped) { f.text('You came to eat. That counts.', a.x + a.w / 2, a.y + a.h / 2, { align: 'center', color: 'paper.4', outline: 'ink.0' }); return; }
    const inv = this.v.player.inventory;
    const dishes: number[] = [];
    for (let i = 0; i < inv.size; i++) if (isDish(this.v, inv.get(i))) dishes.push(i);
    const pitch = f.touch ? 24 : 22;
    const cols = Math.max(1, Math.floor((a.w * 0.55) / pitch));
    f.text('Your cooked dishes', a.x + 8, a.y + 6, { font: 'small', color: 'paper.4', outline: 'ink.0' });
    dishes.forEach((slot, k) => {
      const x = a.x + 8 + (k % cols) * pitch, y = a.y + 18 + Math.floor(k / cols) * pitch;
      const r = f.slot(`dish${slot}`, { x, y, w: pitch - 2, h: pitch - 2 }, inv.get(slot), { selected: this.sel === slot });
      if (r.clicked) { this.sel = slot; sfx(this.v.game, 'ui.pick'); }
    });
    const px = a.x + Math.round(a.w * 0.58), pw = a.w - (px - a.x) - 8;
    f.panel({ x: px, y: a.y + 6, w: pw, h: a.h - 12 }, 'paper');
    const st = this.sel >= 0 ? inv.get(this.sel) : null;
    if (!dishes.length) {
      f.text('No cooked dish in your bag. The stall sells Oben\'s Pot — or just come and eat.', px + 8, a.y + 14, { font: 'small', wrap: pw - 16, color: 'ink.1' });
      if (f.button('eat', { x: px + 10, y: a.y + a.h - 34, w: pw - 20, h: 20 }, 'Just eat')) { if (!this.sent) { this.sent = true; void this.v.send({ skip: true }); } }
      return;
    }
    if (!st || !isDish(this.v, st)) { f.text('Tap a dish to look at it.', px + 8, a.y + 14, { font: 'small', wrap: pw - 16, color: 'ink.1' }); return; }
    const def = this.v.game.content.items.find(st.id)!;
    f.item(st, px + 8, a.y + 12, { qty: false });
    f.text(`{b}${def.name}{/b}`, px + 28, a.y + 16, { font: 'body', color: 'ink.0', wrap: pw - 34 });
    f.text(def.description, px + 8, a.y + 34, { font: 'small', color: 'ink.1', wrap: pw - 16 });
    if (f.button('place', { x: px + 10, y: a.y + a.h - 34, w: pw - 20, h: 20 }, 'Set it on the table', { disabled: this.sent })) {
      this.sent = true; sfx(this.v.game, 'ui.drop');
      void this.v.send({ slot: this.sel }).then((r) => { if (r === null) this.sent = false; });
    }
  }
}

// ── Setting the Table ───────────────────────────────────────────────────────────────────────────────────────────

export interface TableRun { seed: number; guests: TsGuest[]; dishes: TsDish[]; serves: { dish: number; guest: number }[]; [k: string]: unknown }

export class TableSettingGame implements Minigame {
  private st: TableSetting | null = null;
  constructor(private readonly v: PlayView<TableRun>) {}
  private state(): TableSetting | null {
    if (this.st) return this.st;
    const r = this.v.run(); if (!r) return null;
    this.st = createTableSetting(r.seed, r.guests.map((g) => ({ ...g })), r.dishes.map((d) => ({ ...d })));
    return this.st;
  }
  update(dt: number): void {
    const st = this.state(); if (!st) return;
    const ev = stepTableSetting(st, dt);
    if (ev === 'call') sfx(this.v.game, 'ui.say');
    if (ev === 'round') sfx(this.v.game, 'bell.hand');
    if (ev === 'done') this.v.finish();
  }
  status(): string { const st = this.state(); return st ? `Right ${st.correct} / ${st.total}` : ''; }
  hint(): string {
    const st = this.state(); if (!st) return '';
    if (st.phase === 'listen') return 'Listen to Maribel\'s orders…';
    if (st.phase === 'serve') return st.carrying < 0 ? 'Take a dish from the pass.' : 'Now tap the guest who asked for it.';
    if (st.phase === 'done') return 'Every place set!';
    return 'Next round…';
  }
  draw(f: UiFrame, a: Rect): void {
    const st = this.state(); if (!st) return;
    const g = this.v.game;
    // the square in autumn: cobbles + the long table
    f.draw.rect(a.x, a.y, a.w, a.h, [0.45, 0.43, 0.47, 1]);
    for (let y = a.y; y < a.y + a.h; y += 8) for (let x = a.x + ((y / 8) % 2) * 6; x < a.x + a.w; x += 12) f.draw.rect(x, y, 10, 6, [0.5, 0.48, 0.52, 1]);
    const n = st.guests.length, gw = Math.min(56, Math.floor((a.w - 16) / n));
    const gx0 = a.x + Math.round((a.w - gw * n) / 2);
    const tableY = a.y + 62;
    f.draw.rect(gx0 - 6, tableY, gw * n + 12, 26, [0.55, 0.35, 0.2, 1]);
    f.draw.rect(gx0 - 6, tableY, gw * n + 12, 3, [0.7, 0.48, 0.28, 1]);
    f.draw.rect(gx0 - 6, tableY + 26, gw * n + 12, 3, [0.35, 0.2, 0.12, 1]);
    st.guests.forEach((guest, i) => {
      const x = gx0 + i * gw;
      const hit = f.hit(`guest${i}`, { x, y: a.y + 4, w: gw - 2, h: tableY + 24 - a.y - 4 }, { focusable: true });
      const order = st.orders.find((o) => o.guest === i);
      const pid = `portrait.${guest.npc}`;
      if (g.sprites?.has(pid)) f.sprite(pid, x + (gw - 48) / 2, a.y + 10, { frame: st.last?.guest === i && st.last.ok ? 1 : 0 });
      else { f.draw.rect(x + 6, a.y + 14, gw - 14, 40, [0.8, 0.7, 0.55, 1]); }
      if (hit.focused || (hit.hovered && st.carrying >= 0)) frame(f, x, a.y + 6, gw - 2, tableY - a.y - 4, C.gold);
      f.text(guest.name, x + gw / 2, tableY - 10, { font: 'small', align: 'center', color: 'paper.4', outline: 'ink.0' });
      // the plate at their place
      disc(f, x + gw / 2, tableY + 13, 9, [0.93, 0.9, 0.82, 1]);
      if (order?.served) {
        const d = st.dishes[order.dish];
        if (d) f.item({ id: d.id, qty: 1 }, x + gw / 2 - 8, tableY + 5, { qty: false });
      }
      if (st.last && st.last.guest === i) {
        const k = 1 - st.last.t / 1.4;
        f.text(st.last.ok ? 'Lovely!' : order?.served === 'wrong' ? 'Not mine…' : 'No, thank you.', x + gw / 2, a.y + 2, { font: 'small', align: 'center', color: st.last.ok ? 'tea.4' : 'vermilion.4', outline: 'ink.0', alpha: k });
      }
      if (hit.clicked && st.phase === 'serve' && st.carrying >= 0) {
        const dish = st.carrying;
        const res = serveGuest(st, i);
        if (res !== 'none') { sfx(g, res === 'right' ? 'harvest.pop.3' : 'ui.invalid'); void this.v.send({ dish, guest: i }); }
        if ((st.phase as string) === 'between' && st.round >= st.rounds.length - 1) this.v.finish();
      }
    });
    // the kitchen pass (bottom)
    const passY = a.y + a.h - 40;
    f.draw.rect(a.x + 4, passY - 4, a.w - 8, 40, [0.32, 0.22, 0.16, 1]);
    f.text('Kitchen pass', a.x + 10, passY - 2, { font: 'small', color: 'paper.3' });
    const pitch = f.touch ? 26 : 24;
    const px0 = a.x + 90;
    st.dishes.forEach((d, i) => {
      const r = f.slot(`pass${i}`, { x: px0 + i * (pitch + 14), y: passY + 6, w: pitch, h: pitch }, { id: d.id, qty: 1 }, { selected: st.carrying === i, disabled: st.phase !== 'serve' });
      if (r.clicked && pickDish(st, i)) sfx(g, 'ui.pick');
    });
    // Maribel's call
    if (st.phase === 'listen' && st.orders[st.calling]) {
      const line = orderLine(st, st.orders[st.calling]!);
      const bw = Math.min(a.w - 40, f.measure(line).w + 24);
      const bx = a.x + (a.w - bw) / 2, by = tableY + 32;
      f.panel({ x: bx, y: by, w: bw, h: 18 }, 'paper');
      f.text(line, bx + bw / 2, by + 5, { align: 'center', color: 'ink.0' });
      f.text('Maribel', bx + 4, by - 8, { font: 'small', color: 'amber.4', outline: 'ink.0' });
      if (st.calling === st.orders.length - 1 && f.button('gotit', { x: bx + bw + 4, y: by, w: 40, h: 18 }, 'Got it')) readyToServe(st);
    }
  }
}

// ── Chestnut Roast (and the egg race, same engine) ───────────────────────────────────────────────────────────────

export interface RoastRun { seed: number; pulls: { i: number; t: number }[]; [k: string]: unknown }

const RESULT_TEXT: Record<NutResult, [string, string]> = { raw: ['Raw!', 'vermilion.4'], perfect: ['Perfect!', 'amber.4'], good: ['Good', 'tea.4'], burnt: ['Burnt…', 'stone.4'] };

export class RoastGame implements Minigame {
  private st: ChestnutRoast | null = null;
  private pops: { i: number; t: number; text: string; color: string }[] = [];
  private shake = 0;
  constructor(private readonly v: PlayView<RoastRun>, private readonly opts: { slots: number; seconds: number; refill: boolean; sprite: string; noun: string }) {}
  private state(): ChestnutRoast | null {
    if (this.st) return this.st;
    const r = this.v.run(); if (!r) return null;
    this.st = createChestnutRoast(r.seed, this.opts.seconds, this.opts.slots, this.opts.refill);
    return this.st;
  }
  update(dt: number): void {
    const st = this.state(); if (!st) return;
    this.shake += dt;
    const target = Math.min(this.v.elapsed(), st.duration + REPLAY_DT);
    let guard = 0;
    while (st.t + REPLAY_DT <= target && !st.done && guard++ < 20) {
      const popped = stepChestnutRoast(st, REPLAY_DT);
      if (popped.length) sfx(this.v.game, 'hazard.ember');
    }
    if (st.done) this.v.finish();
    for (const p of this.pops) p.t += dt;
    this.pops = this.pops.filter((p) => p.t < 1.2);
  }
  status(): string { const st = this.state(); return st ? `${st.score} pts, ${st.counts.perfect} perfect` : ''; }
  hint(): string { return `Tap a ${this.opts.noun} the moment it pops — not before, not burnt.`; }
  draw(f: UiFrame, a: Rect): void {
    const st = this.state(); if (!st) return;
    const g = this.v.game;
    f.draw.rect(a.x, a.y, a.w, a.h, [0.12, 0.09, 0.12, 1]);
    // brazier: iron rim, coals glowing
    const bw = Math.min(a.w - 40, st.nuts.length * 52 + 20), bx = a.x + (a.w - bw) / 2, by = a.y + 60;
    f.draw.rect(bx - 6, by + 40, bw + 12, 10, [0.22, 0.22, 0.27, 1]);
    for (let k = 0; k < 3; k++) f.draw.rect(bx + 10 + k * (bw - 20) / 2, by + 50, 4, 40, [0.18, 0.18, 0.22, 1]);
    f.draw.rect(bx, by + 18, bw, 24, [0.35, 0.1, 0.06, 1]);
    for (let x = bx + 2; x < bx + bw - 4; x += 7) {
      const fl = 0.6 + 0.4 * Math.sin(this.shake * 3 + x * 0.7);
      f.draw.rect(x, by + 24 + ((x / 7) % 3), 5, 4, [0.95, 0.4 + 0.25 * fl, 0.1, 1] as RGBA);
    }
    glow(f, bx + bw / 2, by + 30, Math.round(bw / 5), C.amber, 0.3);
    const spacing = bw / st.nuts.length;
    st.nuts.forEach((n, i) => {
      const cx = bx + spacing * (i + 0.5), cy = by + 14;
      const look = nutLook(n);
      const hit = f.hit(`nut${i}`, { x: cx - spacing / 2 + 2, y: cy - 26, w: spacing - 4, h: 46 }, { focusable: true });
      if (hit.focused) frame(f, cx - spacing / 2 + 2, cy - 26, spacing - 4, 46, C.gold);
      if (look !== 'empty') {
        const fr = look === 'raw' ? 0 : look === 'shiver' ? 1 : look === 'popped' ? 2 : look === 'smoking' ? 3 : 4;
        const jig = look === 'shiver' ? Math.round(Math.sin(this.shake * 40 + i) * 1.4) : 0;
        f.sprite(this.opts.sprite, cx - 15 + jig, cy - 12, { frame: fr, scale: 3 });
        if (look === 'popped') glow(f, cx, cy - 2, 14, C.gold, 0.5);
        if (look === 'smoking' || look === 'charred') for (let k = 0; k < 3; k++) {
          const ph = (this.shake * 0.6 + k / 3 + i * 0.13) % 1;
          disc(f, cx - 4 + k * 4 + Math.sin(ph * 6) * 3, cy - 16 - ph * 26, 2 + Math.round(ph * 3), alpha([0.55, 0.55, 0.58, 1], 0.6 * (1 - ph)));
        }
      }
      if (hit.clicked && !st.done) {
        const t = st.t;
        const res = pullNut(st, i);
        if (res) {
          sfx(g, res === 'perfect' ? 'harvest.pop.5' : res === 'good' ? 'harvest.pop.2' : 'ui.invalid');
          const [text, color] = RESULT_TEXT[res];
          this.pops.push({ i, t: 0, text, color });
          void this.v.send({ i, t });
        }
      }
    });
    for (const p of this.pops) {
      const cx = bx + spacing * (p.i + 0.5);
      f.text(p.text, cx, by - 22 - p.t * 18, { align: 'center', color: p.color, outline: 'ink.0', alpha: 1 - p.t / 1.2 });
    }
    // tally basket
    f.text(`{c:amber.4}Perfect ${st.counts.perfect}{/c}   Good ${st.counts.good}   {c:vermilion.4}Raw ${st.counts.raw}{/c}   {c:stone.4}Burnt ${st.counts.burnt}{/c}`, a.x + a.w / 2, a.y + a.h - 14, { font: 'small', align: 'center', color: 'paper.4' });
  }
}
