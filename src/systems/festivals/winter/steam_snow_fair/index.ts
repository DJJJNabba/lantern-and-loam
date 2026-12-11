/**
 * Steam & Snow Fair — Winter 12, 10:00–16:00, Steamrest Springs (story.md §6, lore.md §8.2). Cold and brave while
 * the springs are cold; joyful after `rite.hearth` (`steamrest.hot`).
 * snow_sculpture · ice_fishing (holes Kesh cut in the cold pools + Mirror Tarn, through `fishing.startContest`; weigh in
 * with Thessaly) · spring_soak (foot baths: energy, warmth, a chat) · sweet_potato (Hale's hot-iron stall) ·
 * egg_race (three eggs in the pool, pull them on time) · snowball_war (children vs everyone; the children win).
 */
import type { Game } from '@/core/game';
import { ActionError } from '@/core/net';
import type { Json } from '@/core/types';
import { defineActivity, defineFestival, h, type FestivalCtx } from '../../core/types';
import { activeData, localMap, placeNear, stand, standAt, updateSoon } from '../../autumn/stage';
import { replayChestnut } from '../../autumn/harvest_table/chestnut-roast';
import { RoastGame, type RoastRun } from '../../autumn/harvest_table/ui';
import { cardFor, gridFromTaps, judgeSculpture, sculptureRivals, sculptureScore, GW, GH } from './sculpture';
import { SOAK_COLD, SOAK_HOT, TALK } from './talk';
import { SculptureGame, type SculptRun } from './ui';

const FID = 'steam_snow_fair';
const VENUE = 'steamrest';
const FISH_MAPS = ['steamrest', 'mirror_tarn'];
const FISH_FROM = h(11), FISH_TO = h(13);

export const isHot = (game: Game): boolean => game.flags.has('steamrest.hot') || game.flags.has('rite.hearth');

// ── activities ──────────────────────────────────────────────────────────────────────────────────────────────────

const sculpture = defineActivity<SculptRun>({
  id: 'snow_sculpture', title: 'Snow Sculpture', host: 'berto', seconds: 75, tries: 1, practice: true, window: [h(10), h(15, 30)],
  rules: ['Berto draws a Warden card.', 'Stack and shape snow on the plot to match it.', 'Ilka judges the structure, Stellan the likeness.'],
  format: (s) => `${s} pts`,
  rivals: (ctx) => sculptureRivals(ctx.rng.int(1, 1e6)),
  begin: (ctx) => ({ seed: ctx.rng.int(1, 1e9), card: String(ctx.data.card ?? cardFor(ctx.rng.int(0, 1e6))), taps: [] }),
  input(_ctx, _p, run, input) {
    const cell = Number((input as { cell?: number } | null)?.cell);
    if (!Number.isInteger(cell) || cell < 0 || cell >= GW * GH) throw new ActionError('bad_args');
    if (run.taps.length < 400) run.taps.push(cell);
  },
  score: (run) => sculptureScore(gridFromTaps(run.taps), run.card),
  finish(ctx, player, run, score) {
    const j = judgeSculpture(gridFromTaps(run.taps), run.card, `${run.seed}`);
    ctx.bark('ilka', j.ilka);
    ctx.bark('stellan', j.stellan);
    if (score >= 60) ctx.reward(player, { friendship: { ilka: 40, stellan: 40 }, note: `Stellan: "${j.stellan}"` });
  },
  award(ctx, rows) {
    const w = rows[0];
    if (w?.player) ctx.reward(w.id, { items: [{ id: 'snow_warden_figure' }], friendship: { stellan: 80, ilka: 80, berto: 40 }, flags: ['festival.steam_snow_fair.sculpture'] });
  },
  client: { create: (v) => new SculptureGame(v) },
});

