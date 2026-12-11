/**
 * Direct connections. A co-op room always starts on the relay; once it exists, the host and each guest try to open a
 * WebRTC data channel to each other, introduced through the relay, and move their traffic onto it. Players then talk
 * over the shortest path between them instead of through a relay that may be an ocean away. When the networks do not
 * allow it (strict NATs) or the channel dies later, the link stays on, or returns to, the relay, and nothing is lost.
 *
 * It wraps a Connector, so sessions do not know: they see the same HostChannel / GuestChannel, with every message
 * delivered exactly once and in order.
 *
 * How a link moves between the two paths (per direction, per host-guest pair):
 *   relay -> direct   the sender's last relay message is the marker `go`; everything after it goes direct. The receiver
 *                     holds direct messages until `go` has arrived, so nothing overtakes an older relay message.
 *   direct -> relay   only when the channel fails. Direct messages are numbered and acknowledged; each side tells the
 *                     other over the relay the last number it received (`lost`), the sender repeats what is missing
 *                     over the relay and carries on there. New messages wait for that report, so order holds.
 * Control messages travel on the relay as an object with a `~rtc` key: sessions ignore anything that is not a packet
 * (an array), so a peer running a build without this file simply never answers and the link stays on the relay.
 *
 * Privacy: a direct connection shows each side the other's network address, and asks a STUN server for the player's
 * own public address. `directConnector` is only used when the player's setting allows it (provider.ts).
 */
import type { ChannelStats, Connector, GuestChannel, HostChannel } from './channel';

/** One end of an open (or opening) direct channel. Text frames, reliable and ordered while it lives. */
export interface DirectPath {
  send(text: string): void;
  close(): void;
  onOpen: (() => void) | null;
  onMessage: ((text: string) => void) | null;
  /** The channel ended or failed; it will not deliver anything more. */
  onClose: (() => void) | null;
}

/** Makes the two ends of a direct channel from a pair of session descriptions exchanged over the relay. */
export interface DirectFactory {
  offer(): Promise<{ sdp: string; path: DirectPath; accept(sdp: string): Promise<void> }>;
  answer(sdp: string): Promise<{ sdp: string; path: DirectPath }>;
}

export interface DirectOptions {
  /** A direct channel that has not opened by then is given up (ms). */
  openTimeoutMs?: number;
  /** A direct channel that has been silent this long is treated as dead (ms). */
  silenceMs?: number;
  /** How often a direct channel is pinged and acknowledged (ms). */
  beatMs?: number;
  /** Largest text frame put on a direct channel; longer messages are sent in pieces. */
  maxFrame?: number;
  now?: () => number;
  log?: (msg: string) => void;
}

type Control =
  | { '~rtc': 'hello'; v: number }
  | { '~rtc': 'offer'; sdp: string }
  | { '~rtc': 'answer'; sdp: string }
  | { '~rtc': 'go' }
  | { '~rtc': 'lost'; got: number };

const isControl = (d: unknown): d is Control =>
  !!d && typeof d === 'object' && !Array.isArray(d) && typeof (d as { '~rtc'?: unknown })['~rtc'] === 'string';

const DIRECT_VERSION = 1;
/** Give up on a link whose unacknowledged backlog grows past this (a stalled channel). */
const MAX_UNACKED = 20_000;

/** The two paths of one host-guest pair, seen from one end. */
class HybridLink {
  /** Where this end sends: the relay, the direct channel, or nowhere while the two ends agree what was lost. */
  private mode: 'relay' | 'direct' | 'recovering' = 'relay';
  private path: DirectPath | null = null;
  private over = false;        // the direct path is finished for this link (failed, timed out, or closed)
  private started = false;     // an offer has been made or answered
  private accept: ((sdp: string) => Promise<void>) | null = null;
  // sending
  private seq = 0;
  private unacked: { seq: number; data: unknown }[] = [];
  private waiting: unknown[] = [];
  // receiving
  private got = 0;
  private acked = 0;
  private peerGo = false;
  private held: string[] = [];
  private parts: string[] = [];
  private heard = 0;
  private beat: ReturnType<typeof setInterval> | null = null;
  private openTimer: ReturnType<typeof setTimeout> | null = null;
  private recoverTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly now: () => number;
  private readonly maxFrame: number;

