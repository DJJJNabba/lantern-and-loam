/**
 * Local screens of the almanac system: `almanac` (standalone book when there is no menu), `almanac.read` (lore
 * reading view), `archive.donate` (Dorian's desk) and `archive.case` (a display case's name plate + lore line).
 * Also owns the almanac navigation state (sub-page, selections) shared with the menu tab.
 */
import type { Game } from '@/core/game';
import type { Store } from '@/core/net';
import type { Rect } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import { ARCHIVE_SETS } from '@/content/items/depths_relics';
import { pageOf, relicSet } from './logic';
import type { AlmanacApi, AlmanacState, ArchiveState } from './types';
import { drawGoods, type GoodsNav } from './ui-goods';
import { drawArchive, drawBestiary, drawCalendar, drawLore, drawRecords, drawVillagers, kindColour, newPagesNav, type PagesNav } from './ui-pages';
import { drawAlmanac } from './ui-tab';
import { clip, col, itemIcon, pctBar, sfx } from './ui-kit';
import { captionFont } from '@/systems/menu/item-grid';

export interface AlmanacScreens {
  nav: { page: string; goods: GoodsNav; pages: PagesNav };
  drawPage(f: UiFrame, r: Rect): void;
  goto(page?: string, opts?: { goods?: string; sel?: string }): void;
  openStandalone(): void;
}

const KIND_LABEL: Record<string, string> = { book: 'Book', inscription: 'Carving', legend: 'Legend', letter: 'Letter', note: 'Note', song: 'Song', almanac: 'Sayings' };

