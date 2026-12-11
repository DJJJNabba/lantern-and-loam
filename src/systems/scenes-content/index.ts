/**
 * System `scenes` — glue for content cutscenes (src/content/cutscenes/**). Tiny and generic on purpose.
 *
 * The cutscenes system already reads every def in the content registry `cutscenes` (play, triggers, `cutscene list`),
 * so this system registers no scenes itself. It adds two trigger conditions that scene writers need:
 *
 *  - `{ custom: { id: 'scenes.near', args: { spot: 'square.bench.1', r: 6 } } }` — the player stands within `r` tiles
 *    (default 6) of a named spot on their current map. Lets a scene fire when someone happens by, not on map entry.
 *  - `{ custom: { id: 'scenes.rest', args: { id: 'village.ambient.chess', days: 7 } } }` — that scene has never been
 *    seen by this player, or was last seen at least `days` (default 7) days ago. Pair with `once: false` for
 *    repeatable ambient vignettes (the cutscenes system stamps the day a scene was last committed).
 *
 * Both are local-player conditions (cutscene triggers are evaluated for the local player only).
 *
 * Committer `npc.talked {npc}`: emits `npc:talked` for the committing player, so a scene that IS a conversation
 * completes quest `talk` objectives (village scenes declare `talks: [...]`).
 */
import { defineSystem, type Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import type { Json } from '@/core/types';
import { TILE } from '@/core/types';

interface Seen { seen: Record<string, number> }

function argsOf(a: Json | undefined): Record<string, unknown> {
  return a && typeof a === 'object' && !Array.isArray(a) ? (a as Record<string, unknown>) : {};
}

export function nearSpot(game: Game, player: IPlayer | undefined, spot: string, r: number): boolean {
  const p = player ?? (game as Partial<Game>).player;
  const w = (game as Partial<Game>).world;
  if (!p || !w) return false;
  let s;
  try { s = w.map(p.mapId).spot(spot); } catch { return false; }
  if (!s) return false;
  const e = p.entity;
  const dx = e.x / TILE - (s.tx + 0.5), dy = (e.y - 1) / TILE - (s.ty + 0.5);
  return Math.hypot(dx, dy) <= r;
}

export default defineSystem({
  id: 'scenes',
  deps: ['cutscenes'],
  init(game) {
    // Same id and shape as the cutscenes system's seen store: perPlayer() returns the existing store.
    const seenStore = game.state.perPlayer<Seen>('cutscenes', () => ({ seen: {} }));

    game.conditions.register('scenes.near', (args, player) => {
      const a = argsOf(args);
      return typeof a.spot === 'string' && nearSpot(game, player, a.spot, typeof a.r === 'number' ? a.r : 6);
    });

    game.conditions.register('scenes.rest', (args, player) => {
      const a = argsOf(args);
      if (typeof a.id !== 'string') return false;
      const days = typeof a.days === 'number' ? a.days : 7;
      let last: number | undefined;
      try { last = (player ? seenStore.of(player).value : seenStore.local.value).seen[a.id]; } catch { last = undefined; }
      return last === undefined || game.clock.dayIndex - last >= days;
    });

    // A scene that IS the conversation (village `talks: [...]`) completes `talk` objectives like a chat would:
    // `{ do: 'call', id: 'npc.talked', args: { npc } }` → `npc:talked` for the committing player (authority).
    // The Moon's awakening IS the finale (src/content/cutscenes/story/finale.ts commits `rite.relight` itself).
    game.events.on('game:ready', () => {
      if (!game.systems.has('rites')) return;
      const rites = game.systems.get('rites') as { overrideAwakening?: (rite: string, scene: string | null) => void };
      if (game.content.registry('cutscenes').has('story.finale')) rites.overrideAwakening?.('moon', 'story.finale');
    });

    if (game.systems.has('cutscenes')) {
      game.systems.get('cutscenes').registerCommitter('npc.talked', (ctx, args) => {
        const npc = typeof argsOf(args).npc === 'string' ? String(argsOf(args).npc) : '';
        if (!npc || !game.content.npcs.has(npc)) return;
        game.events.emit('npc:talked', { player: ctx.player.id, npc });
      });
    }
  },
});
