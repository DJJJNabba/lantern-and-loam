/**
 * Game protocol carried inside relay `send`/`msg` frames. One relay frame = one PACKET = an array of messages
 * (everything a peer produced during one frame, in order). Each message is `{ k: <tag>, ... }`.
 * Bump PROTOCOL_VERSION on any incompatible change: the host refuses guests with a different version.
 */
import type { Json, PlayerId } from '@/core/types';
import type { MapSnapshot } from '@/core/world';
import type { StatePatch, StateSnapshot } from '@/kernel';

export const PROTOCOL_VERSION = 1;

/** Final status error of a guest whose reconnect attempts failed (the title offers "rejoin" for it). */
export const LOST_CONNECTION = 'Lost connection to the host.';
/** Status error / `bye` reason when the host ended the room on purpose. */
export const HOST_CLOSED = 'The host closed the game.';

/** Owner motion sample: entity id, map, feet x/y, facing, anim, sender time (s). */
export interface MotionMsg { k: 'mv'; e: number; m: string; x: number; y: number; f: string; a: string; t: number; s?: PlayerId }

/** guest -> host */
export type GuestMsg =
  | { k: 'hello'; v: number; id: PlayerId; name: string; look: Json; resume?: boolean }
  | { k: 'act'; n: number; id: string; a: Json }
  | MotionMsg
  | { k: 'pi'; n: number }
  | { k: 'po'; n: number }
  | { k: 'bye' };

/** host -> guest */
export type HostMsg =
  | { k: 'welcome'; v: number; id: PlayerId; host: { id: PlayerId; name: string }; seed: number; snap: StateSnapshot; slices: Record<string, Json>; map: MapSnapshot | null; peers: PeerWire[] }
  | { k: 'deny'; code: string; message: string }
  | { k: 'p'; p: StatePatch }
  | { k: 'op'; o: Json }
  | { k: 'map'; s: MapSnapshot }
  | MotionMsg
  /** Authority entity motion for one map: flat [id, x, y, facing, anim, ...]. */
  | { k: 'ents'; m: string; t: number; l: (number | string)[] }
  | { k: 'res'; n: number; ok: true; r: Json }
  | { k: 'res'; n: number; ok: false; code: string; msg: string; refused: boolean }
  | { k: 'sig'; id: string; p: Json }
  | { k: 'sfx'; id: string; o: Json }
  /** A mirrored fx call (FxMirrorMsg from @/engine/fx). */
  | { k: 'fx'; m: Json }
  | { k: 'peers'; l: PeerWire[] }
  | { k: 'join'; id: PlayerId; name: string }
  | { k: 'leave'; id: PlayerId }
  | { k: 'pi'; n: number }
  | { k: 'po'; n: number }
  | { k: 'bye'; reason: string };

export interface PeerWire { id: PlayerId; name: string; ping: number }

export type Packet<M> = M[];

export function isPacket(d: unknown): d is Packet<{ k: string }> {
  return Array.isArray(d);
}

/** Player ids: short, url/save-safe. */
export function sanitizeId(s: unknown): string | null {
  if (typeof s !== 'string') return null;
  const c = s.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
  return c.length >= 2 && c !== 'host' ? c : null;
}

export function sanitizeName(s: unknown, fallback = 'Farmer'): string {
  if (typeof s !== 'string') return fallback;
  // eslint-disable-next-line no-control-regex
  const c = s.replace(/[\u0000-\u001f]/g, '').trim().slice(0, 24);
  return c || fallback;
}

export function randomId(rand: () => number = Math.random): string {
  let s = 'p-';
  const a = 'abcdefghijkmnpqrstuvwxyz23456789';
  for (let i = 0; i < 10; i++) s += a[Math.floor(rand() * a.length)];
  return s;
}
