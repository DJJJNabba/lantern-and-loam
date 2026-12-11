/**
 * The full tea chain on `dev.workshop` through the real interaction actions: pick (given) → wither → roll →
 * oxidise for three different durations (1 h = too early → green route, 5 h = oolong, 16 h = black) → fire.
 * Result in `window.__craftResult` ({ green, oolong, black, log }); ends looking at the machine rows.
 *   npm run shot -- --params "scenario=craft-tea-chain&seed=1" --ready "window.__scenarioDone === true" --out .scratch/crafting/chain.png
 */
import { TILE } from '@/core/types';
import { defineScenario } from './_lib';

export default defineScenario({
  id: 'craft-tea-chain',
  description: 'Runs pick → wither → roll → oxidise ×3 → fire on dev.workshop and reports the teas made.',
  params: { map: 'dev.workshop', spot: 'states', time: '0700', season: 'spring', weather: 'clear', freeze: '1', hud: '0' },
  async run(game, h) {
    const log: string[] = [];
    const map = () => game.world.map('dev.workshop');
    const me = game.player;
    const find = (type: string, n = 0) => map().objectsOf(type).sort((a, b) => a.ty - b.ty || a.tx - b.tx)[n];
    const stand = (o: { tx: number; ty: number }) => game.world.teleport(me.entity, 'dev.workshop', o.tx * TILE + 8, (o.ty + 2) * TILE - 2, 'up');
    const act = async (o: { tx: number; ty: number }) => { stand(o); await game.net.call('player.interact', { tx: o.tx, ty: o.ty }); };
    // Jump the clock forward (across days if needed) without triggering the night: machines run on absolute time.
    const advance = (min: number) => {
      const target = game.clock.dayIndex * 1440 + game.clock.minutes + min;
      let day = Math.floor(target / 1440), m = target - day * 1440;
      if (m < 360) { if (m + 1440 <= 1500) { day -= 1; m += 1440; } else m = 360; }
      if (m > 1500) { day += 1; m = 360; }
      game.clock.set({ day: game.clock.day + (day - game.clock.dayIndex), minutes: m - 10 });
      game.clock.advance(10); // one tick: ready flags + chimes
    };
    const count = (id: string) => me.inventory.count(id);
    await game.net.call('player.hotbar', { slot: 11 }); // empty hands: interact loads from the bag
    const racks = [0, 1, 2].map((i) => find('machine.withering_rack', i + 1)); // the state-row racks
    const baskets = [0, 1, 2].map((i) => find('machine.oxidation_basket', i + 1));
    const roller = find('machine.rolling_table');
    const pan = find('machine.firing_pan');

    // 1. pick: nine common leaves straight from the bush
    me.give('tea_leaf', 9, { source: 'pick' });
    log.push(`picked tea_leaf x${count('tea_leaf')}`);
    // 2. wither (3 leaves each, 6 h)
    for (const r of racks) await act(r);
    advance(6 * 60 + 10);
    for (const r of racks) await act(r);
    log.push(`withered x${count('withered_leaf')}`);
    // 3. roll (2 h each)
    for (let i = 0; i < 3; i++) { await act(roller); advance(2 * 60 + 10); await act(roller); }
    log.push(`rolled x${count('rolled_leaf')}`);
    // 4. oxidise: load three baskets, collect after 1 h, 5 h and 16 h
    for (const b of baskets) await act(b);
    advance(60); await act(baskets[0]);
    log.push(`basket A @1h -> rolled_leaf back (${count('rolled_leaf')})`);
    advance(4 * 60); await act(baskets[1]);
    log.push(`basket B @5h -> oxidised_leaf_light x${count('oxidised_leaf_light')}`);
    advance(11 * 60); await act(baskets[2]);
    log.push(`basket C @16h -> oxidised_leaf_full x${count('oxidised_leaf_full')}`);
    // 5. fire each (1 wood each, 2 h)
    me.give('wood', 3);
    for (const id of ['rolled_leaf', 'oxidised_leaf_light', 'oxidised_leaf_full']) {
      const slot = me.inventory.slots.findIndex((s) => s?.id === id);
      if (slot < 0) { log.push(`missing ${id}`); continue; }
      stand(pan);
      await game.net.call('crafting.load', { map: 'dev.workshop', uid: pan.uid, slot });
      advance(2 * 60 + 10);
      await act(pan);
    }
    const res = { green: count('green_tea'), oolong: count('oolong_tea'), black: count('black_tea'), log };
    log.push(`teas: green ${res.green}, oolong ${res.oolong}, black ${res.black}`);
    h.log(log.join('\n'));
    (window as unknown as { __craftResult: unknown }).__craftResult = res;
    stand({ tx: 14, ty: 17 });
    await h.wait(0.5);
  },
});

