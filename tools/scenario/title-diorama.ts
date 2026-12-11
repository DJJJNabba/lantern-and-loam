/**
 * Not a gameplay scenario: documents how to capture the title diorama. The title only shows WITHOUT session params,
 * so use the URL params of the title system directly:
 *   npm run shot -- --params "titletime=dusk&titlefreeze=1" --out .scratch/title/dusk.png
 * titletime = golden | dusk | night | dawn | morning | 0..1 (phase); titlefreeze=1 stops the slow day cycle.
 * Running `?scenario=title-diorama` starts a throwaway session and quits straight back to the title instead.
 */
import { defineScenario } from './_lib';
import { kernelOf } from '@/kernel';

export default defineScenario({
  id: 'title-diorama',
  description: 'Quit the debug session straight back to the title screen (session robustness check).',
  async run(game, h) {
    await h.wait(0.3);
    await kernelOf(game)?.session.quitToTitle({ reason: 'scenario' });
    await h.wait(2.5);
  },
});
