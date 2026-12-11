/**
 * First Flush — spring 13, 09:00–15:00, Kettlewick square (docs/design/story.md §6, lore.md §8.2).
 * 06:00 Ysolde's bud for Pekoe · 10:00–12:00 flag picking · 13:00–14:30 blind tasting · children's fastest flag ·
 * nose guess any time · 14:30 results by Oriel.
 */
import type { IPlayer } from '@/core/player';
import { ActionError } from '@/core/net';
import { defineActivity, defineFestival, h, type BoardRow, type FestivalCtx } from '../../core/types';
import { PickGame, TasteGame } from './games';
import {
  CUPS, NOSE_TEAS, PICK_SECONDS, applyPick, cups, noseRound, pickRivals, rand, sprigs, tasteRivals, tasteScore,
  type PickRun, type TasteRun,
} from './logic';
import { FIRST_FLUSH_TALK } from './talk';
import { gather, giveKeepsake, placeFixtures } from '../../core/helpers';

const RACE_SECONDS = 25;

const picking = defineActivity<PickRun>({
  id: 'flag_picking', title: 'Flag Picking', host: 'ysolde', seconds: PICK_SECONDS, window: [h(10), h(12)],
  rules: [
    'Pick only FLAGS: a bud and one leaf. +1 each.',
    'A bud with two leaves is greed (-1). Old coarse leaves, -1.',
    'Your first bud goes on Pekoe\'s saucer: +3.',
  ],
  format: (s) => `${s} pts`,
  rivals: (ctx) => pickRivals(rand(ctx.rng.int(1, 1e9))),
  begin: (ctx) => ({ seed: ctx.rng.int(1, 2 ** 30), picked: [], score: 0, flags: 0, misses: 0, bud: false, streak: 0, best: 0 }),
  input(ctx, _p, run, input, t) {
    const i = Number((input as { i?: number })?.i);
    if (!Number.isInteger(i)) throw new ActionError('Bad pick.', 'bad_args');
    applyPick(run, sprigs(run.seed), i, t);
    void ctx;
  },
  score: (run) => run.score,
  finish(ctx, player, run, score) {
    const wren = ctx.board('flag_picking').find((r) => r.id === 'wren');
    if (wren && score > wren.score) ctx.bark('wren', 'You— that was a lot of flags. Well picked. I mean it.');
    else if (score >= 30) ctx.bark('posy', 'A flag on every stem, sprout!');
    else if (run.misses > run.flags) ctx.bark('ysolde', 'Greed. On a festival morning.');
    ctx.reward(player, { friendship: { ysolde: 20 } });
  },
  award(ctx, rows: BoardRow[]) {
    const w = rows[0];
    if (!w?.player) { ctx.announce(`${w?.name ?? 'Wren'} takes the picking. The village will hear about it all year.`, { speaker: 'oriel' }); return; }
    ctx.announce(`The picking goes to ${w.name}! A flag on every stem!`, { speaker: 'oriel', sfx: 'festival.cheer' });
    ctx.reward(w.id, { items: [{ id: 'flag_ribbon', qty: 3 }], friendship: { ysolde: 100, wren: 100 } });
    giveKeepsake(ctx, w.id, 'bud_saucer', { id: 'flag_ribbon', qty: 2 });
  },
  client: { create: (v) => new PickGame(v, PICK_SECONDS) },
});

const fastest = defineActivity<PickRun>({
  id: 'fastest_flag', title: 'Fastest Flag', host: 'pim', seconds: RACE_SECONDS, practice: true, lowerWins: true,
  rules: ['The children\'s race: three flags, fastest wins.', 'Every wrong pick adds two seconds. Pim says he never cheats.'],
  format: (s) => (s >= 99 ? '—' : `${s.toFixed(1)} s`),
  rivals: (ctx) => { const r = rand(ctx.rng.int(1, 1e9)); return [{ npc: 'juno', score: Math.round((4.2 + r() * 1.5) * 10) / 10 }, { npc: 'pim', score: Math.round((5 + r() * 3) * 10) / 10 }]; },
  begin: (ctx) => ({ seed: ctx.rng.int(1, 2 ** 30), picked: [], score: 0, flags: 0, misses: 0, bud: false, streak: 0, best: 0, target: 3 }),
  input(_ctx, _p, run, input, t) {
    const i = Number((input as { i?: number })?.i);
    if (Number.isInteger(i)) applyPick(run, sprigs(run.seed, RACE_SECONDS), i, t);
  },
  isDone: (run, t) => !!run.done || t >= RACE_SECONDS,
  score: (run) => (run.done && run.time !== undefined ? run.time : 99),
  finish(ctx, player, _run, score) {
    if (score < 99) ctx.reward(player, { friendship: { pim: 30, juno: 30 } });
    ctx.bark('pim', score < 6 ? 'That was luck. Do it again. No, don\'t.' : 'HA! Slow!');
  },
  award(ctx, rows) {
    const w = rows[0];
    if (w?.player) ctx.reward(w.id, { items: [{ id: 'tea_smoked_eggs', qty: 2 }], note: 'Fastest Flag! Two tea eggs from the stall.' });
  },
  client: { create: (v) => new PickGame(v, RACE_SECONDS) },
});

