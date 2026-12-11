/**
 * The quest engine (authority mutates, every client reads): shared quest store, auto-start, objective progress from
 * standard gameplay events, live objectives (collect / flag / reach), deliveries, completion + rewards, chains and
 * kind expiry of timed requests.
 */
import type { Game } from '@/core/game';
import type { Store } from '@/core/net';
import type { IPlayer } from '@/core/player';
import type { QuestDef } from '@/core/schema/story';
import type { PlayerId, Unsub } from '@/core/types';
import { TILE } from '@/core/types';
import { eventIncrement, eventsOf, isLive, itemMatches, objectiveTotal, playerOf } from './objectives';
import { grantReward } from './rewards';
import type { QuestEntry, QuestState, QuestsState } from './types';

/** Places whose discovery sets a flag when a player walks near them (used by story `flag` objectives). */
export const SIGHTINGS: { map: string; spot: string; flag: string; radius: number }[] = [
  { map: 'farm', spot: 'lantern_loam', flag: 'lantern.loam.found', radius: 3 },
];

const KIND_ORDER: Record<string, number> = { main: 0, side: 1, request: 2 };

export class QuestEngine {
  readonly store: Store<QuestsState>;
  private readonly subscribed = new Map<string, Unsub>();
  private pollT = 0;

  constructor(private readonly game: Game) {
    this.store = game.state.shared<QuestsState>('quests', () => ({ q: {}, dyn: {}, expired: {}, met: {}, deepest: 0, seq: 0 }));
  }

  // ------------------------------------------------------------------ reads (every client)

  def(id: string): QuestDef | undefined {
    return this.game.content.quests.find(id) ?? this.store.value.dyn[id];
  }

  state(id: string): QuestState {
    return this.store.value.q[id]?.state ?? 'not_started';
  }

  entry(id: string): Readonly<QuestEntry> | undefined { return this.store.value.q[id]; }

  /** Active quest ids sorted: main first, then side, then requests; newest first inside a group. */
  active(): string[] { return this.sorted('active'); }
  completed(): string[] { return this.sorted('done'); }

  private sorted(state: 'active' | 'done'): string[] {
    const q = this.store.value.q;
    return Object.keys(q).filter((id) => q[id]!.state === state && this.def(id)).sort((a, b) => {
      const ka = KIND_ORDER[this.def(a)!.kind] ?? 3, kb = KIND_ORDER[this.def(b)!.kind] ?? 3;
      return ka - kb || q[b]!.seq - q[a]!.seq;
    });
  }

  progress(id: string): { value: number; total: number }[] {
    const def = this.def(id), e = this.store.value.q[id];
    if (!def) return [];
    return def.objectives.map((o, i) => {
      const total = objectiveTotal(o);
      return { value: e?.state === 'done' ? total : Math.min(total, e?.progress[i] ?? 0), total };
    });
  }

  /** Days left for a timed quest (1 = last day), or null. */
  daysLeft(id: string): number | null {
    const e = this.store.value.q[id];
    if (!e || e.expires === undefined || e.state !== 'active') return null;
    return Math.max(0, e.expires - this.game.clock.dayIndex);
  }

  wantsItem(npc: string, item: string): boolean {
    return this.deliverTargets(npc, item).length > 0;
  }

  /** Active deliver objectives to `npc` for `item` that can be turned in now. */
  private deliverTargets(npc: string, item: string): { id: string; i: number; left: number }[] {
    const out: { id: string; i: number; left: number }[] = [];
    for (const id of this.active()) {
      const def = this.def(id)!, e = this.store.value.q[id]!;
      def.objectives.forEach((o, i) => {
        if (o.type !== 'deliver' || o.to !== npc || o.item !== item) return;
        const left = o.qty - (e.progress[i] ?? 0);
        if (left > 0 && this.othersDone(def, e, i)) out.push({ id, i, left });
      });
    }
    return out;
  }

