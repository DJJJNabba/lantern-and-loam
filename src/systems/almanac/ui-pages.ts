/**
 * Almanac sub-pages besides Goods: Villagers (met faces + birthdays, delegates detail to the npc Social page),
 * Bestiary (slain counts; lore at 10, drops at 50), Lore (every LoreDef by kind; tap = reading view), Calendar (the
 * season grid: festivals, birthdays, today, tomorrow's forecast), Records (lifetime counters), Archive (sets + cabinet).
 */
import type { Game } from '@/core/game';
import type { LoreDef, MonsterDef, NpcDef } from '@/core/schema';
import type { Rect, Season } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import { FALLBACK_FESTIVALS, SEASON_NAME, SEASONS } from './data';
import { bestiaryTier } from './logic';
import type { AlmanacApi, AlmanacState } from './types';
import { chip, chipFont, clip, col, itemIcon, pager, pctBar, sfx, spriteOr } from './ui-kit';

export interface PagesNav {
  monster: string | null; mpage: number;
  loreKind: string; lpage: number;
  calSeason: Season | null;
  villSeason: Season | null; vpage: number;
  recPlayer: string | null;
}
export const newPagesNav = (): PagesNav => ({ monster: null, mpage: 0, loreKind: 'all', lpage: 0, calSeason: null, villSeason: null, vpage: 0, recPlayer: null });

// ------------------------------------------------------------------------------------------------ helpers

function face(f: UiFrame, game: Game, d: NpcDef, x: number, y: number, size: number, known: boolean): void {
  const pid = d.portrait ?? `portrait.${d.id}`;
  f.draw.rect(x, y, size, size, col(game, known ? 'paper.3' : 'paper.1'));
  if (game.sprites?.has(pid)) {
    f.draw.pushClip(x, y, size, size);
    // 48 px portraits: full size, half size for 24 px chips, a half-size face crop for 12 px dots
    const scale = size >= 40 ? 1 : 0.5;
    const ox = size >= 20 ? Math.floor((size - 48 * scale) / 2) : -6, oy = size >= 20 ? 0 : -4;
    const tint = known ? {} : { tint: [0.12, 0.1, 0.18] as [number, number, number], alpha: 0.5 };
    f.draw.sprite(pid, x + ox, y + oy, { topLeft: true, scale, ...tint });
    f.draw.popClip();
  } else f.text(known ? d.name[0] ?? '?' : '?', x + size / 2, y + size / 2 - 4, { align: 'center', color: 'ink.0' });
  f.draw.rect(x, y + size - 1, size, 1, col(game, 'ink.0', 0.3));
}

const npcs = (game: Game): NpcDef[] => [...game.content.npcs.all()].filter((d) => !d.id.startsWith('dev')).sort((a, b) => a.name.localeCompare(b.name));
function met(game: Game, id: string): boolean {
  if (!game.systems.has('npc')) return false;
  try { return game.systems.get('npc').status(game.net.localId, id) !== 'stranger'; } catch { return false; }
}
function hearts(game: Game, id: string): number {
  if (!game.systems.has('npc')) return 0;
  try { return game.systems.get('npc').hearts(game.net.localId, id); } catch { return 0; }
}
function festivals(game: Game): { name: string; season: Season; day: number }[] {
  const defs = game.content.festivals.all();
  return defs.length ? defs.map((d) => ({ name: d.name, season: d.season, day: d.day })) : FALLBACK_FESTIVALS;
}
function seasonPicker(f: UiFrame, game: Game, id: string, x: number, y: number, w: number, s: Season): Season {
  const i = SEASONS.indexOf(s);
  const step = pager(f, game, id, x, y, w, i, 4);
  const nx = (i + step + 4) % 4;
  const st = spriteOr(game, [`ui.icon.season.${SEASONS[nx]}`]);
  const label = SEASON_NAME[SEASONS[nx]!];
  const lw = f.measure(label).w + (st ? 14 : 0);
  if (st) f.sprite(st, Math.round(x + w / 2 - lw / 2), y + (f.touch ? 3 : 1));
  f.text(label, Math.round(x + w / 2 - lw / 2 + (st ? 14 : 0)), y + (f.touch ? 4 : 2), { color: 'ink.0' });
  return SEASONS[nx]!;
}

