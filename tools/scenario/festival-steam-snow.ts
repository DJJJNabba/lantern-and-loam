/**
 * Steam & Snow Fair screenshots (festivals-b). URL params: stage = fair | sculpture | eggs (default fair),
 * hot=1 (springs relit), secs, dlg=1.
 *   npm run shot -- --params "scenario=festival-steam-snow&stage=sculpture&secs=10" --ready "window.__scenarioDone === true" --timeout 120000 --out .scratch/festivals-b/ss.png
 */
import type { Game } from '@/core/game';
import { defineScenario } from './_lib';

async function settle(game: Game, h: { wait(s: number): Promise<void> }, secs: number, keep: boolean): Promise<void> {
  const end = performance.now() + secs * 1000;
  while (performance.now() < end) {
    if (!keep) { try { (game.ui as unknown as { dialogue?: { clear(): void } }).dialogue?.clear(); } catch { /* */ } }
    await h.wait(Math.min(0.25, Math.max(0.01, (end - performance.now()) / 1000)));
  }
}

export default defineScenario({
  id: 'festival-steam-snow',
  description: 'Steam & Snow Fair at Steamrest: the fair, the snow sculpture, the egg race.',
  params: { map: 'steamrest', spot: 'default', season: 'winter', day: '12', time: '1130', weather: 'snow' },
  async run(game: Game, h) {
    const p = game.debug.params;
    if (p.hot === '1') { game.flags.set('rite.hearth', true); game.flags.set('steamrest.hot', true); }
    const fest = game.systems.get('festivals');
    fest.open('steam_snow_fair');
    h.cmd('speed 0');
    const stage = p.stage ?? 'fair';
    if (stage === 'fair') {
      const s = game.world.map('steamrest').spot('springs.edge');
      if (s) game.world.teleport(game.player.entity, 'steamrest', (s.tx - 4) * 16 + 8, (s.ty - 4) * 16 + 12, 'down');
      h.hud(p.hud !== '0');
      await settle(game, h, Number(p.secs ?? 6), p.dlg === '1');
      return;
    }
    if (stage === 'eggs') game.clock.set({ minutes: 13 * 60 + 15 });
    await settle(game, h, 1, p.dlg === '1');
    await fest.join(stage === 'eggs' ? 'egg_race' : 'snow_sculpture').catch(() => {});
    if (stage === 'sculpture' && p.taps !== '0') {
      await settle(game, h, 3.4, false);
      for (const cell of [29, 30, 31, 32, 33, 22, 23, 24, 25, 26, 16, 17, 18, 8, 12]) await game.net.call('festivals.input', { activity: 'snow_sculpture', input: { cell }, t: 1 }).catch(() => {});
    }
    await settle(game, h, Number(p.secs ?? 6), p.dlg === '1');
  },
});
