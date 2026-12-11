/**
 * UI provider (order 60): installs `game.ui` (the immediate-mode toolkit runtime, see README.md), plugs the palette
 * into the font module, consumes input in `update` (before players/systems) and draws every UI layer in `drawUi`.
 */
import { defineProvider, type Game } from '@/core/game';
import { setColorResolver } from '@/engine/ui/font';
import { Ui } from './ui';

const uis = new WeakMap<object, Ui>();

export default defineProvider({
  id: 'ui',
  order: 60,
  create(game) {
    const ui = new Ui(game as Partial<Game>);
    uis.set(game, ui);
    game.ui = ui;
    setColorResolver((name) => ui.colors.find(name));
  },
  update(dt, game) { uis.get(game)?.update(dt); },
  drawUi(game) { uis.get(game)?.drawUi(); },
});
