/** A conversation with portrait on the dev square (npc system): Wren on her bench, 10:30. */
import { defineScenario } from './_lib';

export default defineScenario({
  id: 'npc-talk',
  description: 'Talk to Wren on the dev square bench (intro on first talk; ?again=1 for a regular line).',
  params: { map: 'dev.village', time: '1030', season: 'spring', day: '3', weather: 'clear', freeze: '1', cmd: 'npc devday' },
  async run(game, h) {
    await game.world.travel('dev.village', { tx: 13, ty: 12, facing: 'up' }, { transition: 'none' });
    await h.wait(0.6);
    if (game.debug.params.again) { h.cmd('npc hearts wren 3'); h.cmd('npc talk wren'); await h.wait(0.3); game.ui.close(); }
    const npc = game.systems.get('npc');
    void npc.talk('wren');
    await h.wait(Number(game.debug.params.hold ?? 2.5));
  },
});
