/**
 * System `crafting`: machines (behaviours `machine` + `compost`), recipes (per-player known list, unlocks), the
 * station crafting screen and the menu's "Craft" tab. See README.md.
 */
import type { CraftingApi } from '@/core/apis';
import { defineSystem, type Game } from '@/core/game';
import { ActionError } from '@/core/net';
import type { IPlayer } from '@/core/player';
import type { ItemStack, Json, PlayerId, Quality } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import type { WorldObject } from '@/core/world';
import { acceptsItem, basePrice, itemName, stackPrice } from './logic';
import { loadMachine, machineDefOf, makeMachineBehavior, phaseOf } from './machines';
import {
  findStation, isDefault, pid, recipeName, registerCraftAction, scrollRecipe, tileDist, playerTile, unlockCondition,
  STATION_REACH, type CraftingState,
} from './recipes';
import { CraftView, pickerScreen, type PickerArgs } from './ui';

declare module '@/core/apis' {
  interface CraftingApi {
    /** (authority) Open a station's crafting screen on a (possibly remote) player's client. */
    openStationFor(player: IPlayer | PlayerId, station: string, uid?: number): void;
    /** Recipe ids this player has learned (defaults excluded). */
    learned(player: IPlayer | PlayerId): string[];
    /** Times a recipe was made by a player. */
    timesMade(player: IPlayer | PlayerId, recipe: string): number;
    /** Display name with flavour ("Pickled Cabbage") and base sell price (flavoured: source × mult + add) / with quality. */
    itemName(stack: { id: string; meta?: Record<string, Json> }): string;
    basePrice(stack: { id: string; meta?: Record<string, Json> }): number;
    stackPrice(stack: { id: string; quality?: Quality; meta?: Record<string, Json> }): number;
    /** idle / working / done for a machine object (pure function of state + clock). */
    machinePhase(obj: WorldObject): 'idle' | 'working' | 'done';
    /** (authority) Re-check every recipe unlock for a player (or all players). */
    checkUnlocks(player?: IPlayer | PlayerId): void;
    /** (authority) Learn several recipes WITHOUT per-recipe toasts; returns the ids newly learned (the caller shows
     *  one summary, e.g. the skills level-up). */
    learnQuiet(player: IPlayer | PlayerId, recipes: readonly string[]): string[];
  }
}

/** Games whose menu already has the Craft tab (UI registration bookkeeping, not gameplay state). */
const TABBED = new WeakSet<Game>();
/** Games whose players service already has our machine use-check. */
const CHECKED = new WeakSet<Game>();

/** Menu tab shape (MenuApi.registerTab) - only used when the menu system exists. */
interface MenuLike { registerTab(t: { id: string; title: string; icon: string; order: number; draw(f: UiFrame, area: { x: number; y: number; w: number; h: number }): void; onOpen?(): void }): void }

