/** Journal page: quest list (main story pinned first) + detail pane with checklist, giver, rewards and Track. */
import type { Rect } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import type { QuestsRuntime } from '../index';
import { objectiveItem, objectiveLabel } from '../objectives';
import { visibleRewards } from '../rewards';
import { clamp, col, disc, kindIcon, rewardCards, stamp } from './common';

/** Local (cosmetic) journal state. */
export interface JournalView { selected: string | null; showDone: boolean }

const KIND_LABEL: Record<string, string> = { main: 'The Lantern Story', side: 'Favours', request: 'Notice-board requests' };

type Row = { kind: 'head'; label: string } | { kind: 'quest'; id: string } | { kind: 'toggle'; n: number };

export function drawJournal(f: UiFrame, area: Rect, rt: QuestsRuntime, v: JournalView): void {
  const { engine, game } = rt;
  const active = engine.active();
  const done = engine.completed();
  if (v.selected && engine.state(v.selected) === 'not_started') v.selected = null;
  if (!v.selected) v.selected = rt.tracked() ?? active[0] ?? done[0] ?? null;

  // ---------------------------------------------------------------- list
  const listW = Math.min(150, Math.round(area.w * 0.38));
  const rowH = f.touch ? 20 : 17;
  const rows: Row[] = [];
  let lastKind = '';
  for (const id of active) {
    const k = engine.def(id)!.kind;
    if (k !== lastKind) { rows.push({ kind: 'head', label: KIND_LABEL[k] ?? k }); lastKind = k; }
    rows.push({ kind: 'quest', id });
  }
  if (done.length) {
    rows.push({ kind: 'toggle', n: done.length });
    if (v.showDone) for (const id of done) rows.push({ kind: 'quest', id });
  }
  const list: Rect = { x: area.x, y: area.y, w: listW, h: area.h };
  f.panel(list, 'inset');
  const contentH = rows.reduce((s, r) => s + (r.kind === 'head' ? 12 : rowH), 4);
  const off = f.scrollBegin('jlist', { x: list.x + 2, y: list.y + 2, w: list.w - 4, h: list.h - 4 }, contentH);
  let y = list.y + 3 + off;
  for (const r of rows) {
    if (r.kind === 'head') {
      f.text(r.label.toUpperCase(), list.x + 6, y + 3, { font: 'small', color: 'ink.1' });
      y += 12;
      continue;
    }
    const rr: Rect = { x: list.x + 3, y, w: list.w - 12, h: rowH - 1 };
    if (r.kind === 'toggle') {
      const h = f.hit('jdone', rr, { focusable: true });
      if (h.clicked) { v.showDone = !v.showDone; game.audio?.sfx?.('ui.page', { volume: 0.6 }); }
      if (h.hovered || h.focused) f.draw.rect(rr.x, rr.y, rr.w, rr.h, col(game, 'paper.2', 0.6));
      f.text(`${v.showDone ? '↓' : '→'} Completed (${r.n})`, rr.x + 3, rr.y + (rowH - 10) / 2 + 1, { color: 'ink.1' });
      y += rowH;
      continue;
    }
    const def = engine.def(r.id)!;
    const isDone = engine.state(r.id) === 'done';
    const sel = v.selected === r.id;
    const h = f.hit(`jq.${r.id}`, rr, { focusable: true });
    if (h.clicked && !sel) { v.selected = r.id; game.audio?.sfx?.('ui.page', { volume: 0.6 }); }
    if (sel) f.panel(rr, 'paper');
    else if (h.hovered || h.focused) f.draw.rect(rr.x, rr.y, rr.w, rr.h, col(game, 'paper.2', 0.6));
    const iy = rr.y + Math.floor((rr.h - 12) / 2);
    if (def.kind === 'main' && !isDone) {
      const pulse = 0.35 + 0.25 * Math.sin(game.now * 3);
      disc(f, rr.x + 8, iy + 6, 6, col(game, 'straw.3', pulse));
    }
    f.sprite(isDone ? 'ui.icon.check' : kindIcon(def.kind), rr.x + 2, iy, { alpha: isDone ? 0.6 : 1 });
    const left = engine.daysLeft(r.id);
    const tail = left !== null ? (left <= 1 ? 'today' : `${left}d`) : '';
    const tailW = tail ? f.measure(tail, { font: 'small' }).w + 4 : 0;
    f.text(ellipsize(f, def.title, rr.w - 20 - tailW), rr.x + 17, rr.y + (rr.h - 10) / 2 + 1, { color: isDone ? 'ink.1' : 'ink.0', alpha: isDone ? 0.75 : 1 });
    if (tail) f.text(tail, rr.x + rr.w - 3, rr.y + (rr.h - 7) / 2 + 1, { font: 'small', color: left !== null && left <= 1 ? 'vermilion.1' : 'ink.1', align: 'right' });
    y += rowH;
  }
  if (!rows.length) f.text('Nothing yet.\nCheck your mailbox.', list.x + list.w / 2, list.y + 30, { align: 'center', color: 'ink.1', wrap: list.w - 16 });
  f.scrollEnd();

  // ---------------------------------------------------------------- detail
  const d: Rect = { x: area.x + listW + 6, y: area.y, w: area.w - listW - 6, h: area.h };
  f.panel(d, 'paper');
  const id = v.selected;
  const def = id ? engine.def(id) : undefined;
  if (!id || !def) {
    f.text('Your journal is empty for now.', d.x + d.w / 2, d.y + d.h / 2 - 5, { align: 'center', color: 'ink.1' });
    return;
  }
  const state = engine.state(id);
  const prog = engine.progress(id);
  const pad = 8;
  const innerW = d.w - pad * 2;
  const stampS = 30;
  const descW = innerW - stampS - 8;
  const desc = def.description;
  const descH = f.measure(desc, { wrap: descW }).h;
  const objH = def.objectives.reduce((s, _o, i) => s + (prog[i]!.total > 1 ? 22 : 13), 0);
  const rewards = visibleRewards(def.rewards);
  const btnH = f.touch ? 20 : 18;
  const contentH2 = 20 + 10 + Math.max(descH, stampS - 18) + 8 + 12 + objH + (rewards.length ? 34 : 0) + 6;
  const body: Rect = { x: d.x + 2, y: d.y + 2, w: d.w - 4, h: d.h - 4 - btnH - 6 };
  const off2 = f.scrollBegin(`jd.${id}`, body, contentH2);
  let yy = d.y + pad - 2 + off2;
  const giverName = def.giver ? game.content.npcs.find(def.giver)?.name ?? def.giver : '';
  if (def.giver) stamp(f, game, def.giver, d.x + d.w - pad - stampS, yy + 2, stampS, giverName);
  f.text(ellipsize(f, def.title, descW, 'title'), d.x + pad, yy, { font: 'title', color: def.kind === 'main' ? 'vermilion.1' : 'ink.0' });
  yy += 18;
  const sub = [def.kind === 'main' ? 'Lantern story' : def.kind === 'request' ? 'Request' : 'Favour', giverName && `from ${giverName}`, state === 'done' ? 'finished' : ''].filter(Boolean).join(' • ');
  f.text(sub, d.x + pad, yy, { font: 'small', color: 'ink.1' });
  yy += 10;
  f.text(desc, d.x + pad, yy, { wrap: descW, color: 'ink.1' });
  yy += Math.max(descH, stampS - 18) + 8;
  f.text('TASKS', d.x + pad, yy, { font: 'small', color: 'ink.1' });
  yy += 10;
  def.objectives.forEach((o, i) => {
    const p = prog[i]!;
    const ok = p.value >= p.total;
    f.sprite(ok ? 'ui.check.on' : 'ui.check', d.x + pad, yy - 2);
    const label = objectiveLabel(o, game.content);
    const count = p.total > 1 ? `${p.value}/${p.total}` : '';
    const cw = count ? f.measure(count, { font: 'small' }).w + 4 : 0;
    f.text(ellipsize(f, label, innerW - 16 - cw), d.x + pad + 15, yy, { color: ok ? 'ink.1' : 'ink.0', alpha: ok ? 0.7 : 1 });
    if (ok) f.draw.rect(d.x + pad + 15, yy + 5, Math.min(innerW - 16 - cw, f.measure(label).w), 1, col(game, 'ink.1', 0.5));
    if (count) f.text(count, d.x + d.w - pad, yy + 2, { font: 'small', color: ok ? 'moss.3' : 'ink.0', align: 'right' });
    yy += 11;
    if (p.total > 1) {
      const item = objectiveItem(o);
      let bx = d.x + pad + 15;
      if (item) { f.item({ id: item, qty: 1 }, bx - 1, yy - 5, { qty: false, scale: 0.75 }); bx += 14; }
      const frac = f.anim(`jbar.${id}.${i}`, p.value / p.total, 10);
      f.bar({ x: bx, y: yy, w: Math.min(120, d.x + d.w - pad - bx), h: 6 }, clamp(frac, 0, 1), 'fill');
      yy += 11;
    }
  });
  if (rewards.length) {
    yy += 4;
    f.text('REWARDS', d.x + pad, yy, { font: 'small', color: 'ink.1' });
    yy += 9;
    rewardCards(f, game, rewards, d.x + pad, yy, innerW, { alpha: state === 'done' ? 0.6 : 1 });
  }
  f.scrollEnd();

  // footer: due + track toggle
  const fy = d.y + d.h - btnH - 5;
  const left = engine.daysLeft(id);
  if (left !== null) f.text(left <= 1 ? 'Due by tonight' : `Due in ${left} days`, d.x + pad, fy + (btnH - 10) / 2 + 1, { color: left <= 1 ? 'vermilion.1' : 'ink.1' });
  if (state === 'active') {
    const tracked = rt.tracked() === id;
    const bw = 74;
    if (f.button('jtrack', { x: d.x + d.w - pad - bw, y: fy, w: bw, h: btnH }, tracked ? 'Tracking' : 'Track', { icon: 'ui.icon.map', tip: tracked ? 'Hide from the HUD' : 'Show this quest on the HUD' })) {
      void rt.track({ quest: tracked ? '' : id }).catch(() => {});
    }
  }
}

/** Trim text with an ellipsis to fit `w` px. */
export function ellipsize(f: UiFrame, s: string, w: number, font = 'body'): string {
  const key = `${font}|${Math.round(w)}|${s}`;
  const hit = ELLIPSIS.get(key);
  if (hit !== undefined) return hit;
  let out = s;
  if (f.measure(s, { font }).w > w) {
    let lo = 0, hi = s.length;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (f.measure(`${s.slice(0, mid)}…`, { font }).w <= w) lo = mid; else hi = mid - 1;
    }
    out = `${s.slice(0, lo).trimEnd()}…`;
  }
  if (ELLIPSIS.size > 400) ELLIPSIS.clear();
  ELLIPSIS.set(key, out);
  return out;
}
/** Pure layout cache (cosmetic, safe to share). */
const ELLIPSIS = new Map<string, string>();
