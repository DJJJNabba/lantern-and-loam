/**
 * Ranching on `dev.ranch`: hens + ducks + a rabbit in the coop, cows + goats in the barn, koi in the pond, fed and
 * grown, hatches open.
 *   ?scenario=ranch-day                       pasture at golden hour (animals out grazing)
 *   ?scenario=ranch-day&step=coop             inside the coop in the morning: eggs on the nests, hens pottering
 *   ?scenario=ranch-day&step=barn             inside the barn
 *   ?scenario=ranch-day&step=card             the animal card of a hen
 *   ?scenario=ranch-day&step=pet              petting a cow (hearts)
 *   ?scenario=ranch-day&step=koi              the koi pond (fish circling, a scale waiting in the basket)
 */
import type { Game } from '@/core/game';
import { defineScenario } from './_lib';

const wait = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000));

export async function stockRanch(game: Game, h: { cmd(l: string): unknown }): Promise<void> {
  const r = game.systems.get('ranching');
  if (r.animals().length) return;
  const buy = async (species: string, name: string) => { try { await game.net.call('ranch.buy', { species, name }); } catch { /* full */ } };
  game.wallet.add(40000, 'debug');
  for (const [s, n] of [['hen', 'Clover'], ['hen', 'Biscuit'], ['hen', 'Pip'], ['duck', 'Puddle'], ['duck', 'Admiral'], ['angora_rabbit', 'Cloud'],
    ['shaggy_cow', 'Hazel'], ['shaggy_cow', 'Dumpling'], ['goat', 'Juniper'], ['goat', 'Pebble'], ['koi', 'Ember'], ['koi', 'Tansy'], ['koi', 'Mochi']] as const) await buy(s, n);
  h.cmd('ranch grow 8'); h.cmd('ranch love 640'); h.cmd('ranch feed');
}

export default defineScenario({
  id: 'ranch-day',
  description: 'dev.ranch stocked with animals: pasture, coop, barn, card, petting.',
  params: { map: 'dev.ranch', spot: 'pasture', time: '1640', season: 'summer', day: '9', weather: 'clear', freeze: '0', hud: '0' },
  async run(game: Game, h) {
    if (!game.systems.has('ranching')) { h.log('no ranching system'); return; }
    if (game.world.current.id !== 'dev.ranch') await h.travel('dev.ranch', 'pasture');
    await stockRanch(game, h);
    const step = game.debug.params.step ?? 'pasture';
    const r = game.systems.get('ranching');
    const b = game.systems.get('building');
    if (step === 'pasture') {
      h.cmd('ranch hatch'); h.cmd('ranch out');
      await wait(Number(game.debug.params.settle ?? 6));
      return;
    }
    if (step === 'coop' || step === 'barn' || step === 'card') {
      h.cmd('ranch ready'); h.cmd('ranch night'); h.cmd('time 0820');
      const bid = step === 'barn' ? 'dev.barn' : 'dev.coop';
      const map = b.ensureInterior(bid)!;
      await h.travel(map.id, 'entry');
      h.cmd('ranch pet');
      await wait(Number(game.debug.params.settle ?? 4));
      if (step === 'card') { r.openCard(r.animalsIn('dev.coop')[0]!.id); await wait(0.8); }
      return;
    }
    if (step === 'koi') {
      h.cmd('ranch ready'); h.cmd('ranch night');
      await h.travel('dev.ranch', 'koi');
      await wait(2);
      return;
    }
    if (step === 'pet') {
      const map = b.ensureInterior('dev.barn')!;
      await h.travel(map.id, 'entry');
      await wait(2);
      const e = map.entities.find((x) => x.kind === 'animal' && x.data.sp === 'shaggy_cow');
      if (e) {
        game.world.teleport(game.player.entity, map.id, e.x, e.y + 16, 'up');
        await wait(0.3);
        try { await game.net.call('player.interact', { tx: Math.floor(e.x / 16), ty: Math.floor((e.y - 1) / 16), facing: 'up' }); } catch (err) { h.log(String(err)); }
      }
      await wait(0.6);
    }
  },
});
