/**
 * Combat: a weapon swing frozen just after impact (hit-stop, crescent, damage numbers).
 * `?scenario=combat-swing&seed=1&w=copper_shortblade&foe=mossling&n=3&at=0.13&charge=0`
 *   w      weapon item id (blade / staff / sickle / mallet; any tool works as a weak weapon)
 *   foe,n  monsters staged in front of the player (awake)
 *   at     seconds after the press to freeze (default: just after impact)
 *   charge seconds to hold the button first (mallets: hold-to-charge)
 *   combo  number of earlier swings to chain first (blades: 0..2)
 *   face   up | down | left | right (monsters are staged in front)    dist  px in front (default 22)
 */
import { defineScenario } from './_lib';
import { god, holdWeapon, installDev, stage } from '@/systems/combat/dev';

export default defineScenario({
  id: 'combat-swing',
  description: 'Mid-swing with hit-stop in dev.arena (w=, foe=, n=, at=, charge=, combo=).',
  params: { map: 'dev.arena', spot: 'centre', time: '1300', freeze: '1', hud: '0' },
  async run(game, h) {
    const dev = installDev(game);
    const P = game.debug.params;
    await h.wait(0.6);
    god(game);
    await holdWeapon(game, P.w ?? 'copper_shortblade');
    const n = Math.max(0, Number(P.n ?? 3));
    const foe = P.foe ?? 'mossling';
    const face = (P.face ?? 'up') as 'up' | 'down' | 'left' | 'right';
    game.player.entity.facing = face;
    await h.wait(0.2);
    const rot = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[face];
    const near = Number(P.dist ?? 22);
    stage(game, Array.from({ length: n }, (_, i) => {
      const side = (i - (n - 1) / 2) * 15, fwd = near + (i % 2) * 5;
      return { id: foe, dx: rot[0] * fwd + (rot[1] !== 0 ? side : 0), dy: rot[1] * fwd + (rot[0] !== 0 ? side : 0) - (rot[0] !== 0 ? 4 : 0) };
    }));
    const press = async (hold: number) => { game.input.setVirtual('use', true); await h.wait(hold); game.input.setVirtual('use', false); };
    for (let i = 0; i < Number(P.combo ?? 0); i++) { await press(0.05); await h.wait(0.42); }
    await press(Math.max(0.05, Number(P.charge ?? 0)));
    await h.wait(Number(P.at ?? 0.12));
    dev.freeze(true);
  },
});
