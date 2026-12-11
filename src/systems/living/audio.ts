/**
 * Ambience refinement. The atmosphere director (src/engine/atmosphere/sound.ts) chooses WHICH beds play and HOW LOUD
 * and calls `game.audio.ambience(layers)` whenever its choice changes; it only knows generic beds (`birds`,
 * `rain.light` indoors, `cave.drips`). It has no hook for variants, so `living` wraps `audio.ambience` once and
 * refines each request on its way to the synth:
 *
 *   PRECEDENCE: the atmosphere's gains always win. living never adds a bed of its own and never raises a gain; it
 *   only renames generic beds to specific ones that exist in content, keeping the gain:
 *     birds           -> birds.<season>          (outdoors)
 *     rain.light/heavy -> rain.roof (+ a little rain.light)   (indoors / under a roof)
 *     cave.drips      -> cave.<biome> (+ a little cave.drips)   (depths floors with a biome param)
 *   Missing ids (or a missing living system) leave the request untouched. The last request is replayed when the
 *   context (season / map) changes, so variants follow the player without waiting for the director.
 */
import type { Game } from '@/core/game';
import type { IMap } from '@/core/world';

export interface AmbienceCtx { season: string; indoor: boolean; cave: boolean; biome?: string }

/** Pure: refine an ambience request. `has(id)` = the bed exists in content. */
export function refineAmbience(layers: Readonly<Record<string, number>>, c: AmbienceCtx, has: (id: string) => boolean): Record<string, number> {
  const out: Record<string, number> = { ...layers };
  const move = (from: string, to: string, keep = 0): void => {
    const v = out[from];
    if (v === undefined || !has(to)) return;
    out[to] = Math.max(out[to] ?? 0, v);
    if (keep > 0) out[from] = v * keep; else delete out[from];
  };
  if (!c.indoor && !c.cave) move('birds', `birds.${c.season}`);
  if (c.indoor) {
    const rain = Math.max(out['rain.light'] ?? 0, out['rain.heavy'] ?? 0);
    if (rain > 0 && has('rain.roof')) {
      out['rain.roof'] = Math.max(out['rain.roof'] ?? 0, Math.min(1, rain * 1.6));
      if (out['rain.light'] !== undefined) out['rain.light'] *= 0.3;
      delete out['rain.heavy'];
    }
  }
  if (c.cave && c.biome) move('cave.drips', `cave.${c.biome}`, 0.35);
  return out;
}

export function ambienceCtx(game: Game, map: IMap | null): AmbienceCtx {
  let season = 'spring';
  try { season = game.clock.season; } catch { /* */ }
  if (!map) return { season, indoor: false, cave: false };
  const kind = map.def.kind;
  const cave = kind === 'cave';
  const indoor = !cave && (kind !== 'outdoor' || map.def.sky === false);
  const p = (map.params ?? {}) as Record<string, unknown>;
  const d = map.def as unknown as Record<string, unknown>;
  const biome = typeof p.biome === 'string' ? p.biome : typeof d.biome === 'string' ? d.biome : undefined;
  return { season, indoor, cave, biome };
}

/** Installs the wrapper once; `ctx()` gives the current context. Returns the uninstaller. */
export function installAmbience(game: Game, ctx: () => AmbienceCtx): { replay(): void; uninstall(): void } {
  const audio = (game as Partial<Game>).audio;
  if (!audio || typeof audio.ambience !== 'function') return { replay() {}, uninstall() {} };
  const original = audio.ambience.bind(audio);
  let last: Record<string, number> | null = null;
  let lastOpts: { fade?: number } | undefined;
  const has = (id: string): boolean => { try { return game.content.ambience.has(id); } catch { return false; } };
  const wrapped = (layers: Record<string, number>, opts?: { fade?: number }): void => {
    last = layers; lastOpts = opts;
    let refined = layers;
    try { refined = refineAmbience(layers, ctx(), has); } catch { refined = layers; }
    original(refined, opts);
  };
  (audio as { ambience: typeof wrapped }).ambience = wrapped;
  return {
    replay() { if (last) wrapped(last, { fade: lastOpts?.fade ?? 3 }); },
    uninstall() { if ((audio as { ambience: unknown }).ambience === wrapped) (audio as { ambience: typeof original }).ambience = original; },
  };
}
