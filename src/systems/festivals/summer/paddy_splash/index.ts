/**
 * Paddy Splash — summer 11, 09:00–15:00, Reed's Commons (`paddies`) (story.md §6, lore.md §8.2).
 * 09:00 Anselm's speech about ducks · 10:00 planting race · 12:00 cold noodles · 13:00 duck herding · 14:00 mud tug ·
 * frog catch all day for children (and anyone).
 */
import { ActionError } from '@/core/net';
import { gather, giveKeepsake, placeFixtures, type Places } from '../../core/helpers';
import { rand } from '../../core/rand';
import { defineActivity, defineFestival, h } from '../../core/types';
import { FrogGame, HerdGame, PlantGame, TugGame } from './games';
import {
  DUCKS, FROG_SECONDS, HERD_LIMIT, PLANTS, RACE_LIMIT, applyFrog, applyPlant, frogs, herdRivals, herdScore, newPlantRun,
  plantRivals, plantScore, type FrogRun, type HerdRun, type PlantRun,
} from './logic';
import { PADDY_TALK } from './talk';

const planting = defineActivity<PlantRun>({
  id: 'planting_race', title: 'Planting Race', host: 'anselm', seconds: RACE_LIMIT, lowerWins: true, window: [h(10), h(12)],
  rules: [
    'Twelve seedlings down your lane, one per step, in time with your wading.',
    'Plant on the beat and you speed up. Every tile off the lane line costs two seconds.',
    'Anselm: 95. Ilka and Tobin: 100. The Reeds have won since 1196.',
  ],
  format: (s) => `${s.toFixed(1)} s`,
  rivals: (ctx) => plantRivals(rand(ctx.rng.int(1, 1e9))),
  begin: (ctx) => newPlantRun(ctx.rng.int(1, 2 ** 30)),
  input(_ctx, _p, run, input, t) {
    const a = input as { miss?: boolean };
    if (applyPlant(run, t, !!a?.miss) === null && !a?.miss) throw new ActionError('Too early!', 'early');
  },
  isDone: (run, t) => run.plants.length >= PLANTS || t >= RACE_LIMIT,
  score: (run) => plantScore(run),
  finish(ctx, player, _run, score) {
    if (score < 95) { ctx.bark('anselm', 'WHAT. No. Again next year. You and me. Ha! HA!'); ctx.reward(player, { friendship: { anselm: 150 } }); }
    else if (score < 105) ctx.bark('ilka', 'Straight rows. Respect.');
    else ctx.bark('anselm', 'Feet in, back bent! Good! The ducks approve. Mostly.');
  },
  award(ctx, rows) {
    const w = rows[0];
    if (!w) return;
    if (!w.player) { ctx.announce(`${w.name} wins the planting. Again. The Reeds since 1196!`, { speaker: 'oriel' }); return; }
    ctx.announce(`${w.name} beats the Reeds! Anselm is happily furious.`, { speaker: 'oriel', sfx: 'festival.cheer' });
    ctx.reward(w.id, { items: [{ id: 'ribboned_straw_hat', qty: 1 }], friendship: { anselm: 80, oriel: 40 } });
    giveKeepsake(ctx, w.id, 'golden_seedling_pin', { id: 'rice_seeds', qty: 10 });
  },
  client: { create: (v) => new PlantGame(v) },
});

const herding = defineActivity<HerdRun>({
  id: 'duck_herding', title: 'Duck Herding', host: 'linnet', seconds: HERD_LIMIT, lowerWins: true, window: [h(13), h(14, 30)],
  rules: ['Walk the eleven ducks through the three gates and into the pen.', 'Ducks move away from you. Tap to wave the pole. Captain always goes last.', 'Under ninety seconds earns a sack of grain mash.'],
  format: (s) => (s >= HERD_LIMIT ? 'out of time' : `${s.toFixed(1)} s`),
  rivals: (ctx) => herdRivals(rand(ctx.rng.int(1, 1e9))),
  begin: (ctx) => ({ seed: ctx.rng.int(1, 2 ** 30), penned: 0, t: null, marks: [] }),
  input(_ctx, _p, run, input, t) {
    const a = input as { penned?: number };
    const n = Math.max(0, Math.min(DUCKS, Math.round(Number(a?.penned) || 0)));
    if (n <= run.penned) return;
    // Plausibility: ducks walk at a pace; the whole flock cannot be penned in under 18 s.
    if (n >= DUCKS && t < 18) throw new ActionError('Those ducks were not convinced.', 'implausible');
    run.penned = n;
    run.marks.push(Math.round(t * 10) / 10);
    if (n >= DUCKS) run.t = Math.round(t * 10) / 10;
  },
  isDone: (run, t) => run.penned >= DUCKS || t >= HERD_LIMIT,
  score: (run) => herdScore(run),
  finish(ctx, player, run, score) {
    if (run.penned >= DUCKS && score < 90) ctx.reward(player, { items: [{ id: 'grain_mash', qty: 10 }], friendship: { anselm: 60 }, note: 'Under ninety seconds! Ten grain mash for your own ducks.' });
    ctx.bark('anselm', run.penned >= DUCKS ? 'The ducks decided. They decided YOU. Ha!' : 'The ducks decide. Today they decided no.');
  },
  award(ctx, rows) {
    const w = rows[0];
    if (w?.player) { ctx.announce(`Fastest herding: ${w.name}. Captain allows it.`, { speaker: 'linnet' }); giveKeepsake(ctx, w.id, 'captain_feather', { id: 'grain_mash', qty: 5 }); }
  },
  client: { create: (v) => new HerdGame(v) },
});

