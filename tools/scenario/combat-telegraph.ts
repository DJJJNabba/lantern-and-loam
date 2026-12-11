/**
 * Combat: a monster frozen mid-telegraph (wind-up tell + ground marker).
 * `?scenario=combat-telegraph&seed=1&foe=stone_crab&dy=-56&k=0.6`
 *   foe  monster id (charge, chase, hop, ranged, burrow, swoop, haunt, wander all telegraph)
 *   k    fraction of the wind-up to show (0..1)
 */
import { defineScenario } from './_lib';
import { god, holdWeapon, installDev, stage } from '@/systems/combat/dev';

export default defineScenario({
  id: 'combat-telegraph',
  description: 'A monster frozen mid-wind-up in dev.arena (foe=, dx=, dy=, k=).',
  params: { map: 'dev.arena', spot: 'centre', time: '1300', freeze: '1', hud: '0' },
  async run(game, h) {
    const dev = installDev(game);
    const P = game.debug.params;
    await h.wait(0.6);
    god(game);
    await holdWeapon(game, P.w ?? 'iron_hewing_blade');
    game.player.entity.facing = 'up';
    const [e] = stage(game, [{ id: P.foe ?? 'stone_crab', dx: Number(P.dx ?? 10), dy: Number(P.dy ?? -56) }]);
    if (!e) return;
    await dev.until(() => e.data.st === 'windup', 8);
    const wu = Number(e.data.wu ?? 0.5);
    await h.wait(wu * Number(P.k ?? 0.6));
    dev.freeze(true);
  },
});
