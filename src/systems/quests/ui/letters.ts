/** Letters page: archive list + the open letter on paper, with wax-sealed parcels to tap and take. */
import type { Rect } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import type { QuestsRuntime } from '../index';
import { senderName } from '../mail';
import { rewardLabel } from '../rewards';
import type { MailEntry } from '../types';
import { col, parcel, stamp, waxSeal } from './common';
import { ellipsize } from './journal';
import { inputHint } from '@/systems/menu/item-grid';

export interface LettersView { selected: string | null; requested: Set<string>; taking: Set<string>; flash: Map<string, number> }
export const newLettersView = (): LettersView => ({ selected: null, requested: new Set(), taking: new Set(), flash: new Map() });

export function drawLetters(f: UiFrame, area: Rect, rt: QuestsRuntime, v: LettersView, opts: { list?: boolean } = {}): void {
  const { game, mail } = rt;
  let inbox: readonly MailEntry[] = [];
  try { inbox = mail.box.local.value.inbox; } catch { inbox = []; }
  const sorted = [...inbox].sort((a, b) => b.day - a.day || (b.key > a.key ? 1 : -1));
  if (!v.selected || !inbox.some((m) => m.key === v.selected)) v.selected = (sorted.find((m) => !m.read) ?? sorted[0])?.key ?? null;
  const showList = opts.list !== false;
  const listW = showList ? Math.min(132, Math.round(area.w * 0.33)) : 0;

  if (showList) {
    const list: Rect = { x: area.x, y: area.y, w: listW, h: area.h };
    f.panel(list, 'inset');
    const rowH = f.touch ? 24 : 22;
    const off = f.scrollBegin('mlist', { x: list.x + 2, y: list.y + 2, w: list.w - 4, h: list.h - 4 }, sorted.length * rowH + 4);
    sorted.forEach((m, i) => {
      const def = mail.defOf(m);
      const rr: Rect = { x: list.x + 3, y: list.y + 3 + off + i * rowH, w: list.w - 12, h: rowH - 2 };
      const h = f.hit(`ml.${m.key}`, rr, { focusable: true });
      if (h.clicked && v.selected !== m.key) { v.selected = m.key; game.audio?.sfx?.('ui.page', { volume: 0.6 }); }
      if (v.selected === m.key) f.panel(rr, 'paper');
      else if (h.hovered || h.focused) f.draw.rect(rr.x, rr.y, rr.w, rr.h, col(game, 'paper.2', 0.6));
      f.sprite('ui.icon.mail', rr.x + 2, rr.y + 4, { alpha: m.read ? 0.55 : 1 });
      if (!m.read) waxSeal(f, game, rr.x + 11, rr.y + 13, 3); // seal sits on the envelope, clear of the text (qa-ui)
      const from = def ? senderName(game, def.from) : '?';
      f.text(ellipsize(f, from, rr.w - 24), rr.x + 19, rr.y + 2, { color: 'ink.0', ...(m.read ? {} : { font: 'body' }) });
      f.text(ellipsize(f, def?.subject ?? '', rr.w - 24, 'small'), rr.x + 19, rr.y + 12, { font: 'small', color: 'ink.1' });
      if (mail.pending(m) > 0) f.draw.rect(rr.x + rr.w - 5, rr.y + 3, 3, 3, col(game, 'vermilion.2'));
    });
    if (!sorted.length) f.text('No letters yet.', list.x + list.w / 2, list.y + 30, { align: 'center', color: 'ink.1' });
    f.scrollEnd();
  }

  // ---------------------------------------------------------------- the letter
  const L: Rect = { x: area.x + listW + (showList ? 6 : 0), y: area.y, w: area.w - listW - (showList ? 6 : 0), h: area.h };
  const entry = inbox.find((m) => m.key === v.selected);
  const def = entry ? mail.defOf(entry) : undefined;
  f.panel(L, 'paper');
  if (!entry || !def) {
    f.text('The mailbox is empty.', L.x + L.w / 2, L.y + L.h / 2 - 5, { align: 'center', color: 'ink.1' });
    return;
  }
  if (!entry.read && !v.requested.has(entry.key)) {
    v.requested.add(entry.key);
    void mail.read({ key: entry.key }).catch(() => v.requested.delete(entry.key));
  }
  const pad = 10;
  const isNpc = !!game.content.npcs.find(def.from);
  const from = senderName(game, def.from);
  const stampS = 26;
  // faint ruled lines like writing paper
  for (let ry = L.y + 34; ry < L.y + L.h - 8; ry += 10) f.draw.rect(L.x + 6, ry, L.w - 12, 1, col(game, 'paper.2', 0.35));
  if (isNpc) stamp(f, game, def.from, L.x + L.w - pad - stampS, L.y + 7, stampS, from);
  else waxSeal(f, game, L.x + L.w - pad - 8, L.y + 14, 7);
  const headW = L.w - pad * 2 - stampS - 8;
  f.text(ellipsize(f, def.subject, headW, 'title'), L.x + pad, L.y + 6, { font: 'title', color: 'ink.0' });
  f.text(`From ${from}`, L.x + pad, L.y + 23, { font: 'small', color: 'vermilion.1' });

  const atts = def.attachments ?? [];
  const parcelH = atts.length ? (f.touch ? 30 : 28) : 0;
  const body: Rect = { x: L.x + 2, y: L.y + 36, w: L.w - 4, h: L.h - 40 - parcelH - (atts.length ? 6 : 0) };
  const bodyW = L.w - pad * 2 - 4;
  const bh = f.measure(def.body, { wrap: bodyW }).h;
  const off = f.scrollBegin(`mb.${entry.key}`, body, bh + 8);
  f.text(def.body.replace(/\{player\}/g, game.player?.name ?? 'friend'), L.x + pad, body.y + 2 + off, { wrap: bodyW, color: 'ink.0' });
  f.scrollEnd();

  if (atts.length) {
    const py = L.y + L.h - parcelH - 6;
    f.draw.rect(L.x + 6, py - 4, L.w - 12, 1, col(game, 'paper.1', 0.6));
    const pw = 28, ph = parcelH - 6;
    let px = L.x + pad;
    atts.forEach((r, i) => {
      const taken = entry.taken.includes(i);
      const k = `${entry.key}:${i}`;
      const rect: Rect = { x: px, y: py, w: pw, h: ph };
      const label = r.type === 'money' ? `${r.amount} chimes` : rewardLabel(game, r);
      const h = f.hit(`mp.${k}`, rect, { focusable: !taken, tip: taken ? `${label} (taken)` : `Take: ${label}` });
      const bob = taken ? 0 : Math.round(Math.sin(game.now * 3 + i) * 0.8);
      parcel(f, game, rect, { taken, pressed: h.down, bob });
      if (taken) {
        if (r.type === 'item') f.item({ id: r.id, qty: r.qty ?? 1 }, px + (pw - 16) / 2, py + (ph - 16) / 2, { alpha: 0.9 });
        else f.sprite(r.type === 'money' ? 'ui.icon.coin' : 'ui.icon.star', px + (pw - 12) / 2, py + (ph - 12) / 2);
      }
      const fl = v.flash.get(k) ?? 0;
      if (fl > 0) { v.flash.set(k, fl - f.dt); f.draw.rect(px - 2, py - 2, pw + 4, ph + 4, col(game, 'straw.4', 0.5 * fl)); }
      if (h.focused || h.hovered) f.draw.rect(px, py + ph + 1, pw, 1, col(game, 'vermilion.2'));
      if (h.clicked && !taken && !v.taking.has(k)) {
        v.taking.add(k);
        game.audio?.sfx?.('chest.open', { volume: 0.7 });
        void mail.take({ key: entry.key, index: i })
          .then(() => { v.flash.set(k, 1); game.audio?.sfx?.('item.pickup'); })
          .catch((e: unknown) => { game.ui?.toast?.(e instanceof Error ? e.message : 'Could not take it', { kind: 'bad' }); game.audio?.sfx?.('ui.error'); })
          .finally(() => v.taking.delete(k));
      }
      px += pw + 6;
    });
    const untaken = atts.length - entry.taken.length;
    f.text(untaken > 0 ? inputHint(game, f, { kbm: 'Click a parcel to take it', touch: 'Tap a parcel to take it', pad: 'Press A on a parcel to take it' }) : 'All taken', px + 2, py + (ph - 7) / 2, { font: 'small', color: 'ink.1' });
  }
}
