/**
 * Named predicates for `{ custom: '<id>' }` hint conditions: things that need session bookkeeping or another
 * system's store. Every one runs on the local client from replicated state and never throws.
 */
import type { Game } from '@/core/game';
import { TILE } from '@/core/types';
import type { Facts } from './types';

/** Session-local bookkeeping the predicates read (reset each session; cosmetic, never saved). */
export interface Session {
  startMap: string;
  startX: number;
  startY: number;
  startHotbar: number;
  hotbarChanges: number;
  startEnergy: number;
  energySpent: number;
  /** Px the player walked while in control (cutscene moves and map changes do not count). */
  walked: number;
  lastX: number;
  lastY: number;
  lastMap: string;
  /** Set by the marker HUD: the where-next lantern is drawn at the screen edge right now. */
  markerOffscreen: boolean;
  /** Kettle-can water left (null = full / unknown), from the farming system's per-player store. */
  canWater: () => number | null;
}

const safe = <T>(fn: () => T, d: T): T => { try { return fn(); } catch { return d; } };

export function makePredicates(game: Game, s: Session): Record<string, (f: Facts) => boolean> {
  const moved = (): boolean => s.walked > TILE * 2.5;
  return {
    moved,
    notMoved: () => !moved(),
    hotbarChanged: () => s.hotbarChanges > 0,
    usedTool: () => s.energySpent > 0.5,
    markerOffscreen: () => s.markerOffscreen,
    severalQuests: () => safe(() => game.systems.has('quests') && game.systems.get('quests').active().length >= 3, false),
    noSoilYet: (f) => !f.soil('tilled'),
    drySown: (f) => (f.soil as (k: string) => boolean)('drySown'),
    canEmpty: (f) => f.held?.tool === 'watering_can' && s.canWater() === 0,
    dryFlumeNear: () => safe(() => {
      const e = game.player.entity, m = game.world.map(e.mapId);
      const tx = Math.floor(e.x / TILE), ty = Math.floor((e.y - 1) / TILE);
      return m.objectsIn({ x: tx - 3, y: ty - 3, w: 7, h: 7 }).some((o) => game.world.objectDef(o.type).behavior === 'flume' && o.state.flowing === false);
    }, false),
    seasonEnding: () => safe(() => game.clock.day >= 25, false),
    newSeason: () => safe(() => game.clock.day <= 2 && game.clock.dayIndex >= 27, false),
    birthdayToday: () => safe(() => {
      const { season, day } = game.clock;
      const met = metVillagers(game);
      return game.content.npcs.all().some((n) => n.birthday?.season === season && n.birthday.day === day && met.has(n.id));
    }, false),
    unreadMail: () => safe(() => game.systems.has('quests') && game.systems.get('quests').unread() > 0, false),
    giftable: (f) => !!f.held && !f.held.tool && !['tool', 'weapon', 'key', 'gear', 'charm'].includes(f.held.category),
    enoughToCraft: (f) => f.has('wood') && safe(() => game.player.inventory.count('wood') >= 10, false),
    deepFloor: (f) => { const m = /^depths:(\d+)/.exec(f.map); return !!m && Number(m[1]) >= 11; },
  };
}

/** Villagers anyone on the farm has spoken to (quests store `met`), else everyone with a bond. */
export function metVillagers(game: Game): Set<string> {
  const out = new Set<string>();
  try {
    if (game.systems.has('quests')) {
      const st = game.state.shared<{ met?: Record<string, true> }>('quests', () => ({}));
      for (const id of Object.keys(st.value.met ?? {})) out.add(id);
    }
  } catch { /* quests optional */ }
  return out;
}
