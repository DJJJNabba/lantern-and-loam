/**
 * The festival controller: the day flow (notice → setup → open → ceremony → end), activity rounds (actions), decor and
 * crowd tracking, rewards. Authority mutates the shared store `festivals`; every client reads it.
 */
import type { Game } from '@/core/game';
import { ActionError } from '@/core/net';
import type { IPlayer } from '@/core/player';
import type { FestivalDef, ScheduleStop } from '@/core/schema';
import type { IRng } from '@/core/services';
import type { Dir, Json, PlayerId, Unsub } from '@/core/types';
import type { IMap, Spot } from '@/core/world';
import {
  CEREMONY_LEAD, EVENING, SETUP_LEAD, addDays, festivalOn, freshActive, initialState, phaseAt, rankRows,
  type ActiveFestival, type FestState, type RunMeta,
} from './store';
import type { ActivityDef, BoardRow, CrowdApi, DecorApi, FestivalCtx, FestivalModule, FestivalReward } from './types';

/** Seconds of 3-2-1 before a round's clock starts. */
export const COUNTDOWN = 3;
/** Latency grace for a client's round time (s). */
const SLACK = 1.5;

export interface BannerMsg { text: string; speaker?: string; ms?: number; kind?: 'open' | 'line' | 'results' | 'end' }
export interface BarkMsg { npc: string; text: string }
export interface SayMsg { npc: string; pages: string[] }
export interface ResultsMsg { festival: string; boards: { activity: string; title: string; rows: BoardRow[] }[] }

type Store = { value: Readonly<FestState>; update(fn: (d: FestState) => void): void; onChange(fn: () => void): Unsub };

export class Festivals {
  readonly modules = new Map<string, FestivalModule>();
  readonly store: Store;
  /** Client hooks set by the UI layer. */
  onBanner: (m: BannerMsg) => void = () => {};
  onBark: (m: BarkMsg) => void = () => {};
  onSay: (m: SayMsg) => void = () => {};
  onPlay: (a: { activity: string }) => void = () => {};
  onHost: (a: { npc: string }) => void = () => {};
  onResults: (m: ResultsMsg) => void = () => {};
  onShop: (a: { shop: string }) => void = () => {};
  onScene: (a: { scene: string; vars?: Record<string, Json> }) => void = () => {};

  readonly sendBanner: (m: BannerMsg, to?: { map?: string; player?: PlayerId }) => void;
  readonly sendBark: (m: BarkMsg, to?: { map?: string; player?: PlayerId }) => void;
  readonly sendSay: (m: SayMsg, to?: { player?: PlayerId }) => void;
  readonly sendPlay: (m: { activity: string }, to?: { player?: PlayerId }) => void;
  readonly sendHost: (m: { npc: string }, to?: { player?: PlayerId }) => void;
  readonly sendResults: (m: ResultsMsg, to?: { map?: string; player?: PlayerId }) => void;
  readonly sendShop: (m: { shop: string }, to?: { player?: PlayerId }) => void;
  readonly sendScene: (m: { scene: string; vars?: Record<string, Json> }, to?: { player?: PlayerId }) => void;

  readonly joinAction: (a: { activity: string }) => Promise<{ ok: boolean }>;
  readonly inputAction: (a: { activity: string; input: Json; t: number }) => Promise<{ score: number | null; done: boolean }>;
  readonly finishAction: (a: { activity: string }) => Promise<void>;
  readonly hostAction: (a: { npc: string }) => Promise<void>;

  private secAcc = 0;

