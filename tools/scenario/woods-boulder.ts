/**
 * Break the terrace boulder in dev.woods with an iron pickaxe; freeze on the break (or `at=hit` on the first strike).
 * `?scenario=woods-boulder&seed=1`
 */
import { defineScenario } from './_lib';
import { holdItem, swing, swingUntil } from './_woods';

export default defineScenario({
  id: 'woods-boulder',
  description: 'Pick the boulder at dev.woods spot `boulder` (param at=hit|break).',
  params: { map: 'dev.woods', spot: 'boulder', time: '1100', freeze: '1', hud: '0', weather: 'clear', give: 'pickaxe_iron:1' },
  async run(game, h) {
    await h.wait(0.6);
    await holdItem(game, 'pickaxe_iron');
    const map = game.world.current;
    const p = game.player;
    const tx = p.target.tx, ty = p.target.ty;
    if ((game.debug.params.at ?? 'break') === 'hit') { await swing(game, h, 1, 0.12); return; }
    await swingUntil(game, h, () => !map.objectAt(tx, ty));
    await h.wait(0.12);
  },
});
