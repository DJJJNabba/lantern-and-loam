/**
 * The Lanterns page: the nine in Kindling Song order (lit / dark, sets done), and a detail pane for the selected one
 * (Warden, boon, the verse of the Kindling Song once lit). Registered as the menu tab `lanterns` when the menu system
 * exists, and always as the standalone screen `rites.lanterns` (opened by the Ninefold Ring).
 */
import type { RitesApi } from '@/core/apis';
import type { Game } from '@/core/game';
import type { Rect } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import { setDone } from './logic';
import { REFRAIN, WARDENS } from './wardens';

export function registerLanternsPage(game: Game, api: RitesApi): void {
  const g = game as Partial<Game>;
  let sel = 0;
  let age = 0;

  const page = (f: UiFrame, area: Rect): void => {
    age += f.dt;
    // touch: rows are >= 19 px (18 px target + gap, M-12) and the list scrolls when nine do not fit
    const rowH = Math.max(f.touch ? 19 : 16, Math.min(22, Math.floor((area.h - 12) / 9)));
    const listW = Math.min(150, Math.floor(area.w * 0.38));
    const lit = WARDENS.filter((w) => api.lit(w.rite)).length;
    const listR: Rect = { x: area.x, y: area.y, w: listW, h: area.h - 12 };
    const scroll = rowH * WARDENS.length > listR.h;
    const off = scroll ? f.scrollBegin('ln.list', listR, rowH * WARDENS.length) : 0;
    // ---- list
    WARDENS.forEach((w, i) => {
      const y = area.y + off + i * rowH;
      const r: Rect = { x: area.x, y, w: listW - (scroll ? 8 : 0), h: rowH - 1 };
      const on = api.lit(w.rite);
      const h = f.hit(`ln:${w.rite}`, r, { focusable: true });
      if (h.clicked || h.focused) sel = i;
      const active = sel === i;
      // palette rows (were raw RGB); idle rows dark enough that the paper captions read (qa-ui)
      const bg = g.ui?.color?.(active ? 'slate.2' : h.hovered ? 'slate.1' : 'slate.0');
      f.draw.rect(r.x, r.y, r.w, r.h, bg ? [bg[0], bg[1], bg[2], active ? 0.92 : h.hovered ? 0.8 : 0.7] : [0.1, 0.12, 0.18, 0.7]);
      f.draw.pushClip(r.x, r.y, r.w, r.h);
      f.sprite(`obj.struct.ring_${w.rite}`, r.x + 3, r.y + r.h - 22, { frame: on ? 1 : 0 });
      f.draw.popClip();
      f.text(w.lantern.replace('Lantern of ', ''), r.x + 22, r.y + 2, { color: on ? 'spirit.3' : 'paper.3', shadow: 'ink.0' });
      const rd = api.def(w.rite);
      const pr = rd ? api.progress(w.rite) : null;
      f.text(on ? 'burning' : pr ? `${pr.done}/${pr.total} sets` : 'dark', r.x + r.w - 4, r.y + Math.max(2, rowH - 10), { font: 'small', align: 'right', color: on ? 'spirit.3' : 'paper.3' });
    });
    if (scroll) f.scrollEnd();
    // ---- detail
    const D: Rect = { x: area.x + listW + 6, y: area.y, w: area.w - listW - 6, h: area.h - 12 };
    f.draw.rect(D.x, D.y, D.w, D.h, [0.06, 0.08, 0.12, 0.75]);
    const w = WARDENS[sel];
    const r = api.def(w.rite);
    const on = api.lit(w.rite);
    // Warden silhouette (glowing when awake)
    if (g.sprites?.has(w.sheet)) {
      const fr = g.sprites.frame(w.sheet, 0);
      const sc = Math.min(1, (D.w * 0.45) / fr.w, (D.h - 30) / fr.h);
      const x = Math.round(D.x + D.w - fr.w * sc - 4), y = Math.round(D.y + D.h - fr.h * sc - 4);
      const pulse = 0.5 + 0.5 * Math.sin(age * 1.5);
      f.draw.sprite(w.sheet, x, y, on ? { alpha: 0.55 + 0.25 * pulse, scale: sc } : { alpha: 0.6, scale: sc, tint: [0.12, 0.2, 0.26] });
    }
    let y = D.y + 5;
    f.text(`{b}${r?.name ?? w.lantern}{/b}`, D.x + 6, y, { color: on ? 'spirit.3' : 'paper.4', shadow: 'ink.0' }); y += 12;
    f.text(`${w.name}, ${w.animal}`, D.x + 6, y, { font: 'small', color: 'spirit.1' }); y += 11;
    if (on) {
      f.text(`{c:paper.2}Boon{/c}  ${w.boonTitle}`, D.x + 6, y, { font: 'small', wrap: D.w - 12, color: 'paper.4' }); y += 13;
      const verse = `${w.verse[0]}\n${w.verse[1]}`;
      const sz = f.text(verse, D.x + 6, y, { wrap: Math.max(120, D.w * 0.62), color: 'spirit.3', shadow: 'ink.0', lineHeight: 10 });
      y += sz.h + 5;
      if (lit === WARDENS.length) f.text(`${REFRAIN[0]}\n${REFRAIN[1]}`, D.x + 6, y, { font: 'small', wrap: D.w * 0.62, color: 'amber.4', lineHeight: 8 });
      else f.text(w.saying, D.x + 6, y, { font: 'small', wrap: Math.max(110, D.w * 0.55), color: 'paper.2', lineHeight: 8 });
    } else if (r) {
      const st = api.state(w.rite);
      f.text(`Offerings at ${prettyMap(w.map)}`, D.x + 6, y, { font: 'small', color: 'paper.2' }); y += 10;
      for (const o of r.offerings) {
        const done = setDone(o, st?.sets[o.id]);
        f.text(`${done ? '{c:moss.3}•{/c}' : '{c:ink.2}–{/c}'} ${o.name}`, D.x + 8, y, { font: 'small', color: done ? 'moss.3' : 'paper.3' });
        y += 9;
        if (y > D.y + D.h - 18) break;
      }
      if (api.complete(w.rite)) f.text('Ready to be lit.', D.x + 6, y + 2, { font: 'small', color: 'amber.3' });
    } else {
      f.text(`It stands dark at ${prettyMap(w.map)}.\nNobody remembers what it asks for.`, D.x + 6, y, { font: 'small', wrap: D.w * 0.6, color: 'paper.2', lineHeight: 9 });
    }
    // ---- footer: the nine-dot
    const fy = area.y + area.h - 9;
    for (let i = 0; i < 9; i++) f.draw.rect(area.x + 2 + i * 6, fy + 2, 4, 4, api.lit(WARDENS[i].rite) ? [0.55, 1, 0.92, 1] : [0.3, 0.32, 0.4, 1]);
    f.text(`${lit} of 9 lanterns burn`, area.x + 60, fy, { font: 'small', color: 'spirit.1' });
  };

  game.ui.register({
    id: 'rites.lanterns', pause: true,
    onOpen() { age = 0; },
    draw(f) {
      const s = f.safe;
      const P: Rect = { x: s.x + 4, y: s.y + 4, w: s.w - 8, h: s.h - 8 };
      f.panel(P, 'dark');
      f.closeButton?.();
      f.text('{b}The Nine Lanterns{/b}', P.x + 8, P.y + 5, { color: 'spirit.3', shadow: 'ink.0' });
      page(f, { x: P.x + 6, y: P.y + 18, w: P.w - 12, h: P.h - 22 });
    },
  });

  game.events.on('game:ready', () => {
    if (!game.systems.has('menu')) return;
    try {
      game.systems.get('menu').registerTab({
        id: 'lanterns', title: 'Lanterns', icon: 'ui.icon.lantern', order: 55,
        draw: (f, area) => page(f, area),
        badge: () => WARDENS.filter((w) => api.complete(w.rite) && !api.lit(w.rite)).length,
      });
    } catch (e) { game.debug.log('rites', 'menu tab failed', e); }
  }, { once: true });
}

function prettyMap(id: string): string {
  const names: Record<string, string> = {
    farm: 'Ninth Step Farm', terrace_road: 'the Switchback', mirror_tarn: 'Mirror Tarn', cedarhush: 'Cedarhush', steamrest: 'Steamrest Springs',
    hollow_stair: 'the Hollow Stair', high_pasture: 'High Pasture', whisperstalk: 'Whisperstalk Grove', cloudgate: 'Cloudgate Pass',
  };
  return names[id] ?? id;
}