// ------------------------------------------------------------------------------------------------ villagers

export function drawVillagers(f: UiFrame, game: Game, r: Rect, nav: PagesNav): void {
  const list = npcs(game);
  const listW = Math.floor(r.w * 0.58);
  const size = f.touch ? 26 : 24, pitch = size + 3;
  const cols = Math.max(1, Math.floor(listW / pitch));
  const rows = Math.max(1, Math.floor((r.h - 26) / (pitch + 6)));
  const per = cols * rows;
  const pages = Math.max(1, Math.ceil(list.length / per));
  nav.vpage = Math.min(nav.vpage, pages - 1);
  const known = list.filter((d) => met(game, d.id)).length;
  f.text(`{b}Villagers met{/b}  {c:ink.1}${known} / ${list.length}{/c}`, r.x, r.y, { color: 'ink.0' });
  pctBar(f, game, { x: r.x, y: r.y + 11, w: listW - 4, h: 4 }, list.length ? known / list.length : 0, 'vermilion');
  list.slice(nav.vpage * per, nav.vpage * per + per).forEach((d, i) => {
    const x = r.x + (i % cols) * pitch, y = r.y + 20 + Math.floor(i / cols) * (pitch + 6);
    const k = met(game, d.id);
    const h = f.hit(`vill.${d.id}`, { x, y, w: size, h: size + 6 }, { focusable: true, tip: k ? `${d.name} — ${d.role} / ${hearts(game, d.id)} bonds` : 'Not yet met' });
    if (h.clicked && k && game.systems.has('npc')) { sfx(game, 'ui.click'); try { game.systems.get('npc').openSocial(); } catch { /* */ } }
    face(f, game, d, x, y, size, k);
    if (k) {
      const n = hearts(game, d.id);
      for (let b = 0; b < Math.min(10, n); b++) f.draw.rect(x + 1 + (b % 5) * 5, y + size + 1 + Math.floor(b / 5) * 3, 4, 2, col(game, 'vermilion.2'));
    }
  });
  const step = pager(f, game, 'vill.pager', r.x, r.y + r.h - (f.touch ? 18 : 14), listW - 4, nav.vpage, pages);
  if (step) nav.vpage = Math.max(0, Math.min(pages - 1, nav.vpage + step));

  // birthdays panel
  const p: Rect = { x: r.x + listW + 4, y: r.y, w: r.w - listW - 4, h: r.h };
  f.panel(p, 'paper');
  const season = nav.villSeason ?? game.clock.season;
  nav.villSeason = seasonPicker(f, game, 'vill.season', p.x + 4, p.y + 4, p.w - 8, season);
  f.text('Birthdays', p.x + 6, p.y + (f.touch ? 25 : 21), { font: 'small', color: 'ink.1' });
  const bdays = list.filter((d) => d.birthday?.season === nav.villSeason).sort((a, b) => a.birthday.day - b.birthday.day);
  const body: Rect = { x: p.x + 2, y: p.y + (f.touch ? 34 : 30), w: p.w - 4, h: p.h - (f.touch ? 36 : 32) - (game.systems.has('npc') ? (f.touch ? 22 : 18) : 0) };
  const off = f.scrollBegin(`vill.bd.${nav.villSeason}`, body, bdays.length * 14 + 4);
  bdays.forEach((d, i) => {
    const y = body.y + 2 + off + i * 14;
    const today = d.birthday.season === game.clock.season && d.birthday.day === game.clock.day;
    if (today) f.draw.rect(body.x + 2, y - 1, body.w - 8, 13, col(game, 'amber.3', 0.5));
    f.text(String(d.birthday.day).padStart(2, ' '), body.x + 16, y + 2, { font: 'small', color: 'ink.1', align: 'right' });
    face(f, game, d, body.x + 20, y, 12, met(game, d.id));
    f.text(clip(f, met(game, d.id) ? d.name : '???', body.w - 44, 'small'), body.x + 36, y + 2, { font: 'small', color: today ? 'vermilion.1' : 'ink.0' });
  });
  if (!bdays.length) f.text('None this season.', body.x + 6, body.y + 4, { font: 'small', color: 'ink.1' });
  f.scrollEnd();
  if (game.systems.has('npc')) {
    const bh = f.touch ? 18 : 15;
    if (f.button('vill.social', { x: p.x + 4, y: p.y + p.h - bh - 3, w: p.w - 8, h: bh }, 'Social page', { icon: 'ui.icon.social' })) {
      try { game.systems.get('npc').openSocial(); } catch { /* */ }
    }
  }
}

