/**
 * A level-up: the banner (stage=banner, default) or the perk chooser that follows at level 5 (stage=perk).
 *   npm run shot -- --params "scenario=skills-levelup&seed=1" --ready "window.__scenarioDone === true" --out .scratch/skills/levelup.png
 *   npm run shot -- --params "scenario=skills-levelup&seed=1&stage=perk" --ready "window.__scenarioDone === true" --out .scratch/skills/perk.png
 */
import { defineScenario } from './_lib';

export default defineScenario({
  id: 'skills-levelup',
  description: 'Level-up banner + perk choice at Farming 5.',
  params: { map: 'farm', spot: 'start', time: '1000', freeze: '1' },
  async run(game, h) {
    if (!game.systems.has('skills')) { h.log('skills system missing'); return; }
    const sk = game.systems.get('skills');
    const me = game.net.localId;
    const stage = game.debug.params.stage ?? 'banner';
    const skill = game.debug.params.skill ?? 'farming';
    sk.grant(me, skill, 1290, 'scenario');
    await h.wait(stage === 'perk' ? 0.2 : 0.3);
    if (stage === 'banner') { sk.grant(me, skill, 20, 'scenario'); await h.wait(Number(game.debug.params.after ?? 0.9)); return; }
    sk.grant(me, skill, 900, 'scenario');
    await h.wait(4.4);
    if (!game.ui.isOpen('skills.perk')) sk.open();
    await h.wait(Number(game.debug.params.after ?? 0.8));
  },
});
