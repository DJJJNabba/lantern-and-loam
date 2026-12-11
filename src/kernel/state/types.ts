/** State hub wire types (shared with the multiplayer + save layers). */
import type { Json, PlayerId } from '@/core/types';
import type { StorePath } from '@/core/net';
export type { PlayerStore, Store, StoreOpts, StorePath } from '@/core/net';

/** One authoritative change. `path: []` replaces the whole document. JSON-serialisable. */
export interface StatePatch {
  store: string;
  /** Set for per-player stores. */
  player?: PlayerId;
  path: StorePath;
  value?: Json;
  delete?: boolean;
}

export interface StateSnapshotEntry { /** store version */ v: number; value: Json }

/** All state as JSON (save files and guest join). */
export interface StateSnapshot {
  format: 1;
  shared: Record<string, StateSnapshotEntry>;
  players: Record<PlayerId, Record<string, StateSnapshotEntry>>;
}
