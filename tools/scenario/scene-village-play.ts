/**
 * Stage and play one village scene (src/content/cutscenes/village) in the real game, the way it would trigger:
 * travel to the scene's map next to its staging spot, set the clock and weather its trigger wants, then play it.
 *   npm run shot -- --params "scenario=scene-village-play&scene=village.posy.h2" --ready "window.__scenarioDone === true" --out .scratch/scenes-b/x.png
 * Storyboards (6-8 frames, advancing dialogue): tools/scenario/scene-village-board.ts (a --script for npm run shot).
 * Params: scene (id), at (seconds to wait after starting, default 1.5).
 */
import type { Condition } from '@/core/schema';
import type { SceneDef } from '@/systems/cutscenes';
import { defineScenario } from './_lib';

/** Walk a condition tree and collect the first value of each interesting field. */
function scan(c: Condition | undefined, out: { spot?: string; weather?: string; season?: string; day?: number; dow?: number }): void {
  if (!c) return;
  const custom = c.custom as { id?: string; args?: { spot?: string } } | undefined;
  if (custom?.id === 'scenes.near' && custom.args?.spot && !out.spot) out.spot = custom.args.spot;
  if (c.weather && !out.weather) out.weather = Array.isArray(c.weather) ? c.weather[0] : c.weather;
  if (c.season && !out.season) out.season = Array.isArray(c.season) ? c.season[0] : c.season;
  if (c.day !== undefined && out.day === undefined) out.day = Array.isArray(c.day) ? c.day[0] : c.day;
  if (c.dayOfWeek !== undefined && out.dow === undefined) out.dow = Array.isArray(c.dayOfWeek) ? c.dayOfWeek[0] : c.dayOfWeek;
  for (const k of c.all ?? []) scan(k, out);
  if (c.any?.length) scan(c.any[0], out);
}

const hhmm = (m: number): string => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}${String(m % 60).padStart(2, '0')}`;

export default defineScenario({
  id: 'scene-village-play',
  description: 'Play a village scene where it triggers (map, spot, time, weather from its trigger).',
  params: { freeze: '1', hud: '0' },
  async run(game, h) {
    const id = game.debug.params.scene ?? 'village.posy.h2';
    const cs = game.systems.get('cutscenes');
    const def = cs.get(id) as SceneDef | undefined;
    if (!def) { h.log(`no scene ${id}`); return; }
    const w = def.when ?? {};
    const info: { spot?: string; weather?: string; season?: string; day?: number; dow?: number } = {};
    scan(w.cond, info);
    if (info.season) h.cmd(`season ${info.season}`);
    if (info.day !== undefined) h.cmd(`day ${info.day}`);
    else if (info.dow !== undefined) h.cmd(`day ${info.dow + 1}`); // day 1 of a season is a Monday
    if (info.weather) h.cmd(`weather ${info.weather}`);
    if (w.time) h.cmd(`time ${hhmm(w.time[0] + 10)}`);
    const map = Array.isArray(w.map) ? w.map[0] : w.map;
    if (map) await h.travel(map, info.spot ?? (map.startsWith('int.') ? 'entry' : 'default'));
    await h.wait(0.8);
    void cs.playWith(id, { noSeen: true });
    await h.wait(Number(game.debug.params.at ?? 1.5));
  },
});
