/**
 * Public entry of the audio engine. Gameplay code normally only uses `game.audio` (IAudio); import from here for
 * the extras (music layers, offline rendering, validation).
 */
import type { Game } from '@/core/game';
import type { AudioExt } from './engine';

export { AudioEngine, positional, defaultThrottle, stackGain, type AudioExt, type AudioEngineOpts, type DefSource } from './engine';
export { renderOffline, defaultSeconds, type RenderKind, type RenderOpts } from './offline';
export { validateSfx, validateMusic, validateAmbience, sfxDuration } from './recipe';
export { parseNotes, noteToMidi, midiToFreq, freqOf, SCALES } from './notes';
export { analyse, edges, highShare, encodeWav, toBase64, type AudioStats, type EdgeStats } from './analysis';

/** The extended audio API (music layers, mirroring hook, debug info), or null if the engine is not installed. */
export function audioExt(game: Game): AudioExt | null {
  const a = (game as { audio?: unknown }).audio as Partial<AudioExt> | undefined;
  return a && typeof a.layers === 'function' ? (a as AudioExt) : null;
}
