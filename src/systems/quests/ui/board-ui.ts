/** Notice board screen: today's request notes (accept → 2-day request) and pinned festival / birthday notices. */
import type { Rect } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import type { QuestsRuntime } from '../index';
import { notices } from '../board';
import type { BoardNote } from '../types';
import { col, disc, waxSeal } from './common';
import { ellipsize } from './journal';

export interface BoardView { busy: Set<string> }

function pin(f: UiFrame, rt: QuestsRuntime, x: number, y: number): void {
  disc(f, x + 1, y + 1, 3, col(rt.game, 'ink.0', 0.35));
  disc(f, x, y, 3, col(rt.game, 'vermilion.2'));
  f.draw.rect(x - 1, y - 2, 2, 1, col(rt.game, 'vermilion.4'));
}

export function drawBoard(f: UiFrame, rt: QuestsRuntime, v: BoardView): void {
  const { game, board, engine } = rt;
  const s = f.safe;
  const notes: readonly BoardNote[] = board.store.value.notes;
  const pinned = notices(game.content, game.clock.season, game.clock.day);
  const W = s.w - 12;
  const sideW = pinned.length ? 100 : 0;
  const areaW = W - 20 - (sideW ? sideW + 8 : 0);
  const n = Math.max(1, notes.length);
  const gap = 8;
  const noteW = Math.min(124, Math.floor((areaW - gap * (n - 1)) / n));
  const btnH = f.touch ? 20 : 18;
  const textH = Math.max(0, ...notes.map((nt) => f.measure(nt.text, { font: 'small', wrap: noteW - 12 }).h));
  const sideH = pinned.slice(0, 3).reduce((h, p) => h + 28 + f.measure(p.text, { font: 'small', wrap: sideW - 12 }).h, 0);
  const wantNoteH = 24 + textH + 10 + 34 + btnH + 6;
  // The board is only as tall as what is pinned to it (centred in the safe box).
  const H = Math.min(s.h - 8, 36 + Math.max(notes.length ? wantNoteH + 3 : 70, sideH) + 12);
  const R: Rect = { x: s.x + 6, y: Math.round(s.y + (s.h - H) / 2), w: W, h: H };
  f.panel(R, 'wood');
  f.text('KETTLEWICK NOTICES', R.x + 12, R.y + 7, { font: 'title', color: 'paper.4', shadow: 'ink.0' });
  f.text('Post kindly - No complaints about ducks', R.x + 12, R.y + 24, { font: 'small', color: 'paper.3' });
  f.closeButton?.({ x: R.x + R.w - 18, y: R.y + 6, w: 12, h: 12 });
  const top = R.y + 36, bottom = R.y + R.h - 8;
  const totalW = noteW * notes.length + gap * (notes.length - 1);
  let x = R.x + 10 + Math.max(0, Math.floor((areaW - totalW) / 2));
  const openReq = engine.active().filter((id) => engine.def(id)?.kind === 'request').length;

  if (!notes.length) {
    f.panel({ x: R.x + 10 + areaW / 2 - 80, y: top + 30, w: 160, h: 46 }, 'paper');
    pin(f, rt, R.x + 10 + areaW / 2, top + 33);
    f.text('No requests today.\nCome back tomorrow.', R.x + 10 + areaW / 2, top + 44, { align: 'center', color: 'ink.1', wrap: 150 });
  }
  const noteH = Math.min(bottom - top - 3, wantNoteH);
  notes.forEach((note, i) => {
    const tilt = i % 2 === 0 ? 0 : 3;
    const r: Rect = { x, y: top + tilt, w: noteW, h: noteH };
    drawNote(f, rt, v, note, r, openReq);
    x += noteW + gap;
  });

  if (sideW) {
    let y = top;
    const sx = R.x + R.w - 10 - sideW;
    for (const p of pinned.slice(0, 3)) {
      const th = f.measure(p.text, { font: 'small', wrap: sideW - 12 }).h;
      const h = Math.min(bottom - y, 22 + th);
      if (h < 24) break;
      f.panel({ x: sx, y, w: sideW, h }, 'paper');
      pin(f, rt, sx + sideW / 2, y + 3);
      f.sprite(p.kind === 'festival' ? 'ui.icon.lantern' : 'ui.icon.gift', sx + 5, y + 6);
      f.text(ellipsize(f, p.title, sideW - 24), sx + 20, y + 8, { color: p.kind === 'festival' ? 'vermilion.1' : 'ink.0' });
      f.text(p.text, sx + 6, y + 20, { font: 'small', wrap: sideW - 12, color: 'ink.1' });
      y += h + 6;
    }
  }
}