  constructor(private readonly o: {
    caller: boolean;
    factory: DirectFactory;
    relay(d: unknown): void;
    deliver(d: unknown): void;
    stats: ChannelStats;
    changed(): void;
    opts: DirectOptions;
  }) {
    this.now = o.opts.now ?? (() => Date.now());
    this.maxFrame = Math.max(64, o.opts.maxFrame ?? 16_000);
  }

  get direct(): boolean { return this.mode === 'direct'; }

  /** The guest speaks first; a host that knows how answers with an offer. */
  start(): void { if (!this.o.caller) this.o.relay({ '~rtc': 'hello', v: DIRECT_VERSION } satisfies Control); }

  send(data: unknown): void {
    if (this.mode === 'relay') { this.o.relay(data); return; }
    if (this.mode === 'recovering') { this.waiting.push(data); return; }
    const json = JSON.stringify(data);
    const seq = ++this.seq;
    this.unacked.push({ seq, data });
    if (this.unacked.length > MAX_UNACKED) { this.fail('backlog'); return; }
    const s = this.o.stats;
    s.msgsOut++; s.bytesOut += json.length;
    if (json.length > (s.maxOut ?? 0)) s.maxOut = json.length;
    try {
      if (json.length <= this.maxFrame) this.path!.send(`D${seq}:${json}`);
      else {
        const n = Math.ceil(json.length / this.maxFrame);
        for (let i = 0; i < n; i++) this.path!.send(`F${seq}:${i}:${n}:${json.slice(i * this.maxFrame, (i + 1) * this.maxFrame)}`);
      }
    } catch { this.fail('send'); }
  }

  /** Something arrived on the relay from the other end: a control message, or a session message to pass on. */
  onRelay(d: unknown): void {
    if (!isControl(d)) { this.o.deliver(d); return; }
    switch (d['~rtc']) {
      case 'hello': if (this.o.caller && !this.started && !this.over && d.v === DIRECT_VERSION) void this.call(); return;
      case 'offer': if (!this.o.caller && !this.started && !this.over && typeof d.sdp === 'string') void this.answer(d.sdp); return;
      case 'answer': { const a = this.accept; this.accept = null; if (a && typeof d.sdp === 'string') a(d.sdp).catch(() => this.fail('answer')); return; }
      case 'go': this.peerGo = true; for (const json of this.held.splice(0)) this.arrive(json); return;
      case 'lost': this.fail('peer', typeof d.got === 'number' ? d.got : 0); return;
    }
  }

  /** The link is going away (the peer left, or the room closed). */
  dispose(): void {
    this.over = true;
    this.stopTimers();
    this.drop();
    if (this.mode !== 'relay') { this.mode = 'relay'; this.o.changed(); }
    this.unacked = []; this.waiting = []; this.held = [];
  }

  // ------------------------------------------------------------------ opening

  private async call(): Promise<void> {
    this.started = true;
    this.armOpenTimeout();
    try {
      const made = await this.o.factory.offer();
      if (this.over) { made.path.close(); return; }
      this.attach(made.path);
      this.accept = made.accept;
      this.o.relay({ '~rtc': 'offer', sdp: made.sdp } satisfies Control);
    } catch (e) { this.fail(`offer: ${(e as Error)?.message ?? e}`); }
  }

  private async answer(sdp: string): Promise<void> {
    this.started = true;
    this.armOpenTimeout();
    try {
      const made = await this.o.factory.answer(sdp);
      if (this.over) { made.path.close(); return; }
      this.attach(made.path);
      this.o.relay({ '~rtc': 'answer', sdp: made.sdp } satisfies Control);
    } catch (e) { this.fail(`answer: ${(e as Error)?.message ?? e}`); }
  }

  private armOpenTimeout(): void {
    this.openTimer = setTimeout(() => { this.openTimer = null; if (this.mode === 'relay' && !this.over) this.fail('timeout'); }, this.o.opts.openTimeoutMs ?? 15_000);
    (this.openTimer as { unref?: () => void }).unref?.();
  }

  private attach(path: DirectPath): void {
    this.path = path;
    path.onMessage = (text) => this.onDirect(text);
    path.onClose = () => this.fail('closed');
    path.onOpen = () => this.opened();
  }

