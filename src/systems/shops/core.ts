/**
 * Shop state + authoritative actions. Stores:
 *   shared  `shops`        { day, salt, sold[shop][item], seen[shop][item], festivals[] }
 *   private `shops.player`  { visit: { shop, day, map?, spot?, buyback[] } | null, forge: ForgeJob | null }
 */
import type { Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import type { ItemDef } from '@/core/schema/item';
import type { RecipeDef, ShopDef, ShopEntry } from '@/core/schema/craft';
import type { Condition } from '@/core/schema/common';
import { ActionError, type PlayerStore, type Store } from '@/core/net';
import type { ItemStack, Unsub } from '@/core/types';
import { TILE } from '@/core/types';
import { SHOP_EXTRAS, describeHours, fmtTime, timeStatus, type CounterRef, type ShopExtras, type TimeReason } from './hours';
import { buyPrice, sellPrice } from './pricing';
import { RECIPE_CARD_PRICE } from '@/content/shops/_recipe_cards';
import type { IMap } from '@/core/world';
import { enforced, feetTile, near, type Place } from '@/net/reach';
import { COUNTER_TYPES, counterAt } from './counter';
import { ROLL_ID, isRotating, keyCondition, mentionsSeason, rollKeyed } from './stock';
import { GEODE_COST, GEODE_TABLES, improvement, isGeode, nextUpgrade, rollGeode, type ForgeJob } from './upgrades';

export interface ShopsState {
  day: number;
  salt: number;
  sold: Record<string, Record<string, number>>;
  seen: Record<string, Record<string, number>>;
  festivals: string[];
}
export interface BuybackEntry { stack: ItemStack; price: number }
export interface Visit { shop: string; day: number; map?: string; spot?: string; /** Where the customer stood when the visit began (tiles; reach checks). */ tx?: number; ty?: number; buyback: BuybackEntry[] }
export interface ShopsPlayerState { visit: Visit | null; forge: ForgeJob | null }

/** One purchasable row as the screen shows it. */
export interface Offer {
  index: number;
  item: string;
  /** Item def (the output item for recipes). */
  def?: ItemDef;
  recipe?: RecipeDef;
  name: string;
  price: number;
  /** Units left today, or null when unlimited. */
  left: number | null;
  seasonal: boolean;
  rotating: boolean;
  isNew: boolean;
  /** Recipes: already known by the player. */
  known?: boolean;
}

export type ShopReason = TimeReason | 'unknown' | 'away' | 'locked';
export interface ShopStatus { open: boolean; reason: ShopReason; line: string; opens?: number; closes?: number }

/** Festival / event override hook. Return null to leave the shop alone. */
export type ShopOverride = (shop: ShopDef, game: Game) => { open?: boolean; stock?: ShopEntry[]; priceMult?: number; greet?: string[] } | null | undefined;

/** Tiles from a counter run / shop zone / counter spot / the keeper within which a visit may start. */
export const COUNTER_REACH = 4;
/** Tiles a customer may wander from where the visit began and still trade (screens are modal; this is a guard). */
export const VISIT_LEASH = 6;

/** Minutes a visitor may keep trading after closing time (shops close kindly). */
export const CLOSING_GRACE = 30;
export const BUYBACK_MAX = 8;
/** Price at or above which selling asks for a second tap. */
export const CONFIRM_VALUE = 500;

export class ShopsCore {
  readonly store: Store<ShopsState>;
  readonly pstore: PlayerStore<ShopsPlayerState>;
  readonly extras = new Map<string, ShopExtras>(Object.entries(SHOP_EXTRAS));
  private readonly overrides: ShopOverride[] = [];
  private readonly keyed = new WeakMap<ShopEntry, Condition | undefined>();
  private readonly warned = new Set<string>();

  constructor(readonly game: Game) {
    this.store = game.state.shared<ShopsState>('shops', () => ({ day: -1, salt: 1, sold: {}, seen: {}, festivals: [] }), { version: 1 });
    this.pstore = game.state.perPlayer<ShopsPlayerState>('shops.player', () => ({ visit: null, forge: null }), { version: 1 });
    game.conditions.register(ROLL_ID, (args) => rollKeyed(args, this.store.value.salt));
  }

  def(id: string): ShopDef | undefined { return this.game.content.shops.find(id); }
  item(id: string): ItemDef | undefined { return this.game.content.items.find(id); }
  readonly find = (id: string): ItemDef | undefined => this.game.content.items.find(id);
  ex(id: string): ShopExtras | undefined { return this.extras.get(id); }
  addOverride(fn: ShopOverride): Unsub { this.overrides.push(fn); return () => { const i = this.overrides.indexOf(fn); if (i >= 0) this.overrides.splice(i, 1); }; }

  private override(def: ShopDef): ReturnType<ShopOverride> {
    type O = NonNullable<ReturnType<ShopOverride>>;
    let out: O | null = null;
    for (const fn of this.overrides) {
      try {
        const r = fn(def, this.game);
        if (r) { const prev: O = out ?? {}; out = { ...prev, ...r, stock: [...(prev.stock ?? []), ...(r.stock ?? [])] }; }
      } catch (e) { this.game.debug.log('shops', 'override threw', e); }
    }
    return out;
  }

  greetings(def: ShopDef): string[] { return this.override(def)?.greet ?? def.greet ?? []; }

  // ------------------------------------------------------------------ open / closed

  keeperName(def: ShopDef): string {
    return (def.keeper && this.game.content.npcs.find(def.keeper)?.name) || def.name;
  }

  /**
   * When today's schedule brings the keeper (or a substitute) back to a counter of this shop before closing, or null.
   * Integration (wave 4): turns schedule gaps into honest "Back at" notes instead of "nobody is minding the counter".
   */
  keeperBack(def: ShopDef, at: CounterRef | undefined, now: number, closes?: number): number | null {
    if (!def.keeper || !this.game.systems.has('npc')) return null;
    const ex = this.ex(def.id);
    const counters = at ? [at] : ex?.counters ?? [];
    let best: number | null = null;
    for (const k of [def.keeper, ...(ex?.substitutes ?? [])]) {
      let plan: { stops: readonly { time: number; map: string; spot: string }[] } | null = null;
      try { plan = this.game.systems.get('npc').planOf(k); } catch { plan = null; }
      for (const st of plan?.stops ?? []) {
        // stops are departure times: a keeper who left for the counter within the hour is still on the way
        if (st.time < now - 60 || (closes !== undefined && st.time >= closes)) continue;
        if (!counters.some((c) => c.map === st.map && (st.spot === c.spot || st.spot === `${c.spot}.2` || this.nearSpot(c, st.spot)))) continue;
        if (best === null || st.time < best) best = st.time;
        break;
      }
    }
    return best === null ? null : Math.max(now + 10, Math.ceil((best + 20) / 10) * 10); // a few minutes to walk back
  }

  /**
   * A schedule spot within 3 tiles of the counter spot counts as "at the counter" (the same leniency as
   * `npc.isAt`): Berto cooking at the inn stove serves the pass counter (qa-town QT-S1).
   */
  private nearSpot(c: CounterRef, spot: string): boolean {
    try {
      const w = this.game.world;
      if (!w?.hasMap(c.map)) return false;
      const m = w.map(c.map);
      const a = m.spot(c.spot), b = m.spot(spot);
      return !!a && !!b && Math.max(Math.abs(a.tx - b.tx), Math.abs(a.ty - b.ty)) <= 3;
    } catch { return false; }
  }

  /** Is a keeper (or substitute) at the counter? Lenient: no npc system / unknown npc / unknown map -> staffed. */
  staffed(def: ShopDef, at?: CounterRef, only?: string): boolean {
    if (!def.keeper || !this.game.systems.has('npc')) return true;
    const ex = this.ex(def.id);
    const keepers = (only ? [only] : [def.keeper, ...(ex?.substitutes ?? [])]).filter((k) => this.game.content.npcs.has(k));
    if (!keepers.length) return true;
    const counters = (at ? [at] : ex?.counters ?? []).filter((c) => this.game.content.maps.has(c.map));
    if (!counters.length) return true;
    const npc = this.game.systems.get('npc');
    for (const c of counters) {
      for (const k of keepers) {
        try {
          if (npc.isAt(k, c.map, c.spot) || npc.isAt(k, c.map, `${c.spot}.2`)) return true;
          // lenient radius around the spot on a loaded map
          const e = npc.entity(k);
          const m = e && e.mapId === c.map ? this.game.world.loaded().find((mm) => mm.id === c.map) : undefined;
          const s = m?.spot(c.spot);
          if (e && s && Math.hypot(e.x - (s.tx + 0.5) * TILE, e.y - (s.ty + 1) * TILE) <= 4 * TILE) return true;
        } catch { return true; }
      }
    }
    return false;
  }

  status(shopId: string, at?: CounterRef, player?: IPlayer, minutes?: number): ShopStatus {
    const def = this.def(shopId);
    if (!def) return { open: false, reason: 'unknown', line: 'There is nobody here to trade with.' };
    const c = this.game.clock;
    const ex = this.ex(def.id);
    const ov = this.override(def);
    const hours = describeHours(def, ex, c.season, (m) => this.fmt(m));
    if (ov?.open === false) return { open: false, reason: 'locked', line: `${def.name} is shut today.` };
    if (ov?.open !== true) {
      if (def.id.startsWith('festival_') && !this.store.value.festivals.includes(def.id.slice(9))) return { open: false, reason: 'locked', line: `The ${def.name} stall is packed away until the festival.` };
      if (ex?.openWhen && !this.game.conditions.test(ex.openWhen, player)) return { open: false, reason: 'locked', line: `${def.name} isn't trading yet.` };
    }
    const t = timeStatus(def, ex, minutes ?? c.minutes, c.dayOfWeek, c.season);
    if (!t.open && ov?.open !== true) {
      const who = this.keeperName(def);
      const line = t.reason === 'closed_day' ? `${def.name} is closed today. Open ${hours}.`
        : t.reason === 'before' ? `${def.name} opens at ${this.fmt(t.opens!)}. (${hours})`
        : t.reason === 'break' ? `A note on the counter: "Back at ${this.fmt(t.opens!)}." — ${who}`
        : `${def.name} has closed for the day. Open ${hours}.`;
      return { open: false, reason: t.reason, line, opens: t.opens };
    }
    if (ov?.open !== true && !this.staffed(def, at)) {
      // The keeper's own schedule says when they are back (lunch, errands): say so, like a note on the counter.
      const back = this.keeperBack(def, at, minutes ?? c.minutes, t.closes);
      if (back !== null) return { open: false, reason: 'away', line: `A note on the counter: "Back at ${this.fmt(back)}." — ${this.keeperName(def)}`, opens: back };
      return { open: false, reason: 'away', line: `Nobody is minding the counter just now. ${this.keeperName(def)} keeps ${def.name} ${hours}.` };
    }
    return { open: true, reason: 'open', line: '', closes: t.closes };
  }

  /** Open now, or closed less than CLOSING_GRACE minutes ago (lets a visitor finish up). */
  openWithGrace(shopId: string, at?: CounterRef, player?: IPlayer): boolean {
    const m = this.game.clock.minutes;
    for (let back = 0; back <= CLOSING_GRACE; back += 10) if (this.status(shopId, at, player, m - back).open) return true;
    return false;
  }

  /** Places that count as "at the counter" of a shop on a map: counter runs / stalls marked with the shop, shop
   *  zones (`shop.<id>` or props.shop), and the counter spots of the hours table. */
  counterPlaces(def: ShopDef, mapId: string): Place[] {
    const out: Place[] = [{ map: mapId, object: (o) => o.state.shop === def.id }];
    let m: IMap | null = null;
    try { m = this.game.world?.hasMap(mapId) ? this.game.world.map(mapId) : null; } catch { m = null; }
    // every tile of a counter run that belongs to this shop (the tag sits on one tile of a long run)
    if (m) out.push({ map: mapId, object: (o) => COUNTER_TYPES.has(o.type) && counterAt(m!, o.tx, o.ty)?.shop === def.id });
    for (const z of m?.zones ?? []) if (z.id === `shop.${def.id}` || z.props?.shop === def.id) out.push({ map: mapId, zone: z.id });
    for (const c of this.ex(def.id)?.counters ?? []) if (c.map === mapId) out.push({ map: mapId, spot: c.spot }, { map: mapId, spot: `${c.spot}.2` });
    return out;
  }

  /**
   * (authority) Is the player at this shop right now? Near one of its counters (see `counterPlaces`), beside its
   * keeper / a substitute (talk -> "Shop"), or on the venue of its running festival. Players without a position
   * (headless fallback players) pass.
   */
  atShop(def: ShopDef, p: IPlayer): boolean {
    const ft = feetTile(p);
    if (!ft || !this.game.world?.hasMap?.(ft.map)) return true;
    if (near(this.game, p, this.counterPlaces(def, ft.map), COUNTER_REACH)) return true;
    if (def.id.startsWith('festival_')) {
      const fid = def.id.slice(9);
      if (this.store.value.festivals.includes(fid)) {
        try { if (this.game.content.festivals.find(fid)?.map === ft.map) return true; } catch { /* no festival content */ }
      }
    }
    if (def.keeper && this.game.systems.has('npc')) {
      const npc = this.game.systems.get('npc') as unknown as { entity?(id: string): { mapId: string; x: number; y: number } | null | undefined };
      for (const k of [def.keeper, ...(this.ex(def.id)?.substitutes ?? [])]) {
        try {
          const e = npc.entity?.(k);
          if (e && e.mapId === ft.map && near(this.game, p, { map: ft.map, rect: { x: Math.floor(e.x / TILE), y: Math.floor((e.y - 1) / TILE), w: 1, h: 1 } }, COUNTER_REACH)) return true;
        } catch { /* unknown npc */ }
      }
    }
    return false;
  }

  fmt(m: number): string { try { return this.game.clock.format(m); } catch { return fmtTime(m); } }

  // ------------------------------------------------------------------ stock

  private keyedWhen(def: ShopDef, e: ShopEntry, i: number): Condition | undefined {
    if (!this.keyed.has(e)) this.keyed.set(e, keyCondition(e.when, `${def.id}:${i}:${e.item}`));
    return this.keyed.get(e);
  }

  entries(def: ShopDef): ShopEntry[] {
    const ov = this.override(def);
    const base = ov?.stock?.length ? [...def.stock, ...ov.stock] : def.stock;
    const cards = this.cards(def);
    return cards.length ? [...base, ...cards] : base;
  }

  /** Recipe cards (content/shops/_lib convention): every recipe whose `unlock.shop` names this shop is listed as
   *  `recipe:<id>` at RECIPE_CARD_PRICE (one a day), unless the ShopDef already lists it. Cached per def. */
  private readonly cardCache = new WeakMap<ShopDef, ShopEntry[]>();
  private cards(def: ShopDef): ShopEntry[] {
    let c = this.cardCache.get(def);
    if (c) return c;
    const listed = new Set(def.stock.map((e) => (e.item.startsWith('recipe:') ? e.item.slice(7) : e.item)));
    c = [];
    try {
      for (const r of this.game.content.recipes.all()) {
        const shop = (r.unlock as { shop?: string } | undefined)?.shop;
        if (shop !== def.id || listed.has(r.id)) continue;
        c.push({ item: `recipe:${r.id}`, price: RECIPE_CARD_PRICE[r.id] ?? undefined, stock: 1 });
      }
    } catch { c = []; }
    this.cardCache.set(def, c);
    return c;
  }

  /** Everything this shop offers right now to `player` (default local). */
  offers(def: ShopDef, player?: IPlayer): Offer[] {
    const out: Offer[] = [];
    const st = this.store.value;
    const mult = this.override(def)?.priceMult ?? 1;
    const p = player ?? this.game.player;
    this.entries(def).forEach((e, i) => {
      let ok = true;
      try { ok = this.game.conditions.test(this.keyedWhen(def, e, i), p); } catch { ok = false; }
      if (!ok) return;
      let idef = this.item(e.item);
      let recipe: RecipeDef | undefined;
      const rid = e.item.startsWith('recipe:') ? e.item.slice(7) : !idef ? e.item : '';
      if (rid) {
        recipe = this.game.content.recipes.find(rid);
        if (!recipe) { if (!this.warned.has(e.item)) { this.warned.add(e.item); this.game.debug.log('shops', `unknown item "${e.item}" in ${def.id}`); } return; }
        idef = this.item(recipe.output.id);
      }
      const sold = st.sold[def.id]?.[e.item] ?? 0;
      const seen = st.seen[def.id]?.[e.item];
      let known: boolean | undefined;
      if (recipe && this.game.systems.has('crafting')) { try { known = this.game.systems.get('crafting').knows(p, recipe.id); } catch { known = undefined; } }
      out.push({
        index: i, item: e.item, def: idef, recipe,
        name: recipe ? `${idef?.name ?? recipe.id} Recipe` : idef!.name,
        price: recipe ? Math.round((e.price ?? Math.max(50, (idef?.price ?? 10) * 5)) * mult) : buyPrice(e, idef, mult),
        left: e.stock === undefined ? null : Math.max(0, e.stock - sold),
        seasonal: mentionsSeason(e.when), rotating: isRotating(e.when),
        isNew: seen !== undefined && seen >= this.game.clock.dayIndex && seen >= 0,
        known,
      });
    });
    return out;
  }

  /** What this shop pays for one unit; with `by` (the seller) their sale perks apply as at the crate (skills), and a
   *  Tea Master (teacraft.5a) gets a fifth over the crate for tea at the teahouse instead of a tenth (economy.md). */
  sellUnit(def: ShopDef, stack: ItemStack, by?: IPlayer | string | null): number | null {
    const idef = this.item(stack.id);
    const base = idef ? sellPrice(stack, idef, def, this.find) : null;
    if (base === null || !idef || !by || !this.game.systems.has('skills')) return base;
    let mult = 1;
    try {
      const sk = this.game.systems.get('skills');
      mult = sk.saleMultiplier?.(by, idef) ?? 1;
      if (def.id === 'teahouse' && idef.tags?.includes('tea') && sk.hasPerk(by, 'teacraft.5a') && def.buys?.mult) mult *= Math.max(1, 1.2 / def.buys.mult);
    } catch { mult = 1; }
    return mult === 1 ? base : Math.max(1, Math.floor(base * mult));
  }

  // ------------------------------------------------------------------ authority helpers

  /** (authority) Morning reset: stock counts, roll salt, forge notices. */
  morning(): void {
    const g = this.game;
    this.store.update((d) => { d.day = g.clock.dayIndex; d.salt = g.rng.int(1, 2 ** 30); d.sold = {}; d.festivals = []; });
    for (const p of g.players.all()) this.checkForge(p);
  }

  checkForge(p: IPlayer): void {
    const st = this.pstore.of(p);
    const job = st.value.forge;
    if (!job || job.notified || this.game.clock.dayIndex < job.ready) return;
    const name = this.item(job.to)?.name ?? job.to;
    p.notify(`Your ${name} is ready at the forge.`, { kind: 'good', icon: job.to });
    st.patch(['forge', 'notified'], true);
  }

  requireDef(id: unknown): ShopDef {
    const def = typeof id === 'string' ? this.def(id) : undefined;
    if (!def) throw new ActionError('That shop does not exist.', 'bad_args');
    return def;
  }

  /** Validate that the player is at this shop's counter, it is (still) open, and return the visit. */
  requireVisit(def: ShopDef, p: IPlayer): Visit {
    const v = this.pstore.of(p).value.visit;
    if (!v || v.shop !== def.id || v.day !== this.game.clock.dayIndex) throw new ActionError('Step up to the counter first.', 'no_visit');
    if (v.map && p.mapId && p.mapId !== v.map) throw new ActionError('You have walked away from the counter.', 'reach');
    if (v.map && v.tx !== undefined && v.ty !== undefined && enforced(this.game) && !near(this.game, p, { map: v.map, rect: { x: v.tx, y: v.ty, w: 1, h: 1 } }, VISIT_LEASH)) {
      throw new ActionError('You have walked away from the counter.', 'reach');
    }
    const at = v.map ? { map: v.map, spot: v.spot ?? 'counter' } : undefined;
    if (!this.openWithGrace(def.id, at, p)) throw new ActionError(`${def.name} has closed. Come back tomorrow!`, 'closed');
    return v;
  }

  visit(p: IPlayer, shopId: string, at?: CounterRef): ShopStatus {
    const def = this.requireDef(shopId);
    // QA-COOP-01: `at` is client-supplied. The customer must really stand at this shop (its map, near a counter /
    // shop zone / counter spot / the keeper / the festival venue); otherwise anyone could shop from the farm.
    if (at && p.mapId && p.mapId !== at.map) throw new ActionError('You are too far from the counter.', 'reach');
    if (enforced(this.game) && !this.atShop(def, p)) throw new ActionError(`Step up to the ${def.name} counter first.`, 'reach');
    const s = this.status(def.id, at, p);
    if (!s.open) throw new ActionError(s.line, 'closed');
    const today = this.game.clock.dayIndex;
    const ft = feetTile(p);
    const where = at ? { map: at.map, spot: at.spot } : ft ? { map: ft.map } : {};
    this.pstore.of(p).update((d) => { d.visit = { shop: def.id, day: today, ...where, ...(ft ? { tx: ft.tx, ty: ft.ty } : {}), buyback: [] }; });
    const offers = this.offers(def, p);
    this.store.update((d) => {
      const first = !d.seen[def.id];
      const seen: Record<string, number> = { ...(d.seen[def.id] ?? {}) };
      let changed = first;
      for (const o of offers) if (seen[o.item] === undefined) { seen[o.item] = first ? -1 : today; changed = true; }
      if (changed) d.seen[def.id] = seen;
    });
    this.checkForge(p);
    return s;
  }

  buy(p: IPlayer, a: { shop: string; item: string; qty?: number }): { qty: number; cost: number } {
    const def = this.requireDef(a.shop);
    this.requireVisit(def, p);
    let qty = Math.floor(Number(a.qty ?? 1));
    if (!Number.isFinite(qty) || qty < 1) throw new ActionError('How many?', 'bad_args');
    qty = Math.min(qty, 999);
    const offer = this.offers(def, p).find((o) => o.item === a.item);
    if (!offer) throw new ActionError('That is no longer on the shelf.', 'gone');
    if (offer.left !== null) {
      if (offer.left <= 0) throw new ActionError('Sold out for today.', 'sold_out');
      qty = Math.min(qty, offer.left);
    }
    if (offer.recipe) {
      if (!this.game.systems.has('crafting')) throw new ActionError('Recipes cannot be learned yet.', 'no_crafting');
      if (this.game.systems.get('crafting').knows(p, offer.recipe.id)) throw new ActionError('You already know that recipe.', 'known');
      qty = 1;
    } else {
      const room = p.inventory.room({ id: offer.item, qty });
      if (room <= 0) throw new ActionError('Your bag is full.', 'bag_full');
      qty = Math.min(qty, room);
    }
    const cost = offer.price * qty;
    if (!this.game.wallet.spend(cost, `shop:${def.id}`)) throw new ActionError('Not enough chimes.', 'money');
    if (offer.recipe) this.game.systems.get('crafting').learn(p, offer.recipe.id);
    else p.give(offer.item, qty, { source: `shop:${def.id}`, silent: true });
    this.store.update((d) => { d.sold[def.id] = { ...(d.sold[def.id] ?? {}), [offer.item]: (d.sold[def.id]?.[offer.item] ?? 0) + qty }; });
    this.game.events.emit('item:bought', { player: p.id, item: offer.item, qty, cost, shop: def.id });
    return { qty, cost };
  }

  sell(p: IPlayer, a: { shop: string; slot: number; qty?: number }): { qty: number; value: number; item: string } {
    const def = this.requireDef(a.shop);
    this.requireVisit(def, p);
    const stack = p.inventory.get(Math.floor(Number(a.slot)));
    if (!stack) throw new ActionError('Nothing there to sell.', 'bad_args');
    const unit = this.sellUnit(def, stack, p);
    if (unit === null) throw new ActionError(`${this.keeperName(def)} doesn't buy that here.`, 'refused');
    const qty = Math.max(1, Math.min(stack.qty, Math.floor(Number(a.qty ?? stack.qty)) || 1));
    p.inventory.set(Math.floor(Number(a.slot)), qty >= stack.qty ? null : { ...stack, qty: stack.qty - qty });
    const value = unit * qty;
    this.game.wallet.add(value, `sell:${def.id}`);
    this.pstore.of(p).update((d) => {
      if (!d.visit) return;
      const same = d.visit.buyback.find((b) => b.stack.id === stack.id && (b.stack.quality ?? 0) === (stack.quality ?? 0) && JSON.stringify(b.stack.meta ?? null) === JSON.stringify(stack.meta ?? null));
      if (same) same.stack.qty += qty;
      else {
        const s: ItemStack = { id: stack.id, qty };
        if (stack.quality) s.quality = stack.quality;
        if (stack.meta) s.meta = JSON.parse(JSON.stringify(stack.meta));
        d.visit.buyback.push({ stack: s, price: unit });
        if (d.visit.buyback.length > BUYBACK_MAX) d.visit.buyback.shift();
      }
    });
    this.game.events.emit('item:sold', { player: p.id, item: stack.id, qty, value, shop: def.id });
    return { qty, value, item: stack.id };
  }

  buyback(p: IPlayer, a: { shop: string; index: number; qty?: number }): { qty: number; cost: number } {
    const def = this.requireDef(a.shop);
    const v = this.requireVisit(def, p);
    const b = v.buyback[Math.floor(Number(a.index))];
    if (!b) throw new ActionError('That is already gone.', 'gone');
    let qty = Math.max(1, Math.min(b.stack.qty, Math.floor(Number(a.qty ?? b.stack.qty)) || 1));
    qty = Math.min(qty, p.inventory.room({ ...b.stack, qty }));
    if (qty <= 0) throw new ActionError('Your bag is full.', 'bag_full');
    const cost = b.price * qty;
    if (!this.game.wallet.spend(cost, `buyback:${def.id}`)) throw new ActionError('Not enough chimes.', 'money');
    p.inventory.add({ ...b.stack, qty });
    const i = Math.floor(Number(a.index));
    this.pstore.of(p).update((d) => { const e = d.visit!.buyback[i]!; e.stack.qty -= qty; if (e.stack.qty <= 0) d.visit!.buyback.splice(i, 1); });
    return { qty, cost };
  }

  eat(p: IPlayer, a: { shop: string; item: string }): { item: string } {
    const def = this.requireDef(a.shop);
    this.requireVisit(def, p);
    if (!this.ex(def.id)?.eatHere) throw new ActionError('There is no table to eat at here.', 'refused');
    const offer = this.offers(def, p).find((o) => o.item === a.item);
    const ed = offer?.def?.edible;
    if (!offer || !ed || offer.recipe) throw new ActionError('That is not on the menu.', 'gone');
    if (offer.left !== null && offer.left <= 0) throw new ActionError('That dish is finished for today.', 'sold_out');
    if (!this.game.wallet.spend(offer.price, `meal:${def.id}`)) throw new ActionError('Not enough chimes.', 'money');
    p.restore(ed.energy, ed.health ?? 0);
    for (const b of ed.buffs ?? []) p.addBuff(b, offer.item);
    this.store.update((d) => { d.sold[def.id] = { ...(d.sold[def.id] ?? {}), [offer.item]: (d.sold[def.id]?.[offer.item] ?? 0) + 1 }; });
    this.game.events.emit('item:bought', { player: p.id, item: offer.item, qty: 1, cost: offer.price, shop: def.id });
    this.game.events.emit('item:eaten', { player: p.id, item: offer.item });
    return { item: offer.item };
  }

  // ------------------------------------------------------------------ forge

  upgradeQuote(stack: ItemStack | null): { from: ItemDef; to: ItemDef; bars: { id: string; qty: number }[]; chimes: number; days: number } | null {
    const from = stack ? this.item(stack.id) : undefined;
    const n = nextUpgrade(from, this.find, () => this.game.content.items.all());
    return n && from ? { from, to: n.to, bars: n.step.bars, chimes: n.step.chimes, days: n.step.days } : null;
  }

  improvement(from: ItemDef, to: ItemDef) { return improvement(from, to); }

  startUpgrade(p: IPlayer, a: { shop: string; slot: number }): ForgeJob {
    const def = this.requireDef(a.shop);
    this.requireVisit(def, p);
    const ps = this.pstore.of(p);
    if (ps.value.forge) throw new ActionError(`${this.keeperName(def)} is still working on your ${this.item(ps.value.forge.to)?.name ?? 'tool'}.`, 'busy');
    const slot = Math.floor(Number(a.slot));
    const stack = p.inventory.get(slot);
    const q = this.upgradeQuote(stack);
    if (!stack || !q) throw new ActionError('That cannot be improved any further.', 'refused');
    for (const b of q.bars) if (p.inventory.count(b.id) < b.qty) throw new ActionError(`You need ${b.qty} ${this.item(b.id)?.name ?? b.id}.`, 'materials');
    if (this.game.wallet.money < q.chimes) throw new ActionError('Not enough chimes.', 'money');
    for (const b of q.bars) p.take(b.id, b.qty);
    this.game.wallet.spend(q.chimes, `upgrade:${q.to.id}`);
    p.inventory.set(slot, null);
    const today = this.game.clock.dayIndex;
    const job: ForgeJob = { tool: { id: stack.id, qty: 1 }, to: q.to.id, started: today, ready: today + q.days, shop: def.id };
    ps.update((d) => { d.forge = job; });
    return job;
  }

  collectUpgrade(p: IPlayer, a: { shop: string }): { item: string } {
    const def = this.requireDef(a.shop);
    this.requireVisit(def, p);
    const ps = this.pstore.of(p);
    const job = ps.value.forge;
    if (!job) throw new ActionError('There is nothing waiting for you.', 'none');
    if (this.game.clock.dayIndex < job.ready) throw new ActionError(`Not ready yet — ${job.ready - this.game.clock.dayIndex === 1 ? 'tomorrow morning' : `in ${job.ready - this.game.clock.dayIndex} days`}.`, 'not_ready');
    if (p.inventory.room({ id: job.to, qty: 1 }) < 1) throw new ActionError('Make room in your bag first.', 'bag_full');
    p.give(job.to, 1, { source: 'forge', silent: true });
    ps.update((d) => { d.forge = null; });
    this.game.events.emit('item:crafted', { player: p.id, item: job.to, qty: 1, recipe: 'forge.upgrade', kind: 'craft' });
    return { item: job.to };
  }

  crackGeode(p: IPlayer, a: { shop: string; slot: number }): { item: string; qty: number; egg: string } {
    const def = this.requireDef(a.shop);
    this.requireVisit(def, p);
    const slot = Math.floor(Number(a.slot));
    const stack = p.inventory.get(slot);
    const edef = stack ? this.item(stack.id) : undefined;
    if (!stack || !isGeode(edef)) throw new ActionError('That is just a stone.', 'refused');
    if (this.game.wallet.money < GEODE_COST) throw new ActionError('Not enough chimes.', 'money');
    const roll = rollGeode(GEODE_TABLES[stack.id]!, () => this.game.rng.next(), (id) => this.game.flags.has(`archive.donated.${id}`));
    // the egg's slot frees up when it was the last one, so only a partial stack needs free room
    if (stack.qty > 1 && p.inventory.room({ id: roll.item, qty: roll.qty }) < roll.qty) throw new ActionError('Make room in your bag first.', 'bag_full');
    this.game.wallet.spend(GEODE_COST, 'geode');
    p.inventory.set(slot, stack.qty > 1 ? { ...stack, qty: stack.qty - 1 } : null);
    p.give(roll.item, roll.qty, { source: 'geode', silent: true });
    return { ...roll, egg: stack.id };
  }
}