const tug = defineActivity<{ wins: number; losses: number; rounds: string[] }>({
  id: 'mud_tug', title: 'Mud Tug', host: 'tobin', window: [h(14), h(14, 30)], practice: true,
  rules: ['Best of three over the ditch. Tap as the ring closes on the knot.', 'Losers go in. Oriel goes in regardless.'],
  format: (s) => `${s} won`,
  rivals: () => [{ npc: 'tobin', score: 2 }],
  begin: () => ({ wins: 0, losses: 0, rounds: [] }),
  input(_ctx, _p, run, input) {
    const r = (input as { result?: string })?.result;
    if (run.wins >= 2 || run.losses >= 2 || run.rounds.length >= 3) return;
    if (r === 'win') run.wins++; else if (r === 'lose') run.losses++; else return;
    run.rounds.push(r);
  },
  isDone: (run) => run.wins >= 2 || run.losses >= 2 || run.rounds.length >= 3,
  score: (run) => run.wins,
  finish(ctx, player, run) {
    const won = run.wins >= 2;
    ctx.reward(player, { friendship: { tobin: 40, ilka: 30 }, note: won ? 'Tobin went in the mud. He is delighted.' : 'You went in the mud. Everyone is delighted.' });
    try { const e = player.entity; ctx.game.fx.emit('splash', e.x, e.y - 4, { count: 14, mapId: player.mapId }); ctx.game.audio?.sfx('splash.large', { x: e.x, y: e.y, mapId: player.mapId }); } catch { /* */ }
    ctx.bark('tobin', won ? 'HA! Mud! I love mud!' : 'In you go! Ha! Welcome to the ditch!');
  },
  client: { create: (v) => new TugGame(v) },
});

const frogCatch = defineActivity<FrogRun>({
  id: 'frog_catch', title: 'Frog Catch', host: 'juno', seconds: FROG_SECONDS, practice: true,
  rules: ['Catch the frogs on the lily pads before they hop. Every one goes straight back in.', 'Juno is counting. Juno is very strict.'],
  format: (s) => `${s} frogs`,
  rivals: () => [{ npc: 'juno', score: 14 }, { npc: 'pim', score: 9 }],
  begin: (ctx) => ({ seed: ctx.rng.int(1, 2 ** 30), caught: [] }),
  input(_ctx, _p, run, input, t) {
    const i = Number((input as { i?: number })?.i);
    if (Number.isInteger(i)) applyFrog(run, frogs(run.seed), i, t);
  },
  score: (run) => run.caught.length,
  finish(ctx, player, _run, score) {
    ctx.reward(player, { friendship: { juno: score >= 10 ? 50 : 20, pim: 10 } });
    ctx.bark('juno', score > 14 ? `${score}. That beats mine. I'm writing it down. Correctly.` : `${score} caught, ${score} released. Good.`);
  },
  client: { create: (v) => new FrogGame(v) },
});

const PLACES: Places = {
  anselm: 'dyke.path', linnet: 'duck_pond.2', maribel: 'farmstead.porch', juno: ['ps.juno', 24, 37], oriel: ['ps.oriel', 29, 27],
  ilka: ['ps.ilka', 30, 26], tobin: ['ps.tobin', 31, 26], pim: ['ps.pim', 23, 36], posy: ['ps.posy', 14, 33], ysolde: ['ps.ysolde', 16, 27],
  stellan: ['ps.stellan', 20, 26], bram: ['ps.bram', 13, 36], hale: ['ps.hale', 7, 34], hollis: ['ps.hollis', 40, 26], garrick: ['ps.garrick', 18, 33],
  maren: ['ps.maren', 34, 26], sorrel: ['ps.sorrel', 35, 27], thessaly: ['ps.thessaly', 26, 34], kesh: ['ps.kesh', 28, 35], odessa: ['ps.odessa', 25, 26],
  yew: ['ps.yew', 22, 26], berto: ['ps.berto', 12, 34], nessa: ['ps.nessa', 37, 26], wren: ['ps.wren', 17, 38], dorian: ['ps.dorian', 15, 24],
  lune: ['ps.lune', 9, 34], fen: ['ps.fen', 26, 40],
};