  private opened(): void {
    if (this.over || this.mode !== 'relay' || !this.path) return;
    if (this.openTimer) { clearTimeout(this.openTimer); this.openTimer = null; }
    this.heard = this.now();
    const beat = this.o.opts.beatMs ?? 2000, silence = this.o.opts.silenceMs ?? 8000;
    this.beat = setInterval(() => {
      if (!this.path) return;
      if (this.now() - this.heard > silence) { this.fail('silent'); return; }
      try { if (this.got > this.acked) { this.acked = this.got; this.path.send(`A${this.got}`); } this.path.send('P'); } catch { this.fail('send'); }
    }, beat);
    (this.beat as { unref?: () => void }).unref?.();
    // the marker is this end's last word on the relay; from here it speaks on the direct channel
    this.o.relay({ '~rtc': 'go' } satisfies Control);
    this.mode = 'direct';
    this.o.opts.log?.('direct connection open');
    this.o.changed();
  }

  // ------------------------------------------------------------------ receiving on the direct channel

  private onDirect(text: string): void {
    this.heard = this.now();
    const kind = text.charCodeAt(0);
    if (kind === 80 /* P */) { try { this.path?.send('O'); } catch { /* closing */ } return; }
    if (kind === 79 /* O */) return;
    if (kind === 65 /* A */) {
      const upTo = Number(text.slice(1));
      let i = 0;
      while (i < this.unacked.length && this.unacked[i]!.seq <= upTo) i++;
      if (i) this.unacked.splice(0, i);
      return;
    }
    const c = text.indexOf(':');
    const seq = Number(text.slice(1, c));
    if (kind === 68 /* D */) {
      if (seq !== this.got + 1) { this.fail('order'); return; }
      this.got = seq;
      this.arrive(text.slice(c + 1));
      return;
    }
    if (kind === 70 /* F */) {
      const c2 = text.indexOf(':', c + 1), c3 = text.indexOf(':', c2 + 1);
      const i = Number(text.slice(c + 1, c2)), n = Number(text.slice(c2 + 1, c3));
      if (seq !== this.got + 1 || i !== this.parts.length) { this.fail('order'); return; }
      this.parts.push(text.slice(c3 + 1));
      if (this.parts.length < n) return;
      const json = this.parts.join('');
      this.parts = [];
      this.got = seq;
      this.arrive(json);
    }
  }

  private arrive(json: string): void {
    if (!this.peerGo) { this.held.push(json); return; }
    const s = this.o.stats;
    s.msgsIn++; s.bytesIn += json.length;
    if (json.length > (s.maxIn ?? 0)) s.maxIn = json.length;
    let d: unknown;
    try { d = JSON.parse(json); } catch { return; }
    this.o.deliver(d);
    // acknowledge in step with traffic as well as on the beat, so the sender's backlog stays short
    if (this.got - this.acked >= 64 && this.path) { this.acked = this.got; try { this.path.send(`A${this.got}`); } catch { /* closing */ } }
  }

  // ------------------------------------------------------------------ falling back to the relay

  /**
   * The direct path is finished. Tell the other end the last direct message received; when its report is in
   * (`peerGot`), repeat over the relay what it missed and carry on there.
   */
  private fail(why: string, peerGot?: number): void {
    if (!this.over) {
      this.over = true;
      this.stopTimers();
      this.drop();
      this.parts = [];
      // only a link that got as far as signalling owes the other end a report
      if (this.started) this.o.relay({ '~rtc': 'lost', got: this.got } satisfies Control);
      if (this.mode === 'direct') {
        this.mode = 'recovering';
        this.o.opts.log?.(`direct connection lost (${why}); back on the relay`);
        this.o.changed();
        // the other end's report travels on the relay, which is reliable: this only fires if that end is gone
        this.recoverTimer = setTimeout(() => { this.recoverTimer = null; this.resume(this.unacked[0] ? this.unacked[0].seq - 1 : this.seq); }, 10_000);
        (this.recoverTimer as { unref?: () => void }).unref?.();
      } else if (why !== 'peer') this.o.opts.log?.(`no direct connection (${why}); staying on the relay`);
    }
    if (peerGot !== undefined) this.resume(peerGot);
  }

  private resume(peerGot: number): void {
    if (this.mode !== 'recovering') return;
    if (this.recoverTimer) { clearTimeout(this.recoverTimer); this.recoverTimer = null; }
    this.mode = 'relay';
    for (const u of this.unacked) if (u.seq > peerGot) this.o.relay(u.data);
    this.unacked = [];
    for (const d of this.waiting.splice(0)) this.o.relay(d);
  }

  private drop(): void {
    const p = this.path;
    this.path = null; this.accept = null;
    if (p) { p.onOpen = null; p.onMessage = null; p.onClose = null; try { p.close(); } catch { /* gone */ } }
  }

