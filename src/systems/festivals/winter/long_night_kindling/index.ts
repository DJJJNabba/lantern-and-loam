/**
 * Long Night Kindling — Winter 28, 17:00–24:00, Kettlewick (story.md §6, §9; lore.md §8.2): the year's end.
 * brazier_lighting (17:00, Yew) · kindling_round (carry the flame along the lamplighter's round with Lune: every
 * post is dark until someone lights it; shelter the flame from gusts; the Kindling Song verse by verse) · names
 * (21:00, Oriel) · reflections (22:00: the year on a scroll; sit beside someone) · fire-side stories.
 */
import type { Game } from '@/core/game';
import { ActionError } from '@/core/net';
import type { Json } from '@/core/types';
import type { IMap } from '@/core/world';
import { defineActivity, defineFestival, h, type FestivalCtx } from '../../core/types';
import { ALL_NPCS, activeData, local, localMap, npcName, placeNear, sfx, stand, standAt, updateSoon } from '../../autumn/stage';
import { LANTERN_NAMES, LANTERN_ORDER } from '../../autumn/lanternfall/ledger';
import { createFlame, songVerses, stepFlame, verseFor, windAt, KINDLE_RANGE, RELIGHT_RANGE, type Flame } from './kindle';
import { gladLine, playerAnswers, type YearStats } from './reflections';
import { FIRESIDE, TALK, namesLines } from './talk';
import { ReflectionsScroll, drawFlameHud, type ReflectRun } from './ui';

const FID = 'long_night_kindling';
const VENUE = 'kettlewick';
const ROUND = 'kindling_round';
const MAX_POSTS = 30;

interface Post { uid: number; tx: number; ty: number }

/** Lantern posts on the venue in lamplighter's-round order: from the shrine gate down the steps, through the
 * village by nearest neighbour, ending at the Switchback head post. Pure given the map. */
export function roundPosts(game: Game, m: IMap, start: [number, number], end: [number, number]): Post[] {
  const objs = m.objectsOf('light').filter((o) => /lantern|lamp|post/.test(o.type) && !/hanging|wall|table|floor|candle|paper|scroll/.test(o.type));
  const all: Post[] = objs.map((o) => ({ uid: o.uid, tx: o.tx, ty: o.ty }));
  if (!all.length) return [];
  const d2 = (a: Post | [number, number], b: Post) => { const ax = Array.isArray(a) ? a[0] : a.tx, ay = Array.isArray(a) ? a[1] : a.ty; return (ax - b.tx) ** 2 + (ay - b.ty) ** 2; };
  let last = all.reduce((b, p) => (d2(end, p) < d2(end, b) ? p : b), all[0]!);
  const rest = all.filter((p) => p !== last);
  const out: Post[] = [];
  let cur: Post | [number, number] = start;
  while (rest.length && out.length < MAX_POSTS - 1) {
    let k = 0;
    for (let i = 1; i < rest.length; i++) if (d2(cur, rest[i]!) < d2(cur, rest[k]!)) k = i;
    cur = rest.splice(k, 1)[0]!;
    out.push(cur);
  }
  out.push(last);
  void game; last = out[out.length - 1]!;
  return out;
}

function litList(game: Game): string[] {
  if (game.systems.has('rites')) { try { const r = game.systems.get('rites'); return LANTERN_ORDER.filter((id) => r.lit(id)); } catch { /* */ } }
  return LANTERN_ORDER.filter((id) => game.flags.has(`rite.${id}`));
}

