/**
 * Play one of the cutscene demonstration scenes on dev.rite and stop `at` seconds in.
 *   npm run shot -- --params "scenario=rite-scene&seed=1&scene=dev.walk&at=4" --ready "window.__scenarioDone === true" --out .scratch/rites/walk.png
 * scenes: dev.walk (walk-and-talk), dev.choice (choice branch), dev.apparition (spirit at night; use time=2200).
 */
import { defineScenario } from './_lib';

export default defineScenario({
  id: 'rite-scene',
  description: 'dev.rite: play a demo cutscene and stop mid-way.',
  params: { map: 'dev.rite', spot: 'default', time: '1700', freeze: '1', hud: '0' },
  async run(game, h) {
    const id = game.debug.params.scene ?? 'dev.walk';
    if (id === 'dev.walk') await h.travel('dev.rite', 'west');
    if (id === 'dev.apparition') await h.travel('dev.rite', 'field');
    h.cmd(`cutscene ${id}`);
    await h.wait(Number(game.debug.params.at ?? 4));
  },
});
