/**
 * festivals — the festival framework (day flow, activities, decor, crowd, talk hook, HUD) and the festival modules
 * found under ./<season>/<festivalId>/index.ts. See README.md.
 */
import { defineSystem, type Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import type { FestivalDef } from '@/core/schema';
import type { PlayerId } from '@/core/types';
import { Festivals, safeMap } from './core/festivals';
import { registerProps } from './core/props';
import type { ActiveFestival } from './core/store';
import { festivalLine, installNpcHook } from './core/talk';
import type { BoardRow, FestivalCtx, FestivalModule } from './core/types';
import { FestivalUi } from './core/ui';
import { drawStrings } from './core/world-draw';

export type { ActivityDef, BoardRow, FestivalCtx, FestivalModule, Minigame, PlayView } from './core/types';

export interface FestivalsApi {
  register(m: FestivalModule): void;
  active(): Readonly<ActiveFestival> | null;
  today(): FestivalDef | null;
  isOpen(id?: string): boolean;
  board(festival: string, activity: string): BoardRow[];
  /** Local player joins an activity of the open festival. */
  join(activity: string): Promise<unknown>;
  /** Local: open the host menu for a villager ('' = festival guide). */
  openHost(npc: string): void;
  /** (authority) Force the festival open now / close it (debug, tests). */
  open(id: string): void;
  close(): void;
  /** (authority) A context for module listeners (null if that festival is not active). */
  ctx(id: string): FestivalCtx | null;
  /** Festival topic pages a villager would say to this player (for an npc-side hook). */
  talkLines(player: IPlayer | PlayerId, npc: string): string[] | null;
  modules(): FestivalModule[];
}

declare module '@/core/game' { interface SystemApis { festivals: FestivalsApi } }

const found = import.meta.glob('./{spring,summer,autumn,winter}/*/index.ts', { eager: true }) as Record<string, { default?: FestivalModule | FestivalModule[] }>;

interface Local { fest: Festivals; ui: FestivalUi | null; was: string | null }
const locals = new WeakMap<Game, Local>();

export default defineSystem<FestivalsApi>({
  id: 'festivals',
  deps: ['npc', 'shops', 'quests', 'day', 'cutscenes', 'players'],
  init(game) {
    const fest = new Festivals(game);
    for (const [path, mod] of Object.entries(found)) {
      const list = Array.isArray(mod.default) ? mod.default : mod.default ? [mod.default] : [];
      for (const m of list) { if (m?.id) fest.register(m); else game.debug.log('festivals', `no module in ${path}`); }
    }
    registerProps(game, fest);
    // "What to bring" letters (runtime MailDefs, every client).
    for (const m of fest.modules.values()) {
      const def = fest.def(m.id);
      if (!def || !m.notice || game.content.mail.has(`festival_notice_${m.id}`)) continue;
      game.content.mail.define({
        id: `festival_notice_${m.id}`, from: m.host, subject: `${def.name} in two days`,
        body: `${def.name}, ${def.season} ${def.day}, ${game.clock.format(def.hours[0])} to ${game.clock.format(def.hours[1])}.\n\n${m.notice}`,
      });
    }
    for (const m of fest.modules.values()) { try { m.init?.(game); } catch (e) { game.debug.log('festivals', `init ${m.id} failed`, e); } }

    game.conditions.register('festival', (args) => (typeof args === 'string' ? fest.isOpen(args) : fest.isOpen()));
    game.events.onAuthority('day:start', () => fest.morning());
    game.events.onAuthority('time:tick', (e) => { fest.check(); fest.tick(e.minutes); });
    game.events.onAuthority('player:leave', (e) => {
      const a = fest.active;
      if (a) for (const aid of Object.keys(a.runs)) fest.finishRun(e.player, aid, false);
    });
    // Every other shop is shut while the festival is open ("Gone to the festival").
    if (game.systems.has('shops')) {
      try {
        game.systems.get('shops').registerOverride((def) => {
          const a = fest.active;
          if (!a || a.phase === 'setup' || def.id.startsWith('festival_')) return null;
          const fd = fest.def(a.id);
          return { open: false, greet: [`Gone to ${fd?.name ?? 'the festival'}! Back tomorrow.`] };
        });
      } catch (e) { game.debug.log('festivals', 'shop override failed', e); }
    }
    const ui = game.ui ? new FestivalUi(game, fest) : null;
    locals.set(game, { fest, ui, was: null });
    registerDebug(game, fest);

    const api: FestivalsApi = {
      register: (m) => fest.register(m),
      active: () => fest.active,
      today: () => fest.today() ?? null,
      isOpen: (id) => fest.isOpen(id),
      board: (f, a) => fest.board(f, a),
      join: (activity) => fest.joinAction({ activity }),
      openHost: (npc) => { if (ui) ui.openHost(npc, !npc); },
      open: (id) => openNow(game, fest, id),
      close: () => fest.end(),
      ctx: (id) => { const a = fest.active; const d = fest.def(id); return a && d && a.id === id ? fest.ctx(d) : null; },
      talkLines: (p, npc) => {
        const pid = typeof p === 'string' ? p : p.id;
        if (!fest.isOpen() || (fest.active?.heard[pid] ?? []).includes(npc)) return null;
        return festivalLine(fest, pid, npc);
      },
      modules: () => [...fest.modules.values()],
    };
    return api;
  },
  start(game) {
    const l = locals.get(game);
    if (!l) return;
    installNpcHook(l.fest);
    if (!game.net.isAuthority) return;
    l.fest.restore();
    l.fest.morning();
  },
  simulate(dt, game) { locals.get(game)?.fest.simulate(dt); },
  update(dt, game) {
    const l = locals.get(game);
    if (!l) return;
    l.ui?.update(dt);
    const a = l.fest.active;
    const on = !!a && a.phase !== 'setup' && onVenue(game, l.fest);
    if (!on) {
      if (l.was) { const m = l.fest.module(l.was); l.was = null; try { m?.reset?.(game); } catch (e) { game.debug.log('festivals', 'module reset failed', e); } }
      return;
    }
    l.was = a!.id;
    try { l.fest.module(a!.id)?.update?.(game, dt); } catch (e) { game.debug.log('festivals', 'module update failed', e); }
  },
  draw(game) {
    const l = locals.get(game);
    const a = l?.fest.active;
    if (!l || !a || !onVenue(game, l.fest)) return;
    try { drawStrings(game, a.strings ?? [], l.fest.venue() ?? ''); } catch (e) { game.debug.log('festivals', 'strings draw failed', e); }
    if (a.phase === 'setup') return;
    try { l.fest.module(a.id)?.drawWorld?.(game, game.now); } catch (e) { game.debug.log('festivals', 'module draw failed', e); }
  },
});

function onVenue(game: Game, fest: Festivals): boolean {
  const v = fest.venue();
  try { return !!v && !!game.player && safeMap(game.player) === v; } catch { return false; }
}

/** (authority) Jump to a festival's date and open it now. */
function openNow(game: Game, fest: Festivals, id: string): void {
  const def = fest.def(id);
  if (!def || !game.net.isAuthority) return;
  const c = game.clock;
  if (c.season !== def.season || c.day !== def.day || c.minutes < def.hours[0] || c.minutes >= def.hours[1]) {
    c.set({ season: def.season, day: def.day, minutes: def.hours[0] });
  }
  fest.check();
}

function registerDebug(game: Game, fest: Festivals): void {
  game.debug.command('festival', 'festival [list | <id> start|setup|activity <a>|ceremony|end]', (args) => {
    const [id, verb, arg] = args;
    if (!id) {
      const a = fest.active;
      return a ? `${a.id} ${a.phase} decor=${a.decor.length} crowd=${a.crowd.length} runs=${Object.keys(a.runs).join(',')}` : `no festival (today: ${fest.today()?.id ?? '-'})`;
    }
    if (id === 'list') return [...fest.modules.keys()].join(', ');
    const def = fest.def(id);
    if (!def) return `unknown festival ${id}`;
    if (!game.net.isAuthority) return 'host only';
    switch (verb ?? 'start') {
      case 'setup': game.clock.set({ season: def.season, day: def.day, minutes: def.hours[0] - 50 }); fest.check(); return 'setup';
      case 'start': openNow(game, fest, id); snapCrowd(game, fest); warpTo(game, def); return `${id} open`;
      case 'activity': {
        openNow(game, fest, id);
        const act = fest.activity(id, arg ?? '');
        if (!act) return `activities: ${fest.module(id)?.activities.map((x) => x.id).join(', ')}`;
        const w = act.window;
        if (w && (game.clock.minutes < w[0] || game.clock.minutes >= w[1])) { game.clock.set({ minutes: w[0] }); fest.check(); }
        snapCrowd(game, fest);
        warpTo(game, def);
        setTimeout(() => { void fest.joinAction({ activity: act.id }).catch((e: unknown) => game.debug.log('festivals', 'join failed', e)); }, 1200);
        return `joined ${act.id}`;
      }
      case 'ceremony': openNow(game, fest, id); game.clock.set({ minutes: def.hours[1] - 30 }); fest.check(); return 'ceremony';
      case 'end': fest.end(); return 'ended';
      default: return 'verbs: start setup activity ceremony end';
    }
  });
}

/** Debug: villagers appear at their festival spots at once (screenshots). */
function snapCrowd(game: Game, fest: Festivals): void {
  const a = fest.active;
  if (!a || !game.systems.has('npc')) return;
  const npc = game.systems.get('npc');
  for (const id of a.crowd) {
    const stop = npc.planOf(id)?.stops[0];
    if (stop) { try { game.debug.run(`npc tp ${id} ${stop.map} ${stop.spot}`); } catch { /* */ } }
  }
}

/** Debug: put the local player at the festival venue (next to the host's spot if known). */
function warpTo(game: Game, def: FestivalDef): void {
  try {
    const p = game.player;
    if (!p || !game.world?.hasMap(def.map)) return;
    const fest = game.systems.get('festivals');
    const mod = fest.modules().find((m) => m.id === def.id);
    const npcApi = game.systems.has('npc') ? game.systems.get('npc') : null;
    const plan = mod && npcApi ? npcApi.planOf(mod.host) : null;
    const spotName = plan?.stops.find((s) => s.map === def.map)?.spot;
    const m = game.world.map(def.map);
    const s = (spotName && m.spot(spotName)) || m.spot('default');
    if (!s) return;
    const tx = s.tx, ty = s.ty + 2;
    if (p.entity && safeMap(p) === def.map) game.world.teleport(p.entity, def.map, tx * 16 + 8, ty * 16 + 14, 'up');
    else game.debug.run(`warp ${def.map} ${tx} ${ty}`);
  } catch (e) { game.debug.log('festivals', 'warp failed', e); }
}