interface WeighRun { seed: number; best: number; fish: string; [k: string]: unknown }
const fishing = defineActivity<WeighRun>({
  id: 'ice_fishing', title: 'Ice Fishing — the Scales', host: 'thessaly', practice: true, tries: 1, window: [FISH_FROM, h(15, 30)],
  rules: ['Fish the holes Kesh cut (or Mirror Tarn) from eleven to one.', 'Bring Thessaly your heaviest single fish.', 'She weighs; Odessa writes it down.'],
  format: (s) => (s > 0 ? `${s} cm` : '—'),
  rivals: (ctx) => [{ npc: 'kesh', score: ctx.rng.int(27, 36) }, { npc: 'garrick', score: ctx.rng.int(18, 30) }, { npc: 'anselm', score: ctx.rng.int(14, 24) }],
  begin: (ctx, p) => {
    const best = ((ctx.data.fish ?? {}) as Record<string, { size: number; fish: string }>)[p.id];
    return { seed: ctx.rng.int(1, 9), best: best?.size ?? 0, fish: best?.fish ?? '' };
  },
  isDone: () => true,
  score: (run) => run.best,
  finish(ctx, player, run) {
    const name = run.fish ? ctx.game.content.items.find(run.fish)?.name ?? run.fish : '';
    if (!run.best) { ctx.bark('thessaly', 'Nothing on the scales yet. The holes are by the pools. Off you go.'); return; }
    ctx.bark('thessaly', `${name}, ${run.best} centimetres. Written down. No arguing with what's written down.`);
    if (run.fish === 'frostcrown' && ctx.game.clock.weather === 'snow') updateSoon(ctx, (d) => { d.frostcrown = player.id; });
  },
  award(ctx, rows) {
    const crown = ctx.data.frostcrown as string | undefined;
    const w = crown ? rows.find((r) => r.id === crown) ?? rows[0] : rows[0];
    if (crown) ctx.announce('A Frostcrown, on a snow day. Thessaly says nothing for a full minute.', { speaker: 'thessaly', ms: 6000 });
    if (w?.player) ctx.reward(w.id, { items: [{ id: 'red_cord_knot' }], friendship: { thessaly: 100, kesh: 60 }, flags: ['festival.steam_snow_fair.ice_fishing'] });
  },
  client: {
    async run(v) {
      const ui = v.game.ui; if (!ui) return;
      const r = v.run();
      const def = v.game.content.npcs.find('thessaly');
      const p = 'portrait.thessaly';
      await ui.say({ speaker: def?.name ?? 'Thessaly', ...(v.game.sprites?.has(p) ? { portrait: p } : {}),
        text: [r && r.best ? 'On the scales, then. Let\'s see it.' : 'Holes by the pools, and the tarn\'s frozen thick by the pier. Eleven till one. Heaviest single fish wins. I weigh. I don\'t let relatives win.'] });
    },
  },
});

const soak = defineActivity<{ seed: number; chat: { npc: string; text: string } | null; hot: boolean }>({
  id: 'spring_soak', title: 'Foot Bath', host: 'berto', unranked: true, practice: true, window: [h(10), h(15, 50)],
  rules: ['Sit on the edge, boots off, feet in.', 'Restores energy and warms you through.'],
  begin(ctx, p) {
    const hot = isHot(ctx.game);
    const lines = hot ? SOAK_HOT : SOAK_COLD;
    const npc = ctx.rng.pick(Object.keys(lines).filter((n) => ctx.game.content.npcs.has(n) || !ctx.game.content.npcs.size));
    try { p.restore(hot ? 90 : 45); } catch { /* */ }
    ctx.reward(p, { buff: { stat: 'warmth', amount: hot ? 2 : 1, minutes: 360 }, note: hot ? 'In you go! The steam takes the cold out of your bones.' : 'Berto\'s kettle water. Nearly warm. Brave.' });
    if (npc) ctx.reward(p, { friendship: { [npc]: 30 }, note: '' });
    return { seed: ctx.rng.int(1, 9), chat: npc ? { npc, text: lines[npc]! } : null, hot };
  },
  isDone: () => true,
  score: () => 0,
  client: {
    async run(v) {
      const r = v.run(); const ui = v.game.ui; if (!r || !ui || !r.chat) return;
      const def = v.game.content.npcs.find(r.chat.npc); const p = `portrait.${r.chat.npc}`;
      await ui.say({ speaker: def?.name ?? r.chat.npc, ...(v.game.sprites?.has(p) ? { portrait: p } : {}), text: [r.chat.text] });
    },
  },
});

