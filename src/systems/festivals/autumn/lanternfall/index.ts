/**
 * Lanternfall — Autumn 28, 16:00–23:00, Lantern Bridge (story.md §6, §9; lore.md §8.2).
 * lantern_making (paint your lantern with Lune) · ledger_reading (19:00, Oriel; the lanterns lit, the Year-1
 * confession) · lantern_float (20:00, the bell: the river of light) · whose_lantern (guess the painter).
 */
import type { Game } from '@/core/game';
import { ActionError } from '@/core/net';
import type { Json } from '@/core/types';
import { defineActivity, defineFestival, h, type FestivalCtx } from '../../core/types';
import { activeData, local, localMap, placeNear, sfx, stand, standAt, updateSoon } from '../stage';
import { PAPERS, sanitizeDesign, type LanternDesign, type Paper } from './design';
import { LANTERN_ORDER, ledgerLines, ringBeat, whoseReaction, whoseScore, whoseSet, PAINTERS } from './ledger';
import { riverDraw, riverReset, riverUpdate, VENUE, type FloatData } from './river-view';
import { BARKS, TALK } from './talk';
import { LanternEditor, WhoseGame, isPainter, type MakingRun, type WhoseRun } from './ui';

const FID = 'lanternfall';
const BELL = h(20);

function knownPapers(game: Game, player: { inventory: { has(id: string): boolean } }, pid: string): Paper[] {
  const all = game.systems.has('npc') && (() => { try { return game.systems.get('npc').hearts(game.players.get(pid)!, 'lune') >= 4; } catch { return false; } })();
  return PAPERS.filter((p) => p === 'amber' || p === 'white' || all || player.inventory.has(`lantern_paper_${p}`));
}

function litList(game: Game): string[] {
  if (game.systems.has('rites')) { try { const r = game.systems.get('rites'); return LANTERN_ORDER.filter((id) => r.lit(id)); } catch { /* */ } }
  return LANTERN_ORDER.filter((id) => game.flags.has(`rite.${id}`));
}

// ── activities ──────────────────────────────────────────────────────────────────────────────────────────────────

const making = defineActivity<MakingRun>({
  id: 'lantern_making', title: 'Lantern Making', host: 'lune', unranked: true, practice: true, window: [h(16), BELL],
  rules: ['Choose a paper, a frame and an ink.', 'Paint your lantern — one square at a time, or with a stamp.', 'Write what you let go of, and what you hope for.'],
  begin: (ctx, p) => ({ seed: ctx.rng.int(1, 1e9), design: null, known: knownPapers(ctx.game, p, p.id) }),
  input(ctx, player, run, input) {
    const d = sanitizeDesign(((input ?? {}) as { design?: Partial<LanternDesign> }).design, run.known);
    run.design = d;
    updateSoon(ctx, (data) => { const ds = (data.designs ??= {}) as Record<string, Json>; ds[player.id] = d as unknown as Json; });
  },
  isDone: (run) => !!run.design,
  score: () => 0,
  finish(ctx, player) { ctx.reward(player, { friendship: { lune: 40 }, note: 'Lune ties a cord to your lantern. "Carry it down."' }); },
  client: { create: (v) => new LanternEditor(v) },
});

const reading = defineActivity<{ seed: number }>({
  id: 'ledger_reading', title: 'The Ledger', host: 'oriel', unranked: true, practice: true, window: [h(19), h(22, 30)],
  rules: ['Elder Oriel reads the year\'s Ledger aloud on Lantern Bridge.'],
  begin: (ctx) => ({ seed: ctx.rng.int(1, 9) }),
  score: () => 0,
  isDone: () => false,
  client: {
    async run(v) {
      const lines = (activeData(v.game, FID)?.ledger ?? []) as { speaker: string; text: string }[];
      await playLines(v.game, lines.length ? lines : [{ speaker: 'oriel', text: 'The reading is at seven, on the bridge.' }]);
    },
  },
});

const float = defineActivity<{ seed: number; released: boolean }>({
  id: 'lantern_float', title: 'Release Your Lantern', host: 'kesh', unranked: true, practice: true, window: [BELL, h(22, 30)],
  rules: ['Kesh holds the boat steady; set your lantern on the water.'],
  begin: (ctx) => ({ seed: ctx.rng.int(1, 9), released: false }),
  input(ctx, player, run) {
    if (run.released) return;
    run.released = true;
    updateSoon(ctx, (d) => {
      const ds = (d.designs ??= {}) as Record<string, Json>;
      if (!ds[player.id]) ds[player.id] = sanitizeDesign(null) as unknown as Json;
      const rel = (d.released ??= {}) as Record<string, Json>;
      rel[player.id] = (Object.keys(rel).length + 1);
    });
  },
  isDone: (run) => run.released,
  score: () => 0,
  client: { async run(v) { if (!v.run()?.released) await v.send({ release: true }); } },
});

