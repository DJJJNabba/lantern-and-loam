/**
 * Fell the lone maple in dev.woods with an iron axe and freeze the frame mid-action.
 * `?scenario=woods-chop&seed=1&at=fall` - at: hit (first blow, tree shaking) | fall (default, mid-fall) | land | log.
 */
import { defineScenario } from './_lib';
import { holdItem, swing, swingUntil } from './_woods';

export default defineScenario({
  id: 'woods-chop',
  description: 'Chop the maple at dev.woods spot `chop`; stops mid-fall (param at=hit|fall|land|log).',
  params: { map: 'dev.woods', spot: 'chop', time: '1030', freeze: '1', hud: '0', weather: 'clear', give: 'axe_iron:1' },
  async run(game, h) {
    await h.wait(0.6);
    await holdItem(game, 'axe_iron');
    const at = game.debug.params.at ?? 'fall';
    const map = game.world.current;
    const p = game.player;
    const tx = p.target.tx, ty = p.target.ty;
    if (at === 'hit') { await swing(game, h, 1, 0.2); if (game.systems.has('resources')) game.systems.get('resources').freezeFx(true); return; }
    await swingUntil(game, h, () => !!map.objectAt(tx, ty)?.state.stump);
    const wait = at === 'land' ? 0.8 : at === 'log' ? 1.35 : 0.4;
    await h.wait(wait);
    if (game.systems.has('resources')) game.systems.get('resources').freezeFx(true);
  },
});
