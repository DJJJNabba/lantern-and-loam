/**
 * Offline rendering of any audio def through the same graph as the live engine (self-test, WAV export, tools).
 * Browser only (OfflineAudioContext).
 */
import type { AmbienceDef, MusicDef, SfxDef } from '@/core/schema/audio';
import { AmbiencePlayer } from './ambience';
import { buildGraph } from './graph';
import { sfxDuration } from './recipe';
import { SongPlayer } from './sequencer';
import { playSfx } from './sfx';
import { mulberry32 } from './dsp';

export type RenderKind = 'sfx' | 'music' | 'ambience';

export interface RenderOpts {
  seconds?: number;
  sampleRate?: number;
  /** Include the master limiter (default true). The self-test renders without it to catch clipping honestly. */
  limiter?: boolean;
  /** Music dynamic layers. */
  layers?: Record<string, number>;
  /** For ambience events that reference sfx ids. */
  lookupSfx?: (id: string) => SfxDef | undefined;
  /** Deterministic randomness (default seed 1). */
  seed?: number;
}

export function defaultSeconds(kind: RenderKind, def: SfxDef | MusicDef | AmbienceDef): number {
  if (kind === 'sfx') return Math.min(14, sfxDuration(def as SfxDef) + 1.2);
  return kind === 'music' ? 20 : 8;
}

export async function renderOffline(kind: RenderKind, def: SfxDef | MusicDef | AmbienceDef, o: RenderOpts = {}): Promise<AudioBuffer> {
  const sr = o.sampleRate ?? 44100;
  const seconds = o.seconds ?? defaultSeconds(kind, def);
  const ctx = new OfflineAudioContext(2, Math.ceil(sr * seconds), sr);
  const g = buildGraph(ctx, { limiter: o.limiter !== false });
  const rand = mulberry32(o.seed ?? 1);
  if (kind === 'sfx') {
    playSfx(g, def as SfxDef, 0.01, { pitch: 1, gain: 1, pan: 0, rand });
  } else if (kind === 'music') {
    const song = new SongPlayer(g, def as MusicDef, 0.05, o.layers ?? {});
    song.scheduleUntil(seconds);
  } else {
    const p = new AmbiencePlayer(g, def as AmbienceDef, o.lookupSfx ?? (() => undefined), 0, undefined, rand);
    p.out.gain.value = 1;
    p.scheduleUntil(seconds);
  }
  return ctx.startRendering();
}
