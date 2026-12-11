/**
 * AudioEngine - the live `IAudio` implementation (WebAudio). See README.md for usage and conventions.
 */
import type { IAudio, ISettings, SfxOpts } from '@/core/services';
import type { AmbienceDef, MusicDef, SfxDef } from '@/core/schema/audio';
import { AmbiencePlayer } from './ambience';
import { buildGraph, sliderToGain, type Bus, type Graph } from './graph';
import { MusicStack, crossfadePlan, restSeconds, type MusicOpts, type RestOpts } from './music-control';
import { sfxDuration } from './recipe';
import { SongPlayer } from './sequencer';
import { playSfx, type SfxVoice } from './sfx';

export interface DefSource<T> { find(id: string | null | undefined): T | undefined; all(): readonly T[] }

export interface AudioEngineOpts {
  sfx: DefSource<SfxDef>;
  music: DefSource<MusicDef>;
  ambience: DefSource<AmbienceDef>;
  settings?: ISettings;
  log?: (...args: unknown[]) => void;
  /** Attach first-gesture unlock + tab-visibility listeners (default true in browsers). */
  listen?: boolean;
  /**
   * Render through the real engine into this context (an OfflineAudioContext driven with suspend/resume by a tool):
   * no listeners, no timer, always "unlocked"; call tick() yourself.
   */
  context?: BaseAudioContext;
}

/** Extra controls beyond IAudio (reach them with `audioExt(game)`). */
export interface AudioExt extends IAudio {
  /** Set music dynamic layers (e.g. { night: 1, rain: 0.5 }); unspecified layers keep their level. */
  layers(levels: Record<string, number>, opts?: { fade?: number }): void;
  readonly layerLevels: Readonly<Record<string, number>>;
  /**
   * Hook for multiplayer mirroring of world-positioned sfx: called for every positioned sfx WITHOUT `local: true`,
   * before the unlock / mute / unknown-id checks (so a host with locked audio still mirrors). Throttled per id.
   */
  onPositional?: (id: string, opts: SfxOpts) => void;
  /** Stop music, ambience and all sfx voices (session end). */
  stopAll?(fade?: number): void;
  /** Ids played that do not exist (for tools / debug overlay). */
  missing(): string[];
  /** Base track (what the atmosphere director wants). `rest` = silence between passes (outdoors). */
  music(id: string | null, opts?: MusicOpts): void;
  /**
   * Push a music override (cutscene, festival, boss, shop ...) over the base track; same `key` replaces in place.
   * `id: null` pushes silence. Returns the key. The director keeps setting the base underneath without fighting it.
   */
  pushMusic(id: string | null, opts?: MusicOpts & { key?: string }): string;
  /** Pop an override (by key, or the top one); music returns to what is below. */
  popMusic(key?: string, opts?: { fade?: number }): void;
  /** Keys on the override stack, bottom first (debug). */
  readonly musicStack: readonly string[];
  /** Is the current track resting between passes (silence on purpose)? */
  readonly resting: boolean;
  /** Play a cue over the music, ducking it meanwhile (see IAudio.sting). */
  sting(id: string, opts?: { duck?: number }): void;
  /** Optional tap: called for every sfx() call (after mirroring), for measurement tools. */
  tap?: ((kind: 'sfx' | 'music' | 'sting' | 'ambience', id: string, opts?: unknown) => void) | null;
  /** Active sfx voices (debug). */
  readonly voices: number;
  readonly context: AudioContext | null;
}

interface Voice extends SfxVoice { id: string; priority: number }

const VOL_DEFAULT: Record<Bus, number> = { master: 0.85, music: 0.7, sfx: 0.85, ambience: 0.7 };
const VOL_KEY = (b: Bus) => `audio.${b}`;

/** Positional model: full volume within NEAR px, inverse-square-ish rolloff, smooth fade to silence at FAR px. */
const NEAR = 48, ROLL = 110, FAR = 420, PAN_SPAN = 180;
/** Distance muffling: a lowpass that closes from MUFFLE_OPEN Hz at NEAR to MUFFLE_FAR Hz at FAR. */
const MUFFLE_OPEN = 18000, MUFFLE_FAR = 2400;