// ------------------------------------------------------------------------------------------------ bestiary

export function drawBestiary(f: UiFrame, game: Game, r: Rect, s: Readonly<AlmanacState>, nav: PagesNav): void {
  const all: MonsterDef[] = [...game.content.monsters.all()].sort((a, b) => (Number(!!a.boss) - Number(!!b.boss)) || ((a.spawn?.[0]?.floors?.[0] ?? 0) - (b.spawn?.[0]?.floors?.[0] ?? 0)));
  if (!all.length) { f.text('No creatures are known to stir in the Stair.', r.x + 4, r.y + 4, { color: 'ink.1' }); return; }
  const listW = Math.floor(r.w * 0.5);
  const seen = all.filter((m) => (s.monsters[m.id] ?? 0) > 0).length;
  f.text(`{b}Bestiary{/b}  {c:ink.1}${seen} / ${all.length}{/c}`, r.x, r.y, { color: 'ink.0' });
  pctBar(f, game, { x: r.x, y: r.y + 11, w: listW - 4, h: 4 }, seen / all.length, 'plum');
  const size = f.touch ? 26 : 24;
  const cols = Math.max(1, Math.floor((listW - 2) / (size + 2)));
  const rows = Math.max(1, Math.floor((r.h - 20 - (f.touch ? 20 : 16)) / (size + 2)));
  const per = cols * rows, pages = Math.max(1, Math.ceil(all.length / per));
  nav.mpage = Math.min(nav.mpage, pages - 1);
  if (!nav.monster) nav.monster = all.find((m) => (s.monsters[m.id] ?? 0) > 0)?.id ?? all[0]!.id;
  all.slice(nav.mpage * per, nav.mpage * per + per).forEach((m, i) => {
    const x = r.x + (i % cols) * (size + 2), y = r.y + 19 + Math.floor(i / cols) * (size + 2);
    const n = s.monsters[m.id] ?? 0;
    const h = f.hit(`best.${m.id}`, { x, y, w: size, h: size }, { focusable: true, tip: n ? `${m.name} ×${n}` : 'Unknown' });
    if (h.clicked) { nav.monster = m.id; sfx(game, 'ui.click'); }
    f.draw.rect(x, y, size, size, nav.monster === m.id ? col(game, 'amber.3', 0.6) : col(game, m.boss ? 'plum.4' : 'paper.2', m.boss ? 0.5 : 0.8));
    monsterIcon(f, game, m, x, y, size, n > 0);
    if (m.boss) f.draw.rect(x + size - 4, y + 1, 3, 3, col(game, 'vermilion.2'));
  });
  const step = pager(f, game, 'best.pager', r.x, r.y + r.h - (f.touch ? 18 : 14), listW - 4, nav.mpage, pages);
  if (step) nav.mpage = Math.max(0, Math.min(pages - 1, nav.mpage + step));
  const m = all.find((x) => x.id === nav.monster) ?? all[0]!;
  const p: Rect = { x: r.x + listW + 4, y: r.y, w: r.w - listW - 4, h: r.h };
  f.panel(p, 'paper');
  const n = s.monsters[m.id] ?? 0, tier = bestiaryTier(n);
  const ww = p.w - 12;
  if (tier === 0) {
    f.text('{b}???{/b}', p.x + p.w / 2, p.y + 10, { align: 'center', color: 'ink.0' });
    f.text('Something moves down there. Defeat one to learn its name.', p.x + 6, p.y + 26, { font: 'small', color: 'ink.1', wrap: ww });
    return;
  }
  monsterIcon(f, game, m, p.x + 4, p.y + 4, 32, true);
  f.text(`{b}${m.name}{/b}`, p.x + 40, p.y + 5, { color: m.boss ? 'vermilion.1' : 'ink.0', wrap: p.w - 44 });
  f.text(`Defeated ${n}`, p.x + 40, p.y + 17, { font: 'small', color: 'ink.1' });
  const floors = m.spawn?.find((sp) => sp.floors)?.floors;
  f.text(`${m.hp} health / ${m.damage} harm${floors ? ` / floors ${floors[0]}–${floors[1]}` : ''}`, p.x + 40, p.y + 26, { font: 'small', color: 'ink.1' });
  const body: Rect = { x: p.x + 2, y: p.y + 38, w: p.w - 4, h: p.h - 40 };
  const next = tier === 1 ? 10 : tier === 2 ? 50 : 0;
  const lore = tier >= 2 ? (m.lore ?? 'Dorian has nothing written about it yet.') : `{c:ink.1}Defeat ${next - n} more to learn its story.{/c}`;
  const loreH = f.measure(lore, { font: 'small', wrap: ww }).h;
  const off = f.scrollBegin(`best.d.${m.id}`, body, loreH + 40);
  let y = body.y + 2 + off;
  f.text(lore, body.x + 4, y, { font: 'small', color: 'ink.0', wrap: ww }); y += loreH + 4;
  if (tier >= 3) {
    f.text('Drops', body.x + 4, y, { font: 'small', color: 'ink.1' }); y += 9;
    m.drops.slice(0, 8).forEach((dr, i) => itemIcon(f, game, dr.item, body.x + 4 + i * 17, y, !!s.goods[dr.item]));
  } else if (tier === 2) {
    f.text(`{c:ink.1}Defeat ${50 - n} more to learn what it carries.{/c}`, body.x + 4, y, { font: 'small', wrap: ww });
  }
  f.scrollEnd();
}

