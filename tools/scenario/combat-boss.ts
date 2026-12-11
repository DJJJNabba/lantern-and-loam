/**
 * Combat: a Depths guardian in dev.arena, frozen mid-attack telegraph.
 * `?scenario=combat-boss&seed=1&boss=brine_crock&phase=2&atk=lid_slam&k=0.7&hud=1`
 *   boss  brine_crock | old_gutterwhisker | unlit_keeper | fogwright | old_kilnback | delving_dream
 *   phase 1 | 2      atk  wait for this attack id (default: the first wind-up)
 *   intro=1          freeze during the intro beat instead (letterbox + banner)
 *   win=1            land the final blow and freeze during the victory beat (slow-mo, bloom, banner, chest)
 */
import { defineScenario } from './_lib';
import { bossReady, god, holdWeapon, installDev, stage, finish } from '@/systems/combat/dev';

export default defineScenario({
  id: 'combat-boss',
  description: 'A boss frozen mid-telegraph or during its intro (boss=, phase=, atk=, k=, intro=1).',
  params: { map: 'dev.arena', spot: 'centre', time: '1300', freeze: '1', hud: '1' },
  async run(game, h) {
    const dev = installDev(game);
    const P = game.debug.params;
    await h.wait(0.6);
    god(game);
    await holdWeapon(game, P.w ?? 'iron_hewing_blade');
    game.player.entity.facing = 'up';
    const [e] = stage(game, [{ id: P.boss ?? 'brine_crock', dx: 0, dy: -84, awake: false }]);
    if (!e) return;
    if (P.intro === '1') { await dev.until(() => e.data.st === 'intro', 4); await h.wait(Number(P.at ?? 0.9)); dev.freeze(true); return; }
    bossReady(game, e, P.phase === '2');
    await h.wait(0.2);
    if (P.win === '1') { await h.wait(0.6); finish(game, e); await h.wait(Number(P.at ?? 0.5)); dev.freeze(true); return; }
    const want = P.atk;
    await dev.until(() => e.data.st === 'windup' && (!want || e.data.atk === want), 25);
    const wu = Number(e.data.wu ?? 0.8);
    await h.wait(wu * Number(P.k ?? 0.7));
    dev.freeze(true);
  },
});