/** (authority) The player's year, gathered from the stores other systems keep. Missing systems = zeros. */
export function yearStats(game: Game, pid: string): YearStats {
  const p = game.players.get(pid);
  const s: YearStats = { year: game.clock.year, farmName: '{farm}', shippedTotal: 0, cropsShipped: 0, fishCaught: 0, fishKinds: 0, dishesCooked: 0, friends: 0, lanternsLit: 0, lanternNames: [], deepestFloor: 0 };
  try {
    if (game.systems.has('day')) {
      const l = game.systems.get('day').ledger() as unknown as { total?: number; lifetime?: Record<string, { qty: number }> };
      s.shippedTotal = Math.round(l.total ?? 0);
      let top = '', topQ = 0;
      for (const [id, v] of Object.entries(l.lifetime ?? {})) {
        const cat = game.content.items.find(id)?.category;
        if (cat === 'crop' || cat === 'tea' || cat === 'flower') { s.cropsShipped += v.qty; if (v.qty > topQ) { topQ = v.qty; top = id; } }
      }
      if (top) s.topCrop = game.content.items.find(top)?.name;
    }
  } catch { /* */ }
  try {
    if (game.systems.has('fishing') && p) {
      const r = game.systems.get('fishing').records(p) as unknown as { caught?: Record<string, number>; best?: Record<string, number> } | null;
      const caught = r?.caught ?? {};
      s.fishKinds = Object.keys(caught).length;
      s.fishCaught = Object.values(caught).reduce((a, b) => a + (Number(b) || 0), 0);
      let bf = '', bs = 0;
      for (const [id, cm] of Object.entries(r?.best ?? {})) if (cm > bs) { bs = cm; bf = id; }
      if (bf) s.bestFish = `${game.content.items.find(bf)?.name ?? bf}, ${Math.round(bs)} cm`;
    }
  } catch { /* */ }
  try {
    if (game.systems.has('npc') && p) {
      const npc = game.systems.get('npc');
      let best = '', bh = 0;
      for (const id of ALL_NPCS) { const hh = npc.hearts(p, id); if (hh >= 2) s.friends++; if (hh > bh) { bh = hh; best = id; } }
      if (best && bh >= 1) s.closest = npcName(game, best).split(' ')[0];
    }
  } catch { /* */ }
  const stats = p?.stats ?? {};
  s.dishesCooked = Number(stats.dishes_cooked ?? stats.cooked ?? 0) || 0;
  s.deepestFloor = Number(stats.deepest_floor ?? stats.deepest ?? 0) || 0;
  const lit = litList(game);
  s.lanternsLit = lit.length;
  s.lanternNames = lit.map((id) => LANTERN_NAMES[id]!.lantern);
  return s;
}

// ── activities ──────────────────────────────────────────────────────────────────────────────────────────────────

interface RoundRun { seed: number; lit: number[]; gutters: number; [k: string]: unknown }

function lightPost(ctx: FestivalCtx, uid: number, by: string | null): boolean {
  const posts = (ctx.data.posts ?? []) as unknown as Post[];
  const lit = (ctx.data.lit ?? []) as number[];
  if (!posts.some((p) => p.uid === uid) || lit.includes(uid)) return false;
  const m = ctx.map; if (m?.object(uid)) m.patchObject(uid, { on: true });
  const finished = lit.length + 1 >= posts.length && !ctx.data.done;
  updateSoon(ctx, (d) => {
    const l = (d.lit ??= []) as number[];
    if (!l.includes(uid)) l.push(uid);
    if (by) { const who = (d.litBy ??= {}) as Record<string, Json>; who[String(uid)] = by; }
    if (finished) d.done = true;
  });
  if (finished) {
    ctx.announce('The last lantern, at the head of the Switchback. Everyone, together: "Light kept."', { speaker: 'lune', sfx: 'rite.bell', ms: 7000 });
    for (const p of ctx.allPlayers()) ctx.reward(p, { friendship: { lune: 60, yew: 40 }, flags: ['festival.long_night.kept'], note: 'Light kept.' });
  }
  return true;
}