const tasting = defineActivity<TasteRun>({
  id: 'blind_tasting', title: 'Blind Tasting', host: 'ysolde', window: [h(13), h(14, 30)],
  rules: [
    'Nine unmarked cups. Name the cultivar and the grade of each.',
    'Ysolde judges Leaf, Liquor, Nose and Return, in that order. Two remarks name the cultivar; the Return names the grade.',
    'One point per half. Twelve or more earns First Flush leaf.',
  ],
  format: (s) => `${s} / 18`,
  rivals: (ctx) => tasteRivals(rand(ctx.rng.int(1, 1e9))),
  begin(ctx, player) {
    let tc = 0;
    if (ctx.game.systems.has('skills')) { try { tc = ctx.game.systems.get('skills').level(player, 'teacraft'); } catch { tc = 0; } }
    return { seed: ctx.rng.int(1, 2 ** 30), tc, answers: [] };
  },
  input(_ctx, _p, run, input) {
    const a = input as { c?: string; g?: number };
    if (run.answers.length >= CUPS) return;
    if (typeof a?.c !== 'string' || typeof a.g !== 'number') throw new ActionError('Choose a cultivar and a grade.', 'bad_args');
    run.answers.push({ c: a.c as TasteRun['answers'][number]['c'], g: Math.max(0, Math.min(3, Math.round(a.g))) });
  },
  isDone: (run) => run.answers.length >= CUPS,
  score: (run) => tasteScore(run),
  finish(ctx, player, run, score) {
    if (score >= 12) ctx.reward(player, { items: [{ id: 'tea_leaf_first_flush', qty: 3 }], note: `${score} of 18: First Flush leaf ×3` });
    if (score >= 16) ctx.bark('ysolde', '...Lantern. No. Festival. Very nearly Lantern.');
    else if (score >= 12) ctx.bark('ysolde', 'Adequate. More than.');
    else ctx.bark('posy', 'Honest tea, honest tongue! Again next year!');
    void run; void cups;
  },
  award(ctx, rows) {
    const w = rows[0];
    if (w?.player) { ctx.announce(`The tasting goes to ${w.name}. Madam Ysolde nods. Once.`, { speaker: 'oriel' }); ctx.reward(w.id, { friendship: { ysolde: 80, posy: 40 } }); }
  },
  client: { create: (v) => new TasteGame(v) },
});

const nose = defineActivity<{ seed: number; pick: number | null; ok: boolean }>({
  id: 'nose_guess', title: 'Nose Guess', host: 'odessa', unranked: true,
  rules: ['Sniff the lid, name the tea. Once each, any time.'],
  begin: (ctx) => ({ seed: ctx.rng.int(1, 2 ** 30), pick: null, ok: false }),
  input(_ctx, _p, run, input) {
    if (run.pick !== null) return;
    const k = Number((input as { pick?: number })?.pick);
    const r = noseRound(run.seed);
    run.pick = Number.isInteger(k) ? k : -1;
    run.ok = r.options[k] === r.answer;
  },
  isDone: (run) => run.pick !== null,
  score: (run) => (run.ok ? 1 : 0),
  finish(ctx, player, run) {
    if (run.ok) ctx.reward(player, { items: [{ id: 'brewed_green_tea', qty: 1 }], friendship: { odessa: 30 }, note: 'Right first sniff. A cup on the house.' });
    else ctx.reward(player, { friendship: { odessa: 10 } });
  },
  client: {
    async run(v) {
      const r = v.run();
      if (!r) return;
      const round = noseRound(r.seed);
      const ui = v.game.ui;
      const tea = NOSE_TEAS[round.answer]!;
      const k = await ui.ask(`Odessa lifts a lid under your nose: ${tea.smell}. Which tea?`, round.options.map((o) => NOSE_TEAS[o]!.name));
      await v.send({ pick: k });
      const ok = round.options[k] === round.answer;
      await ui.say({ speaker: 'Odessa Quince', portrait: 'portrait.odessa', text: ok ? ['Right first sniff. I\'ll mark the tally.'] : [`${tea.name}. Don't look at me like that. The tally's the tally.`] });
    },
  },
});