export function registerAlmanacScreens(game: Game, apiOf: () => AlmanacApi, alm: Store<AlmanacState>, arc: Store<ArchiveState>, pageIds: (p: string) => string[]): AlmanacScreens {
  const nav = { page: 'goods', goods: { goods: 'crops', filter: 'all', gp: {}, sel: {} } as GoodsNav, pages: newPagesNav() };

  const screens: AlmanacScreens = {
    nav,
    drawPage(f, r) {
      const api = apiOf();
      const s = alm.value;
      switch (nav.page) {
        case 'villagers': drawVillagers(f, game, r, nav.pages); break;
        case 'bestiary': drawBestiary(f, game, r, s, nav.pages); break;
        case 'lore': drawLore(f, game, r, s, nav.pages, (id) => api.read(id)); break;
        case 'calendar': drawCalendar(f, game, r, nav.pages); break;
        case 'records': drawRecords(f, game, r, api, s, nav.pages); break;
        case 'archive': drawArchive(f, game, r, api); break;
        default: drawGoods(f, game, r, api, () => alm.value, pageIds, nav.goods);
      }
    },
    goto(page, opts) {
      if (page) nav.page = page;
      if (opts?.goods) nav.goods.goods = opts.goods;
      if (opts?.sel) { const pg = pageOf(game.content.items.find(opts.sel)); if (pg) { nav.goods.goods = pg; nav.goods.sel[pg] = opts.sel; } }
    },
    openStandalone() { void game.ui.open('almanac'); },
  };

  // ---------------------------------------------------------------- standalone book (no menu system)
  game.ui.register({
    id: 'almanac', pause: true,
    draw(f: UiFrame) {
      const s = f.safe;
      f.panel(s, 'panel');
      f.text('{b}Almanac{/b}', s.x + 10, s.y + 6, { font: 'title', color: 'ink.0' });
      f.closeButton?.();
      drawAlmanac(f, game, { x: s.x + 10, y: s.y + 28, w: s.w - 20, h: s.h - 36 }, screens);
    },
  });

  // ---------------------------------------------------------------- reading view
  let reading: string | null = null;
  game.ui.register({
    id: 'almanac.read', pause: true,
    onOpen(a: { lore: string }) { reading = a?.lore ?? null; sfx(game, 'ui.page'); },
    draw(f: UiFrame) {
      const l = reading ? game.content.lore.find(reading) : undefined;
      if (!l) { f.close(); return; }
      const s = f.safe;
      const W = Math.min(s.w - 12, 360), H = s.h - 6;
      const P: Rect = { x: Math.round(s.x + (s.w - W) / 2), y: s.y + 3, w: W, h: H };
      f.panel(P, 'paper');
      f.draw.rect(P.x + 6, P.y + 6, 3, 26, col(game, kindColour(l.kind)));
      f.text(clip(f, l.title, P.w - 50, 'title'), P.x + 14, P.y + 5, { font: 'title', color: 'ink.0' });
      f.text(`${KIND_LABEL[l.kind] ?? l.kind}${l.author ? ` / ${l.author}` : ''}`, P.x + 14, P.y + 22, { font: 'small', color: 'ink.1' });
      f.closeButton?.({ x: P.x + P.w - (f.touch ? 22 : 17), y: P.y + 4, w: f.touch ? 18 : 13, h: f.touch ? 18 : 13 });
      f.draw.rect(P.x + 12, P.y + 33, P.w - 24, 1, col(game, 'ink.1', 0.35));
      const bh = f.touch ? 20 : 16;
      const body: Rect = { x: P.x + 8, y: P.y + 37, w: P.w - 16, h: P.h - 37 - bh - 8 };
      const text = l.text.replace(/\n\n/g, '\n \n');
      const th = f.measure(text, { wrap: body.w - 14 }).h;
      const off = f.scrollBegin(`read.${l.id}`, body, th + 8);
      f.text(text, body.x + 4, body.y + 3 + off, { color: 'ink.0', wrap: body.w - 14 });
      f.scrollEnd();
      // prev / next among found texts
      const found = game.content.lore.all().filter((x) => alm.value.lore[x.id]).sort((a, b) => a.title.localeCompare(b.title));
      const i = found.findIndex((x) => x.id === l.id);
      const by = P.y + P.h - bh - 5;
      if (f.button('read.prev', { x: P.x + 8, y: by, w: 70, h: bh }, 'Previous', { disabled: i <= 0 })) reading = found[i - 1]!.id, sfx(game, 'ui.page');
      if (i >= 0) f.text(`${i + 1} / ${found.length}`, P.x + P.w / 2, by + Math.round((bh - 8) / 2), { font: 'small', color: 'ink.1', align: 'center' });
      if (f.button('read.next', { x: P.x + P.w - 78, y: by, w: 70, h: bh }, 'Next', { disabled: i < 0 || i >= found.length - 1 })) reading = found[i + 1]!.id, sfx(game, 'ui.page');
    },
  });

  // ---------------------------------------------------------------- donation desk
  let pick = -1;
  let busy = false;
  game.ui.register({
    id: 'archive.donate', pause: true,
    onOpen() { pick = -1; busy = false; sfx(game, 'ui.open'); },
    draw(f: UiFrame) {
      const api = apiOf();
      const s = f.safe;
      const W = Math.min(s.w - 8, 380), H = Math.min(s.h - 4, 206);
      const P: Rect = { x: Math.round(s.x + (s.w - W) / 2), y: Math.round(s.y + (s.h - H) / 2), w: W, h: H };
      f.panel(P, 'panel');
      f.text('{b}The Archive — Donations{/b}', P.x + 10, P.y + 6, { font: 'title', color: 'ink.0' });
      f.closeButton?.({ x: P.x + P.w - (f.touch ? 22 : 17), y: P.y + 4, w: f.touch ? 18 : 13, h: f.touch ? 18 : 13 });
      const ap = api.archiveProgress();
      f.text(`Dorian looks up hopefully. ${ap.donated} of ${ap.total} pieces are on display.`, P.x + 10, P.y + 24, { font: 'small', color: 'ink.1' });
      pctBar(f, game, { x: P.x + 10, y: P.y + 33, w: P.w - 20, h: 4 }, ap.total ? ap.donated / ap.total : 0, 'spirit');
      // what you carry that the Archive lacks
      const inv = game.player.inventory;
      const slots: number[] = [];
      inv.slots.forEach((st, i) => { if (st && api.wanted(st.id) && !slots.some((j) => inv.get(j)?.id === st.id)) slots.push(i); });
      if (pick >= 0 && !slots.includes(pick)) pick = -1;
      if (pick < 0 && slots.length && !busy) pick = slots[0]!;
      const left: Rect = { x: P.x + 10, y: P.y + 42, w: Math.floor((P.w - 26) * 0.52), h: P.h - 52 };
      f.panel(left, 'inset');
      if (!slots.length) {
        f.text('Nothing you carry is missing from the Archive.\nRelics turn up in the rocks, jars and crates of the Hollow Stair; minerals in its seams.', left.x + 6, left.y + 6, { font: 'small', color: 'ink.1', wrap: left.w - 12 });
      }
      const pitch = f.touch ? 22 : 20, cols = Math.max(1, Math.floor((left.w - 8) / pitch));
      slots.forEach((slot, i) => {
        const st = inv.get(slot)!;
        const x = left.x + 4 + (i % cols) * pitch, y = left.y + 4 + Math.floor(i / cols) * pitch;
        const res = f.slot(`don.${slot}`, { x, y, w: pitch - 2, h: pitch - 2 }, { ...st, qty: 1 }, { selected: pick === slot });
        if (res.clicked) { pick = slot; sfx(game, 'ui.click'); }
      });
      // detail + donate
      const right: Rect = { x: left.x + left.w + 6, y: left.y, w: P.x + P.w - 10 - (left.x + left.w + 6), h: left.h };
      f.panel(right, 'paper');
      const st = pick >= 0 ? inv.get(pick) : null;
      const def = st ? game.content.items.find(st.id) : undefined;
      if (!st || !def) {
        f.text('Choose something to give to the Archive. It will go on display for everyone, with your name on the card.', right.x + 6, right.y + 6, { font: 'small', color: 'ink.1', wrap: right.w - 12 });
        return;
      }
      f.item({ id: st.id, qty: 1 }, right.x + 6, right.y + 6, { scale: 2, qty: false });
      f.text(`{b}${def.name}{/b}`, right.x + 42, right.y + 7, { color: 'ink.0', wrap: right.w - 46 });
      const set = relicSet(def);
      const sp = set ? ap.sets.find((x) => x.id === set) : undefined;
      f.text(sp ? `${sp.name} (${sp.have}/${sp.total})` : 'Mineral cabinet', right.x + 42, right.y + 27, { font: 'small', color: 'spirit.0', wrap: right.w - 46 });
      f.text(def.lore ?? def.description, right.x + 6, right.y + 42, { font: 'small', color: 'ink.0', wrap: right.w - 12 });
      const bh = f.touch ? 20 : 16;
      if (f.button('don.go', { x: right.x + 6, y: right.y + right.h - bh - 5, w: right.w - 12, h: bh }, busy ? 'Donating…' : `Donate the ${clip(f, def.name, right.w - 80)}`, { disabled: busy, icon: 'ui.icon.gift' }) && !busy) {
        busy = true;
        api.donate(pick).then(() => { busy = false; pick = -1; }).catch((e: unknown) => {
          busy = false;
          try { game.ui.toast(String((e as Error)?.message ?? e), { kind: 'bad' }); } catch { /* */ }
        });
      }
    },
  });

  // ---------------------------------------------------------------- a display case's name plate
  let caseArgs: { relic?: string; set?: string } = {};
  game.ui.register({
    id: 'archive.case', pause: false,
    onOpen(a: { relic?: string; set?: string }) { caseArgs = a ?? {}; sfx(game, 'ui.open', 1.2); },
    draw(f: UiFrame) {
      const api = apiOf();
      const s = f.safe;
      const W = 230, H = 104;
      const P: Rect = { x: Math.round(s.x + (s.w - W) / 2), y: Math.round(s.y + (s.h - H) / 2), w: W, h: H };
      f.panel(P, 'wood');
      const plate: Rect = { x: P.x + 8, y: P.y + 8, w: P.w - 16, h: P.h - 16 };
      f.panel(plate, 'paper');
      const id = caseArgs.relic ?? '';
      const def = game.content.items.find(id);
      const done = !!id && api.isDonated(id);
      const seen = !!id && api.has('item', id);
      const setName = ARCHIVE_SETS.find((x) => x.id === caseArgs.set)?.name ?? '';
      itemIcon(f, game, id, plate.x + 6, plate.y + 6, done || seen, 2);
      const title = done || seen ? def?.name ?? id : 'An empty case';
      f.text(`{b}${title}{/b}`, plate.x + 42, plate.y + 6, { color: 'ink.0', wrap: plate.w - 46 - 16 });
      f.text(setName, plate.x + 42, plate.y + 18, { font: 'small', color: 'spirit.0', wrap: plate.w - 46 });
      let line: string;
      if (done) {
        const d = arc.value.donated[id];
        const who = d ? game.players?.get(d.by)?.name : undefined;
        line = `${def?.lore ?? def?.description ?? ''}${who ? `\n{c:ink.1}Given by ${who}, day ${d!.d + 1}.{/c}` : ''}`;
      } else if (seen) line = 'The card is written; the case is waiting. Bring it to Dorian\'s desk.';
      else line = 'Dorian has dusted the glass and left the card blank. Something from the Hollow Stair belongs here.';
      // phones: the body font when the small one would be under ~9 CSS px and the text still fits the plate (M-17)
      const lf = captionFont(game, f) === 'body' && f.measure(line, { wrap: plate.w - 12 }).h <= plate.y + plate.h - (plate.y + 42) - 2 ? 'body' : 'small';
      f.text(line, plate.x + 6, plate.y + 42, { font: lf, color: 'ink.0', wrap: plate.w - 12 });
      const h = f.hit('case.close', P, {});
      if (h.clicked && f.age > 0.2) f.close();
      // a visible close affordance too (F-26: the card closed only on walk-away / a tap anywhere)
      f.closeButton?.({ x: P.x + P.w - (f.touch ? 24 : 19), y: P.y + 4, w: f.touch ? 18 : 13, h: f.touch ? 18 : 13 });
    },
  });

  return screens;
}
