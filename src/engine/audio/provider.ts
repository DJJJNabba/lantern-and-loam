/**
 * Audio provider (order 30): installs `game.audio` (an AudioEngine) using the sfx/music/ambience content registries.
 * Also drives the music `night` and `rain` layers from the clock when one exists (override with audioExt(game).layers).
 */
import { defineProvider, type Game } from '@/core/game';
import { AudioEngine } from './engine';
import { validateAmbience, validateMusic, validateSfx } from './recipe';

let engine: AudioEngine | null = null;
let lastAuto = '';

export default defineProvider({
  id: 'audio',
  order: 30,
  create(game) {
    const log = (...a: unknown[]) => { try { game.debug.log('audio', ...a); } catch { console.debug('[audio]', ...a); } };
    engine = new AudioEngine({
      sfx: game.content.sfx,
      music: game.content.music,
      ambience: game.content.ambience,
      settings: game.settings,
      log,
    });
    game.audio = engine;
    // validate shipped content once (problems are logged, never thrown)
    const problems = [
      ...game.content.sfx.all().flatMap(validateSfx),
      ...game.content.music.all().flatMap(validateMusic),
      ...game.content.ambience.all().flatMap(validateAmbience),
    ];
    if (problems.length) log(`${problems.length} audio content problem(s):\n  ${problems.slice(0, 40).join('\n  ')}`);
  },
  update(_dt: number, game: Game) {
    if (!engine) return;
    engine.tick();
    autoLayers(game, engine);
  },
});

function autoLayers(game: Game, e: AudioEngine): void {
  let clock: Game['clock'] | undefined;
  try { clock = game.clock; } catch { return; }
  if (!clock) return;
  let hour = 12, weather = 'clear';
  try { hour = clock.hour; weather = clock.weather; } catch { return; }
  const night = hour >= 19.5 || hour < 5.5 ? 1 : 0;
  const rain = weather === 'rain' || weather === 'storm' ? 1 : 0;
  const key = `${night}${rain}`;
  if (key === lastAuto) return;
  lastAuto = key;
  e.layers({ night, rain }, { fade: 6 });
}