function monsterIcon(f: UiFrame, game: Game, m: MonsterDef, x: number, y: number, size: number, known: boolean): void {
  const id = m.sprite ?? `monster.${m.id}`;
  if (!game.sprites?.has(id)) { f.text(known ? m.name[0] ?? '?' : '?', x + size / 2, y + size / 2 - 4, { align: 'center', color: 'ink.0' }); return; }
  const fr = game.sprites.frame(id, 0);
  const sc = Math.min(1, (size - 2) / Math.max(fr.w, fr.h));
  const scale = sc >= 1 ? 1 : 0.5;
  f.draw.pushClip(x, y, size, size);
  const w = fr.w * scale, h = fr.h * scale;
  f.draw.sprite(id, Math.round(x + (size - w) / 2), Math.round(y + (size - h) / 2), known ? { topLeft: true, scale } : { topLeft: true, scale, tint: [0.12, 0.1, 0.18], alpha: 0.55 });
  f.draw.popClip();
}

// ------------------------------------------------------------------------------------------------ lore

const LORE_KINDS: [string, string][] = [['all', 'All'], ['book', 'Books'], ['inscription', 'Carvings'], ['legend', 'Legends'], ['song', 'Songs'], ['letter', 'Letters'], ['almanac', 'Sayings']];

export function drawLore(f: UiFrame, game: Game, r: Rect, s: Readonly<AlmanacState>, nav: PagesNav, read: (id: string) => void): void {
  const all: readonly LoreDef[] = game.content.lore.all();
  const found = all.filter((l) => s.lore[l.id]).length;
  f.text(`{b}Lore{/b}  {c:ink.1}${found} / ${all.length} found{/c}`, r.x, r.y, { color: 'ink.0' });
  pctBar(f, game, { x: r.x + 130, y: r.y + 3, w: r.w - 130, h: 4 }, all.length ? found / all.length : 0, 'plum');
  const ch = f.touch ? 18 : 12; // M-12: filters reach 18 px on touch
  const cw = Math.floor((r.w - (LORE_KINDS.length - 1) * 2) / LORE_KINDS.length);
  const labels = LORE_KINDS.map(([k, label]) => `${label} ${k === 'all' ? found : all.filter((l) => (l.kind === k || (k === 'letter' && l.kind === 'note')) && s.lore[l.id]).length}`);
  const lf = chipFont(f, game, labels, cw);
  LORE_KINDS.forEach(([k], i) => {
    if (chip(f, game, `lore.k.${k}`, { x: r.x + i * (cw + 2), y: r.y + 12, w: cw, h: ch }, labels[i]!, nav.loreKind === k, { font: lf })) { nav.loreKind = k; nav.lpage = 0; }
  });
  const list = all.filter((l) => nav.loreKind === 'all' || l.kind === nav.loreKind || (nav.loreKind === 'letter' && l.kind === 'note'))
    .sort((a, b) => Number(!s.lore[a.id]) - Number(!s.lore[b.id]) || a.title.localeCompare(b.title));
  const top = r.y + 12 + ch + 4;
  const rowH = f.touch ? 20 : 16, colsN = 2, colW = Math.floor((r.w - 4) / colsN);
  const rows = Math.max(1, Math.floor((r.h - (top - r.y) - (f.touch ? 20 : 16)) / rowH));
  const per = rows * colsN, pages = Math.max(1, Math.ceil(list.length / per));
  nav.lpage = Math.min(nav.lpage, pages - 1);
  list.slice(nav.lpage * per, nav.lpage * per + per).forEach((l, i) => {
    const x = r.x + Math.floor(i / rows) * (colW + 4), y = top + (i % rows) * rowH;
    const k = !!s.lore[l.id];
    const rr: Rect = { x, y, w: colW, h: rowH - 2 };
    const h = f.hit(`lore.${l.id}`, rr, { focusable: true, tip: k ? `${l.title}${l.author ? ` — ${l.author}` : ''}` : 'Not yet found' });
    f.draw.rect(rr.x, rr.y, rr.w, rr.h, k ? (h.hovered || h.focused ? col(game, 'amber.3', 0.45) : col(game, 'paper.3', 0.8)) : col(game, 'paper.1', 0.4));
    f.draw.rect(rr.x, rr.y, 3, rr.h, col(game, k ? kindColour(l.kind) : 'ink.1', k ? 1 : 0.3));
    f.text(clip(f, k ? l.title : '. . .', rr.w - 12, 'body'), rr.x + 6, rr.y + Math.round((rr.h - 9) / 2), { color: k ? 'ink.0' : 'ink.1' });
    if (h.clicked && k) { sfx(game, 'ui.page'); read(l.id); }
  });
  const step = pager(f, game, 'lore.pager', r.x, r.y + r.h - (f.touch ? 18 : 14), r.w, nav.lpage, pages);
  if (step) nav.lpage = Math.max(0, Math.min(pages - 1, nav.lpage + step));
}