  /** Every objective except deliveries (and `skip`) is complete. */
  private othersDone(def: QuestDef, e: QuestEntry, skip: number): boolean {
    return def.objectives.every((o, j) => j === skip || o.type === 'deliver' || (e.progress[j] ?? 0) >= objectiveTotal(o));
  }

  // ------------------------------------------------------------------ authority

  /** Subscribe the counting handlers (call in init: names from content; more are added lazily for requests). */
  listen(): void {
    for (const name of eventsOf(this.game.content.quests.all())) this.subscribe(name);
  }

  private subscribe(name: string): void {
    if (this.subscribed.has(name)) return;
    const off = (this.game.events.on as (t: string, fn: (p: unknown) => void, o: { authority: boolean; priority: number }) => Unsub)(
      name, (p) => this.onEvent(name, (p ?? {}) as Record<string, unknown>), { authority: true, priority: -50 });
    this.subscribed.set(name, off);
  }

  /** (authority) A gameplay event happened: advance every matching counted objective. */
  onEvent(name: string, p: Record<string, unknown>): void {
    const who = playerOf(p);
    const touched: string[] = [];
    for (const id of this.active()) {
      const def = this.def(id)!;
      def.objectives.forEach((o, i) => {
        if (isLive(o) || o.type === 'deliver') return;
        const inc = eventIncrement(o, name, p, this.game.content);
        if (inc > 0) { this.bump(id, i, inc, who); touched.push(id); }
      });
    }
    for (const id of touched) this.checkComplete(id);
  }

  private bump(id: string, i: number, inc: number, who?: PlayerId): void {
    const def = this.def(id)!, total = objectiveTotal(def.objectives[i]!);
    const cur = this.store.value.q[id]?.progress[i] ?? 0;
    const next = Math.min(total, cur + inc);
    if (next === cur && !who) return;
    this.store.update((d) => {
      const e = d.q[id];
      if (!e) return;
      e.progress[i] = next;
      if (who) { e.by ??= {}; e.by[who] = (e.by[who] ?? 0) + inc; e.last = who; }
    });
    if (next !== cur) this.game.events.emit('quest:progress', { quest: id, objective: i, value: next, total });
  }

  /** (authority) Start a quest (no-op if already started or unknown). */
  start(id: string): boolean {
    const def = this.def(id);
    if (!def) { this.game.debug.log('quests', `start: unknown quest "${id}"`); return false; }
    if (this.store.value.q[id]) return false;
    for (const o of def.objectives) if (o.type === 'event') this.subscribe(o.event);
    const day = this.game.clock.dayIndex;
    this.store.update((d) => {
      d.seq += 1;
      d.q[id] = { state: 'active', progress: def.objectives.map(() => 0), started: day, seq: d.seq, ...(def.days ? { expires: day + def.days } : {}) };
      delete d.expired[id];
    });
    this.game.events.emit('quest:started', { quest: id });
    this.refreshLive(id);
    this.checkComplete(id);
    return true;
  }

  /** (authority) Register a generated quest definition (notice-board requests). */
  define(def: QuestDef): void {
    this.store.update((d) => { d.dyn[def.id] = JSON.parse(JSON.stringify(def)) as QuestDef; });
  }

  /** (authority) Start quests whose `start` condition holds for any connected player. */
  autoStart(): void {
    const players = this.players();
    for (const def of this.game.content.quests.all()) {
      if (!def.start || this.store.value.q[def.id] || this.store.value.expired[def.id] !== undefined) continue;
      let ok = false;
      try {
        ok = players.length ? players.some((p) => this.game.conditions.test(def.start, p)) : this.game.conditions.test(def.start);
      } catch { ok = false; }
      if (ok) this.start(def.id);
    }
  }

