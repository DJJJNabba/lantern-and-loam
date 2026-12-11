/** Per-player friendship records (store `npc.friends`) + the events/fx that follow changes. Mutators: authority only. */
import type { Game } from '@/core/game';
import type { PlayerStore } from '@/core/net';
import type { IPlayer } from '@/core/player';
import type { NpcDef } from '@/core/schema';
import type { PlayerId } from '@/core/types';
import { addPoints, bondsOf, decay, newMilestones, statusOf } from './friendship';
import { MILESTONES, newFriend, type Friend, type FriendStore, type Status } from './types';

export interface MilestoneEvent {
  player: PlayerId;
  npc: string;
  /** 'hearts' = a bond milestone (2/4/6/8/10) was reached for the first time; 'status' = courtship status changed. */
  kind: 'hearts' | 'status';
  hearts: number;
  status: Status;
}

export const pid = (p: IPlayer | PlayerId): PlayerId => (typeof p === 'string' ? p : p.id);

export class Bonds {
  private readonly milestoneFns = new Set<(e: MilestoneEvent) => void>();

  constructor(
    private readonly game: Game,
    readonly store: PlayerStore<FriendStore>,
    private readonly def: (npc: string) => NpcDef | undefined,
    /** Cosmetic flourish when bonds go up (sent to that player). */
    private readonly flourish: (player: PlayerId, npc: string, hearts: number) => void,
  ) {}

  onMilestone(fn: (e: MilestoneEvent) => void): () => void { this.milestoneFns.add(fn); return () => this.milestoneFns.delete(fn); }

  get(player: IPlayer | PlayerId, npc: string): Friend | undefined {
    try { return this.store.of(pid(player)).value.npcs[npc]; } catch { return undefined; }
  }
  hearts(player: IPlayer | PlayerId, npc: string): number { return bondsOf(this.get(player, npc)?.pts ?? 0); }
  status(player: IPlayer | PlayerId, npc: string): Status { return statusOf(this.get(player, npc)); }

  /** (authority) Edit one record; returns the callback's result. Creates the record if needed. */
  edit<R>(player: IPlayer | PlayerId, npc: string, fn: (f: Friend) => R): R {
    let out!: R;
    this.store.of(pid(player)).update((d) => {
      if (!d.npcs[npc]) d.npcs[npc] = newFriend();
      const f = d.npcs[npc]!; // re-read through the draft so later edits are recorded
      out = fn(f);
    });
    return out;
  }

  /** (authority) Add points, then fire 'npc:hearts', milestones and the knot flourish as needed. */
  add(player: IPlayer | PlayerId, npc: string, points: number, reason?: string): void {
    const id = pid(player);
    const romance = !!this.def(npc)?.romanceable;
    // Skills hook: gains × `friendship` (calm buff); losses are never scaled.
    if (points > 0 && this.game.systems.has('skills')) {
      try { const m = this.game.systems.get('skills').modifier(id, 'friendship'); if (Number.isFinite(m) && m > 0) points = Math.round(points * m); } catch { /* skills optional */ }
    }
    const res = this.edit(id, npc, (f) => {
      const r = addPoints(f, points, romance);
      return { ...r, miles: newMilestones(f, r.after, MILESTONES), status: statusOf(f) };
    });
    if (reason) this.log(`${id} ${npc} ${points >= 0 ? '+' : ''}${points} (${reason})`);
    if (res.after !== res.before) {
      this.game.events.emit('npc:hearts', { player: id, npc, hearts: res.after });
      if (res.after > res.before) this.flourish(id, npc, res.after);
    }
    for (const m of res.miles) this.fire({ player: id, npc, kind: 'hearts', hearts: m, status: res.status });
  }

  /** (authority) Courtship transitions. */
  setStatus(player: IPlayer | PlayerId, npc: string, status: 'courting' | 'partner' | null): void {
    const id = pid(player);
    const before = this.status(id, npc);
    this.edit(id, npc, (f) => { f.met = true; if (status) f.status = status; else delete f.status; });
    const after = this.status(id, npc);
    if (after !== before) this.fire({ player: id, npc, kind: 'status', hearts: this.hearts(id, npc), status: after });
  }

  /** (authority) Overnight: gentle fade for villagers ignored for over a week. */
  dayEnd(dayIndex: number): void {
    for (const p of this.game.players.all()) {
      let cur: Readonly<Record<string, Friend>>;
      try { cur = this.store.of(p.id).value.npcs; } catch { continue; }
      const ids = Object.keys(cur).filter((n) => { const f = cur[n]!; return f.met && f.lastDay >= 0 && dayIndex - f.lastDay > 7 && f.pts > 0 && f.status !== 'partner'; });
      if (!ids.length) continue;
      const before = ids.map((n) => this.hearts(p, n));
      this.store.of(p.id).update((d) => { for (const n of ids) decay(d.npcs[n]!, dayIndex); });
      ids.forEach((n, i) => {
        const h = this.hearts(p, n);
        if (h !== before[i]) this.game.events.emit('npc:hearts', { player: p.id, npc: n, hearts: h });
      });
    }
  }

  private fire(e: MilestoneEvent): void {
    for (const fn of this.milestoneFns) { try { fn(e); } catch (err) { this.log('milestone handler threw', err); } }
  }
  private log(...a: unknown[]): void { try { this.game.debug.log('npc', ...a); } catch { /* */ } }
}