/** Where everyone stands (story.md §6 + cast.md): spot name or [festival spot, tx, ty]. */
const PLACES: Record<string, string | [string, number, number, string?]> = {
  ysolde: 'square.crane', oriel: 'square.center', posy: 'square.bench.1', maribel: 'square.noodle_stall',
  wren: ['ff.wren', 47, 40], pim: ['ff.pim', 52, 40], anselm: ['ff.anselm', 45, 40], tobin: ['ff.tobin', 54, 37], ilka: ['ff.ilka', 55, 40],
  juno: 'pebble_board', stellan: 'square.bench.2', garrick: 'square.bench.2.b', maren: 'square.bench.3', hale: 'square.bench.4',
  odessa: ['ff.tally', 58, 44], thessaly: 'square.center.2', linnet: 'square.center.3', dorian: ['ff.back', 66, 47], hollis: ['ff.back.2', 43, 49],
  bram: 'chime.post', berto: 'square.noodle_stool.1', nessa: 'square.noodle_stool.2', yew: 'ninefold_ring', kesh: 'river.steps',
  sorrel: 'river.steps.2', lune: 'lamp_loft.door', fen: ['ff.fen', 63, 40],
};

export default defineFestival({
  id: 'first_flush', host: 'ysolde', music: 'festival',
  notice: 'Bring a quick pair of hands for the flag picking (ten o\'clock) and a clear tongue for the blind tasting (one o\'clock). Pick only flags. — Y. Crane',
  setup(ctx) {
    // Potted bushes in the picking ground, a ribboned post at each corner, the tasting table by the crane.
    for (let y = 38; y <= 39; y++) for (let x = 46; x <= 53; x++) if ((x + y) % 2 === 0 || y === 38) ctx.decor.place('fest.tea_pot', x, y);
    for (const [x, y] of [[44, 37], [55, 37], [44, 41], [55, 41]] as const) { const f = ctx.decor.free(x, y, 1); if (f) ctx.decor.place('fest.ribbon_post', f.tx, f.ty); }
    ctx.decor.place('fest.judge_table', 59, 41);
    placeFixtures(ctx, [58, 43], [48, 48]);
    // Green bunting across the square, tea-leaf garlands over the picking ground, lanterns by the river.
    ctx.decor.string([44, 36], [66, 36], 'bunting', { sag: 12, h: 30 });
    ctx.decor.string([44, 42], [56, 42], 'leaves', { sag: 8 });
    ctx.decor.string([44, 37], [56, 37], 'leaves', { sag: 6, h: 32 });
    ctx.decor.string([57, 38], [66, 46], 'bunting', { sag: 10 });
    ctx.decor.string([44, 50], [66, 50], 'lanterns', { sag: 8, h: 28 });
    gather(ctx, PLACES, { posy: 'sit', stellan: 'sit', garrick: 'sit', maren: 'sit', hale: 'sit', berto: 'sit', nessa: 'sit', ysolde: 'drink_tea' });
  },
  timeline: [
    { at: h(9), id: 'open', run: (ctx) => ctx.announce('A flag on every stem! First to Pekoe — then to all of you.', { speaker: 'oriel', sfx: 'bell.hand' }) },
    { at: h(10), id: 'picking', run: (ctx) => { ctx.announce('The picking begins! Flags only. Madam Crane is watching.', { speaker: 'oriel', sfx: 'bell.hand' }); ctx.bark('posy', 'Flags, Wren! FLAGS!'); ctx.bark('wren', '...I know, Granny Posy.'); } },
    { at: h(11, 30), id: 'picking_last', run: (ctx) => ctx.bark('ysolde', 'Half an hour. Then the hands go behind the backs.') },
    { at: h(12), id: 'lunch', run: (ctx) => { ctx.announce('Lunch! Tea-leaf rice at the stall. Eat green.', { speaker: 'maribel' }); ctx.bark('maribel', 'Rice! Eggs! Tea in everything!'); } },
    { at: h(13), id: 'tasting', run: (ctx) => { ctx.announce('Nine cups, blind. Name the cultivar and the grade.', { speaker: 'ysolde', sfx: 'bell.hand' }); ctx.bark('posy', 'Don\'t listen to me! ...Listen a bit.'); } },
    { at: h(14), id: 'tasting_late', run: (ctx) => ctx.bark('wren', 'Cup seven is Shade Jade. — Sorry. I didn\'t say that.') },
  ],
  activities: [picking, tasting, fastest, nose],
  talk: FIRST_FLUSH_TALK,
  tick(ctx, minutes) {
    // Ambient barks every half hour while open.
    if (minutes % 30 !== 0) return;
    const pool: [string, string][] = [
      ['pim', 'I\'m HELPING.'], ['juno', 'There\'s a leafhopper on pot four. Nobody pick pot four.'],
      ['berto', 'Ysolde! Your pockets are full of dumplings!'], ['anselm', 'Ha! Flag! ...Was that a flag?'], ['tobin', 'Chimes up! Tea frames sing now!'],
    ];
    const [npc, text] = pool[Math.floor(ctx.rng.next() * pool.length)]!;
    ctx.bark(npc, text);
  },
});

export type { IPlayer };
