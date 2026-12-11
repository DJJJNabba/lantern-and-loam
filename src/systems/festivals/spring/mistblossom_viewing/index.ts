/**
 * Mistblossom Viewing — spring 26, 10:00–16:00, the Hundred Steps and the blossom avenue (story.md §6, lore.md §8.2).
 * 10:00 blankets out · gift exchange all day (Yew's bowl) · 12:00 the blossom silence · petal catch and picnics.
 */
import type { Game } from '@/core/game';
import { ActionError } from '@/core/net';
import type { IPlayer } from '@/core/player';
import { rand } from '../../core/rand';
import { defineActivity, defineFestival, h, type FestivalCtx } from '../../core/types';
import { gather, giveKeepsake, placeFixtures } from '../../core/helpers';
import { PetalGame } from './games';
import { GIFT_DEFAULT, GIFT_FROM, PETAL_SECONDS, WISH, applyCatch, petalRivals, petals, picnicGuests, type PetalRun } from './logic';
import { MISTBLOSSOM_TALK, PICNIC_LINES } from './talk';
import { drawPetals, resetPetals, updatePetals } from './world';

const SILENCE: [number, number] = [h(12), h(12, 10)];
const silent = (game: Game): boolean => { const m = game.clock.minutes; return m >= SILENCE[0] && m < SILENCE[1]; };

const petalCatch = defineActivity<PetalRun>({
  id: 'petal_catch', title: 'Petal Catch', host: 'linnet', seconds: PETAL_SECONDS, window: [h(10, 30), h(15, 30)],
  rules: ['Catch a falling petal before it lands. Nine petals, one wish.', 'Double petals count two. Linnet keeps the count.'],
  format: (s) => `${s} petals`,
  rivals: (ctx) => petalRivals(rand(ctx.rng.int(1, 1e9))),
  begin: (ctx) => ({ seed: ctx.rng.int(1, 2 ** 30), caught: [], score: 0 }),
  input(_ctx, _p, run, input, t) {
    const a = input as { i?: number; x?: number; y?: number };
    if (!Number.isInteger(a?.i)) throw new ActionError('Missed.', 'bad_args');
    applyCatch(run, petals(run.seed), a.i!, t, Number(a.x) || 0, Number(a.y) || 0);
  },
  score: (run) => run.score,
  finish(ctx, player, _run, score) {
    if (score >= WISH) {
      ctx.reward(player, { items: [{ id: 'petal_garland', qty: 1 }], buff: { stat: 'luck', amount: 1, minutes: 900 }, friendship: { linnet: 30 }, note: 'Nine petals, one wish. Luck for the rest of the day, and a garland.' });
      ctx.bark('linnet', 'Nine! Make it a good one. Don\'t tell anyone.');
    } else ctx.bark('pim', score > 6 ? 'That\'s nearly nine. Nearly is a number too.' : 'Ha! I got more. I did. Don\'t check.');
  },
  award(ctx, rows) {
    const w = rows[0];
    if (!w) return;
    if (!w.player) { ctx.announce(`${w.name} caught the most petals. Pim demands a recount.`, { speaker: 'linnet' }); return; }
    ctx.announce(`Most petals: ${w.name}! The blossom fan is yours.`, { speaker: 'linnet', sfx: 'festival.cheer' });
    giveKeepsake(ctx, w.id, 'blossom_fan', { id: 'petal_garland', qty: 1 });
  },
  client: { create: (v) => new PetalGame(v) },
});

interface Draw { npc: string; from: string; item: string; given: boolean }

/** Villagers a player can draw: met ones first, never children's own siblings, never themselves. */
function drawName(ctx: FestivalCtx, player: IPlayer): { npc: string; from: string; item: string } {
  const npcs = ctx.game.content.npcs.all().map((n) => n.id).filter((id) => id !== 'sable');
  const met = ctx.game.systems.has('npc') ? npcs.filter((id) => ctx.game.systems.get('npc').status(player, id) !== 'stranger') : [];
  const pool = met.length >= 3 ? met : npcs;
  const taken = new Set(Object.values((ctx.data.draws ?? {}) as unknown as Record<string, Draw>).map((d) => d.npc));
  const fresh = pool.filter((n) => !taken.has(n));
  const list = fresh.length ? fresh : pool;
  const npc = list[Math.floor(ctx.rng.next() * list.length)] ?? 'wren';
  const others = npcs.filter((n) => n !== npc);
  const from = others[Math.floor(ctx.rng.next() * others.length)] ?? 'yew';
  const item = GIFT_FROM[from] ?? GIFT_DEFAULT[Math.floor(ctx.rng.next() * GIFT_DEFAULT.length)]!;
  return { npc, from, item };
}

