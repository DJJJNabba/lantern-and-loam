/**
 * The title menu: the logo eases in over the diorama with a lantern-glow pulse, then the lacquer plaques slide in
 * (Continue with a card of the latest save, New Game, Load, Play Together, Settings).
 */
import type { UiFrame, UiScreen } from '@/core/ui';
import { SCREENS, type TitleCtx } from '../ctx';
import { farmTitle, formatChimes, formatDate } from '../format';
import { R, card, clamp01, colour, easeBack, easeOut, hint, veil } from '../ui-kit';
import { continueSlot } from '../session';
import { drawNotice, type Farewell } from '../farewell';

/** Centre of the lit lantern inside the 200x64 `ui.logo` (the "o" of Loam). */
export const LOGO_LANTERN = { x: 146, y: 25 } as const;

interface Item { id: string; label: string; icon: string; tip: string; enabled: boolean; run(): void }

export function mainScreen(ctx: TitleCtx, startLoaded: (slot: string) => Promise<void>, farewell?: Farewell): UiScreen {
  const game = ctx.game;
  let intro = 0;
  let firstOpen = true;
  let focusSet = false;
  let savesReady = false;
  return {
    id: SCREENS.main, modal: true, dim: false,
    onOpen() {
      focusSet = false;
      intro = firstOpen ? 0 : 1.6;
      firstOpen = false;
      savesReady = false;
      void ctx.refreshSaves().then(() => { savesReady = true; });
    },
    onBack() { return true; },
    draw(f: UiFrame) {
      intro += f.dt;
      const s = f.safe;
      const t = intro;
      // ---------------------------------------------------------------- logo + glow pulse
      const la = easeOut((t - 0.35) / 1.5);
      const lx = Math.round(s.x + s.w / 2 - 100), ly = Math.round(s.y + 2 - (1 - la) * 12);
      if (la > 0.01) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 1.9);
        const glowIn = clamp01((t - 1.2) / 1.2);
        f.sprite('title.halo', lx + LOGO_LANTERN.x - 24, ly + LOGO_LANTERN.y - 24, { alpha: (0.28 + 0.3 * pulse) * glowIn * la });
        f.sprite('ui.logo', lx, ly, { alpha: la });
        const kindle = clamp01((t - 1.0) / 0.5) * (1 - clamp01((t - 1.6) / 0.8));
        if (kindle > 0) f.sprite('title.halo', lx + LOGO_LANTERN.x - 24, ly + LOGO_LANTERN.y - 24, { alpha: kindle * 0.9 });
      }
      const tagA = clamp01((t - 1.4) / 0.8);
      if (tagA > 0) f.text('a farming life on the Ninefold Terraces', s.x + s.w / 2, ly + 62, { color: 'paper.4', align: 'center', outline: 'ink.0', alpha: tagA });

      // ---------------------------------------------------------------- menu plaques
      const latest = ctx.latest;
      const items: Item[] = [];
      if (latest) items.push({ id: 'm.continue', label: 'Continue', icon: 'ui.icon.lantern', tip: `Continue ${latest.meta.name} on ${farmTitle(latest.meta.farm)}`, enabled: true, run: () => void startLoaded(latest.meta.slot) });
      items.push({ id: 'm.new', label: 'New Game', icon: 'ui.icon.leaf', tip: 'Start a new life on the terraces', enabled: true, run: () => ctx.go(SCREENS.create) });
      items.push({ id: 'm.load', label: 'Load', icon: 'ui.icon.save', tip: 'Choose a saved farm', enabled: ctx.saves.length > 0, run: () => ctx.go(SCREENS.load) });
      items.push({ id: 'm.together', label: 'Play Together', icon: 'ui.icon.players', tip: 'Host your farm or join a friend', enabled: true, run: () => ctx.go(SCREENS.together) });
      items.push({ id: 'm.settings', label: 'Settings', icon: 'ui.icon.settings', tip: 'Sound, graphics, controls, credits', enabled: true, run: () => ctx.go(SCREENS.settings) });

      const bh = f.touch ? 22 : 20, gap = f.touch ? 4 : 5, bw = 118;
      const top = Math.max(ly + 74, s.y + s.h - items.length * (bh + gap) - 6);
      const busy = !!ctx.busy;
      // A co-op room that ended under us: a persistent card instead of the plaques until dismissed (QA-COOP-07).
      const notice = !!farewell && t > 0.4 && drawNotice(f, ctx, farewell);
      if (notice) focusSet = false;
      // The plaques wait for a fresh save list: drawn earlier, the stale list (no Continue) took the keyboard focus.
      if (savesReady && !notice) items.forEach((it, i) => {
        const a = easeBack((t - 1.25 - i * 0.09) / 0.45);
        if (a <= 0.001) return;
        const x = s.x + 8 - (1 - a) * (bw + 30);
        const r = R(x, top + i * (bh + gap), bw, bh);
        if (f.button(it.id, r, it.label, { icon: it.icon, disabled: !it.enabled || busy })) it.run();
      });
      // Focus Continue once the save list is fresh (after quit-to-title the old list said "no saves" for a frame and
      // focused New Game: Enter then started a new farm instead of continuing).
      if (!focusSet && !notice && t > 1.3 && savesReady) { f.focus(latest ? 'm.continue' : 'm.new'); focusSet = true; }

      // ---------------------------------------------------------------- latest save card
      if (latest && !notice) {
        const a = easeOut((t - 1.6) / 0.5);
        if (a > 0.01) {
          const r = R(s.x + bw + 16, top - 2 + (1 - a) * 6, Math.min(170, s.w - bw - 24), 62);
          const tr = card(f, r, latest.portrait, f.focused('m.continue') ? 1 : 0);
          f.text(`{b}${latest.meta.name}{/b}`, tr.x, tr.y + 1, { color: 'ink.0' });
          f.text(farmTitle(latest.meta.farm), tr.x, tr.y + 12, { color: 'vermilion.1' });
          f.text(formatDate(latest.meta.date), tr.x, tr.y + 24, { font: 'small', color: 'ink.1' });
          f.text(`{i:ui.icon.coin} ${formatChimes(latest.meta.money)}`, tr.x, tr.y + 36, { font: 'small', color: 'ink.1' });
          // a little lacquer tab linking the card to the Continue plaque
          f.draw.rect(r.x - 6, top + Math.floor(bh / 2) - 1, 6, 2, colour(f, f.focused('m.continue') ? 'amber.3' : 'wood.1'));
        }
      }

      // ---------------------------------------------------------------- footer
      const fa = clamp01((t - 2.2) / 0.6);
      if (fa > 0) {
        const mode = game.input?.mode ?? 'kbm';
        const h = hint(f, mode, { kbm: 'Arrows choose - Enter confirms', pad: 'D-pad chooses - A confirms', touch: 'Tap to choose' });
        f.text(h, s.x + s.w - 4, s.y + s.h - 9, { font: 'small', color: 'paper.4', align: 'right', outline: 'ink.0', alpha: fa * 0.8 });
      }
      if (ctx.busy) busyBanner(f, ctx.busy);
      if (ctx.error) errorBanner(f, ctx.error, () => { ctx.error = null; });
      veil(f, 1 - clamp01(t / 0.9));
    },
  };
}