const smooth = (e0: number, e1: number, x: number) => { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

export function positional(dx: number, dy: number): { gain: number; pan: number; lowpass: number } {
  const d = Math.hypot(dx, dy);
  if (d >= FAR) return { gain: 0, pan: 0, lowpass: MUFFLE_FAR };
  const k = d <= NEAR ? 1 : 1 / (1 + Math.pow((d - NEAR) / ROLL, 2));
  const fadeFar = 1 - smooth(FAR * 0.6, FAR, d);
  const m = smooth(NEAR, FAR, d);
  return { gain: k * fadeFar, pan: Math.max(-0.85, Math.min(0.85, dx / PAN_SPAN)), lowpass: MUFFLE_OPEN * Math.pow(MUFFLE_FAR / MUFFLE_OPEN, m) };
}

/**
 * Default re-trigger throttle (ms) when neither the def nor the call sets one: footsteps 60, other priority-0
 * (ambient/background) sounds 50, everything else 35.
 */
export function defaultThrottle(def: Pick<SfxDef, 'throttle' | 'priority' | 'tags'>): number {
  if (def.throttle !== undefined) return def.throttle;
  if (def.tags?.includes('step')) return 60;
  if ((def.priority ?? 1) === 0) return 50;
  return 35;
}

/** Window (s) in which repeats of one id count as a pile-up, and the gain each new copy gets: 1, 0.74, 0.59, 0.49 ... */
export const STACK_WINDOW = 0.12;
export const stackGain = (recent: number): number => 1 / (1 + 0.35 * Math.max(0, recent));

export class AudioEngine implements AudioExt {
  private ctx: AudioContext | null = null;
  private g: Graph | null = null;
  private _unlocked = false;
  private readonly vols: Record<Bus, number> = { ...VOL_DEFAULT };
  private readonly voiceList: Voice[] = [];
  private readonly lastPlay = new Map<string, number>();
  private readonly missingIds = new Set<string>();
  private song: SongPlayer | null = null;
  private songId: string | null = null;
  private readonly ctl = new MusicStack();
  /** Every SongPlayer feeds this gain (-> music bus), so stingers can duck songs without ducking themselves. */
  private songBus: GainNode | null = null;
  private rest: RestOpts | null = null;
  private restUntil = -1;
  private sting_: { song: SongPlayer | null; end: number } | null = null;
  tap: ((kind: 'sfx' | 'music' | 'sting' | 'ambience', id: string, opts?: unknown) => void) | null = null;
  private readonly amb = new Map<string, AmbiencePlayer>();
  private ambTarget: Record<string, number> = {};
  private ambFade = 2;
  private readonly layerState: Record<string, number> = {};
  private listenerPos = { x: 0, y: 0, mapId: '', set: false };
  private timer: ReturnType<typeof setInterval> | null = null;
  private readonly maxVoices: number;
  private readonly lite: boolean;
  private offline = false;
  onPositional?: (id: string, opts: SfxOpts) => void;

  constructor(private readonly o: AudioEngineOpts) {
    const nav = typeof navigator !== 'undefined' ? navigator : null;
    this.lite = !!nav && ((nav.maxTouchPoints ?? 0) > 0 || /Android|iPhone|iPad/i.test(nav.userAgent));
    this.maxVoices = this.lite ? 16 : 28;
    for (const b of Object.keys(VOL_DEFAULT) as Bus[]) this.vols[b] = o.settings?.get<number>(VOL_KEY(b), VOL_DEFAULT[b]) ?? VOL_DEFAULT[b];
    o.settings?.onChange((key) => {
      const b = key.startsWith('audio.') ? (key.slice(6) as Bus) : null;
      if (b && b in VOL_DEFAULT) { this.vols[b] = o.settings!.get<number>(key, VOL_DEFAULT[b]); this.applyVolume(b); }
    });
    if (o.context) {
      this.offline = true;
      this.g = buildGraph(o.context, { lite: false });
      this.songBus = o.context.createGain();
      this.songBus.connect(this.g.music);
      for (const b of Object.keys(VOL_DEFAULT) as Bus[]) this.applyVolume(b);
      this._unlocked = true;
      return;
    }
    const Ctor = typeof window !== 'undefined' ? (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext) : undefined;
    if (!Ctor) { this.log('WebAudio unavailable - audio disabled'); return; }
    try {
      this.ctx = new Ctor({ latencyHint: 'interactive' });
      this.g = buildGraph(this.ctx, { lite: this.lite });
      this.songBus = this.ctx.createGain();
      this.songBus.connect(this.g.music);
      for (const b of Object.keys(VOL_DEFAULT) as Bus[]) this.applyVolume(b);
      this._unlocked = this.ctx.state === 'running';
    } catch (e) {
      this.log('could not create AudioContext', e);
      this.ctx = null; this.g = null;
      return;
    }
    if (o.listen !== false && typeof window !== 'undefined') {
      const gesture = () => this.unlock();
      for (const ev of ['pointerdown', 'touchend', 'keydown', 'mousedown']) window.addEventListener(ev, gesture, { capture: true, passive: true });
      document.addEventListener('visibilitychange', () => this.onVisibility());
    }
    this.timer = setInterval(() => this.tick(), 60);
  }

  // ------------------------------------------------------------------ IAudio

  get unlocked(): boolean { return this._unlocked; }
  get currentMusic(): string | null { return this.songId; }
  get musicStack(): readonly string[] { return this.ctl.keys(); }
  get resting(): boolean { return this.restUntil >= 0; }
  get context(): AudioContext | null { return this.ctx; }
  get voices(): number { return this.voiceList.length; }
  get layerLevels(): Readonly<Record<string, number>> { return this.layerState; }

  unlock(): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state === 'closed') return;
    if (typeof document !== 'undefined' && document.hidden) return;
    if (ctx.state === 'running') { this.onUnlocked(); return; }
    ctx.resume().then(() => this.onUnlocked(), () => { /* still locked; next gesture retries */ });
  }

  private onUnlocked(): void {
    if (this._unlocked) return;
    this._unlocked = true;
    // start whatever was requested while locked
    if (this.songId && !this.song) { this.restUntil = -1; this.startSong(this.songId, 1.5); }
    this.applyAmbience(1.5);
  }

  sfx(id: string, opts: SfxOpts = {}): void {
    const positioned = opts.x !== undefined && opts.y !== undefined;
    if (this.tap) { try { this.tap('sfx', id, opts); } catch { /* tools only */ } }
    // Mirror world sounds to other clients BEFORE any local check: a host whose own audio is still locked (no gesture
    // yet), muted or missing the id must still let guests hear it. `local: true` never mirrors.
    if (positioned && !opts.local && this.onPositional) this.mirror(id, opts);
    const g = this.g;
    if (!g || !this._unlocked || !this.live(g)) return;
    const def = this.o.sfx.find(id);
    if (!def) { this.miss('sfx', id); return; }
    const now = g.ctx.currentTime;
    const thr = (opts.throttle ?? defaultThrottle(def)) / 1000;
    const last = this.lastPlay.get(id);
    if (last !== undefined && now - last < thr) return;
    let gain = opts.volume ?? 1;
    let pan = 0;
    let lowpass: number | undefined;
    if (positioned) {
      if (this.listenerPos.set) {
        if (opts.mapId && this.listenerPos.mapId && opts.mapId !== this.listenerPos.mapId) return;
        const p = positional(opts.x! - this.listenerPos.x, opts.y! - this.listenerPos.y);
        if (p.gain < 0.02) return;
        gain *= p.gain;
        pan = p.pan;
        if (p.lowpass < 14000) lowpass = p.lowpass;
      }
    }
    if (gain <= 0.001) return;
    this.lastPlay.set(id, now);
    this.reap(now);
    const prio = def.priority ?? 1;
    // per-id cap
    const same = this.voiceList.filter((v) => v.id === id);
    // pile-up control: quick repeats of one id (coin ticks, harvest runs, 4 players chopping) get progressively
    // quieter instead of summing into a clip
    gain *= stackGain(same.filter((v) => now - v.start < STACK_WINDOW).length);
    if (same.length >= (def.maxVoices ?? 4)) this.steal(same[0], now);
    // global cap: steal the lowest-priority, oldest voice (never one of higher priority than the new sound)
    if (this.voiceList.length >= this.maxVoices) {
      let victim: Voice | null = null;
      for (const v of this.voiceList) if (v.priority <= prio && (!victim || v.priority < victim.priority || (v.priority === victim.priority && v.start < victim.start))) victim = v;
      if (!victim) return;
      this.steal(victim, now);
    }
    const vary = opts.vary ? 1 + (Math.random() * 2 - 1) * opts.vary : 1;
    const voice = playSfx(g, def, now + 0.004, { pitch: (opts.pitch ?? 1) * vary, gain, pan, lowpass });
    this.voiceList.push({ ...voice, id, priority: prio });
    if (def.duck && this.song) this.duck(def.duck.amount, voice.end + (def.duck.hold ?? 0.25), now);
    // dialogue blips: the music steps back while someone is talking (unless a stinger is holding the duck)
    else if (def.tags?.includes('voice') && this.song && !(this.sting_ && now < this.sting_.end)) this.duckSongs(0.3, now + 0.45, now);
  }

  private live(g: Graph): boolean { return this.offline || g.ctx.state === 'running'; }

  private readonly lastMirror = new Map<string, number>();
  private mirror(id: string, opts: SfxOpts): void {
    const t = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const d = this.o.sfx.find(id);
    const thr = opts.throttle ?? (d ? defaultThrottle(d) : 35);
    const last = this.lastMirror.get(id);
    if (last !== undefined && t - last < thr) return;
    this.lastMirror.set(id, t);
    try { this.onPositional!(id, opts); } catch (e) { this.log('onPositional hook failed', e); }
  }

  /** Silence everything now-ish (session end): music, ambience and every playing sfx voice. */
  stopAll(fade = 0.5): void {
    this.ctl.clear();
    this.applyMusic(fade);
    this.stopSting(Math.min(0.3, fade));
    this.ambience({}, { fade });
    const g = this.g;
    if (g) { const now = g.ctx.currentTime; for (const v of [...this.voiceList]) this.steal(v, now); }
  }

  music(id: string | null, opts: MusicOpts = {}): void {
    if (id !== null && !this.o.music.find(id)) { this.miss('music', id); id = null; }
    this.ctl.setBase(id, opts);
    this.applyMusic(opts.fade);
  }

  pushMusic(id: string | null, opts: MusicOpts & { key?: string } = {}): string {
    if (id !== null && !this.o.music.find(id)) { this.miss('music', id); id = null; }
    const key = this.ctl.push(id, opts);
    if (this.tap) { try { this.tap('music', id ?? '(silence)', { push: key }); } catch { /* tools only */ } }
    this.applyMusic(opts.fade);
    return key;
  }

  popMusic(key?: string, opts: { fade?: number } = {}): void {
    const fade = this.ctl.pop(key, opts.fade);
    if (fade !== null) this.applyMusic(fade);
  }

  /** Make the playing track match the top of the stack (or the base). */
  private applyMusic(fade?: number): void {
    const want = this.ctl.want;
    const id = want.id;
    const f = fade ?? want.fade;
    if (id === this.songId) {
      // same track: only the rest policy may change
      const hadRest = !!this.rest;
      this.rest = want.rest;
      if (!this.rest && hadRest) {
        if (this.restUntil >= 0) { this.restUntil = -1; if (id && this._unlocked) this.startSong(id, Math.min(3, f)); }
        else if (this.song) this.song.endBeat = Infinity;
      }
      if (id && this._unlocked && !this.song && this.restUntil < 0) this.startSong(id, f);
      return;
    }
    if (this.tap) { try { this.tap('music', id ?? '(silence)', { fade: f }); } catch { /* tools only */ } }
    const fromBpm = this.song && !this.song.isStopped ? this.song.bpm : null;
    const toDef = id ? this.o.music.find(id) : undefined;
    const plan = crossfadePlan(fromBpm, toDef?.bpm ?? null, f);
    if (this.song) { this.song.stop(plan.outFade); this.song = null; }
    this.songId = id;
    this.rest = want.rest;
    this.restUntil = -1;
    if (id && this._unlocked) this.startSong(id, plan.inFade, plan.inDelay);
  }

  private startSong(id: string, fade: number, delay = 0): void {
    const g = this.g, def = this.o.music.find(id);
    if (!g || !def) return;
    try {
      this.song = new SongPlayer(g, def, g.ctx.currentTime + 0.1 + delay, this.layerState, this.songBus ?? undefined);
      if (this.rest && !this.song.oneShot) this.song.endBeat = this.song.passBeats;
      this.song.fadeIn(fade);
      this.song.scheduleUntil(g.ctx.currentTime + 0.4);
    } catch (e) {
      this.log(`music ${id} failed`, e);
      this.song = null;
    }
  }

  /** Rest handling, called from tick(): end of a pass -> silence for a while -> the track again from the top. */
  private restTick(now: number): void {
    if (this.restUntil >= 0) {
      if (now >= this.restUntil) {
        this.restUntil = -1;
        if (this.songId && this.rest) this.startSong(this.songId, 2.5);
      }
      return;
    }
    const s = this.song;
    if (!s || !this.rest || s.oneShot) return;
    if (s.endBeat === Infinity) {
      // rest switched on mid-song: finish at the next pass boundary
      const plan = s.song.plan;
      const beat = (now - s.startTime) * s.bpm / 60;
      const loopLen = plan.totalBeats - plan.loopStartBeat;
      let end = plan.totalBeats;
      if (beat + 2 > end && loopLen > 0) end += Math.ceil((beat + 2 - end) / loopLen) * loopLen;
      s.endBeat = end;
    }
    if (now >= s.timeOfBeat(s.endBeat)) {
      s.stop(3); // nothing is scheduled any more; this only lets the last tails ring and frees the nodes
      this.song = null;
      this.restUntil = now + restSeconds(this.rest, Math.random());
    }
  }

  sting(id: string, opts: { duck?: number } = {}): void {
    if (this.tap) { try { this.tap('sting', id, opts); } catch { /* tools only */ } }
    const g = this.g;
    if (!g || !this._unlocked || !this.live(g)) return;
    const now = g.ctx.currentTime;
    const mdef = this.o.music.find(id);
    if (mdef) {
      this.stopSting(0.25);
      try {
        const song = new SongPlayer(g, mdef, now + 0.06, this.layerState, g.music);
        song.fadeIn(0.05);
        song.scheduleUntil(now + 0.4);
        const end = song.timeOfBeat(song.oneShot ? song.passBeats : Math.min(song.passBeats, 16));
        if (!song.oneShot) song.endBeat = Math.min(song.passBeats, 16);
        this.sting_ = { song, end };
        this.duckSongs(opts.duck ?? 0.8, end + 0.4, now);
      } catch (e) { this.log(`sting ${id} failed`, e); }
      return;
    }
    const sdef = this.o.sfx.find(id);
    if (!sdef) { this.miss('sting', id); return; }
    this.sfx(id, { local: true, throttle: 0 });
    this.duckSongs(opts.duck ?? 0.55, now + Math.min(8, sfxDuration(sdef)) + 0.2, now);
  }

  private stopSting(fade: number): void {
    const s = this.sting_;
    this.sting_ = null;
    if (s?.song) s.song.stop(fade);
    const b = this.songBus;
    if (b && this.g) { const now = this.g.ctx.currentTime; b.gain.cancelScheduledValues(now); b.gain.setTargetAtTime(1, now, 0.25); }
  }

  /** Duck only the songs (not stingers or sfx) until `until`, then ease back. */
  private duckSongs(amount: number, until: number, now: number): void {
    const b = this.songBus;
    if (!b) return;
    const lvl = Math.max(0.03, 1 - Math.max(0, Math.min(1, amount)));
    b.gain.cancelScheduledValues(now);
    b.gain.setTargetAtTime(lvl, now, 0.08);
    b.gain.setTargetAtTime(1, until, 0.45);
  }

  ambience(layers: Record<string, number>, opts: { fade?: number } = {}): void {
    if (this.tap) { try { this.tap('ambience', Object.keys(layers).join(','), layers); } catch { /* tools only */ } }
    this.ambTarget = { ...layers };
    this.ambFade = opts.fade ?? 2;
    if (this._unlocked) this.applyAmbience(this.ambFade);
  }

  private applyAmbience(fade: number): void {
    const g = this.g;
    if (!g) return;
    for (const [id, v] of Object.entries(this.ambTarget)) {
      if (!(v > 0)) continue;
      let p = this.amb.get(id);
      if (!p || p.isStopped) {
        const def = this.o.ambience.find(id);
        if (!def) { this.miss('ambience', id); continue; }
        p = new AmbiencePlayer(g, def, (s) => this.o.sfx.find(s), g.ctx.currentTime + 0.05);
        this.amb.set(id, p);
      }
      p.setLevel(v, fade);
    }
    for (const [id, p] of this.amb) {
      if (this.ambTarget[id] > 0) continue;
      p.setLevel(0, fade);
      p.stop(fade);
      this.amb.delete(id);
    }
  }

  layers(levels: Record<string, number>, opts: { fade?: number } = {}): void {
    let changed = false;
    for (const [k, v] of Object.entries(levels)) {
      const c = Math.max(0, Math.min(1, v));
      if (this.layerState[k] !== c) { this.layerState[k] = c; changed = true; }
    }
    if (changed && this.song) this.song.setLayers(this.layerState, opts.fade);
  }

  listener(x: number, y: number, mapId: string): void {
    this.listenerPos.x = x; this.listenerPos.y = y; this.listenerPos.mapId = mapId; this.listenerPos.set = true;
  }

  volume(bus: Bus, value?: number): number {
    if (value !== undefined) {
      this.vols[bus] = Math.max(0, Math.min(1, value));
      this.applyVolume(bus);
      this.o.settings?.set(VOL_KEY(bus), this.vols[bus]);
    }
    return this.vols[bus];
  }

  missing(): string[] { return [...this.missingIds]; }

  // ------------------------------------------------------------------ internals

  private applyVolume(bus: Bus): void {
    const g = this.g;
    if (!g) return;
    const node = bus === 'master' ? g.master : bus === 'music' ? g.music : bus === 'sfx' ? g.sfx : g.ambience;
    const now = g.ctx.currentTime;
    node.gain.cancelScheduledValues(now);
    node.gain.setTargetAtTime(sliderToGain(this.vols[bus]), now, 0.03);
  }

  private duck(amount: number, until: number, now: number): void {
    const p = this.g!.duck.gain;
    const lvl = Math.max(0.05, 1 - Math.max(0, Math.min(1, amount)));
    p.cancelScheduledValues(now);
    p.setTargetAtTime(lvl, now, 0.03);
    p.setTargetAtTime(1, until, 0.35);
  }

  private steal(v: Voice, now: number): void {
    v.node.gain.cancelScheduledValues(now);
    v.node.gain.setTargetAtTime(0, now, 0.008);
    for (const s of v.sources) { try { s.stop(now + 0.05); } catch { /* already stopped */ } }
    const i = this.voiceList.indexOf(v);
    if (i >= 0) this.voiceList.splice(i, 1);
    setTimeout(() => { try { v.node.disconnect(); } catch { /* gone */ } }, 200);
  }

  private reap(now: number): void {
    for (let i = this.voiceList.length - 1; i >= 0; i--) {
      const v = this.voiceList[i];
      if (v.end + 0.1 < now) {
        this.voiceList.splice(i, 1);
        try { v.node.disconnect(); } catch { /* gone */ }
      }
    }
  }

  /** Look-ahead scheduling for music + ambience events (also called by the provider each frame). */
  tick(): void {
    const g = this.g;
    if (!g || !this._unlocked || !this.live(g)) return;
    const now = g.ctx.currentTime;
    const ahead = now + (this.lite ? 0.35 : 0.25);
    this.song?.scheduleUntil(ahead);
    this.restTick(now);
    const st = this.sting_;
    if (st) { st.song?.scheduleUntil(ahead); if (now > st.end + 3) this.sting_ = null; }
    for (const p of this.amb.values()) p.scheduleUntil(ahead + 0.2);
    this.reap(now);
  }

  private onVisibility(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    if (document.hidden) { if (ctx.state === 'running') void ctx.suspend(); }
    else if (this._unlocked) void ctx.resume();
    else this.unlock();
  }

  private miss(kind: string, id: string): void {
    const key = `${kind}:${id}`;
    if (this.missingIds.has(key)) return;
    this.missingIds.add(key);
    this.log(`unknown ${kind} id "${id}" (silent)`);
  }

  private log(...args: unknown[]): void {
    if (this.o.log) this.o.log(...args);
    else if (typeof console !== 'undefined') console.debug('[audio]', ...args);
  }

  /** Stop everything and release the context (tests / hot reload). */
  dispose(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    void this.ctx?.close();
    this.ctx = null; this.g = null; this._unlocked = false;
  }
}