const giftExchange = defineActivity<{ npc: string; from: string; item: string }>({
  id: 'gift_exchange', title: 'Gift Exchange', host: 'yew', unranked: true,
  rules: ['Draw a name from Sister Yew\'s bowl and give them a gift today.', 'It counts three times over, and someone has drawn YOUR name too.'],
  begin(ctx, player) {
    const d = drawName(ctx, player);
    ctx.update((data) => { const draws = ((data.draws ??= {}) as unknown as Record<string, Draw>); draws[player.id] = { ...d, given: false }; });
    ctx.reward(player, { items: [{ id: d.item, qty: 1 }], friendship: { [d.from]: 30 }, note: `${ctx.game.content.npcs.find(d.from)?.name ?? d.from} drew your name.` });
    return d;
  },
  isDone: () => true,
  score: () => 0,
  client: {
    async run(v) {
      const r = v.run();
      if (!r) return;
      const npcs = v.game.content.npcs;
      const name = npcs.find(r.npc)?.name ?? r.npc;
      const fromName = npcs.find(r.from)?.name ?? r.from;
      const love = (npcs.find(r.npc)?.gifts?.love ?? []).find((s) => !s.includes(':') && v.game.content.items.has(s));
      const hint = love ? ` I hear ${name.split(' ')[0]} is fond of ${v.game.content.items.find(love)!.name}.` : '';
      const item = v.game.content.items.find(r.item)?.name ?? r.item;
      await v.game.ui.say({ speaker: 'Sister Yew', portrait: 'portrait.yew', text: [
        'Close your eyes. Reach in. Take the first one that touches your fingers.',
        `{b}${name}{/b}. Give them something today. It counts three times over.${hint}`,
        `And someone drew you: ${fromName} left you ${item}. Small things. Meant all winter.`,
      ] });
    },
  },
});

const picnic = defineActivity<{ place: number; dish: string | null; guests: string[] }>({
  id: 'picnic', title: 'Picnic', host: 'maribel', unranked: true, window: [h(10), h(15, 30)],
  rules: ['Lay your mat under the blossom and share a dish from your bag.', 'What you bring decides who comes to sit with you.'],
  begin: () => ({ place: -1, dish: null, guests: [] }),
  input(ctx, player, run, input) {
    if (run.place >= 0) return;
    const a = input as { place?: number; dish?: string | null };
    const place = Math.max(0, Math.min(MAT_PLACES.length - 1, Math.round(Number(a?.place) || 0)));
    let dish: string | null = typeof a?.dish === 'string' ? a.dish : null;
    const def = dish ? ctx.game.content.items.find(dish) : undefined;
    if (dish && (!def || !player.take(dish, 1))) dish = null;
    run.place = place; run.dish = dish;
    const anchor = MAT_PLACES[place]!;
    const spotAt = ctx.decor.free(anchor.at[0] + ctx.rng.int(-1, 1), anchor.at[1] + ctx.rng.int(-1, 1), 3);
    if (spotAt) ctx.decor.place('fest.mat', spotAt.tx, spotAt.ty);
    const guests = dish && def ? picnicGuests(def.tags ?? [], def.price, String(def.category)) : [{ npc: 'hollis', why: 'nothing' }];
    run.guests = guests.map((g) => g.npc);
    const base = spotAt ?? { tx: anchor.at[0], ty: anchor.at[1] };
    guests.forEach((g, k) => {
      const t = ctx.decor.free(base.tx + [-1, 2, 0][k]!, base.ty + [0, 0, 2][k]!, 2) ?? base;
      const name = `mb.mat.${player.id}.${k}`;
      ctx.decor.spot(name, t.tx, t.ty, 'down');
      const home = ctx.game.content.npcs.find(g.npc)?.home;
      ctx.crowd.plan(g.npc, [{ time: ctx.game.clock.minutes, map: ctx.def.map, spot: name, doing: 'sit' }, ...(home ? [{ time: ctx.def.hours[1] + 20, map: home.map, spot: home.spot }] : [])]);
    });
    ctx.reward(player, { friendship: Object.fromEntries(guests.map((g) => [g.npc, dish ? 60 : 30])), note: `${guests.map((g) => ctx.game.content.npcs.find(g.npc)?.name.split(' ')[0] ?? g.npc).join(', ')} came to sit with you.` });
  },
  isDone: (run) => run.place >= 0,
  score: () => 0,
  client: {
    async run(v) {
      const ui = v.game.ui;
      const place = await ui.ask('Maribel: "Where are you laying your mat?"', MAT_PLACES.map((p) => p.label));
      if (place < 0) return;
      const bag = v.player.inventory.slots.filter((s): s is NonNullable<typeof s> => !!s);
      const dishes: string[] = [];
      for (const s of bag) {
        const d = v.game.content.items.find(s.id);
        if (d && (d.category === 'cooked' || d.category === 'tea' || d.edible) && !dishes.includes(s.id) && d.category !== 'seed') dishes.push(s.id);
        if (dishes.length >= 5) break;
      }
      const labels = [...dishes.map((id) => `Share ${v.game.content.items.find(id)?.name ?? id}`), 'Just the mat'];
      const k = await ui.ask('"And what are you sharing? Everyone looks at the dish first. Then the person."', labels);
      const dish = k >= 0 && k < dishes.length ? dishes[k]! : null;
      await v.send({ place, dish });
      const r = v.run();
      const first = r?.guests[0];
      if (first) {
        const def = v.game.content.npcs.find(first);
        const line = PICNIC_LINES[first] ?? (dish ? 'Is there room on your mat? ...There is now.' : '...I\'m not enjoying this. Budge up.');
        await ui.say({ speaker: def?.name ?? first, portrait: `portrait.${first}`, text: [line] });
      }
    },
  },
});