const round = defineActivity<RoundRun>({
  id: ROUND, title: 'The Kindling Round', host: 'lune', unranked: true, practice: true, window: [h(17, 20), h(23, 30)],
  rules: ['Take a flame from Yew\'s brazier and light the lantern posts along Lune\'s round.', 'Any lit lantern tops your flame up.', 'When the chimes ring, a gust is coming: stand still and shelter it.'],
  begin: (ctx) => ({ seed: ctx.rng.int(1, 1e9), lit: [], gutters: 0 }),
  input(ctx, player, run, input) {
    const i = (input ?? {}) as { post?: number; gutter?: boolean; stop?: boolean };
    if (i.gutter) { run.gutters++; return; }
    if (i.stop) { run.stopped = true; return; }
    const uid = Number(i.post);
    const post = ((ctx.data.posts ?? []) as unknown as Post[]).find((p) => p.uid === uid);
    if (!post) throw new ActionError('bad_args');
    const e = player.entity;
    if (e && Math.hypot(e.x - (post.tx * 16 + 8), e.y - (post.ty * 16 + 12)) > 52) throw new ActionError('Too far to reach the wick.', 'reach');
    if (lightPost(ctx, uid, player.id)) run.lit.push(uid);
  },
  isDone: (run) => !!run.stopped,
  score: (run) => run.lit.length,
  finish(ctx, player, run) {
    if (run.lit.length >= 5) ctx.reward(player, { items: ctx.game.clock.year === 1 || !player.inventory.has('kindling_taper') ? [{ id: 'kindling_taper' }] : [], friendship: { lune: 40 + run.lit.length * 4 }, note: `You lit ${run.lit.length} lanterns on the round.` });
  },
  client: {
    async run(v) {
      const st = local(v.game, `lnk.carry.${v.game.clock.dayIndex}`, () => ({ flame: null as Flame | null, resolve: null as null | (() => void) }));
      const r = v.run();
      st.flame = createFlame(r?.seed ?? 1);
      sfx(v.game, 'campfire.light');
      v.game.ui?.toast('You take a flame from the brazier. Light the dark posts along Lune\'s round.', { kind: 'info', icon: 'ui.icon.lantern' });
      await new Promise<void>((res) => { st.resolve = res; });
    },
  },
});

const names = defineActivity<{ seed: number; said: string }>({
  id: 'names', title: 'The Names', host: 'oriel', unranked: true, tries: 1, window: [h(21), h(22, 30)],
  rules: ['Oriel speaks the names of the year\'s dead.', 'Anyone may say a name.'],
  begin: (ctx) => ({ seed: ctx.rng.int(1, 9), said: '' }),
  input(ctx, player, run, input) {
    const said = String((input as { said?: string } | null)?.said ?? '').slice(0, 40);
    run.said = said || 'listened';
    if (said) ctx.reward(player, { friendship: { oriel: 40, posy: 40, yew: 30 }, note: '' });
  },
  isDone: (run) => !!run.said,
  score: () => 0,
  client: {
    async run(v) {
      const ui = v.game.ui; if (!ui) return;
      const pick = await ui.ask('Say a name?', ['Ottilie Lark', 'I\'ll say the name.', 'Just listen']);
      const said = pick === 0 ? 'Ottilie Lark' : pick === 1 ? 'a name of my own' : '';
      await v.send({ said });
      if (said) await ui.say({ text: [pick === 0 ? 'You say her name. Posy\'s hand finds yours.' : 'You say a name of your own, quietly. Oriel repeats it, so the mountain hears.'] });
    },
  },
});

