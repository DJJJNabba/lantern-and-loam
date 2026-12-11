/**
 * Fall on floor 4 with a bag of copper: the lantern-glow fade, then waking at the Lodge (param at=fade|wake).
 * `?scenario=depths-defeat&at=wake`
 */
import { defineScenario } from './_lib';

export default defineScenario({
  id: 'depths-defeat',
  description: 'Defeat in the Depths: fade, Lodge, item toll.',
  params: { map: 'hollow_stair', time: '1300', freeze: '1' },
  async run(game, h) {
    if (!game.systems.has('depths')) { h.log('depths system missing'); return; }
    const api = game.systems.get('depths');
    api.enter(game.player, 4);
    await h.wait(1.2);
    game.player.give('copper_ore', 24, { source: 'pickup' });
    game.player.give('stone', 9, { source: 'pickup' });
    game.player.give('coal', 3, { source: 'pickup' });
    await h.wait(0.3);
    game.player.damage(9999, 'scenario');
    await h.wait(game.debug.params.at === 'fade' ? 0.9 : 3.2);
    (window as unknown as { __scenarioDone?: boolean }).__scenarioDone = true;
  },
});
