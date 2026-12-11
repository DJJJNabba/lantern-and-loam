/**
 * Harvest Table — Autumn 14, 11:00–17:00, Kettlewick square (story.md §6, lore.md §8.2).
 * potluck (bring a dish; Berto, Posy and Oriel judge kindly at 13:00; Oben's bowl; the Village Book at 14:00; the
 * shared feast buff) · table_setting (carry dishes from the kitchen pass to the right guests) · chestnut_roast
 * (pull chestnuts off Berto's brazier when they pop).
 */
import type { Game } from '@/core/game';
import { ActionError } from '@/core/net';
import type { Json } from '@/core/types';
import { defineActivity, defineFestival, h, type FestivalCtx } from '../../core/types';
import { ALL_NPCS, activeData, local, localMap, npcName, placeNear, sfx, stand, standAt, updateSoon } from '../stage';
import { feastTier, judgeDish, pickVillageBook, tasteFrom, JUDGES, POSY_PICKLES_BOOK, type DishInfo, type Judgement } from './potluck';
import { childScores, replayChestnut, ROUND_SECONDS } from './chestnut-roast';
import { replayTableSetting, type TsDish, type TsGuest } from './table-setting';
import { POTLUCK_BARKS, ROAST_BARKS, TALK } from './talk';
import { PotluckPicker, RoastGame, TableSettingGame, isDish, type PotluckRun, type RoastRun, type TableRun } from './ui';

const FID = 'harvest_table';
/** Venue anchors (tiles) in the Kettlewick square (festival.harvest_table.tables = x52–61, y47–48). */
const T = { tableX: 52, tableY: 47, judgeX: 55, judgeY: 44, brazierX: 46, brazierY: 46 };

/** Does a dish use an autumn crop / fruit / forage (or is it the Harvest Table's own dish)? */
export function autumnFit(game: Game, dishId: string): boolean {
  const def = game.content.items.find(dishId);
  if (def?.tags?.includes('festival.harvest_table')) return true;
  const recipes = game.content.recipes.all().filter((r) => r.output.id === dishId);
  const autumnItem = (id: string): boolean => {
    const it = game.content.items.find(id);
    if (it?.tags?.includes('season.autumn')) return true;
    if (game.content.crops.all().some((c) => c.produce === id && c.seasons.includes('autumn') && !c.seasons.includes('summer'))) return true;
    if (game.content.trees.all().some((t) => t.fruit?.item === id && t.fruit.seasons.includes('autumn'))) return true;
    return game.content.forage.all().some((f) => f.item === id && f.seasons.length <= 2 && f.seasons.includes('autumn'));
  };
  return recipes.some((r) => r.inputs.some((i) => (i.id ? autumnItem(i.id) : false)));
}

function dishInfo(game: Game, id: string, quality: number): DishInfo {
  const d = game.content.items.find(id);
  return { id, name: d?.name ?? id, price: d?.price ?? 0, tags: d?.tags ?? [], quality, autumn: autumnFit(game, id) };
}

function judge(game: Game, info: DishInfo, key: string, best = false): Judgement {
  const tastes: Partial<Record<(typeof JUDGES)[number], ReturnType<typeof tasteFrom>>> = {};
  for (const j of JUDGES) tastes[j] = tasteFrom(game.content.npcs.find(j)?.gifts as never, info.id, info.tags);
  return judgeDish(info, tastes, key, best);
}

// ── activities ──────────────────────────────────────────────────────────────────────────────────────────────────

const potluck = defineActivity<PotluckRun>({
  id: 'potluck', title: 'The Long Table', host: 'maribel', unranked: true, seconds: 0, window: [h(11), h(13)],
  rules: ['Set one cooked dish on the long table.', 'Berto, Posy and Elder Oriel judge every dish at one — kindly.', 'One dish goes in the Village Book.'],
  begin: (ctx) => ({ seed: ctx.rng.int(1, 1e9), dish: null, warmth: 0, book: 0 }),
  input(ctx, player, run, input) {
    const i = (input ?? {}) as { slot?: number; skip?: boolean };
    if (run.dish || run.skipped) return;
    if (i.skip) { run.skipped = true; return; }
    const slot = Number(i.slot);
    const st = Number.isInteger(slot) ? player.inventory.get(slot) : null;
    if (!st || !isDish({ game: ctx.game }, st)) throw new ActionError('That is not a cooked dish.');
    const q = st.quality ?? 0;
    player.inventory.set(slot, st.qty > 1 ? { ...st, qty: st.qty - 1 } : null);
    const info = dishInfo(ctx.game, st.id, q);
    const j = judge(ctx.game, info, `${ctx.game.clock.year}:${player.id}`);
    run.dish = { id: info.id, name: info.name, quality: q };
    run.warmth = j.warmth; run.book = j.book;
    updateSoon(ctx, (d) => {
      const pot = (d.potluck ??= {}) as Record<string, Json>;
      pot[player.id] = { id: info.id, name: info.name, quality: q, warmth: j.warmth, book: j.book, by: player.name };
    });
    ctx.bark('maribel', `${info.name}! Sit, there's room!`);
  },
  isDone: (run) => !!run.dish || !!run.skipped,
  score: (run) => run.warmth,
  finish(ctx, player, run) {
    if (run.dish) ctx.reward(player, { friendship: { berto: 60, posy: 60, oriel: 60, maribel: 40 }, note: 'Your dish is on the long table.' });
  },
  client: { create: (v) => new PotluckPicker(v) },
});