const whose = defineActivity<WhoseRun>({
  id: 'whose_lantern', title: 'Whose Lantern?', host: 'lune', window: [h(20, 30), h(22, 30)], tries: 1,
  rules: ['Three lanterns drift by.', 'Lune, Juno or Wren painted each one. Guess who.'],
  format: (s) => `${s} of 3`,
  rivals: (ctx) => [{ npc: 'dorian', score: ctx.rng.int(0, 1) }, { npc: 'linnet', score: ctx.rng.int(1, 2) }, { npc: 'pim', score: 0 }],
  begin: (ctx) => ({ seed: ctx.rng.int(1, 1e9), guesses: [] }),
  input(ctx, player, run, input) {
    const i = (input ?? {}) as { i?: number; painter?: string };
    if (Number(i.i) !== run.guesses.length || !isPainter(String(i.painter))) throw new ActionError('bad_args');
    const painter = String(i.painter);
    run.guesses.push(painter);
    const truth = whoseSet(run.seed).lanterns[run.guesses.length - 1]!.painter;
    const right = truth === painter;
    if (right) ctx.reward(player, { friendship: { [truth]: 50 }, note: '' });
    ctx.bark(painter, whoseReaction(painter as (typeof PAINTERS)[number], right, `${run.seed}:${run.guesses.length}`));
  },
  isDone: (run) => run.guesses.length >= 3,
  score: (run) => whoseScore(run.seed, run.guesses),
  award(ctx, rows) {
    const w = rows[0];
    if (w?.player && w.score >= 3) ctx.reward(w.id, { items: [{ id: 'painted_lantern_charm' }], friendship: { lune: 80 } });
  },
  client: { create: (v) => new WhoseGame(v) },
});

// ── staging ─────────────────────────────────────────────────────────────────────────────────────────────────────

function setup(ctx: FestivalCtx): void {
  const m = ctx.map;
  const s = m?.spot('bridge.middle');
  const bx = s?.tx ?? 56, by = s?.ty ?? 55;
  // Lune's lantern stall at the north end of the bridge, strings of lanterns along both banks, candles by the steps
  placeNear(ctx, 'struct.stall_lanterns', bx - 5, by - 6, 3);
  ctx.decor.string([bx - 10, by - 6], [bx - 1, by - 6], 'lanterns', { sag: 6 });
  ctx.decor.string([bx + 3, by - 6], [bx + 11, by - 6], 'lanterns', { sag: 6 });
  ctx.decor.string([bx - 1, by - 4], [bx - 1, by + 5], 'lanterns', { sag: 3 });
  ctx.decor.string([bx + 2, by - 4], [bx + 2, by + 5], 'lanterns', { sag: 3 });
  for (const [dx, dy] of [[-3, -4], [3, -4], [-3, 5], [3, 5]] as const) placeNear(ctx, 'lantern.candle_cluster', bx + dx, by + dy, 2);
  // people: Lune at her stall, Oriel and Yew on the bridge, Kesh by the bend, children on the downstream bank
  stand(ctx, 'lune', bx - 4, by - 4, 'down');
  standAt(ctx, 'oriel', 'bridge.middle.2', [bx + 1, by + 2], 'left');
  standAt(ctx, 'yew', 'bridge.middle', [bx, by], 'left');
  standAt(ctx, 'kesh', 'river.bank.2', [bx - 14, by + 4], 'right');
  standAt(ctx, 'juno', 'river.bank', [bx - 8, by - 3], 'down');
  stand(ctx, 'pim', bx - 7, by - 3, 'down');
  standAt(ctx, 'posy', 'river.steps', [bx + 5, by - 4], 'down', 'sit');
  standAt(ctx, 'stellan', 'river.steps.2', [bx + 5, by - 3], 'down', 'sit');
  const rest = ['wren', 'tobin', 'sorrel', 'ilka', 'maribel', 'dorian', 'hale', 'odessa', 'fen', 'berto', 'hollis', 'maren', 'linnet', 'garrick', 'bram', 'nessa', 'anselm', 'thessaly', 'ysolde'];
  rest.forEach((n, k) => {
    const north = k % 2 === 0;
    stand(ctx, n, bx - 10 + Math.floor(k / 2) * 2, north ? by - 4 : by + 5, north ? 'down' : 'up');
  });
  ctx.update((d) => { d.designs = {}; d.released = {}; });
}

function readLedger(ctx: FestivalCtx): void {
  const g = ctx.game;
  const lit = litList(g);
  const confession = g.clock.year === 1 && ctx.allPlayers().some((p) => g.conditions.test({ quest: { id: 'lanternfall_y1', state: 'active' } } as never, p));
  const lines = ledgerLines({
    year: g.clock.year, lit, farmName: '{farm}',
    confession, playStaged: g.flags.has('story.play_staged'), schoolSaved: g.flags.has('story.school.saved'),
  });
  ctx.update((d) => { d.ledger = lines as unknown as Json; });
  ctx.announce('Elder Oriel opens the Ledger.', { speaker: 'oriel', sfx: 'bell.hand' });
}

