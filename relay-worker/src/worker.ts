/**
 * The co-op relay as a Cloudflare Worker: the same wire protocol as server/relay.ts (src/net/relay-protocol.ts), for
 * builds served from a static host (GitHub Pages) that cannot run the Node relay beside the game.
 *
 * The Worker picks the room before the socket opens (`?host=1` or `?room=CODE`, which the game adds to every
 * connection) and hands the upgrade to that room's Durable Object. One object is one room: a host, up to three
 * guests, frames forwarded between them. Nothing is stored and no payload is logged. Sockets use the hibernation
 * API, so a room in which nobody is talking (a host waiting for friends) costs nothing.
 */
import { DurableObject } from 'cloudflare:workers';
import {
  MAX_GUESTS, RELAY_PATH, RELAY_VERSION, normalizeRoom, parseFrame, randomRoom,
  type ClientFrame, type RelayErrorCode, type RelayFrame,
} from '../../src/net/relay-protocol';

export interface Env {
  ROOM: DurableObjectNamespace<RelayRoom>;
  /** Comma-separated page origins that may open sockets (`https://name.github.io`), or `*` for any. */
  ALLOWED_ORIGINS?: string;
}

/** Largest frame accepted, in UTF-16 code units (join snapshots are the biggest; about 0.1 MB on a new farm). */
const MAX_FRAME_CHARS = 4 * 1024 * 1024;
/** Sustained per-connection limits; the host gets four times as much. Same numbers as server/relay.ts. */
const MSGS_PER_SEC = 120;
const BYTES_PER_SEC = 1024 * 1024;
/** A socket must say `host` or `join` within this time. */
const HANDSHAKE_MS = 10_000;
/** Host, guests and a few sockets still shaking hands. */
const MAX_SOCKETS = MAX_GUESTS + 5;
/** The client's keepalive, answered by the runtime without waking the room (src/net/ws-connector.ts sends exactly this). */
const KEEPALIVE = '{"t":"ping","n":0}';
const KEEPALIVE_REPLY = '{"t":"pong","n":0}';
/** How the game's `send` frames start; they are forwarded as text, without parsing megabytes of game state. */
const SEND_ALL = '{"t":"send","d":';
const SEND_TO = '{"t":"send","to":"';

const json = (f: RelayFrame): string => JSON.stringify(f);

function originAllowed(origin: string | null, allowed: string | undefined): boolean {
  const list = (allowed ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  if (list.length === 0 || list.includes('*')) return true;
  return origin !== null && list.includes(origin);
}

/** Open the socket only to say why not: the game shows the relay's own message. */
function refuse(code: RelayErrorCode, message: string): Response {
  const pair = new WebSocketPair();
  const server = pair[1];
  server.accept();
  server.addEventListener('message', () => {
    try { server.send(json({ t: 'error', code, message, fatal: true })); server.close(4001, code); } catch { /* gone */ }
  }, { once: true });
  return new Response(null, { status: 101, webSocket: pair[0] });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/' || url.pathname === '/health') {
      return Response.json({ ok: true, service: 'lantern-and-loam-relay', protocol: RELAY_VERSION }, { headers: { 'access-control-allow-origin': '*', 'cache-control': 'no-store' } });
    }
    if (url.pathname !== RELAY_PATH) return new Response('Not found', { status: 404 });
    if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return new Response('This address speaks WebSocket only.', { status: 426 });
    if (!originAllowed(request.headers.get('Origin'), env.ALLOWED_ORIGINS)) return new Response('Forbidden', { status: 403 });

    const asked = url.searchParams.get('room');
    const room = (code: string, want: 'host' | 'guest'): Promise<Response> =>
      env.ROOM.get(env.ROOM.idFromName(code)).fetch(new Request(`https://room/${want}/${code}`, request));

    if (url.searchParams.has('host') || asked === null) {
      const wanted = asked === null ? null : normalizeRoom(asked);
      if (asked !== null && !wanted) return refuse('taken', `Room code "${asked}" is not available.`);
      for (let i = 0; i < 12; i++) {
        const res = await room(wanted ?? randomRoom(), 'host');
        if (res.status !== 409) return res;
        if (wanted) return refuse('taken', `Room code "${wanted}" is not available.`);
      }
      return refuse('busy', 'Could not allocate a room code.');
    }
    const code = normalizeRoom(asked);
    if (!code) return refuse('no_room', `No game with code "${asked.toUpperCase()}". Check the code and try again.`);
    return room(code, 'guest');
  },
} satisfies ExportedHandler<Env>;

/** What a socket remembers across hibernation. */
interface Meta { id: string; want: 'host' | 'guest'; role: 'none' | 'host' | 'guest'; room: string; at: number }
interface Bucket { msgs: number; bytes: number; last: number; dropped: number; warned: number }