const reflections = defineActivity<ReflectRun>({
  id: 'reflections', title: 'Reflections', host: 'posy', unranked: true, tries: 1, window: [h(22), h(23, 55)],
  rules: ['The year, on a scroll.', 'Sit beside someone. Say one thing you are glad of.'],
  begin(ctx, p) {
    const stats = yearStats(ctx.game, p.id);
    const npc = ctx.game.systems.has('npc') ? ctx.game.systems.get('npc') : null;
    const met = ALL_NPCS.filter((n) => ctx.game.content.npcs.has(n) && n !== 'sable' && (!npc || (() => { try { return npc.status(p, n) !== 'stranger'; } catch { return true; } })()));
    // the partner (then anyone being courted) always gets the seat beside you; then highest bonds
    const bonus = (n: string): number => { try { const st = npc?.status(p, n); return st === 'partner' ? 40 : st === 'courting' ? 20 : 0; } catch { return 0; } };
    const ranked = met.map((n) => ({ n, hh: npc ? (() => { try { return npc.hearts(p, n) + bonus(n); } catch { return 0; } })() : 0 })).sort((a, b) => b.hh - a.hh || (a.n < b.n ? -1 : 1));
    const picks = (ranked.length ? ranked : [{ n: 'posy', hh: 0 }]).slice(0, 4).map((x) => x.n);
    if (!picks.includes('posy') && ctx.game.content.npcs.has('posy')) picks[picks.length > 3 ? 3 : picks.length] = 'posy';
    const neighbours = picks.map((n) => ({ npc: n, name: npcName(ctx.game, n).split(' ')[0]!, line: gladLine(n, (f) => ctx.game.flags.has(f), `${ctx.game.clock.year}`) }));
    return { seed: ctx.rng.int(1, 9), stats, neighbours, sat: null, answer: -1 };
  },
  input(ctx, player, run, input) {
    const i = (input ?? {}) as { npc?: string; answer?: number };
    const nb = run.neighbours.find((n) => n.npc === i.npc);
    const ans = Number(i.answer);
    if (!nb || !Number.isInteger(ans) || ans < 0 || ans >= playerAnswers(run.stats).length) throw new ActionError('bad_args');
    run.sat = nb.npc; run.answer = ans;
    ctx.reward(player, { friendship: { [nb.npc]: 80 }, flags: [`festival.long_night.reflected`], note: '' });
  },
  isDone: (run) => !!run.sat,
  score: () => 0,
  client: { create: (v) => new ReflectionsScroll(v) },
});

// ── staging ─────────────────────────────────────────────────────────────────────────────────────────────────────

const BRAZIER: [number, number] = [58, 4];

function setup(ctx: FestivalCtx): void {
  const m = ctx.map; if (!m) return;
  const start = (() => { const s = m.spot('from.shrine_ruins'); return s ? [s.tx, s.ty] as [number, number] : [56, 2] as [number, number]; })();
  const end = (() => { const s = m.spot('from.terrace_road'); return s ? [s.tx, s.ty - 2] as [number, number] : [41, 79] as [number, number]; })();
  const posts = roundPosts(ctx.game, m, start, end);
  for (const p of posts) if (m.object(p.uid)) m.patchObject(p.uid, { on: false });
  ctx.update((d) => { d.posts = posts as unknown as Json; d.lit = []; d.done = false; d.brazier = false; d.at = BRAZIER as unknown as Json; });
  // evergreen boughs and nine-dot cut-outs: bunting across the square; candles at the Ring
  ctx.decor.string([44, 35], [66, 35], 'leaves');
  const ring = m.spot('ninefold_ring');
  if (ring) for (const [dx, dy] of [[-2, 1], [2, 1]] as const) placeNear(ctx, 'lantern.candle_cluster', ring.tx + dx, ring.ty + dy, 2);
  // the village
  stand(ctx, 'yew', BRAZIER[0] - 1, BRAZIER[1] + 1, 'right');
  stand(ctx, 'lune', BRAZIER[0] - 2, BRAZIER[1] + 2, 'down');
  if (ring) stand(ctx, 'posy', ring.tx, ring.ty + 1, 'up', 'sit'); else standAt(ctx, 'posy', 'square.bench.1', [56, 44], 'down', 'sit');
  standAt(ctx, 'oriel', 'square.crane', [56, 42], 'down');
  standAt(ctx, 'stellan', 'square.bench.1', [55, 44], 'down', 'sit');
  standAt(ctx, 'maribel', 'square.noodle_stall', [49, 43], 'down');
  const along = ['wren', 'tobin', 'sorrel', 'ilka', 'kesh', 'dorian', 'hale', 'odessa', 'pim', 'juno', 'berto', 'hollis', 'maren', 'linnet', 'garrick', 'bram', 'nessa', 'anselm', 'thessaly', 'ysolde'];
  along.forEach((n, k) => stand(ctx, n, 46 + (k % 10) * 2, 45 + Math.floor(k / 10) * 3, k % 2 ? 'up' : 'down'));
  // Fen leaves before the end, always (crowd releases him at 22:00 via the timeline)
  stand(ctx, 'fen', 63, 47, 'left');
  // Lune walks her round: one post every ten minutes from 17:30 (the tick lights them if nobody else has)
  const stops = posts.map((p, k) => {
    const name = `festb.${FID}.post.${k}`;
    const free = ctx.decor.free(p.tx, p.ty + 1, 2) ?? { tx: p.tx, ty: p.ty + 1 };
    ctx.decor.spot(name, free.tx, free.ty, 'up');
    return { time: h(17, 30) + k * 10, map: VENUE, spot: name, facing: 'up' as const };
  });
  if (stops.length) ctx.crowd.plan('lune', [{ time: Math.max(h(16), ctx.game.clock.minutes), map: VENUE, spot: `festb.${FID}.lune`, facing: 'down' }, ...stops]);
}

