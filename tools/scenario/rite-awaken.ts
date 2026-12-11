/**
 * The awakening on dev.rite: every offering filled, the lantern lit, the scene allowed to run `at` seconds
 * (default 17: the Warden is up). The scenario ends while the scene is still playing, so the shot is mid-scene.
 *   npm run shot -- --params "scenario=rite-awaken&seed=1&at=12" --ready "window.__scenarioDone === true" --timeout 120000 --out .scratch/rites/awaken.png
 * `warden=<rite id>` plays another Warden's scene at the same lantern (art check): loam leaf stream grove hearth stone herd craft moon.
 */
import { defineScenario } from './_lib';

export default defineScenario({
  id: 'rite-awaken',
  description: 'dev.rite: fill the sample rite, light it, stop mid-awakening.',
  params: { map: 'dev.rite', spot: 'default', time: '1930', freeze: '1', hud: '0' },
  async run(game, h) {
    if (!game.systems.has('rites')) { h.log('rites system missing'); return; }
    const rites = game.systems.get('rites');
    const w = game.debug.params.warden;
    if (w) h.cmd(`rite ${w} play`);
    else {
      h.cmd('rite dev_furrow fill');
      await h.wait(0.2);
      await rites.light('dev_furrow').catch((e) => h.log(String(e)));
    }
    const skip = game.debug.params.skip;
    if (skip) { await h.wait(Number(skip)); game.systems.get('cutscenes').skip(); }
    await h.wait(Number(game.debug.params.at ?? 17));
  },
});
