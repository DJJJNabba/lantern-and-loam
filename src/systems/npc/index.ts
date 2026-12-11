/**
 * npc — villagers: daily schedules simulated as agents on every map, talk, gifts, per-player friendship, courtship
 * hooks, the Social page. Implements `NpcApi` (src/core/apis.ts) plus the extras declared below. See README.md.
 */
import { defineSystem, type Game } from '@/core/game';
import type { NpcApi } from '@/core/apis';
import type { IPlayer } from '@/core/player';
import type { NpcDef, ScheduleStop } from '@/core/schema';
import type { PlayerId } from '@/core/types';
import { TILE } from '@/core/types';
import { Villagers } from './agents';
import { animateNpc } from './anims';
import { Bonds, pid, type MilestoneEvent } from './bonds';
import { registerDebug } from './debug';
import { syncProps } from './props';
import { Overlay } from './overlay';
import { SocialPage } from './social';
import { Talk, voiceSfx } from './talk';
import { isGiftable } from './tastes';
import { OFFSTAGE, type FriendStore, type NpcShared, type Status, type Taste } from './types';

export type { MilestoneEvent } from './bonds';
export type { Status, Taste } from './types';

declare module '@/core/apis' {
  interface NpcApi {
    /**
     * (authority) Replace a villager's plan for TODAY (festivals, cutscenes). `null` removes the override.
     * `sticky` keeps it every day until removed (dev schedules).
     */
    overrideSchedule(npc: string, stops: ScheduleStop[] | null, opts?: { sticky?: boolean }): void;
    /** Heart milestones (2/4/6/8/10, first time per player) and courtship status changes. Authority only. */
    onMilestone(fn: (e: MilestoneEvent) => void): () => void;
    /** (authority) Courtship status: 'courting' (bouquet) / 'partner' (keepsake) / null = back to friendship. */
    setStatus(player: IPlayer | PlayerId, npc: string, status: 'courting' | 'partner' | null): void;
    /** Gift tastes this player has discovered for a villager (item id -> taste). */
    discovered(player: IPlayer | PlayerId, npc: string): Readonly<Record<string, Taste>>;
    /** Today's plan id and ordered stops. */
    planOf(npc: string): { plan: string; stops: readonly ScheduleStop[] } | null;
    /** Talk to a villager as the local player (action `npc.talk`; reach-checked). */
    talk(npc: string): Promise<unknown>;
    /** Open the Social page (menu tab if the menu system exists, else the `npc.social` screen). */
    openSocial(): void;
    /** Voice blip id for a villager's dialogue (`ui.say` voice): the audio table (soundscape families) by archetype,
     *  with a sensible default for unknown ids. */
    voiceOf(npc: string): string;
    /**
     * Interact hook (festivals, scenes): runs before the npc system's own interact order on the AUTHORITY; return
     * true when handled. `prompt` (every client) may return the prompt label, or null to fall through.
     * Returns an unregister function. Hooks run in registration order; the first that handles wins.
     */
    addInteractHook(h: NpcInteractHook): () => void;
    /** (authority) A gift this predicate approves does not count toward the 2-per-week limit (still 1 per day). */
    addGiftExemption(fn: (player: IPlayer, npc: string) => boolean): () => void;
  }
}

export interface NpcInteractHook {
  interact?(player: IPlayer, npc: string, stack: { id: string } | null, entity: import('@/core/world').Entity): boolean;
  prompt?(player: IPlayer, npc: string, entity: import('@/core/world').Entity): string | null;
}

interface Ctx { v: Villagers; bonds: Bonds; talk: Talk; social: SocialPage; shared: { value: Readonly<NpcShared> }; tab: boolean; useCheck?: boolean }
const ctxs = new WeakMap<Game, Ctx>();