export function busyBanner(f: UiFrame, text: string): void {
  const s = f.safe;
  const w = Math.max(120, f.measure(text).w + 30);
  const r = R(s.x + (s.w - w) / 2, s.y + s.h / 2 - 12, w, 24);
  f.panel(r, 'dark');
  const dots = '.'.repeat(1 + (Math.floor(f.age * 3) % 3));
  f.text(`${text}${dots}`, r.x + 12, r.y + 8, { color: 'paper.4' });
}

export function errorBanner(f: UiFrame, text: string, dismiss: () => void): void {
  const s = f.safe;
  const w = Math.min(s.w - 40, 300);
  const h = f.measure(text, { wrap: w - 50 }).h + 16;
  const r = R(s.x + (s.w - w) / 2, s.y + s.h - h - 6, w, h);
  f.panel(r, 'toast');
  f.text(text, r.x + 10, r.y + 6, { color: 'ink.0', wrap: w - 50 });
  if (f.button('err.ok', R(r.x + r.w - 34, r.y + (r.h - 16) / 2, 28, 16), 'OK')) dismiss();
}

/** Default "continue" flow (exported for the load screen). */
export async function runContinue(ctx: TitleCtx, slot: string, before?: () => Promise<void>): Promise<void> {
  ctx.busy = 'Opening the farm gate';
  try {
    await before?.();
    await continueSlot(ctx.game, slot);
  } catch (e) {
    ctx.busy = null;
    ctx.error = `That save could not be opened: ${(e as Error)?.message?.replace(/^\[\w+\]\s*/, '') ?? e}`;
    throw e;
  }
  ctx.busy = null;
}
