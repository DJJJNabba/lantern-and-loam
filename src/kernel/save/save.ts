/**
 * ISave + session start. A save file = every persistent store (hub snapshot) + registered slices (the world model).
 *   key 'save:<slot>' -> SaveFile JSON, key 'meta:<slot>' -> SaveMeta JSON (cheap list()),
 *   key 'bak:<slot>'  -> the previous SaveFile (IndexedDB only; used when the main copy is damaged).
 * Session start (new / load / join) always ends with: [beforeStart hooks] -> systems.start() in order -> 'game:ready'.
 * Robustness: damaged slots are listed with `damaged: true` (never thrown from list()), loading one falls back to its
 * backup, a full disk drops backups and retries, then fails with a SaveError('quota') and 'save:failed'.
 */
import type { IEventBus } from '@/core/events';
import type { Game, GameSystem } from '@/core/game';
import type { Store } from '@/core/net';
import type { ISave, SaveMeta } from '@/core/services';
import type { Json, Unsub } from '@/core/types';
import type { Net } from '../net';
import { hashString, type Rng } from '../rng';
import type { StateHub } from '../state/hub';
import type { StateSnapshot } from '../state/types';
import type { SaveBackend } from './backends';

export const SAVE_FORMAT = 'lantern-loam-save';
/** v1: first format. v2: `slices` always present, `meta.playtime`/`meta.version` normalised. */
export const SAVE_VERSION = 2;

export interface SaveFile { format: typeof SAVE_FORMAT; version: number; meta: SaveMeta; state: StateSnapshot; slices: Record<string, Json> }
export interface SessionState { name: string; farm: string; seed: number; look: Json; playtime: number; created: number }
export interface Slice { save(): Json; load(data: Json | undefined): void }
export type StartKind = 'new' | 'load' | 'join' | 'throwaway';
/** Runs after state is hydrated (and `newGame` hooks ran) and before any system `start()`. */
export type BeforeStartHook = (info: { kind: StartKind; isNew: boolean }) => void | Promise<void>;

/** A save failure with a machine-readable reason (`quota`, `damaged`, `missing`, `version`, `format`, `authority`). */
export class SaveError extends Error {
  constructor(readonly code: 'quota' | 'damaged' | 'missing' | 'version' | 'format' | 'authority', message: string) { super(message); this.name = 'SaveError'; }
}

/** Upgrades of the save FILE format (store shapes migrate per store via StoreOpts.migrate). Key = version upgraded FROM. */
const FILE_MIGRATIONS: Record<number, (f: SaveFile) => SaveFile> = {
  1: (f) => {
    const session = (f.state?.shared?.session?.value ?? {}) as Partial<SessionState>;
    const meta = { ...f.meta };
    if (typeof meta.playtime !== 'number' || !Number.isFinite(meta.playtime)) meta.playtime = Math.round(Number(session.playtime) || 0);
    return { ...f, version: 2, meta: { ...meta, version: 2 }, slices: f.slices ?? {} };
  },
};

/** Register an upgrade from save file version `from` to `from + 1` (kernel use; also tests). */
export function registerSaveMigration(from: number, fn: (f: SaveFile) => SaveFile): void { FILE_MIGRATIONS[from] = fn; }

export interface SaveDeps {
  game: () => Game;
  hub: StateHub;
  net: Net;
  rng: Rng;
  events: IEventBus;
  /** Initialised systems in dependency order. */
  systems: () => readonly GameSystem[];
  backend: () => Promise<SaveBackend>;
  report: (where: string, err: unknown) => void;
  now?: () => number;
}

export class SaveService implements ISave {
  readonly session: Store<SessionState>;
  private readonly slices = new Map<string, Slice>();
  private readonly beforeStartFns = new Set<BeforeStartHook>();
  private slot: string | null = null;
  private sessionStart = 0;
  private _active = false;
  private _isNew = false;
  private _starting = false;
  private writing: Promise<void> = Promise.resolve();
  private readonly now: () => number;

  constructor(private readonly d: SaveDeps) {
    this.now = d.now ?? (() => Date.now());
    this.session = d.hub.shared<SessionState>('session', () => ({ name: 'Farmer', farm: 'Farm', seed: 1, look: {}, playtime: 0, created: 0 }));
  }

  get currentSlot(): string | null { return this.slot; }
  /** A session has started (state is ready, systems started). */
  get active(): boolean { return this._active; }
  /** A session start is in progress (between hydrate and 'game:ready'). */
  get starting(): boolean { return this._starting; }
  get isNew(): boolean { return this._isNew; }
  /** Total playtime of the running session in seconds (saved value + time since the last save/start). */
  get playtime(): number { return this.session.value.playtime + (this._active ? Math.max(0, (this.now() - this.sessionStart) / 1000) : 0); }

