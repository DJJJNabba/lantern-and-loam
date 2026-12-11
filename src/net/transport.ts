/**
 * The NetTransport installed into the kernel (`kernelOf(game).net.setTransport`). Switches between a HostSession
 * and a GuestSession, reports status, and exposes stats. Systems never see any of this.
 */
import type { Game } from '@/core/game';
import type { Json, PlayerId } from '@/core/types';
import { kernelOf, type Kernel, type NetControl, type NetTransport, type SignalTarget } from '@/kernel';
import type { ChannelStats, Connector } from './channel';
import type { CoopCtx } from './context';
import { GuestSession, type JoinSlice } from './guest-session';
import { HostSession } from './host-session';
import { randomId, sanitizeId, sanitizeName } from './protocol';
import { normalizeRoom } from './relay-protocol';

export interface NetStats {
  mode: 'solo' | 'host' | 'guest';
  room: string | null;
  connected: boolean;
  peers: number;
  /** Round-trip time to the host (guest) or the worst guest (host), ms. */
  ping: number;
  bytesInPerSec: number;
  bytesOutPerSec: number;
  msgsInPerSec: number;
  msgsOutPerSec: number;
  totalBytesIn: number;
  totalBytesOut: number;
  /** Links on a direct player-to-player connection right now: 0 or 1 for a guest, up to the number of guests for a host. */
  direct: number;
}

export interface CoopOptions {
  /** Build a connector for a relay URL (undefined = the default relay). */
  connect: (url?: string) => Connector;
  /** Wall clock in ms (default Date.now). */
  wall?: () => number;
}

export class CoopTransport implements NetTransport {
  readonly id = 'coop';
  private net: NetControl | null = null;
  private hostS: HostSession | null = null;
  private guestS: GuestSession | null = null;
  private connected = false;
  private readonly ctx: CoopCtx;
  private rate = { t: 0, bi: 0, bo: 0, mi: 0, mo: 0, out: { bytesInPerSec: 0, bytesOutPerSec: 0, msgsInPerSec: 0, msgsOutPerSec: 0 } };

  constructor(readonly game: Game, readonly kernel: Kernel, private readonly o: CoopOptions) {
    const wall = o.wall ?? (() => Date.now());
    this.ctx = {
      game, kernel,
      now: () => game.now,
      wall,
      log: (...a) => kernel.debug.log('net', ...a),
      report: (w, e) => kernel.report(w, e),
    };
  }

  attach(net: NetControl): void { this.net = net; }

  /** Current room code (host or guest), or null. */
  get room(): string | null { return this.hostS?.room ?? this.guestS?.room ?? null; }
  get mode(): 'solo' | 'host' | 'guest' { return this.kernel.net.mode; }
  /** Host session (tests / debug). */
  get hostSession(): HostSession | null { return this.hostS; }
  get guestSession(): GuestSession | null { return this.guestS; }

  // ------------------------------------------------------------------ NetTransport
  async host(opts: { room?: string; name?: string }): Promise<{ room: string; url: string }> {
    if (this.guestS) throw new Error('Leave the game you joined before hosting your own.');
    if (this.hostS) return { room: this.hostS.room, url: this.shareUrl(this.hostS.room) };
    if (!this.kernel.save.active) throw new Error('Start or load a game before opening it to co-op.');
    const ch = await this.o.connect(this.relayParam()).openHost({ room: opts.room });
    const name = sanitizeName(opts.name ?? this.kernel.settings.get<string>('player.name', '') ?? '', this.kernel.save.session.value.name || 'Host');
    const s = new HostSession(this.ctx, ch, name, (reason) => {
      if (this.hostS !== s) return;
      this.hostS = null;
      this.connected = false;
      this.kernel.net.setMode('solo');
      this.status({ mode: 'solo', connected: false, error: reason });
    });
    this.hostS = s;
    s.start();
    this.kernel.net.setMode('host', this.kernel.net.localId);
    this.connected = true;
    this.status({ mode: 'host', connected: true, room: ch.room });
    this.ctx.log(`hosting room ${ch.room}`);
    return { room: ch.room, url: this.shareUrl(ch.room) };
  }

  async join(room: string, opts: { name?: string; url?: string }): Promise<void> {
    const code = normalizeRoom(room);
    if (!code) throw new Error(`"${room}" is not a room code. Codes are 4 letters, like KTRW.`);
    if (this.hostS) throw new Error('Stop hosting before joining another game.');
    if (this.guestS) this.leave();
    const me = this.identity(opts.name);
    const s = new GuestSession(this.ctx, this.o.connect(opts.url ?? this.relayParam()), code, me, (st) => {
      if (this.guestS !== s) return;
      this.connected = st.connected;
      if (st.ended) {
        this.guestS = null;
        this.kernel.net.setMode('solo', 'host');
        this.status({ mode: 'solo', connected: false, error: st.error });
      } else this.status({ mode: 'guest', connected: st.connected, room: code, error: st.error });
    });
    this.guestS = s;
    this.status({ mode: 'guest', connected: false, room: code });
    try {
      await s.join();
    } catch (e) {
      if (this.guestS === s) this.guestS = null;
      if (this.kernel.net.mode === 'guest') this.kernel.net.setMode('solo', 'host');
      const err = e instanceof Error ? e : new Error(String(e));
      this.status({ mode: 'solo', connected: false, error: err.message });
      throw err;
    }
    this.connected = true;
    this.status({ mode: 'guest', connected: true, room: code });
    this.ctx.log(`joined room ${code} as ${s.id}`);
  }

  leave(): void {
    const h = this.hostS, g = this.guestS;
    this.hostS = null; this.guestS = null; this.connected = false;
    h?.stop();
    g?.leave();
    // Mode -> solo and the status event are done by the kernel's net.leave() right after this.
  }