const potato = defineActivity<{ seed: number }>({
  id: 'sweet_potato', title: 'Hot-Iron Stall', host: 'hale', unranked: true, tries: 1, window: [h(10), h(15, 50)],
  rules: ['Hale roasts sweet potatoes on a hot iron plate. One each.'],
  begin(ctx, p) { ctx.reward(p, { items: [{ id: 'ember_roast_sweet_potato' }], friendship: { hale: 20 } }); ctx.bark('hale', 'Hot as a horseshoe. Don\'t grab it. ...Everybody grabs it.'); return { seed: 1 }; },
  isDone: () => true, score: () => 0,
});

const eggs = defineActivity<RoastRun>({
  id: 'egg_race', title: 'Egg Race', host: 'berto', seconds: 30, tries: 1, practice: true, window: [h(13), h(15, 30)],
  rules: ['Three eggs in a net bag, lowered into the egg pool.', 'Each one wobbles, then it\'s ready: lift it out right then.', 'Three perfect eggs win three Steamrest eggs.'],
  format: (s) => `${s} pts`,
  rivals: (ctx) => [{ npc: 'maribel', score: ctx.rng.int(5, 8) }, { npc: 'pim', score: ctx.rng.int(0, 4) }],
  begin: (ctx) => ({ seed: ctx.rng.int(1, 1e9), pulls: [] }),
  input(_ctx, _p, run, input, elapsed) {
    const i = (input ?? {}) as { i?: number; t?: number };
    const slot = Number(i.i);
    if (!Number.isInteger(slot) || slot < 0 || slot > 2) throw new ActionError('bad_args');
    let t = Number(i.t); if (!Number.isFinite(t) || t > elapsed + 1.5) t = elapsed;
    const last = run.pulls[run.pulls.length - 1]; if (last && t < last.t) t = last.t;
    if (run.pulls.length < 3) run.pulls.push({ i: slot, t });
  },
  isDone: (run, el) => run.pulls.length >= 3 || el >= 30,
  score: (run) => replayChestnut(run.seed, run.pulls, Infinity, 3, 30, false).score,
  finish(ctx, player, run) {
    const st = replayChestnut(run.seed, run.pulls, Infinity, 3, 30, false);
    const n = st.counts.perfect === 3 ? 3 : st.counts.perfect + (st.counts.good > 0 ? 1 : 0);
    if (n > 0) ctx.reward(player, { items: [{ id: 'steamrest_eggs', qty: n }], note: st.counts.perfect === 3 ? 'Three perfect eggs! Berto weeps.' : 'Berto peels your eggs with a flourish.' });
  },
  client: { create: (v) => new RoastGame(v, { slots: 3, seconds: 30, refill: false, sprite: 'ui.festb.egg', noun: 'egg' }) },
});

const snowballs = defineActivity<{ seed: number }>({
  id: 'snowball_war', title: 'Snowball War', host: 'pim', unranked: true, tries: 1, window: [h(14), h(15, 30)],
  rules: ['Schoolchildren against everyone.', 'The children always win.'],
  begin(ctx, p) { ctx.reward(p, { friendship: { pim: 50, juno: 50, linnet: 20 }, note: 'You lose the snowball war, gloriously. Pim is unbearable about it.' }); ctx.bark('pim', 'CHILDREN WIN! AGAIN! FOREVER!'); return { seed: 1 }; },
  isDone: () => true, score: () => 0,
});

// ── staging ─────────────────────────────────────────────────────────────────────────────────────────────────────

function spotOr(ctx: FestivalCtx, name: string, fb: [number, number]): [number, number] {
  const s = ctx.map?.spot(name); return s ? [s.tx, s.ty] : fb;
}

