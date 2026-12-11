/** Menu tab `almanac`: a row of sub-page chips, then the chosen page drawn in the remaining area. */
import type { Game } from '@/core/game';
import type { Rect } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import type { AlmanacApi } from './types';
import type { AlmanacScreens } from './ui-screens';
import { chip, chipFont } from './ui-kit';

export const SUBPAGES: [id: string, label: string, icon: string][] = [
  ['goods', 'Goods', 'ui.icon.bag'], ['villagers', 'Villagers', 'ui.icon.social'], ['bestiary', 'Bestiary', 'ui.icon.sword'],
  ['lore', 'Lore', 'ui.icon.info'], ['calendar', 'Calendar', 'ui.icon.clock'], ['records', 'Records', 'ui.icon.star'], ['archive', 'Archive', 'ui.icon.key'],
];

export function registerAlmanacTab(game: Game, api: AlmanacApi, screens: AlmanacScreens, ids: (p: string) => string[]): void {
  void ids;
  game.systems.get('menu').registerTab({
    id: 'almanac', title: 'Almanac', icon: 'ui.icon.almanac', order: 50,
    draw: (f, area) => drawAlmanac(f, game, area, screens),
  });
}

/** Sub-tab strip + page. Shared by the menu tab and the standalone screen. */
export function drawAlmanac(f: UiFrame, game: Game, area: Rect, screens: AlmanacScreens): void {
  const ch = f.touch ? 18 : 14;
  const n = SUBPAGES.length, gap = 2;
  const cw = Math.floor((area.w - gap * (n - 1)) / n);
  const showIcons = cw >= 50;
  const font = chipFont(f, game, SUBPAGES.map(([, l]) => l), cw, showIcons ? 14 : 0);
  SUBPAGES.forEach(([id, label, icon], i) => {
    if (chip(f, game, `alm.sub.${id}`, { x: area.x + i * (cw + gap), y: area.y, w: cw, h: ch }, label, screens.nav.page === id, { icon: showIcons ? icon : null, tip: label, font })) screens.nav.page = id;
  });
  const r: Rect = { x: area.x, y: area.y + ch + 4, w: area.w, h: area.h - ch - 4 };
  screens.drawPage(f, r);
}