  request(id: string, args: unknown): Promise<unknown> {
    if (!this.guestS) return Promise.reject(new Error('[net] not joined to a game'));
    return this.guestS.request(id, args);
  }

  broadcast(id: string, payload: unknown, to?: SignalTarget): void { this.hostS?.signal(id, payload, to); }

  // ------------------------------------------------------------------ frame + stats
  update(dt: number): void {
    this.hostS?.update(dt);
    this.guestS?.update(dt);
    const t = this.ctx.wall();
    if (t - this.rate.t >= 1000) {
      const s = this.channelStats();
      const k = this.rate.t ? 1000 / (t - this.rate.t) : 0;
      this.rate.out = {
        bytesInPerSec: Math.round((s.bytesIn - this.rate.bi) * k), bytesOutPerSec: Math.round((s.bytesOut - this.rate.bo) * k),
        msgsInPerSec: Math.round((s.msgsIn - this.rate.mi) * k), msgsOutPerSec: Math.round((s.msgsOut - this.rate.mo) * k),
      };
      this.rate.t = t; this.rate.bi = s.bytesIn; this.rate.bo = s.bytesOut; this.rate.mi = s.msgsIn; this.rate.mo = s.msgsOut;
    }
  }

  /** Send everything queued right now (tests; the frame loop flushes every frame). */
  flush(): void { this.hostS?.flush(); this.guestS?.flush(); }

  stats(): NetStats {
    const s = this.channelStats();
    const peers = this.kernel.net.peers;
    return {
      mode: this.kernel.net.mode, room: this.room, connected: this.connected, peers: peers.length,
      ping: this.guestS ? this.guestS.rtt : peers.reduce((m, p) => Math.max(m, p.ping), 0),
      ...this.rate.out, totalBytesIn: s.bytesIn, totalBytesOut: s.bytesOut, direct: s.direct ?? 0,
    };
  }

  /** Raw channel counters incl. the largest frame sent/received (`maxOut` / `maxIn`, bytes). */
  channelStats(): ChannelStats {
    return this.hostS?.ch.stats ?? this.guestS?.channel?.stats ?? { bytesIn: 0, bytesOut: 0, msgsIn: 0, msgsOut: 0 };
  }

  /** Slice hook ('net' slice, loaded after the world slice during startFromSnapshot). */
  loadJoinSlice(d: Json | undefined): void {
    if (!d || this.kernel.net.mode !== 'guest' || !this.guestS) return;
    this.guestS.applyJoinSlice(d as unknown as JoinSlice);
  }

  private status(s: { mode: 'solo' | 'host' | 'guest'; connected: boolean; room?: string; error?: string }): void {
    this.kernel.net.emitStatus(s);
  }

  private relayParam(): string | undefined {
    const p = this.kernel.debug.params.relay;
    return p ? p : undefined;
  }

  /** Stable per-device player id (settings 'net.playerId'; `pid=` debug param overrides). */
  private identity(name?: string): { id: PlayerId; name: string; look: Json } {
    const s = this.kernel.settings;
    let id = sanitizeId(this.kernel.debug.params.pid) ?? sanitizeId(s.get<string>('net.playerId', ''));
    if (!id) { id = randomId(); s.set('net.playerId', id); }
    return {
      id,
      name: sanitizeName(name ?? s.get<string>('player.name', ''), 'Farmer'),
      look: s.get<Json>('player.look', {}),
    };
  }

  private shareUrl(room: string): string {
    const loc = (globalThis as { location?: { origin: string; pathname: string } }).location;
    const relay = this.relayParam();
    const extra = relay ? `&relay=${encodeURIComponent(relay)}` : '';
    return loc?.origin ? `${loc.origin}${loc.pathname}?net=join&room=${room}${extra}` : `?net=join&room=${room}${extra}`;
  }
}

const transports = new WeakMap<object, CoopTransport>();

/** Install the co-op transport into a game (the provider does this; tests pass a loopback connector). */
export function installCoop(game: Game, opts: CoopOptions): CoopTransport | null {
  const kernel = kernelOf(game);
  if (!kernel) return null;
  const t = new CoopTransport(game, kernel, opts);
  transports.set(game, t);
  kernel.net.setTransport(t);
  // flush at the end of every frame too: patches/ops made in this frame's fixed steps go out now, not a frame later
  kernel.loop.frameEnd.add(() => { if (kernel.net.mode !== 'solo') t.flush(); });
  kernel.save.registerSlice('net', {
    save: () => undefined as unknown as Json, // nothing to persist: JSON drops the key
    load: (d) => t.loadJoinSlice(d),
  });
  registerCommands(kernel, t);
  return t;
}

export function coopOf(game: Game): CoopTransport | null { return transports.get(game) ?? null; }

/** Live network statistics (bytes/s, msgs/s, ping), or null without a co-op transport. */
export function netStats(game: Game): NetStats | null { return coopOf(game)?.stats() ?? null; }

function registerCommands(k: Kernel, t: CoopTransport): void {
  try {
    k.debug.command('net', 'net [host [CODE] | join CODE | leave | stats] - co-op session control', (args) => {
      const [cmd, arg] = args;
      if (cmd === 'host') { void k.net.host({ room: arg }).then((r) => k.debug.log('net', `hosting ${r.room}`), (e: Error) => k.debug.log('net', e.message)); return 'opening room...'; }
      if (cmd === 'join' && arg) { void k.net.join(arg).catch((e: Error) => k.debug.log('net', e.message)); return `joining ${arg}...`; }
      if (cmd === 'leave') { k.net.leave(); return 'left'; }
      return t.stats();
    });
  } catch { /* debug service without commands */ }
}
