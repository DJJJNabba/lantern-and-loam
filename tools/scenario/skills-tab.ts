/**
 * The Skills tab with a spread of levels, one perk taken and one choice waiting.
 *   npm run shot -- --params "scenario=skills-tab&seed=1" --ready "window.__scenarioDone === true" --out .scratch/skills/tab.png
 * Params: `sel=<skill>` (not needed: the tab opens on Farming).
 */
import { defineScenario } from './_lib';

export default defineScenario({
  id: 'skills-tab',
  description: 'Skills tab: mixed levels, a perk taken, a pending choice.',
  params: { map: 'farm', spot: 'start', time: '1000', freeze: '1' },
  async run(game, h) {
    if (!game.systems.has('skills')) { h.log('skills system missing'); return; }
    const sk = game.systems.get('skills');
    const me = game.net.localId;
    for (const [s, n] of [['farming', 2600], ['foraging', 900], ['fishing', 260], ['mining', 1500], ['combat', 120], ['teacraft', 2200]] as const) sk.grant(me, s, n, 'scenario');
    await sk.choosePerk('farming', 'farming.5a').catch((e) => h.log(String(e)));
    game.player.addBuff({ stat: 'fishing', amount: 1, minutes: 300 }, 'scenario');
    await h.wait(0.2);
    await h.wait(0.8);
    await h.wait(0.1);
    game.systems.get('menu').open('skills');
    await h.wait(Number(game.debug.params.after ?? 1.2));
  },
});
