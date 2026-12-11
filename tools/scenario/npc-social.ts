/** The Social page with a few villagers met, gifted and talked to (npc system). */
import { defineScenario } from './_lib';

export default defineScenario({
  id: 'npc-social',
  description: 'Meet seven villagers, give some gifts, open the Social page.',
  params: { map: 'dev.village', time: '1030', season: 'spring', day: '3', weather: 'clear', freeze: '1', cmd: 'npc devday' },
  async run(game, h) {
    const gem = game.content.items.all().find((i) => i.category === 'gem')?.id;
    const fish = game.content.items.all().find((i) => i.category === 'fish')?.id;
    const cooked = game.content.items.all().find((i) => i.category === 'cooked')?.id;
    const set: [string, number][] = [['wren', 5], ['tobin', 3], ['maribel', 7], ['pim', 2], ['stellan', 1], ['juno', 4], ['ysolde', 0]];
    for (const [id, n] of set) h.cmd(`npc hearts ${id} ${n}`);
    for (const [id, item] of [['wren', gem], ['maribel', cooked], ['tobin', fish], ['juno', fish]] as const) {
      if (item) h.cmd(`npc gift ${id} ${item} quiet`);
    }
    h.cmd('npc talk maribel quiet');
    await h.wait(Number(game.debug.params.settle ?? 0.3));
    game.systems.get('npc').openSocial();
    await h.wait(1.2);
  },
});