function teardown(ctx: FestivalCtx): void {
  const m = ctx.map; if (!m) return;
  for (const p of (ctx.data.posts ?? []) as unknown as Post[]) if (m.object(p.uid)) m.patchObject(p.uid, { on: undefined });
}

function tick(ctx: FestivalCtx, minutes: number): void {
  if (minutes < h(17, 30) || !ctx.data.brazier || ctx.data.done) return;
  const posts = (ctx.data.posts ?? []) as unknown as Post[];
  const lit = (ctx.data.lit ?? []) as number[];
  const next = posts.find((p) => !lit.includes(p.uid));
  if (next) lightPost(ctx, next.uid, 'lune');
}

// ── client ──────────────────────────────────────────────────────────────────────────────────────────────────────

interface CarryLocal { flame: Flame | null; resolve: null | (() => void) }
interface ViewLocal { verse: number; verseAge: number; verseLines: string[]; lastX: number; lastY: number; sent: Set<number>; gustSfx: number; song: { verses: string[][]; chorus: string[] } | null; hud: boolean }

function view(game: Game): ViewLocal {
  return local(game, `lnk.view.${game.clock.dayIndex}`, () => ({ verse: -1, verseAge: 99, verseLines: [], lastX: NaN, lastY: NaN, sent: new Set<number>(), gustSfx: -1, song: null, hud: false }));
}

function init(game: Game): void {
  const ui = game.ui; if (!ui) return;
  ui.hud.add({
    id: 'festb.kindling', order: 31,
    visible: () => !!activeData(game, FID) && localMap(game) === VENUE,
    draw(f) {
      const data = activeData(game, FID); if (!data) return;
      const c = local<CarryLocal>(game, `lnk.carry.${game.clock.dayIndex}`, () => ({ flame: null, resolve: null }));
      const v = view(game);
      const posts = (data.posts ?? []) as unknown as Post[];
      const lit = (data.lit ?? []) as number[];
      const verse = v.verseAge < 7 ? { lines: v.verseLines, age: v.verseAge } : null;
      if (c.flame) drawFlameHud(f, { flame: c.flame.flame, wind: windAt(c.flame), lit: lit.length, total: posts.length, gutters: c.flame.gutters, t: game.now }, verse);
      else if (verse) drawFlameHud(f, { flame: 0, wind: 'calm', lit: lit.length, total: posts.length, gutters: 0, t: game.now }, verse);
    },
  });
}

