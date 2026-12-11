/**
 * Several relays for one build (`VITE_RELAY_URL=wss://a/relay,wss://b/relay`, docs/HOSTING.md §3): a host opens its
 * room on whichever relay answers it fastest, and a room code says which relay it lives on, so a guest who only has
 * the four letters still finds the room.
 *
 * The rule: relay number = position of the code's first letter in the room alphabet, modulo the number of relays.
 * A host therefore asks its relay for a code that starts with one of that relay's letters.
 */
import type { Connector } from './channel';
import { ROOM_ALPHABET, ROOM_CODE_LENGTH, normalizeRoom } from './relay-protocol';

/** Relay addresses built into this build, in the order given (empty when the build has none). */
export function builtInRelays(): string[] {
  const v = import.meta.env?.VITE_RELAY_URL as string | undefined;
  if (typeof v !== 'string') return [];
  return v.split(',').map((s) => s.trim()).filter((s) => s.startsWith('wss://') || s.startsWith('ws://'));
}

/** Which of `count` relays a room code lives on. */
export function relayIndexForRoom(code: string, count: number): number {
  const i = ROOM_ALPHABET.indexOf(code[0] ?? '');
  return count > 0 && i >= 0 ? i % count : 0;
}

/** A random room code that lives on relay `index` of `count`. */
export function randomRoomOn(index: number, count: number, rand: () => number = Math.random): string {
  const firsts = [...ROOM_ALPHABET].filter((_, i) => i % count === index);
  let s = firsts[Math.floor(rand() * firsts.length)] ?? ROOM_ALPHABET[0]!;
  for (let i = 1; i < ROOM_CODE_LENGTH; i++) s += ROOM_ALPHABET[Math.floor(rand() * ROOM_ALPHABET.length)];
  return s;
}

/** `wss://host/relay` -> `https://host/health` (every relay answers there, to any page). */
export function healthUrl(relay: string): string {
  const u = new URL(relay);
  u.protocol = u.protocol === 'ws:' ? 'http:' : 'https:';
  u.pathname = '/health'; u.search = ''; u.hash = '';
  return u.toString();
}

export interface RankOptions {
  fetch?: (url: string, init: { cache: 'no-store'; signal?: AbortSignal }) => Promise<{ ok: boolean }>;
  now?: () => number;
  /** A relay that has not answered by then counts as unreachable. */
  timeoutMs?: number;
}

/**
 * Relay indexes, nearest first. Each relay is asked twice: the first answer pays for the connection (DNS, TLS), the
 * second is one round trip. A relay that cannot be reached goes last, in the order given.
 */
export async function rankRelays(relays: readonly string[], o: RankOptions = {}): Promise<number[]> {
  const f = o.fetch ?? (globalThis.fetch ? (u: string, init: RequestInit) => globalThis.fetch(u, init) : undefined);
  const now = o.now ?? (() => (globalThis.performance ? performance.now() : Date.now()));
  const order = relays.map((_, i) => i);
  if (!f || relays.length < 2) return order;
  const time = async (url: string): Promise<number> => {
    const ctl = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = setTimeout(() => ctl?.abort(), o.timeoutMs ?? 2500);
    try {
      const health = healthUrl(url);
      if (!(await f(health, { cache: 'no-store', signal: ctl?.signal })).ok) return Infinity;
      const t0 = now();
      if (!(await f(health, { cache: 'no-store', signal: ctl?.signal })).ok) return Infinity;
      return now() - t0;
    } catch { return Infinity; } finally { clearTimeout(timer); }
  };
  const ms = await Promise.all(relays.map(time));
  return order.sort((a, b) => (ms[a]! === ms[b]! ? a - b : ms[a]! - ms[b]!));
}

const isTaken = (e: unknown): boolean => (e as { code?: unknown } | null)?.code === 'taken';

/**
 * One connector over several relays. Hosting: the nearest relay, then the next if that one cannot be reached.
 * Joining: the relay the code names.
 */
export function multiRelayConnector(
  relays: readonly string[],
  make: (url: string) => Connector,
  rank: (relays: readonly string[]) => Promise<number[]> = rankRelays,
): Connector {
  const n = relays.length;
  let ranked: Promise<number[]> | null = null;
  return {
    url: relays[0]!,
    async openHost(opts) {
      const asked = opts.room;
      if (asked) {
        const code = normalizeRoom(asked);
        return make(relays[code ? relayIndexForRoom(code, n) : 0]!).openHost(opts);
      }
      const order = await (ranked ??= rank(relays).catch(() => relays.map((_, i) => i)));
      let last: unknown = new Error('No co-op relay is configured.');
      for (const i of order) {
        // a code in this relay's share of the alphabet; a clash with a room that is already open just draws again
        for (let attempt = 0; attempt < 8; attempt++) {
          try { return await make(relays[i]!).openHost({ ...opts, room: randomRoomOn(i, n) }); }
          catch (e) { last = e; if (!isTaken(e)) break; }
        }
      }
      throw last;
    },
    openGuest(room) {
      const code = normalizeRoom(room);
      return make(relays[code ? relayIndexForRoom(code, n) : 0]!).openGuest(room);
    },
  };
}