const GUEST_POOL = ['stellan', 'posy', 'dorian', 'juno', 'hale', 'linnet', 'garrick', 'odessa', 'anselm', 'nessa', 'bram', 'ysolde'];
const DISH_POOL = ['obens_pot', 'chestnut_rice', 'persimmon_cake', 'rice_wine', 'crock_shelf_plate', 'ember_roast_sweet_potato', 'hot_toasted_nuts', 'ninth_furrow_porridge'];

const tableSetting = defineActivity<TableRun>({
  id: 'table_setting', title: 'Setting the Table', host: 'maribel', tries: 1, practice: true, window: [h(11), h(16, 30)],
  rules: ['Maribel calls a few orders from the kitchen pass.', 'Remember who asked for what.', 'Take each dish to the right guest.'],
  format: (s) => `${s} of 14`,
  rivals: (ctx) => [{ npc: 'pim', score: ctx.rng.int(5, 9) }, { npc: 'juno', score: ctx.rng.int(9, 12) }, { npc: 'tobin', score: ctx.rng.int(8, 13) }],
  begin(ctx) {
    const g = ctx.game;
    const guests: TsGuest[] = ctx.rng.shuffle(GUEST_POOL.filter((n) => g.content.npcs.has(n) || !g.content.npcs.size).slice()).slice(0, 6).map((n) => ({ npc: n, name: npcName(g, n).split(' ')[0]! }));
    const pool = DISH_POOL.filter((d) => g.content.items.has(d));
    const dishes: TsDish[] = ctx.rng.shuffle(pool.slice()).slice(0, 6).map((d) => ({ id: d, name: (g.content.items.find(d)?.name ?? d).toLowerCase() }));
    return { seed: ctx.rng.int(1, 1e9), guests, dishes, serves: [] };
  },
  input(_ctx, _p, run, input) {
    const i = (input ?? {}) as { dish?: number; guest?: number };
    const dish = Number(i.dish), guest = Number(i.guest);
    if (!Number.isInteger(dish) || !Number.isInteger(guest) || dish < 0 || guest < 0 || dish >= run.dishes.length || guest >= run.guests.length) throw new ActionError('bad_args');
    if (run.serves.length >= 14) return;
    run.serves.push({ dish, guest });
  },
  isDone: (run, el) => run.serves.length >= 14 || el > 300,
  score: (run) => replayTableSetting(run.seed, run.guests, run.dishes, run.serves).correct,
  finish(ctx, player, _run, score) {
    if (score >= 10) ctx.reward(player, { friendship: { maribel: 60 }, note: 'Maribel: "You\'ve a waiter\'s memory. Sit, eat, you\'ve earned it."' });
  },
  award(ctx, rows) {
    const w = rows[0];
    if (w?.player && w.score >= 10) ctx.reward(w.id, { items: [{ id: 'maple_ribbon' }], friendship: { maribel: 100 }, flags: ['festival.harvest_table.ribbon'] });
  },
  client: { create: (v) => new TableSettingGame(v) },
});

const roast = defineActivity<RoastRun>({
  id: 'chestnut_roast', title: 'Chestnut Roast', host: 'berto', seconds: ROUND_SECONDS, tries: 1, practice: true, window: [h(15), h(16, 30)],
  rules: ['Chestnuts shiver, then POP open.', 'Pull them off right after the pop: perfect.', 'Too early is raw; too late is burnt.'],
  format: (s) => `${s} pts`,
  rivals: (ctx) => { const c = childScores(ctx.rng.int(1, 1e6)); return [{ npc: 'pim', score: c.pim! }, { npc: 'juno', score: c.juno! }]; },
  begin: (ctx) => ({ seed: ctx.rng.int(1, 1e9), pulls: [] }),
  input(_ctx, _p, run, input, elapsed) {
    const i = (input ?? {}) as { i?: number; t?: number };
    const slot = Number(i.i);
    if (!Number.isInteger(slot) || slot < 0 || slot > 5) throw new ActionError('bad_args');
    let t = Number(i.t); if (!Number.isFinite(t) || t > elapsed + 1.5) t = elapsed;
    const last = run.pulls[run.pulls.length - 1];
    if (last && t < last.t) t = last.t;
    if (run.pulls.length < 200) run.pulls.push({ i: slot, t });
  },
  score: (run) => replayChestnut(run.seed, run.pulls).score,
  finish(ctx, player, _run, score) {
    const nuts = Math.min(3, Math.floor(score / 10));
    if (nuts > 0) ctx.reward(player, { items: [{ id: 'hot_toasted_nuts', qty: nuts }], note: 'Berto wraps your chestnuts in paper. Hot!' });
  },
  award(ctx, rows) {
    const w = rows[0];
    if (w?.player) ctx.reward(w.id, { items: [{ id: 'candied_chestnuts', qty: 3 }], friendship: { berto: 80, garrick: 40, pim: 30, juno: 30 } });
  },
  client: { create: (v) => new RoastGame(v, { slots: 6, seconds: ROUND_SECONDS, refill: true, sprite: 'ui.festb.chestnut', noun: 'chestnut' }) },
});