function update(game: Game, dt: number): void {
  const data = activeData(game, FID);
  if (!data || localMap(game) !== VENUE) return;
  const v = view(game);
  if (!v.song) {
    const lore = game.content.lore?.find?.('song_kindling_song') as { text?: string } | undefined;
    v.song = songVerses(lore?.text ?? '');
  }
  // the Kindling Song, verse by verse as the posts catch
  const posts = (data.posts ?? []) as unknown as Post[];
  const lit = (data.lit ?? []) as number[];
  v.verseAge += dt;
  const vi = data.done ? 9 : verseFor(lit.length, posts.length);
  if (vi > v.verse) {
    v.verse = vi; v.verseAge = 0;
    v.verseLines = vi >= 9 ? v.song.chorus : (v.song.verses[vi] ?? []);
    sfx(game, vi >= 9 ? 'rite.bloom' : 'lantern.ignite');
  }
  // names at nine: play Oriel's lines once
  if (data.names) {
    const seen = local(game, `lnk.names.${game.clock.dayIndex}`, () => ({ done: false }));
    if (!seen.done) { seen.done = true; void playLines(game, data.names as unknown as { speaker: string; text: string }[]); }
  }
  // the carried flame
  const c = local<CarryLocal>(game, `lnk.carry.${game.clock.dayIndex}`, () => ({ flame: null, resolve: null }));
  if (!c.flame) return;
  const fest = game.systems.has('festivals') ? game.systems.get('festivals') : null;
  const meta = fest?.active()?.runs?.[ROUND]?.[game.player.id];
  if (!meta || meta.done || data.done) { c.flame = null; c.resolve?.(); c.resolve = null; return; }
  const e = game.player.entity; if (!e) return;
  const moving = Number.isFinite(v.lastX) && Math.hypot(e.x - v.lastX, e.y - v.lastY) > 0.2;
  v.lastX = e.x; v.lastY = e.y;
  const at = (data.at ?? BRAZIER) as [number, number];
  let nearLit = !!data.brazier && Math.hypot(e.x - (at[0] * 16 + 8), e.y - (at[1] * 16 + 12)) < RELIGHT_RANGE + 8;
  for (const p of posts) {
    const dx = e.x - (p.tx * 16 + 8), dy = e.y - (p.ty * 16 + 12);
    const d = Math.hypot(dx, dy);
    if (lit.includes(p.uid)) { if (d < RELIGHT_RANGE) nearLit = true; continue; }
    if (d < KINDLE_RANGE + 6 && c.flame.flame > 0 && !v.sent.has(p.uid)) {
      v.sent.add(p.uid);
      c.flame.flame = 1; c.flame.lit++;
      sfx(game, 'lantern.ignite', { x: p.tx * 16 + 8, y: p.ty * 16, mapId: VENUE });
      void game.net.call?.('festivals.input', { activity: ROUND, input: { post: p.uid }, t: 0 })?.catch(() => { v.sent.delete(p.uid); });
    }
  }
  const w = windAt(c.flame);
  if (w === 'warn' && v.gustSfx !== Math.floor(c.flame.t / 10)) { v.gustSfx = Math.floor(c.flame.t / 10); sfx(game, 'chime.gust'); }
  if (w === 'gust' && Math.random() < dt * 6) game.fx?.emit('snow_flecks', e.x, e.y - 20, { local: true });
  const ev = stepFlame(c.flame, dt, moving, nearLit);
  if (ev === 'guttered') { sfx(game, 'lantern.out'); game.ui?.toast('Your flame gutters out. Relight it at any lit lantern.', { kind: 'bad', icon: 'ui.icon.lantern' }); }
  if (ev === 'relit') sfx(game, 'campfire.light');
}

async function playLines(game: Game, lines: { speaker: string; text: string }[]): Promise<void> {
  const ui = game.ui; if (!ui) return;
  for (const l of lines) {
    const def = game.content.npcs.find(l.speaker); const portrait = `portrait.${l.speaker}`;
    await ui.say({ speaker: def?.name ?? l.speaker, ...(game.sprites?.has(portrait) ? { portrait } : {}), text: [l.text] });
  }
}

