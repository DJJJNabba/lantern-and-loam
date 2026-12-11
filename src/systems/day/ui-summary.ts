/**
 * The end-of-day summary screen ('day.summary'): night sky, date board, shipped categories tallying one by one with
 * item icons streaming into the ledger, the total counting up to a brass flourish, chimes old -> new, tomorrow's
 * forecast, level-ups and a line of almanac wisdom. Tap / confirm hurries the tally, a second press finishes it, the
 * next press dismisses (co-op: then shows who we are waiting for). Opened/closed by the system from 'day.night'.
 */
import type { Game } from '@/core/game';
import type { UiFrame } from '@/core/ui';
import { DAYS_PER_WEEK, type Rect } from '@/core/types';
import type { DayCore } from './core';
import { drawNightSky } from './sky';
import { FORECAST_LINE, SEASON_NAME, WEATHER_WORD, WEEKDAY_NAME } from './ledger';
import { CATEGORY_LABEL, type SummaryReport } from './types';
import { displayName, fmt } from './value';

export const SUMMARY_SCREEN = 'day.summary';
const ROW_H = 14;
const ICON_FLIGHT = 0.38;

interface Row { start: number; dur: number; icons: { at: number; id: string; quality: number; meta?: unknown }[] }
interface Timeline { rows: Row[]; totalAt: number; totalDur: number; chimesAt: number; sideAt: number; doneAt: number }
interface Spark { x: number; y: number; vx: number; vy: number; life: number }

const easeOut = (k: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);
const clamp01 = (k: number) => Math.min(1, Math.max(0, k));

function timeline(r: SummaryReport): Timeline {
  let t = 0.75;
  const rows: Row[] = r.lines.map((l) => {
    const n = Math.min(l.items.length, 9);
    const dur = Math.min(1.15, 0.45 + 0.08 * n);
    const icons = l.items.slice(0, n).map((it, j) => ({ at: t + (dur - ICON_FLIGHT) * (n > 1 ? j / (n - 1) : 0.5), id: it.id, quality: it.quality, meta: it.meta }));
    const row = { start: t, dur, icons };
    t += dur + 0.12;
    return row;
  });
  const totalAt = t + 0.1;
  const totalDur = r.total > 0 ? 1.15 : 0.3;
  const chimesAt = totalAt + totalDur + 0.35;
  const sideAt = chimesAt + 0.25;
  return { rows, totalAt, totalDur, chimesAt, sideAt, doneAt: sideAt + 0.5 };
}

