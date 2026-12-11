/**
 * Long Night Kindling screenshots (festivals-b). URL params: stage = brazier | round | lit | reflections (default
 * round), secs, dlg=1.
 *   npm run shot -- --params "scenario=festival-long-night&stage=round&secs=8" --ready "window.__scenarioDone === true" --timeout 120000 --out .scratch/festivals-b/ln.png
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
  id: 'festival-long-night',
  description: 'Long Night Kindling: the brazier, carrying the flame, the village lit, the reflections scroll.',
  params: { map: 'kettlewick', spot: 'from.shrine_ruins', season: 'winter', day: '28', time: '1730', weather: 'clear' },
  async run(game: Game, h) {
    const p = game.debug.params;
    const fest = game.systems.get('festivals');
    fest.open('long_night_kindling');
    h.cmd('speed 0');
    const stage = p.stage ?? 'round';
    const data = () => (fest.active()?.data ?? {}) as { posts?: { uid: number; tx: number; ty: number }[] };
    if (stage === 'brazier') { await settle(game, h, Number(p.secs ?? 4), p.dlg === '1'); return; }
    if (stage === 'reflections') {
      game.clock.set({ minutes: 22 * 60 + 5 });
      await settle(game, h, 1, false);
      await fest.join('reflections').catch(() => {});
      await settle(game, h, Number(p.secs ?? 9), p.dlg === '1');
      return;
    }
    if (stage === 'lit') {
      // light most of the village (as Lune's round would by ten), stand in the square
      for (let k = 0; k < Number(p.n ?? 20); k++) { game.clock.set({ minutes: 17 * 60 + 30 + (k + 1) * 10 }); await h.wait(0.05); }
      const s = game.world.map('kettlewick').spot('ninefold_ring');
      if (s) game.world.teleport(game.player.entity, 'kettlewick', s.tx * 16 + 8, (s.ty + 3) * 16 + 12, 'up');
      await settle(game, h, Number(p.secs ?? 5), p.dlg === '1');
      return;
    }
    await fest.join('kindling_round').catch(() => {});
    await settle(game, h, 3.5, false);
    // walk the first posts: teleport beside each in turn (the flame lights them)
    const posts = data().posts ?? [];
    for (const post of posts.slice(0, Number(p.n ?? 4))) {
      game.world.teleport(game.player.entity, 'kettlewick', post.tx * 16 + 8, post.ty * 16 + 26, 'up');
      await settle(game, h, 0.8, false);
    }
    await settle(game, h, Number(p.secs ?? 4), p.dlg === '1');
  },
});