export default defineFestival({
  id: 'paddy_splash', host: 'anselm',
  notice: 'Bring old clothes and a towel (Fen sells them, every year, to everyone who forgets). Planting at ten, ducks at one, mud at two. The ducks decide. — Anselm Reed',
  setup(ctx) {
    // Lane stakes along the dykes, duck gates by the ponds, ribbons on the Sharing Sluice, bunting on the dyke road.
    for (let x = 28; x <= 38; x += 2) { const a = ctx.decor.free(x, 24, 1); if (a) ctx.decor.place('fest.stake', a.tx, a.ty); }
    for (let y = 12; y <= 22; y += 3) for (const x of [26, 38]) { const a = ctx.decor.free(x, y, 1); if (a) ctx.decor.place('fest.stake', a.tx, a.ty); }
    for (const [x, y] of [[19, 27], [22, 27], [25, 29]] as const) { const a = ctx.decor.free(x, y, 1); if (a) ctx.decor.place('fest.duck_gate', a.tx, a.ty); }
    ctx.decor.string([4, 25], [24, 25], 'bunting', { sag: 12, h: 30 });
    ctx.decor.string([24, 25], [44, 25], 'bunting', { sag: 12, h: 30 });
    ctx.decor.string([44, 6], [56, 6], 'bunting', { sag: 8, h: 26 });
    ctx.decor.string([8, 41], [24, 41], 'bunting', { sag: 10, h: 28 });
    placeFixtures(ctx, [28, 30], [18, 40]);
    gather(ctx, PLACES, { posy: 'sit', stellan: 'sit', ysolde: 'drink_tea', hale: 'sit', garrick: 'sit', lune: 'sleep', dorian: 'read' });
  },
  timeline: [
    { at: h(9), id: 'speech', run: (ctx) => { ctx.announce('Friends! Neighbours! Ducks! ...Mostly ducks. Welcome to Paddy Splash!', { speaker: 'anselm', sfx: 'bell.hand', ms: 5000 }); ctx.bark('anselm', 'Feet in, back bent, rows straight!'); } },
    { at: h(9, 20), id: 'speech2', run: (ctx) => ctx.bark('posy', 'And don\'t let the ducks decide!') },
    { at: h(10), id: 'race', run: (ctx) => ctx.announce('The planting race! Lanes are flagged. Feet in!', { speaker: 'oriel', sfx: 'bell.hand' }) },
    { at: h(12), id: 'noodles', run: (ctx) => ctx.announce('Cold noodles! Watermelon from the river! Wash your hands. Or don\'t.', { speaker: 'maribel' }) },
    { at: h(13), id: 'ducks', run: (ctx) => { ctx.announce('Duck herding! Eleven ducks, three gates, one pen. The ducks decide.', { speaker: 'linnet', sfx: 'bell.hand' }); ctx.bark('anselm', 'Be gentle with Captain. He has opinions.'); } },
    { at: h(14), id: 'tug', run: (ctx) => { ctx.announce('Mud tug over the ditch! Losers go in.', { speaker: 'tobin', sfx: 'festival.cheer' }); ctx.bark('oriel', 'I shall be standing well back.'); } },
    { at: h(14, 20), id: 'oriel_splash', run: (ctx) => {
      ctx.bark('oriel', '...Every year.');
      ctx.bark('yew', 'I am a terrible friend and a good witness.');
      try { const e = ctx.game.systems.has('npc') ? ctx.game.systems.get('npc').entity('oriel') : undefined; if (e) { ctx.game.fx.emit('splash', e.x, e.y - 6, { count: 18, mapId: e.mapId }); ctx.game.audio?.sfx('splash.large', { x: e.x, y: e.y, mapId: e.mapId }); } } catch { /* */ }
    } },
  ],
  activities: [planting, herding, tug, frogCatch],
  talk: PADDY_TALK,
  tick(ctx, minutes) {
    if (minutes % 30 !== 0) return;
    const pool: [string, string][] = [['juno', 'Frog count: going up.'], ['pim', 'Watch ME and the ducks!'], ['hale', 'Hrm. Mud.'], ['thessaly', 'Paddy crabs, three a chime!'], ['fen', 'Towels! Towels for the brave!'], ['ilka', 'Straight. As. A. Wall.']];
    const [npc, text] = pool[Math.floor(ctx.rng.next() * pool.length)]!;
    ctx.bark(npc, text);
    if (minutes % 60 === 0) {
      try { const e = ctx.game.systems.has('npc') ? ctx.game.systems.get('npc').entity('anselm') : undefined; if (e) ctx.game.audio?.sfx('animal.duck', { x: e.x, y: e.y, mapId: e.mapId }); } catch { /* */ }
    }
  },
});