  registerSlice(id: string, slice: Slice): void {
    if (this.slices.has(id)) console.warn(`[save] slice "${id}" registered twice - replacing`);
    this.slices.set(id, slice);
  }

  /**
   * Hook that runs after state is hydrated and before systems `start()` (transports, services that need state).
   * Awaited in registration order; a throwing hook is reported and does not stop the session.
   */
  beforeStart(fn: BeforeStartHook): Unsub { this.beforeStartFns.add(fn); return () => this.beforeStartFns.delete(fn); }

  /** Every slot, newest first. Never throws for damaged data: such slots come back with `damaged: true`. */
  async list(): Promise<SaveMeta[]> {
    const b = await this.d.backend();
    const out: SaveMeta[] = [];
    const saveSlots = new Set((await b.keys('save:')).map((k) => k.slice(5)));
    const seen = new Set<string>();
    for (const k of await b.keys('meta:')) {
      const slot = k.slice(5);
      seen.add(slot);
      try {
        const raw = await b.get(k);
        const m = raw ? (JSON.parse(raw) as SaveMeta) : null;
        if (!isMeta(m)) throw new Error('slot summary is unreadable');
        if (!saveSlots.has(slot)) out.push({ ...m, slot, damaged: true, error: 'save data is missing' });
        else out.push({ ...m, slot });
      } catch (e) {
        out.push(damagedMeta(slot, errMsg(e)));
      }
    }
    // Saves whose summary is missing (interrupted write): rebuild it from the file.
    for (const slot of saveSlots) {
      if (seen.has(slot)) continue;
      try {
        const raw = await b.get(`save:${slot}`);
        const f = parseSaveFile(raw ?? '');
        const meta = { ...f.meta, slot };
        await b.set(`meta:${slot}`, JSON.stringify(meta)).catch(() => {});
        out.push(meta);
      } catch (e) { out.push(damagedMeta(slot, errMsg(e))); }
    }
    return out.sort((a, b2) => (b2.savedAt || 0) - (a.savedAt || 0));
  }

  /** (authority) Write all persistent stores + slices to a slot. Concurrent calls are serialised. */
  save(slot: string | undefined = this.slot ?? undefined, auto = false): Promise<void> {
    const run = this.writing.then(() => this.writeSlot(slot, auto), () => this.writeSlot(slot, auto));
    this.writing = run.catch(() => {});
    return run;
  }

  private async writeSlot(slot: string | undefined, auto: boolean): Promise<void> {
    if (!this.d.net.isAuthority) throw new SaveError('authority', '[save] only the authority can save');
    const id = slot ?? newSlotId();
    const file = this.buildFile(id);
    const data = JSON.stringify(file);
    const b = await this.d.backend();
    try {
      if (b.kind === 'indexeddb') {
        const prev = await b.get(`save:${id}`).catch(() => null);
        if (prev && isParsable(prev)) await b.set(`bak:${id}`, prev).catch(() => {});
      }
      await this.writeWithQuotaFallback(b, `save:${id}`, data);
      await this.writeWithQuotaFallback(b, `meta:${id}`, JSON.stringify(file.meta));
    } catch (e) {
      const err = isQuotaError(e) ? new SaveError('quota', 'Not enough storage space to save the game. Export your save or free some space.') : e;
      this.d.events.emit('save:failed', { slot: id, auto, reason: err instanceof SaveError ? err.code : 'error', message: errMsg(err) });
      throw err;
    }
    this.slot = id;
    this.d.events.emit('save:written', { slot: id, auto });
  }

  private async writeWithQuotaFallback(b: SaveBackend, key: string, value: string): Promise<void> {
    try { await b.set(key, value); return; } catch (e) { if (!isQuotaError(e)) throw e; }
    // Full: drop every backup copy, then retry once.
    for (const k of await b.keys('bak:')) await b.delete(k).catch(() => {});
    await b.set(key, value);
  }

