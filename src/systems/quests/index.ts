/**
 * System `quests`: quest engine, journal + HUD tracker, mail (mailboxes + letters), notice board requests.
 * See README.md. Implements `QuestsApi` (src/core/apis.ts, extended in ./types.ts).
 */
import type { QuestsApi } from '@/core/apis';
import { defineSystem, type Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import type { Entity, UseCtx, WorldObject } from '@/core/world';
import { BoardService } from './board';
import { QuestEngine } from './engine';
import { MailService } from './mail';
import type { QuestsUiState } from './types';
import { registerQuestUi } from './ui';
import { registerStandIns } from './standin';

export type { BoardNote, QuestEntry, QuestsState } from './types';
export { generateRequests, candidates, noteQuest, notices, seeded } from './board';
export { objectiveTotal, objectiveLabel, eventIncrement } from './objectives';

/** Live services of one game instance (UI modules read these). */
export interface QuestsRuntime {
  game: Game;
  engine: QuestEngine;
  mail: MailService;
  board: BoardService;
  ui: { of(p: IPlayer | string): { value: Readonly<QuestsUiState> }; local: { value: Readonly<QuestsUiState> } };
  track: (a: { quest: string | null }) => Promise<void>;
  /** Quest currently shown in the HUD tracker for the local player. */
  tracked(): string | null;
  /** True between start() and session end (session-local bookkeeping, not gameplay state). */
  started?: boolean;
  /** Per-frame local UI hook (journal key, late menu-tab registration). */
  uiUpdate?: () => void;
}

/** Services per game instance (several games can live in one test process). */
const RUNTIMES = new WeakMap<Game, QuestsRuntime>();
/** The runtime of a game (UI, tests, scenarios). */
export const questsRuntime = (game: Game): QuestsRuntime | undefined => RUNTIMES.get(game);

export default defineSystem<QuestsApi>({
  id: 'quests',
  init(game) {
    const engine = new QuestEngine(game);
    const mail = new MailService(game);
    const board = new BoardService(game, engine);
    const uiStore = game.state.perPlayer<QuestsUiState>('questsUi', () => ({ tracked: null }));

    const track = game.net.action('quests.track', (ctx, a: { quest: string | null }) => {
      const q = a?.quest ?? '';
      uiStore.of(ctx.player).patch(['tracked'], q);
    });

    const rt: QuestsRuntime = {
      game, engine, mail, board, ui: uiStore, track,
      tracked() {
        let t: string | null = null;
        try { t = uiStore.local.value.tracked; } catch { t = null; }
        if (t === '') return null;
        if (t && engine.state(t) === 'active') return t;
        return engine.active()[0] ?? null; // default: the main story (sorted first)
      },
    };

    // --- signals: open a screen on one player's client
    const openOn = game.net.signal<{ screen: 'mail' | 'board' | 'journal'; quest?: string }>('quests.open', (p) => {
      if (p.screen === 'mail') api.openMail();
      else if (p.screen === 'board') api.openBoard();
      else api.openJournal(p.quest);
    });

    // --- conditions + counting
    game.conditions.resolver('quest', (_p, id) => engine.state(id));
    game.conditions.register('quests.deepest', (args) => engine.store.value.deepest >= (typeof args === 'number' ? args : 1));
    engine.listen();
    game.events.onAuthority('npc:talked', (e) => engine.onTalked(e.player, e.npc), 10);
    game.events.onAuthority('floor:reached', (e) => engine.noteFloor(e.floor));
    game.events.onAuthority('day:start', () => {
      engine.expire();
      board.refresh();
      engine.autoStart();
      mail.morning();
    }, -20);
    game.events.onAuthority('flag:set', () => engine.autoStart(), -30);
    game.events.onAuthority('npc:hearts', () => engine.autoStart(), -30);
    game.events.onAuthority('player:map', () => engine.autoStart(), -30);
    game.events.onAuthority('floor:reached', () => engine.autoStart(), -30);   // fix-depths: depth-gated quest starts recheck on a new floor
    game.events.onAuthority('item:gain', () => engine.refreshLive(), -40);
    game.events.on('session:end', () => { rt.started = false; });
    game.events.onAuthority('state:player', (e) => {
      // Only late joiners: the host's own join fires while the session is still being built (stores are reset after
      // it), and start() delivers the morning post - delivering here too gave a double "letters waiting" toast.
      if (!e.joined || !rt.started) return;
      const p = game.players?.get(e.player);
      if (p) mail.deliverFor(p, true);
    }, -40);

    // --- world: behaviours + delivery hook
    const w = game.world as Game['world'] | undefined;
    if (w?.behaviors) {
      w.behaviors.register({
        id: 'mailbox',
        prompt: (_o, _d, g, player) => (player.isLocal && mail.unreadOf(player) > 0 ? 'Check mail' : 'Mailbox'),
        onInteract: (_o: WorldObject, ctx: UseCtx) => { openOn({ screen: 'mail' }, { player: ctx.player.id }); return true; },
        view: (o, _def, g) => {
          let n = 0;
          try { n = mail.unreadOf(g.player); } catch { n = 0; }
          if (n <= 0) return { anim: 'empty' };
          return { anim: 'full', extras: [{ sprite: 'ui.icon.mail', dx: -6, dy: -30, bob: true, layer: 'overhead' }] };
        },
      });
      w.behaviors.register({
        id: 'notice_board',
        prompt: () => 'Read',
        onInteract: (_o: WorldObject, ctx: UseCtx) => { openOn({ screen: 'board' }, { player: ctx.player.id }); return true; },
        view: (o) => {
          const open = board.store.value.notes.filter((n) => !n.taken).length;
          return open > 0 ? { extras: [{ sprite: 'ui.icon.quest', dx: o.type.startsWith('struct') ? 0 : 0, dy: -34, bob: true, layer: 'overhead' }] } : null;
        },
      });
      // Bare-hands / tile fallback: a held item offered to an entity that names a villager.
      w.onInteract((ctx) => {
        const npc = npcOf(ctx.entity);
        return npc && game.net.isAuthority ? engine.tryDeliver(ctx.player, npc) : false;
      }, 100);
      registerStandIns(game, engine);
    }

    const api: QuestsApi = {
      state: (id) => engine.state(id),
      start: (id) => { engine.start(id); },
      sendMail: (id, opts) => mail.send(id, !!opts?.now),
      def: (id) => engine.def(id),
      active: () => engine.active(),
      progress: (id) => engine.progress(id),
      wantsItem: (npc, item) => engine.wantsItem(npc, item),
      tryDeliver: (p, npc) => engine.tryDeliver(p, npc),
      mailTo: (player, def) => { mail.deliver(player, 'custom', { custom: def }); },
      complete: (id, by) => engine.complete(id, by?.id),
      openJournal: () => {},
      openMail: () => {},
      openBoard: () => {},
      unread: () => { try { return mail.unreadOf(game.player); } catch { return 0; } },
    };
    registerQuestUi(rt, api);
    registerDebug(game, engine, mail, board);
    RUNTIMES.set(game, rt);
    return api;
  },

  start(game) {
    const rt = RUNTIMES.get(game);
    if (!rt) return;
    rt.started = true;
    if (!game.net.isAuthority) return;
    rt.board.refresh();
    rt.engine.autoStart();
    rt.mail.morning();
  },

  update(_dt, game) {
    RUNTIMES.get(game)?.uiUpdate?.();
  },

  simulate(dt, game) {
    RUNTIMES.get(game)?.engine.poll(dt);
  },
});

/** Villager id carried by an entity (npc system data conventions). */
export function npcOf(e: Entity | undefined): string | undefined {
  if (!e) return undefined;
  const d = e.data as Record<string, unknown>;
  const v = d.npc ?? (e.kind === 'npc' ? d.id ?? d.def : undefined);
  return typeof v === 'string' ? v : undefined;
}

function registerDebug(game: Game, engine: QuestEngine, mail: MailService, board: BoardService): void {
  const d = game.debug;
  if (!d?.command) return;
  d.command('quest', 'quest <id> [start|done|state] - control a quest', (a) => {
    const [id, op = 'start'] = a;
    if (!id) return engine.active().join(', ') || '(no active quests)';
    if (op === 'start') engine.start(id);
    else if (op === 'done') engine.complete(id, game.player?.id);
    return `${id}: ${engine.state(id)}`;
  });
  d.command('quests', 'quests - list active and finished quests', () => ({ active: engine.active(), done: engine.completed() }));
  d.command('mail', 'mail <id> - deliver a letter to everyone now', (a) => {
    if (!a[0]) return mail.box.local.value.inbox.map((m) => `${m.read ? ' ' : '*'} ${m.id}`).join('\n');
    mail.send(a[0], true);
    return `sent ${a[0]}`;
  });
  d.command('board', 'board - repost today\'s notice-board requests', () => { board.refresh(true); return board.store.value.notes.map((n) => n.title); });
}