export function kindColour(kind: string): string {
  return ({ book: 'indigo.3', inscription: 'stone.3', legend: 'plum.3', song: 'moss.3', letter: 'vermilion.2', note: 'vermilion.3', almanac: 'straw.2' } as Record<string, string>)[kind] ?? 'ink.1';
}

// ------------------------------------------------------------------------------------------------ calendar

export function drawCalendar(f: UiFrame, game: Game, r: Rect, nav: PagesNav): void {
  const season = nav.calSeason ?? game.clock.season;
  const sideW = f.touch ? 118 : 124;
  const g: Rect = { x: r.x, y: r.y, w: r.w - sideW - 6, h: r.h };
  nav.calSeason = seasonPicker(f, game, 'cal.season', g.x, g.y, g.w, season);
  const top = g.y + (f.touch ? 21 : 17);
  const cw = Math.floor(g.w / 7), chh = Math.floor((g.h - (top - g.y) - 9) / 4);
  const days = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
  days.forEach((d, i) => f.text(d, g.x + i * cw + cw / 2, top, { font: 'small', color: i >= 5 ? 'vermilion.1' : 'ink.1', align: 'center' }));
  const fests = festivals(game).filter((x) => x.season === nav.calSeason);
  const bdays = npcs(game).filter((d) => d.birthday?.season === nav.calSeason);
  for (let day = 1; day <= 28; day++) {
    const i = day - 1, x = g.x + (i % 7) * cw, y = top + 9 + Math.floor(i / 7) * chh;
    const today = nav.calSeason === game.clock.season && day === game.clock.day;
    const past = nav.calSeason === game.clock.season && day < game.clock.day;
    const fest = fests.find((x2) => x2.day === day);
    const bd = bdays.find((d) => d.birthday.day === day);
    const cell: Rect = { x: x + 1, y, w: cw - 2, h: chh - 2 };
    const tip = [fest ? `{c:amber.1}${fest.name}{/c}` : '', bd ? `${met(game, bd.id) ? bd.name : 'Someone'}'s birthday` : ''].filter(Boolean).join('\n');
    const h = f.hit(`cal.${day}`, cell, { focusable: true, ...(tip ? { tip: `${SEASON_NAME[nav.calSeason]} ${day}\n${tip}` } : {}) });
    f.draw.rect(cell.x, cell.y, cell.w, cell.h, col(game, fest ? 'amber.4' : 'paper.2', fest ? 0.75 : past ? 0.3 : 0.6));
    f.draw.rect(cell.x, cell.y + cell.h - 1, cell.w, 1, col(game, 'ink.0', 0.18));
    if (h.hovered || h.focused) f.draw.rect(cell.x, cell.y, cell.w, cell.h, col(game, 'amber.3', 0.3));
    f.text(String(day), cell.x + 2, cell.y + 1, { font: 'small', color: past ? 'ink.1' : 'ink.0' });
    if (fest) {
      const ic = spriteOr(game, ['ui.icon.lantern', 'ui.icon.star']);
      if (ic) f.sprite(ic, cell.x + cell.w - 13, cell.y + 1);
    }
    if (bd) face(f, game, bd, cell.x + cell.w - 13, cell.y + cell.h - 13, 12, met(game, bd.id));
    if (today) {
      const pulse = 0.6 + 0.4 * Math.sin(f.age * 4);
      const c = col(game, 'vermilion.2', pulse);
      f.draw.rect(cell.x, cell.y, cell.w, 1, c); f.draw.rect(cell.x, cell.y + cell.h - 1, cell.w, 1, c);
      f.draw.rect(cell.x, cell.y, 1, cell.h, c); f.draw.rect(cell.x + cell.w - 1, cell.y, 1, cell.h, c);
    }
  }
  // side: today, tomorrow's weather, upcoming
  const p: Rect = { x: r.x + r.w - sideW, y: r.y, w: sideW, h: r.h };
  f.panel(p, 'paper');
  const c = game.clock;
  f.text(`{b}${SEASON_NAME[c.season]} ${c.day}{/b}`, p.x + 6, p.y + 5, { color: 'ink.0' });
  f.text(`Year ${c.year} / ${c.format()}`, p.x + 6, p.y + 16, { font: 'small', color: 'ink.1' });
  const wt = spriteOr(game, [`ui.icon.weather.${c.tomorrow}`]);
  f.text('Tomorrow', p.x + 6, p.y + 28, { font: 'small', color: 'ink.1' });
  if (wt) f.sprite(wt, p.x + 6, p.y + 37);
  f.text(weatherWord(c.tomorrow), p.x + (wt ? 22 : 6), p.y + 39, { color: 'ink.0' });
  f.draw.rect(p.x + 6, p.y + 52, p.w - 12, 1, col(game, 'ink.1', 0.3));
  f.text('Coming up', p.x + 6, p.y + 56, { font: 'small', color: 'ink.1' });
  const up: string[] = [];
  for (let k = 0; k < 10 && up.length < 6; k++) {
    let d = c.day + k, si = SEASONS.indexOf(c.season);
    if (d > 28) { d -= 28; si = (si + 1) % 4; }
    const s = SEASONS[si]!;
    const when = k === 0 ? 'Today' : k === 1 ? 'Tmrw' : `${SEASON_NAME[s].slice(0, 3)} ${d}`;
    for (const fe of festivals(game)) if (fe.season === s && fe.day === d) up.push(`{c:amber.1}${when}{/c} ${fe.name}`);
    for (const n of npcs(game)) if (n.birthday?.season === s && n.birthday.day === d && met(game, n.id)) up.push(`{c:vermilion.1}${when}{/c} ${n.name}'s birthday`);
  }
  if (!up.length) up.push('A quiet stretch of days.');
  up.forEach((u, i) => f.text(clip(f, u, p.w - 12), p.x + 6, p.y + 66 + i * 9, { font: 'small', color: 'ink.0' }));
}

