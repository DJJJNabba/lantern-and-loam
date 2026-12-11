/**
 * ranching — farm animals: buying at Bram's (pasture `Animals` tab), the shared animal store simulated every night
 * (feeding from troughs or grazing, growing up, affection, products + deluxe + quality), animal entities on loaded maps,
 * petting, the animal card, troughs, hatches, product collection (nests, pail, shears, trays, the koi pond), ducks as
 * paddy pest protectors. See README.md.
 */
import { defineSystem, type Game } from '@/core/game';
import { ActionError } from '@/core/net';
import type { IPlayer } from '@/core/player';
import { enforced, requireNear } from '@/net/reach';
import type { PlayerId, Unsub } from '@/core/types';
import type { Entity, IMap, UseCtx, WorldObject } from '@/core/world';
import type { HomeInfo } from '@/systems/building';
import { CURFEW, DUSK, NOT_SOLD, RanchCore, STORE_CAP, TROUGH_CAP, WALKERS } from './core';
import { drawAnimal, ranchDrawHook } from './draw';
import { cheer, reconcile, simulateAnimal } from './entities';
import { isGrown, type AnimalRec } from './model';
import { RANCH_SFX } from './sfx';
import { CARD, cardScreen } from './ui-card';
import { marketScreen, marketTab } from './ui-market';

export type { AnimalRec } from './model';
export type { RanchState, FloorItem } from './core';

export interface RanchingApi {
  animals(): AnimalRec[];
  animal(id: string): AnimalRec | undefined;
  /** Animals living in a building (bid). */
  animalsIn(bid: string): AnimalRec[];
  /** Feed units in a home's troughs for an item. */
  feedIn(bid: string, item: string): number;
  hatchOpen(bid: string): boolean;
  /** Local: open the card of an animal. */
  openCard(aid: string): void;
  /** @internal */
  core: RanchCore;
}
declare module '@/core/game' { interface SystemApis { ranching: RanchingApi } }

interface Local { core: RanchCore; byAid: Map<string, number>; acc: number; tags: boolean }
const locals = new WeakMap<Game, Local>();
const TILE = 16;

/** The hatch tile of a coop/barn (bottom row, two tiles from the door towards the middle). */
export function hatchTile(h: HomeInfo): { tx: number; ty: number } | null {
  if (!h.door) return null;
  const mid = h.tx + h.def.size[0] / 2;
  return { tx: h.door.tx + (h.door.tx + 0.5 >= mid ? -2 : 2), ty: h.ty + h.def.size[1] - 1 };
}

const isFeed = (game: Game, id: string | undefined): boolean => !!id && game.content.items.find(id)?.category === 'feed';

