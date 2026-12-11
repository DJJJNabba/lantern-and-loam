/**
 * Bamboo fish traps on dev.pond (owner: fishing): the map's baited trap, plus two more placed beside it in the
 * three visual states (empty · baited · something inside). `?scenario=fish-trap&seed=1`
 */
import { defineScenario } from './_lib';

export default defineScenario({
  id: 'fish-trap',
  description: 'Three fish traps in the dev.pond pond: empty, baited, and holding a catch.',
  params: { map: 'dev.pond', spot: 'trap', time: '0900', freeze: '1', weather: 'clear' },
  async run(game, h) {
    await h.wait(0.5);
    await h.travel('dev.pond', 'trap');
    const map = game.world.current;
    const [first] = map.objectsOf('fish_trap');
    if (first) {
      map.patchObject(first, { bait: undefined, catch: { id: 'glass_shrimp', quality: 1 } });
      map.placeObject('craft.fish_trap', first.tx, first.ty + 1, {});
      map.placeObject('craft.fish_trap', first.tx, first.ty - 1, { bait: 'loam_worms' });
    }
    await h.wait(0.6);
  },
});
