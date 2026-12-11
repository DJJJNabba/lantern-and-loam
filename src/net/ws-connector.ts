/**
 * Connector over a real WebSocket to the relay (server/relay.ts). Works in browsers and Node >= 22 (global WebSocket).
 */
import { newStats, type ChannelStats, type CloseKind, type Connector, type GuestChannel, type HostChannel } from './channel';
import { RELAY_PATH, RELAY_VERSION, normalizeRoom, parseFrame, utf8Length, type ClientFrame, type RelayFrame } from './relay-protocol';

const OPEN_TIMEOUT_MS = 8000;

/** Default relay URL: same origin, `/relay` (ws:// or wss:// to match the page). */
export function defaultRelayUrl(): string {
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

  constructor(private readonly url: string, private readonly Ctor: WsCtor) {}

  open(): Promise<void> {
    return new Promise((resolve, reject) => {
      let ws: WsLike;
      try { ws = new this.Ctor(this.url); } catch (e) { reject(new Error(`Could not open a connection to ${this.url}: ${(e as Error).message}`)); return; }
      this.ws = ws;
      let opened = false;
      const timer = setTimeout(() => { if (!opened) { try { ws.close(); } catch { /* */ } reject(new Error(`Timed out connecting to the co-op relay at ${this.url}.`)); } }, OPEN_TIMEOUT_MS);
      ws.onopen = () => { opened = true; clearTimeout(timer); resolve(); };
      ws.onerror = () => { if (!opened) { clearTimeout(timer); reject(new Error(`Could not reach the co-op relay at ${this.url}. Is the game server running?`)); } };
      ws.onmessage = (ev) => {
        const raw = typeof ev.data === 'string' ? ev.data : new TextDecoder().decode(ev.data as ArrayBuffer);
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
    if (this.ended) return;
    this.ended = true;
    this.onEnd?.(r.reason, r.kind);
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
        else if (f.t === 'error') { clearTimeout(timer); this.onFrame = null; reject(new Error(f.message)); }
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

export function wsConnector(url: string = defaultRelayUrl(), Ctor?: WsCtor): Connector {
  const C = Ctor ?? (globalThis as { WebSocket?: WsCtor }).WebSocket;
  return {
    url,
    async openHost({ room }) {
      if (!C) throw new Error('WebSockets are not available in this environment.');
      const link = new Link(url, C);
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
      const link = new Link(url, C);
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
