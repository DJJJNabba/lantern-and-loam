/**
 * The opening: Grandmother's letter on a paper scroll that unrolls, typewriter text page by page, then a short fade
 * to black with the farm's name and date, the new session starts and the player arrives on the farm.
 * Skippable at any point (Skip button); Esc goes back to the creator.
 */
import type { UiFrame, UiScreen } from '@/core/ui';
import { SCREENS, type Profile, type TitleCtx } from '../ctx';
import type { CoopApi } from '../coop';
import { farmTitle } from '../format';
import { LETTER, paginate } from '../letter-text';
import { toLook } from '../look-editor';
import { startNew } from '../session';
import { R, clamp01, colour, easeOut, veil } from '../ui-kit';
import type { Opening } from '../opening';

export function letterScreen(ctx: TitleCtx, coop: CoopApi, opening?: Opening): UiScreen {
  const game = ctx.game;
  let prof: Profile | null = null;
  let pages: string[] = [];
  let pagesW = 0;
  let page = 0;
  let reveal = 0;
  let pageT = 0;
  let leaving = -1; // seconds since departure began, -1 = reading
  let started = false;
  let failed: string | null = null;

  const speed = () => { try { return Math.max(20, Number(game.settings.get('ui.textSpeed', 48)) || 48); } catch { return 48; } };

  async function depart(): Promise<void> {
    if (leaving >= 0 || !prof) return;
    leaving = 0;
    ctx.sfx('ui.confirm', 0.8);
    try { game.audio?.music(null, { fade: 1.6 }); } catch { /* */ }
    void game.fx?.fade('black', 0.9);
    await new Promise((r) => setTimeout(r, 1700));
    try {
      coop.setPending(prof);
      // the welcome is folded with the waking mail/quest toasts into one line after the arrival (opening.ts)
      if (opening) { opening.armed = true; opening.welcome = farmTitle(prof.farm); }
      await startNew(game, { name: prof.name, farm: prof.farm, look: toLook(prof.look) as never });
      started = true;
      game.ui.close(SCREENS.letter);
      setTimeout(() => { void game.fx?.fade('clear', 1.4); }, 150);
      if (!opening) setTimeout(() => { try { game.ui.toast(`Welcome to ${farmTitle(prof!.farm)}`, { icon: 'ui.icon.lantern', kind: 'good', ms: 4500 }); } catch { /* */ } }, 1400);
    } catch (e) {
      if (opening) { opening.armed = false; opening.welcome = null; }
      failed = `The road up was blocked: ${(e as Error)?.message ?? e}`;
      leaving = -1;
      void game.fx?.fade('clear', 0.3);
    }
  }

  return {
    id: SCREENS.letter, modal: true, dim: true,
    onOpen(args) {
      prof = (args as Profile) ?? null;
      page = 0; reveal = 0; pageT = 0; leaving = -1; started = false; failed = null; pages = []; pagesW = 0;
    },
    onBack() { if (leaving < 0 && prof) ctx.go(SCREENS.create, prof); return true; },
    update(dt) { pageT += dt; if (leaving >= 0) leaving += dt; },
    draw(f: UiFrame) {
      const s = f.safe;
      veil(f, 0.35);
      const W = Math.min(s.w - 16, 360), H = Math.min(s.h - 8, 206);
      const unroll = easeOut(f.age / 0.9);
      const ph = Math.max(6, Math.round(H * unroll));
      const x = Math.round(s.x + (s.w - W) / 2), y = Math.round(s.y + (s.h - H) / 2);
      const top = y + Math.round((H - ph) / 2);
      // paper + rollers
      f.panel(R(x + 6, top, W - 12, ph), 'paper');
      roller(f, x, top - 4, W);
      roller(f, x, top + ph - 3, W);
      if (unroll < 0.98) return;

      const tw = W - 44;
      if (pagesW !== tw) {
        pages = paginate(LETTER, H - 50, (t) => f.measure(t, { wrap: tw }).h);
        pagesW = tw;
      }
      const text = pages[page] ?? '';
      const total = text.replace(/\{[^}]*\}/g, '').length;
      reveal = Math.min(total, reveal + f.dt * speed());
      const done = reveal >= total;
      f.text(text, x + 22, top + 12, { color: 'ink.0', wrap: tw, reveal: Math.floor(reveal) });
      const paper = f.hit('l.paper', R(x + 6, top, W - 12, ph - 26), { focusable: false });

      // controls
      const bh = f.touch ? 20 : 16, by = top + ph - bh - 8;
      f.text(`${page + 1} / ${pages.length}`, x + 22, by + Math.floor(bh / 2) - 4, { font: 'small', color: 'ink.1' });
      const last = page >= pages.length - 1;
      const label = !done ? 'More' : last ? 'Climb to the farm' : 'Turn the page';
      const next = f.button('l.next', R(x + W - 22 - (last && done ? 120 : 86), by, last && done ? 120 : 86, bh), label, { icon: done && last ? 'ui.icon.lantern' : 'ui.arrow.next' });
      if (f.age < 1.2) f.focus('l.next');
      if (f.button('l.skip', R(x + W - 22 - 54, top + 6, 48, f.touch ? 18 : 14), 'Skip', { style: 'button', tip: 'Skip the letter' })) void depart();
      if ((next || paper.clicked) && leaving < 0) {
        if (!done) reveal = total;
        else if (!last) { page++; reveal = 0; pageT = 0; ctx.sfx('ui.page'); }
        else void depart();
      }
      if (done && !last && Math.floor(pageT * 2) % 2 === 0) f.sprite('ui.arrow.next', x + W - 20, by - 10, { frame: 0 });
      if (failed) f.text(failed, x + 22, by - 12, { color: 'vermilion.2', wrap: tw });

      // departure: fade to black, the farm's name and date
      if (leaving >= 0) {
        veil(f, clamp01(leaving / 0.9), 'ink.0');
        const a = clamp01((leaving - 0.7) / 0.5);
        if (a > 0 && prof) {
          f.text(`{b}${farmTitle(prof.farm)}{/b}`, s.x + s.w / 2, s.y + s.h / 2 - 14, { font: 'title', color: 'paper.4', align: 'center', alpha: a });
          f.text('Mistbloom 1, Year 1', s.x + s.w / 2, s.y + s.h / 2 + 6, { color: 'amber.3', align: 'center', alpha: a });
        }
      }
      void started;
    },
  };
}

function roller(f: UiFrame, x: number, y: number, w: number): void {
  f.draw.rect(x + 2, y, w - 4, 7, colour(f, 'wood.1'));
  f.draw.rect(x + 2, y + 1, w - 4, 2, colour(f, 'wood.3'));
  f.draw.rect(x + 2, y + 5, w - 4, 2, colour(f, 'wood.0'));
  for (const cx of [x, x + w - 6]) {
    f.draw.rect(cx, y - 1, 6, 9, colour(f, 'vermilion.1'));
    f.draw.rect(cx + 1, y, 2, 7, colour(f, 'vermilion.3'));
  }
}
