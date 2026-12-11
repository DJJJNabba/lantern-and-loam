/**
 * Fishing, phase by phase, through the real controller (owner: fishing). The bot plays the tension line.
 * `?scenario=fish-phase&seed=1&at=<phase>[&fish=<id>][&spot=<pool>]`
 *   at: charge (rod charging, target ring) · wait (bobber out, shadow circling) · bite ("!") · fight (mid-fight, rest)
 *       · surge (a surge mid-fight) · tell (the telegraph) · leap (a leaper in the air) · catch (held overhead + card)
 *       · snap (held into a surge until the line snaps) · junk
 *   spot: river · lake · deep · pond · spring · cave · paddy (dev.pond pools). fish: force the catch.
 */
import type { Game } from '@/core/game';
import { defineScenario, type ScenarioHelpers } from './_lib';
import { holdItem } from './_woods';

interface FishState { phase: string; result: { outcome: string } | null; fight: { phase: string; progress: number; outcome: string | null; phaseT: number } | null }
const state = (h: ScenarioHelpers) => h.cmd('fish state') as FishState;

async function until(h: ScenarioHelpers, ok: () => boolean, max = 30): Promise<boolean> {
  for (let i = 0; i < max * 25; i++) { if (ok()) return true; await h.wait(0.04); }
  return false;
}

async function cast(game: Game, h: ScenarioHelpers, hold = 1.05): Promise<void> {
  game.input.setVirtual('use', true);
  await h.wait(hold);
  game.input.setVirtual('use', false);
}

export default defineScenario({
  id: 'fish-phase',
  description: 'Cast, bite and fight on dev.pond (param at=charge|wait|bite|tell|surge|fight|leap|catch|snap|junk, fish=<id>, pool=<spot>).',
  params: { map: 'dev.pond', spot: 'pond', time: '1000', freeze: '1', weather: 'clear', give: 'fishing_rod_copper:1,loam_worms:20' },
  async run(game, h) {
    const at = game.debug.params.at ?? 'fight';
    const leapers = at === 'leap';
    const fish = game.debug.params.fish ?? (leapers ? 'bankhopper' : at === 'junk' ? 'tangled_line' : 'gilt_crucian');
    await h.wait(0.5);
    const pool = game.debug.params.pool;
    if (pool) await h.travel('dev.pond', pool);
    await h.wait(0.5);
    await holdItem(game, 'fishing_rod_copper');
    await h.wait(0.2);
    if (at === 'gear') {
      // the rod gear screen: bait + tackle on an iron rod, more in the pack
      const p = game.player;
      p.give('fishing_rod_iron', 1); p.give('bran_ball', 6); p.give('cork_float', 1); p.give('split_sinker', 1); p.give('hopper_bait', 4);
      await h.wait(0.3);
      await holdItem(game, 'fishing_rod_iron');
      const slot = (id: string) => p.inventory.slots.findIndex((x) => x?.id === id);
      await game.net.call('fishing.attach', { from: slot('loam_worms') });
      await game.net.call('fishing.attach', { from: slot('cork_float') });
      void game.ui.open('fishing.rod');
      await h.wait(0.6);
      return;
    }
    if (at === 'charge') { game.input.setVirtual('use', true); await h.wait(1.1); return; }
    await cast(game, h);
    await until(h, () => state(h).phase === 'wait', 3);
    h.cmd(`fish force ${fish}`);
    if (at === 'wait') { await h.wait(2.2); return; }
    await h.wait(0.6);
    h.cmd('fish bite');
    await until(h, () => state(h).phase === 'bite', 3);
    if (at === 'bite') { await h.wait(0.2); return; }
    if (at === 'snap') {
      game.input.setVirtual('use', true);
      await until(h, () => state(h).phase === 'reel', 30);
      await h.wait(0.12);
      game.input.setVirtual('use', false);
      return;
    }
    h.cmd('fish bot on');
    if (at === 'junk' || at === 'catch') {
      await until(h, () => state(h).phase === 'landed', 90);
      await h.wait(at === 'junk' ? 0.7 : 0.95);
      return;
    }
    const want = at === 'surge' ? 'surge' : at === 'tell' ? 'tell' : at === 'leap' ? 'leap' : 'rest';
    await until(h, () => { const f = state(h).fight; return !!f && f.progress > 0.42 && f.phase === want && f.phaseT > (want === 'leap' ? 0.4 : 0.3); }, 60);
    h.cmd('fish freeze on');
  },
});