  constructor(readonly game: Game) {
    this.store = game.state.shared<FestState>('festivals', initialState, { version: 1 }) as unknown as Store;
    const net = game.net;
    this.sendBanner = net.signal<BannerMsg>('festivals.banner', (m) => this.onBanner(m));
    this.sendBark = net.signal<BarkMsg>('festivals.bark', (m) => this.onBark(m));
    this.sendSay = net.signal<SayMsg>('festivals.say', (m) => this.onSay(m));
    this.sendPlay = net.signal<{ activity: string }>('festivals.play', (m) => this.onPlay(m));
    this.sendHost = net.signal<{ npc: string }>('festivals.host', (m) => this.onHost(m));
    this.sendResults = net.signal<ResultsMsg>('festivals.results', (m) => this.onResults(m));
    this.sendShop = net.signal<{ shop: string }>('festivals.shop', (m) => this.onShop(m));
    this.sendScene = net.signal<{ scene: string; vars?: Record<string, Json> }>('festivals.scene', (m) => this.onScene(m));
    this.joinAction = net.action('festivals.join', (ctx, a: { activity: string }) => this.join(ctx.player, String(a?.activity)));
    this.inputAction = net.action('festivals.input', (ctx, a: { activity: string; input: Json; t: number }) =>
      this.input(ctx.player, String(a?.activity), a?.input ?? null, Number(a?.t) || 0));
    this.finishAction = net.action('festivals.finish', (ctx, a: { activity: string }) => { this.finishRun(ctx.player.id, String(a?.activity), true); });
    this.hostAction = net.action('festivals.host', (ctx, a: { npc: string }) => { this.sendHost({ npc: String(a?.npc) }, { player: ctx.player.id }); });
  }

  // ================================================================ lookups
  register(m: FestivalModule): void { this.modules.set(m.id, m); }
  def(id: string): FestivalDef | undefined { return this.game.content.festivals.find(id); }
  get active(): Readonly<ActiveFestival> | null { return this.store.value.active; }
  module(id: string | undefined): FestivalModule | undefined { return id ? this.modules.get(id) : undefined; }
  activity(fid: string, aid: string): ActivityDef<any> | undefined { return this.module(fid)?.activities.find((a) => a.id === aid); }
  today(): FestivalDef | undefined {
    const c = this.game.clock;
    return festivalOn(this.game.content.festivals.all(), c.season, c.day);
  }
  /** Active and open (or in its ceremony) for players. */
  isOpen(id?: string): boolean {
    const a = this.active;
    return !!a && (a.phase === 'open' || a.phase === 'ceremony') && (!id || a.id === id);
  }
  venue(): string | null { const a = this.active; return a ? (this.def(a.id)?.map ?? null) : null; }