export default defineSystem<RanchingApi>({
  id: 'ranching',
  deps: ['building', 'farming', 'shops', 'world-basics', 'players'],
  init(game: Game) {
    const core = new RanchCore(game);
    const L: Local = { core, byAid: new Map(), acc: 0, tags: false };
    locals.set(game, L);
    const sfxReg = game.content?.sfx;
    if (sfxReg) { const fresh = RANCH_SFX.filter((d) => !sfxReg.has(d.id)); if (fresh.length) sfxReg.define(fresh); }
    if (!game.content.objects.has('ranch.product')) {
      game.content.objects.define({ id: 'ranch.product', name: 'Animal product', size: [1, 1], solid: false, layer: 'object', shadow: 'none', behavior: 'animal_product', prompt: 'Collect', tags: ['animal'] });
    }
    const sfx = (id: string | undefined, x: number, y: number, mapId: string) => { if (!id) return; try { game.audio.sfx(id, { x, y, mapId, vary: 0.05 }); } catch { /* no audio */ } };
    const fx = (id: string, x: number, y: number, mapId: string, count?: number) => { try { game.fx.emit(id, x, y, { mapId, ...(count ? { count } : {}) }); } catch { /* no fx */ } };

    // ---------------------------------------------------------------- actions
    // QA-COOP-09: livestock is sold at Bram's pasture counter only (a live `pasture` shop visit when the shops
    // system runs, else standing at the counter / its zone); a guest on the farm cannot buy with the shared wallet.
    const atPasture = (p: IPlayer): void => {
      if (!enforced(game)) return; // solo: the market screen only opens at the counter (see @/net/reach policy)
      const shops = game.systems.has('shops') ? (game.systems.get('shops') as unknown as { requireVisit?(shop: string, p: IPlayer): unknown }) : null;
      if (shops?.requireVisit && game.content.shops.has('pasture')) { shops.requireVisit('pasture', p); return; }
      requireNear(game, p, [
        { map: p.mapId, object: (o) => o.state.shop === 'pasture' },
        { map: p.mapId, zone: 'shop.pasture' },
        { map: 'int.pasture_hut', spot: 'counter' },
      ], 4, 'Livestock is sold at the pasture counter.');
    };
    game.net.action('ranch.buy', (ctx, a: { species: string; name?: string; home?: string }) => { atPasture(ctx.player); return core.buy(ctx.player, a); });
    game.net.action('ranch.sell', (ctx, a: { aid: string }) => {
      const r = core.sell(ctx.player, a);
      const id = L.byAid.get(a.aid);
      const e = id !== undefined ? game.world?.entity(id) : undefined;
      if (e) { fx('poof', e.x, e.y - 6, e.mapId); game.world.despawn(e); L.byAid.delete(a.aid); }
      return r;
    });
    game.net.action('ranch.rename', (_ctx, a: { aid: string; name: string }) => { core.rename(a); return { ok: true }; });
    const openCardFor = game.net.signal<{ player: PlayerId; aid: string }>('ranch.card', (m) => {
      if (m.player === game.net.localId && (game as Partial<Game>).ui) void game.ui.open(CARD, { aid: m.aid });
    });
    const openMarket = game.net.signal<{ player: PlayerId }>('ranch.market', (m) => {
      if (m.player === game.net.localId && (game as Partial<Game>).ui) void game.ui.open('ranch.market');
    });

    /** (authority) Pet one animal (or show its card if already petted). */
    const petOrCard = (a: AnimalRec, ctx: UseCtx, x: number, y: number, e?: Entity): void => {
      const def = core.def(a.species);
      if (core.pet(a.id)) {
        if (e) cheer(e);
        fx('hearts', x, y - 14, ctx.map.id);
        sfx(def?.sound, x, y, ctx.map.id);
        sfx('ranch.pet', x, y, ctx.map.id);
        ctx.player.notify(`${a.name} ${a.species === 'koi' ? 'rises to meet your hand.' : a.species === 'silk_moth' ? 'flutters softly over the tray.' : 'leans into the scratch.'}`, { icon: 'ui.icon.bond' });
      } else openCardFor({ player: ctx.player.id, aid: a.id }, { player: ctx.player.id });
    };

    /** (authority) Feed in hand onto an animal / trough / store. Returns true when handled. */
    const feedInto = (ctx: UseCtx, key: string, cap: number, x: number, y: number): boolean => {
      const st = ctx.stack;
      if (!st || !isFeed(game, st.id)) return false;
      const cur = core.s.troughs[key];
      const n = core.fill(key, st.id, st.qty, cap);
      if (!n) {
        ctx.player.notify(cur && cur.qty >= cap ? "It's full to the brim." : `It still has ${game.content.items.find(cur?.item)?.name.toLowerCase() ?? 'something'} in it.`);
        return true;
      }
      ctx.player.consumeHeld(n);
      sfx('ranch.fill', x, y, ctx.map.id);
      fx('seeds', x, y - 4, ctx.map.id, 5);
      ctx.player.notify(`${game.content.items.find(st.id)?.name ?? st.id} ×${n} in. (${core.s.troughs[key]?.qty ?? n}/${cap})`, { icon: st.id, kind: 'item' });
      return true;
    };

    // ---------------------------------------------------------------- world
    const w = (game as Partial<Game>).world;
    if (w) {
      // feed trough (yard + interiors): holds hay / grain mash / ... for the home it stands in or beside
      w.behaviors.register({
        id: 'feed_trough',
        prompt: (_o, _d, _g, player) => (isFeed(game, player.held?.id) ? 'Fill' : 'Look'),
        onInteract(o, ctx) {
          if (feedInto(ctx, core.troughKey(ctx.map, o), TROUGH_CAP, o.tx * TILE + 16, o.ty * TILE + 12)) return true;
          const t = core.s.troughs[core.troughKey(ctx.map, o)];
          ctx.player.notify(t && t.qty > 0 ? `${game.content.items.find(t.item)?.name ?? t.item}: ${t.qty}/${TROUGH_CAP}` : 'Empty. It takes hay or grain mash.');
          return true;
        },
        onUse(o, ctx) { return feedInto(ctx, core.troughKey(ctx.map, o), TROUGH_CAP, o.tx * TILE + 16, o.ty * TILE + 12); },
        view(o) {
          const map = game.world.map(o.mapId);
          const t = core.s.troughs[troughKeyCached(map, o)];
          return { anim: t && t.qty > 0 ? 'full' : 'empty' };
        },
      });
      // water trough: fill with the kettle-can; a filled trough is a small daily comfort (+affection)
      w.behaviors.register({
        id: 'water_trough',
        prompt: (_o, _d, _g, player) => (player.held && game.content.items.find(player.held.id)?.tool?.kind === 'watering_can' ? 'Fill' : null),
        onUse(o, ctx) {
          if (ctx.tool !== 'watering_can') return false;
          const key = core.troughKey(ctx.map, o, true);
          core.store.update((d) => { d.water[key] = game.clock.dayIndex; });
          sfx('tool.water', o.tx * TILE + 16, o.ty * TILE + 10, ctx.map.id);
          fx('splash', o.tx * TILE + 16, o.ty * TILE + 10, ctx.map.id, 6);
          return true;
        },
        view(o) {
          const map = game.world.map(o.mapId);
          return { anim: core.s.water[troughKeyCached(map, o, true)] === game.clock.dayIndex ? 'full' : 'empty' };
        },
      });
      // eggs on nests, cocoons on trays
      const takeProduct = (o: WorldObject, ctx: UseCtx): boolean => {
        const bid = typeof o.state.bid === 'string' ? o.state.bid : core.bidOfMap(ctx.map.id);
        if (!bid) { ctx.map.removeObject(o); return true; }
        const got = core.takeFloor(ctx.player, bid, o.tx, o.ty);
        const x = o.tx * TILE + 8, y = o.ty * TILE + 8 - (Number(o.state.lift) || 0);
        for (const g of got) { try { game.fx.itemFly(g.item, x, y, ctx.player.id, { mapId: ctx.map.id }); } catch { /* no fx */ } if (g.quality > 0) fx('sparkle', x, y, ctx.map.id, 6); }
        sfx('item.pickup', x, y, ctx.map.id);
        core.syncProducts(bid);
        if (ctx.map.object(o.uid)) ctx.map.removeObject(o);
        return true;
      };
      w.behaviors.register({
        id: 'animal_product',
        view: () => ({ hidden: true }),
        prompt: () => 'Collect',
        onInteract: takeProduct,
        onUse: (o, ctx) => (ctx.tool ? false : takeProduct(o, ctx)),
      });
      // nest box (player-placed yard/coop prop): holds up to 4 eggs dropped into it (interact with an egg held, or
      // the coop lays into nest boxes standing in its interior first); interact collects them all.
      const EGGS = (o: WorldObject): { item: string; quality: number }[] => (Array.isArray(o.state.eggs) ? o.state.eggs as { item: string; quality: number }[] : []);
      w.behaviors.register({
        id: 'nest_box',
        prompt: (o, def, _g, player) => (EGGS(o).length ? 'Collect' : player.held && (def.props?.accepts as string[] | undefined)?.includes(player.held.id) ? 'Put in' : null),
        view(o) {
          const e = EGGS(o);
          if (!e.length) return { anim: 'empty' };
          const kinds = new Set(e.map((x) => x.item));
          return { anim: kinds.size > 1 ? 'mixed' : [...kinds][0]! };
        },
        onInteract(o, ctx) {
          const eggs = EGGS(o);
          const accepts = (game.world.objectDef(o.type).props?.accepts as string[] | undefined) ?? [];
          if (!eggs.length && ctx.stack && accepts.includes(ctx.stack.id)) {
            ctx.map.patchObject(o, { eggs: [{ item: ctx.stack.id, quality: ctx.stack.quality ?? 0 }] });
            ctx.player.consumeHeld(1);
            return true;
          }
          if (!eggs.length) { ctx.player.notify('An empty nest box, straw fluffed and waiting.'); return true; }
          for (const g of eggs) ctx.player.give(g.item, 1, { ...(g.quality ? { quality: g.quality as 1 | 2 | 3 } : {}), source: 'nest_box' });
          ctx.map.patchObject(o, { eggs: undefined });
          sfx('item.pickup', o.tx * TILE + 8, o.ty * TILE + 8, ctx.map.id);
          return true;
        },
        onRemove(o, _g, by) { for (const g of EGGS(o)) by?.give(g.item, 1, { source: 'nest_box' }); },
      });
      // incubator: an egg in, `props.days` nights later a chick/duckling joins the coop it stands in (or any coop
      // with room); with no room it keeps the egg warm and says so each morning.
      const HATCHES: Record<string, string> = { hen_egg: 'hen', duck_egg: 'duck' };
      w.behaviors.register({
        id: 'incubator',
        prompt: (o, def, _g, player) => (o.state.egg ? 'Check' : player.held && (def.props?.accepts as string[] | undefined)?.includes(player.held.id) ? 'Set egg' : 'Use'),
        view: (o) => ({ anim: o.state.egg ? 'on' : 'off' }),
        onInteract(o, ctx) {
          const def = game.world.objectDef(o.type);
          const days = Number(def.props?.days ?? 4);
          if (typeof o.state.egg === 'string') {
            const left = Math.max(1, days - (game.clock.dayIndex - Number(o.state.since ?? game.clock.dayIndex)));
            ctx.player.notify(`The egg is warm. ${left} more night${left === 1 ? '' : 's'}, give or take.`);
            return true;
          }
          const accepts = (def.props?.accepts as string[] | undefined) ?? Object.keys(HATCHES);
          if (!ctx.stack || !accepts.includes(ctx.stack.id)) { ctx.player.notify('It wants a fresh hen or duck egg.'); return true; }
          ctx.map.patchObject(o, { egg: ctx.stack.id, since: game.clock.dayIndex });
          ctx.player.consumeHeld(1);
          sfx('machine.start', o.tx * TILE + 8, o.ty * TILE + 8, ctx.map.id);
          return true;
        },
        onDayEnd(o, g) {
          if (typeof o.state.egg !== 'string') return;
          const days = Number(g.world.objectDef(o.type).props?.days ?? 4);
          if (g.clock.dayIndex + 1 - Number(o.state.since ?? g.clock.dayIndex) < days) return;
          const sp = HATCHES[o.state.egg];
          const born = sp ? core.hatchling(sp, core.bidOfMap(o.mapId)) : null;
          if (!born) return;   // no room yet: stays warm
          g.world.map(o.mapId).patchObject(o, { egg: undefined, since: undefined });
          for (const p of g.players.all()) p.notify(`An egg hatched in the incubator: say hello to ${born.name}!`, { kind: 'good', icon: 'ui.icon.bond' });
        },
        onRemove(o, _g, by) { if (typeof o.state.egg === 'string') by?.give(o.state.egg, 1, { source: 'incubator' }); },
      });

      // silk moth trays (and any home interior tile with a slot spot): feed / pet / card
      w.onInteract((ctx) => silkTray(ctx), 4);
      w.onItem((d) => d.category === 'feed', (ctx) => silkTray(ctx), 4);
      const silkTray = (ctx: UseCtx): boolean => {
        const bid = core.bidOfMap(ctx.map.id);
        const h = bid ? core.home(bid) : undefined;
        if (!h || h.kind !== 'silkhouse') return false;
        let n = -1;
        for (let i = 1; i <= 12; i++) { const s = ctx.map.spot(`slot.${i}`); if (s && s.tx === ctx.tx && (s.ty === ctx.ty || s.ty === ctx.ty + 1)) { n = i; break; } }
        if (n < 0) return false;
        if (ctx.stack && isFeed(game, ctx.stack.id)) return feedInto(ctx, `${h.bid}#store`, STORE_CAP, ctx.tx * TILE + 8, ctx.ty * TILE + 8);
        const a = core.animalsIn(h.bid)[n - 1];
        if (!a) { ctx.player.notify('An empty tray. Bram sells silk moths at High Pasture.'); return true; }
        petOrCard(a, ctx, ctx.tx * TILE + 8, ctx.ty * TILE + 4);
        return true;
      };
      // pasture counter fallback (no shops system)
      w.onInteract((ctx) => {
        if (game.systems.has('shops')) return false;
        const o = ctx.map.objectAt(ctx.tx, ctx.ty);
        if (!(o && o.state.shop === 'pasture') && !ctx.map.zonesAt(ctx.tx, ctx.ty).some((z) => z.id === 'shop.pasture')) return false;
        openMarket({ player: ctx.player.id }, { player: ctx.player.id });
        return true;
      }, 6);

      // the animal entity kind
      w.entityKinds.register({
        id: 'animal', netMove: 'authority',
        simulate: (e, dt, g) => simulateAnimal(g, core, e, dt),
        animate(e, dt) { e.animTime += dt; e.anim = String(e.data.act ?? 'idle'); },
        draw: (e, r, g) => drawAnimal(g, e, r),
        prompt(e, _g, player) {
          const a = core.animal(e.data.aid as string);
          if (!a) return null;
          const def = core.def(a.species);
          const tool = player.held ? game.content.items.find(player.held.id)?.tool?.kind : undefined;
          if (a.ready && tool && tool === def?.collect) return tool === 'pail' ? 'Milk' : 'Shear';
          if (player.held && player.held.id === def?.feed && !a.handFed) return 'Feed';
          return a.petted ? a.name : 'Pet';
        },
        onInteract(e, ctx) {
          const a = core.animal(e.data.aid as string);
          if (!a) return false;
          const under = ctx.map.objectAt(ctx.tx, ctx.ty);
          if (under?.type === 'ranch.product') return takeProduct(under, ctx);   // an egg under a sleepy hen
          if (ctx.stack && ctx.stack.id === core.def(a.species)?.feed && !a.handFed) return handFeed(a, ctx, e);
          petOrCard(a, ctx, e.x, e.y, e);
          return true;
        },
        onUse(e, ctx) {
          const a = core.animal(e.data.aid as string);
          const def = a ? core.def(a.species) : undefined;
          if (!a || !def) return false;
          const under = ctx.map.objectAt(ctx.tx, ctx.ty);
          if (under?.type === 'ranch.product' && !ctx.tool) return takeProduct(under, ctx);
          if (ctx.stack && ctx.stack.id === def.feed && !a.handFed) return handFeed(a, ctx, e);
          if (!ctx.tool || (ctx.tool !== 'pail' && ctx.tool !== 'shears')) return false;
          if (ctx.tool !== def.collect) { ctx.player.notify(def.collect === 'hand' ? `${a.name} gives nothing to that.` : `${a.name} needs the ${def.collect === 'pail' ? 'milk pail' : 'shears'}.`); return true; }
          const p = core.collect(ctx.player, a.id);
          if (!p) { ctx.player.notify(isGrown(a, def) ? `${a.name} has nothing for you yet.` : `${a.name} is too young.`); return true; }
          cheer(e);
          sfx(def.collect === 'pail' ? 'ranch.milk' : 'ranch.shear', e.x, e.y, e.mapId);
          fx(def.collect === 'pail' ? 'splash' : 'feathers', e.x, e.y - 8, e.mapId, 6);
          try { game.fx.itemFly(p.item, e.x, e.y - 10, ctx.player.id, { mapId: e.mapId }); } catch { /* no fx */ }
          if (p.quality > 0) fx('sparkle', e.x, e.y - 10, e.mapId, 6);
          return true;
        },
      });
      const handFeed = (a: AnimalRec, ctx: UseCtx, e: Entity): boolean => {
        core.store.update((d) => { d.animals[a.id]!.handFed = true; });
        ctx.player.consumeHeld(1);
        cheer(e);
        sfx('ranch.fill', e.x, e.y, e.mapId);
        fx('seeds', e.x, e.y - 4, e.mapId, 4);
        ctx.player.notify(`${a.name} eats from your hand.`, { icon: 'ui.icon.bond' });
        return true;
      };

      // world draw: products, koi, moths, hatches
      w.addDrawHook(ranchDrawHook(game, core), 6);
    }

    // trough key cache per map version (views run every frame)
    const keyCache = new WeakMap<IMap, { v: number; keys: Map<string, string> }>();
    const troughKeyCached = (map: IMap, o: WorldObject, water = false): string => {
      let c = keyCache.get(map);
      if (!c || c.v !== (map.version ?? 0)) { c = { v: map.version ?? 0, keys: new Map() }; keyCache.set(map, c); }
      const k = `${o.uid}${water ? 'w' : ''}`;
      let v = c.keys.get(k);
      if (!v) { v = core.troughKey(map, o, water); c.keys.set(k, v); }
      return v;
    };

    // ---------------------------------------------------------------- building hooks: hatches + the koi pond
    if (game.systems.has('building')) {
      const b = game.systems.get('building');
      b.setOccupied((bid) => core.occupied(bid));
      b.addHook({
        prompt(o, player, h) {
          if (!h || o.uid !== h.uid) return null;
          const t = player.target;
          if (h.kind === 'pond') return (core.s.floor[h.bid] ?? []).length ? 'Collect' : isFeed(game, player.held?.id) ? 'Feed' : core.animalsIn(h.bid).length ? 'Visit' : null;
          const ht = hatchTile(h);
          if ((h.kind === 'coop' || h.kind === 'barn') && ht && t && t.tx === ht.tx && t.ty === ht.ty) return core.hatchOpen(h.bid) ? 'Close hatch' : 'Open hatch';
          return null;
        },
        interact(o, ctx, h) {
          if (!h || o.uid !== h.uid) return false;
          if (h.kind === 'pond') return pondInteract(h, ctx);
          const ht = hatchTile(h);
          if ((h.kind === 'coop' || h.kind === 'barn') && ht && ctx.tx === ht.tx && ctx.ty === ht.ty) {
            const open = !core.hatchOpen(h.bid);
            core.setHatch(h.bid, open);
            sfx('door.open', ht.tx * TILE + 8, ht.ty * TILE + 12, ctx.map.id);
            ctx.player.notify(open ? (core.fairWeather() ? 'Hatch open. They will wander out to graze.' : 'Hatch open - but nobody wants to go out in this weather.') : 'Hatch closed.');
            return true;
          }
          return false;
        },
        use(o, ctx, h) {
          if (!h || o.uid !== h.uid || h.kind !== 'pond') return false;
          if (ctx.tool === 'fishing_rod') return pondAngle(o, h, ctx);
          return feedInto(ctx, `${h.bid}#store`, STORE_CAP, (h.tx + 2.5) * TILE, (h.ty + 2) * TILE);
        },
      });
    }
    /** A cast into your own koi pond (once a day): the fishing tables roll what lives in farm pond water (never
     *  junk, never your koi) through `fishing.rollCatch`. */
    const pondAngle = (o: WorldObject, h: HomeInfo, ctx: UseCtx): boolean => {
      const x = (h.tx + 2.5) * TILE, y = (h.ty + 2) * TILE;
      if (o.state.angled === game.clock.dayIndex) { ctx.player.notify('The koi have hidden under the lilies. Try again tomorrow.'); return true; }
      if (!game.systems.has('fishing')) return false;
      let got: { kind: string; id: string } | null = null;
      try { got = game.systems.get('fishing').rollCatch(ctx.player, ctx.map.id, h.tx, h.ty, { water: 'pond', noJunk: true } as never) as { kind: string; id: string }; } catch { got = null; }
      ctx.map.patchObject(o, { angled: game.clock.dayIndex });
      fx('ripple', x, y, ctx.map.id, 6);
      if (!got || got.kind !== 'fish' || !game.content.items.has(got.id)) { ctx.player.notify('Only ripples. The pond keeps its secrets today.'); return true; }
      ctx.player.give(got.id, 1, { source: 'koi_pond' });
      try { game.fx.itemFly(got.id, x, y, ctx.player.id, { mapId: ctx.map.id }); } catch { /* no fx */ }
      game.events.emit('skill:xp', { player: ctx.player.id, skill: 'fishing', amount: 4, source: 'koi_pond' });
      return true;
    };
    const pondInteract = (h: HomeInfo, ctx: UseCtx): boolean => {
      const x = (h.tx + 2.5) * TILE, y = (h.ty + 2) * TILE;
      if ((core.s.floor[h.bid] ?? []).length) {
        const got = core.takeFloor(ctx.player, h.bid, -1, -1);
        for (const g of got) { try { game.fx.itemFly(g.item, x, y, ctx.player.id, { mapId: ctx.map.id }); } catch { /* no fx */ } }
        sfx('animal.koi', x, y, ctx.map.id);
        fx('splash', x, y, ctx.map.id, 8);
        return true;
      }
      if (ctx.stack && isFeed(game, ctx.stack.id)) return feedInto(ctx, `${h.bid}#store`, STORE_CAP, x, y);
      const koi = core.animalsIn(h.bid);
      if (!koi.length) { ctx.player.notify('Clear water, no fish yet. Bram sells koi at High Pasture.'); return true; }
      const fresh = koi.filter((k) => core.pet(k.id));
      if (fresh.length) {
        fx('ripple', x, y, ctx.map.id, 6); fx('hearts', x, y - 10, ctx.map.id);
        sfx('animal.koi', x, y, ctx.map.id);
        ctx.player.notify(fresh.length === 1 ? `${fresh[0]!.name} rises to your shadow.` : `${fresh.length} koi rise to your shadow.`, { icon: 'ui.icon.bond' });
      } else openCardFor({ player: ctx.player.id, aid: koi[0]!.id }, { player: ctx.player.id });
      return true;
    };

    // ---------------------------------------------------------------- UI
    const ui = (game as Partial<Game>).ui;
    if (ui) {
      ui.register(cardScreen(game, core));
      ui.register(marketScreen(game, core));
      ui.hud.add({ id: 'ranch.tags', order: 3, visible: () => L.tags, draw: (f) => drawTags(game, core, f) });
    }
    if (game.systems.has('shops')) {
      try { game.systems.get('shops').registerService('pasture', marketTab(game, core) as never); } catch (e) { game.debug.log('ranching', 'service tab failed', e); }
    }

    // ---------------------------------------------------------------- farming: ducks keep pests off nearby paddies
    let pestUnsub: Unsub | null = null;
    if (game.systems.has('farming')) {
      try {
        const farming = game.systems.get('farming') as unknown as { addPestProtector?(fn: (m: string, x: number, y: number) => number): Unsub };
        pestUnsub = farming.addPestProtector?.((mapId, tx, ty) => {
          for (const a of core.animals()) {
            if (a.species !== 'duck' || !(a.out || a.outMin > 0 || a.last.grazed)) continue;
            const h = core.home(a.home);
            if (h?.front && h.map === mapId && Math.abs(h.front.tx - tx) + Math.abs(h.front.ty - ty) <= 14) return 1;
          }
          return 0;
        }) ?? null;
      } catch (e) { game.debug.log('ranching', 'pest protector failed', e); }
    }
    void pestUnsub;

    // ---------------------------------------------------------------- day + night (authority)
    game.events.onAuthority('time:tick', (e) => core.tick(e.minutes || 10, (aid) => L.byAid.has(aid)));
    game.events.onAuthority('day:end', () => { core.night(); }, -5);
    game.events.on('map:loaded', (e) => {
      if (!game.net.isAuthority) return;
      const bid = core.bidOfMap(e.mapId);
      if (bid) core.syncProducts(bid);
    });

    // ---------------------------------------------------------------- debug
    game.debug.command('ranch', 'ranch [list|buy <species> [n]|feed|pet|grow [n]|ready|hatch|night]', (args) => {
      const [cmd, x, y] = args;
      if (!cmd || cmd === 'list') return core.animals().map((a) => `${a.id} ${a.name} (${a.species}) home=${a.home} age=${a.age} aff=${a.affection}${a.ready ? ' READY' : ''}${a.out ? ' out' : ''}`).join('\n') || 'no animals';
      if (cmd === 'buy' && x) {
        const n = Math.max(1, Number(y) || 1);
        const def = core.def(x);
        if (!def || NOT_SOLD.has(def.id)) return 'unknown species';
        game.wallet.add(def.price * n, 'debug');
        for (let i = 0; i < n; i++) { try { core.buy(game.player, { species: x }); } catch (e) { return (e as Error).message; } }
        return `bought ${n} ${x}`;
      }
      if (cmd === 'feed') {
        for (const h of core.homes()) {
          const sp = core.animalsIn(h.bid)[0]?.species;
          const item = sp ? core.def(sp)!.feed : h.kind === 'barn' ? 'hay' : 'grain_mash';
          const n = Math.max(1, (h.interior && game.world.hasMap(h.interior) ? game.world.map(h.interior).objectsOf('feed_trough').length : 0) || 1);
          for (let i = 0; i < n; i++) core.fill(h.kind === 'pond' || h.kind === 'silkhouse' ? `${h.bid}#store` : `${h.bid}#${i}`, item, TROUGH_CAP, h.kind === 'pond' || h.kind === 'silkhouse' ? STORE_CAP : TROUGH_CAP);
        }
        return 'troughs filled';
      }
      if (cmd === 'pet') { for (const a of core.animals()) core.pet(a.id); return 'all petted'; }
      if (cmd === 'grow') { const n = Number(x) || 7; core.store.update((d) => { for (const a of Object.values(d.animals)) a.age += n; }); return `aged ${n} days`; }
      if (cmd === 'love') { core.store.update((d) => { for (const a of Object.values(d.animals)) a.affection = Number(x) || 1000; }); return 'affection set'; }
      if (cmd === 'ready') {
        core.store.update((d) => { for (const a of Object.values(d.animals)) { const def = core.def(a.species); if (def && (def.collect === 'pail' || def.collect === 'shears')) a.ready = { item: def.product, quality: 1 }; else a.since = 99; } });
        return 'tool animals ready (others lay tonight)';
      }
      if (cmd === 'hatch') { for (const h of core.homes()) if (h.kind === 'coop' || h.kind === 'barn') core.setHatch(h.bid, x !== 'close'); return 'hatches toggled'; }
      if (cmd === 'out') { core.store.update((d) => { for (const a of Object.values(d.animals)) if (WALKERS.has(a.species) && core.def(a.species)?.grazes) a.out = x !== 'in'; }); return 'moved'; }
      if (cmd === 'night') return JSON.stringify(core.night());
      return 'usage: ranch list|buy <sp> [n]|feed|pet|grow [n]|love [n]|ready|hatch [close]|out [in]|night';
    });

    const api: RanchingApi = {
      animals: () => core.animals(),
      animal: (id) => core.animal(id),
      animalsIn: (bid) => core.animalsIn(bid),
      feedIn: (bid, item) => { const h = core.home(bid); return h ? core.feedAvailable(h, item) : 0; },
      hatchOpen: (bid) => core.hatchOpen(bid),
      openCard: (aid) => { if ((game as Partial<Game>).ui) void game.ui.open(CARD, { aid }); },
      core,
    };
    void ActionError; void DUSK; void CURFEW;
    return api;
  },

  simulate(dt, game) {
    const L = locals.get(game);
    if (!L || !(game as Partial<Game>).world) return;
    L.acc += dt;
    if (L.acc < 0.25) return;
    L.acc = 0;
    try { reconcile(game, L.core, L.byAid); } catch (e) { game.debug.log('ranching', 'reconcile failed', e); }
  },

  update(_dt, game) {
    const L = locals.get(game);
    if (!L || !(game as Partial<Game>).world) return;
    let e;
    try { e = game.player?.entity; } catch { e = undefined; }
    L.tags = !!e && game.world.current.entities.some((x) => x.kind === 'animal' && Math.hypot(x.x - e!.x, x.y - e!.y) < 44);
  },
});

/** Name tags over animals close to the local player (UI space). */
function drawTags(game: Game, core: RanchCore, f: import('@/core/ui').UiFrame): void {
  let me;
  try { me = game.player.entity; } catch { return; }
  if (!me) return;
  for (const e of game.world.current.entities) {
    if (e.kind !== 'animal') continue;
    const d = Math.hypot(e.x - me.x, e.y - me.y);
    if (d > 44) continue;
    const a = core.animal(e.data.aid as string);
    if (!a) continue;
    let p;
    try { p = game.renderer.worldToUi(e.x, e.y - (a.species === 'shaggy_cow' || a.species === 'goat' ? 26 : 18)); } catch { return; }
    const alpha = Math.max(0, Math.min(1, (44 - d) / 14));
    const label = a.petted ? `${a.name} {c:vermilion.1}♥{/c}` : a.name;
    const tw = f.measure(label, { font: 'small' }).w;
    f.draw.rect(Math.round(p.x - tw / 2 - 3), Math.round(p.y - 9), tw + 6, 9, [0.08, 0.07, 0.12, 0.5 * alpha]);
    f.text(label, Math.round(p.x), Math.round(p.y - 8), { font: 'small', color: 'paper.4', align: 'center', alpha });
  }
}
