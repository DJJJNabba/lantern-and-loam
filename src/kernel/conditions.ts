/** IConditions: evaluates every field of `Condition` (AND of all fields). Per-player parts use registered resolvers. */
import type { IPlayer } from '@/core/player';
import type { Condition } from '@/core/schema/common';
import type { IClock, IConditions, IFlags, IRng } from '@/core/services';
import type { Json } from '@/core/types';
import type { ConditionResolvers } from './augment';

export interface ConditionDeps {
  clock: IClock;
  flags: IFlags;
  rng: IRng;
  /** Local player, if a players provider exists. */
  localPlayer(): IPlayer | undefined;
  /** Map shown locally (fallback for `map` when no player is given). */
  currentMap(): string | undefined;
  warn?(msg: string): void;
}

const list = <T>(v: T | T[]): T[] => (Array.isArray(v) ? v : [v]);
const inRange = (v: number, r: number | [number, number]) => (Array.isArray(r) ? v >= r[0] && v <= r[1] : v === r);

export class Conditions implements IConditions {
  private readonly custom = new Map<string, (args: Json | undefined, player: IPlayer) => boolean>();
  private readonly resolvers: Partial<ConditionResolvers> = {};
  private readonly warned = new Set<string>();

  constructor(private readonly d: ConditionDeps) {}

  register(id: string, fn: (args: Json | undefined, player: IPlayer) => boolean): void { this.custom.set(id, fn); }

  resolver<K extends keyof ConditionResolvers>(kind: K, fn: ConditionResolvers[K]): void { this.resolvers[kind] = fn; }

  test(cond: Condition | undefined, player?: IPlayer): boolean {
    if (!cond) return true;
    return this.eval(cond, player ?? this.d.localPlayer());
  }

  private eval(c: Condition, p: IPlayer | undefined): boolean {
    const { clock, flags } = this.d;
    if (c.season !== undefined && !list(c.season).includes(clock.season)) return false;
    if (c.day !== undefined && !inRange(clock.day, c.day)) return false;
    if (c.dayOfWeek !== undefined && !list(c.dayOfWeek).includes(clock.dayOfWeek)) return false;
    if (c.year !== undefined && !(Array.isArray(c.year) ? inRange(clock.year, c.year) : clock.year >= c.year)) return false;
    if (c.time !== undefined && !(clock.minutes >= c.time[0] && clock.minutes < c.time[1])) return false;
    if (c.weather !== undefined && !list(c.weather).includes(clock.weather)) return false;
    if (c.map !== undefined) {
      const m = this.mapOf(p);
      if (m === undefined || !list(c.map).includes(m)) return false;
    }
    if (c.flag !== undefined && !list(c.flag).every((f) => flags.has(f))) return false;
    if (c.notFlag !== undefined && list(c.notFlag).some((f) => flags.has(f))) return false;
    if (c.hearts !== undefined) {
      const h = p && this.resolvers.hearts ? this.resolvers.hearts(p, c.hearts.npc) : 0;
      if (c.hearts.min !== undefined && h < c.hearts.min) return false;
      if (c.hearts.max !== undefined && h > c.hearts.max) return false;
    }
    if (c.hasItem !== undefined) {
      if (!p) return false;
      const n = this.resolvers.hasItem ? this.resolvers.hasItem(p, c.hasItem.id) : safeCount(p, c.hasItem.id);
      if (n < (c.hasItem.qty ?? 1)) return false;
    }
    if (c.skill !== undefined) {
      const lvl = p && this.resolvers.skill ? this.resolvers.skill(p, c.skill.id) : 0;
      if (lvl < c.skill.min) return false;
    }
    if (c.quest !== undefined) {
      const st = p && this.resolvers.quest ? this.resolvers.quest(p, c.quest.id) : 'not_started';
      if (st !== c.quest.state) return false;
    }
    if (c.custom !== undefined) {
      const fn = this.custom.get(c.custom.id);
      if (!fn) { this.warnOnce(`unknown custom condition "${c.custom.id}"`); return false; }
      if (!p) return false;
      if (!fn(c.custom.args, p)) return false;
    }
    if (c.all !== undefined && !c.all.every((x) => this.eval(x, p))) return false;
    if (c.any !== undefined && !c.any.some((x) => this.eval(x, p))) return false;
    if (c.not !== undefined && this.eval(c.not, p)) return false;
    // Chance last so the rng is only consumed when everything else holds (keeps rolls deterministic).
    if (c.chance !== undefined && !this.d.rng.chance(c.chance)) return false;
    return true;
  }

  private mapOf(p: IPlayer | undefined): string | undefined {
    try { if (p?.mapId) return p.mapId; } catch { /* player without entity yet */ }
    return this.d.currentMap();
  }

  private warnOnce(msg: string): void {
    if (this.warned.has(msg)) return;
    this.warned.add(msg);
    (this.d.warn ?? console.warn)(`[conditions] ${msg}`);
  }
}

function safeCount(p: IPlayer, id: string): number {
  try { return p.inventory?.count(id) ?? 0; } catch { return 0; }
}
