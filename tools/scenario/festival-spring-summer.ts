/**
 * Spring/summer festival screenshots (festivals-a). URL params:
 *   fest = first_flush | mistblossom_viewing | paddy_splash | firefly_vigil
 *   act  = <activity id> (join it and play the minigame screen) · omit for the dressed venue
 *   secs = seconds to wait before done (default 4) · auto = 1 lets a bot play the round (picking / herding / planting)
 *   at   = tx,ty to stand on (default: near the host) · menu = <npc> | guide (open the host menu) · results = 1 (ceremony) · walk = <npc> [&close=1] (Vigil walk scene)
 *   npm run shot -- --params "scenario=festival-spring-summer&fest=first_flush" --ready "window.__scenarioDone === true" --timeout 120000 --out .scratch/festivals-a/ff.png
 *   npm run shot -- --params "scenario=festival-spring-summer&fest=first_flush&act=flag_picking&secs=8" --ready "window.__scenarioDone === true" --timeout 120000 --out .scratch/festivals-a/pick.png
 */
import type { Game } from '@/core/game';
import { defineScenario } from './_lib';
import { walkLines, walkScene } from '@/systems/festivals/summer/firefly_vigil/scenes';

const DATES: Record<string, { season: string; day: string; time: string; map: string }> = {
  first_flush: { season: 'spring', day: '13', time: '1000', map: 'kettlewick' },
  mistblossom_viewing: { season: 'spring', day: '26', time: '1100', map: 'kettlewick' },
  paddy_splash: { season: 'summer', day: '11', time: '1000', map: 'paddies' },
  firefly_vigil: { season: 'summer', day: '27', time: '2040', map: 'kettlewick' },
};

export default defineScenario({
  id: 'festival-spring-summer',
  description: 'First Flush / Mistblossom Viewing / Paddy Splash / Firefly Vigil: venue or an activity screen.',
  params: { weather: 'clear' },
  async run(game: Game, h) {
    const p = game.debug.params;
    const fest = p.fest ?? 'first_flush';
    const d = DATES[fest] ?? DATES.first_flush!;
    game.clock.set({ season: d.season as 'spring', day: Number(d.day), minutes: Number(d.time.slice(0, 2)) * 60 + Number(d.time.slice(2)) });
    if (p.act) h.cmd(`festival ${fest} activity ${p.act}`);
    else h.cmd(`festival ${fest} start`);
    h.cmd('speed 0');
    if (p.at) {
      const [tx, ty] = p.at.split(',').map(Number);
      const m = game.world.map(d.map);
      if (m && Number.isFinite(tx)) game.world.teleport(game.player.entity, d.map, tx! * 16 + 8, ty! * 16 + 14, 'up');
    }
    // Village story scenes that trigger on arrival would cover the shot: skip them.
    for (let i = 0; i < 3; i++) { await h.wait(0.6); try { if (game.systems.has('cutscenes') && game.systems.get('cutscenes').playing) h.cmd('cutscene skip'); } catch { /* */ } }
    if (p.menu) { await h.wait(1.5); game.systems.get('festivals').openHost(p.menu === 'guide' ? '' : p.menu); }
    if (p.walk) {
      // The Vigil walk scene with a given villager (close = courting lines).
      const def = game.content.npcs.find(p.walk);
      void game.systems.get('cutscenes').play(walkScene(p.walk, walkLines(p.walk, def?.age ?? 'adult', p.close === '1'), p.close === '1'));
    }
    if (p.results) {
      // Play a (silent) round of the first activity so the board has the local player, then run the ceremony.
      const api = game.systems.get('festivals');
      const first = api.modules().find((m) => m.id === fest)?.activities.find((a) => !a.unranked);
      if (first) {
        await api.join(first.id).catch(() => {});
        await h.wait(0.5);
        await game.net.call('festivals.finish', { activity: first.id }).catch(() => {});
        game.ui.close('festivals.play');
      }
      await h.wait(0.5);
      h.cmd(`festival ${fest} ceremony`);
    }
    await h.wait(Number(p.secs ?? 4));
    (window as unknown as { __scenarioDone: boolean }).__scenarioDone = true;
  },
});
