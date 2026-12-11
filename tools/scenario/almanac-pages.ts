/**
 * The Almanac tab with a lived-in collection: some crops, forage, fish (records), dishes, minerals, relics, lore,
 * monsters. Params: `page=goods|villagers|bestiary|lore|calendar|records|archive` (default goods),
 * `goods=crops|forage|fish|artisan|dishes|minerals|relics`, `sel=<item id>`, `read=<lore id>` opens the reading view.
 *   npm run shot -- --params "scenario=almanac-pages&seed=1&page=goods&goods=fish" --ready "window.__scenarioDone === true" --out .scratch/skills/alm-fish.png
 */
import { defineScenario } from './_lib';
import { pageOf } from '@/systems/almanac/logic';

export default defineScenario({
  id: 'almanac-pages',
  description: 'Almanac sub-pages with sample progress.',
  params: { map: 'farm', spot: 'start', time: '1000', season: 'spring', day: '9', freeze: '1' },
  async run(game, h) {
    if (!game.systems.has('almanac')) { h.log('almanac system missing'); return; }
    const alm = game.systems.get('almanac');
    const me = game.net.localId;
    const items = game.content.items.all();
    const every = (pred: (d: (typeof items)[number]) => boolean, n: number, step = 2) => items.filter(pred).filter((_, i) => i % step === 0).slice(0, n);
    for (const d of every((d) => d.category === 'crop', 18)) alm.discover(me, 'item', d.id, { qty: 3 + (d.price % 7) });
    for (const d of every((d) => d.category === 'forage', 9)) alm.discover(me, 'item', d.id, { qty: 2 });
    for (const d of every((d) => d.category === 'artisan' || d.category === 'tea', 14, 3)) alm.discover(me, 'item', d.id, { qty: 1 });
    for (const d of every((d) => !!d.tags?.includes('dish'), 12, 5)) alm.discover(me, 'dish', d.id, { qty: 2 });
    for (const d of every((d) => !!d.tags?.includes('archive.minerals'), 7)) alm.discover(me, 'item', d.id);
    const fish = game.content.fish.all();
    fish.filter((_, i) => i % 3 === 0).slice(0, 14).forEach((f, i) => {
      game.events.emit('fish:caught', { player: me, fish: f.id, size: f.size[0] + ((f.size[1] - f.size[0]) * ((i * 37) % 100)) / 100, quality: 0, mapId: ['mirror_tarn', 'paddies', 'cedarhush', 'farm'][i % 4]!, legendary: false });
    });
    for (const m of game.content.monsters.all().slice(0, 9)) for (let k = 0; k < (m.boss ? 1 : 14); k++) game.events.emit('monster:slain', { player: me, monster: m.id, mapId: 'depths:3' });
    for (const l of game.content.lore.all().filter((_, i) => i % 3 !== 1)) game.events.emit('lore:found', { player: me, lore: l.id });
    for (let i = 0; i < 40; i++) game.events.emit('crop:harvested', { player: me, crop: 'radish', item: 'radish', qty: 3, quality: 0, mapId: 'farm', tx: 0, ty: 0 });
    game.events.emit('floor:reached', { player: me, floor: 14 });
    for (let i = 0; i < 6; i++) game.events.emit('npc:gifted', { player: me, npc: 'wren', item: 'radish', taste: 'like' });
    if (game.systems.has('npc')) for (const [id, n] of [['wren', 5], ['tobin', 3], ['maribel', 7], ['pim', 2], ['dorian', 4], ['posy', 6]] as const) h.cmd(`npc hearts ${id} ${n}`);
    h.cmd('archive fill 9');
    await h.wait(0.4);
    await h.wait(0.8);
    await h.wait(0.1);
    const p = game.debug.params;
    let sel: string | undefined = p.sel;
    if (!sel && p.goods) sel = items.find((d) => alm.has('item', d.id) && pageOf(d) === p.goods)?.id;
    alm.open(p.page ?? 'goods', { ...(p.goods ? { goods: p.goods } : {}), ...(sel ? { sel } : {}) });
    await h.wait(0.2);
    if (p.read) alm.read(p.read);
    await h.wait(Number(p.after ?? 1.2));
  },
});