/** Water tiles next to walkable ground near a spot: where Kesh cut the holes. */
export function holeTiles(game: Game, near: [number, number], n: number, map = VENUE): [number, number][] {
  const w = game.world; if (!w?.hasMap(map)) return [];
  const m = w.map(map); const out: [number, number][] = [];
  for (let r = 1; r <= 8 && out.length < n; r++) for (let dy = -r; dy <= r && out.length < n; dy++) for (let dx = -r; dx <= r && out.length < n; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const x = near[0] + dx, y = near[1] + dy;
    if (!m.inBounds(x, y) || !m.isWater(x, y)) continue;
    const shore = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([ax, ay]) => m.inBounds(x + ax!, y + ay!) && !m.isWater(x + ax!, y + ay!));
    if (shore && !out.some(([ox, oy]) => Math.abs(ox - x) + Math.abs(oy - y) < 3)) out.push([x, y]);
  }
  return out;
}

function setup(ctx: FestivalCtx): void {
  const hot = isHot(ctx.game);
  const edge = spotOr(ctx, 'springs.edge', [37, 42]);
  const foot = spotOr(ctx, 'footbath', [15, 41]);
  const inn = spotOr(ctx, 'inn.door', [24, 32]);
  const egg = spotOr(ctx, 'egg_pool', [11, 18]);
  const def = spotOr(ctx, 'default', [30, 33]);
  // dressing: red cloth bunting, ice lanterns (candles), Hale's brazier, the sculpture plot
  ctx.decor.string([inn[0] - 6, inn[1] + 2], [inn[0] + 6, inn[1] + 2], 'bunting');
  ctx.decor.string([edge[0] - 6, edge[1] - 3], [edge[0] + 4, edge[1] - 3], 'lanterns');
  for (const [dx, dy] of [[-4, 2], [4, 2], [-8, 3]] as const) placeNear(ctx, 'lantern.candle_cluster', def[0] + dx, def[1] + dy, 2);
  placeNear(ctx, 'furn.kettle_brazier', def[0] + 6, def[1] + 1, 2);
  // the village: Berto hosts at the inn door, Thessaly at the scales by the pools, Kesh at the holes
  standAt(ctx, 'berto', 'inn.door', inn, 'down');
  stand(ctx, 'thessaly', edge[0] - 2, edge[1] - 1, 'down');
  stand(ctx, 'odessa', edge[0] - 3, edge[1] - 1, 'down');
  stand(ctx, 'kesh', edge[0] + 1, edge[1], 'up', 'hold');
  stand(ctx, 'hale', def[0] + 5, def[1] + 1, 'down');
  stand(ctx, 'ilka', def[0] - 3, def[1] + 2, 'down');
  stand(ctx, 'stellan', def[0] - 2, def[1] + 2, 'down');
  stand(ctx, 'tobin', def[0] - 5, def[1] + 3, 'right');
  standAt(ctx, 'posy', 'footbath', foot, 'up', 'sit');
  standAt(ctx, 'nessa', 'footbath.2', [foot[0] + 1, foot[1]], 'up', 'sit');
  stand(ctx, 'pim', egg[0] + 2, egg[1] + 2, 'up');
  stand(ctx, 'juno', egg[0] + 3, egg[1] + 3, 'up');
  stand(ctx, 'linnet', egg[0] + 5, egg[1] + 2, 'left');
  stand(ctx, 'maren', inn[0] + 3, inn[1] + 1, 'down');
  stand(ctx, 'maribel', def[0] + 2, def[1] - 2, 'down');
  const rest = ['wren', 'sorrel', 'dorian', 'lune', 'oriel', 'fen', 'yew', 'hollis', 'garrick', 'bram', 'anselm', 'ysolde'];
  rest.forEach((n, k) => stand(ctx, n, def[0] - 6 + (k % 6) * 2, def[1] + 4 + Math.floor(k / 6) * 2, k % 2 ? 'up' : 'down'));
  ctx.update((d) => { d.hot = hot; d.card = cardFor(ctx.rng.int(0, 1e6)); d.fish = {}; d.holes = holeTiles(ctx.game, edge, 4) as unknown as Json; });
}

