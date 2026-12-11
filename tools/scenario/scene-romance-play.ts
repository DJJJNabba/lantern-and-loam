/**
 * Play one romance scene (src/content/cutscenes/romance) in the real game, staged where its trigger says:
 * travels to the trigger map (an interior's `entry`, else `spot=` or a sensible default), sets the clock to the
 * trigger window, the weather the trigger asks for, the bonds it needs, then runs `cutscene <id>` (not recorded as
 * seen). Pair with .scratch/scenes-a/storyboard.ts, which advances the dialogue and captures frames.
 *   npm run shot -- --params "scenario=scene-romance-play&seed=1&scene=romance.wren.h2" --ready "window.__scenarioDone === true" --out .scratch/scenes-a/x.png
 * Params: scene (required), spot (arrival spot override), at (minutes override, e.g. 1230), weather (override),
 * real=1 (also apply the bonds + gate flags the trigger asks for; the trigger then fires again after the debug run).
 */
import type { Condition } from '@/core/schema/common';
import type { SceneDef } from '@/systems/cutscenes/types';
import { defineScenario } from './_lib';

const ARRIVE: Record<string, string> = {
  kettlewick: 'default', farm: 'start', terrace_road: 'from.kettlewick', mirror_tarn: 'default', cedarhush: 'default',
  high_pasture: 'default', shrine_ruins: 'default', spirit_glade: 'default', steamrest: 'default', paddies: 'default',
};

function walkCond(c: Condition | undefined, fn: (c: Condition) => void): void {
  if (!c) return;
  fn(c);
  for (const x of c.all ?? []) walkCond(x, fn);
  for (const x of c.any ?? []) walkCond(x, fn);
}

export default defineScenario({
  id: 'scene-romance-play',
  description: 'Stage and play one romance cutscene by id (scene=romance.<npc>.<kind>).',
  params: { freeze: '1', hud: '0' },
  async run(game, h) {
    const id = game.debug.params.scene ?? 'romance.wren.h2';
    const cs = game.systems.has('cutscenes') ? game.systems.get('cutscenes') : null;
    const def = cs?.get(id) as SceneDef | undefined;
    if (!def) { h.log(`no scene ${id}`); return; }
    const w = def.when ?? {};
    const maps = w.map ? (Array.isArray(w.map) ? w.map : [w.map]) : [];
    const npc = id.split('.')[1];
    let hearts = 0; let weather: string | null = null; let dow: number | null = null; const flags: string[] = [];
    walkCond(w.cond, (c) => {
      if (c.hearts?.npc === npc && typeof c.hearts.min === 'number') hearts = Math.max(hearts, c.hearts.min);
      if (c.weather && !weather) weather = Array.isArray(c.weather) ? c.weather[0] : c.weather;
      if (typeof c.dayOfWeek === 'number' && dow === null) dow = c.dayOfWeek;
      if (typeof c.flag === 'string') flags.push(c.flag);
    });
    weather = game.debug.params.weather ?? weather;
    if (/\.(bouquet|date\d|confession|home)$/.test(id)) hearts = Math.max(hearts, 8);
    const map = maps[0];
    if (map) {
      const spot = game.debug.params.spot ?? (map.startsWith('int.') ? 'entry' : ARRIVE[map] ?? 'default');
      await h.travel(map, spot);
    }
    const t = game.debug.params.at ? Number(game.debug.params.at) : w.time ? Math.min(w.time[0] + 30, w.time[1] - 1) : null;
    if (t !== null) h.cmd(`time ${String(Math.floor(t / 60) % 24).padStart(2, '0')}${String(t % 60).padStart(2, '0')}`);
    if (dow !== null) h.log(`trigger wants weekday ${dow}`);
    if (weather) h.cmd(`weather ${weather}`);
    // Bonds and gate flags are only applied with `real=1`: otherwise the scene's own trigger would also qualify and
    // play it a second time right after the debug run (the debug run is not recorded as seen).
    if (game.debug.params.real === '1') {
      for (const f of flags) h.cmd(`flag ${f}`);
      if (hearts) h.cmd(`npc hearts ${npc} ${hearts}`);
    }
    await h.wait(1.2);
    h.cmd(`cutscene ${id}`);
    await h.wait(0.3);
  },
});