function weatherWord(w: string): string {
  return ({ clear: 'Clear', sunny: 'Sunny', rain: 'Rain', storm: 'Storms', mist: 'Mist', snow: 'Snow', cloudy: 'Cloudy', windy: 'Windy' } as Record<string, string>)[w] ?? (w ? w[0]!.toUpperCase() + w.slice(1) : '—');
}

// ------------------------------------------------------------------------------------------------ records

export function drawRecords(f: UiFrame, game: Game, r: Rect, api: AlmanacApi, s: Readonly<AlmanacState>, nav: PagesNav): void {
  const players = game.players?.all() ?? [];
  const pid = nav.recPlayer && players.some((p) => p.id === nav.recPlayer) ? nav.recPlayer : game.net.localId;
  let top = r.y;
  if (players.length > 1) {
    const cw = Math.min(90, Math.floor(r.w / players.length) - 2);
    players.forEach((p, i) => { if (chip(f, game, `rec.p.${p.id}`, { x: r.x + i * (cw + 2), y: r.y, w: cw, h: f.touch ? 18 : 12 }, clip(f, p.name, cw - 6), pid === p.id)) nav.recPlayer = p.id; });
    top += f.touch ? 21 : 15;
  }
  const rec = (k: string) => api.record(pid, k);
  const ledger = game.systems.has('day') ? (game.systems.get('day') as unknown as { ledger?(): { total?: number } }).ledger?.() : undefined;
  const lit = game.systems.has('rites') ? (() => { try { return game.systems.get('rites').litCount(); } catch { return 0; } })() : 0;
  const metN = npcs(game).filter((d) => met(game, d.id)).length;
  const loreN = Object.keys(s.lore).length;
  const ap = api.archiveProgress();
  const all = api.completion();
  const rows: [string, string, string | number][] = [
    ['ui.icon.coin', 'Chimes earned (farm)', fmt(game.wallet?.earned ?? 0)],
    ['ui.icon.bag', 'Shipped (farm)', fmt(ledger?.total ?? 0)],
    ['ui.icon.sun', 'Days on the mountain', rec('days') || game.clock.dayIndex + 1],
    ['ui.icon.leaf', 'Crops harvested', rec('crops')],
    ['ui.icon.fish', 'Fish caught', rec('fish') + (rec('legendary') ? ` (${rec('legendary')} legendary)` : '')],
    ['ui.icon.leaf', 'Forage gathered', rec('forage')],
    ['ui.icon.hammer', 'Rocks broken / trees felled', `${rec('rocks')} / ${rec('trees')}`],
    ['ui.icon.key', 'Deepest floor reached', rec('deepest') || '—'],
    ['ui.icon.sword', 'Creatures defeated', rec('slain')],
    ['ui.icon.gift', 'Gifts given', rec('gifts')],
    ['ui.icon.chat', 'Villagers met (you)', `${metN}`],
    ['ui.icon.craft', 'Dishes cooked / things crafted', `${rec('cooked')} / ${rec('crafted')}`],
    ['ui.icon.almanac', 'Almanac complete (farm)', `${all.pct}%`],
    ['ui.icon.info', 'Lore found (farm)', loreN],
    ['ui.icon.lantern', 'Lanterns relit (farm)', `${lit} / 9`],
    ['ui.icon.star', 'Archive pieces (farm)', `${ap.donated} / ${ap.total}`],
  ];
  const colsN = 2, colW = Math.floor((r.w - 6) / colsN);
  const rowH = Math.max(10, Math.min(f.touch ? 18 : 16, Math.floor((r.y + r.h - top) / Math.ceil(rows.length / colsN))));
  const per = Math.ceil(rows.length / colsN);
  rows.forEach(([icon, label, v], i) => {
    const x = r.x + Math.floor(i / per) * (colW + 6), y = top + (i % per) * rowH;
    if (i % 2 === 0) f.draw.rect(x, y, colW, rowH - 1, col(game, 'paper.2', 0.45));
    if (game.sprites?.has(icon) && rowH >= 13) f.sprite(icon, x + 2, y + Math.round((rowH - 13) / 2));
    f.text(clip(f, label, colW - 70), x + 17, y + Math.round((rowH - 9) / 2), { font: 'small', color: 'ink.1' });
    f.text(String(v), x + colW - 3, y + Math.round((rowH - 10) / 2), { color: 'ink.0', align: 'right' });
  });
}

