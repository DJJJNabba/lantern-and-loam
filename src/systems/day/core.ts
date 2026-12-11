/**
 * DayCore: the day system's authoritative logic - stores, shipping, the nightly sale, the summary gate, collapse
 * records, level-up detection and time helpers. UI modules (ui-*.ts, crate.ts) read its stores and call its actions.
 */
import type { Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import { ActionError, type Store } from '@/core/net';
import { DAY_END_MIN, type GameDate, type ItemStack, type PlayerId, type Season, type Unsub } from '@/core/types';
import { pickWisdom, recordNight, totalShipment } from './ledger';
import { categoryOfDef, parseSellPerk, shippable, stackValue, unitValue } from './value';
import type { LedgerState, LevelUp, NightState, ShipCategory, ShipEntry, ShipmentState, SummaryReport, ValueModifier } from './types';

/** Seconds the morning waits for players who have not dismissed the summary. */
export const SUMMARY_TIMEOUT = 90;
/** Most the shared purse loses to 02:00 / exhaustion collapses in one night, however many players collapse. */
export const NIGHT_COLLAPSE_CAP = 250;
/** ...and at most this share of the purse as it stood at the night's first collapse (one collapse costs 10 %). */
export const NIGHT_COLLAPSE_SHARE = 0.15;
/** Tiles from a crate within which the crate screen can ship. */
export const CRATE_REACH = 3;
const NIGHT_FROM: Record<Season, number> = { spring: 19 * 60, summer: 20 * 60, autumn: 18 * 60 + 30, winter: 18 * 60 };

interface PassPayload { text: string; minutes: number; player?: PlayerId }

export class DayCore {
  readonly shipment: Store<ShipmentState>;
  readonly ledger: Store<LedgerState>;
  readonly night: Store<NightState>;
  private readonly mods: ValueModifier[] = [];
  /** Authority-only: the pending summary gate (a promise the clock awaits; never saved). */
  private gate: { resolve: () => void; age: number; dayIndex: number } | null = null;
  /** Authority-only scratch between a 'collapse' wallet change and the poll that records it. */
  private pendingLoss: number[] = [];
  private gateCheckAcc = 0;
  private readonly sendPass: (p: PassPayload, to?: { player?: PlayerId }) => void;
  /** Local listeners for the pass-time overlay (UI). */
  readonly passListeners: ((p: PassPayload) => void)[] = [];

  readonly actions: {
    ship: (a: { slot?: number; qty?: number; uid?: number }) => Promise<{ value: number }>;
    unship: (a: Record<string, never>) => Promise<{ id: string; qty: number }>;
    dismiss: (a: { dayIndex: number }) => Promise<{ ok: boolean }>;
  };

  constructor(readonly game: Game) {
    this.shipment = game.state.shared<ShipmentState>('day.shipment', () => ({ entries: [], seq: 0 }), { version: 1 });
    this.ledger = game.state.shared<LedgerState>('day.ledger', () => ({ days: [], lifetime: {}, total: 0, lastSold: -1 }), { version: 1 });
    this.night = game.state.shared<NightState>('day.night', () => ({ phase: 'day', report: null, dismissed: {}, dawnLevels: {}, collapses: {} }), { version: 1 });
    this.sendPass = game.net.signal<PassPayload>('day.pass', (p) => {
      if (p.player && p.player !== game.net.localId) return;
      for (const fn of this.passListeners) { try { fn(p); } catch (e) { this.log('pass listener', e); } }
    });

    const ship = game.net.action<{ slot?: number; qty?: number; uid?: number }, { value: number }>('day.ship', (ctx, a) => {
      const slot = Number.isInteger(a?.slot) ? Number(a.slot) : ctx.player.hotbar;
      if (!this.nearCrate(ctx.player, a?.uid)) throw new ActionError('You need to be at the shipping crate.', 'reach');
      return this.shipFromSlot(ctx.player, slot, a?.qty, a?.uid);
    });
    const unship = game.net.action<Record<string, never>, { id: string; qty: number }>('day.unship', (ctx) => {
      if (!this.nearCrate(ctx.player)) throw new ActionError('You need to be at the shipping crate.', 'reach');
      return this.unshipLast(ctx.player);
    });
    const dismiss = game.net.action<{ dayIndex: number }, { ok: boolean }>('day.dismiss', (ctx, a) => {
      const n = this.night.value;
      if (n.phase !== 'summary' || !n.report || (a?.dayIndex !== undefined && a.dayIndex !== n.report.dayIndex)) return { ok: false };
      if (!n.dismissed[ctx.player.id]) this.night.patch(['dismissed', ctx.player.id], true);
      this.checkGate();
      return { ok: true };
    });
    this.actions = { ship, unship, dismiss };

    game.events.onAuthority('money:change', (e) => { if (e.reason === 'collapse' && e.delta < 0) this.capCollapseFee(-e.delta); });
    game.events.onAuthority('day:end', (e) => this.onDayEnd(e.date), -100);
    game.events.onAuthority('day:summary', (e) => this.onSummary(e.dayIndex), 0);
    game.events.onAuthority('day:start', (e) => this.onMorning(e.dayIndex), -10);
    game.events.onAuthority('player:leave', () => this.checkGate());
    game.events.on('state:player', (e) => { if (!e.joined && game.net.isAuthority) this.checkGate(); });
  }

  log(...a: unknown[]): void { try { this.game.debug?.log('day', ...a); } catch { /* no debug */ } }
  find = (id: string) => this.game.content?.items?.find(id);

  // ------------------------------------------------------------------ valuation
  addValueModifier(fn: ValueModifier): Unsub {
    this.mods.push(fn);
    return () => { const i = this.mods.indexOf(fn); if (i >= 0) this.mods.splice(i, 1); };
  }
  private readonly perkMod: ValueModifier = (_stack, def, by) => {
    if (!by || !this.game.systems.has('skills')) return 1;
    const skills = this.game.systems.get('skills');
    let mult = 1;
    for (const sk of this.game.content?.skills?.all() ?? []) {
      for (const lv of sk.levels ?? []) {
        if (!lv.perk) continue;
        const p = parseSellPerk(lv.perk);
        if (p && p.match(def) && skills.hasPerk(by, lv.perk)) mult *= p.mult;
      }
    }
    return mult;
  };
  private allMods(): ValueModifier[] { return [this.perkMod, ...this.mods]; }
  valueFor(stack: ItemStack, by: PlayerId | null): number { return stackValue(stack, this.find, this.allMods(), by); }
  unitFor(stack: ItemStack, by: PlayerId | null): number { return unitValue(stack, this.find, this.allMods(), by); }
  canShip(stack: ItemStack | null | undefined): boolean { return !!stack && stack.qty > 0 && shippable(this.find(stack.id)); }
  categoryOf = (id: string): ShipCategory => categoryOfDef(this.find(id));
  /** Value of everything in the crate right now. */
  crateTotal(): number { return this.shipment.value.entries.reduce((s, e) => s + this.valueFor(e.stack, e.by), 0); }

  // ------------------------------------------------------------------ shipping (authority)
  ship(stack: ItemStack, by?: IPlayer | PlayerId | null): void {
    if (!this.canShip(stack)) throw new ActionError('That cannot be shipped.', 'unsellable');
    const pid = by == null ? null : typeof by === 'string' ? by : by.id;
    const clean: ItemStack = { id: stack.id, qty: Math.floor(stack.qty), ...(stack.quality ? { quality: stack.quality } : {}), ...(stack.meta ? { meta: JSON.parse(JSON.stringify(stack.meta)) } : {}) };
    this.shipment.update((d) => { d.entries.push({ stack: clean, by: pid }); d.seq++; });
  }

  shipFromSlot(p: IPlayer, slot: number, qty?: number, uid?: number): { value: number } {
    const stack = p.inventory.get(slot);
    if (!stack) throw new ActionError('Nothing there.', 'bad_args');
    if (!this.canShip(stack)) throw new ActionError('The crate will not take that.', 'unsellable');
    const n = Math.max(1, Math.min(stack.qty, Math.floor(qty ?? stack.qty)));
    const part: ItemStack = { ...stack, qty: n };
    p.inventory.set(slot, n >= stack.qty ? null : { ...stack, qty: stack.qty - n });
    this.ship(part, p);
    const value = this.valueFor(part, p.id);
    this.bumpCrate(p, part, value, uid);
    return { value };
  }

  /** Index of the most recent crate entry this player shipped (-1 = none). */
  lastShippedBy(pid: PlayerId): number {
    const entries = this.shipment.value.entries;
    for (let i = entries.length - 1; i >= 0; i--) if (entries[i]!.by === pid) return i;
    return -1;
  }

  /**
   * Take back the caller's OWN most recent stack (QA-COOP-11 design call: a shipped stack goes back only to the player
   * who shipped it; other players' stacks stay in the crate, the screen greys them with the shipper's name). Entries
   * shipped by nobody in particular (`by: null`, scripted) can be taken back by anyone.
   */
  unshipLast(p: IPlayer): { id: string; qty: number } {
    const entries = this.shipment.value.entries;
    if (!entries.length) throw new ActionError('The crate is empty.', 'empty');
    let i = this.lastShippedBy(p.id);
    if (i < 0) {
      const last = entries.length - 1;
      if (entries[last]!.by !== null) {
        const who = this.game.players?.get(entries[last]!.by!)?.name ?? 'someone else';
        throw new ActionError(`Nothing of yours is in the crate. Only ${who} can take that back.`, 'not_yours');
      }
      i = last;
    }
    const e = entries[i]!;
    if (p.inventory.room(e.stack) < e.stack.qty) throw new ActionError('No room in your bag.', 'full');
    this.shipment.update((d) => { d.entries.splice(i, 1); d.seq++; });
    p.inventory.add({ ...e.stack });
    return { id: e.stack.id, qty: e.stack.qty };
  }

  /** Is the player at a shipping crate? (No world = headless tests: yes.) */
  nearCrate(p: IPlayer, uid?: number): boolean {
    const w = (this.game as Partial<Game>).world;
    if (!w) return true;
    let map;
    try { map = w.map(p.mapId); } catch { return true; }
    const crates = uid !== undefined ? [map.object(uid)].filter((o) => !!o && w.objectDef(o.type).behavior === 'shipping') : map.objectsOf('shipping');
    const e = p.entity;
    if (!e) return crates.length > 0;
    const ptx = Math.floor(e.x / 16), pty = Math.floor((e.y - 1) / 16);
    return crates.some((o) => {
      const def = w.objectDef(o!.type);
      const [fw, fh] = def.size ?? [1, 1];
      const dx = Math.max(o!.tx - ptx, 0, ptx - (o!.tx + fw - 1)), dy = Math.max(o!.ty - pty, 0, pty - (o!.ty + fh - 1));
      return Math.max(dx, dy) <= CRATE_REACH;
    });
  }

  /** Cosmetic replication: bump the crate object's state so every client pops the lid and arcs the item in. */
  private bumpCrate(p: IPlayer, stack: ItemStack, value: number, uid?: number): void {
    const w = (this.game as Partial<Game>).world;
    if (!w) return;
    try {
      const map = w.map(p.mapId);
      let crate = uid !== undefined ? map.object(uid) : undefined;
      if (!crate) {
        const e = p.entity;
        const all = map.objectsOf('shipping');
        crate = all.sort((a, b) => Math.hypot(a.tx * 16 - e.x, a.ty * 16 - e.y) - Math.hypot(b.tx * 16 - e.x, b.ty * 16 - e.y))[0];
      }
      if (!crate) return;
      const seq = (Number(crate.state.seq) || 0) + 1;
      map.patchObject(crate, { seq, last: stack.id, lastQ: stack.quality ?? 0, lastValue: value, fx: Math.round(p.entity?.x ?? 0), fy: Math.round(p.entity?.y ?? 0) });
    } catch (e) { this.log('bumpCrate', e); }
  }

  // ------------------------------------------------------------------ night (authority)
  private playerIds(): PlayerId[] {
    try { const all = this.game.players?.all() ?? []; if (all.length) return all.map((p) => p.id); } catch { /* none */ }
    return [this.game.net.localId];
  }

  /**
   * (authority) QA-COOP-12 design call: the players provider charges every collapsing player (10 % of the purse, at
   * most 250, never below zero), but one night costs the SHARED purse at most 15 % of what it held at the first
   * collapse (and never more than NIGHT_COLLAPSE_CAP): four friends passing out together are not punished four
   * times, yet staying out still costs something. The excess is refunded at once (reason 'collapse_refund').
   */
  private capCollapseFee(charge: number): void {
    const di = this.game.clock.dayIndex;
    const fee = this.night.value.fee;
    const tonight = fee && fee.dayIndex === di ? fee : null;
    const before = tonight?.total ?? 0;
    // the night's cap is fixed at the first collapse: 15 % of the purse as it stood then, at most NIGHT_COLLAPSE_CAP
    const cap = tonight?.cap ?? Math.min(NIGHT_COLLAPSE_CAP, Math.floor(((this.game.wallet?.money ?? 0) + charge) * NIGHT_COLLAPSE_SHARE));
    const allowed = Math.max(0, Math.min(charge, cap - before));
    const refund = charge - allowed;
    if (refund > 0) { try { this.game.wallet.add(refund, 'collapse_refund'); } catch (e) { this.log('collapse refund failed', e); } }
    this.night.patch(['fee'], { dayIndex: di, total: before + allowed, cap });
    this.pendingLoss.push(allowed);
  }

  /** Record collapses the players provider applied (it charges the penalty; we only remember it for the morning note). */
  pollCollapses(): void {
    if (!this.game.net.isAuthority) return;
    let players: IPlayer[] = [];
    try { players = this.game.players?.all() ?? []; } catch { return; }
    const di = this.game.clock.dayIndex;
    for (const p of players) {
      if (!p.collapsed) continue;
      const rec = this.night.value.collapses[p.id];
      if (rec && rec.dayIndex === di) continue;
      const lost = this.pendingLoss.shift() ?? 0;
      this.night.patch(['collapses', p.id], { dayIndex: di, map: p.mapId || '', lost, reason: this.game.clock.minutes >= DAY_END_MIN ? 'late' : 'exhausted' });
    }
  }

  private levelsOf(pid: PlayerId): Record<string, number> {
    if (!this.game.systems.has('skills')) return {};
    const skills = this.game.systems.get('skills');
    const out: Record<string, number> = {};
    for (const sk of this.game.content?.skills?.all() ?? []) { try { out[sk.id] = skills.level(pid, sk.id); } catch { /* ignore */ } }
    return out;
  }
  private snapshotLevels(): void {
    if (!this.game.systems.has('skills')) return;
    const all: Record<PlayerId, Record<string, number>> = {};
    for (const pid of this.playerIds()) all[pid] = this.levelsOf(pid);
    this.night.patch(['dawnLevels'], all);
  }
  private levelUps(): LevelUp[] {
    if (!this.game.systems.has('skills')) return [];
    const out: LevelUp[] = [];
    for (const pid of this.playerIds()) {
      const dawn = this.night.value.dawnLevels[pid] ?? {};
      const now = this.levelsOf(pid);
      const name = this.game.players?.get(pid)?.name ?? 'Farmer';
      for (const [skill, level] of Object.entries(now)) {
        if (dawn[skill] !== undefined && level > dawn[skill]) {
          out.push({ player: pid, name, skill, skillName: this.game.content.skills.find(skill)?.name ?? skill, level });
        }
      }
    }
    return out;
  }

  /** 'day:end' (authority, late): sell the crate into the wallet, ledger it, build tonight's report. */
  onDayEnd(date: GameDate): void {
    this.pollCollapses();
    const dayIndex = this.game.clock.dayIndex;
    const before = this.game.wallet?.money ?? 0;
    let lines: SummaryReport['lines'] = [];
    let total = 0;
    if (this.ledger.value.lastSold !== dayIndex) {
      const t = totalShipment(this.shipment.value.entries, (e) => this.valueFor(e.stack, e.by), this.categoryOf);
      lines = t.lines; total = t.total;
      if (t.total > 0) this.game.wallet?.add(t.total, 'shipping');
      this.ledger.update((d) => recordNight(d, dayIndex, date, t));
      this.shipment.update((d) => { d.entries = []; d.seq++; });
      for (const p of t.perStack) {
        this.game.events.emit('item:shipped', { item: p.stack.id, qty: p.stack.qty, quality: p.stack.quality ?? 0, value: p.value });
      }
    } else this.log('day:end: night', dayIndex, 'already sold');
    let wisdom: string | null = null;
    try { wisdom = pickWisdom(this.game.content?.lore?.all() ?? [], this.game.rng.stream(`day.wisdom:${dayIndex}`).next()); } catch { wisdom = null; }
    const report: SummaryReport = {
      dayIndex, date: { ...date }, lines, total, before, after: this.game.wallet?.money ?? before + total,
      forecast: this.game.clock.tomorrow, wisdom, levelUps: this.levelUps(),
    };
    this.night.update((d) => { d.report = report; d.dismissed = {}; });
  }

  /** 'day:summary' (authority): show the summary everywhere and wait for everyone (or the timeout). */
  onSummary(dayIndex: number): Promise<void> {
    this.night.update((d) => { d.phase = 'summary'; d.dismissed = {}; });
    // Headless authority (no UI): nobody can press a button here, so the local player counts as having read it.
    if (!(this.game as Partial<Game>).ui) this.night.patch(['dismissed', this.game.net.localId], true);
    return new Promise<void>((resolve) => {
      this.gate = { resolve, age: 0, dayIndex };
      this.checkGate();
    });
  }

  checkGate(): void {
    const g = this.gate;
    if (!g || !this.game.net.isAuthority) return;
    const dismissed = this.night.value.dismissed;
    const all = this.playerIds().every((id) => dismissed[id]);
    if (!all && g.age < SUMMARY_TIMEOUT) return;
    if (!all) this.log('summary timed out; continuing without', this.playerIds().filter((id) => !dismissed[id]));
    this.gate = null;
    this.night.patch(['phase'], 'day');
    g.resolve();
  }

  /** (authority, every frame) Advance the gate timeout. */
  tick(dt: number): void {
    if (!this.gate) return;
    this.gate.age += dt;
    this.gateCheckAcc += dt;
    if (this.gateCheckAcc >= 0.25) { this.gateCheckAcc = 0; this.checkGate(); }
  }

  private onMorning(dayIndex: number): void {
    this.snapshotLevels();
    const stale = Object.entries(this.night.value.collapses).filter(([, r]) => r.dayIndex < dayIndex - 1).map(([pid]) => pid);
    if (stale.length) this.night.update((d) => { for (const pid of stale) delete d.collapses[pid]; });
  }

  /** start() on the authority: a summary left open in a save is stale. */
  onStart(): void {
    if (!this.game.net.isAuthority) return;
    if (this.night.value.phase !== 'day') this.night.patch(['phase'], 'day');
    if (!Object.keys(this.night.value.dawnLevels).length) this.snapshotLevels();
  }

  // ------------------------------------------------------------------ time helpers
  isNight(): boolean {
    const m = this.game.clock.minutes;
    return m >= NIGHT_FROM[this.game.clock.season] || m < 6 * 60;
  }
  minutesUntil(hhmm: number): number {
    const h = Math.floor(hhmm / 100), mm = hhmm % 100;
    let target = h * 60 + mm;
    if (target < 6 * 60) target += 24 * 60;
    return target - this.game.clock.minutes;
  }
  async passTime(minutes: number, text = 'Time passes...', opts: { player?: PlayerId } = {}): Promise<void> {
    if (!this.game.net.isAuthority) throw new Error('[day] passTime is authority-only');
    const m = Math.max(0, Math.round(minutes));
    this.sendPass({ text, minutes: m, ...(opts.player ? { player: opts.player } : {}) }, opts.player ? { player: opts.player } : undefined);
    if (m > 0) this.game.clock.advance(m);
  }
}
