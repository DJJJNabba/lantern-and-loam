/**
 * Channels: the byte pipe under the co-op session. A `Connector` opens a HostChannel (a room) or a GuestChannel
 * (membership of a room). Two implementations: `wsConnector` (real relay over WebSocket) and `createLoopback`
 * (in-memory, for tests). Sessions only see these interfaces, never sockets.
 */

/** Why a channel closed. `host-left`: the room ended (no reconnect). `lost`: network failure (guests may reconnect). */
export type CloseKind = 'local' | 'host-left' | 'lost' | 'refused';

export interface ChannelStats {
  bytesIn: number;
  bytesOut: number;
  msgsIn: number;
  msgsOut: number;
  /** Largest single frame sent / received so far (bytes; loopback + ws connectors). */
  maxOut?: number;
  maxIn?: number;
  /** How many of this channel's links are on a direct connection right now (direct.ts); absent = relay only. */
  direct?: number;
}

export interface HostChannel {
  readonly room: string;
  readonly stats: ChannelStats;
  /** Send JSON data to one guest peer. */
  send(peer: string, data: unknown): void;
  /** Send JSON data to every guest. */
  broadcast(data: unknown): void;
  close(): void;
  onPeer: ((peer: string, joined: boolean, reason?: string) => void) | null;
  onMessage: ((peer: string, data: unknown) => void) | null;
  onClose: ((reason: string, kind: CloseKind) => void) | null;
}

export interface GuestChannel {
  readonly room: string;
  readonly peer: string;
  readonly stats: ChannelStats;
  send(data: unknown): void;
  close(): void;
  onMessage: ((data: unknown) => void) | null;
  onClose: ((reason: string, kind: CloseKind) => void) | null;
}

export interface Connector {
  /** Human-readable endpoint (relay URL) for status/errors. */
  readonly url: string;
  openHost(opts: { room?: string }): Promise<HostChannel>;
  openGuest(room: string): Promise<GuestChannel>;
}

export const newStats = (): ChannelStats => ({ bytesIn: 0, bytesOut: 0, msgsIn: 0, msgsOut: 0 });
