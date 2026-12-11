/**
 * shops — daily stock, opening hours + keeper presence, counters, the shop screen (buy / sell / buy-back), and
 * counter services (forge upgrades, stone eggs, inn meals; `registerService` for carpentry/livestock later).
 * See README.md.
 */
import { defineSystem, type Game } from '@/core/game';
import type { ShopDef } from '@/core/schema/craft';
import { ActionError } from '@/core/net';
import type { IPlayer } from '@/core/player';
import type { PlayerId, Unsub } from '@/core/types';
import { TILE } from '@/core/types';
import type { IMap, UseCtx } from '@/core/world';
import { ShopsCore, type Offer, type ShopOverride, type ShopStatus } from './core';
import { counterOrFront, findCounter } from './counter';
import { syncNightMarket } from './night-market';
import type { CounterRef, ShopExtras } from './hours';
import { createShopScreen } from './screen';
import { ServiceRegistry, type ShopServiceTab } from './services';
import { registerBuiltins } from './svc-forge';
import type { ForgeJob } from './upgrades';

export type { CounterRef, ShopExtras, ShopServiceTab, ShopOverride, ShopStatus, Offer, ForgeJob };
export type { ShopScreenCtx } from './services';

declare module '@/core/apis' {
  interface ShopsApi {
    /** Open at a specific counter (keeper presence is checked there). */
    openAt(shop: string, at?: CounterRef, opts?: { tab?: string; select?: string }): Promise<boolean>;
    /** Open/closed with a player-facing line (hours, weekday, keeper away, festival). */
    status(shop: string, at?: CounterRef): ShopStatus;
    /** For the npc system: if this villager is serving at their counter right now, the shop to offer as "Shop". */
    offerFor(npc: string): { shop: string; label: string } | null;
    /** Add a tab to a shop's screen (carpentry buildings, pasture livestock ...). `'*'` = every shop. */
    registerService(shop: string | string[], tab: ShopServiceTab): void;
    /** Festival / event hook: open/close a shop, add stock, change prices for today. */
    registerOverride(fn: ShopOverride): Unsub;
    /** Lunch breaks, weekday hours, substitutes, counters ... (merged over the built-in table). */
    registerHours(shop: string, extras: ShopExtras): void;
    /** Offers visible to a player right now. */
    offers(shop: string, player?: IPlayer): Offer[];
    /** What a shop pays for one unit of a stack (null = does not buy it). */
    sellPrice(shop: string, stack: { id: string; qty: number; quality?: 0 | 1 | 2 | 3 }): number | null;
    /** A player's tool at the forge, if any. */
    forgeJob(player?: IPlayer | PlayerId): ForgeJob | null;
    /**
     * (authority, inside an action) Throw a readable ActionError unless `player` has a live visit at `shop` today:
     * at its counter (map + reach), shop still open. Other systems' counter actions use this (ranch.buy at the
     * pasture, building orders at the carpentry counter / order book).
     */
    requireVisit(shop: string, player: IPlayer): void;
    /** (authority) Is the player standing at this shop (counter run, zone, counter spot, keeper, festival venue)? */
    atShop(shop: string, player: IPlayer): boolean;
  }
}

