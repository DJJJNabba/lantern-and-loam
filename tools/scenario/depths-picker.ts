/**
 * The "Descend to…" picker with a few lit waypoints. `?scenario=depths-picker` (param lit=5,10,15,20 ; stone=1 to
 * unseal the lower Stair).
 */
import { defineScenario } from './_lib';

export default defineScenario({
  id: 'depths-picker',
  description: 'Open the waypoint picker with some lanterns lit.',
  params: { map: 'hollow_stair', time: '1000', freeze: '1' },
  async run(game, h) {
    if (!game.systems.has('depths')) { h.log('depths system missing'); return; }
    const lit = (game.debug.params.lit ?? '5,10,15,20,25').split(',').map((s) => parseInt(s, 10)).filter(Number.isFinite);
    const st = game.systems.get('depths').stores.shared;
    st.update((d) => { d.waypoints = [...new Set([...d.waypoints, ...lit])].sort((a, b) => a - b); });
    if (game.debug.params.stone === '1') game.flags.set('rite.stone', true);
    await h.wait(0.5);
    void game.ui.open('depths.picker', { from: 'scenario' });
    await h.wait(1);
    (window as unknown as { __scenarioDone?: boolean }).__scenarioDone = true;
  },
});
