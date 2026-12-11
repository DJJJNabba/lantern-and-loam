/**
 * Stand on a Hollow Stair floor with a lit hand lantern in hand (the light radius in the dark).
 * `?scenario=depths-floor&floor=23` (params: floor=1..60, lantern=0 to keep empty hands, reveal=1 to show the stairs,
 * light=1 to relight every vault lantern on the floor, at=stairs|waypoint|boss to walk next to that spot).
 */
import { defineScenario } from './_lib';

export default defineScenario({
  id: 'depths-floor',
  description: 'Enter a Depths floor (param floor), lantern in hand.',
  params: { map: 'hollow_stair', time: '1200', freeze: '1', give: 'hand_lantern:1,coal:10' },
  async run(game, h) {
    const p = game.debug.params;
    const floor = Math.max(1, Math.min(60, parseInt(p.floor ?? '3', 10) || 3));
    if (!game.systems.has('depths')) { h.log('depths system missing'); return; }
    const api = game.systems.get('depths');
    if (floor >= 31 && !game.flags.has('rite.stone')) game.flags.set('rite.stone', true);
    api.enter(game.player, floor);
    await h.wait(1.2);
    if (p.lantern !== '0') {
      const i = game.player.inventory.slots.findIndex((s) => s?.id === 'hand_lantern');
      if (i >= 0 && i < 12) await game.net.call('player.hotbar', { slot: i });
    }
    const map = game.world.current;
    if (p.reveal === '1') api.revealStairs(map.id);
    if (p.light === '1') for (const o of map.objectsOf('vault_lantern')) map.patchObject(o, { litUntil: 1e9 });
    if (p.at) {
      const s = map.spot(p.at);
      if (s) await h.travel(map.id, p.at);
    }
    await h.wait(1.5);
    (window as unknown as { __scenarioDone?: boolean }).__scenarioDone = true;
  },
});
