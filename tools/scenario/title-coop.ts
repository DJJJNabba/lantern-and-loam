/** The in-game co-op page and emote wheel (title system): `?scenario=title-coop[&open=emotes|settings]`. */
import { SHOWCASE_MAPS, defineScenario } from './_lib';

export default defineScenario({
  id: 'title-coop',
  description: 'Opens the Play Together panel (or the emote wheel / settings with open=emotes|settings) and shows an emote bubble.',
  params: { time: '1900', freeze: '1', weather: 'clear' },
  async run(game, h) {
    if (!game.debug.params.map) { const map = h.pickMap(SHOWCASE_MAPS); if (map) await h.travel(map, map === 'farm' ? 'start' : undefined); }
    if (!game.systems.has('title')) { h.log('title system missing'); return; }
    const title = game.systems.get('title');
    title.emote('happy');
    await h.wait(0.4);
    const open = game.debug.params.open;
    if (open === 'emotes') void game.ui.open('title.emotes');
    else if (open === 'settings') title.open('settings');
    else title.openPanel();
    await h.wait(0.6);
  },
});
