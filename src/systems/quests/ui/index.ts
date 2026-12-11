/**
 * UI wiring: menu tabs (Journal, Letters) when the menu system exists, else an own `quests.journal` screen; the
 * letter screen (`quests.mail`), the notice board (`quests.board`), HUD tracker, fanfare and the journal key.
 */
import type { QuestsApi } from '@/core/apis';
import type { Rect } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import type { QuestsRuntime } from '../index';
import { drawBoard, type BoardView } from './board-ui';
import { watchQuests } from './fanfare';
import { drawJournal, type JournalView } from './journal';
import { drawLetters, newLettersView } from './letters';
import { trackerHud } from './tracker';

export function registerQuestUi(rt: QuestsRuntime, api: QuestsApi): void {
  const { game } = rt;
  const ui = game.ui;
  if (!ui?.register) return;

  // Cosmetic per-client view state.
  const jv: JournalView = { selected: null, showDone: false };
  const lv = newLettersView();
  const bv: BoardView = { busy: new Set() };
  let pageTab = 0;
  let tabsRegistered = false;

  const menu = () => (game.systems.has('menu') ? game.systems.get('menu') : null);

  const frame = (f: UiFrame, title: string): Rect => {
    const s = f.safe;
    const R: Rect = { x: s.x + 4, y: s.y + 2, w: s.w - 8, h: s.h - 4 };
    const intro = 1 - Math.min(1, f.age / 0.18);
    f.panel({ x: R.x, y: R.y + Math.round(intro * 12), w: R.w, h: R.h }, 'panel');
    f.text(title, R.x + 12, R.y + 7, { font: 'title', color: 'ink.0' });
    f.closeButton?.({ x: R.x + R.w - 19, y: R.y + 7, w: 12, h: 12 });
    return R;
  };

  ui.register({
    id: 'quests.journal',
    onOpen(args: { quest?: string; tab?: number } | undefined) {
      if (args?.quest) jv.selected = args.quest;
      if (args?.tab !== undefined) pageTab = args.tab;
      game.audio?.sfx?.('ui.open');
    },
    draw(f) {
      const R = frame(f, pageTab === 0 ? 'Journal' : 'Letters');
      const unread = api.unread();
      pageTab = f.tabs('qj.tabs', { x: R.x + 110, y: R.y + 6, w: 150, h: f.touch ? 18 : 16 }, ['Journal', unread ? `Letters (${unread})` : 'Letters'], pageTab);
      const area: Rect = { x: R.x + 8, y: R.y + 28, w: R.w - 16, h: R.h - 36 };
      if (pageTab === 0) drawJournal(f, area, rt, jv); else drawLetters(f, area, rt, lv);
    },
  });
  ui.register({
    id: 'quests.mail',
    onOpen(args: { letter?: string } | undefined) { lv.selected = args?.letter ?? null; game.audio?.sfx?.('ui.page'); },
    draw(f) {
      const R = frame(f, 'Letters');
      drawLetters(f, { x: R.x + 8, y: R.y + 28, w: R.w - 16, h: R.h - 36 }, rt, lv);
    },
  });
  ui.register({
    id: 'quests.board',
    onOpen() { game.audio?.sfx?.('ui.page'); },
    draw(f) { drawBoard(f, rt, bv); },
  });

  const openJournal = (quest?: string) => {
    if (quest) jv.selected = quest;
    const m = menu();
    if (m && tabsRegistered) { m.open('quests'); return; }
    if (!ui.isOpen('quests.journal')) void ui.open('quests.journal', { quest, tab: 0 });
  };
  api.openJournal = openJournal;
  api.openMail = (letter) => { if (ui.isOpen('quests.mail')) { if (letter) lv.selected = letter; return; } void ui.open('quests.mail', { letter }); };
  api.openBoard = () => { if (!ui.isOpen('quests.board')) void ui.open('quests.board'); };

  ui.hud.add(trackerHud(rt, (q) => openJournal(q)));
  ui.hud.add(watchQuests(rt));
  // Without a menu system, a small journal button keeps the journal reachable by touch.
  ui.hud.add({
    id: 'quests.journal.button',
    order: 31,
    visible: () => !!game.player && !tabsRegistered && !rt.tracked(),
    draw(f) {
      const r: Rect = { x: 4, y: 4, w: f.touch ? 22 : 18, h: f.touch ? 22 : 18 };
      if (f.button('quests.jbtn', r, '', { icon: 'ui.icon.quest', tip: 'Journal' })) openJournal();
      const n = api.unread();
      if (n) f.text(String(n), r.x + r.w, r.y - 1, { font: 'small', color: 'paper.4', outline: 'vermilion.1' });
    },
  });

  // Menu tabs are registered once the menu system is around (it may init after us).
  const tryTabs = () => {
    const m = menu();
    if (!m || tabsRegistered) return;
    tabsRegistered = true;
    m.registerTab({ id: 'quests', title: 'Journal', icon: 'ui.icon.quest', order: 30, draw: (f, area) => drawJournal(f, area, rt, jv),
      badge: () => rt.engine.active().filter((id) => rt.engine.entry(id)?.started === game.clock.dayIndex).length });
    m.registerTab({ id: 'mail', title: 'Letters', icon: 'ui.icon.mail', order: 31, draw: (f, area) => drawLetters(f, area, rt, lv), badge: () => api.unread() });
  };
  game.events.on('game:ready', tryTabs);

  rt.uiUpdate = () => {
    tryTabs();
    if (ui.blocking) return;
    if (game.input?.pressed?.('journal')) { game.input.consume('journal'); openJournal(); }
  };
}