  /** (authority) Hand the held stack to `npc` for a deliver objective. */
  tryDeliver(player: IPlayer, npc: string): boolean {
    const held = player.held;
    if (!held) return false;
    const targets = this.deliverTargets(npc, held.id);
    if (!targets.length) return false;
    const t = targets[0]!;
    const def = this.def(t.id)!;
    // Collect objectives of the same quest are handed over too (consumed on turn-in).
    const final = t.left <= held.qty && def.objectives.every((o, j) => j === t.i || o.type !== 'deliver' || (this.store.value.q[t.id]!.progress[j] ?? 0) >= objectiveTotal(o));
    if (final) {
      for (const o of def.objectives) {
        if (o.type !== 'collect') continue;
        const sel = o.item ?? (o.tag ? (o.tag.includes(':') ? o.tag : `tag:${o.tag}`) : undefined);
        if (sel && player.inventory.count(sel) < o.qty) { player.notify(`You still need ${o.qty} for this.`, { kind: 'bad' }); return true; }
      }
      for (const o of def.objectives) {
        if (o.type !== 'collect') continue;
        const sel = o.item ?? (o.tag ? (o.tag.includes(':') ? o.tag : `tag:${o.tag}`) : undefined);
        if (sel) player.take(sel, o.qty);
      }
    }
    const n = Math.min(t.left, held.qty);
    player.consumeHeld(n);
    this.bump(t.id, t.i, n, player.id);
    const name = this.game.content.items.find(held.id)?.name ?? held.id;
    const left = t.left - n;
    const npcName = this.game.content.npcs.find(npc)?.name ?? npc;
    player.notify(left > 0 ? `${npcName} takes the ${name}. ${left} more to go.` : `${npcName} takes the ${name}.`, { icon: `item.${held.id}`, kind: 'good' });
    this.checkComplete(t.id, player.id);
    return true;
  }

  /** (authority) Recompute live objectives (collect = most in any one bag, flag, reach). */
  refreshLive(only?: string): void {
    const ids = only ? [only] : this.active();
    const players = this.players();
    const touched: string[] = [];
    for (const id of ids) {
      const def = this.def(id), e = this.store.value.q[id];
      if (!def || !e || e.state !== 'active') continue;
      def.objectives.forEach((o, i) => {
        let v = e.progress[i] ?? 0;
        let who: PlayerId | undefined;
        if (o.type === 'flag') v = this.game.flags.has(o.flag) ? 1 : 0;
        else if (o.type === 'collect') {
          v = 0;
          for (const p of players) {
            let c = 0;
            try {
              if (o.item) c = p.inventory.count(o.item);
              else if (o.tag) c = p.inventory.slots.reduce((s, st) => s + (st && itemMatches(this.game.content, st.id, undefined, o.tag) ? st.qty : 0), 0);
            } catch { c = 0; }
            if (c > v) { v = c; who = p.id; }
          }
          v = Math.min(v, objectiveTotal(o));
        } else if (o.type === 'reach') {
          if (v >= 1) return; // reaching latches
          const p = players.find((pl) => this.isAt(pl, o.map, o.spot));
          if (p) { v = 1; who = p.id; }
        } else return;
        if (v !== (e.progress[i] ?? 0)) {
          this.store.update((d) => { const x = d.q[id]; if (x) { x.progress[i] = v; if (who) x.last = who; } });
          this.game.events.emit('quest:progress', { quest: id, objective: i, value: v, total: objectiveTotal(o) });
          touched.push(id);
        }
      });
    }
    for (const id of new Set(touched)) this.checkComplete(id);
  }

  private isAt(p: IPlayer, map: string, spot?: string): boolean {
    let mapId: string;
    try { mapId = p.mapId; } catch { return false; }
    if (mapId !== map) return false;
    if (!spot) return true;
    const s = this.spotOf(map, spot);
    if (!s) return true; // unknown spot: the map is enough
    return this.near(p, s.tx, s.ty, 2.5);
  }

  private spotOf(map: string, spot: string): { tx: number; ty: number } | undefined {
    try { return this.game.world?.hasMap(map) ? this.game.world.map(map).spot(spot) : undefined; } catch { return undefined; }
  }

  private near(p: IPlayer, tx: number, ty: number, radius: number): boolean {
    try {
      const e = p.entity;
      const dx = e.x / TILE - (tx + 0.5), dy = e.y / TILE - (ty + 0.5);
      return dx * dx + dy * dy <= radius * radius;
    } catch { return false; }
  }

