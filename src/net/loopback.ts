/**
 * In-memory connector that behaves like the relay (rooms, peer ids, host-left / lost semantics) without sockets.
 * Every message is JSON round-tripped (like the wire) and delivered asynchronously in order.
 *
 *   const lb = createLoopback();
 *   installCoop(hostGame, lb); installCoop(guestGame, lb);
 *   lb.cut('c2');                      // simulate a guest's network dying
 */
import { newStats, type ChannelStats, type CloseKind, type Connector, type GuestChannel, type HostChannel } from './channel';
import { MAX_GUESTS, normalizeRoom, randomRoom, utf8Length } from './relay-protocol';

interface LbRoom { code: string; host: LbHost; guests: Map<string, LbGuest> }
interface LbHost extends HostChannel { _peer: string; _closed: boolean; _end(reason: string, kind: CloseKind): void }
interface LbGuest extends GuestChannel { _closed: boolean; _end(reason: string, kind: CloseKind): void }

export interface Loopback extends Connector {
  /** Open rooms. */
  rooms(): { code: string; guests: string[] }[];
  /** Simulate a network failure of one peer (guest peer id or the host's). */
  cut(peer: string): void;
  /** Deliver everything queued so far (tests). */
  settle(): Promise<void>;
}

export function createLoopback(opts: { delayMs?: number } = {}): Loopback {
  const rooms = new Map<string, LbRoom>();
  let nextPeer = 1;
  let inflight = 0;
  const deliver = (fn: () => void): void => {
    inflight++;
    const run = (): void => { inflight--; fn(); };
    if (opts.delayMs) setTimeout(run, opts.delayMs); else queueMicrotask(run);
  };
  const wire = (stats: ChannelStats, data: unknown): unknown => {
    const s = JSON.stringify(data);
    const n = utf8Length(s);
    stats.bytesOut += n; stats.msgsOut++;
    if (n > (stats.maxOut ?? 0)) stats.maxOut = n;
    return JSON.parse(s) as unknown;
  };
  const recv = (stats: ChannelStats, d: unknown): void => {
    const n = utf8Length(JSON.stringify(d));
    stats.bytesIn += n; stats.msgsIn++;
    if (n > (stats.maxIn ?? 0)) stats.maxIn = n;
  };

  const closeRoom = (room: LbRoom, reason: string): void => {
    rooms.delete(room.code);
    for (const g of room.guests.values()) deliver(() => g._end(reason, 'host-left'));
    room.guests.clear();
  };

  const lb: Loopback = {
    url: 'loopback://',
    rooms: () => [...rooms.values()].map((r) => ({ code: r.code, guests: [...r.guests.keys()] })),
    async openHost({ room }) {
      let code = room !== undefined ? normalizeRoom(room) : null;
      if (room !== undefined && (!code || rooms.has(code))) throw new Error(`Room code "${room}" is not available.`);
      while (!code || rooms.has(code)) code = randomRoom();
      const stats = newStats();
      const h: LbHost = {
        room: code, stats, _peer: `c${nextPeer++}`, _closed: false,
        onPeer: null, onMessage: null, onClose: null,
        send(peer, data) {
          if (h._closed) return;
          const g = r.guests.get(peer);
          if (!g) return;
          const d = wire(stats, data);
          deliver(() => { if (!g._closed) { recv(g.stats, d); g.onMessage?.(d); } });
        },
        broadcast(data) { for (const p of r.guests.keys()) h.send(p, data); },
        close() { if (h._closed) return; h._end('You left the game.', 'local'); closeRoom(r, 'The host closed the game.'); },
        _end(reason, kind) { if (h._closed) return; h._closed = true; h.onClose?.(reason, kind); },
      };
      const r: LbRoom = { code, host: h, guests: new Map() };
      rooms.set(code, r);
      return h;
    },
    async openGuest(room) {
      const code = normalizeRoom(room);
      const r = code ? rooms.get(code) : undefined;
      if (!r) throw new Error(`No game with code "${room.toUpperCase()}". Check the code and try again.`);
      if (r.guests.size >= MAX_GUESTS) throw new Error(`That game is full (${MAX_GUESTS + 1} players max).`);
      const stats = newStats();
      const peer = `c${nextPeer++}`;
      const g: LbGuest = {
        room: r.code, peer, stats, _closed: false, onMessage: null, onClose: null,
        send(data) {
          if (g._closed) return;
          const d = wire(stats, data);
          deliver(() => { if (!r.host._closed && r.guests.has(peer)) { recv(r.host.stats, d); r.host.onMessage?.(peer, d); } });
        },
        close() { if (g._closed) return; leaveGuest('left'); g._end('You left the game.', 'local'); },
        _end(reason, kind) { if (g._closed) return; g._closed = true; g.onClose?.(reason, kind); },
      };
      const leaveGuest = (reason: string): void => {
        if (!r.guests.delete(peer)) return;
        deliver(() => r.host.onPeer?.(peer, false, reason));
      };
      r.guests.set(peer, g);
      deliver(() => r.host.onPeer?.(peer, true));
      return g;
    },
    cut(peer) {
      for (const r of [...rooms.values()]) {
        if (r.host._peer === peer) { deliver(() => r.host._end('Lost connection to the relay.', 'lost')); closeRoom(r, 'The host disconnected. The game has ended.'); return; }
        const g = r.guests.get(peer);
        if (g) {
          r.guests.delete(peer);
          deliver(() => r.host.onPeer?.(peer, false, 'lost'));
          deliver(() => g._end('Lost connection to the relay.', 'lost'));
          return;
        }
      }
    },
    async settle() {
      for (let i = 0; i < 50 && inflight > 0; i++) await new Promise<void>((res) => setTimeout(res, opts.delayMs ?? 0));
    },
  };
  return lb;
}
