/**
 * Load: every save slot as a card (portrait, names, poetic date, chimes, playtime, saved-at), play / export / delete
 * (with confirmation), import from a file. Damaged slots show what is wrong and can still be exported or deleted.
 */
import type { UiFrame, UiScreen } from '@/core/ui';
import { SCREENS, type SaveEntry, type TitleCtx } from '../ctx';
import { farmTitle, slotCard } from '../format';
import { downloadText, pickTextFile } from '../platform';
import { R, card, colour } from '../ui-kit';
import { busyBanner, errorBanner } from './main';

export function loadScreen(ctx: TitleCtx, start: (slot: string) => Promise<void>): UiScreen {
  const game = ctx.game;
  let note: string | null = null;
  let noteT = 0;
  let confirm: SaveEntry | null = null;
  const hotCards = new Set<string>();

  const say = (s: string) => { note = s; noteT = 0; };

  async function doExport(e: SaveEntry): Promise<void> {
    try {
      const raw = await game.save.exportSlot(e.meta.slot);
      const name = `${(e.meta.farm || 'farm').replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-${e.meta.slot}.lantern.json`;
      say(downloadText(name, raw) ? `Saved ${name}` : 'This browser cannot download files.');
    } catch (err) { say(`Could not export: ${(err as Error)?.message ?? err}`); }
  }

  async function doImport(): Promise<void> {
    const text = await pickTextFile();
    if (text === null) return;
    try {
      const meta = await game.save.importSlot(text);
      await ctx.refreshSaves();
      say(`Imported ${meta.name} of ${farmTitle(meta.farm)}.`);
    } catch (err) { say(`That file is not a Lantern & Loam save (${(err as Error)?.message?.replace(/^\[\w+\]\s*/, '') ?? err}).`); }
  }

  async function doDelete(e: SaveEntry): Promise<void> {
    try { await game.save.delete(e.meta.slot); await ctx.refreshSaves(); say('Deleted.'); }
    catch (err) { say(`Could not delete: ${(err as Error)?.message ?? err}`); }
  }

  return {
    id: SCREENS.load, modal: true, dim: true,
    onOpen() { note = null; confirm = null; void ctx.refreshSaves(); },
    onBack() { if (confirm) { confirm = null; return true; } ctx.go(SCREENS.main); return true; },
    update(dt) { noteT += dt; },
    draw(f: UiFrame) {
      const s = f.safe;
      const W = Math.min(s.w - 8, 392), H = Math.min(s.h - 6, 210);
      const box = R(s.x + (s.w - W) / 2, s.y + (s.h - H) / 2, W, H);
      f.panel(box, 'panel');
      f.text('{b}Your Farms{/b}', box.x + 10, box.y + 8, { font: 'title', color: 'ink.0' });
      const bh = f.touch ? 20 : 16;
      if (f.button('l.import', R(box.x + box.w - 8 - 86, box.y + 7, 86, bh), 'Import file', { icon: 'ui.icon.plus', tip: 'Load a .json save you exported' })) void doImport();

      const list = R(box.x + 6, box.y + 28, box.w - 12, box.h - 28 - bh - 12);
      const now = Date.now();
      const cardH = 58, gap = 4;
      const cols = list.w >= 360 ? 2 : 1;
      const cw = Math.floor((list.w - 8 - (cols - 1) * gap) / cols);
      const rows = Math.ceil(ctx.saves.length / cols);
      if (!confirm) {
      const off = f.scrollBegin('l.scroll', list, rows * (cardH + gap) + 2);
      if (!ctx.saves.length) f.text(ctx.savesLoaded ? 'No farms yet. Start a New Game, or import a save file.' : 'Reading saves…', list.x + 6, list.y + 8, { color: 'ink.1' });
      ctx.saves.forEach((e, i) => {
        const x = list.x + (i % cols) * (cw + gap), y = list.y + off + Math.floor(i / cols) * (cardH + gap);
        if (y + cardH < list.y - 2 || y > list.y + list.h + 2) return;
        const c = slotCard({ ...e.meta, ...(e.damaged ? { date: undefined } : {}) }, now);
        const r = R(x, y, cw, cardH);
        // the card's panel registers a blocking rect: hit after it (highlight from last frame) so mouse clicks land
        const ck = `l.card.${i}`;
        const tr = card(f, r, e.damaged ? null : e.portrait, hotCards.has(ck) ? 1 : 0);
        const h = f.hit(ck, R(r.x, r.y, r.w - 22, r.h), { focusable: !e.damaged });
        if (h.hovered || h.focused) hotCards.add(ck); else hotCards.delete(ck);
        if (h.hovered || h.focused) f.draw.rect(r.x + 1, r.y + 1, r.w - 2, r.h - 2, colour(f, 'amber.4', 0.22));
        if (e.damaged) {
          f.text('{b}Damaged save{/b}', tr.x, tr.y + 1, { color: 'vermilion.2' });
          f.text(e.error ?? c.problem ?? 'unreadable', tr.x, tr.y + 13, { font: 'small', color: 'ink.1', wrap: tr.w - 24 });
          f.text('Export it to keep a copy, or delete it.', tr.x, tr.y + 34, { font: 'small', color: 'ink.1', wrap: tr.w - 24 });
        } else {
          f.text(`{b}${c.name}{/b}`, tr.x, tr.y + 1, { color: 'ink.0' });
          f.text(farmTitle(c.farm), tr.x, tr.y + 11, { color: 'vermilion.1' });
          f.text(c.date, tr.x, tr.y + 22, { font: 'small', color: 'ink.0' });
          f.text(`{i:ui.icon.coin}${c.chimes}`, tr.x, tr.y + 31, { font: 'small', color: 'ink.1' });
          f.text(`${c.playtime} played • saved ${c.saved}`, tr.x, tr.y + 42, { font: 'small', color: 'ink.1' });
          if (h.clicked) void start(e.meta.slot);
        }
        const ib = f.touch ? 18 : 14;
        if (f.button(`l.del.${i}`, R(r.x + r.w - ib - 3, r.y + 3, ib, ib), '', { icon: 'ui.icon.trash', tip: 'Delete' })) confirm = e;
        if (f.button(`l.exp.${i}`, R(r.x + r.w - ib - 3, r.y + 6 + ib, ib, ib), '', { icon: 'ui.icon.save', tip: 'Export to a file' })) void doExport(e);
      });
      f.scrollEnd();
      }
      if (f.age < 0.05 && ctx.saves.length) f.focus('l.card.0');

      const by = box.y + box.h - bh - 6;
      if (f.button('l.back', R(box.x + 8, by, 60, bh), 'Back', { icon: 'ui.arrow.left' })) ctx.go(SCREENS.main);
      if (note && noteT < 6) f.text(note, box.x + 76, by + Math.floor(bh / 2) - 4, { color: 'ink.1', wrap: box.w - 90 });

      if (confirm) {
        const e = confirm;
        const cr = R(s.x + (s.w - 240) / 2, s.y + (s.h - 74) / 2, 240, 74);
        f.draw.rect(0, 0, f.w, f.h, colour(f, 'ink.0', 0.45));
        f.panel(cr, 'panel');
        f.text(`Delete {b}${e.meta.name || 'this save'}{/b} of ${farmTitle(e.meta.farm || '')}?`, cr.x + 12, cr.y + 12, { color: 'ink.0', wrap: cr.w - 24 });
        f.text('This cannot be undone.', cr.x + 12, cr.y + 34, { font: 'small', color: 'vermilion.1' });
        if (f.button('l.c.no', R(cr.x + 12, cr.y + cr.h - bh - 8, 96, bh), 'Keep it')) confirm = null;
        if (f.button('l.c.yes', R(cr.x + cr.w - 108, cr.y + cr.h - bh - 8, 96, bh), 'Delete', { icon: 'ui.icon.trash' })) { confirm = null; void doDelete(e); }
        if (!f.focused('l.c.no') && !f.focused('l.c.yes')) f.focus('l.c.no');
      }
      if (ctx.busy) busyBanner(f, ctx.busy);
      if (ctx.error) errorBanner(f, ctx.error, () => { ctx.error = null; });
    },
  };
}
