/**
 * Almanac › Goods: category chips with completion, a paged grid of every item on the page (silhouettes until first
 * obtained, a sparkle on new finds), filter chips (All / Found / Missing), and a detail card (count, first found,
 * description/lore; fish records with where and when; Archive status for relics and minerals).
 */
import type { Game } from '@/core/game';
import type { Rect } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import { GOODS_PAGES, SEASON_NAME } from './data';
import { fishTimeLabel } from './logic';
import type { AlmanacApi, AlmanacState } from './types';
import { chip, chipFont, clip, col, itemIcon, pager, pctBar, sfx, spriteOr } from './ui-kit';
import { inputHint } from '@/systems/menu/item-grid';

export interface GoodsNav { goods: string; filter: 'all' | 'found' | 'missing'; gp: Record<string, number>; sel: Record<string, string | null> }

export function drawGoods(f: UiFrame, game: Game, r: Rect, api: AlmanacApi, alm: () => Readonly<AlmanacState>, ids: (p: string) => string[], nav: GoodsNav): void {
  const touch = f.touch;
  // ---- category column
  const colW = touch ? 70 : 64;
  const ch = Math.min(touch ? 21 : 19, Math.floor((r.h + 2) / GOODS_PAGES.length));
  GOODS_PAGES.forEach((p, i) => {
    const cr: Rect = { x: r.x, y: r.y + i * ch, w: colW, h: ch - 2 };
    const c = api.completion(p.id);
    const on = nav.goods === p.id;
    const h = f.hit(`goods.cat.${p.id}`, cr, { focusable: true, tip: `${p.title}: ${c.found}/${c.total} — ${p.blurb}` });
    if (h.clicked && !on) { nav.goods = p.id; sfx(game, 'ui.tab'); }
    f.draw.rect(cr.x, cr.y, cr.w, cr.h, on ? col(game, 'amber.3', 0.45) : h.hovered || h.focused ? col(game, 'paper.3', 0.8) : col(game, 'paper.2', 0.45));
    if (on) f.draw.rect(cr.x, cr.y, 2, cr.h, col(game, 'amber.1'));
    const icon = spriteOr(game, p.icon);
    if (icon) f.sprite(icon, cr.x + 3, cr.y + Math.round((cr.h - 12) / 2) - (icon.startsWith('item.') ? 2 : 0), { scale: icon.startsWith('item.') ? 0.875 : 1 });
    f.text(p.title, cr.x + 19, cr.y + 1, { font: 'small', color: 'ink.0' });
    const done = c.pct >= 100;
    f.text(done ? '{c:amber.1}100%{/c}' : `${c.pct}%`, cr.x + 19, cr.y + 9, { font: 'small', color: 'ink.1' });
  });

  // ---- grid
  const page = GOODS_PAGES.find((p) => p.id === nav.goods) ?? GOODS_PAGES[0]!;
  const detailW = touch ? 118 : 124;
  const g: Rect = { x: r.x + colW + 5, y: r.y, w: r.w - colW - 5 - detailW - 5, h: r.h };
  const s = alm();
  const all = ids(page.id);
  const known = (id: string) => !!s.goods[id];
  const list = nav.filter === 'found' ? all.filter(known) : nav.filter === 'missing' ? all.filter((id) => !known(id)) : all;
  const c = api.completion(page.id);
  f.text(`{b}${page.title}{/b}`, g.x, g.y, { color: 'ink.0' });
  f.text(`${c.found} / ${c.total}`, g.x + g.w, g.y + 1, { font: 'small', color: 'ink.1', align: 'right' });
  pctBar(f, game, { x: g.x, y: g.y + 11, w: g.w, h: 4 }, f.anim(`goods.pct.${page.id}`, c.total ? c.found / c.total : 0, 5));
  // filter chips
  const fy = g.y + 18, fh = touch ? 18 : 12, fw = Math.floor((g.w - 4) / 3);
  const ff = chipFont(f, game, ['All', 'Found', 'Missing'], fw);
  (['all', 'found', 'missing'] as const).forEach((k, i) => {
    if (chip(f, game, `goods.filter.${k}`, { x: g.x + i * (fw + 2), y: fy, w: fw, h: fh }, k === 'all' ? 'All' : k === 'found' ? 'Found' : 'Missing', nav.filter === k, { font: ff })) nav.filter = k;
  });
  const pitch = touch ? 21 : 19;
  const gy = fy + fh + 4;
  const pagerH = touch ? 20 : 16;
  const cols = Math.max(1, Math.floor(g.w / pitch));
  const rows = Math.max(1, Math.floor((g.y + g.h - gy - pagerH) / pitch));
  const per = cols * rows;
  const pages = Math.max(1, Math.ceil(list.length / per));
  const key = `${page.id}:${nav.filter}`;
  let gp = Math.min(nav.gp[key] ?? 0, pages - 1);
  const ox = g.x + Math.floor((g.w - cols * pitch) / 2);
  if (!list.length) f.text(nav.filter === 'found' ? 'Nothing found yet.' : 'Every one found!', g.x + g.w / 2, gy + 20, { align: 'center', font: 'small', color: 'ink.1' });
  const sel = nav.sel[page.id] ?? null;
  list.slice(gp * per, gp * per + per).forEach((id, i) => {
    const x = ox + (i % cols) * pitch, y = gy + Math.floor(i / cols) * pitch;
    const k = known(id);
    const sr: Rect = { x, y, w: pitch - 1, h: pitch - 1 };
    const def = game.content.items.find(id);
    const h = f.hit(`goods.it.${id}`, sr, { focusable: true, tip: k ? def?.name ?? id : 'Not yet found' });
    if (h.clicked) { nav.sel[page.id] = id; sfx(game, 'ui.click', k ? 1.1 : 0.9); }
    const isSel = sel === id;
    f.draw.rect(sr.x, sr.y, sr.w, sr.h, isSel ? col(game, 'amber.3', 0.6) : k ? col(game, 'paper.3', 0.9) : col(game, 'paper.1', 0.55));
    f.draw.rect(sr.x, sr.y + sr.h - 1, sr.w, 1, col(game, 'ink.0', 0.2));
    const off = Math.floor((pitch - 1 - 16) / 2);
    const bob = h.hovered || h.focused ? -1 : 0;
    itemIcon(f, game, id, x + off, y + off + bob, k);
    // freshly found (today) sparkle
    if (k && s.goods[id]!.d === game.clock.dayIndex) {
      const tw = (Math.sin(f.age * 5 + i) + 1) / 2;
      f.draw.rect(x + pitch - 5, y + 1, 2, 2, col(game, 'amber.4', 0.4 + tw * 0.6));
    }
    if (page.id === 'relics' || page.id === 'minerals') {
      if (api.isDonated(id)) f.draw.rect(x + 1, y + 1, 3, 3, col(game, 'spirit.2'));
    }
  });
  const step = pager(f, game, 'goods.pager', g.x, g.y + g.h - pagerH, g.w, gp, pages);
  if (step) { gp = Math.max(0, Math.min(pages - 1, gp + step)); nav.gp[key] = gp; }

  // ---- detail card
  const d: Rect = { x: r.x + r.w - detailW, y: r.y, w: detailW, h: r.h };
  f.panel(d, 'paper');
  if (!sel) {
    const icon = spriteOr(game, page.icon);
    if (icon) f.sprite(icon, d.x + d.w / 2 - 8, d.y + 14, { scale: 1 });
    f.text(page.blurb, d.x + 6, d.y + 36, { font: 'small', color: 'ink.1', wrap: d.w - 12 });
    f.text(`${inputHint(game, f, { kbm: 'Click', touch: 'Tap', pad: 'Choose' })} a square to read about it. Dark shapes are still out there somewhere.`, d.x + 6, d.y + 70, { font: 'small', color: 'ink.1', wrap: d.w - 12 });
    return;
  }
  drawDetail(f, game, d, sel, api, s);
}

