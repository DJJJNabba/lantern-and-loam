/**
 * System 'menu': the HUD (clock, chimes, energy/health/buffs, hotbar, item feed, badges, co-op chips), the tabbed
 * menu book (screen 'menu', built-in tabs Backpack + Settings, others via registerTab), chests (behaviour 'chest' +
 * screen 'chest'), item tooltips (describeItem / addItemInfo) and the reusable ItemGrid widget (./item-grid).
 * See README.md.
 */
import type { MenuApi, MenuTab } from '@/core/apis';
import { defineSystem, type Game } from '@/core/game';
import type { ItemStack, RGBA } from '@/core/types';
import { registerActions, type MenuActions } from './actions';
import { bagTab } from './bag-tab';
import { containerInventory, installChest, registerChestInventory } from './chest';
import { chestScreen, type ChestArgs } from './chest-screen';
import type { MenuCtx } from './ctx';
import { describeItem, itemName, type ItemInfoFn } from './describe';
import { energyHud, hotbarHud } from './hud-bottom';
import { feedHud, type Feed } from './hud-feed';
import { clockHud, coinsHud, playersHud } from './hud-top';
import { setGridColors, setGridReduceMotion } from './item-grid';
import { menuScreen } from './menu-screen';
import { settingsTab, type SettingsRows } from './settings-tab';
import { declareStores, type MenuStores } from './state';
import { TabRegistry } from './tabs';

export type { MenuActions } from './actions';
export type { SettingsRows } from './settings-tab';
export * from './item-grid';

declare module '@/core/apis' {
  interface MenuApi {
    /** Open the container screen for an object with `state.items` (+ `props.slots`) on the local player's map. */
    openContainer(uid: number, opts?: { title?: string }): void;
    /** Add rows to the Settings tab: draw at (x, y) within width w, return the height used. */
    addSettings(rows: SettingsRows): void;
    /** Display name of a stack (flavoured goods resolved). */
    itemName(stack: ItemStack): string;
    /** Invokers of the menu.* actions (move, transfer, split, sort, lock, quickStack, moveAll, equip, unequip, eat). */
    readonly actions: MenuActions;
  }
}

interface Internal { active: boolean; screen: ReturnType<typeof menuScreen>; stores: MenuStores; feed: Feed; tabs: TabRegistry }
const internals = new WeakMap<Game, Internal>();

