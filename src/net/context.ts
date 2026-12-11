/** What a co-op session needs from its game (kept tiny so sessions are easy to test). */
import type { Game } from '@/core/game';
import type { Kernel } from '@/kernel';

export interface CoopCtx {
  readonly game: Game;
  readonly kernel: Kernel;
  /** Frame clock in seconds (motion timestamps). */
  now(): number;
  /** Wall clock in ms (ping). */
  wall(): number;
  log(...a: unknown[]): void;
  report(where: string, err: unknown): void;
}

/** Owner motion send rate (players), authority entity snapshot rate, ping interval, action timeout. */
export const OWNER_HZ = 15;
export const AUTHORITY_HZ = 10;
export const PING_EVERY = 2;
export const KEEPALIVE_EVERY = 1;
export const ACTION_TIMEOUT_MS = 10_000;
export const JOIN_TIMEOUT_MS = 20_000;

/** Duck-typed audio hook (the audio engine is an optional neighbour; see audioExt in @/engine/audio). */
export type SfxHookTarget = { onPositional?: ((id: string, opts: Record<string, unknown>) => void) | undefined; sfx?: (id: string, opts?: Record<string, unknown>) => void };