function drawDetail(f: UiFrame, game: Game, d: Rect, id: string, api: AlmanacApi, s: Readonly<AlmanacState>): void {
  const def = game.content.items.find(id);
  const g = s.goods[id];
  const ww = d.w - 12;
  if (!g || !def) {
    itemIcon(f, game, id, d.x + d.w / 2 - 16, d.y + 8, false, 2);
    f.text('{b}???{/b}', d.x + d.w / 2, d.y + 44, { align: 'center', color: 'ink.0' });
    const hint = hintFor(game, id);
    f.text(hint, d.x + 6, d.y + 58, { font: 'small', color: 'ink.1', wrap: ww });
    if (api.wanted(id)) f.text('{c:amber.1}The Archive is waiting for one.{/c}', d.x + 6, d.y + d.h - 22, { font: 'small', wrap: ww });
    return;
  }
  f.item({ id, qty: 1 }, d.x + 6, d.y + 6, { scale: 2, qty: false });
  f.text(`{b}${def.name}{/b}`, d.x + 42, d.y + 6, { color: 'ink.0', wrap: d.w - 46 });
  const fish = s.fish[id];
  const cooked = s.cooked[id];
  const countLine = fish ? `Caught ${fish.n}` : cooked ? `Made ${cooked}` : `Obtained ${g.n}`;
  f.text(countLine, d.x + 42, d.y + 26, { font: 'small', color: 'ink.1' });
  const body: Rect = { x: d.x + 2, y: d.y + 42, w: d.w - 4, h: d.h - 44 };
  const lines: string[] = [];
  if (fish) {
    const fd = game.content.fish.find(id);
    lines.push(`{c:water.1}Record:{/c} ${fish.max ? `${fish.max.toFixed(1)} cm` : '—'}${fd ? ` (up to ${fd.size[1]} cm)` : ''}`);
    const where = game.content.maps.find(fish.map)?.name ?? fish.map;
    if (where) lines.push(`{c:water.1}First caught:{/c} ${where}, ${SEASON_NAME[fish.season]} ${fishTimeLabel(fish.t)}`);
    if (fd) {
      lines.push(`{c:water.1}Waters:{/c} ${fd.waters.join(', ')}`);
      lines.push(`{c:water.1}Seasons:{/c} ${fd.seasons === 'all' ? 'all year' : fd.seasons.map((x) => SEASON_NAME[x]).join(', ')}`);
      if (fd.time?.length) lines.push(`{c:water.1}Bites:{/c} ${fd.time.map(([a, b]) => `${fishTimeLabel(a)}–${fishTimeLabel(b % 1440)}`).join(', ')}`);
      if (fd.weather?.length) lines.push(`{c:water.1}Weather:{/c} ${fd.weather.join(', ')}`);
    }
  }
  if (def.tags?.includes('relic') || def.tags?.includes('archive.minerals')) {
    lines.push(api.isDonated(id) ? '{c:spirit.1}On display in the Archive.{/c}' : '{c:amber.1}Not yet in the Archive.{/c}');
  }
  lines.push(def.description);
  if (def.lore) lines.push(`{c:plum.2}${def.lore}{/c}`);
  if (g.d >= 0) lines.push(`{c:ink.1}First found on day ${g.d + 1}.{/c}`);
  const text = lines.join('\n');
  const th = f.measure(text, { font: 'small', wrap: ww - 2 }).h;
  const off = f.scrollBegin(`goods.detail.${id}`, body, th + 6);
  f.text(text, body.x + 4, body.y + 2 + off, { font: 'small', color: 'ink.0', wrap: ww - 2, lineHeight: 9 });
  f.scrollEnd();
  void clip;
}

function hintFor(game: Game, id: string): string {
  const def = game.content.items.find(id);
  if (!def) return 'Unknown.';
  switch (def.category) {
    case 'crop': case 'flower': return 'Something that grows from seed.';
    case 'forage': return 'Found growing wild, if you know where to look.';
    case 'fish': {
      const fd = game.content.fish.find(id);
      return fd ? `Lives in ${fd.waters[0] ?? 'water'}${fd.seasons === 'all' ? '' : ` in ${SEASON_NAME[fd.seasons[0]!]}`}.` : 'Swims somewhere in the valley.';
    }
    case 'artisan': case 'tea': return 'Made by patient hands and good machines.';
    case 'animal_product': return 'A gift of the fold.';
    case 'cooked': return 'Cook or brew it to fill this square.';
    case 'artifact': return 'Lost somewhere down the Hollow Stair.';
    default: return def.tags?.includes('archive.minerals') ? 'Broken out of stone, deep in the Stair.' : 'Still out there somewhere.';
  }
}