const fmt = (n: number): string => Math.floor(n).toLocaleString('en-US');

// ------------------------------------------------------------------------------------------------ archive

export function drawArchive(f: UiFrame, game: Game, r: Rect, api: AlmanacApi): void {
  const ap = api.archiveProgress();
  f.text(`{b}The Archive{/b}  {c:ink.1}${ap.donated} / ${ap.total} on display{/c}`, r.x, r.y, { color: 'ink.0' });
  pctBar(f, game, { x: r.x, y: r.y + 11, w: r.w, h: 4 }, ap.total ? ap.donated / ap.total : 0, 'spirit');
  const rowH = f.touch ? 19 : 17;
  const icon = 15;
  let y = r.y + 19;
  const labelW = 136;
  for (const st of ap.sets) {
    const h = f.hit(`arc.set.${st.id}`, { x: r.x, y, w: r.w, h: rowH - 1 }, { tip: `${st.name}: ${st.blurb}` });
    void h;
    f.draw.rect(r.x, y, r.w, rowH - 1, col(game, st.done ? 'spirit.3' : 'paper.2', st.done ? 0.35 : 0.45));
    f.text(clip(f, st.name, labelW - 30, 'body'), r.x + 3, y + Math.round((rowH - 9) / 2), { color: st.done ? 'spirit.0' : 'ink.0' });
    if (st.done && game.sprites?.has('ui.icon.check')) f.sprite('ui.icon.check', r.x + r.w - 14, y + Math.round((rowH - 13) / 2));
    f.text(`${st.have}/${st.total}`, r.x + labelW - 2, y + Math.round((rowH - 8) / 2), { font: 'small', color: 'ink.1', align: 'right' });
    st.relics.forEach((id, i) => {
      const x = r.x + labelW + 4 + i * (icon + 2);
      if (x + icon > r.x + r.w) return;
      itemIcon(f, game, id, x, y + Math.round((rowH - 1 - 16) / 2), api.isDonated(id), 1);
    });
    y += rowH;
  }
  // mineral cabinet
  const minerals = game.content.items.all().filter((d) => d.tags?.includes('archive.minerals') && !d.tags.includes('relic'));
  f.draw.rect(r.x, y, r.w, rowH - 1, col(game, 'paper.2', 0.45));
  f.text('Mineral cabinet', r.x + 3, y + Math.round((rowH - 9) / 2), { color: 'ink.0' });
  f.text(`${ap.minerals}/${ap.mineralTotal}`, r.x + labelW - 2, y + Math.round((rowH - 8) / 2), { font: 'small', color: 'ink.1', align: 'right' });
  const per = Math.max(1, Math.floor((r.w - labelW - 4) / 15));
  minerals.slice(0, per).forEach((d, i) => itemIcon(f, game, d.id, r.x + labelW + 4 + i * 15, y + Math.round((rowH - 1 - 16) / 2), api.isDonated(d.id), 1));
  y += rowH + 2;
  if (y + 9 < r.y + r.h) f.text('Bring relics and minerals to Dorian\'s desk in the Archive.', r.x + 2, y, { font: 'small', color: 'ink.1' });
}
