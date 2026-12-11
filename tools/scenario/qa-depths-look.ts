/**
 * QA (qa-depths): a Depths floor as the PLAYER sees it — real floor, band gear, either the hand lantern or the
 * weapon in hand, two of the biome's monsters awake nearby, frozen mid-telegraph.
 * `?scenario=qa-depths-look&seed=1&floor=23[&hold=lantern|weapon][&foes=gloom_wisp,tallow_crawler][&k=0.6]
 *   [&mode=fight|explore|stairs|boss][&touch=1]`
 *   mode explore = no monsters, just look around the arrival; stairs = reveal + walk next to the stairs;
 *   boss = on a boss floor, walk into the arena and freeze mid-telegraph.
 */
import type { Game } from '@/core/game';
import { god, holdWeapon, installDev, stage } from '@/systems/combat/dev';
import { defineScenario } from './_lib';

const WEAPON = ['copper_shortblade', 'iron_hewing_blade', 'vault_sword', 'fogpiercer_staff', 'seamcutter', 'moonsteel_longblade'];
const FOES = [
  ['mossling', 'jar_mimic'], ['drip_eft', 'stone_crab'], ['gloom_wisp', 'cairn_sentinel'],
  ['mist_lurcher', 'prism_mite'], ['slag_spitter', 'ember_beetle'], ['hollow_stag', 'vein_knot'],
];

async function hold(game: Game, id: string): Promise<void> {
  const p = game.player;
  let slot = p.inventory.slots.findIndex((s, i) => i < 12 && s?.id === id);
  if (slot < 0) { p.inventory.set(8, { id, qty: 1 }); slot = 8; }
  await game.net.call('player.hotbar', { slot });
}

export default defineScenario({
  id: 'qa-depths-look',
  description: 'A Depths floor as the player sees it, frozen mid-telegraph (floor=, hold=, foes=, k=, mode=).',
  params: { map: 'hollow_stair', time: '1100', give: 'hand_lantern:1,wardwort_salve:3' },
  async run(game, h) {
    const P = game.debug.params;
    const floor = Math.max(1, Math.min(60, parseInt(P.floor ?? '3', 10) || 3));
    const band = Math.min(5, Math.floor((floor - 1) / 10));
    const dev = installDev(game);
    if (!game.systems.has('depths')) { h.log('depths system missing'); return; }
    const api = game.systems.get('depths');
    if (floor >= 31) game.flags.set('rite.stone', true);
    api.stores.shared.update((s) => { if (!s.waypoints.includes(floor)) s.waypoints.push(floor); });
    api.enter(game.player, floor);
    await h.wait(1.6);
    god(game);
    const weapon = P.w ?? WEAPON[band]!;
    await holdWeapon(game, weapon);
    if ((P.hold ?? 'weapon') === 'lantern') await hold(game, 'hand_lantern');
    const map = game.world.current;
    const mode = P.mode ?? 'fight';
    // clear the floor's own monsters so the shot shows exactly what we stage
    if (mode !== 'boss') for (const e of dev.monsters()) game.world.despawn(e);
    if (mode === 'stairs') {
      api.revealStairs(map.id);
      const s = map.objectsOf('depths.stairs_down')[0];
      if (s) await h.travel(map.id, undefined as never).catch(() => {});
      if (s) game.world.teleport(game.player.entity, map.id, s.tx * 16 + 8, (s.ty + 3) * 16 + 12, 'up');
      await h.wait(1);
    } else if (mode === 'fight') {
      const foes = (P.foes ? P.foes.split(',') : FOES[band]!);
      const offs = [[0, -56], [52, 20], [-48, 24]];
      const es = stage(game, foes.map((id, i) => ({ id, dx: offs[i % 3]![0]!, dy: offs[i % 3]![1]!, awake: true })));
      await dev.until(() => es.some((e) => e.data.st === 'windup'), 12);
      const e = es.find((x) => x.data.st === 'windup');
      if (e) await h.wait(Number(e.data.wu ?? 0.6) * Number(P.k ?? 0.6));
      dev.freeze(true);
    } else if (mode === 'boss') {
      const s = map.spot('boss');
      if (s) game.world.teleport(game.player.entity, map.id, s.tx * 16 + 8, (s.ty + 5) * 16 + 12, 'up');
      const boss = () => dev.monsters().find((m) => m.data.boss !== undefined);
      await dev.until(() => boss()?.data.st === 'windup' && (!P.atk || boss()?.data.atk === P.atk), 40);
      await h.wait(Number(boss()?.data.wu ?? 0.8) * Number(P.k ?? 0.6));
      dev.freeze(true);
    } else {
      await h.wait(1);
    }
    (window as unknown as { __scenarioDone?: boolean }).__scenarioDone = true;
  },
});