const silence = defineActivity<{ sat: boolean }>({
  id: 'blossom_silence', title: 'The Blossom Silence', host: 'yew', unranked: true, window: SILENCE,
  rules: ['At noon the whole village falls quiet and watches the petals come down.', '"Letting the mountain speak."'],
  begin: () => ({ sat: true }),
  isDone: () => true,
  score: () => 0,
  finish(ctx, player) { ctx.reward(player, { friendship: { yew: 30, posy: 10 }, note: 'The mountain spoke. You listened.' }); try { player.restore(40); } catch { /* */ } },
  client: {
    async run(v) {
      if (v.game.systems.has('players')) { try { v.game.systems.get('players').setPose(v.player, { anim: 'sit', dir: 'up', lock: false }); } catch { /* */ } }
      await v.game.ui.say({ speaker: 'Sister Yew', portrait: 'portrait.yew', text: ['Sit. Say nothing. Watch one petal all the way down.', '...', '...She\'s breathing pink.'] });
      if (v.game.systems.has('players')) { try { v.game.systems.get('players').setPose(v.player, null); } catch { /* */ } }
    },
  },
});

const MAT_PLACES: { label: string; at: [number, number] }[] = [
  { label: 'Under the old blossom by the steps', at: [52, 14] },
  { label: 'By Lune and her lanterns', at: [62, 21] },
  { label: 'Near the top, by Sister Yew', at: [60, 6] },
];

const PLACES: Record<string, string | [string, number, number, string?]> = {
  yew: 'from.shrine_ruins', lune: ['mb.lune', 61, 18], linnet: ['mb.linnet', 51, 22], pim: ['mb.pim', 50, 23], juno: ['mb.juno', 52, 23],
  stellan: ['mb.stellan', 63, 13], hollis: ['mb.hollis', 47, 25], maribel: ['mb.maribel', 59, 26], posy: ['mb.posy', 53, 16],
  ysolde: ['mb.ysolde', 54, 16], oriel: ['mb.oriel', 58, 9], wren: ['mb.wren', 64, 22], tobin: ['mb.tobin', 59, 5], ilka: ['mb.ilka', 62, 9],
  kesh: ['mb.kesh', 64, 26], dorian: ['mb.dorian', 49, 14], sorrel: ['mb.sorrel', 48, 20], maren: ['mb.maren', 63, 14], garrick: ['mb.garrick', 52, 9],
  bram: ['mb.bram', 49, 10], hale: ['mb.hale', 64, 17], odessa: ['mb.odessa', 53, 26], thessaly: ['mb.thessaly', 60, 23], berto: ['mb.berto', 58, 24],
  nessa: ['mb.nessa', 61, 5], anselm: ['mb.anselm', 50, 17], fen: ['mb.fen', 54, 26],
};