// ── staging ─────────────────────────────────────────────────────────────────────────────────────────────────────

function setup(ctx: FestivalCtx): void {
  // long tables down the square, the judging stand, Berto's brazier, rice sheaves and persimmon strings
  for (let x = T.tableX; x < T.tableX + 10; x += 2) placeNear(ctx, 'furn.inn_table', x, T.tableY, 1);
  placeNear(ctx, 'fest.judge_table', T.judgeX, T.judgeY, 2);
  placeNear(ctx, 'furn.kettle_brazier', T.brazierX, T.brazierY, 2);
  ctx.decor.string([44, 35], [66, 35], 'bunting');
  ctx.decor.string([50, 46], [62, 46], 'leaves', { sag: 4 });
  ctx.decor.string([50, 50], [62, 50], 'lanterns', { sag: 4 });
  // the village gathers: judges at the stand, guests along the table, children at the brazier
  standAt(ctx, 'stellan', 'square.center', [60, 46], 'down', 'sit');
  stand(ctx, 'oriel', T.judgeX, T.judgeY - 1, 'down');
  stand(ctx, 'berto', T.judgeX + 2, T.judgeY - 1, 'down');
  stand(ctx, 'posy', T.tableX + 1, T.tableY - 1, 'down', 'sit');
  standAt(ctx, 'maribel', 'square.noodle_stall', [49, 43], 'down');
  stand(ctx, 'garrick', T.brazierX + 1, T.brazierY + 1, 'left');
  stand(ctx, 'pim', T.brazierX - 1, T.brazierY + 1, 'up');
  stand(ctx, 'juno', T.brazierX, T.brazierY + 2, 'up');
  const along = ['dorian', 'linnet', 'hale', 'tobin', 'odessa', 'anselm', 'ilka', 'nessa', 'bram', 'wren', 'ysolde', 'kesh', 'thessaly', 'sorrel', 'maren', 'hollis', 'lune', 'yew', 'fen'];
  along.forEach((n, k) => {
    const x = T.tableX + (k % 10);
    const north = k < 10;
    stand(ctx, n, x, north ? T.tableY - 1 : T.tableY + 2, north ? 'down' : 'up');
  });
  // Sable only in mist years (atmosphere forces festival days clear, so: never, unless a mod says otherwise)
  ctx.update((d) => { d.potluck = {}; d.judged = false; d.book = null; });
  void ALL_NPCS;
}

function judging(ctx: FestivalCtx): void {
  ctx.announce('The judging! Elder Oriel, Berto and Posy walk the long table.', { speaker: 'oriel', sfx: 'bell.hand' });
  const pot = (ctx.data.potluck ?? {}) as Record<string, { id: string; name: string; quality: number; book: number; by: string }>;
  const best = pickVillageBook(Object.entries(pot).map(([by, e]) => ({ by, book: e.book })));
  const out: Record<string, Json> = {};
  for (const [pid, e] of Object.entries(pot)) {
    const j = judge(ctx.game, dishInfo(ctx.game, e.id, e.quality), `${ctx.game.clock.year}:${pid}`, pid === best);
    out[pid] = { name: e.name, by: e.by, remarks: j.remarks.map((r) => ({ judge: r.judge, text: r.text })), bowl: j.bowl } as unknown as Json;
  }
  ctx.update((d) => { d.judged = true; d.judgements = out; });
  ctx.bark('berto', 'Every dish gets a word. Every word is kind. That is the rule!');
}

