/**
 * Walk the local player in a square loop forever (animation, collision, camera follow, footsteps).
 * Marks the scenario done after the first lap; keeps walking until the page closes. `?scenario=walk-loop&side=1.2`
 */
import type { Game } from '@/core/game';
import { defineScenario } from './_lib';

export default defineScenario({
  id: 'walk-loop',
  description: 'Player walks a square loop (right, down, left, up), side = seconds per leg.',
  params: { time: '1100', freeze: '1' },
  async run(game: Game, h) {
    const side = Number(game.debug.params.side ?? 1.2) || 1.2;
    const legs: [number, number][] = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    let lap = 0;
    const walk = async () => {
      for (const [x, y] of legs) { game.input.setVirtualMove({ x, y }); await h.wait(side); }
      lap++;
    };
    await walk();
    void (async () => { while (lap < 10000) await walk(); game.input.setVirtualMove(null); })();
  },
});
