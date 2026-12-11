/**
 * Co-op relay: rooms with 4-letter codes, one host + up to 3 guests, JSON message relay between them.
 * No game logic and no persistence: the host's browser is the authority, the relay only forwards frames.
 *
 *   import { attachRelay } from './relay';
 *   const relay = attachRelay(httpServer);            // mounts on ws://<host>/relay
 *
 * Wire protocol: src/net/relay-protocol.ts. Limits: max message size, per-connection token-bucket rate limits,
 * heartbeat (ws ping) with dead-connection reaping, handshake timeout, max rooms.
 */
import type { IncomingMessage, Server } from 'node:http';
import type { Duplex } from 'node:stream';
import { WebSocketServer, type RawData, type WebSocket } from 'ws';
import {
  MAX_GUESTS, MAX_MESSAGE_BYTES, RELAY_PATH, RELAY_VERSION, normalizeRoom, parseFrame, randomRoom,
  type ClientFrame, type RelayErrorCode, type RelayFrame,
} from '../src/net/relay-protocol.ts';

export interface RelayOptions {
  /** Max frame size in bytes (default 4 MB). */
  maxMessageBytes?: number;
  /** Guests per room (default 3). */
  maxGuests?: number;
  maxRooms?: number;
  /** Heartbeat interval; a socket that misses one pong is terminated (default 10 s). */
  heartbeatMs?: number;
  /** A socket must send host/join within this time (default 10 s). */
  handshakeMs?: number;
  /** Sustained messages per second per connection (host gets 4x). Default 120. */
  msgsPerSec?: number;
  /** Sustained bytes per second per connection (host gets 4x). Default 1 MB. */
  bytesPerSec?: number;
  /**
   * Accept WebSocket upgrades only from these page origins (exact `https://host:port` strings, or a predicate).
   * Default: any origin (LAN play). Requests without an Origin header (native clients, tests) are allowed unless
   * `requireOrigin`.
   */
  allowedOrigins?: readonly string[] | ((origin: string) => boolean);
  requireOrigin?: boolean;
  /** Close rooms in which nobody sent anything for this long (stale tabs; default 30 min, 0 = never). */
  roomIdleMs?: number;
  /** Max simultaneous sockets per remote address (default 16). */
  maxConnsPerIp?: number;
  /**
   * Behind a reverse proxy every socket comes from the proxy's address: name the request header that carries the
   * real client address (`fly-client-ip`, `x-forwarded-for`) so the per-address limit counts players, not the proxy.
   */
  clientIpHeader?: string;
  log?: (msg: string) => void;
}

export interface Relay {
  readonly wss: WebSocketServer;
  /** Open rooms (diagnostics). */
  rooms(): { code: string; guests: number }[];
  close(): Promise<void>;
}

interface Conn {
  ws: WebSocket;
  id: string;
  room: Room | null;
  role: 'none' | 'host' | 'guest';
  alive: boolean;
  msgTokens: number;
  byteTokens: number;
  last: number;
  dropped: number;
  rateWarned: number;
  handshake: ReturnType<typeof setTimeout> | null;
}

interface Room { code: string; host: Conn; guests: Map<string, Conn>; active: number }

class Bucket {
  static refill(c: Conn, msgRate: number, byteRate: number, now: number): void {
    const dt = Math.max(0, (now - c.last) / 1000);
    c.last = now;
    c.msgTokens = Math.min(msgRate * 2, c.msgTokens + dt * msgRate);
    c.byteTokens = Math.min(byteRate * 4, c.byteTokens + dt * byteRate);
  }
}