  private stopTimers(): void {
    if (this.beat) { clearInterval(this.beat); this.beat = null; }
    if (this.openTimer) { clearTimeout(this.openTimer); this.openTimer = null; }
    if (this.recoverTimer) { clearTimeout(this.recoverTimer); this.recoverTimer = null; }
  }
}

/** Hold events until the session installs its handler (it does so right after the channel opens). */
function buffered<A extends unknown[]>(): { fn: ((...a: A) => void) | null; push(...a: A): void; set(fn: ((...a: A) => void) | null): void } {
  const q: A[] = [];
  const b = {
    fn: null as ((...a: A) => void) | null,
    push(...a: A) { if (b.fn) b.fn(...a); else q.push(a); },
    set(fn: ((...a: A) => void) | null) { b.fn = fn; while (fn && q.length) fn(...q.shift()!); },
  };
  return b;
}

function wrapHost(inner: HostChannel, factory: DirectFactory, opts: DirectOptions): HostChannel {
  const links = new Map<string, HybridLink>();
  const msg = buffered<[string, unknown]>();
  const peers = buffered<[string, boolean, string | undefined]>();
  const count = (): void => { let n = 0; for (const l of links.values()) if (l.direct) n++; inner.stats.direct = n; };
  const ch: HostChannel = {
    room: inner.room,
    stats: inner.stats,
    send(peer, data) { const l = links.get(peer); if (l) l.send(data); else inner.send(peer, data); },
    broadcast(data) {
      if (!links.size) { inner.broadcast(data); return; }
      for (const l of links.values()) l.send(data);
    },
    close() { for (const l of links.values()) l.dispose(); links.clear(); inner.close(); },
    get onPeer() { return peers.fn; },
    set onPeer(fn) { peers.set(fn); },
    get onMessage() { return msg.fn; },
    set onMessage(fn) { msg.set(fn); },
    onClose: null,
  };
  inner.stats.direct = 0;
  inner.onPeer = (peer, joined, reason) => {
    links.get(peer)?.dispose();
    links.delete(peer);
    if (joined) {
      links.set(peer, new HybridLink({
        caller: true, factory, opts, stats: inner.stats, changed: count,
        relay: (d) => inner.send(peer, d),
        deliver: (d) => msg.push(peer, d),
      }));
    }
    count();
    peers.push(peer, joined, reason);
  };
  inner.onMessage = (peer, data) => {
    const l = links.get(peer);
    if (l) l.onRelay(data);
    else if (!isControl(data)) msg.push(peer, data);
  };
  inner.onClose = (reason, kind) => {
    for (const l of links.values()) l.dispose();
    links.clear(); count();
    ch.onClose?.(reason, kind);
  };
  return ch;
}

function wrapGuest(inner: GuestChannel, factory: DirectFactory, opts: DirectOptions): GuestChannel {
  const msg = buffered<[unknown]>();
  const link = new HybridLink({
    caller: false, factory, opts, stats: inner.stats,
    changed: () => { inner.stats.direct = link.direct ? 1 : 0; },
    relay: (d) => inner.send(d),
    deliver: (d) => msg.push(d),
  });
  const ch: GuestChannel = {
    room: inner.room,
    peer: inner.peer,
    stats: inner.stats,
    send(data) { link.send(data); },
    close() { link.dispose(); inner.close(); },
    get onMessage() { return msg.fn; },
    set onMessage(fn) { msg.set(fn); },
    onClose: null,
  };
  inner.stats.direct = 0;
  inner.onMessage = (data) => link.onRelay(data);
  inner.onClose = (reason, kind) => { link.dispose(); ch.onClose?.(reason, kind); };
  link.start();
  return ch;
}

/** `inner`, with every host-guest pair moved onto a direct channel when one can be opened. */
export function directConnector(inner: Connector, factory: DirectFactory | null, opts: DirectOptions = {}): Connector {
  if (!factory) return inner;
  return {
    url: inner.url,
    openHost: async (o) => wrapHost(await inner.openHost(o), factory, opts),
    openGuest: async (room) => wrapGuest(await inner.openGuest(room), factory, opts),
  };
}

// ------------------------------------------------------------------------------------------------ WebRTC