  // ================================================================ ctx
  ctx(def: FestivalDef): FestivalCtx {
    const game = this.game;
    const self = this;
    const mapOf = (id?: string): IMap | null => {
      const mid = id ?? def.map;
      try { return game.world?.hasMap(mid) ? game.world.map(mid) : null; } catch { return null; }
    };
    const decor: DecorApi = {
      place(type, tx, ty, state, opts) {
        const m = mapOf(opts?.map);
        if (!m) return null;
        if (!game.content.objects.has(type)) { game.debug.log('festivals', `unknown object ${type}`); return null; }
        if (!m.canPlace(type, tx, ty)) {
          if (!opts?.force) return null;
          return null;
        }
        const o = m.placeObject(type, tx, ty, { ...(state ?? {}), fixed: true, festival: def.id });
        if (!o) return null;
        self.store.update((d) => { d.active?.decor.push({ map: m.id, uid: o.uid }); });
        return o.uid;
      },
      row(type, x0, x1, y, state, opts) {
        let n = 0;
        for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) if (decor.place(type, x, y, state, opts) !== null) n++;
        return n;
      },
      remove(uid, map) {
        const m = mapOf(map);
        if (m?.object(uid)) m.removeObject(uid);
        self.store.update((d) => { if (d.active) d.active.decor = d.active.decor.filter((x) => x.uid !== uid); });
      },
      spot(name, tx, ty, facing, map) {
        const m = mapOf(map);
        if (!m || m.spot(name)) return;
        self.addSpot(m, { name, tx, ty, ...(facing ? { facing } : {}) });
        self.store.update((d) => { d.active?.spots.push({ map: m.id, name, tx, ty, ...(facing ? { facing } : {}) }); });
      },
      string(from, to, style, opts) {
        const map = opts?.map ?? def.map;
        const s = { map, x0: from[0] * 16 + 8, y0: from[1] * 16 + 14, x1: to[0] * 16 + 8, y1: to[1] * 16 + 14, style, sag: opts?.sag ?? 10, h: opts?.h ?? 26 };
        self.store.update((d) => { d.active?.strings.push(s); });
      },
      free(tx, ty, r = 4, map) {
        const m = mapOf(map);
        if (!m) return null;
        for (let k = 0; k <= r; k++) for (let dy = -k; dy <= k; dy++) for (let dx = -k; dx <= k; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== k) continue;
          const x = tx + dx, y = ty + dy;
          if (m.inBounds(x, y) && m.isFree(x, y)) return { tx: x, ty: y };
        }
        return null;
      },
    };
    const crowd: CrowdApi = {
      place(npc, spot, opts) {
        const home = game.content.npcs.find(npc)?.home;
        const start = opts?.from ?? Math.max(360, def.hours[0] - SETUP_LEAD);
        const stops: ScheduleStop[] = [
          { time: start, map: opts?.map ?? def.map, spot, ...(opts?.facing ? { facing: opts.facing } : {}), ...(opts?.doing ? { doing: opts.doing } : {}) },
        ];
        if (home) stops.push({ time: def.hours[1] + 20, map: home.map, spot: home.spot });
        crowd.plan(npc, stops);
      },
      plan(npc, stops) {
        if (!game.systems.has('npc') || !game.content.npcs.find(npc)) return;
        try { game.systems.get('npc').overrideSchedule(npc, stops); } catch (e) { game.debug.log('festivals', 'override failed', npc, e); return; }
        self.store.update((d) => { if (d.active && !d.active.crowd.includes(npc)) d.active.crowd.push(npc); });
      },
      release(npc) {
        if (game.systems.has('npc')) { try { game.systems.get('npc').overrideSchedule(npc, null); } catch { /* */ } }
        self.store.update((d) => { if (d.active) d.active.crowd = d.active.crowd.filter((x) => x !== npc); });
      },
      get ids() { return self.active?.crowd ?? []; },
    };
    let rng: IRng | null = null;
    return {
      game, def, id: def.id,
      get map() { return mapOf(); },
      get rng() { return (rng ??= game.rng.stream(`festival:${def.id}:${game.clock.dayIndex}`)); },
      decor, crowd,
      get data() { return (self.active?.data ?? {}) as Readonly<Record<string, Json>>; },
      update(fn) { self.store.update((d) => { if (d.active) fn(d.active.data); }); },
      announce(text, opts) { self.sendBanner({ text, ...(opts?.speaker ? { speaker: opts.speaker } : {}), ms: opts?.ms ?? 4200, kind: 'line' }, { map: def.map }); if (opts?.sfx) self.sfxAt(def, opts.sfx); },
      bark(npc, text) { self.sendBark({ npc, text }, { map: def.map }); },
      reward(player, r) { self.reward(player, r); },
      players() { return game.players.all().filter((p) => safeMap(p) === def.map); },
      allPlayers() { return game.players.all(); },
      board(activity) { return self.board(def.id, activity); },
      scene(player, scene, vars) { self.sendScene({ scene, ...(vars ? { vars } : {}) }, { player: typeof player === 'string' ? player : player.id }); },
    };
  }

  /** Add a spot to a live map instance (festival-only). */
  private addSpot(m: IMap, s: Spot): void {
    const list = m.spots as Spot[];
    if (Array.isArray(list) && !list.some((x) => x.name === s.name)) list.push({ ...s });
  }
  private dropSpot(m: IMap, name: string): void {
    const list = m.spots as Spot[];
    if (!Array.isArray(list)) return;
    const i = list.findIndex((x) => x.name === name);
    if (i >= 0) list.splice(i, 1);
  }

  private sfxAt(def: FestivalDef, id: string): void {
    try {
      const host = this.module(def.id)?.host;
      const e = host && this.game.systems.has('npc') ? this.game.systems.get('npc').entity(host) : undefined;
      this.game.audio?.sfx(id, e ? { x: e.x, y: e.y, mapId: e.mapId } : {});
    } catch { /* audio optional */ }
  }

  // ================================================================ rewards
  reward(player: IPlayer | PlayerId, r: FestivalReward): void {
    const game = this.game;
    const p = typeof player === 'string' ? game.players.get(player) : player;
    if (!p) return;
    const got: string[] = [];
    for (const it of r.items ?? []) {
      const def = game.content.items.find(it.id);
      if (!def) { game.debug.log('festivals', `reward: unknown item ${it.id}`); continue; }
      const qty = Math.max(1, it.qty ?? 1);
      let left = qty;
      try { left = p.give(it.id, qty, { ...(it.quality ? { quality: it.quality } : {}), source: 'festival' }); } catch { left = qty; }
      if (left > 0) {
        try {
          const e = p.entity;
          const svc = game.players as unknown as { spawnDrop?: (m: string, x: number, y: number, s: { id: string; qty: number; quality?: number }) => unknown };
          svc.spawnDrop?.(p.mapId, e.x, e.y, { id: it.id, qty: left, ...(it.quality ? { quality: it.quality } : {}) });
        } catch { /* no world */ }
      }
      got.push(`${qty > 1 ? `${qty} ` : ''}${def.name}`);
    }
    if (r.friendship && game.systems.has('npc')) {
      const npc = game.systems.get('npc');
      for (const [id, pts] of Object.entries(r.friendship)) { try { npc.addFriendship(p, id, pts, 'festival'); } catch { /* */ } }
    }
    for (const f of r.flags ?? []) { try { game.flags.set(f, true); } catch { /* */ } }
    if (r.buff) { try { p.addBuff(r.buff, 'festival'); } catch { /* */ } }
    const note = r.note ?? (got.length ? `Festival prize: ${got.join(', ')}` : '');
    if (note) { try { p.notify(note, { kind: 'good', icon: r.items?.[0]?.id ?? 'ui.icon.star' }); } catch { /* */ } }
  }

  // ================================================================ board
  board(fid: string, aid: string): BoardRow[] {
    const a = this.active;
    const act = this.activity(fid, aid);
    if (!act) return [];
    const rows: Omit<BoardRow, 'place'>[] = [];
    const fmt = (s: number): string => (act.format ? act.format(s) : String(s));
    if (a && a.id === fid) {
      for (const [pid, b] of Object.entries(a.board[aid] ?? {})) rows.push({ id: pid, name: b.name, score: b.score, player: true, text: fmt(b.score) });
      for (const r of a.rivals[aid] ?? []) rows.push({ id: r.npc, name: this.game.content.npcs.find(r.npc)?.name ?? r.npc, score: r.score, player: false, text: fmt(r.score) });
    }
    return rankRows(rows, !!act.lowerWins);
  }

  // ================================================================ day flow (authority)
  /** Called on day:start and on session start. */
  morning(): void {
    if (!this.game.net.isAuthority) return;
    const c = this.game.clock;
    // Stale festival from another day (loaded save / skipped close) → clean.
    if (this.active && this.active.day !== c.dayIndex) this.cleanup(true);
    // "What to bring" notice two mornings before.
    const ahead = addDays(c.season, c.day, 2);
    const soon = festivalOn(this.game.content.festivals.all(), ahead.season, ahead.day);
    if (soon) this.notice(soon);
    const today = this.today();
    if (today) {
      const host = this.module(today.id)?.host;
      for (const p of this.game.players.all()) {
        try { p.notify(`${today.name} today — ${this.where(today)}, ${this.game.clock.format(today.hours[0])} to ${this.game.clock.format(today.hours[1])}.`, { kind: 'info', icon: 'ui.icon.lantern' }); } catch { /* */ }
      }
      void host;
    }
    this.check();
  }

  private where(def: FestivalDef): string {
    const m = this.game.content.maps.find(def.map);
    if (def.map === 'kettlewick') return def.id === 'mistblossom_viewing' ? 'the Hundred Steps' : def.id === 'firefly_vigil' ? 'along the Kettle' : 'Kettlewick square';
    return m?.name ?? def.map;
  }

  private notice(def: FestivalDef): void {
    const key = `${def.id}:${this.game.clock.year}`;
    if (this.store.value.notices.includes(key)) return;
    this.store.update((d) => { d.notices.push(key); if (d.notices.length > 32) d.notices.shift(); });
    const id = `festival_notice_${def.id}`;
    if (this.game.systems.has('quests') && this.game.content.mail.has(id)) {
      try { this.game.systems.get('quests').sendMail(id, { now: true }); } catch (e) { this.game.debug.log('festivals', 'notice mail failed', e); }
    }
  }

  /** Advance the flow to whatever the clock says (idempotent). */
  check(): void {
    if (!this.game.net.isAuthority) return;
    const def = this.today();
    const a = this.active;
    if (a && (!def || a.id !== def.id)) { this.cleanup(true); return; }
    if (!def || !this.module(def.id)) return;
    const ph = phaseAt(def, this.game.clock.minutes);
    if (ph === 'before') return;
    if (ph === 'over') { if (a) this.end(); return; }
    if (!a) this.setup(def);
    if ((ph === 'open' || ph === 'ceremony') && this.active?.phase === 'setup') this.openNow(def);
    if (ph === 'ceremony' && this.active?.phase === 'open') this.ceremony(def);
    this.beats(def);
  }

  /** (authority) Every 10 game minutes: the module's own tick while open. */
  tick(minutes: number): void {
    const a = this.active;
    if (!a || a.phase === 'setup') return;
    const def = this.def(a.id);
    const mod = this.module(a.id);
    if (!def || !mod?.tick) return;
    try { mod.tick(this.ctx(def), minutes); } catch (e) { this.game.debug.log('festivals', 'tick failed', e); }
  }

  /** (authority) Dress the venue and gather the village. */
  setup(def: FestivalDef): void {
    const mod = this.module(def.id);
    if (!mod) return;
    if (this.active) this.cleanup(true);
    this.store.update((d) => { d.active = freshActive(def, this.game.clock.dayIndex, this.game.clock.year); });
    const ctx = this.ctx(def);
    try { mod.setup(ctx); } catch (e) { this.game.debug.log('festivals', `setup ${def.id} failed`, e); }
    // Rivals for the boards.
    const rivals: Record<string, { npc: string; score: number }[]> = {};
    for (const act of mod.activities) {
      try { const r = act.rivals?.(ctx); if (r?.length) rivals[act.id] = r.filter((x) => this.game.content.npcs.has(x.npc) || !this.game.content.npcs.size); } catch (e) { this.game.debug.log('festivals', 'rivals failed', e); }
    }
    this.store.update((d) => { if (d.active) d.active.rivals = rivals; });
  }

  private openNow(def: FestivalDef): void {
    this.store.update((d) => { if (d.active) d.active.phase = 'open'; });
    try { this.game.flags.set(`festival.${def.id}.held`, true); } catch { /* */ }
    this.game.events.emit('festival:start', { festival: def.id });
    this.sendBanner({ text: def.name, kind: 'open', ms: 5200 }, { map: def.map });
    this.sfxAt(def, 'festival.cheer');
  }

  private beats(def: FestivalDef): void {
    const mod = this.module(def.id);
    const a = this.active;
    if (!mod?.timeline || !a || a.phase === 'setup') return;
    const now = this.game.clock.minutes;
    for (const b of mod.timeline) {
      if (now < b.at || a.beats.includes(b.id)) continue;
      this.store.update((d) => { d.active?.beats.push(b.id); });
      // Beats long past (load / time skip) are marked but not replayed, except the last hour's.
      if (now - b.at > 60) continue;
      try { b.run(this.ctx(def)); } catch (e) { this.game.debug.log('festivals', `beat ${b.id} failed`, e); }
    }
  }

  /** (authority) The closing ceremony: results + prizes. */
  ceremony(def: FestivalDef): void {
    const mod = this.module(def.id);
    if (!mod || !this.active) return;
    // Close every open round first.
    for (const [aid, runs] of Object.entries(this.active.runs)) for (const pid of Object.keys(runs)) if (!runs[pid]!.done) this.finishRun(pid, aid, false);
    this.store.update((d) => { if (d.active) d.active.phase = 'ceremony'; });
    const ctx = this.ctx(def);
    const boards: ResultsMsg['boards'] = [];
    const wins: Record<string, string> = {};
    for (const act of mod.activities) {
      if (act.unranked) continue;
      const rows = this.board(def.id, act.id);
      if (!rows.some((r) => r.player)) continue;
      boards.push({ activity: act.id, title: act.title, rows: rows.slice(0, 6) });
      if (rows[0]) {
        wins[act.id] = rows[0].name;
        if (rows[0].player) { try { this.game.flags.set(`festival.${def.id}.won.${act.id}`, true); } catch { /* */ } }
      }
      if (!this.active.awarded.includes(act.id)) {
        this.store.update((d) => { d.active?.awarded.push(act.id); });
        try { act.award?.(ctx, rows); } catch (e) { this.game.debug.log('festivals', `award ${act.id} failed`, e); }
      }
    }
    this.store.update((d) => {
      const h = (d.history[def.id] ??= []);
      h.push({ year: this.game.clock.year, wins });
      while (h.length > 5) h.shift();
    });
    const host = mod.host;
    this.sendBanner({ text: `${def.name}: the results!`, speaker: host, kind: 'results', ms: 4000 }, { map: def.map });
    if (boards.length) this.sendResults({ festival: def.id, boards }, { map: def.map });
    this.sfxAt(def, 'festival.clap');
  }

  /** (authority) Close the festival: prizes (if not yet), cleanup, everyone home, time jump. */
  end(): void {
    const a = this.active;
    if (!a) return;
    const def = this.def(a.id);
    if (def && a.phase !== 'ceremony') this.ceremony(def);
    const anyoneThere = def ? this.game.players.all().some((p) => safeMap(p) === def.map) : false;
    this.cleanup(false);
    if (def) {
      this.game.events.emit('festival:end', { festival: def.id });
      this.sendBanner({ text: `${def.name} is over. Everyone drifts home.`, kind: 'end', ms: 3800 }, { map: def.map });
      const now = this.game.clock.minutes;
      if (anyoneThere && def.hours[1] < EVENING && now < EVENING && this.game.systems.has('day')) {
        void this.game.systems.get('day').passTime(EVENING - now, 'The lanterns are packed away and the village drifts home.').catch(() => {});
      }
    }
  }

  /** (authority) Remove tracked decor, spots, crowd overrides; clear the active record. */
  cleanup(silent: boolean): void {
    const a = this.active;
    if (!a) return;
    const def = this.def(a.id);
    const mod = this.module(a.id);
    if (def && mod?.teardown) { try { mod.teardown(this.ctx(def)); } catch (e) { this.game.debug.log('festivals', 'teardown failed', e); } }
    const cur = this.active;
    if (!cur) return;
    const w = this.game.world;
    for (const d of cur.decor) {
      try { if (w?.hasMap(d.map)) { const m = w.map(d.map); if (m.object(d.uid)) m.removeObject(d.uid); } } catch (e) { this.game.debug.log('festivals', 'decor remove failed', e); }
    }
    for (const s of cur.spots) { try { if (w?.hasMap(s.map)) this.dropSpot(w.map(s.map), s.name); } catch { /* */ } }
    if (this.game.systems.has('npc')) for (const npc of cur.crowd) { try { this.game.systems.get('npc').overrideSchedule(npc, null); } catch { /* */ } }
    this.store.update((d) => { d.active = null; });
    void silent;
  }

  /** (authority, session start) Re-apply runtime spots after a load (maps were rebuilt). */
  restore(): void {
    const a = this.active;
    if (!a || !this.game.world) return;
    for (const s of a.spots) { try { if (this.game.world.hasMap(s.map)) this.addSpot(this.game.world.map(s.map), { name: s.name, tx: s.tx, ty: s.ty, ...(s.facing ? { facing: s.facing as Dir } : {}) }); } catch { /* */ } }
  }

  // ================================================================ rounds (authority)
  joinable(fid: string, act: ActivityDef<unknown>, def: FestivalDef): boolean {
    const now = this.game.clock.minutes;
    const [a, b] = act.window ?? [def.hours[0], def.hours[1] - CEREMONY_LEAD];
    return this.isOpen(fid) && this.active?.phase === 'open' && now >= a && now < b;
  }

  /** Scored tries left for a player (Infinity for practice-able activities after the last scored try). */
  triesLeft(fid: string, aid: string, pid: PlayerId): number {
    const act = this.activity(fid, aid);
    if (!act) return 0;
    const used = this.active?.runs[aid]?.[pid]?.n ?? 0;
    return Math.max(0, (act.tries ?? 1) - used);
  }

  join(player: IPlayer, aid: string): { ok: boolean } {
    const a = this.active;
    if (!a || !this.isOpen()) throw new ActionError('There is no festival on right now.');
    const def = this.def(a.id)!;
    const act = this.activity(a.id, aid);
    if (!act) throw new ActionError('That is not part of this festival.', 'bad_args');
    if (!this.joinable(a.id, act, def)) {
      const [w0] = act.window ?? def.hours;
      throw new ActionError(this.game.clock.minutes < w0 ? `${act.title} starts at ${this.game.clock.format(w0)}.` : `${act.title} is finished for today.`);
    }
    const prev = a.runs[aid]?.[player.id];
    if (prev && !prev.done) { this.sendPlay({ activity: aid }, { player: player.id }); return { ok: true }; }
    const left = this.triesLeft(a.id, aid, player.id);
    if (left <= 0 && !act.practice) throw new ActionError(`You've had your turn at ${act.title}.`);
    const ctx = this.ctx(def);
    const r = act.begin(ctx, player) as Json;
    const meta: RunMeta = { r, t0: this.game.now + COUNTDOWN, done: false, score: null, n: (prev?.n ?? 0) + (left > 0 ? 1 : 0), ...(left <= 0 ? { practice: true } : {}) };
    this.store.update((d) => {
      if (!d.active) return;
      (d.active.runs[aid] ??= {})[player.id] = meta;
    });
    this.sendPlay({ activity: aid }, { player: player.id });
    return { ok: true };
  }

  private elapsedOf(m: Readonly<RunMeta>): number { return this.game.now - m.t0; }

  input(player: IPlayer, aid: string, input: Json, t: number): { score: number | null; done: boolean } {
    const a = this.active;
    if (!a) throw new ActionError('The festival is over.', 'stale');
    const act = this.activity(a.id, aid);
    const meta = a.runs[aid]?.[player.id];
    if (!act || !meta) throw new ActionError('You are not playing that.', 'stale');
    if (meta.done) return { score: meta.score, done: true };
    const auth = this.elapsedOf(meta);
    const el = Math.max(0, Math.min(Number.isFinite(t) ? t : auth, auth + SLACK));
    if (act.input) {
      const def = this.def(a.id)!;
      const ctx = this.ctx(def);
      // The handler works on a copy OUTSIDE any store update, so it may call ctx.update / ctx.reward / decor freely
      // (nested store updates are not safe); the run is written back afterwards. A throw leaves the run unchanged.
      const r = JSON.parse(JSON.stringify(meta.r ?? null)) as unknown;
      act.input(ctx, player, r as never, input, el);
      this.store.update((d) => {
        const m = d.active?.runs[aid]?.[player.id];
        if (m) m.r = r as never;
      });
    }
    const after = this.active?.runs[aid]?.[player.id];
    if (after && this.roundOver(act, after, Math.max(el, auth))) this.finishRun(player.id, aid, false);
    const fin = this.active?.runs[aid]?.[player.id];
    return { score: fin ? (fin.done ? fin.score : act.score(fin.r as never)) : null, done: !!fin?.done };
  }

  private roundOver(act: ActivityDef<unknown>, m: Readonly<RunMeta>, elapsed: number): boolean {
    try {
      if (act.isDone) return act.isDone(m.r as never, elapsed);
      return !!act.seconds && elapsed >= act.seconds;
    } catch { return true; }
  }

  /** (authority) Score a round, put it on the board, per-round rewards. */
  finishRun(pid: PlayerId, aid: string, byPlayer: boolean): void {
    const a = this.active;
    const meta = a?.runs[aid]?.[pid];
    if (!a || !meta || meta.done) return;
    const act = this.activity(a.id, aid);
    if (!act) return;
    let score = 0;
    try { score = act.score(meta.r as never); } catch (e) { this.game.debug.log('festivals', 'score failed', e); }
    const player = this.game.players.get(pid);
    const name = player?.name ?? pid;
    this.store.update((d) => {
      const m = d.active?.runs[aid]?.[pid];
      if (!m || !d.active) return;
      m.done = true; m.score = score;
      if (!m.practice && !act.unranked) {
        const b = (d.active.board[aid] ??= {});
        const prev = b[pid];
        const better = !prev || (act.lowerWins ? score < prev.score : score > prev.score);
        if (better) b[pid] = { score, name };
      }
    });
    void byPlayer;
    const def = this.def(a.id);
    if (def && player && !meta.practice) {
      try { act.finish?.(this.ctx(def), player, this.active!.runs[aid]![pid]!.r as never, score); } catch (e) { this.game.debug.log('festivals', `finish ${aid} failed`, e); }
    }
    this.game.events.emit('festivals:round', { player: pid, activity: aid, festival: a.id, score });
  }

  /** (authority) Once a second: time out rounds, follow the clock. */
  simulate(dt: number): void {
    this.secAcc += dt;
    if (this.secAcc < 1) return;
    this.secAcc = 0;
    const a = this.active;
    if (!a) return;
    for (const [aid, runs] of Object.entries(a.runs)) {
      const act = this.activity(a.id, aid);
      if (!act) continue;
      for (const [pid, m] of Object.entries(runs)) {
        if (m.done) continue;
        const el = this.elapsedOf(m);
        // A player who left the session, or a round long abandoned, is closed.
        const gone = !this.game.players.get(pid);
        const limit = act.seconds ? act.seconds + 2 * SLACK : 600;
        if (gone || el > limit || (act.isDone && this.roundOver(act, m, el - SLACK))) this.finishRun(pid, aid, false);
      }
    }
  }
}

export function safeMap(p: IPlayer): string | null { try { return p.mapId; } catch { return null; } }

declare module '@/core/events' {
  interface GameEvents {
    /** (authority) A player's festival round was scored. */
    'festivals:round': { player: PlayerId; activity: string; festival: string; score: number };
  }
}

export type { Game };