function startFishing(ctx: FestivalCtx): void {
  ctx.announce(isHot(ctx.game) ? 'Fishing in the warm pools — and through the tarn ice for the brave! Two hours. Heaviest fish wins.' : 'Kesh has cut the holes! Fish through the ice, here or on the tarn. Two hours. Heaviest single fish wins.', { speaker: 'thessaly', sfx: 'bell.hand' });
  const g = ctx.game;
  if (g.systems.has('fishing')) {
    try { g.systems.get('fishing').startContest({ minutes: FISH_TO - FISH_FROM, scoring: 'size', maps: FISH_MAPS, id: `snowfair.${g.clock.year}` }); } catch (e) { g.debug.log('festivals', 'contest failed', e); }
  }
}

function init(game: Game): void {
  // The scales: the heaviest single fish per player between 11 and 1 (also counted by the fishing contest).
  game.events.onAuthority('fish:caught', (e) => {
    if (!game.systems.has('festivals')) return;
    const fest = game.systems.get('festivals');
    const a = fest.active();
    if (!a || a.id !== FID) return;
    const m = game.clock.minutes;
    if (m < FISH_FROM || m >= FISH_TO || !FISH_MAPS.includes(e.mapId)) return;
    const ctx = fest.ctx(FID); if (!ctx) return;
    const prev = ((ctx.data.fish ?? {}) as Record<string, { size: number }>)[e.player];
    if (prev && prev.size >= e.size) return;
    ctx.update((d) => { const f = (d.fish ??= {}) as Record<string, Json>; f[e.player] = { size: Math.round(e.size), fish: e.fish }; });
  });
}

function drawWorld(game: Game): void {
  const data = activeData(game, FID); const r = game.renderer;
  if (!data || !r || localMap(game) !== VENUE) return;
  const hot = !!data.hot;
  for (const [x, y] of (data.holes ?? []) as [number, number][]) {
    const px = x * 16 + 8, py = y * 16 + 8;
    if (!hot) r.sprite({ sprite: 'fx.festb.ice_hole', x: px, y: py, layer: 'detail' });
    else r.sprite({ sprite: 'fx.shape.ring', frame: Math.floor(r.time * 4) % 5, x: px, y: py, layer: 'detail', alpha: 0.5, tint: [0.9, 0.95, 1] });
  }
}

export default defineFestival({
  id: FID, host: 'berto', music: 'festival.winter',
  notice: 'The Steam & Snow Fair is the day after tomorrow at Steamrest Springs, from ten. Bring a rod for the ice fishing, warm socks for the foot baths, and courage for the snowball war. Steam and snow! — Berto',
  init,
  setup,
  timeline: [
    { at: h(10), id: 'theme', run: (ctx) => ctx.announce(`Steam and snow! This year's sculpture card: ${String(ctx.data.card ?? 'a Warden')}. Somehow it is always a Warden.`, { speaker: 'berto', sfx: 'festival.cheer', ms: 6000 }) },
    { at: FISH_FROM, id: 'fishing', run: startFishing },
    { at: FISH_TO, id: 'fishing_end', run: (ctx) => ctx.announce('Lines up! The scales are closed. Thessaly is writing. Nobody argue with Odessa.', { speaker: 'thessaly', sfx: 'bell.hand' }) },
    { at: h(13, 10), id: 'eggs', run: (ctx) => ctx.announce('Eggs in the pool! Net bags at the ready!', { speaker: 'berto' }) },
    { at: h(14), id: 'snowballs', run: (ctx) => { ctx.announce('The schoolchildren declare war on everyone.', { speaker: 'linnet' }); ctx.bark('pim', 'CHARGE!'); } },
    { at: h(15), id: 'toast', run: (ctx) => ctx.announce(isHot(ctx.game) ? '"Steam and snow!" — and the springs answer with a great breath of steam.' : '"Steam and snow!" The springs are cold. The cups are warm. That will do, this year.', { speaker: 'berto' }) },
  ],
  talk: TALK,
  activities: [sculpture, fishing, soak, potato, eggs, snowballs],
  drawWorld: (game) => drawWorld(game),
});
