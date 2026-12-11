/**
 * Connector over a real WebSocket to the relay (server/relay.ts). Works in browsers and Node >= 22 (global WebSocket).
 */
import { newStats, type ChannelStats, type CloseKind, type Connector, type GuestChannel, type HostChannel } from './channel';
import { RELAY_PATH, RELAY_VERSION, normalizeRoom, parseFrame, utf8Length, type ClientFrame, type RelayFrame } from './relay-protocol';
import { builtInRelays, multiRelayConnector } from './relays';

const OPEN_TIMEOUT_MS = 8000;
/** A quiet link pings the relay this often: it keeps NAT mappings and proxies from dropping an idle host. */
const KEEPALIVE_MS = 25_000;
/** This many keepalives in a row without a single frame back means the connection is dead. */
const KEEPALIVE_MISSES = 3;
/** The keepalive, byte for byte: a hosted relay may answer exactly this text without waking its room. */
const KEEPALIVE_FRAME = '{"t":"ping","n":0}';

/**
 * A relay address baked in at build time (`VITE_RELAY_URL=wss://relay.example/relay npm run build`), for static hosts
 * such as GitHub Pages that cannot run the relay beside the game. See docs/HOSTING.md. A build may be given several
 * (relays.ts); this is the first.
 */
export function builtInRelayUrl(): string | null {
  return builtInRelays()[0] ?? null;
}

/** Default relay URL: the built-in one if the build has it, else same origin, `/relay` (ws:// or wss:// to match the page). */
export function defaultRelayUrl(): string {
  const built = builtInRelayUrl();
  if (built) return built;
  const loc = (globalThis as { location?: { protocol: string; host: string } }).location;
  if (!loc?.host) return `ws://localhost:8080${RELAY_PATH}`;
  return `${loc.protocol === 'https:' ? 'wss' : 'ws'}://${loc.host}${RELAY_PATH}`;
}

type WsLike = {
  readyState: number;
  send(data: string): void;
  close(code?: number, reason?: string): void;
  onopen: ((ev: unknown) => void) | null;
  onmessage: ((ev: { data: unknown }) => void) | null;
  onclose: ((ev: { code: number; reason: string }) => void) | null;
  onerror: ((ev: unknown) => void) | null;
};
type WsCtor = new (url: string) => WsLike;

/**
 * What the socket is opened for goes in the query (`?host=1`, `?room=CODE`) as well as in the first frame: a relay
 * that keeps each room in its own instance must pick the room before the socket opens. server/relay.ts ignores it.
 */
const withQuery = (url: string, q: string): string => url + (url.includes('?') ? '&' : '?') + q;

/** Shared socket plumbing: open, send frames, count bytes, dispatch relay frames. */
class Link {
  readonly stats: ChannelStats = newStats();
  private ws: WsLike | null = null;
  private closedByUs = false;
  private ended = false;
  onFrame: ((f: RelayFrame) => void) | null = null;
  onEnd: ((reason: string, kind: CloseKind) => void) | null = null;
  /** Set by a `closed` frame (room ended) or a fatal error so the close event reports the right reason. */
  endReason: { reason: string; kind: CloseKind } | null = null;
  private keepalive: ReturnType<typeof setInterval> | null = null;
  private heard = true;
  private misses = 0;

  /** `url` is what errors show; `query` is added for the connection itself. */
  constructor(private readonly url: string, private readonly Ctor: WsCtor, private readonly query = '') {}

  open(): Promise<void> {
    return new Promise((resolve, reject) => {
      let ws: WsLike;
      try { ws = new this.Ctor(this.query ? withQuery(this.url, this.query) : this.url); } catch (e) { reject(new Error(`Could not open a connection to ${this.url}: ${(e as Error).message}`)); return; }
      this.ws = ws;
      let opened = false;
      const timer = setTimeout(() => { if (!opened) { try { ws.close(); } catch { /* */ } reject(new Error(`Timed out connecting to the co-op relay at ${this.url}.`)); } }, OPEN_TIMEOUT_MS);
      ws.onopen = () => { opened = true; clearTimeout(timer); this.startKeepalive(); resolve(); };
      ws.onerror = () => { if (!opened) { clearTimeout(timer); reject(new Error(`Could not reach the co-op relay at ${this.url}. Is the game server running?`)); } };
      ws.onmessage = (ev) => {
        const raw = typeof ev.data === 'string' ? ev.data : new TextDecoder().decode(ev.data as ArrayBuffer);
        this.heard = true;
        const nIn = utf8Length(raw);
        this.stats.bytesIn += nIn;
        this.stats.msgsIn++;
        if (nIn > (this.stats.maxIn ?? 0)) this.stats.maxIn = nIn;
        const f = parseFrame<RelayFrame>(raw);
        if (!f) return;
        if (f.t === 'closed') this.endReason = { reason: f.reason, kind: 'host-left' };
        if (f.t === 'error' && f.fatal) this.endReason ??= { reason: f.message, kind: 'refused' };
        this.onFrame?.(f);
      };
      ws.onclose = (ev) => {
        clearTimeout(timer);
        if (!opened) { reject(new Error(`Could not reach the co-op relay at ${this.url}.`)); return; }
        this.finish(this.closedByUs ? { reason: 'You left the game.', kind: 'local' }
          : this.endReason ?? { reason: `Lost connection to the relay${ev.reason ? ` (${ev.reason})` : ''}.`, kind: 'lost' });
      };
    });
  }

  private finish(r: { reason: string; kind: CloseKind }): void {
    if (this.keepalive) { clearInterval(this.keepalive); this.keepalive = null; }
    if (this.ended) return;
    this.ended = true;
    this.onEnd?.(r.reason, r.kind);
  }