export default defineSystem<CraftingApi>({
  id: 'crafting',
  init(game) {
    const store = game.state.perPlayer<CraftingState>('crafting', () => ({ known: {}, made: {} }), { version: 1 });
    const recipes = () => game.content.recipes;
    const playerOf = (p: IPlayer | PlayerId): IPlayer | undefined => (typeof p === 'string' ? game.players?.get(p) : p);

    const knows = (p: IPlayer | PlayerId, id: string): boolean => {
      const r = recipes().find(id);
      if (!r) return false;
      if (isDefault(r)) return true;
      try { return store.of(pid(p)).value.known[id] === true; } catch { return false; }
    };

    const learn = (p: IPlayer | PlayerId, id: string, quiet = false): boolean => {
      const r = recipes().find(id);
      if (!r || knows(p, id)) return false;
      store.of(pid(p)).update((d) => { d.known[id] = true; });
      const pl = playerOf(p);
      if (pl && !quiet) pl.notify(`New recipe learned: ${recipeName(game, r)}!`, { kind: 'good', icon: `item.${r.output.id}` });
      return true;
    };

    const skillLevel = (p: IPlayer, skill: string): number => {
      if (game.systems.has('skills')) { try { return game.systems.get('skills').level(p, skill); } catch { /* fall through */ } }
      return game.conditions.test({ skill: { id: skill, min: 1 } }, p) ? 1 : 0;
    };

    /** One toast for a batch of recipes learned together (a level-up teaches up to five at once). */
    const summary = (p: IPlayer, ids: readonly string[]): void => {
      if (!ids.length) return;
      const names = ids.map((id) => { const r = recipes().find(id); return r ? recipeName(game, r) : id; });
      const first = recipes().find(ids[0]!);
      const text = ids.length === 1 ? `New recipe learned: ${names[0]}!`
        : `${ids.length} new recipes: ${names.slice(0, 3).join(', ')}${ids.length > 3 ? ` and ${ids.length - 3} more` : ''}.`;
      p.notify(text, { kind: 'good', ...(first ? { icon: `item.${first.output.id}` } : {}) });
    };
    const checkFor = (p: IPlayer): void => {
      const got: string[] = [];
      for (const r of recipes().all()) {
        if (knows(p, r.id)) continue;
        const c = unlockCondition(r);
        if (c && game.conditions.test(c, p) && learn(p, r.id, true)) got.push(r.id);
      }
      // SkillDef.levels[].recipes: learned when the level is reached.
      for (const s of game.content.skills.all()) {
        const withRecipes = s.levels.filter((l) => l.recipes?.length);
        if (!withRecipes.length) continue;
        const lvl = skillLevel(p, s.id);
        for (const l of withRecipes) if (l.level <= lvl) for (const id of l.recipes!) if (learn(p, id, true)) got.push(id);
      }
      summary(p, got);
    };
    const checkUnlocks = (p?: IPlayer | PlayerId): void => {
      if (!game.net.isAuthority) return;
      const list = p ? [playerOf(p)].filter(Boolean) as IPlayer[] : game.players?.all() ?? [];
      for (const pl of list) { try { checkFor(pl); } catch (e) { game.debug.log('crafting', 'unlock check failed', e); } }
    };

    // ---------------------------------------------------------------- actions + signals
    const craft = registerCraftAction(game, store, (p, r) => knows(p, r));

    const load = game.net.action<{ map: string; uid: number; slot: number }, { ok: boolean }>('crafting.load', (ctx, a) => {
      const p = ctx.player;
      const map = game.world.map(p.entity.mapId || p.mapId);
      if (map.id !== a?.map) throw new ActionError('That is too far away.', 'reach');
      const o = map.object(Number(a.uid));
      if (!o || !machineDefOf(game, o)) throw new ActionError('That machine is gone.', 'bad_args');
      const { tx, ty } = playerTile(p);
      if (game.world && p.entity && tileDist(game, o, tx, ty) > STATION_REACH) throw new ActionError('That is too far away.', 'reach');
      const r = loadMachine(game, map, o, p, Math.floor(Number(a.slot)));
      if (!r.ok) throw new ActionError(r.msg ?? 'That does not fit.', 'refused');
      return { ok: true };
    });

    const sendPicker = game.net.signal<PickerArgs & { player: PlayerId }>('crafting.picker', (msg) => {
      if (msg.player !== game.net.localId || !game.ui) return;
      void game.ui.open('crafting.picker', msg);
    });
    const sendOpen = game.net.signal<{ player: PlayerId; station: string; uid?: number }>('crafting.open', (msg) => {
      if (msg.player !== game.net.localId) return;
      openStation(msg.station, msg.uid);
    });

    // ---------------------------------------------------------------- world
    if (game.world) {
      const hooks = {
        openPicker(player: IPlayer, map: string, uid: number, options: { slot: number; stack: ItemStack }[]) {
          const o = game.world.map(map).object(uid);
          const name = o ? machineDefOf(game, o)?.name ?? 'machine' : 'machine';
          sendPicker({ player: player.id, map, uid, title: `Put what in the ${name}?`, options }, { player: player.id });
        },
      };
      game.world.behaviors.register(makeMachineBehavior('machine', hooks));
      game.world.behaviors.register(makeMachineBehavior('compost', hooks));
      // Fallback for station objects whose behaviour is not registered (world-basics owns 'station'): open the screen.
      game.world.onInteract((ctx) => {
        const o = ctx.object;
        const station = o ? game.world.objectDef(o.type).props?.station : undefined;
        if (!o || typeof station !== 'string') return false;
        sendOpen({ player: ctx.player.id, station, uid: o.uid }, { player: ctx.player.id });
        return true;
      }, -50);
      // Recipe scrolls: using one teaches the recipe.
      game.world.onItem((def) => !!scrollRecipe(game, def), (ctx) => {
        const id = scrollRecipe(game, ctx.item ?? undefined);
        if (!id) return false;
        if (knows(ctx.player, id)) { ctx.player.notify('You already know this recipe.'); return true; }
        learn(ctx.player, id);
        ctx.player.consumeHeld(1);
        return true;
      }, 20);
      // Authority: ready flags on the overnight jump (ticks resume at 06:10 otherwise).
      game.events.onAuthority('day:start', () => {
        for (const m of game.world.loaded()) {
          for (const b of ['machine', 'compost']) {
            for (const o of m.objectsOf(b)) game.world.behaviors.get(b)?.onTick?.(o, game, game.clock.minutes);
          }
        }
      });
    }

    // ---------------------------------------------------------------- unlock triggers (authority)
    game.events.onAuthority('skill:xp', (e) => checkUnlocks(e.player), -100);
    game.events.onAuthority('npc:hearts', (e) => checkUnlocks(e.player), -100);
    game.events.onAuthority('flag:set', () => checkUnlocks(), -100);
    game.events.onAuthority('quest:completed', () => checkUnlocks(), -100);
    game.events.onAuthority('day:start', () => checkUnlocks(), -100);
    game.events.onAuthority('player:join', (e) => checkUnlocks(e.player), -100);
    game.events.onAuthority('item:bought', (e) => {
      const id = scrollRecipe(game, game.content.items.find(e.item));
      const p = playerOf(e.player);
      if (!id || !p) return;
      if (learn(p, id)) p.take(e.item, 1);
    }, -100);
    // Local fanfare when the local player learns something.
    store.onChange((who, value, paths) => {
      if (who !== game.net.localId) return;
      if (paths.some((pth) => pth[0] === 'known' && pth.length === 2 && value.known[String(pth[1])])) game.audio?.sfx('recipe.new', { local: true, volume: 0.8 });
    });

    // ---------------------------------------------------------------- UI
    const made = (r: string): number => { try { return store.local.value.made[r] ?? 0; } catch { return 0; } };
    const view = new CraftView({ game, craft, knows: (r) => knows(game.net.localId, r), made });
    const handView = new CraftView({ game, craft, knows: (r) => knows(game.net.localId, r), made });
    function openStation(station: string, uid?: number): void {
      if (!game.ui) return;
      if (uid === undefined && station !== 'hand' && game.world) {
        try { uid = findStation(game, game.player, station)?.uid; } catch { /* no player yet */ }
      }
      void game.ui.open('crafting', { station, uid });
    }
    if (game.ui) {
      game.ui.register({
        id: 'crafting', pause: true,
        onOpen(a: { station?: string; uid?: number } | undefined) { view.open(a?.station ?? 'hand', a?.uid); game.audio?.sfx('ui.open', { local: true }); },
        draw(f) {
          const w = Math.min(f.safe.w, 440), h = Math.min(f.safe.h, 236);
          view.draw(f, { x: Math.round(f.safe.x + (f.safe.w - w) / 2), y: Math.round(f.safe.y + (f.safe.h - h) / 2), w, h });
        },
      });
      game.ui.register(pickerScreen(game, load));
    }

    // ---------------------------------------------------------------- debug
    game.debug.command('learn', 'learn <recipe|all> - learn recipes (local player)', (args) => {
      const ids = args[0] === 'all' || !args[0] ? recipes().ids() : args;
      let n = 0;
      for (const id of ids) if (learn(game.player, id, ids.length > 1)) n++;
      return `learned ${n}`;
    });
    game.debug.command('station', 'station <workbench|kitchen|tea_table|campfire|hand> - open a crafting screen', (args) => { openStation(args[0] ?? 'hand'); return 'ok'; });

    const api: CraftingApi = {
      knows, learn: (p, r) => { learn(p, r); }, openStation: (s) => openStation(s),
      learnQuiet: (p, ids) => ids.filter((id) => learn(p, id, true)),
      openStationFor: (p, station, uid) => sendOpen({ player: pid(p), station, uid }, { player: pid(p) }),
      learned: (p) => { try { return Object.keys(store.of(pid(p)).value.known); } catch { return []; } },
      timesMade: (p, r) => { try { return store.of(pid(p)).value.made[r] ?? 0; } catch { return 0; } },
      itemName: (s) => itemName(game.content.items, s),
      basePrice: (s) => basePrice(game.content.items, s),
      stackPrice: (s) => stackPrice(game.content.items, s),
      machinePhase: (o) => phaseOf(game, o),
      checkUnlocks,
    };
    (api as CraftingApi & { _handView: CraftView })._handView = handView;
    return api;
  },
  start(game) {
    if (game.net.isAuthority) game.systems.get('crafting').checkUnlocks();
    // Use with a held item a machine takes = load it (marker / Use button, and no "Eat?" for food on a machine).
    if (!CHECKED.has(game) && game.systems.has('players')) {
      try {
        const pl = game.systems.get('players') as unknown as { registerUseCheck?(fn: (q: { object: WorldObject | null; held: { id: string } | null }) => boolean | null): unknown };
        pl.registerUseCheck?.((q) => {
          if (!q.object || !q.held) return null;
          const md = machineDefOf(game, q.object);
          if (!md) return null;
          return phaseOf(game, q.object) === 'idle' ? acceptsItem(md, game.content.items, q.held.id) || null : true;
        });
        CHECKED.add(game);
      } catch (e) { game.debug.log('crafting', 'use check failed', e); }
    }
    // Hand-craft tab in the pause menu (if the menu system exists).
    if (game.systems.has('menu') && !TABBED.has(game)) {
      const hv = (game.systems.get('crafting') as CraftingApi & { _handView: CraftView })._handView;
      try {
        (game.systems.get('menu') as unknown as MenuLike).registerTab({
          id: 'craft', title: 'Craft', icon: 'ui.icon.craft', order: 40,
          onOpen: () => hv.open('hand'),
          draw: (f, area) => hv.draw(f, area, false),
        });
        TABBED.add(game);
      } catch (e) { game.debug.log('crafting', 'menu tab failed', e); }
    }
  },
});

