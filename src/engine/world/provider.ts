/** Installs `game.world` (order 40) and drives entity simulation (authority) and animation (all clients). */
import { defineProvider } from '@/core/game';
import { createWorld, type World } from './world';

export default defineProvider({
  id: 'world',
  order: 40,
  create(game) {
    game.world = createWorld(game);
  },
  simulate(dt, game) {
    (game.world as World).simulateEntities(dt);
  },
  update(dt, game) {
    (game.world as World).animateEntities(dt);
  },
});