function bell(ctx: FestivalCtx): void {
  const g = ctx.game;
  const lit = litList(g).length;
  const ring = ringBeat(lit);
  ctx.update((d) => {
    const ds = (d.designs ??= {}) as Record<string, Json>;
    const rel = (d.released ??= {}) as Record<string, Json>;
    for (const p of ctx.players()) {
      if (!ds[p.id]) ds[p.id] = sanitizeDesign(null) as unknown as Json;
      if (!rel[p.id]) rel[p.id] = Object.keys(rel).length + 1;
    }
    d.float = { seed: ctx.rng.int(1, 1e9), lit };
  });
  ctx.announce('The bell! Carry it down.', { speaker: 'lune', sfx: 'bell.shrine', ms: 5000 });
  ctx.bark('posy', ring.line);
}

// ── client ──────────────────────────────────────────────────────────────────────────────────────────────────────

async function playLines(game: Game, lines: { speaker: string; text: string }[]): Promise<void> {
  const ui = game.ui; if (!ui) return;
  let k = 0;
  while (k < lines.length) {
    const sp = lines[k]!.speaker; const pages: string[] = [];
    while (k < lines.length && lines[k]!.speaker === sp) pages.push(lines[k++]!.text);
    const def = game.content.npcs.find(sp); const portrait = `portrait.${sp}`;
    await ui.say({ speaker: def?.name ?? sp, ...(game.sprites?.has(portrait) ? { portrait } : {}), text: pages });
  }
}

let musicGame: Game | null = null;

function update(game: Game, dt: number): void {
  musicGame = game;
  const data = activeData(game, FID);
  if (!data || localMap(game) !== VENUE) return;
  if (data.ledger) {
    const seen = local(game, `lf.ledger.${game.clock.dayIndex}`, () => ({ done: false }));
    if (!seen.done) { seen.done = true; void playLines(game, data.ledger as unknown as { speaker: string; text: string }[]); }
  }
  if (data.float) {
    const f = data.float as { seed: number; lit: number };
    riverUpdate(game, dt, { seed: f.seed, lit: f.lit, designs: (data.designs ?? {}) as unknown as FloatData['designs'], released: (data.released ?? {}) as Record<string, number> } as unknown as Json);
    const bark = local(game, `lf.bark.${game.clock.dayIndex}`, () => ({ t: 0, n: 0 }));
    bark.t += dt;
    if (bark.t > 7 && bark.n < BARKS.length) { bark.t = 0; bark.n++; void sfx; }
  }
}

export default defineFestival({
  id: FID, host: 'lune',
  get music(): string { return musicGame && musicGame.clock.minutes >= h(18, 30) ? 'festival.night' : 'festival'; },
  notice: 'Lanternfall is the day after tomorrow, on Lantern Bridge from four. Come and paint a lantern with Lune; bring nothing but what you mean to let go of. The Ledger is read at seven; the bell rings at eight. — Lune',
  setup,
  teardown: (ctx) => { void ctx; },
  timeline: [
    { at: h(16, 30), id: 'paint', run: (ctx) => ctx.bark('lune', 'Paper\'s here, brushes are here, you are here. Paint!') },
    { at: h(18, 30), id: 'play', run: (ctx) => { if (ctx.game.flags.has('story.play_staged')) { ctx.announce('Berto\'s play, "The Nine Who Stayed", in three acts. Pim does not improvise. Mostly.', { speaker: 'berto', sfx: 'festival.clap', ms: 6000 }); ctx.bark('bram', 'The road comes up from the Ninth Step\'s door…'); } } },
    { at: h(19), id: 'ledger', run: readLedger },
    { at: h(19, 40), id: 'bless', run: (ctx) => ctx.announce('Sister Yew blesses the river. It does not need it. It is polite to ask.', { speaker: 'yew' }) },
    { at: BELL, id: 'bell', run: bell },
    { at: h(20, 30), id: 'kesh', run: (ctx) => ctx.bark('kesh', 'Got one off the reeds. On you go.') },
    { at: h(21), id: 'sing', run: (ctx) => { if (ctx.game.flags.has('story.play_staged')) ctx.bark('bram', '…and the farmer climbs it, as before.'); else ctx.bark('juno', 'Mine\'s the beetle! The BEETLE!'); } },
  ],
  talk: TALK,
  activities: [making, reading, float, whose],
  update,
  drawWorld: (game) => { if (localMap(game) === VENUE) riverDraw(game); },
});

export const _test = { readLedger, bell, setup, knownPapers, riverReset };
