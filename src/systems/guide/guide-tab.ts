/**
 * Menu tab "Guide" — Ottilie's Almanac Notes: one page per topic (cover text + an illustration strip composed from
 * existing sprites) followed by the hints of that topic this player has met. "Hands and Feet" (controls) is open from
 * the start and draws a diagram for the current input mode; other pages open as their hints are seen.
 */
import type { MenuTab } from '@/core/apis';
import type { Rect, RGBA } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import { testCond } from './cond';
import { drawParts, glyphParts, hintText, partsWidth, wordsFor } from './glyphs';
import type { GuideRuntime } from './runtime';
import type { Facts, GuidePageDef, HintDef, InputMode } from './types';

const safe = <T>(fn: () => T, d: T): T => { try { return fn(); } catch { return d; } };

/** A handbook page opens when it is always open, one of its topic's hints was seen, or its `unlock` holds. */
export function pageUnlocked(p: GuidePageDef, hints: readonly HintDef[], isSeen: (id: string) => boolean, facts: Facts | null): boolean {
  if (p.always) return true;
  if (hints.some((h) => h.topic === p.topic && isSeen(h.id))) return true;
  return !!p.unlock && !!facts && testCond(p.unlock, facts);
}

export function guideTab(rt: GuideRuntime): MenuTab & { show(page?: string): void } {
  const game = rt.game;
  let current: string | null = null;
  let contentH = 200;
  const col = (n: string, a = 1): RGBA => { const c = game.ui.color(n); return [c[0], c[1], c[2], (c[3] ?? 1) * a]; };

  const unlocked = (p: GuidePageDef): boolean => pageUnlocked(p, rt.hints(), rt.isSeen, rt.facts);

  /** Illustration strip: sprites at 1x on a shared baseline, '>' = arrow, portraits as round-ish chips. */
  function art(f: UiFrame, ids: string[], x: number, y: number, maxW: number): number {
    const frames = ids.map((id) => (id === '>' || !game.sprites?.has(id) ? null : safe(() => game.sprites.frame(id, 0), null)));
    const rowH = Math.min(34, Math.max(16, ...frames.map((fr, i) => (ids[i].startsWith('portrait.') ? 26 : fr ? fr.h : 0))));
    let cx = x;
    ids.forEach((id, i) => {
      if (cx > x + maxW - 16) return;
      if (id === '>') { f.sprite('ui.arrow.right', cx + 1, y + Math.floor(rowH / 2) - 5, { alpha: 0.8 }); cx += 11; return; }
      const fr = frames[i];
      if (!fr) return;
      if (id.startsWith('portrait.')) {
        f.draw.rect(cx, y, 26, 26, col('ink.1')); f.draw.pushClip(cx + 1, y + 1, 24, 24);
        f.sprite(id, cx - 11, y - 5); f.draw.popClip(); cx += 29; return;
      }
      const h = Math.min(fr.h, 34);
      f.draw.pushClip(cx, y, fr.w, rowH);
      f.sprite(id, cx, y + rowH - h - (fr.h > 34 ? fr.h - 34 : 0));
      f.draw.popClip();
      cx += fr.w + 3;
    });
    return rowH + 2;
  }

  function diagram(f: UiFrame, mode: InputMode, x: number, y: number, w: number): number {
    if (mode === 'touch') {
      const pw = Math.min(w - 8, 190), ph = 84, px = x + Math.floor((w - pw) / 2);
      f.draw.rect(px - 2, y - 2, pw + 4, ph + 4, col('ink.0'));
      f.draw.rect(px, y, pw, ph, col('grass.3'));
      f.draw.rect(px + 4, y + 4, pw - 8, ph - 8, col('grass.4', 0.4));
      // stick
      f.sprite('guide.glyph.stick', px + 12, y + 50);
      f.text('walk', px + 10, y + 64, { font: 'small', color: 'paper.4', outline: 'ink.0' });
      // buttons
      const bx = px + pw - 46;
      f.sprite('guide.glyph.btn_use', bx + 22, y + 52); f.text('Use', bx + 22, y + 67, { font: 'small', color: 'paper.4', outline: 'ink.0' });
      f.sprite('guide.glyph.btn_act', bx + 4, y + 40); f.text('Act', bx - 14, y + 43, { font: 'small', color: 'paper.4', outline: 'ink.0' });
      f.sprite('guide.glyph.btn_menu', bx + 26, y + 26); f.text('Menu', bx + 4, y + 29, { font: 'small', color: 'paper.4', outline: 'ink.0' });
      // hotbar
      const hx = px + Math.floor(pw / 2) - 36;
      for (let i = 0; i < 6; i++) { f.draw.rect(hx + i * 12, y + ph - 14, 11, 11, col('ink.0')); f.draw.rect(hx + i * 12 + 1, y + ph - 13, 9, 9, col('paper.3')); }
      f.text('tap: hold that', hx, y + ph - 23, { font: 'small', color: 'paper.4', outline: 'ink.0' });
      // gestures
      f.sprite('ui.tap', px + Math.floor(pw / 2) - 6, y + 22);
      f.text('tap near: work it - tap far: walk', px + 8, y + 6, { font: 'small', color: 'paper.4', outline: 'ink.0' });
      f.sprite('guide.glyph.pinch', px + Math.floor(pw / 2) + 14, y + 22);
      return ph + 8;
    }
    const rows: [string, string][] = mode === 'gamepad'
      ? [['move', 'walk'], ['use', 'use tool / hold to charge'], ['interact', 'talk, open, pick up'], ['menu', 'the menu book'], ['hotbar', 'step through the hotbar'], ['cancel', 'back / close']]
      : [['move', 'walk'], ['use', 'use tool (hold to charge)'], ['interact', 'talk, open, pick up'], ['menu', 'the menu book'], ['hotbar', 'choose a hotbar slot'], ['journal', 'journal'], ['map', 'map'], ['emote', 'emotes (co-op)'], ['cancel', 'back / close']];
    const colW = Math.floor((w - 6) / 2);
    rows.forEach(([tok, label], i) => {
      const cx = x + (i % 2) * (colW + 6), cy = y + Math.floor(i / 2) * 15;
      const parts = glyphParts(game, tok, mode);
      drawParts(f, game, parts, cx, cy);
      f.text(label, cx + partsWidth(f, parts) + 5, cy + 2, { font: 'small', color: 'ink.0' });
    });
    return Math.ceil(rows.length / 2) * 15 + 4;
  }

  const tab: MenuTab & { show(page?: string): void } = {
    id: 'guide', title: 'Guide', icon: 'ui.icon.info', order: 95,
    show(page) { if (page) current = page.startsWith('page.') ? page : `page.${page}`; },
    badge: () => 0,
    onOpen() {
      if (!current || !rt.pages().some((p) => p.id === current && unlocked(p))) current = rt.pages()[0]?.id ?? null;
    },
    draw(f: UiFrame, area: Rect) {
      const pages = rt.pages();
      const mode = rt.mode();
      const lw = f.touch ? 112 : 104, rowH = f.touch ? 18 : 14;
      // ---- page list
      const listH = area.h;
      const lOff = f.scrollBegin('guide.list', { x: area.x, y: area.y, w: lw, h: listH }, pages.length * (rowH + 1) + 4);
      pages.forEach((p, i) => {
        const open = unlocked(p);
        const r = { x: area.x + 1, y: area.y + lOff + i * (rowH + 1), w: lw - 8, h: rowH };
        const sel = p.id === current;
        const label = open ? p.title : '· · ·';
        if (f.button(`guide.p.${p.id}`, r, label, { icon: open ? p.icon : 'ui.icon.lock', style: sel ? 'button' : 'paper', disabled: !open, tip: open ? p.title : 'Not found yet' }) && open) {
          if (current !== p.id) safe(() => game.audio.sfx('ui.page', { volume: 0.5, local: true }), undefined);
          current = p.id; contentH = 200;
        }
      });
      f.scrollEnd();
      // ---- page
      const px = area.x + lw, pw = area.w - lw;
      const page = pages.find((p) => p.id === current);
      const pr = { x: px, y: area.y, w: pw, h: area.h };
      f.panel(pr, 'paper');
      if (!page) return;
      const ix = px + 8, iw = pw - 20;
      const off = f.scrollBegin('guide.page', { x: px + 2, y: area.y + 3, w: pw - 4, h: area.h - 6 }, contentH);
      let y = area.y + 6 + off;
      const y0 = y;
      f.text(`{b}${page.title}{/b}`, ix, y, { color: 'vermilion.1' });
      if (iw > 200) f.text('{c:ink.1}Ottilie’s Almanac Notes{/c}', ix + iw, y + 2, { font: 'small', align: 'right' });
      y += 12;
      f.draw.rect(ix, y, iw, 1, col('paper.1', 0.9)); y += 4;
      if (page.art?.length) y += art(f, page.art, ix, y, iw) + 2;
      for (const para of page.body) {
        const t = wordsFor(game, para, mode);
        f.text(t, ix, y, { color: 'ink.0', wrap: iw });
        y += f.measure(t, { wrap: iw }).h + 4;
      }
      if (page.topic === 'controls') y += diagram(f, mode, ix, y + 2, iw) + 4;
      // notes met so far
      const notes = rt.hints().filter((h) => h.topic === page.topic && (!h.modes || h.modes.includes(mode)));
      const seen = notes.filter((h) => rt.isSeen(h.id));
      if (notes.length) {
        f.text(`{b}Notes{/b} {c:ink.1}${seen.length}/${notes.length}{/c}`, ix, y + 2, { font: 'small', color: 'ink.0' }); y += 12;
        for (const h of seen) {
          const t = `{b}${h.title}.{/b} ${wordsFor(game, hintText(h.text, mode), mode)}`;
          f.sprite('ui.icon.leaf', ix, y - 1, { alpha: 0.8 });
          f.text(t, ix + 14, y, { font: 'small', color: 'ink.0', wrap: iw - 14 });
          y += f.measure(t, { font: 'small', wrap: iw - 14 }).h + 3;
        }
        const left = notes.length - seen.length;
        if (left > 0) { f.text(`{c:ink.1}${left} more to find as you go.{/c}`, ix, y + 1, { font: 'small' }); y += 10; }
      }
      f.scrollEnd();
      contentH = y - y0 + 12;
    },
  };
  return tab;
}
