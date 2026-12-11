/**
 * Firefly Vigil — summer 27, 20:00–24:00, the Kettle at night (story.md §6, lore.md §8.2).
 * 20:00 every lantern hooded in indigo · the vigil walk along the river (your closest villager asks to walk with you) ·
 * the count, said at midnight on Oldbridge · names said by Sister Yew at the bridge, or a wish-lantern let go.
 */
import type { Game } from '@/core/game';
import { ActionError } from '@/core/net';
import type { IPlayer } from '@/core/player';
import { gather, giveKeepsake, placeFixtures, type Places } from '../../core/helpers';
import { rand } from '../../core/rand';
import { defineActivity, defineFestival, h, type FestivalCtx } from '../../core/types';
import { CountGame } from './games';
import { ENOUGH, MOMENTS, countRivals, countScore, trueCount, type CountRun } from './logic';
import { walkLines, walkScene } from './scenes';
import { VIGIL_TALK } from './talk';
import { isRoundLamp } from '@/systems/living/lamps';
import { drawVigil, resetVigil, updateVigil, type WishLantern } from './world';

const ROMANCE = ['wren', 'tobin', 'sorrel', 'ilka', 'kesh', 'maribel', 'dorian', 'lune'];

const count = defineActivity<CountRun>({
  id: 'firefly_count', title: 'Firefly Count', host: 'linnet', lowerWins: true, window: [h(20), h(23, 30)],
  rules: ['Five quiet moments by the river. Count the fireflies, not the blinks.', 'At midnight everyone says a number; closest to Linnet\'s wins luck for a week.', '"Enough" is always an allowed answer.'],
  format: (s) => (s >= ENOUGH ? 'Enough' : s >= ENOUGH - 1 ? 'four hundred and nine' : s === 0 ? 'exactly right' : `off by ${s}`),
  rivals: (ctx) => countRivals(rand(ctx.rng.int(1, 1e9))),
  begin: (ctx) => ({ seed: ctx.rng.int(1, 2 ** 30), guesses: [], enough: false }),
  input(_ctx, _p, run, input) {
    const a = input as { guess?: number; enough?: boolean };
    if (run.enough || run.guesses.length >= MOMENTS) return;
    if (a?.enough) { run.enough = true; return; }
    const g = Math.round(Number(a?.guess));
    if (!Number.isFinite(g) || g < 0 || g > 40) throw new ActionError('Say a number.', 'bad_args');
    run.guesses.push(g);
  },
  isDone: (run) => run.enough || run.guesses.length >= MOMENTS,
  score: (run) => countScore(run),
  finish(ctx, player, run, score) {
    ctx.reward(player, { friendship: { linnet: 30 } });
    if (score >= ENOUGH) ctx.bark('linnet', '"Enough." That\'s a perfectly good number tonight.');
    else ctx.bark('linnet', `I'll keep that. Tell me again at midnight.`);
    void run; void trueCount;
  },
  award(ctx, rows) {
    const w = rows[0];
    if (!w || w.score >= ENOUGH) return;
    ctx.announce(`Closest to the true count: ${w.name}. Lucky for a week.`, { speaker: 'linnet', ms: 5000 });
    if (w.player) {
      ctx.reward(w.id, { buff: { stat: 'luck', amount: 1, minutes: 7 * 1200 }, friendship: { linnet: 60 }, note: 'Closest count. Lucky for a week.' });
      giveKeepsake(ctx, w.id, 'firefly_jar', { id: 'firefly_parcels', qty: 2 });
    }
  },
  client: { create: (v) => new CountGame(v) },
});

/** Highest bond first; courting/partner beats everything. Ties by id for determinism. */
function companionFor(ctx: FestivalCtx, player: IPlayer): { npc: string; close: boolean } {
  if (!ctx.game.systems.has('npc')) return { npc: 'linnet', close: false };
  const npc = ctx.game.systems.get('npc');
  let best = 'linnet', bestScore = -1;
  for (const d of ctx.game.content.npcs.all()) {
    if (d.id === 'sable') continue;
    const st = npc.status(player, d.id);
    const sc = npc.hearts(player, d.id) + (st === 'partner' ? 40 : st === 'courting' ? 20 : 0);
    if (sc > bestScore || (sc === bestScore && d.id < best)) { best = d.id; bestScore = sc; }
  }
  const st = npc.status(player, best);
  return { npc: best, close: st === 'courting' || st === 'partner' || npc.hearts(player, best) >= 6 };
}