export default defineSystem<NpcApi>({
  id: 'npc',
  init(game) {
    const shared = game.state.shared<NpcShared>('npc', () => ({ day: -1, agents: {}, overrides: {} }), { version: 1 });
    const friends = game.state.perPlayer<FriendStore>('npc.friends', () => ({ npcs: {} }), { version: 1 });
    const defs = (): readonly NpcDef[] => game.content.npcs.all();
    const def = (id: string): NpcDef | undefined => game.content.npcs.find(id);
    const v = new Villagers(game, shared, defs);
    v.afterPlan = () => { syncProps(game, (id) => shared.value.agents[id]?.stops); };
    let talk: Talk | null = null;
    const bonds = new Bonds(game, friends, def, (player, npc, hearts) => talk?.fx({ npc, kind: 'knot', hearts }, { player }));
    talk = new Talk(game, v, bonds);
    const social = new SocialPage(game, {
      defs,
      friend: (id) => { try { return friends.local.value.npcs[id]; } catch { return undefined; } },
      shared: () => shared.value,
    });
    const ctx: Ctx = { v, bonds, talk, social, shared, tab: false };
    ctxs.set(game, ctx);

    // ---- interact hooks (festivals: host menus and festival lines)
    const hooks: NpcInteractHook[] = [];
    const hooked = (fn: (h: NpcInteractHook) => unknown): unknown => {
      for (const h of hooks) { try { const r = fn(h); if (r) return r; } catch (err) { game.debug.log('npc', 'interact hook threw', err); } }
      return null;
    };

    // ---- entity kind
    game.world?.entityKinds.register({
      id: 'npc',
      netMove: 'authority',
      animate: animateNpc,
      onInteract: (e, c) => (hooked((h) => h.interact?.(c.player, String(e.data.npc), c.stack ?? null, e)) as boolean | null) || talk!.interact(c.player, String(e.data.npc), c.stack),
      // Use with a held (non-tool) item = offer it: quest hand-over > gift > shop/talk (never "Eat?" at a villager).
      onUse: (e, c) => (c.stack && !c.tool ? talk!.interact(c.player, String(e.data.npc), c.stack) : false),
      prompt: (e, g, player) => {
        const hp = hooked((h) => h.prompt?.(player, String(e.data.npc), e));
        if (typeof hp === 'string') return hp;
        let held = null;
        try { held = player.held; } catch { held = null; }
        const npc = String(e.data.npc);
        if (held && g.systems.has('quests')) { try { if (g.systems.get('quests').wantsItem?.(npc, held.id)) return 'Hand over'; } catch { /* optional */ } }
        if (g.systems.has('shops')) { try { if (g.systems.get('shops').offerFor(npc)) return 'Shop'; } catch { /* optional */ } }
        return held && isGiftable(g.content.items.find(held.id)) ? 'Give' : 'Talk';
      },
    });

    // ---- conditions
    game.conditions.resolver('hearts', (p, npc) => bonds.hearts(p, npc));
    game.conditions.register('npc.status', (args, p) => {
      const a = (args ?? {}) as { npc?: string; status?: Status | Status[] };
      const st = bonds.status(p, String(a.npc));
      return Array.isArray(a.status) ? a.status.includes(st) : st === a.status;
    });
    game.conditions.register('npc.met', (args, p) => !!bonds.get(p, String((args as { npc?: string })?.npc))?.met);

    // ---- day cycle (authority)
    game.events.onAuthority('day:start', () => { if (game.world) v.planDay(); });
    // a prop that could not stand at day start (someone on the pitch) tries again every game hour
    game.events.onAuthority('time:hour', () => { if (game.world) syncProps(game, (id) => shared.value.agents[id]?.stops); });
    game.events.onAuthority('day:end', (e) => {
      const idx = game.clock.dayIndex;
      void e;
      bonds.dayEnd(idx);
    });
    // co-op: a player who leaves mid-conversation must not keep villagers "busy" (frozen) for the 90 s talk timeout
    game.events.onAuthority('player:leave', (e) => {
      for (const d of game.content.npcs.all()) if (v.talkingWith(d.id) === e.player) v.setTalking(d.id, null);
    });

    // ---- UI
    const overlay = new Overlay(game, (id) => v.entityOf(id), (id) => def(id)?.name ?? id);
    talk.onFx = (p) => overlay.push(p);
    if (game.ui) {
      game.ui.hud.add({ id: 'npc.overlay', order: 5, visible: () => !!game.world && !!game.renderer, draw: (f) => overlay.draw(f) });
      game.ui.register({
        id: 'npc.social',
        draw(f) {
          const s = f.safe;
          const r = { x: s.x + 4, y: s.y + 4, w: s.w - 8, h: s.h - 8 };
          f.panel(r, 'panel');
          f.text('{b}Villagers{/b}', r.x + 10, r.y + 6, { font: 'title' });
          f.closeButton?.();
          social.draw(f, { x: r.x + 8, y: r.y + 26, w: r.w - 16, h: r.h - 34 });
        },
      });
    }

    const openSocial = (): void => {
      if (game.systems.has('menu')) { try { game.systems.get('menu').open('social'); return; } catch { /* fall back */ } }
      void game.ui?.open('npc.social');
    };
    const override = (npc: string, stops: ScheduleStop[] | null, sticky: boolean): void => {
      if (!game.net.isAuthority) throw new Error('[npc] overrideSchedule is authority-only');
      shared.update((d) => {
        if (stops) d.overrides[npc] = { day: sticky ? -1 : game.clock.dayIndex, stops: stops.map((s) => ({ ...s })) };
        else delete d.overrides[npc];
      });
      if (!game.world) return;
      if (shared.value.day !== game.clock.dayIndex) v.planDay();
      else v.replan(npc);
    };
    registerDebug(game, v, bonds, talk, override, openSocial);

    const api: NpcApi = {
      hearts: (p, npc) => bonds.hearts(p, npc),
      addFriendship: (p, npc, points, reason) => {
        if (!def(npc)) return;
        bonds.edit(p, npc, (f) => { f.met = true; });
        bonds.add(p, npc, points, reason);
      },
      status: (p, npc) => bonds.status(p, npc),
      entity: (npc) => v.entityOf(npc),
      whereIs: (npc) => {
        const a = shared.value.agents[npc];
        if (!a || a.map === OFFSTAGE) return null;
        const spot = a.arrived ? a.stops[a.stop]?.spot : undefined;
        return { map: a.map, tx: a.tx, ty: a.ty, ...(spot ? { spot } : {}) };
      },
      isAt: (npc, map, spot) => {
        const a = shared.value.agents[npc];
        if (!a || a.map !== map) return false;
        if (a.arrived && a.stops[a.stop]?.spot === spot && a.stops[a.stop]?.map === map) return true;
        // Indoors the whole room counts (fix-town, QT-S4): a keeper anywhere in their shop - at the stove, on the inn's
        // stage, at the workbench - is minding the counter. Not while asleep.
        if (map.startsWith('int.') && a.doing !== 'sleep' && (a.arrived || a.stop >= 0)) return true;
        const m = game.world?.loaded().find((x) => x.id === map);
        const s = m?.spot(spot);
        if (!s) return false;
        const e = v.entityOf(npc);
        const x = e ? e.x / TILE : a.tx, y = e ? e.y / TILE : a.ty;
        return Math.abs(x - s.tx) <= 3 && Math.abs(y - s.ty) <= 3;
      },
      hold: (npc, reason) => v.hold(npc, reason),
      release: (npc, reason) => v.release(npc, reason),
      overrideSchedule: (npc, stops, opts) => override(npc, stops, !!opts?.sticky),
      onMilestone: (fn) => bonds.onMilestone(fn),
      setStatus: (p, npc, status) => bonds.setStatus(p, npc, status),
      discovered: (p, npc) => bonds.get(pid(p), npc)?.tastes ?? {},
      planOf: (npc) => { const a = shared.value.agents[npc]; return a ? { plan: a.plan, stops: a.stops } : null; },
      talk: (npc) => talk!.talkAction({ npc }),
      openSocial,
      voiceOf: (npc) => voiceSfx(def(npc)),
      addGiftExemption: (fn) => { talk!.giftExemptions.push(fn); return () => { const i = talk!.giftExemptions.indexOf(fn); if (i >= 0) talk!.giftExemptions.splice(i, 1); }; },
      addInteractHook: (h) => { hooks.push(h); return () => { const i = hooks.indexOf(h); if (i >= 0) hooks.splice(i, 1); }; },
    };
    return api;
  },
  start(game) {
    const c = ctxs.get(game);
    if (!c) return;
    if (!c.tab && game.systems.has('menu')) {
      try {
        game.systems.get('menu').registerTab({ id: 'social', title: 'Social', icon: 'ui.icon.social', order: 40, draw: (f, area) => c.social.draw(f, area) });
        c.tab = true;
      } catch (err) { game.debug.log('npc', 'menu tab registration failed', err); }
    }
    // Use with food held on a villager offers it (players' marker / Use button "can act"; the controller should ask
    // "Eat?" only when no check claims the target - see the players README `registerUseCheck`).
    if (!c.useCheck && game.systems.has('players')) {
      try {
        const pl = game.systems.get('players') as unknown as { registerUseCheck?(fn: (q: { entity: { kind: string } | null; held: unknown; tool: unknown }) => boolean | null): unknown };
        pl.registerUseCheck?.((q) => (q.entity?.kind === 'npc' && q.held && !q.tool ? true : null));
        c.useCheck = true;
      } catch (err) { game.debug.log('npc', 'use check failed', err); }
    }
    if (!game.world) return;
    c.v.reset();
    if (game.net.isAuthority) {
      c.v.sweep();
      if (c.shared.value.day !== game.clock.dayIndex) c.v.planDay();
      else syncProps(game, (id) => c.shared.value.agents[id]?.stops);
    }
  },
  simulate(dt, game) {
    const c = ctxs.get(game);
    if (!c || !game.world) return;
    c.v.step(dt);
  },
});
