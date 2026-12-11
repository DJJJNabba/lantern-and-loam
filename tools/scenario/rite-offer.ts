/**
 * Offering screen on dev.rite: some offerings already given (one set complete), a bag with wanted and unwanted
 * things, the screen open. Params: `full=1` fills everything (shows the "Light it" button).
 *   npm run shot -- --params "scenario=rite-offer&seed=1" --ready "window.__scenarioDone === true" --out .scratch/rites/offer.png
 */
import { defineScenario } from './_lib';

export default defineScenario({
  id: 'rite-offer',
  description: 'dev.rite: offering screen with partial progress.',
  params: { map: 'dev.rite', spot: 'lantern', time: '1830', freeze: '1', hud: '0' },
  async run(game, h) {
    if (!game.systems.has('rites')) { h.log('rites system missing'); return; }
    const rites = game.systems.get('rites');
    const p = game.player;
    for (const [id, q, ql] of [['radish', 6, 0], ['tea_leaf', 4, 0], ['dewcap', 1, 0], ['carrot', 1, 2], ['radish', 2, 1], ['honey', 1, 0], ['wood', 14, 0], ['copper_ore', 5, 0], ['stone', 20, 0]] as const) {
      p.give(id, q, { quality: ql as 0 | 1 | 2 | 3, silent: true });
    }
    const slotOf = (id: string, q = 0) => p.inventory.slots.findIndex((s) => s?.id === id && (s.quality ?? 0) === q);
    if (game.debug.params.full === '1') h.cmd('rite dev_furrow fill');
    else {
      await rites.offer({ rite: 'dev_furrow', slot: slotOf('radish') }).catch((e) => h.log(String(e)));
      await rites.offer({ rite: 'dev_furrow', slot: slotOf('dewcap') }).catch((e) => h.log(String(e)));
      await rites.offer({ rite: 'dev_furrow', slot: slotOf('honey') }).catch((e) => h.log(String(e)));
      await rites.offer({ rite: 'dev_furrow', slot: slotOf('wood') }).catch((e) => h.log(String(e)));
    }
    await h.wait(0.3);
    rites.openOffering('dev_furrow');
    await h.wait(Number(game.debug.params.after ?? 1.2));
  },
});
