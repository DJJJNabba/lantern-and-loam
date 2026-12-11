/**
 * Wire protocol between a client (host or guest) and the relay server (server/relay.ts).
 * Pure types + helpers, no DOM / Node imports: shared by the browser client and the Node relay.
 *
 * Every frame is one UTF-8 JSON text message `{ t: <tag>, ... }`. The relay never looks inside `d` (game data).
 *
 *   client -> relay                         relay -> client
 *   { t:'host', v, room? }                  { t:'hosted', room, peer }            (you are the host)
 *   { t:'join', v, room }                   { t:'joined', room, peer, host }       (you are a guest)
 *   { t:'send', to?, d }                    { t:'msg', from, d }
 *   { t:'ping', n }                         { t:'pong', n }
 *                                           { t:'peer+', peer } / { t:'peer-', peer, reason }   (host only)
 *                                           { t:'error', code, message, fatal? }
 *                                           { t:'closed', reason }                 (room closed; socket closes next)
 * `send` from the host: `to` = a guest peer id, or omitted = every guest. From a guest: always delivered to the host.
 */
export const RELAY_VERSION = 1;
export const RELAY_PATH = '/relay';
/** Room codes: 4 letters, no I/O (easy to read aloud). */
export const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const ROOM_CODE_LENGTH = 4;
export const MAX_GUESTS = 3;
/** Largest frame the relay accepts (bytes). Join snapshots are the biggest messages. */
export const MAX_MESSAGE_BYTES = 4 * 1024 * 1024;

export type ClientFrame =
  | { t: 'host'; v: number; room?: string }
  | { t: 'join'; v: number; room: string }
  | { t: 'send'; to?: string; d: unknown }
  | { t: 'ping'; n: number };

export type RelayFrame =
  | { t: 'hosted'; room: string; peer: string }
  | { t: 'joined'; room: string; peer: string; host: string }
  | { t: 'peer+'; peer: string }
  | { t: 'peer-'; peer: string; reason: string }
  | { t: 'msg'; from: string; d: unknown }
  | { t: 'pong'; n: number }
  | { t: 'error'; code: RelayErrorCode; message: string; fatal?: boolean }
  | { t: 'closed'; reason: string };

export type RelayErrorCode = 'version' | 'no_room' | 'full' | 'taken' | 'bad_frame' | 'rate' | 'too_big' | 'state' | 'busy' | 'timeout';

/** Normalise user input into a room code ("ab cd" -> "ABCD"); null if it cannot be one. */
export function normalizeRoom(s: string | undefined | null): string | null {
  if (!s) return null;
  const c = s.toUpperCase().replace(/[^A-Z]/g, '');
  if (c.length !== ROOM_CODE_LENGTH) return null;
  for (const ch of c) if (!ROOM_ALPHABET.includes(ch)) return null;
  return c;
}

export function randomRoom(rand: () => number = Math.random): string {
  let s = '';
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) s += ROOM_ALPHABET[Math.floor(rand() * ROOM_ALPHABET.length)];
  return s;
}

/** Parse a JSON frame; null if it is not an object with a string `t`. */
export function parseFrame<T extends { t: string }>(raw: string): T | null {
  try {
    const v = JSON.parse(raw) as unknown;
    return v && typeof v === 'object' && !Array.isArray(v) && typeof (v as { t?: unknown }).t === 'string' ? (v as T) : null;
  } catch { return null; }
}

/** UTF-8 byte length of a string (stats / limits) without allocating. */
export function utf8Length(s: string): number {
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x80) n += 1;
    else if (c < 0x800) n += 2;
    else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) { n += 4; i++; }
    else n += 3;
  }
  return n;
}
