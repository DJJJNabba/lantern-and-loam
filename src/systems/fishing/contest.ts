/**
 * Fishing contest hook for the festival agent (e.g. the Steam & Snow Fair ice-fishing contest).
 *   const c = game.systems.get('fishing').startContest({ minutes: 120, scoring: 'size', maps: ['mirror_tarn'] });
 *   … later: const scores = c.end();    // or c.scores() while it runs
 * State lives in the shared store `fishing.world.contest` (replicated + saved); scoring listens to 'fish:caught'.
 */
import type { Game } from '@/core/game';
import type { PlayerId } from '@/core/types';
import type { ContestState, Stores } from './state';

export interface ContestOpts {
  /** Game minutes it runs (default 120). It also ends when `end()` is called. */
  minutes?: number;
  /** count = number of fish, size = biggest fish (cm), value = total base price. Default 'count'. */
  scoring?: ContestState['scoring'];
  /** Only catches on these maps count (map ids, template prefix ok). */
  maps?: string[];
  /** Only these players take part (default everyone). */
  players?: PlayerId[];
  id?: string;
}

export type ContestScores = ContestState['scores'];

export interface ContestHandle {
  readonly id: string;
  readonly active: boolean;
  scores(): ContestScores;
  /** (authority) Stop and return the final scores. */
  end(): ContestScores;
}

const absMinutes = (g: Game) => g.clock.dayIndex * 1440 + g.clock.minutes;

export function installContest(game: Game, stores: Stores): (opts?: ContestOpts) => ContestHandle {
  game.events.onAuthority('fish:caught', (e) => {
    const c = stores.world.value.contest;
    if (!c?.active) return;
    if (absMinutes(game) > c.endsAt) { stores.world.update((d) => { if (d.contest) d.contest.active = false; }); return; }
    if (c.maps && !c.maps.includes(e.mapId) && !c.maps.includes(e.mapId.split(':')[0])) return;
    if (c.players && !c.players.includes(e.player)) return;
    const price = game.content.items.find(e.fish)?.price ?? 0;
    stores.world.update((d) => {
      const s = d.contest!.scores[e.player] ?? { count: 0, best: 0, points: 0, bestFish: '' };
      s.count += 1;
      if (e.size > s.best) { s.best = e.size; s.bestFish = e.fish; }
      s.points = d.contest!.scoring === 'count' ? s.count : d.contest!.scoring === 'size' ? s.best : s.points + price;
      d.contest!.scores[e.player] = s;
    });
  });
  game.events.onAuthority('time:tick', () => {
    const c = stores.world.value.contest;
    if (c?.active && absMinutes(game) > c.endsAt) stores.world.update((d) => { if (d.contest) d.contest.active = false; });
  });

  return (opts: ContestOpts = {}) => {
    const id = opts.id ?? `contest.${game.clock.dayIndex}.${game.clock.minutes}`;
    stores.world.update((d) => {
      d.contest = {
        id, endsAt: absMinutes(game) + (opts.minutes ?? 120), scoring: opts.scoring ?? 'count',
        maps: opts.maps ?? null, players: opts.players ?? null, scores: {}, active: true,
      };
    });
    const read = (): ContestScores => {
      const c = stores.world.value.contest;
      return c && c.id === id ? JSON.parse(JSON.stringify(c.scores)) as ContestScores : {};
    };
    return {
      id,
      get active() { const c = stores.world.value.contest; return !!c && c.id === id && c.active; },
      scores: read,
      end() {
        const out = read();
        stores.world.update((d) => { if (d.contest?.id === id) d.contest.active = false; });
        return out;
      },
    };
  };
}
