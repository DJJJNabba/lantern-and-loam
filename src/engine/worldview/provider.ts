/**
 * World view provider (order 50): installs `game.camera` + `game.worldview`, registers the camera with the kernel,
 * installs the map transition runner, and draws the local player's current map every frame.
 */
import { defineProvider, type Game, type Mutable } from '@/core/game';
import { kernelOf } from '@/kernel';
import { WorldView } from './view';

declare module '@/core/game' {
  interface Game {
    /** The world view (worldview provider): `setHighlight`, `camera`, `stats`. Optional: absent in headless tests. */
    readonly worldview?: WorldView;
  }
}

const views = new WeakMap<object, WorldView>();

/** The WorldView installed on a game, if any. */
export function worldViewOf(game: Game): WorldView | undefined { return views.get(game) ?? game.worldview; }

export default defineProvider({
  id: 'worldview',
  order: 50,
  create(game: Mutable<Game>) {
    const view = new WorldView(game);
    views.set(game, view);
    game.worldview = view;
    game.camera = view.camera;
    kernelOf(game)?.setCameraSource(() => view.camera.frameState());
    view.attach();
  },
  update(dt, game) {
    const v = views.get(game);
    if (!v) return;
    v.attach();
    v.update(dt);
  },
  draw(game) {
    views.get(game)?.draw();
  },
});