interface RtcDataChannel {
  readyState: string;
  send(data: string): void;
  close(): void;
  onopen: ((ev: unknown) => void) | null;
  onmessage: ((ev: { data: unknown }) => void) | null;
  onclose: ((ev: unknown) => void) | null;
  onerror: ((ev: unknown) => void) | null;
}
interface RtcPeer {
  iceGatheringState: string;
  iceConnectionState: string;
  localDescription: { sdp: string } | null;
  createDataChannel(label: string, init?: { ordered?: boolean }): RtcDataChannel;
  createOffer(): Promise<{ type: string; sdp?: string }>;
  createAnswer(): Promise<{ type: string; sdp?: string }>;
  setLocalDescription(d: { type: string; sdp?: string }): Promise<void>;
  setRemoteDescription(d: { type: string; sdp: string }): Promise<void>;
  addEventListener(type: string, fn: () => void): void;
  removeEventListener(type: string, fn: () => void): void;
  ondatachannel: ((ev: { channel: RtcDataChannel }) => void) | null;
  close(): void;
}
type RtcCtor = new (config: { iceServers: { urls: string[] }[] }) => RtcPeer;

/** STUN servers that tell a browser its public address (no game data passes through them). */
export const DEFAULT_STUN = ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'];

/** STUN servers for this build: `VITE_STUN_URLS` (comma-separated; empty = none, same-network play only) or the defaults. */
export function stunServers(): string[] {
  const v = import.meta.env?.VITE_STUN_URLS as string | undefined;
  return typeof v === 'string' ? v.split(',').map((s) => s.trim()).filter(Boolean) : DEFAULT_STUN;
}

/** A DirectFactory over RTCPeerConnection, or null where the browser has none. */
export function webrtcFactory(stun: string[] = stunServers(), Ctor?: RtcCtor, gatherMs = 2000): DirectFactory | null {
  const RTC = Ctor ?? (globalThis as { RTCPeerConnection?: RtcCtor }).RTCPeerConnection;
  if (typeof RTC !== 'function') return null;
  const config = { iceServers: stun.length ? [{ urls: stun }] : [] };

  /** Wait until the browser has listed the ways to reach it (or long enough), so one description carries them all. */
  const gathered = (pc: RtcPeer): Promise<void> => new Promise((done) => {
    if (pc.iceGatheringState === 'complete') { done(); return; }
    const finish = (): void => { clearTimeout(timer); pc.removeEventListener('icegatheringstatechange', check); done(); };
    const check = (): void => { if (pc.iceGatheringState === 'complete') finish(); };
    const timer = setTimeout(finish, gatherMs);
    pc.addEventListener('icegatheringstatechange', check);
  });

  const pathOf = (pc: RtcPeer): { path: DirectPath; bind(dc: RtcDataChannel): void } => {
    let dc: RtcDataChannel | null = null;
    let ended = false;
    const end = (): void => { if (ended) return; ended = true; path.onClose?.(); };
    const state = (): void => { if (pc.iceConnectionState === 'failed' || pc.iceConnectionState === 'closed') end(); };
    pc.addEventListener('iceconnectionstatechange', state);
    const path: DirectPath = {
      send(text) { if (!dc || dc.readyState !== 'open') throw new Error('direct channel is not open'); dc.send(text); },
      close() { ended = true; try { dc?.close(); } catch { /* */ } try { pc.close(); } catch { /* */ } },
      onOpen: null, onMessage: null, onClose: null,
    };
    return {
      path,
      bind(c) {
        dc = c;
        c.onopen = () => path.onOpen?.();
        c.onmessage = (ev) => { if (typeof ev.data === 'string') path.onMessage?.(ev.data); };
        c.onclose = end;
        c.onerror = end;
        if (c.readyState === 'open') path.onOpen?.();
      },
    };
  };

  return {
    async offer() {
      const pc = new RTC(config);
      const p = pathOf(pc);
      p.bind(pc.createDataChannel('lantern-and-loam', { ordered: true }));
      await pc.setLocalDescription(await pc.createOffer());
      await gathered(pc);
      return { sdp: pc.localDescription!.sdp, path: p.path, accept: (sdp) => pc.setRemoteDescription({ type: 'answer', sdp }) };
    },
    async answer(sdp) {
      const pc = new RTC(config);
      const p = pathOf(pc);
      pc.ondatachannel = (ev) => p.bind(ev.channel);
      await pc.setRemoteDescription({ type: 'offer', sdp });
      await pc.setLocalDescription(await pc.createAnswer());
      await gathered(pc);
      return { sdp: pc.localDescription!.sdp, path: p.path };
    },
  };
}