export default defineSystem({
  id: 'shops',
  init(game: Game) {
    const core = new ShopsCore(game);
    const services = new ServiceRegistry();
    registerBuiltins(services);
    const need = (def: ShopDef, svc: string) => { if (!services.has(def.id, svc)) throw new ActionError(`${def.name} doesn't do that.`, 'refused'); };

    // ---------------------------------------------------------------- actions (authority; ctx.player is the caller)
    const visit = game.net.action('shops.visit', (ctx, a: { shop: string; at?: CounterRef }) => {
      const at = a?.at && typeof a.at.map === 'string' && typeof a.at.spot === 'string' ? a.at : undefined;
      const s = core.visit(ctx.player, a?.shop, at);
      return { open: s.open };
    });
    game.net.action('shops.buy', (ctx, a: { shop: string; item: string; qty?: number }) => core.buy(ctx.player, a));
    game.net.action('shops.sell', (ctx, a: { shop: string; slot: number; qty?: number }) => core.sell(ctx.player, a));
    game.net.action('shops.buyback', (ctx, a: { shop: string; index: number; qty?: number }) => core.buyback(ctx.player, a));
    game.net.action('shops.eat', (ctx, a: { shop: string; item: string }) => core.eat(ctx.player, a));
    game.net.action('shops.upgrade', (ctx, a: { shop: string; slot: number }) => { need(core.requireDef(a?.shop), 'upgrade'); return core.startUpgrade(ctx.player, a); });
    game.net.action('shops.collect', (ctx, a: { shop: string }) => { need(core.requireDef(a?.shop), 'upgrade'); return core.collectUpgrade(ctx.player, a); });
    game.net.action('shops.geode', (ctx, a: { shop: string; slot: number }) => { need(core.requireDef(a?.shop), 'geodes'); return core.crackGeode(ctx.player, a); });

    // ---------------------------------------------------------------- opening
    const hasUi = () => !!(game as Partial<Game>).ui;
    async function openAt(shop: string, at?: CounterRef, opts?: { tab?: string; select?: string }): Promise<boolean> {
      const def = core.def(shop);
      try {
        await visit({ shop, ...(at ? { at } : {}) });
      } catch (e) {
        const line = (e as Error).message || 'Closed.';
        if (hasUi()) void game.ui.say({ text: line, speaker: def?.name });
        return false;
      }
      if (hasUi()) void game.ui.open('shop', { shop, at, tab: opts?.tab, select: opts?.select });
      return true;
    }
    const openSignal = game.net.signal<{ player: PlayerId; shop: string; at?: CounterRef }>('shops.open', (p) => {
      if (p.player === game.net.localId) void openAt(p.shop, p.at);
    });

    // ---------------------------------------------------------------- counters
    const onCounter = (ctx: UseCtx): boolean => {
      const e = ctx.player.entity;
      const hit = findCounter(ctx.map, ctx.tx, ctx.ty, e ? Math.floor(e.x / TILE) : undefined, e ? Math.floor((e.y - 1) / TILE) : undefined)
        ?? (ctx.object ? counterOrFront(ctx.map, ctx.object.tx, ctx.object.ty) : null);
      if (!hit || !core.def(hit.shop)) return false;
      openSignal({ player: ctx.player.id, shop: hit.shop, at: hit.at }, { player: ctx.player.id });
      return true;
    };
    const w = (game as Partial<Game>).world;
    if (w) {
      try {
        // ObjectDefs `furn.shop_counter` / `furn.tasting_counter` name this behaviour, so a tap on a counter is an
        // interact on touch too. A counter belongs to a shop through its own state, its run, or the shop zone in front.
        w.behaviors.register({
          id: 'shop_counter',
          onInteract: (_obj, ctx) => onCounter(ctx),
          prompt: (obj, _def, g) => {
            const map = g.world.loaded().find((m) => m.id === obj.mapId);
            const hit = map ? counterOrFront(map, obj.tx, obj.ty) : null;
            return hit && g.content.shops.has(hit.shop) ? 'Shop' : null;
          },
        });
      } catch (e) { game.debug.log('shops', 'behaviour shop_counter not registered', e); }
      w.onInteract(onCounter, 5);
    }

    // ---------------------------------------------------------------- screen + prompt
    if (hasUi()) game.ui.register(createShopScreen(game, core, services));

    // ---------------------------------------------------------------- day cycle, festivals
    game.events.onAuthority('day:start', () => { core.morning(); syncNightMarket(game); });
    game.events.onAuthority('flag:set', (e) => { if ((e as { flag?: string }).flag === 'lantern.craft') syncNightMarket(game); });
    game.events.onAuthority('festival:start', (e) => core.store.update((d) => { if (!d.festivals.includes(e.festival)) d.festivals.push(e.festival); }));
    game.events.onAuthority('festival:end', (e) => core.store.update((d) => { d.festivals = d.festivals.filter((f) => f !== e.festival); }));
    game.events.onAuthority('player:join', (e) => { const p = game.players?.get(e.player); if (p) core.checkForge(p); });

    game.debug.command('shop', 'shop <id> [tab] - visit a shop (hours apply); shop - list shops', (args) => {
      if (!args[0]) return game.content.shops.ids().join(' ');
      void openAt(args[0], undefined, args[1] ? { tab: args[1] } : undefined);
      return core.status(args[0]).line || `opened ${args[0]}`;
    });

    const api = {
      open: (shop: string) => { void openAt(shop); },
      openAt,
      isOpenNow: (shop: string) => core.status(shop).open,
      status: (shop: string, at?: CounterRef) => core.status(shop, at),
      offerFor: (npc: string) => {
        for (const def of game.content.shops.all()) {
          const ex = core.ex(def.id);
          if (def.keeper !== npc && !ex?.substitutes?.includes(npc)) continue;
          // the shop is open AND this villager is the one at its counter (a substitute elsewhere does not sell)
          if (core.status(def.id).open && core.staffed(def, undefined, npc)) return { shop: def.id, label: 'Shop' };
        }
        return null;
      },
      registerService: (shop: string | string[], tab: ShopServiceTab) => services.register(shop, tab),
      registerOverride: (fn: ShopOverride) => core.addOverride(fn),
      registerHours: (shop: string, extras: ShopExtras) => { core.extras.set(shop, { ...(core.extras.get(shop) ?? {}), ...extras }); },
      offers: (shop: string, player?: IPlayer) => { const d = core.def(shop); return d ? core.offers(d, player) : []; },
      sellPrice: (shop: string, stack: { id: string; qty: number; quality?: 0 | 1 | 2 | 3 }) => { const d = core.def(shop); return d ? core.sellUnit(d, stack) : null; },
      forgeJob: (player?: IPlayer | PlayerId) => core.pstore.of(player ?? game.player).value.forge,
      requireVisit: (shop: string, player: IPlayer) => { core.requireVisit(core.requireDef(shop), player); },
      atShop: (shop: string, player: IPlayer) => { const d = core.def(shop); return !!d && core.atShop(d, player); },
      /** @internal for tests */
      core, services,
    };
    local.set(game, { core, shown: false });
    return api;
  },

  start(game) {
    // "Shop" through the players PROMPT registry (one source of truth for the bubble + the touch Interact label):
    // a marked counter run or a `shop.<id>` zone on the aim tile or the customer's own tile.
    if (game.net.isAuthority) { try { syncNightMarket(game); } catch (e) { game.debug.log('shops', 'night market failed', e); } }
    const st = local.get(game);
    if (!st || st.prompt || !game.systems.has('players')) return;
    try {
      const pl = game.systems.get('players') as unknown as { registerPrompt?(fn: (q: { map: IMap; tx: number; ty: number; player: IPlayer; entity: unknown }) => string | null, priority?: number): unknown };
      if (!pl.registerPrompt) return;
      pl.registerPrompt((q) => {
        if (q.entity) return null;
        const e = q.player.entity;
        const hit = findCounter(q.map, q.tx, q.ty, e ? Math.floor(e.x / TILE) : undefined, e ? Math.floor((e.y - 1) / TILE) : undefined);
        return hit && st.core.def(hit.shop) ? 'Shop' : null;
      }, 24);
      st.prompt = true;
    } catch (e) { game.debug.log('shops', 'prompt registration failed', e); }
  },

  update(_dt, game) {
    // Fallback "Shop" bubble only without the players prompt registry (it owns ui.prompt otherwise).
    const st = local.get(game);
    const core = st?.core;
    const ui = (game as Partial<Game>).ui;
    if (!st || !core || !ui || st.prompt || !(game as Partial<Game>).world) return;
    let show: { x: number; y: number } | null = null;
    try {
      if (!ui.blocking && game.player?.entity) {
        const map = game.world.current;
        const t = game.player.target;
        const e = game.player.entity;
        if (map && t && e.mapId === map.id) {
          const hit = findCounter(map, t.tx, t.ty);
          if (hit && core.def(hit.shop)) show = { x: (t.tx + 0.5) * TILE, y: t.ty * TILE };
        }
      }
    } catch { show = null; }
    if (show) { ui.prompt('Shop', show.x, show.y); st.shown = true; }
    else if (st.shown) { ui.prompt(null); st.shown = false; }
  },
});

/** Per-game local handles (cosmetic: which prompt this client shows). Never gameplay state. */
const local = new WeakMap<Game, { core: ShopsCore; shown: boolean; prompt?: boolean }>();
