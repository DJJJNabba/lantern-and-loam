/**
 * System `day`: the shipping crate, the nightly sale + ledger, the end-of-day summary gate, the morning presentation,
 * bedtime UX and time helpers. Implements `DayApi` (src/core/apis.ts, extended in ./types.ts). See README.md.
 */
import { defineSystem, type Game } from '@/core/game';
import type { DayApi } from '@/core/apis';
import type { IPlayer } from '@/core/player';
import type { ItemStack } from '@/core/types';
import { DayCore } from './core';
import { CrateFx, shippingBehavior } from './crate';
import { DAY_SFX } from './sfx';
import { CRATE_SCREEN, registerCrateScreen } from './ui-crate';
import { DayHud } from './ui-hud';
import { SUMMARY_SCREEN, registerSummaryScreen } from './ui-summary';

export type { ShipCategory, ShipEntry, LedgerState, LedgerDay, SummaryReport, NightState } from './types';
export { CATEGORIES } from './types';
export { unitValue, stackValue, categoryOfDef, parseSellPerk } from './value';

interface Local { core: DayCore; crateFx: CrateFx | null; hud: DayHud | null; shownDay: number; openFor: number; autoSent: number }
/** Per-game local wiring (UI/cosmetic objects only; all gameplay state is in DayCore's stores). */
const locals = new WeakMap<Game, Local>();
const AUTO_DISMISS_S = 4;
function autoDismiss(game: Game): boolean {
  const d = game.debug;
  if (!(d as { hasSessionParams?: boolean } | undefined)?.hasSessionParams || d.params.summary === 'hold') return false;
  return d.params.scenario !== 'day-summary';
}

export default defineSystem<DayApi>({
  id: 'day',
  deps: ['players'],
  init(game) {
    const core = new DayCore(game);
    const sfxReg = game.content?.sfx;
    if (sfxReg) { const fresh = DAY_SFX.filter((d) => !sfxReg.has(d.id)); if (fresh.length) sfxReg.define(fresh); }

    const local: Local = { core, crateFx: null, hud: null, shownDay: -1, openFor: 0, autoSent: -1 };
    locals.set(game, local);
    const g = game as Partial<Game>;

    // crate screen opener: authority -> that player's client
    const sendOpen = game.net.signal<{ player: string; uid: number }>('day.openCrate', (p) => {
      if (p.player !== game.net.localId || !g.ui) return;
      if (!g.ui.isOpen(CRATE_SCREEN)) void g.ui.open(CRATE_SCREEN, { uid: p.uid });
    });

    if (g.world) {
      local.crateFx = new CrateFx(game);
      if (!g.world.behaviors.get('shipping')) g.world.behaviors.register(shippingBehavior(core, local.crateFx, (player, uid) => sendOpen({ player, uid }, { player })));
    }
    if (g.ui) {
      registerSummaryScreen(game, core);
      if (local.crateFx) registerCrateScreen(game, core, local.crateFx);
      const hud = new DayHud(game, core);
      local.hud = hud;
      g.ui.hud.add({ id: 'day', order: 80, hideInMenus: true, draw: (f) => hud.draw(f) });
      g.ui.hud.add({ id: 'day.overlay', order: 1000, hideInMenus: false, draw: (f) => hud.drawOverlay(f) });
    }

    game.debug?.command?.('ship', 'ship <item> [qty] [quality] - put items straight into tonight\'s crate (authority)', (args) => {
      const [id, qty = '1', q = '0'] = args;
      if (!id) return core.shipment.value.entries;
      core.ship({ id, qty: Number(qty) || 1, quality: (Number(q) || 0) as ItemStack['quality'] }, game.player);
      return `crate: ${core.shipment.value.entries.length} drops, worth ${core.crateTotal()}`;
    });
    game.debug?.command?.('summary', 'summary - end the day now (shows the day summary)', () => { void game.clock.endDay(); return 'ending day'; });
    game.debug?.command?.('passtime', 'passtime <minutes> [text] - day.passTime demo', (args) => { void core.passTime(Number(args[0]) || 60, args.slice(1).join(' ') || undefined); return 'ok'; });

    const api: DayApi = {
      ship: (stack: ItemStack, by?: IPlayer) => core.ship(stack, by ?? null),
      valueOf: (stack: ItemStack) => core.valueFor(stack, null),
      valueFor: (stack, by) => core.valueFor(stack, by),
      canShip: (stack) => core.canShip(stack),
      addValueModifier: (fn) => core.addValueModifier(fn),
      shipment: () => core.shipment.value.entries,
      ledger: () => core.ledger.value,
      categoryOf: (id) => core.categoryOf(id),
      isNight: () => core.isNight(),
      presenting: () => !!local.hud?.presenting(),
      minutesUntil: (hhmm) => core.minutesUntil(hhmm),
      passTime: (minutes, text, opts) => core.passTime(minutes, text, opts),
    };
    return api;
  },
  start(game) {
    const l = locals.get(game);
    if (!l) return;
    l.core.onStart();
    l.hud?.installPlayerHooks();
  },
  update(dt, game) {
    const l = locals.get(game);
    if (!l) return;
    if (game.net.isAuthority) l.core.tick(dt);
    l.crateFx?.update(dt);
    const ui = (game as Partial<Game>).ui;
    if (!ui) return;
    const n = l.core.night.value;
    const open = ui.isOpen(SUMMARY_SCREEN);
    if (n.phase === 'summary' && n.report && !open && l.shownDay !== n.report.dayIndex) {
      l.shownDay = n.report.dayIndex;
      if (ui.isOpen(CRATE_SCREEN)) ui.close(CRATE_SCREEN);
      void ui.open(SUMMARY_SCREEN);
      l.openFor = 0;
    } else if (n.phase !== 'summary' && open) ui.close(SUMMARY_SCREEN);
    // Debug sessions (scripted runs, ?map=…, scenarios) never stall on the summary gate: dismiss after a few seconds.
    // `?summary=hold` keeps it (screenshots of the summary itself; the day-summary scenario sets it).
    if (open && n.phase === 'summary' && n.report && autoDismiss(game)) {
      l.openFor += dt;
      if (l.openFor > AUTO_DISMISS_S && l.autoSent !== n.report.dayIndex) {
        l.autoSent = n.report.dayIndex;
        l.core.actions.dismiss({ dayIndex: n.report.dayIndex }).catch(() => {});
      }
    }
  },
  simulate(_dt, game) {
    locals.get(game)?.core.pollCollapses();
  },
  draw(game) {
    locals.get(game)?.crateFx?.draw();
  },
});
