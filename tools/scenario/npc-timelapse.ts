/** NPC time-lapse on the dev square: six villagers walk their test day at 30x clock speed (npc system). */
import { defineScenario } from './_lib';

export default defineScenario({
  id: 'npc-timelapse',
  description: 'dev.village, dev schedules, 07:00 -> watch villagers walk their day at 30x. ?secs=N to stop early.',
  params: { map: 'dev.village', spot: 'start', time: '0700', season: 'spring', day: '3', weather: 'clear', cmd: 'npc devday' },
  async run(game, h) {
    const secs = Number(game.debug.params.secs ?? 8);
    h.cmd('speed 30');
    for (let t = 0; t < secs; t += 2) {
      await h.wait(2);
      h.log(game.clock.format(), String(h.cmd('npc')).split('\n').filter((l) => l.includes('dev.village')).join(' | '));
    }
    h.cmd('speed 1');
  },
});