const walk = defineActivity<{ npc: string; close: boolean; walked: boolean }>({
  id: 'vigil_walk', title: 'Vigil Walk', host: 'lune', unranked: true, window: [h(20), h(23, 30)],
  rules: ['Walk soft along the Kettle with the one you are closest to.', 'They walk at your pace, and say one thing at the halfway lamp.'],
  begin(ctx, player) {
    const prev = (ctx.data.walked as Record<string, boolean> | undefined)?.[player.id];
    if (prev) throw new ActionError('You have walked the Kettle tonight. Walk soft.');
    return { ...companionFor(ctx, player), walked: false };
  },
  input(ctx, player, run) {
    if (run.walked) return;
    run.walked = true;
    ctx.update((d) => { ((d.walked ??= {}) as Record<string, boolean>)[player.id] = true; });
    ctx.reward(player, { friendship: { [run.npc]: run.close ? 120 : 80 }, note: `You walked the Kettle with ${ctx.game.content.npcs.find(run.npc)?.name.split(' ')[0] ?? run.npc}.` });
  },
  isDone: (run) => run.walked,
  score: () => 0,
  client: {
    async run(v) {
      const r = v.run();
      if (!r) return;
      const def = v.game.content.npcs.find(r.npc);
      const pages = walkLines(r.npc, def?.age ?? 'adult', r.close);
      const name = def?.name.split(' ')[0] ?? r.npc;
      const ok = await v.game.ui.ask(`${name} touches your sleeve. "Walk with me?"`, ['Walk soft', 'Not tonight']);
      if (ok !== 0) return;
      if (v.game.systems.has('cutscenes')) {
        try { await v.game.systems.get('cutscenes').play(walkScene(r.npc, pages, r.close)); }
        catch { await v.game.ui.say({ speaker: def?.name ?? r.npc, portrait: `portrait.${r.npc}`, text: pages }); }
      } else await v.game.ui.say({ speaker: def?.name ?? r.npc, portrait: `portrait.${r.npc}`, text: pages });
      await v.send({ walked: true });
    },
  },
});

const names = defineActivity<{ pick: number }>({
  id: 'name_saying', title: 'Names and Wishes', host: 'yew', unranked: true, practice: true, window: [h(20), h(24)],
  rules: ['Sister Yew says names at the bridge for anyone who asks.', 'Or let a wish-lantern go, up past the fireflies.'],
  begin: () => ({ pick: -1 }),
  input(ctx, player, run, input) {
    if (run.pick >= 0) return;
    run.pick = Math.max(0, Math.min(3, Math.round(Number((input as { pick?: number })?.pick) || 0)));
    if (run.pick === 2) {
      let x = 0, y = 0;
      try { x = player.entity.x; y = player.entity.y; } catch { /* */ }
      ctx.update((d) => { const list = ((d.lanterns ??= []) as unknown as WishLantern[]); list.push({ id: `${player.id}:${list.length}`, x, y, by: player.id }); });
      try { ctx.game.audio?.sfx('lantern.float', { x, y, mapId: player.mapId }); } catch { /* */ }
      ctx.reward(player, { friendship: { yew: 30 }, buff: { stat: 'luck', amount: 1, minutes: 300 }, note: 'Your wish-lantern climbs past the fireflies.' });
    } else if (run.pick <= 1) ctx.reward(player, { friendship: { yew: 50, posy: run.pick === 0 ? 30 : 0 }, note: 'Sister Yew says the name properly.' });
  },
  isDone: (run) => run.pick >= 0,
  score: () => 0,
  client: {
    async run(v) {
      const ui = v.game.ui;
      const k = await ui.ask('Sister Yew, at the bridge: "A name to say? Or something to let go?"', ['Say Ottilie Lark', 'A name of my own', 'Let a wish-lantern go', 'Just stand a while']);
      if (k < 0) return;
      await v.send({ pick: k });
      const yew = (text: string[]): Promise<number> => ui.say({ speaker: 'Sister Yew', portrait: 'portrait.yew', text });
      if (k === 0) await yew(['Ottilie Lark.', '...She\'d have walked the whole river twice and said the number was "plenty". Near and well, the old ones say.']);
      else if (k === 1) await yew(['Whisper it to me.', '...', 'There. I said it properly. They heard.']);
      else if (k === 2) await yew(['Light it. Hold it until it pulls. Then let it.', 'It knows the way up.']);
      else await yew(['Stand, then. That\'s allowed too.']);
    },
  },
});