function drawWorld(game: Game): void {
  const data = activeData(game, FID); const r = game.renderer;
  if (!data || !r || localMap(game) !== VENUE) return;
  const at = (data.at ?? BRAZIER) as [number, number];
  const bx = at[0] * 16 + 8, by = at[1] * 16 + 14;
  const lit = !!data.brazier;
  r.sprite({ sprite: 'fx.festb.brazier', frame: lit ? 1 : 0, x: bx, y: by, shadow: 'blob' });
  if (lit) {
    r.sprite({ sprite: 'fx.shape.ball', x: bx, y: by - 18, layer: 'glow', scaleX: 2.2, scaleY: 2.2, alpha: 0.5 + 0.1 * Math.sin(r.time * 7), tint: [1, 0.6, 0.25], lit: false });
    r.light({ x: bx, y: by - 16, radius: 80, color: [1, 0.62, 0.3], intensity: 1, flicker: 0.6 });
  }
  // flames carried by every player on the round (local one uses its live flame)
  const fest = game.systems.has('festivals') ? game.systems.get('festivals') : null;
  const runs = fest?.active()?.runs?.[ROUND] ?? {};
  const c = local<CarryLocal>(game, `lnk.carry.${game.clock.dayIndex}`, () => ({ flame: null, resolve: null }));
  for (const p of game.players.onMap(VENUE)) {
    const m = runs[p.id];
    if (!m || m.done) continue;
    const f = p.isLocal ? (c.flame?.flame ?? 1) : 1;
    if (f <= 0) continue;
    const e = p.entity; if (!e) continue;
    const fx = e.x + 6, fy = e.y - 22;
    r.sprite({ sprite: 'fx.shape.ball', x: fx, y: fy, layer: 'glow', scaleX: 0.6 + f * 0.5, scaleY: 0.8 + f * 0.6, alpha: 0.8, tint: [1, 0.75, 0.35], lit: false });
    r.light({ x: fx, y: fy, radius: 30 + 26 * f, color: [1, 0.66, 0.32], intensity: 0.9, flicker: 0.7 });
  }
  // a faint shimmer over the dark posts near the local carrier
  if (c.flame) {
    const e = game.player.entity;
    const litL = (data.lit ?? []) as number[];
    for (const p of (data.posts ?? []) as unknown as Post[]) {
      if (litL.includes(p.uid) || !e || Math.hypot(e.x - p.tx * 16, e.y - p.ty * 16) > 110) continue;
      r.sprite({ sprite: 'fx.shape.ring', frame: Math.floor(r.time * 3) % 5, x: p.tx * 16 + 8, y: p.ty * 16 + 14, layer: 'detail', alpha: 0.35, tint: [1, 0.8, 0.5], lit: false });
    }
  }
}

export default defineFestival({
  id: FID, host: 'yew', music: 'festival.winter',
  notice: 'The Long Night is the day after tomorrow. At five Sister Yew lights the brazier at the top of the Hundred Steps; we carry the flame down and light every lamp we own. Bring nothing. Stay to the end. Nine for the nine. — Oriel',
  init,
  setup,
  teardown,
  tick,
  timeline: [
    { at: h(17), id: 'brazier', run: (ctx) => { ctx.update((d) => { d.brazier = true; }); ctx.announce('Sister Yew lights the Kindling Brazier. Every lantern in the village is dark. Take a flame from Lune.', { speaker: 'yew', sfx: 'campfire.light', ms: 6500 }); } },
    { at: h(21), id: 'names', run: (ctx) => { ctx.update((d) => { d.names = namesLines(ctx.game.clock.year) as unknown as Json; }); ctx.announce('The names.', { speaker: 'oriel' }); } },
    { at: h(22), id: 'reflect', run: (ctx) => { ctx.announce('Reflections. Sit beside someone. Children fall asleep in laps.', { speaker: 'posy' }); ctx.crowd.release('fen'); } },
    ...FIRESIDE.map((s, k) => ({ at: h(s.at[0], s.at[1]), id: `fire${k}`, run: (ctx: FestivalCtx) => ctx.announce(s.text, { speaker: s.npc, ms: 6000 }) })),
    { at: h(23, 50), id: 'turn', run: (ctx) => ctx.announce(ctx.game.clock.year === 1 ? 'The year turns. Spring waits at the bottom of the Switchback — your second on the mountain.' : 'The year turns. Light kept, for another one.', { ms: 7000 }) },
  ],
  talk: TALK,
  activities: [round, names, reflections],
  update,
  drawWorld: (game) => drawWorld(game),
});