export default defineFestival({
  id: 'mistblossom_viewing', host: 'yew',
  music: (game) => (silent(game) ? null : 'festival'),
  notice: 'Bring a dish to share on your mat (what you bring decides who sits with you), and a small gift for whoever\'s name you draw from my bowl. — Sister Yew',
  setup(ctx) {
    // Family mats under the trees, blossom lanterns hung low, pink-and-white streamers down the avenue.
    for (const [x, y] of [[50, 13], [62, 13], [49, 21], [63, 21], [52, 18], [61, 8]] as const) { const f = ctx.decor.free(x, y, 2); if (f) ctx.decor.place('fest.mat', f.tx, f.ty); }
    for (const [x, y] of [[50, 16], [53, 12], [62, 16], [65, 19], [49, 24], [63, 24], [52, 6], [61, 4]] as const) { const f = ctx.decor.free(x, y, 1); if (f) ctx.decor.place('fest.blossom_lantern', f.tx, f.ty); }
    for (const y of [14, 19, 24]) ctx.decor.string([52, y], [61, y], 'blossom', { sag: 9, h: 30 });
    ctx.decor.string([47, 11], [66, 11], 'bunting', { sag: 12, h: 32 });
    ctx.decor.string([54, 4], [59, 4], 'blossom', { sag: 5, h: 30 });
    placeFixtures(ctx, [57, 4], [60, 25]);
    gather(ctx, PLACES, { stellan: 'sleep', posy: 'sit', ysolde: 'drink_tea', pim: 'sit', juno: 'sit', linnet: 'sit', garrick: 'sit', maren: 'sit', dorian: 'read', hollis: 'sit' });
  },
  timeline: [
    { at: h(10), id: 'blankets', run: (ctx) => ctx.announce('Blankets out! She\'s breathing pink.', { speaker: 'yew', sfx: 'bell.hand' }) },
    { at: h(11, 30), id: 'soon', run: (ctx) => ctx.bark('linnet', 'Half an hour to the silence. Practise now, Pim.') },
    { at: SILENCE[0], id: 'silence', run: (ctx) => { ctx.announce('Silence. Let the mountain speak.', { speaker: 'yew', sfx: 'bell.shrine', ms: 6000 }); } },
    { at: SILENCE[1], id: 'silence_end', run: (ctx) => { ctx.bark('pim', 'NINE SECONDS! I did nine seconds!'); ctx.bark('tobin', 'That was the one minute. Ha! I did it!'); } },
    { at: h(14), id: 'garland', run: (ctx) => ctx.bark('lune', 'One petal missing on every lantern. For Vesper.') },
  ],
  activities: [giftExchange, petalCatch, picnic, silence],
  talk: MISTBLOSSOM_TALK,
  init(game) {
    // Gift exchange: the gift to the villager you drew is outside the weekly limit (story.md §6).
    game.events.on('game:ready', () => {
      if (!game.systems.has('npc')) return;
      const npc = game.systems.get('npc') as { addGiftExemption?: (fn: (p: IPlayer, n: string) => boolean) => () => void };
      npc.addGiftExemption?.((p, n) => {
        if (!game.systems.has('festivals')) return false;
        const ctx = game.systems.get('festivals').ctx('mistblossom_viewing');
        const d = (ctx?.data.draws as unknown as Record<string, Draw> | undefined)?.[p.id];
        return !!d && d.npc === n && !d.given;
      });
    });
    // Gift exchange: a gift to the villager you drew counts three times (birthday-strength) on top of the usual.
    game.events.onAuthority('npc:gifted', (e) => {
      if (!game.systems.has('festivals')) return;
      const ctx = game.systems.get('festivals').ctx('mistblossom_viewing');
      if (!ctx) return;
      const d = (ctx.data.draws as unknown as Record<string, Draw> | undefined)?.[e.player];
      if (!d || d.npc !== e.npc || d.given) return;
      const bonus = { love: 160, like: 90, neutral: 40, dislike: 0, hate: 0 }[e.taste] ?? 0;
      ctx.update((data) => { const x = (data.draws as unknown as Record<string, Draw>)[e.player]; if (x) x.given = true; });
      const name = game.content.npcs.find(e.npc)?.name.split(' ')[0] ?? e.npc;
      ctx.reward(e.player, { friendship: { [e.npc]: bonus, yew: 20 }, note: e.taste === 'love' ? `${name} loved it. Meant all winter, given today.` : `Your drawn-name gift to ${name}: given.` });
      ctx.bark(e.npc, e.taste === 'love' ? 'You drew me? ...You knew. How did you know?' : 'From the bowl? Oh, thank you.');
    });
  },
  tick(ctx, minutes) {
    if (minutes % 40 !== 0 || silent(ctx.game)) return;
    const pool: [string, string][] = [['stellan', 'Zzz... good footings...'], ['hollis', '...It\'s fine.'], ['juno', 'That one fell at slow-moth speed.'], ['maribel', 'Dumplings while they\'re soft!'], ['tobin', 'Find the wrong chime! Ha!']];
    const [npc, text] = pool[Math.floor(ctx.rng.next() * pool.length)]!;
    ctx.bark(npc, text);
  },
  update(game, dt) { updatePetals(game, dt, silent(game)); },
  reset(game) { resetPetals(game); },
  drawWorld(game) { drawPetals(game); },
});
