/**
 * Screen 'menu': the tabbed book (paper in lacquer). Icon tabs on top in `order` with badges and tooltips, the active
 * tab's title + brush divider, then the page drawn by the tab inside `area`. Springy open, page-turn slide + sfx
 * between tabs, remembers the last tab (local setting `menu.lastTab`), `[` `]` / LT RT cycle tabs.
 */
import type { MenuTab } from '@/core/apis';
import type { Rect } from '@/core/types';
import type { UiFrame, UiScreen } from '@/core/ui';
import type { MenuCtx } from './ctx';
import { badge } from './draw-util';

export interface MenuScreenArgs { tab?: string }

export const TAB_W = 24;
export const TAB_PITCH = 25;

export interface MenuScreen { screen: UiScreen<MenuScreenArgs | undefined>; goto(tab: string): void }

export function menuScreen(c: MenuCtx): MenuScreen {
  const game = c.game;
  let current: string | null = null;
  let switchAge = 9;
  let dir = 0;
  let wanted: string | null = null;

  const lastTab = (): string | null => { try { return game.settings.get<string | null>('menu.lastTab', null); } catch { return null; } };
  const remember = (id: string): void => { try { game.settings.set('menu.lastTab', id); } catch { /* settings optional */ } };
  const select = (tab: MenuTab, from: number, to: number, quiet = false): void => {
    if (current === tab.id) return;
    current = tab.id;
    switchAge = 0;
    dir = to > from ? 1 : to < from ? -1 : 0;
    remember(tab.id);
    if (!quiet) c.sfx('ui.page', { volume: 0.7 });
    try { tab.onOpen?.(); } catch (e) { game.debug?.log('menu', `tab ${tab.id}.onOpen failed`, e); }
  };

  const screen: UiScreen<MenuScreenArgs | undefined> = {
    id: 'menu', pause: true,
    onOpen(args) {
      wanted = args?.tab ?? lastTab();
      current = null;
      switchAge = 9;
    },
    draw(f: UiFrame) {
      const tabs = c.tabs.list();
      if (!tabs.length) { f.close(); return; }
      if (current === null || !c.tabs.get(current)) {
        const i = Math.max(0, c.tabs.indexOf(wanted));
        select(tabs[i], i, i, true);
        wanted = null;
      } else if (wanted && wanted !== current && c.tabs.get(wanted)) {
        const from = c.tabs.indexOf(current), to = c.tabs.indexOf(wanted);
        select(tabs[to], from, to);
        wanted = null;
      }
      const idx = Math.max(0, c.tabs.indexOf(current));
      const tab = tabs[idx];
      switchAge += f.dt;
      const s = f.safe;
      // springy landing on open (the toolkit slides + fades; this adds the overshoot)
      const k = f.age / 0.42;
      const bounce = c.reduceMotion() || k >= 1 ? 0 : -Math.round(3 * Math.sin(k * Math.PI) * (1 - k));
      const tabY = s.y + bounce;
      const px = s.x, py = tabY + 16, pw = s.w, ph = s.h - 16;
      // tabs (drawn first: the panel's top edge overlaps their open bottoms)
      const n = tabs.length;
      const strip: Rect = { x: px + 10, y: tabY, w: n * TAB_PITCH - 1, h: 19 };
      const labels = tabs.map((t) => ({ icon: t.icon, tip: t.title }));
      const pick = f.tabs('tabs', strip, labels, idx);
      if (pick !== idx && tabs[pick]) select(tabs[pick], idx, pick);
      f.panel({ x: px, y: py, w: pw, h: ph }, 'panel');
      for (let i = 0; i < n; i++) {
        const b = c.tabs.badge(tabs[i]);
        if (b > 0) badge(f, c, strip.x + i * TAB_PITCH + TAB_W - 6, tabY - 3 + (i === idx ? 0 : 2), b, 0.5 + 0.5 * Math.sin(f.age * 3));
      }
      // title + divider
      const slide = c.reduceMotion() ? 0 : Math.round(dir * 14 * Math.exp(-switchAge * 13));
      const fade = Math.min(1, switchAge / 0.12);
      f.text(tab.title, px + 12 + slide, py + 6, { font: 'title', color: 'ink.0', alpha: fade });
      const tw = Math.max(90, Math.min(190, f.measure(tab.title, { font: 'title' }).w + 40));
      f.panel({ x: px + 10, y: py + 23, w: tw, h: 5 }, 'divider');
      f.closeButton?.({ x: px + pw - (f.touch ? 21 : 16), y: py + 3, w: f.touch ? 18 : 13, h: f.touch ? 18 : 13 });
      const area: Rect = { x: px + 10 + slide, y: py + 31, w: pw - 20, h: ph - 31 - 8 };
      try { tab.draw(f, area); } catch (e) {
        game.debug?.log('menu', `tab ${tab.id} draw failed`, e);
        f.text(`{c:vermilion.1}This page could not be drawn.{/c}`, area.x, area.y, { wrap: area.w });
      }
    },
    onClose() { current = null; },
  };
  return { screen, goto(tab) { wanted = tab; } };
}