function villageBook(ctx: FestivalCtx): void {
  const pot = (ctx.data.potluck ?? {}) as Record<string, { name: string; book: number; by: string; warmth: number }>;
  const best = pickVillageBook(Object.entries(pot).map(([by, e]) => ({ by, book: e.book })), POSY_PICKLES_BOOK);
  if (best !== 'posy' && pot[best]) {
    ctx.announce(`Into the Village Book: ${pot[best]!.name}, by ${pot[best]!.by}. Posy is outraged. Posy is delighted.`, { speaker: 'oriel', sfx: 'festival.cheer', ms: 6000 });
    ctx.reward(best, { items: [{ id: 'village_book_page' }], friendship: { berto: 200, oriel: 200, maribel: 200 }, flags: ['festival.harvest_table.book'] });
  } else {
    ctx.announce('Into the Village Book, for the sixty-first year: Posy\'s pickles. Nobody is surprised. Posy pretends to be.', { speaker: 'oriel', ms: 6000 });
    ctx.bark('posy', 'They win because they\'re PICKLES.');
  }
  // everyone eats: one shared feast buff for every player, stronger the warmer the table
  const tier = feastTier(Object.values(pot).map((e) => e.warmth));
  for (const p of ctx.allPlayers()) {
    ctx.reward(p, { buff: { stat: 'maxEnergy', amount: 20 * tier, minutes: 600 }, note: tier >= 3 ? 'The feast! Everyone eats. (Full table: +60 max energy today.)' : `The feast! Everyone eats. (+${20 * tier} max energy today.)` });
    if (tier >= 2) ctx.reward(p, { buff: { stat: 'luck', amount: 1, minutes: 600 }, note: '' });
    try { p.restore(40 * tier); } catch { /* */ }
  }
  ctx.update((d) => { d.book = best; d.feast = tier; });
}

// ── client: judging dialogue, plates on the table ───────────────────────────────────────────────────────────────

async function playJudging(game: Game, j: { name: string; remarks: { judge: string; text: string }[]; bowl: string }): Promise<void> {
  const ui = game.ui; if (!ui) return;
  for (const r of j.remarks) {
    const def = game.content.npcs.find(r.judge);
    const portrait = `portrait.${r.judge}`;
    await ui.say({ speaker: def?.name ?? r.judge, ...(game.sprites?.has(portrait) ? { portrait } : {}), text: [`{b}${j.name}{/b}. ${r.text}`] });
  }
  await ui.say({ text: [j.bowl] });
}

function update(game: Game): void {
  const data = activeData(game, FID);
  if (!data || !data.judged || localMap(game) !== 'kettlewick') return;
  const seen = local(game, `ht.judged.${game.clock.dayIndex}`, () => ({ done: false }));
  if (seen.done) return;
  const js = (data.judgements ?? {}) as Record<string, { name: string; remarks: { judge: string; text: string }[]; bowl: string }>;
  const mine = js[game.player.id];
  seen.done = true;
  if (mine) void playJudging(game, mine);
}

function drawWorld(game: Game): void {
  const data = activeData(game, FID);
  const r = game.renderer; if (!data || !r) return;
  // plates with each player's dish on the long table
  const pot = (data.potluck ?? {}) as Record<string, { id: string }>;
  let k = 0;
  for (const e of Object.values(pot)) {
    const x = (T.tableX + 1 + k * 2) * 16 + 8, y = T.tableY * 16 + 8;
    r.sprite({ sprite: `item.${e.id}`, x, y, layer: 'sorted', sortY: y + 9, scaleX: 0.75, scaleY: 0.75, z: 6 });
    k++;
  }
  // Oben's bowl at the head of the table: empty, with a curl of steam if the book is decided
  void sfx;
}

export default defineFestival({
  id: FID, host: 'oriel', music: 'festival',
  notice: 'The Harvest Table is the day after tomorrow, in the square from eleven. Bring ONE cooked dish for the long table (something with autumn in it pleases the judges). Every dish gets a kind word. — Berto, for the Reeve',
  setup,
  timeline: [
    { at: h(11, 30), id: 'barks1', run: (ctx) => { const [n, t] = POTLUCK_BARKS[ctx.rng.int(0, POTLUCK_BARKS.length - 1)]!; ctx.bark(n, t); } },
    { at: h(12, 30), id: 'oben', run: (ctx) => ctx.announce('"For Oben, first." The first bowl is filled and set at the head of the table. It stays there.', { speaker: 'yew' }) },
    { at: h(13), id: 'judging', run: judging },
    { at: h(14), id: 'book', run: villageBook },
    { at: h(15), id: 'roast', run: (ctx) => { ctx.announce('Chestnuts on the brazier! Children first, then anyone brave.', { speaker: 'berto', sfx: 'bell.hand' }); const [n, t] = ROAST_BARKS[0]!; ctx.bark(n, t); } },
    { at: h(15, 40), id: 'roast_bark', run: (ctx) => { const [n, t] = ROAST_BARKS[ctx.rng.int(1, ROAST_BARKS.length - 1)]!; ctx.bark(n, t); } },
  ],
  talk: TALK,
  activities: [potluck, tableSetting, roast],
  update: (game) => update(game),
  drawWorld: (game) => drawWorld(game),
});
