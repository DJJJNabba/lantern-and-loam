/**
 * Fill the backpack with one of every item (36 per page) and open the inventory, for icon review.
 *   ?scenario=all-items-inventory&page=2   (pages of 36 in registry order)   &filter=fish  (id/category substring)
 */
import type { Game } from '@/core/game';
import { defineScenario } from './_lib';

export default defineScenario({
  id: 'all-items-inventory',
  description: 'One of every item in the backpack (page=N, filter=x), inventory open.',
  params: { freeze: '1', time: '1200' },
  async run(game: Game, h) {
    const p = (game as Partial<Game>).player;
    if (!p) { h.log('no player service: nothing to fill'); return; }
    const f = (game.debug.params.filter ?? '').toLowerCase();
    const all = game.content.items.all().filter((i) => !f || i.id.includes(f) || i.category === f);
    const page = Math.max(0, Number(game.debug.params.page ?? 0) || 0);
    const slice = all.slice(page * 36, page * 36 + 36);
    for (let s = 0; s < p.inventory.size; s++) p.inventory.set(s, null);
    slice.forEach((it, i) => p.inventory.set(i, { id: it.id, qty: it.stack === 1 || it.tool || it.weapon || it.gear ? 1 : 1 + (i % 9) }));
    h.log(`items ${page * 36}..${page * 36 + slice.length - 1} of ${all.length}`);
    const ui = (game as Partial<Game>).ui;
    if (ui) { try { void ui.open('inventory'); } catch (e) { h.log(`no inventory screen: ${(e as Error).message}`); } }
    await h.wait(0.5);
  },
});