const PLACES: Places = {
  linnet: 'school.tree', yew: 'oldbridge', juno: 'school.tree.2', pim: 'school.tree.3', posy: ['fv.posy', 46, 53],
  oriel: ['fv.oriel', 50, 52], stellan: ['fv.stellan', 53, 52], ilka: ['fv.ilka', 54, 52], wren: 'bridge.upper', ysolde: 'bridge.upper.2',
  maren: 'river.steps', sorrel: ['fv.sorrel', 31, 56], hollis: ['fv.hollis', 33, 57], lune: 'river.steps.2', tobin: 'bridge.middle',
  hale: 'bridge.middle.2', kesh: 'river.bank.east', maribel: ['fv.maribel', 58, 50], berto: ['fv.berto', 60, 50], thessaly: ['fv.thessaly', 64, 51],
  garrick: 'river.bank', anselm: ['fv.anselm', 70, 52], bram: ['fv.bram', 74, 52], nessa: ['fv.nessa', 77, 26], dorian: ['fv.dorian', 75, 24],
  odessa: ['fv.odessa', 48, 51], fen: ['fv.fen', 66, 50], sable: ['fv.sable', 84, 26],
};

const wishLanterns = (game: Game): WishLantern[] => {
  try { return ((game.systems.get('festivals').active()?.data.lanterns ?? []) as unknown as WishLantern[]); } catch { return []; }
};

/**
 * "All lanterns hooded" (story.md §6): every street lamp on the venue that follows the dusk schedule is held dark
 * through world-basics' documented `state.on` rule (replicated; wins over the schedule) and released at teardown.
 * Lamps a player toggled (`state.on` already a boolean) and always-lit / station / furniture lights are left alone.
 */
function hoodLamps(ctx: FestivalCtx): void {
  const w = ctx.game.world;
  if (!w?.hasMap(ctx.def.map)) return;
  const map = w.map(ctx.def.map);
  const uids: number[] = [];
  for (const o of map.objectsOf('light')) {
    if (!isRoundLamp(w.objectDef(o.type), o.state)) continue;
    map.patchObject(o, { on: false });
    uids.push(o.uid);
  }
  ctx.update((d) => { d.hooded = uids; });
}
function unhoodLamps(ctx: FestivalCtx): void {
  const w = ctx.game.world;
  const uids = (ctx.data.hooded ?? []) as unknown as number[];
  if (!w?.hasMap(ctx.def.map) || !uids.length) return;
  const map = w.map(ctx.def.map);
  for (const uid of uids) { const o = map.object(uid); if (o && o.state.on === false) map.patchObject(o, { on: undefined }); }
  ctx.update((d) => { d.hooded = []; });
}

export default defineFestival({
  id: 'firefly_vigil', host: 'yew', music: 'festival.night',
  notice: 'No noise, no hot food, no lanterns unhooded. Bring someone to walk with, or let someone find you. Count under your breath. — Linnet Farrow',
  teardown(ctx) { unhoodLamps(ctx); },
  setup(ctx) {
    // Hooded lanterns along the riverside walk and a line of indigo-hooded paper lanterns; nothing loud.
    for (const [x, y] of [[40, 52], [47, 51], [52, 51], [58, 52], [64, 52], [70, 52], [76, 26], [82, 25]] as const) {
      const f = ctx.decor.free(x, y, 2);
      if (f) ctx.decor.place('fest.hooded_lantern', f.tx, f.ty);
    }
    ctx.decor.string([44, 51], [66, 51], 'hooded', { sag: 8, h: 26 });
    ctx.decor.string([74, 22], [84, 22], 'hooded', { sag: 6, h: 26 });
    placeFixtures(ctx, [62, 50], [66, 47]);
    gather(ctx, PLACES, { posy: 'sit', stellan: 'sit', garrick: 'sit', maren: 'sit' });
  },
  timeline: [
    { at: h(20), id: 'hood', run: (ctx) => { hoodLamps(ctx); ctx.announce('The lanterns are hooded. Walk soft.', { speaker: 'lune', ms: 5000 }); } },
    { at: h(21), id: 'invite', run: (ctx) => {
      for (const p of ctx.players()) {
        const c = companionFor(ctx, p);
        if (!(ctx.data.walked as Record<string, boolean> | undefined)?.[p.id]) ctx.bark(c.npc, ROMANCE.includes(c.npc) && c.close ? 'Walk with me? ...Only if you want.' : 'Walk soft. Come along, if you like.');
      }
    } },
    { at: h(22, 30), id: 'names', run: (ctx) => ctx.bark('yew', 'Names at the bridge, for anyone who wants them said.') },
    { at: h(23, 20), id: 'gather', run: (ctx) => ctx.announce('To Oldbridge. Midnight soon. How many?', { speaker: 'linnet' }) },
  ],
  activities: [walk, count, names],
  talk: VIGIL_TALK,
  update(game, dt) { updateVigil(game, dt); },
  reset(game) { resetVigil(game); },
  drawWorld(game) { drawVigil(game, wishLanterns(game)); },
});