export function registerSummaryScreen(game: Game, core: DayCore): void {
  let report: SummaryReport | null = null;
  let tl: Timeline | null = null;
  let t = 0, prevT = 0, speed = 1, presses = 0;
  let sentDismiss = false;
  let tickN = 0;
  let flourished = false;
  const sparks: Spark[] = [];
  const sfx = (id: string, o: { pitch?: number; volume?: number } = {}) => { try { game.audio?.sfx(id, { ...o, local: true }); } catch { /* optional */ } };
  const reduce = () => !!game.settings?.get('reduceMotion', false);

  const finished = () => !!tl && t >= tl.doneAt;
  const advance = () => {
    if (!tl) return;
    if (!finished()) {
      presses++;
      if (presses === 1) speed = 5;
      else { t = tl.doneAt; if (!flourished) { flourished = true; sfx('day.flourish'); } }
      sfx('ui.click', { volume: 0.5 });
      return;
    }
    if (!sentDismiss && report) {
      sentDismiss = true;
      sfx('ui.confirm');
      core.actions.dismiss({ dayIndex: report.dayIndex }).catch((e) => core.log('dismiss failed', e));
    }
  };

  const crossed = (at: number) => prevT < at && t >= at;

  game.ui.register({
    id: SUMMARY_SCREEN, modal: true, dim: false,
    onOpen() {
      report = core.night.value.report;
      tl = report ? timeline(report) : null;
      t = 0; prevT = 0; speed = 1; presses = 0; sentDismiss = false; tickN = 0; flourished = false; sparks.length = 0;
    },
    onBack() { advance(); return true; },
    draw(f) {
      const live = core.night.value.report;
      if (live && (!report || live.dayIndex !== report.dayIndex)) { report = live; tl = timeline(live); t = 0; prevT = 0; }
      prevT = t;
      t += f.dt * speed;
      drawSummary(f);
      prevT = t;
    },
  });

  function drawSummary(f: UiFrame): void {
    drawNightSky(f, game, f.age);
    const r = report, T = tl;
    if (!r || !T) return;
    if (f.hit('sky', { x: 0, y: 0, w: f.w, h: f.h }, { focusable: false }).clicked) advance();

    const s = f.safe;
    const ox = Math.floor(s.x + (s.w - 400) / 2), oy = Math.floor(s.y + (s.h - 216) / 2);
    const intro = easeOut(f.age / 0.45);

    // ---- header board: "Mistbloom 12"
    const title = `${SEASON_NAME[r.date.season]} ${r.date.day}`;
    const tw = f.measure(title, { font: 'title' }).w;
    const hw = Math.max(150, tw + 48);
    const hy = oy + 1 - Math.round((1 - intro) * 30);
    f.panel({ x: ox + 200 - hw / 2, y: hy, w: hw, h: 27 }, 'summary.header');
    f.text(title, ox + 200, hy + 7, { font: 'title', color: 'paper.4', outline: 'ink.0', align: 'center' });
    const wd = WEEKDAY_NAME[(r.date.day - 1) % DAYS_PER_WEEK];
    f.text(`${wd} night, Year ${r.date.year}`, ox + 200, oy + 30, { font: 'small', color: 'paper.3', align: 'center', alpha: intro });

    // ---- left: the ledger
    const L: Rect = { x: ox + 4, y: oy + 40 + Math.round((1 - intro) * 16), w: 238, h: 150 };
    f.panel(L, 'panel');
    const cx = L.x + 11, cw = L.w - 22;
    f.text('SHIPPED TONIGHT', cx, L.y + 9, { font: 'small', color: 'ink.1' });
    const valueX = cx + cw;
    let y = L.y + 20;
    if (!r.lines.length) {
      f.text('The crate went out empty tonight.', L.x + L.w / 2, y + 30, { color: 'ink.1', align: 'center', alpha: clamp01((t - 0.5) / 0.4) });
      f.text('{c:ink.2}Fill it before bed and the buyers collect at dawn.{/c}', L.x + L.w / 2, y + 44, { font: 'small', align: 'center', alpha: clamp01((t - 0.7) / 0.4) });
    }
    r.lines.forEach((line, i) => {
      const row = T.rows[i];
      const k = clamp01((t - row.start) / row.dur);
      const appear = clamp01((t - row.start + 0.15) / 0.2);
      if (appear <= 0) return;
      const ry = y + i * ROW_H;
      const slide = Math.round((1 - easeOut(appear)) * -10);
      const top = line.items[0];
      if (top) f.item({ id: top.id, qty: 1, quality: 0, ...(top.meta ? { meta: top.meta } : {}) } as never, cx + slide, ry - 3, { alpha: appear, qty: false });
      f.text(CATEGORY_LABEL[line.cat], cx + 20 + slide, ry, { color: 'ink.0', alpha: appear });
      const count = line.items.reduce((a, b) => a + b.qty, 0);
      f.text(`×${fmt(count)}`, cx + 74 + slide, ry + 2, { font: 'small', color: 'ink.1', alpha: appear });
      // dotted leader
      const dots = game.ui.color('paper.1');
      for (let dx = cx + 98; dx < valueX - 46; dx += 4) f.draw.rect(dx, ry + 7, 1, 1, [dots[0], dots[1], dots[2], appear]);
      const shown = Math.round(line.total * easeOut(k));
      f.text(fmt(shown), valueX, ry, { color: k >= 1 ? 'straw.0' : 'ink.0', align: 'right', alpha: appear });
      // streaming icons
      for (const ic of row.icons) {
        const q = (t - ic.at) / ICON_FLIGHT;
        if (crossed(ic.at + ICON_FLIGHT)) { tickN++; sfx('day.tick', { pitch: Math.min(1.9, 1 + tickN * 0.035), volume: speed > 1 ? 0.25 : 0.42 }); }
        if (q <= 0 || q >= 1) continue;
        const x0 = cx + 20, x1 = valueX - 26;
        const ix = x0 + (x1 - x0) * easeOut(q);
        const hop = reduce() ? 0 : Math.sin(q * Math.PI) * 7;
        f.item({ id: ic.id, qty: 1, quality: ic.quality as 0, ...(ic.meta ? { meta: ic.meta } : {}) } as never, Math.round(ix), Math.round(ry - 3 - hop), { alpha: q < 0.8 ? 1 : (1 - q) / 0.2, qty: false });
      }
      if (crossed(row.start + row.dur)) sfx('ui.coin', { volume: 0.35, pitch: 1 + i * 0.06 });
    });

    // ---- total
    const ty = L.y + 20 + Math.max(4, r.lines.length) * ROW_H + 2;
    const tk = clamp01((t - T.totalAt) / T.totalDur);
    const tAppear = clamp01((t - T.totalAt + 0.2) / 0.25);
    if (tAppear > 0) {
      f.panel({ x: cx - 2, y: ty, w: cw + 4, h: 5 }, 'divider');
      f.text('Total', cx, ty + 7, { font: 'title', color: 'ink.0', alpha: tAppear });
      const shown = Math.round(r.total * (1 - Math.pow(1 - tk, 2.2)));
      const label = fmt(shown);
      const lw = f.measure(label, { font: 'title' }).w;
      const bump = tk >= 1 && !reduce() ? Math.max(0, 1 - (t - T.totalAt - T.totalDur) / 0.25) : 0;
      f.text(label, valueX, ty + 7 - Math.round(bump * 3), { font: 'title', color: tk >= 1 ? 'vermilion.2' : 'ink.0', align: 'right', alpha: tAppear });
      f.sprite('ui.icon.coin', valueX - lw - 16, ty + 9, { alpha: tAppear });
      if (tk > 0 && tk < 1 && Math.floor(prevT * 16) !== Math.floor(t * 16)) { tickN++; sfx('day.tick', { pitch: 1 + tk * 0.8, volume: 0.3 }); }
      if (crossed(T.totalAt + T.totalDur) && !flourished) {
        flourished = true;
        sfx(r.total > 0 ? 'day.flourish' : 'ui.page');
        if (r.total > 0) for (let i = 0; i < 14; i++) {
          const a = (i / 14) * Math.PI * 2;
          sparks.push({ x: valueX - lw / 2, y: ty + 14, vx: Math.cos(a) * (30 + Math.random() * 30), vy: Math.sin(a) * (24 + Math.random() * 20) - 18, life: 0.7 + Math.random() * 0.4 });
        }
      }
    }
    // chimes old -> new
    const cA = clamp01((t - T.chimesAt) / 0.3);
    if (cA > 0) {
      f.sprite('ui.icon.coin', cx, ty + 26, { alpha: cA });
      f.text(`Chimes  {c:ink.1}${fmt(r.before)}{/c}  →  {c:straw.0}{b}${fmt(r.after)}{/b}{/c}`, cx + 15, ty + 27, { color: 'ink.0', alpha: cA });
    }

    // ---- right: tomorrow, level-ups, wisdom
    const R: Rect = { x: ox + 248, y: oy + 40 + Math.round((1 - intro) * 16), w: 148, h: 150 };
    const sA = clamp01((t - T.sideAt) / 0.35);
    f.panel(R, 'paper');
    const rx = R.x + 8, rw = R.w - 16;
    f.text('TOMORROW', rx, R.y + 7, { font: 'small', color: 'ink.1' });
    f.sprite(`ui.icon.weather.${r.forecast}`, rx, R.y + 16 + Math.round((1 - easeOut(sA)) * 4), { scale: 2, alpha: sA });
    f.text(`{b}${WEATHER_WORD[r.forecast]}{/b}`, rx + 30, R.y + 17, { color: 'ink.0', alpha: sA });
    f.text(FORECAST_LINE[r.forecast], rx + 30, R.y + 28, { font: 'small', color: 'ink.1', wrap: rw - 30, alpha: sA });
    let ry2 = R.y + 46;
    const best = r.lines.flatMap((l) => l.items).sort((a, b) => b.value - a.value)[0];
    if (best && !r.levelUps.length) {
      const bA = clamp01((t - T.sideAt - 0.15) / 0.35);
      f.text('PRIDE OF THE CRATE', rx, ry2, { font: 'small', color: 'ink.1', alpha: bA });
      f.item({ id: best.id, qty: 1, quality: best.quality as 0, ...(best.meta ? { meta: best.meta } : {}) } as never, rx, ry2 + 9, { alpha: bA, qty: false });
      const nm = displayName({ id: best.id, qty: 1, ...(best.meta ? { meta: best.meta } : {}) }, core.find);
      f.text(nm, rx + 19, ry2 + 9, { color: 'ink.0', alpha: bA });
      f.text(`×${fmt(best.qty)}  {c:straw.0}${fmt(best.value)}{/c}`, rx + 19, ry2 + 19, { font: 'small', color: 'ink.1', alpha: bA });
      ry2 += 32;
    }
    if (r.levelUps.length) {
      f.text('GROWN TODAY', rx, ry2, { font: 'small', color: 'ink.1', alpha: sA });
      ry2 += 9;
      for (const lu of r.levelUps.slice(0, 3)) {
        f.sprite('ui.icon.star', rx, ry2 - 1, { alpha: sA });
        const who = (game.players?.all().length ?? 1) > 1 ? `${lu.name}: ` : '';
        f.text(`${who}${lu.skillName} {c:vermilion.2}{b}${lu.level}{/b}{/c}`, rx + 14, ry2, { color: 'ink.0', alpha: sA });
        if (crossed(T.sideAt + 0.1)) sfx('level.up', { volume: 0.6 });
        ry2 += 11;
      }
      ry2 += 2;
    }
    if (r.wisdom) {
      const wy = Math.max(ry2 + 2, R.y + 64);
      const wA = sA * clamp01((t - T.sideAt - 0.3) / 0.5);
      if (wA > 0.3) f.panel({ x: rx, y: wy, w: rw, h: 5 }, 'divider');
      const wt = f.text(`“${r.wisdom}”`, rx + 1, wy + 9, { color: 'ink.1', wrap: rw - 2, alpha: wA });
      f.text('— the almanac', rx + rw, Math.min(R.y + R.h - 13, wy + 11 + wt.h), { font: 'small', color: 'ink.2', align: 'right', alpha: wA });
    }

    // ---- sparkles
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.life -= f.dt; p.x += p.vx * f.dt; p.y += p.vy * f.dt; p.vy += 60 * f.dt; p.vx *= 0.96;
      if (p.life <= 0) { sparks.splice(i, 1); continue; }
      f.sprite('ui.icon.star', Math.round(p.x) - 6, Math.round(p.y) - 6, { alpha: Math.min(1, p.life * 2) });
    }

    // ---- bottom row: co-op status + the button
    const by = oy + 196, bh = f.touch ? 20 : 18;
    const n = core.night.value;
    const players = game.players?.all() ?? [];
    if (players.length > 1) {
      let px = ox + 6;
      for (const p of players) {
        const ok = !!n.dismissed[p.id];
        const label = `${p.name}`;
        const w = f.measure(label, { font: 'small' }).w + 18;
        f.panel({ x: px, y: by + 2, w, h: 14 }, 'dark');
        f.sprite(ok ? 'ui.icon.check' : 'ui.icon.clock', px + 2, by + 3, { alpha: ok ? 1 : 0.6 });
        f.text(label, px + 15, by + 6, { font: 'small', color: ok ? 'paper.4' : 'paper.2' });
        px += w + 4;
      }
    }
    const done = finished();
    const mine = !!n.dismissed[game.net.localId] || sentDismiss;
    let label = done ? 'Good night' : presses === 0 ? 'Hurry' : 'Finish';
    if (mine) {
      const waiting = players.filter((p) => !n.dismissed[p.id]).map((p) => p.name);
      label = waiting.length ? `Waiting for ${waiting.slice(0, 2).join(', ')}${waiting.length > 2 ? '…' : ''}` : 'Dawn is coming…';
    }
    const bw = Math.max(96, f.measure(label).w + 20);
    if (f.age < 0.05) f.focus('next');
    if (f.button('next', { x: ox + 396 - bw, y: by, w: bw, h: bh }, label, { disabled: mine, tip: done ? 'Go to the next morning' : 'Skip the tally' })) advance();
  }
}