export default defineSystem<MenuApi>({
  id: 'menu',
  deps: ['players'],
  init(game) {
    const stores = declareStores(game);
    const actions = registerActions(game, stores);
    const tabs = new TabRegistry();
    const infos: ItemInfoFn[] = [];
    const extras: SettingsRows[] = [];
    const find = (id: string) => game.content?.items?.find(id);
    let reduce = false;
    const readReduce = () => { try { reduce = !!game.settings.get<boolean>('reduceMotion', false); } catch { reduce = false; } setGridReduceMotion(reduce); };
    readReduce();
    try { game.settings.onChange((k) => { if (k === 'reduceMotion') readReduce(); }); } catch { /* settings optional */ }
    let lockSrc: readonly number[] | null = null;
    let lockSet: ReadonlySet<number> = new Set();
    const log = (...a: unknown[]) => { try { game.debug?.log('menu', ...a); } catch { /* ignore */ } };

    const describe = (stack: ItemStack): string => {
      let player = null;
      try { player = game.player ?? null; } catch { player = null; }
      return describeItem(stack, {
        find, player, infos,
        priceOf: game.systems.has('day') ? (s) => game.systems.get('day').valueOf(s) : undefined,
        onError: (e) => log('item info provider failed', e),
      });
    };

    const internal = {} as Internal;
    const ctx: MenuCtx = {
      game, stores, actions, tabs,
      get active() { return internal.active; },
      find,
      name: (s) => itemName(s, find),
      describe,
      openMenu: (tab) => api.open(tab),
      sfx: (id, o) => { try { game.audio?.sfx(id, { volume: o?.volume ?? 0.6, pitch: o?.pitch, throttle: o?.throttle ?? 30, local: true }); } catch { /* audio optional */ } },
      reduceMotion: () => reduce,
      color: (name, alpha = 1): RGBA => {
        try { const c = game.ui.color(name); return [c[0], c[1], c[2], (c[3] ?? 1) * alpha]; } catch { return [1, 0, 1, alpha]; }
      },
      run: async <R>(p: Promise<R>): Promise<R | false> => {
        try { return await p; } catch (e) {
          const msg = e instanceof Error ? e.message : String(e);
          try { game.ui.toast(msg || 'That did not work.', { kind: 'bad' }); } catch { /* no ui */ }
          ctx.sfx('ui.error', { volume: 0.5 });
          return false;
        }
      },
      locked: () => {
        let arr: readonly number[] = [];
        try { arr = stores.menu.local.value.locked ?? []; } catch { arr = []; }
        if (arr !== lockSrc) { lockSrc = arr; lockSet = new Set(arr); }
        return lockSet;
      },
      layout: { leftTop: 0, rightTop: 0, badgeRight: 0 },
    };

    const screen = menuScreen(ctx);
    const { el: feedEl, feed } = feedHud(ctx);
    Object.assign(internal, { active: false, screen, stores, feed, tabs });
    internals.set(game, internal);

    const openContainer = (uid: number, mapId?: string, title?: string): void => {
      const ui = (game as Partial<Game>).ui;
      if (!ui) return;
      if (ui.isOpen('chest')) ui.close('chest');
      void ui.open<void>('chest', { uid, map: mapId, title } satisfies ChestArgs);
    };

    const api: MenuApi = {
      registerTab(tab: MenuTab) { tabs.register(tab); },
      open(tabId?: string) {
        const ui = (game as Partial<Game>).ui;
        if (!ui) return;
        if (ui.isOpen('menu')) { if (tabId) screen.goto(tabId); return; }
        void ui.open('menu', { tab: tabId });
      },
      addItemInfo(fn) { if (typeof fn === 'function') infos.push(fn); },
      describeItem: describe,
      openContainer(uid, opts) { openContainer(uid, undefined, opts?.title); },
      addSettings(rows) { if (typeof rows === 'function') extras.push(rows); },
      itemName: (s) => itemName(s, find),
      actions,
    };

    tabs.register(bagTab(ctx));
    tabs.register(settingsTab(ctx, extras));

    const ui = (game as Partial<Game>).ui;
    if (ui) {
      setGridColors((n) => ui.color(n));
      ui.register(screen.screen);
      ui.register(chestScreen(ctx));
      ui.hud.add(clockHud(ctx));
      ui.hud.add(coinsHud(ctx));
      ui.hud.add(playersHud(ctx));
      ui.hud.add(energyHud(ctx));
      ui.hud.add(hotbarHud(ctx));
      ui.hud.add(feedEl);
    } else log('no ui provider: HUD and menu disabled');

    installChest(game, stores, (uid, mapId) => openContainer(uid, mapId));

    // item-get feed: the authority knows who gained what; tell that player's client
    const sendGain = game.net.signal<{ player: string; stack: ItemStack; source?: string }>('menu.gain', (p) => {
      if (p.player === game.net.localId && internal.active) feed.push(p.stack);
    });
    game.events.onAuthority('item:gain', (e) => {
      if (e.source === 'menu') return;
      sendGain({ player: e.player, stack: e.stack, ...(e.source ? { source: e.source } : {}) }, { player: e.player });
    });
    game.events.on('game:ready', () => { internal.active = true; });

    // debug: `menu [tab]`, `chest [item:qty,...]` (places a filled chest in front of the player and opens it)
    try {
      game.debug.command('menu', 'menu [tab] - open the menu book', (a) => { api.open(a[0]); return tabs.list().map((t) => t.id); });
      game.debug.command('chest', 'chest [id:qty,...] - place a chest in front of you (filled) and open it', (a) => debugChest(game, a[0], (uid, m) => openContainer(uid, m)));
    } catch { /* debug optional */ }

    return api;
  },
  start(game) {
    registerChestInventory(game);
    const i = internals.get(game);
    if (i) i.active = true;
  },
  update(_dt, game) {
    const i = internals.get(game);
    if (!i?.active) return;
    const ui = (game as Partial<Game>).ui;
    if (!ui || ui.blocking) return;
    const inp = game.input;
    const api = game.systems.get('menu');
    if (inp.pressed('menu')) api.open();
    else if (inp.pressed('journal') && i.tabs.get('journal')) api.open('journal');
    else if (inp.pressed('map') && i.tabs.get('map')) api.open('map');
    else if (inp.pressed('pause') && !ui.top) api.open('settings');
  },
});

/** Debug helper: place a chest on the tile in front of the local player (authority), fill it, open it. */
function debugChest(game: Game, spec: string | undefined, open: (uid: number, mapId: string) => void): string {
  if (!game.net.isAuthority) return 'authority only';
  const p = game.player;
  const map = game.world.map(p.mapId);
  const type = ['furn.chest'].find((t) => { try { return !!game.world.objectDef(t); } catch { return false; } }) ?? 'furn.chest';
  const t = p.target;
  let obj = map.objectAt(t.tx, t.ty);
  if (!obj) obj = map.placeObject(type, t.tx, t.ty, {}, p) ?? undefined;
  if (!obj) return 'cannot place a chest there';
  if (spec) {
    const inv = containerInventory(game, map, obj.uid);
    for (const part of spec.split(',')) {
      const [id, q] = part.split(':');
      if (id && inv) inv.add({ id, qty: Math.max(1, Number(q) || 1) });
    }
  }
  open(obj.uid, map.id);
  return `chest ${obj.uid}`;
}