  async load(slot: string): Promise<void> {
    if (this.d.net.mode === 'guest') throw new Error('[save] cannot load a save while joined to another game');
    const b = await this.d.backend();
    const raw = await b.get(`save:${slot}`);
    let file: SaveFile;
    try {
      if (!raw) throw new SaveError('missing', `[save] no save in slot "${slot}"`);
      file = parseSaveFile(raw);
    } catch (e) {
      const bak = await b.get(`bak:${slot}`).catch(() => null);
      let recovered: SaveFile | null = null;
      if (bak) { try { recovered = parseSaveFile(bak); } catch { recovered = null; } }
      if (!recovered) {
        if (raw) await this.markDamaged(b, slot, errMsg(e));
        throw e instanceof SaveError ? e : new SaveError('damaged', errMsg(e));
      }
      this.d.report(`save:${slot}`, new Error(`main copy damaged (${errMsg(e)}); loaded the backup`));
      file = recovered;
    }
    this.d.hub.hydrate(file.state);
    for (const [id, s] of this.slices) this.safe(`slice:${id}.load`, () => s.load(file.slices[id]));
    this.slot = slot;
    await this.begin(false, 'load');
  }

  async delete(slot: string): Promise<void> {
    const b = await this.d.backend();
    await b.delete(`save:${slot}`);
    await b.delete(`meta:${slot}`);
    await b.delete(`bak:${slot}`).catch(() => {});
    if (this.slot === slot) this.slot = null;
  }

  async newGame(opts: { name: string; farm: string; look?: Json; seed?: number }, throwaway = false): Promise<void> {
    if (!this.d.net.isAuthority) throw new SaveError('authority', '[save] only the authority can start a new game');
    const seed = (opts.seed ?? Math.floor(Math.random() * 0x7fffffff)) >>> 0;
    this._starting = true;
    this.d.hub.resetAll();
    this.session.reset({ name: opts.name, farm: opts.farm, seed, look: opts.look ?? {}, playtime: 0, created: this.now() });
    this.d.rng.reseed(daySeed(seed, 0));
    for (const [id, s] of this.slices) this.safe(`slice:${id}.load`, () => s.load(undefined));
    const game = this.d.game();
    for (const sys of this.d.systems()) if (sys.newGame) this.safe(`system:${sys.id}.newGame`, () => sys.newGame!(game));
    this.slot = throwaway ? null : newSlotId();
    await this.begin(true, throwaway ? 'throwaway' : 'new');
    if (!throwaway) await this.save(this.slot!).catch((e) => this.d.report('save:initial', e));
  }

  /**
   * Guest join (used by the multiplayer transport): apply the host snapshot + slices, then start systems.
   * The transport must have called net.setMode('guest', id) first.
   */
  async startFromSnapshot(snapshot: StateSnapshot, slices: Record<string, Json> = {}): Promise<void> {
    this._starting = true;
    this.d.hub.hydrate(snapshot);
    for (const [id, s] of this.slices) this.safe(`slice:${id}.load`, () => s.load(slices[id]));
    this.slot = null;
    await this.begin(false, 'join');
  }

  /** Slice data for a joining guest (host side). */
  sliceData(): Record<string, Json> {
    const out: Record<string, Json> = {};
    for (const [id, s] of this.slices) this.safe(`slice:${id}.save`, () => { out[id] = s.save(); });
    return out;
  }

  async exportSlot(slot: string): Promise<string> {
    const raw = await (await this.d.backend()).get(`save:${slot}`);
    if (!raw) throw new SaveError('missing', `[save] no save in slot "${slot}"`);
    parseSaveFile(raw); // refuse to export damaged data
    return raw;
  }

  async importSlot(json: string): Promise<SaveMeta> {
    const file = parseSaveFile(json);
    const b = await this.d.backend();
    let id = file.meta.slot || newSlotId();
    if (await b.get(`save:${id}`)) id = newSlotId();
    file.meta = { ...file.meta, slot: id };
    delete file.meta.damaged; delete file.meta.error;
    await this.writeWithQuotaFallback(b, `save:${id}`, JSON.stringify(file));
    await this.writeWithQuotaFallback(b, `meta:${id}`, JSON.stringify(file.meta));
    return file.meta;
  }

  /** Build the save file for the current state (also used for exports/tests). */
  buildFile(slot: string): SaveFile {
    const now = this.now();
    const playtime = this.session.value.playtime + Math.max(0, (now - this.sessionStart) / 1000);
    this.sessionStart = now;
    this.session.patch(['playtime'], Math.round(playtime));
    const g = this.d.game() as Partial<Game>;
    const clock = g.clock;
    const meta: SaveMeta = {
      slot, name: this.session.value.name, farm: this.session.value.farm,
      date: clock ? clock.date : { year: 1, season: 'spring', day: 1 },
      money: g.wallet?.money ?? 0, playtime: Math.round(playtime), savedAt: now, version: SAVE_VERSION,
    };
    const slices: Record<string, Json> = {};
    for (const [id, s] of this.slices) this.safe(`slice:${id}.save`, () => { slices[id] = s.save(); });
    return { format: SAVE_FORMAT, version: SAVE_VERSION, meta, state: this.d.hub.snapshot(undefined, { persistOnly: true }), slices };
  }

