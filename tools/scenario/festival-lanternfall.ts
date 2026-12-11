/**
 * Lanternfall screenshots (festivals-b). URL params:
 *   stage = making | whose | float (default float) · secs = seconds to wait after the bell (float) · lit = n great
 *   lanterns to pretend lit (flags) · year = 1|2
 *   npm run shot -- --params "scenario=festival-lanternfall&stage=float&secs=14" --ready "window.__scenarioDone === true" --timeout 120000 --out .scratch/festivals-b/lf.png
 */
import type { Game } from '@/core/game';
import { defineScenario } from './_lib';

/** Wait, closing any dialogue box on the way (unless dlg=1) so the shot shows the scene. */
async function settle(game: Game, h: { wait(s: number): Promise<void> }, secs: number, keepDialogue: boolean): Promise<void> {
  const end = performance.now() + secs * 1000;
  while (performance.now() < end) {
    if (!keepDialogue) { try { (game.ui as unknown as { dialogue?: { clear(): void } }).dialogue?.clear(); } catch { /* */ } }
    await h.wait(Math.min(0.25, Math.max(0.01, (end - performance.now()) / 1000)));
  }
}

const LANTERNS = ['loam', 'leaf', 'stream', 'grove', 'hearth', 'stone', 'herd', 'craft', 'moon'];

export default defineScenario({
  id: 'festival-lanternfall',
  description: 'Lanternfall: lantern making, whose lantern, or the river of light at the bell.',
  params: { map: 'kettlewick', spot: 'bridge.middle', season: 'autumn', day: '28', time: '2001', weather: 'clear', hud: '0' },
  async run(game: Game, h) {
    const p = game.debug.params;
    const stage = p.stage ?? 'float';
    const lit = Number(p.lit ?? 3);
    for (let k = 0; k < lit; k++) { game.flags.set(`rite.${LANTERNS[k]}`, true); game.flags.set(`lantern.${LANTERNS[k]}`, true); }
    const fest = game.systems.get('festivals');
    if (stage === 'float') {
      game.clock.set({ minutes: 20 * 60 + 1 });
      fest.open('lanternfall');
      h.cmd('speed 0');
      // stand on the north bank, west of the bridge, facing the river
      const m = game.world.map('kettlewick');
      const s = m.spot('bridge.middle');
      if (s) game.world.teleport(game.player.entity, 'kettlewick', (s.tx - 3) * 16 + 8, (s.ty - 3) * 16 + 12, 'down');
      await settle(game, h, Number(p.secs ?? 14), p.dlg === '1');
      if (p.hud === '1') h.hud(true);
    } else if (stage === 'making' || stage === 'whose') {
      game.clock.set({ minutes: stage === 'making' ? 16 * 60 + 10 : 20 * 60 + 35 });
      fest.open('lanternfall');
      h.cmd('speed 0');
      h.hud(true);
      await h.wait(0.5);
      await fest.join(stage === 'making' ? 'lantern_making' : 'whose_lantern').catch(() => {});
      await settle(game, h, Number(p.secs ?? 4.5), p.dlg === '1');
    }
  },
});