function drawNote(f: UiFrame, rt: QuestsRuntime, v: BoardView, note: BoardNote, r: Rect, openReq: number): void {
  const { game, board } = rt;
  f.panel(r, 'paper');
  pin(f, rt, r.x + r.w / 2, r.y + 3);
  const pad = 6;
  const giver = game.content.npcs.find(note.giver)?.name ?? note.giver;
  f.text(ellipsize(f, giver, r.w - pad * 2 - 14), r.x + pad, r.y + 9, { color: 'vermilion.1' });
  f.sprite(note.kind === 'slay' ? 'ui.icon.sword' : note.kind === 'catch' ? 'ui.icon.fish' : 'ui.icon.bag', r.x + r.w - pad - 12, r.y + 7);
  const btnH = f.touch ? 20 : 18;
  const footer = 14 + 20 + btnH + 2;
  const bodyH = r.h - 22 - footer;
  f.draw.pushClip(r.x + 2, r.y + 20, r.w - 4, bodyH);
  f.text(note.text, r.x + pad, r.y + 21, { font: 'small', wrap: r.w - pad * 2, color: 'ink.0' });
  f.draw.popClip();
  let y = r.y + r.h - footer;
  // what + how many
  f.draw.rect(r.x + pad, y - 3, r.w - pad * 2, 1, col(game, 'paper.2', 0.8));
  if (note.item) f.item({ id: note.item, qty: 1 }, r.x + pad, y, { qty: false });
  else f.sprite('ui.icon.sword', r.x + pad + 2, y + 2);
  const what = note.item ? game.content.items.find(note.item)?.name ?? note.item : game.content.monsters.find(note.monster ?? '')?.name ?? 'monsters';
  f.text(ellipsize(f, `${note.qty} × ${what}`, r.w - pad * 2 - 20, 'small'), r.x + pad + 19, y + 5, { font: 'small', color: 'ink.0' });
  y += 18;
  f.sprite('ui.icon.coin', r.x + pad, y);
  f.text(`${note.reward}`, r.x + pad + 14, y + 2, { color: 'straw.0' });
  f.text(`+`, r.x + r.w - pad - 18, y + 2, { color: 'vermilion.1' });
  f.sprite('ui.icon.bond', r.x + r.w - pad - 12, y);
  y += 16;
  const br: Rect = { x: r.x + pad, y, w: r.w - pad * 2, h: btnH };
  if (note.taken) {
    const who = note.taken === game.player?.id ? 'you' : game.players?.get(note.taken)?.name ?? 'a friend';
    f.draw.rect(br.x, br.y, br.w, br.h, col(game, 'vermilion.2', 0.12));
    f.draw.rect(br.x, br.y, br.w, 1, col(game, 'vermilion.2', 0.8));
    f.draw.rect(br.x, br.y + br.h - 1, br.w, 1, col(game, 'vermilion.2', 0.8));
    f.text(`Taken by ${who}`, br.x + br.w / 2, br.y + (br.h - 7) / 2, { font: 'small', align: 'center', color: 'vermilion.1' });
    waxSeal(f, game, r.x + r.w - 10, r.y + r.h - footer - 6, 5);
  } else {
    const busy = v.busy.has(note.id);
    const full = openReq >= 3;
    if (f.button(`accept.${note.id}`, br, busy ? '…' : 'Accept', { disabled: busy || full, tip: full ? 'You already have three requests' : 'Becomes a 2-day request in your journal' })) {
      v.busy.add(note.id);
      void board.accept({ id: note.id })
        .then(() => { game.audio?.sfx?.('ui.confirm'); game.ui?.toast?.(`Request accepted: ${note.title.replace(/^[^:]+: /, '')}`, { icon: 'ui.icon.quest', kind: 'good' }); })
        .catch((e: unknown) => { game.ui?.toast?.(e instanceof Error ? e.message : 'Could not take it', { kind: 'bad' }); game.audio?.sfx?.('ui.error'); })
        .finally(() => v.busy.delete(note.id));
    }
  }
}