  /** Ping while the link is quiet; give the connection up when several pings in a row bring nothing back. */
  private startKeepalive(): void {
    this.heard = true; this.misses = 0;
    this.keepalive = setInterval(() => {
      const ws = this.ws;
      if (!ws || ws.readyState !== 1) return;
      this.misses = this.heard ? 0 : this.misses + 1;
      if (this.misses >= KEEPALIVE_MISSES) {
        try { ws.close(); } catch { /* */ }
        this.finish(this.endReason ?? { reason: 'Lost connection to the relay.', kind: 'lost' });
        return;
      }
      this.heard = false;
      try { ws.send(KEEPALIVE_FRAME); } catch { /* closing */ }
    }, KEEPALIVE_MS);
    (this.keepalive as { unref?: () => void }).unref?.();
  }

  frame(f: ClientFrame): void {
    const ws = this.ws;
    if (!ws || ws.readyState !== 1) return;
    const s = JSON.stringify(f);
    const n = utf8Length(s);
    this.stats.bytesOut += n;
    this.stats.msgsOut++;
    if (n > (this.stats.maxOut ?? 0)) this.stats.maxOut = n;
    ws.send(s);
  }

  close(): void {
    this.closedByUs = true;
    try { this.ws?.close(1000, 'bye'); } catch { /* */ }
    this.finish({ reason: 'You left the game.', kind: 'local' });
  }

  /** Wait for the first frame matching `ok`, failing on an error frame or timeout. */
  await<T extends RelayFrame>(ok: (f: RelayFrame) => f is T): Promise<T> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('The co-op relay did not answer.')), OPEN_TIMEOUT_MS);
      this.onFrame = (f) => {
        if (ok(f)) { clearTimeout(timer); this.onFrame = null; resolve(f); }
        else if (f.t === 'error') { clearTimeout(timer); this.onFrame = null; reject(Object.assign(new Error(f.message), { code: f.code })); }
      };
      this.onEnd = (reason) => { clearTimeout(timer); reject(new Error(reason)); };
    });
  }
}

/** Queue messages that arrive before a handler is installed. */
function buffered<A extends unknown[]>(): { fn: ((...a: A) => void) | null; push(...a: A): void; set(fn: ((...a: A) => void) | null): void } {
  const q: A[] = [];
  const b = {
    fn: null as ((...a: A) => void) | null,
    push(...a: A) { if (b.fn) b.fn(...a); else q.push(a); },
    set(fn: ((...a: A) => void) | null) { b.fn = fn; while (fn && q.length) fn(...q.shift()!); },
  };
  return b;
}

/** The connector a game uses when nothing overrides the relay: every built-in relay, or the same origin. */
export function defaultConnector(): Connector {
  const relays = builtInRelays();
  return relays.length > 1 ? multiRelayConnector(relays, (u) => wsConnector(u)) : wsConnector(defaultRelayUrl());
}

export function wsConnector(url: string = defaultRelayUrl(), Ctor?: WsCtor): Connector {
  const C = Ctor ?? (globalThis as { WebSocket?: WsCtor }).WebSocket;
  return {
    url,
    async openHost({ room }) {
      if (!C) throw new Error('WebSockets are not available in this environment.');
      const link = new Link(url, C, room ? `host=1&room=${encodeURIComponent(room)}` : 'host=1');
      await link.open();
      const p = link.await((f): f is Extract<RelayFrame, { t: 'hosted' }> => f.t === 'hosted');
      link.frame({ t: 'host', v: RELAY_VERSION, ...(room ? { room } : {}) });
      const hosted = await p;
      const msg = buffered<[string, unknown]>();
      const peer = buffered<[string, boolean, string | undefined]>();
      const ch: HostChannel = {
        room: hosted.room,
        stats: link.stats,
        send: (to, d) => link.frame({ t: 'send', to, d }),
        broadcast: (d) => link.frame({ t: 'send', d }),
        close: () => link.close(),
        get onPeer() { return peer.fn; },
        set onPeer(fn) { peer.set(fn); },
        get onMessage() { return msg.fn; },
        set onMessage(fn) { msg.set(fn); },
        onClose: null,
      };
      link.onFrame = (f) => {
        if (f.t === 'msg') msg.push(f.from, f.d);
        else if (f.t === 'peer+') peer.push(f.peer, true, undefined);
        else if (f.t === 'peer-') peer.push(f.peer, false, f.reason);
      };
      link.onEnd = (reason, kind) => ch.onClose?.(reason, kind);
      return ch;
    },
    async openGuest(room) {
      if (!C) throw new Error('WebSockets are not available in this environment.');
      const code = normalizeRoom(room);
      if (!code) throw new Error(`"${room}" is not a room code (4 letters).`);
      const link = new Link(url, C, `room=${code}`);
      await link.open();
      const p = link.await((f): f is Extract<RelayFrame, { t: 'joined' }> => f.t === 'joined');
      link.frame({ t: 'join', v: RELAY_VERSION, room: code });
      const joined = await p;
      const msg = buffered<[unknown]>();
      const ch: GuestChannel = {
        room: joined.room,
        peer: joined.peer,
        stats: link.stats,
        send: (d) => link.frame({ t: 'send', d }),
        close: () => link.close(),
        get onMessage() { return msg.fn; },
        set onMessage(fn) { msg.set(fn); },
        onClose: null,
      };
      link.onFrame = (f) => { if (f.t === 'msg') msg.push(f.d); };
      link.onEnd = (reason, kind) => ch.onClose?.(reason, kind);
      return ch;
    },
  };
}