  /** (authority) Every ~0.5 s: live objectives + story sightings. */
  poll(dt: number): void {
    this.pollT += dt;
    if (this.pollT < 0.5) return;
    this.pollT = 0;
    for (const s of SIGHTINGS) {
      if (this.game.flags.has(s.flag)) continue;
      for (const p of this.players()) {
        let mapId = '';
        try { mapId = p.mapId; } catch { continue; }
        if (mapId !== s.map) continue;
        const sp = this.spotOf(s.map, s.spot);
        if (sp && this.near(p, sp.tx, sp.ty, s.radius)) { this.game.flags.set(s.flag, true); break; }
      }
    }
    this.refreshLive();
  }

  /** (authority) Finish a quest if every objective is met. */
  checkComplete(id: string, by?: PlayerId): void {
    const def = this.def(id), e = this.store.value.q[id];
    if (!def || !e || e.state !== 'active') return;
    if (!def.objectives.every((o, i) => (e.progress[i] ?? 0) >= objectiveTotal(o))) return;
    this.complete(id, by);
  }

  /** (authority) Complete now: rewards, chain, events. */
  complete(id: string, by?: PlayerId): void {
    const def = this.def(id);
    if (!def) return;
    const e = this.store.value.q[id];
    if (e?.state === 'done') return;
    if (!e) {
      this.store.update((d) => { d.seq += 1; d.q[id] = { state: 'active', progress: def.objectives.map(() => 0), started: this.game.clock.dayIndex, seq: d.seq }; });
    }
    const whoId = by ?? this.store.value.q[id]?.last;
    const who = whoId ? this.game.players?.get(whoId) : undefined;
    const day = this.game.clock.dayIndex;
    this.store.update((d) => {
      const x = d.q[id]!;
      x.state = 'done';
      x.done = day;
      x.progress = def.objectives.map((o) => objectiveTotal(o));
      delete x.expires;
    });
    for (const r of def.rewards ?? []) {
      try { grantReward(this.game, r, who, { source: `quest:${id}`, title: def.title }); } catch (err) { this.game.debug.log('quests', 'reward failed', id, err); }
    }
    this.game.events.emit('quest:completed', { quest: id });
    for (const n of def.next ?? []) this.start(n);
    this.autoStart();
  }

  /** (authority) Morning: lapse timed quests kindly. */
  expire(): string[] {
    const today = this.game.clock.dayIndex;
    const gone: string[] = [];
    for (const [id, e] of Object.entries(this.store.value.q)) {
      if (e.state === 'active' && e.expires !== undefined && today >= e.expires) gone.push(id);
    }
    if (!gone.length) return gone;
    for (const id of gone) {
      const def = this.def(id);
      const giver = def?.giver ? this.game.content.npcs.find(def.giver)?.name ?? def.giver : null;
      const text = giver ? `${giver} found what they needed elsewhere. No harm done.` : `"${def?.title ?? id}" has lapsed. No harm done.`;
      for (const p of this.players()) p.notify(text, { icon: 'ui.icon.quest', kind: 'info' });
    }
    this.store.update((d) => {
      for (const id of gone) {
        delete d.q[id];
        d.expired[id] = today;
        // Generated requests vanish entirely; their notes are long gone from the board.
        if (d.dyn[id]) delete d.dyn[id];
      }
    });
    for (const id of gone) this.game.events.emit('quest:expired', { quest: id });
    return gone;
  }

  /** (authority) Track first meetings for 'npc:met'. */
  onTalked(player: PlayerId, npc: string): void {
    if (this.store.value.met[npc]) return;
    this.store.patch(['met', npc], true);
    this.game.events.emit('npc:met', { player, npc });
  }

  noteFloor(floor: number): void {
    if (floor > this.store.value.deepest) this.store.patch(['deepest'], floor);
  }

  private players(): IPlayer[] {
    try { return this.game.players?.all() ?? []; } catch { return []; }
  }
}
