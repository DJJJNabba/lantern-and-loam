/**
 * The Ninefold Ring on dev.rite at night with `n` lanterns lit (default 4), and the Lanterns page if `page=1`.
 *   npm run shot -- --params "scenario=rite-ring&seed=1&n=5&page=1" --ready "window.__scenarioDone === true" --out .scratch/rites/ring.png
 */
import { defineScenario } from './_lib';

const ORDER = ['loam', 'leaf', 'stream', 'grove', 'hearth', 'stone', 'herd', 'craft', 'moon'];

export default defineScenario({
  id: 'rite-ring',
  description: 'dev.rite: the Ninefold Ring with some witness lanterns kindled.',
  params: { map: 'dev.rite', spot: 'ring', time: '2130', freeze: '1', hud: '0' },
  async run(game, h) {
    const n = Number(game.debug.params.n ?? 4);
    for (const id of ORDER.slice(0, n)) h.cmd(`rite ${id} light`);
    await h.wait(Number(game.debug.params.settle ?? 6));
    if (game.debug.params.page === '1' && game.systems.has('rites')) game.systems.get('rites').openLanterns();
    await h.wait(1);
  },
});