  /**
   * End the session (quit to title): no slot, not active, every store back to `initial()`, slices emptied
   * (`load(undefined)`). Systems are not called; listen to 'session:end' to tear down.
   */
  end(): void {
    this._active = false;
    this._starting = false;
    this._isNew = false;
    this.slot = null;
    if (this.d.net.isAuthority) this.d.hub.resetAll();
    for (const [id, s] of this.slices) this.safe(`slice:${id}.load`, () => s.load(undefined));
  }

  private async markDamaged(b: SaveBackend, slot: string, error: string): Promise<void> {
    try {
      const raw = await b.get(`meta:${slot}`);
      const m = raw ? (JSON.parse(raw) as SaveMeta) : null;
      const meta = isMeta(m) ? { ...m, damaged: true, error } : damagedMeta(slot, error);
      await b.set(`meta:${slot}`, JSON.stringify(meta));
    } catch { /* listing still shows it as damaged */ }
  }

  private async begin(isNew: boolean, kind: StartKind): Promise<void> {
    const game = this.d.game();
    this._starting = true;
    try {
      this.d.hub.addPlayer(this.d.net.localId);
      this.d.rng.reseed(daySeed(this.session.value.seed, game.clock?.dayIndex ?? 0));
      for (const fn of [...this.beforeStartFns]) {
        try { await fn({ kind, isNew }); } catch (e) { this.d.report('save.beforeStart', e); }
      }
      this.sessionStart = this.now();
      for (const sys of this.d.systems()) if (sys.start) this.safe(`system:${sys.id}.start`, () => sys.start!(game));
      this._active = true;
      this._isNew = isNew;
    } finally { this._starting = false; }
    this.d.events.emit('game:ready', { mode: this.d.net.mode, isNew });
  }

  private safe(where: string, fn: () => void): void {
    try { fn(); } catch (e) { this.d.report(where, e); }
  }
}

/** Per-day authority rng seed. */
export const daySeed = (seed: number, dayIndex: number): number => hashString(`day:${dayIndex}`, seed);

export function newSlotId(): string {
  return `slot-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
}

/** Parse + validate + migrate a save file. Throws a SaveError with a readable message. */
export function parseSaveFile(raw: string): SaveFile {
  let f: SaveFile;
  try { f = JSON.parse(raw) as SaveFile; } catch { throw new SaveError('damaged', '[save] save data is damaged (not valid JSON)'); }
  if (!f || typeof f !== 'object' || f.format !== SAVE_FORMAT) throw new SaveError('format', '[save] not a Lantern & Loam save file');
  if (typeof f.version !== 'number' || !f.state || typeof f.state !== 'object' || !f.meta || typeof f.meta !== 'object') throw new SaveError('damaged', '[save] save data is damaged (missing sections)');
  if (f.version > SAVE_VERSION) throw new SaveError('version', `[save] save version ${f.version} is newer than this game (${SAVE_VERSION})`);
  while (f.version < SAVE_VERSION) {
    const m = FILE_MIGRATIONS[f.version];
    if (!m) throw new SaveError('version', `[save] no migration from save version ${f.version}`);
    f = m(f);
  }
  f.slices ??= {};
  f.state.shared ??= {};
  f.state.players ??= {};
  return f;
}

export function isQuotaError(e: unknown): boolean {
  const x = e as { name?: string; code?: number; message?: string } | null;
  if (!x) return false;
  return x.name === 'QuotaExceededError' || x.name === 'NS_ERROR_DOM_QUOTA_REACHED' || x.code === 22 || x.code === 1014
    || /quota/i.test(x.message ?? '');
}

function isMeta(m: unknown): m is SaveMeta {
  const x = m as SaveMeta | null;
  return !!x && typeof x === 'object' && typeof x.name === 'string' && !!x.date && typeof x.date === 'object';
}
function isParsable(raw: string): boolean { try { parseSaveFile(raw); return true; } catch { return false; } }
function damagedMeta(slot: string, error: string): SaveMeta {
  return { slot, name: 'Damaged save', farm: '', date: { year: 1, season: 'spring', day: 1 }, money: 0, playtime: 0, savedAt: 0, version: 0, damaged: true, error };
}
function errMsg(e: unknown): string { return e instanceof Error ? e.message : String(e); }