const newId = (): string => {
  const a = crypto.getRandomValues(new Uint32Array(2));
  return `c${a[0]!.toString(36)}${a[1]!.toString(36)}`;
};

export class RelayRoom extends DurableObject<Env> {
  private readonly meta = new Map<WebSocket, Meta>();
  private readonly buckets = new Map<WebSocket, Bucket>();
  private readonly guests = new Map<string, WebSocket>();
  private host: WebSocket | null = null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    // After hibernation the room is rebuilt from what each socket remembers.
    for (const ws of ctx.getWebSockets()) {
      const m = ws.deserializeAttachment() as Meta | null;
      if (!m) continue;
      this.meta.set(ws, m);
      if (m.role === 'host') this.host = ws;
      else if (m.role === 'guest') this.guests.set(m.id, ws);
    }
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(KEEPALIVE, KEEPALIVE_REPLY));
  }

  override async fetch(request: Request): Promise<Response> {
    const [, want, room] = new URL(request.url).pathname.split('/');
    if ((want !== 'host' && want !== 'guest') || !room) return new Response('Bad request', { status: 400 });
    if (want === 'host' && [...this.meta.values()].some((m) => m.want === 'host')) return new Response('Taken', { status: 409 });
    if (this.meta.size >= MAX_SOCKETS) return new Response('Busy', { status: 429 });
    const pair = new WebSocketPair();
    const server = pair[1];
    this.ctx.acceptWebSocket(server);
    this.remember(server, { id: newId(), want, role: 'none', room, at: Date.now() });
    await this.wakeIn(HANDSHAKE_MS + 500);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  override async webSocketMessage(ws: WebSocket, data: string | ArrayBuffer): Promise<void> {
    const m = this.meta.get(ws);
    if (!m) return;
    const raw = typeof data === 'string' ? data : new TextDecoder().decode(data);
    if (raw.length > MAX_FRAME_CHARS) { this.error(ws, 'too_big', 'That message is too large for the relay.', true); return; }
    if (!this.allow(ws, m, raw.length)) return;

    // The game's own `send` frames, forwarded as text.
    if (m.role !== 'none' && raw.charCodeAt(raw.length - 1) === 125 /* } */) {
      if (raw.startsWith(SEND_ALL)) { this.forward(m, undefined, raw.slice(SEND_ALL.length, -1)); return; }
      if (raw.startsWith(SEND_TO)) {
        const q = raw.indexOf('"', SEND_TO.length);
        if (q > 0 && q - SEND_TO.length <= 32 && raw.startsWith(',"d":', q + 1)) { this.forward(m, raw.slice(SEND_TO.length, q), raw.slice(q + 6, -1)); return; }
      }
    }

    const f = parseFrame<ClientFrame>(raw);
    if (!f) { this.error(ws, 'bad_frame', 'Malformed message.'); return; }
    switch (f.t) {
      case 'ping': this.send(ws, { t: 'pong', n: typeof f.n === 'number' ? f.n : 0 }); return;
      case 'host': {
        if (m.role !== 'none') { this.error(ws, 'state', 'Already in a room.'); return; }
        if (f.v !== RELAY_VERSION) { this.versionError(ws, f.v); return; }
        if (m.want !== 'host' || this.host) { this.error(ws, 'taken', `Room code "${m.room}" is not available.`, true); return; }
        m.role = 'host'; this.host = ws; this.remember(ws, m);
        this.send(ws, { t: 'hosted', room: m.room, peer: m.id });
        return;
      }
      case 'join': {
        if (m.role !== 'none') { this.error(ws, 'state', 'Already in a room.'); return; }
        if (f.v !== RELAY_VERSION) { this.versionError(ws, f.v); return; }
        const code = normalizeRoom(typeof f.room === 'string' ? f.room : '');
        if (m.want !== 'guest' || !this.host || code !== m.room) {
          this.error(ws, 'no_room', `No game with code "${String(f.room ?? '').toUpperCase()}". Check the code and try again.`, true);
          return;
        }
        if (this.guests.size >= MAX_GUESTS) { this.error(ws, 'full', `That game is full (${MAX_GUESTS + 1} players max).`, true); return; }
        m.role = 'guest'; this.guests.set(m.id, ws); this.remember(ws, m);
        this.send(ws, { t: 'joined', room: m.room, peer: m.id, host: this.meta.get(this.host)!.id });
        this.send(this.host, { t: 'peer+', peer: m.id });
        return;
      }
      case 'send': {
        if (m.role === 'none') { this.error(ws, 'state', 'Not in a room.'); return; }
        this.forward(m, typeof f.to === 'string' ? f.to : undefined, f.d === undefined ? 'null' : JSON.stringify(f.d));
        return;
      }
      default: this.error(ws, 'bad_frame', 'Unknown message type.');
    }
  }

  override async webSocketClose(ws: WebSocket): Promise<void> {
    try { ws.close(1000, 'bye'); } catch { /* already closed */ }
    this.leave(ws);
  }

  override async webSocketError(ws: WebSocket): Promise<void> { this.leave(ws); }

  /** Handshake timeouts (timers would keep the room awake; an alarm does not). */
  override async alarm(): Promise<void> {
    const now = Date.now();
    let waiting = false;
    for (const [ws, m] of [...this.meta]) {
      if (m.role !== 'none') continue;
      if (now - m.at >= HANDSHAKE_MS) this.error(ws, 'timeout', 'No room request received.', true);
      else waiting = true;
    }
    if (waiting) await this.wakeIn(HANDSHAKE_MS);
  }

  // ------------------------------------------------------------------ internals

  /**
   * `{"t":"send",...,"d":PAYLOAD}` becomes `{"d":PAYLOAD,"t":"msg","from":"ID"}`. Our keys come last, so whatever a
   * hostile client puts where the payload goes, it cannot set `t` or `from` in what the receiver parses.
   */
  private forward(m: Meta, to: string | undefined, payload: string): void {
    const out = `{"d":${payload},"t":"msg","from":"${m.id}"}`;
    if (m.role === 'guest') { this.raw(this.host, out); return; }
    if (to !== undefined) { this.raw(this.guests.get(to), out); return; }
    for (const g of this.guests.values()) this.raw(g, out);
  }

  private leave(ws: WebSocket): void {
    const m = this.meta.get(ws);
    if (!m) return;
    this.forget(ws);
    if (m.role === 'host' && this.host === ws) {
      this.host = null;
      for (const g of [...this.guests.values()]) {
        this.send(g, { t: 'closed', reason: 'The host disconnected. The game has ended.' });
        this.forget(g);
        try { g.close(4000, 'room closed'); } catch { /* gone */ }
      }
      this.guests.clear();
    } else if (m.role === 'guest' && this.guests.get(m.id) === ws) {
      this.guests.delete(m.id);
      this.send(this.host, { t: 'peer-', peer: m.id, reason: 'left' });
    }
  }

  private allow(ws: WebSocket, m: Meta, size: number): boolean {
    const k = m.role === 'host' ? 4 : 1, msgRate = MSGS_PER_SEC * k, byteRate = BYTES_PER_SEC * k, now = Date.now();
    let b = this.buckets.get(ws);
    if (!b) { b = { msgs: msgRate * 2, bytes: byteRate * 4, last: now, dropped: 0, warned: 0 }; this.buckets.set(ws, b); }
    const dt = Math.max(0, (now - b.last) / 1000);
    b.last = now;
    b.msgs = Math.min(msgRate * 2, b.msgs + dt * msgRate) - 1;
    b.bytes = Math.min(byteRate * 4, b.bytes + dt * byteRate) - size;
    if (b.msgs >= 0 && b.bytes >= 0) return true;
    b.dropped++;
    if (now - b.warned > 2000) { b.warned = now; this.error(ws, 'rate', 'Too many messages - some were dropped.'); }
    if (b.dropped > 2000) this.error(ws, 'rate', 'Connection closed: sustained message flood.', true);
    return false;
  }

  private versionError(ws: WebSocket, v: unknown): void {
    this.error(ws, 'version', `This game is a different version than the relay (game ${String(v)}, relay ${RELAY_VERSION}). Update and reload.`, true);
  }

  private error(ws: WebSocket, code: RelayErrorCode, message: string, fatal = false): void {
    this.send(ws, { t: 'error', code, message, fatal: fatal || undefined });
    if (!fatal) return;
    this.leave(ws);
    try { ws.close(4001, code); } catch { /* gone */ }
  }

  private send(ws: WebSocket | null | undefined, f: RelayFrame): void { this.raw(ws, json(f)); }
  private raw(ws: WebSocket | null | undefined, text: string): void {
    if (!ws) return;
    try { ws.send(text); } catch { /* closing */ }
  }

  private remember(ws: WebSocket, m: Meta): void { this.meta.set(ws, m); ws.serializeAttachment(m); }
  private forget(ws: WebSocket): void {
    this.meta.delete(ws);
    this.buckets.delete(ws);
    try { ws.serializeAttachment(null); } catch { /* gone */ }
  }

  private async wakeIn(ms: number): Promise<void> {
    const at = Date.now() + ms, current = await this.ctx.storage.getAlarm();
    if (current === null || current > at) await this.ctx.storage.setAlarm(at);
  }
}