export function attachRelay(server: Server, path: string = RELAY_PATH, o: RelayOptions = {}): Relay {
  const maxBytes = o.maxMessageBytes ?? MAX_MESSAGE_BYTES;
  const maxGuests = o.maxGuests ?? MAX_GUESTS;
  const maxRooms = o.maxRooms ?? 200;
  const msgRate = o.msgsPerSec ?? 120;
  const byteRate = o.bytesPerSec ?? 1024 * 1024;
  const log = o.log ?? (() => {});
  const wss = new WebSocketServer({ noServer: true, maxPayload: maxBytes, perMessageDeflate: false });
  const rooms = new Map<string, Room>();
  let nextId = 1;
  const roomIdleMs = o.roomIdleMs ?? 30 * 60_000;
  const maxPerIp = o.maxConnsPerIp ?? 16;
  const perIp = new Map<string, number>();
  const originOk = (origin: string | undefined): boolean => {
    if (!origin) return !o.requireOrigin;
    const a = o.allowedOrigins;
    if (!a) return true;
    return typeof a === 'function' ? a(origin) : a.includes(origin);
  };
  const reject = (socket: Duplex, code: number, text: string): void => {
    try { socket.write(`HTTP/1.1 ${code} ${text}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`); } catch { /* closed */ }
    socket.destroy();
  };

  const onUpgrade = (req: IncomingMessage, socket: Duplex, head: Buffer): void => {
    let pathname = '';
    try { pathname = new URL(req.url ?? '', 'http://x').pathname; } catch { /* ignore */ }
    if (pathname !== path) {
      // Not ours (e.g. Vite HMR): leave it to other listeners, or refuse it when nobody else handles upgrades.
      if (server.listenerCount('upgrade') <= 1) socket.destroy();
      return;
    }
    if (!originOk(req.headers.origin)) { log(`refused origin ${String(req.headers.origin)}`); reject(socket, 403, 'Forbidden'); return; }
    const forwarded = o.clientIpHeader ? String(req.headers[o.clientIpHeader.toLowerCase()] ?? '').split(',')[0]!.trim() : '';
    const ip = forwarded || (req.socket.remoteAddress ?? '?');
    if ((perIp.get(ip) ?? 0) >= maxPerIp) { log(`refused ${ip}: too many connections`); reject(socket, 429, 'Too Many Requests'); return; }
    wss.handleUpgrade(req, socket, head, (ws) => {
      perIp.set(ip, (perIp.get(ip) ?? 0) + 1);
      ws.once('close', () => { const n = (perIp.get(ip) ?? 1) - 1; if (n > 0) perIp.set(ip, n); else perIp.delete(ip); });
      wss.emit('connection', ws, req);
    });
  };
  server.on('upgrade', onUpgrade);

  const send = (c: Conn, f: RelayFrame): void => {
    if (c.ws.readyState === c.ws.OPEN) c.ws.send(JSON.stringify(f));
  };
  const error = (c: Conn, code: RelayErrorCode, message: string, fatal = false): void => {
    send(c, { t: 'error', code, message, fatal: fatal || undefined });
    if (fatal) c.ws.close(4001, code);
  };

  const closeRoom = (room: Room, reason: string): void => {
    if (rooms.get(room.code) !== room) return;
    rooms.delete(room.code);
    room.host.room = null;
    for (const g of room.guests.values()) {
      send(g, { t: 'closed', reason });
      g.room = null;
      g.ws.close(4000, 'room closed');
    }
    room.guests.clear();
    log(`room ${room.code} closed (${reason})`);
  };

  const leave = (c: Conn, reason: string): void => {
    const room = c.room;
    if (!room) return;
    c.room = null;
    if (c.role === 'host') closeRoom(room, reason === 'left' ? 'The host closed the game.' : 'The host disconnected. The game has ended.');
    else if (room.guests.delete(c.id)) send(room.host, { t: 'peer-', peer: c.id, reason });
  };

  const handle = (c: Conn, raw: string, bytes: number): void => {
    Bucket.refill(c, msgRate * (c.role === 'host' ? 4 : 1), byteRate * (c.role === 'host' ? 4 : 1), Date.now());
    c.msgTokens -= 1;
    c.byteTokens -= bytes;
    if (c.msgTokens < 0 || c.byteTokens < 0) {
      c.dropped++;
      const now = Date.now();
      if (now - c.rateWarned > 2000) { c.rateWarned = now; error(c, 'rate', 'Too many messages - some were dropped.'); }
      if (c.dropped > 2000) error(c, 'rate', 'Connection closed: sustained message flood.', true);
      return;
    }
    const f = parseFrame<ClientFrame>(raw);
    if (!f) { error(c, 'bad_frame', 'Malformed message.'); return; }
    switch (f.t) {
      case 'ping': send(c, { t: 'pong', n: typeof f.n === 'number' ? f.n : 0 }); return;
      case 'host': {
        if (c.role !== 'none') { error(c, 'state', 'Already in a room.'); return; }
        if (f.v !== RELAY_VERSION) { error(c, 'version', `This game is a different version than the relay (game ${f.v}, relay ${RELAY_VERSION}). Update and reload.`, true); return; }
        if (rooms.size >= maxRooms) { error(c, 'busy', 'The relay is full right now. Try again later.', true); return; }
        let code = f.room !== undefined ? normalizeRoom(f.room) : null;
        if (f.room !== undefined && (!code || rooms.has(code))) { error(c, 'taken', `Room code "${f.room}" is not available.`, true); return; }
        for (let i = 0; !code && i < 1000; i++) { const r = randomRoom(); if (!rooms.has(r)) code = r; }
        if (!code) { error(c, 'busy', 'Could not allocate a room code.', true); return; }
        const room: Room = { code, host: c, guests: new Map(), active: Date.now() };
        rooms.set(code, room);
        c.room = room; c.role = 'host';
        if (c.handshake) { clearTimeout(c.handshake); c.handshake = null; }
        send(c, { t: 'hosted', room: code, peer: c.id });
        log(`room ${code} opened by ${c.id}`);
        return;
      }
      case 'join': {
        if (c.role !== 'none') { error(c, 'state', 'Already in a room.'); return; }
        if (f.v !== RELAY_VERSION) { error(c, 'version', `This game is a different version than the relay (game ${f.v}, relay ${RELAY_VERSION}). Update and reload.`, true); return; }
        const code = normalizeRoom(typeof f.room === 'string' ? f.room : '');
        const room = code ? rooms.get(code) : undefined;
        if (!room) { error(c, 'no_room', `No game with code "${String(f.room ?? '').toUpperCase()}". Check the code and try again.`, true); return; }
        if (room.guests.size >= maxGuests) { error(c, 'full', `That game is full (${maxGuests + 1} players max).`, true); return; }
        room.guests.set(c.id, c);
        c.room = room; c.role = 'guest';
        if (c.handshake) { clearTimeout(c.handshake); c.handshake = null; }
        send(c, { t: 'joined', room: room.code, peer: c.id, host: room.host.id });
        send(room.host, { t: 'peer+', peer: c.id });
        return;
      }
      case 'send': {
        const room = c.room;
        if (!room) { error(c, 'state', 'Not in a room.'); return; }
        room.active = Date.now();
        if (c.role === 'guest') { forward(room.host, c.id, f.d); return; }
        if (typeof f.to === 'string') { const g = room.guests.get(f.to); if (g) forward(g, c.id, f.d); return; }
        for (const g of room.guests.values()) forward(g, c.id, f.d);
        return;
      }
      default: error(c, 'bad_frame', 'Unknown message type.');
    }
  };

  const forward = (to: Conn, from: string, d: unknown): void => send(to, { t: 'msg', from, d });

  wss.on('connection', (ws: WebSocket) => {
    const c: Conn = {
      ws, id: `c${(nextId++).toString(36)}`, room: null, role: 'none', alive: true,
      msgTokens: msgRate * 2, byteTokens: byteRate * 4, last: Date.now(), dropped: 0, rateWarned: 0, handshake: null,
    };
    c.handshake = setTimeout(() => { if (c.role === 'none') error(c, 'timeout', 'No room request received.', true); }, o.handshakeMs ?? 10_000);
    ws.on('pong', () => { c.alive = true; });
    ws.on('message', (data: RawData, isBinary: boolean) => {
      c.alive = true;
      const buf = Array.isArray(data) ? Buffer.concat(data) : Buffer.isBuffer(data) ? data : Buffer.from(data as ArrayBuffer);
      void isBinary; // binary frames are accepted as UTF-8 JSON too
      handle(c, buf.toString('utf8'), buf.length);
    });
    ws.on('close', () => {
      if (c.handshake) clearTimeout(c.handshake);
      leave(c, c.role === 'host' ? 'disconnected' : 'left');
    });
    ws.on('error', (e) => log(`socket ${c.id} error: ${e.message}`));
  });

  const beat = setInterval(() => {
    const now = Date.now();
    for (const room of [...rooms.values()]) {
      if (roomIdleMs > 0 && now - room.active > roomIdleMs) {
        closeRoom(room, 'The game was idle for too long and has ended.');
        room.host.ws.close(4000, 'idle');
        continue;
      }
      for (const c of [room.host, ...room.guests.values()]) {
        if (!c.alive) { log(`reaping dead socket ${c.id}`); c.ws.terminate(); continue; }
        c.alive = false;
        try { c.ws.ping(); } catch { /* closing */ }
      }
    }
  }, o.heartbeatMs ?? 10_000);
  beat.unref?.();

  return {
    wss,
    rooms: () => [...rooms.values()].map((r) => ({ code: r.code, guests: r.guests.size })),
    close: () => new Promise<void>((resolve) => {
      clearInterval(beat);
      server.off('upgrade', onUpgrade);
      for (const room of [...rooms.values()]) closeRoom(room, 'The server is shutting down.');
      for (const ws of wss.clients) ws.terminate();
      wss.close(() => resolve());
    }),
  };
}
