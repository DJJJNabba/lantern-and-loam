/** Gifting on the dev square (npc system): hand Wren an item, see her reaction + emote bubble. ?item=<id> */
import { defineScenario } from './_lib';

export default defineScenario({
  id: 'npc-gift',
  description: 'Give Wren an item (default: the first gem) and show the reaction dialogue and emote.',
  params: { map: 'dev.village', time: '1030', season: 'spring', day: '3', weather: 'clear', freeze: '1', cmd: 'npc devday' },
  async run(game, h) {
    await game.world.travel('dev.village', { tx: 13, ty: 12, facing: 'up' }, { transition: 'none' });
    await h.wait(0.6);
    const item = game.debug.params.item ?? game.content.items.all().find((i) => i.category === 'gem')?.id ?? 'tea_leaf';
    h.cmd('npc hearts wren 1');
    h.log(String(h.cmd(`npc gift wren ${item}`)));
    await h.wait(Number(game.debug.params.hold ?? 1.6));
  },
});
