/**
 * The main story, headless, end to end (owner: scenes-c): the REAL content and every gameplay system drive the main
 * quest line from the starter chain to the finale by satisfying each step at the state level — fast-forwarding the
 * calendar, granting items, emitting the events a player would cause, lighting lanterns through the rites system
 * (real offerings for the Moon, incl. the Firstflame key item; the real awakening + commit for Loam) — and play the
 * finale through its real trigger and the cutscene commit path (skipped, so every outcome must still commit).
 *
 * Asserts: every main quest completes, each after the quests that lead to it; every flag of story.md §8 is set by
 * someone (set during this run, or — for side chains — set by a quest reward in content); the Moon rite takes the
 * Firstflame; the finale commits the post-game flag; the epilogue (light_kept) completes the next day.
 *
 * Run: npx vitest run tests/integration/main-story.test.ts
 */
import { beforeAll, describe, expect, it } from 'vitest';
import type { QuestDef } from '@/core/schema';
import { createIntegrationGame, type Harness } from './_harness';

let h: Harness;
const done: string[] = [];
const notes: string[] = [];
const q = () => h.g.systems.get('quests');
const state = (id: string) => q().state(id);
const flag = (f: string) => h.g.flags.has(f);
const me = () => h.me;

/** Skip whatever scene plays (sibling scenes may trigger while we walk about) and settle. */
async function settle(seconds = 0.6): Promise<void> {
  const cs = h.g.systems.get('cutscenes');
  for (let i = 0; i < 40; i++) {
    if (cs.playing) { notes.push(`skipped scene ${cs.current}`); cs.skip(); }
    h.secs(Math.max(0.6, seconds) / 2);
    await h.t.flush();
    if (!cs.playing && i >= 1) break;
  }
  await h.t.flush();
}
const emit = async (type: string, payload: Record<string, unknown>, n = 1) => {
  for (let i = 0; i < n; i++) (h.g.events.emit as (t: string, p: unknown) => void)(type, payload);
  await settle(0.2);
};
const talk = (npc: string) => emit('npc:talked', { player: me().id, npc });
async function reach(map: string, spot?: string): Promise<void> { h.travel(map, spot); h.secs(1.2); await settle(); }
async function nextDay(): Promise<void> { await settle(); await h.night(); await settle(); }
async function dateTo(season: 'spring' | 'summer' | 'autumn' | 'winter', day: number): Promise<void> {
  h.g.clock.set({ season, day: day - 1, year: 1, minutes: 22 * 60 } as never);
  await nextDay();
}

/** Give and offer, through the real `rites.offer` action, everything a rite's sets still want. */
async function offerAll(rite: string): Promise<string[]> {
  const r = h.g.systems.get('rites');
  const d = r.def(rite)!;
  const used: string[] = [];
  for (const o of d.offerings) {
    for (const it of o.items) {
      let id = it.id;
      if (!id && it.tag) id = h.g.content.items.all().find((x) => x.tags?.includes(it.tag!) || x.category === it.tag)?.id;
      if (!id) throw new Error(`${rite}/${o.id}: nothing in content carries tag ${it.tag}`);
      if (!h.g.content.items.has(id)) throw new Error(`${rite}/${o.id}: unknown item ${id}`);
      // offer the player's own stack when they carry one (the Firstflame from floor 60), else grant it
      let slot = -1;
      for (let i = 0; i < 36; i++) { const s = me().inventory.get(i); if (s?.id === id && (s.quality ?? 0) >= (it.quality ?? 0) && s.qty >= Math.max(1, it.qty)) { slot = i; break; } }
      if (slot < 0) { slot = 20; me().inventory.set(20, { id, qty: Math.max(1, it.qty), ...(it.quality ? { quality: it.quality } : {}) } as never); }
      await h.call('rites.offer', { rite, slot });
      used.push(id);
    }
  }
  return used;
}
const lightDebug = async (rite: string) => { h.g.debug.run(`rite ${rite} fill`); h.g.debug.run(`rite ${rite} light`); await settle(); };

beforeAll(async () => {
  h = await createIntegrationGame({ seed: 3 });
  h.need('quests', 'rites', 'cutscenes', 'story', 'depths', 'npc', 'day');
  h.g.events.on('quest:completed', (e) => { done.push(e.quest); });
  h.g.systems.get('story').setAuto(false);
}, 90_000);

describe('the main story, start to finish', () => {
  it('Act I: the starter chain to the first offering', async () => {
    expect(state('grandmother_letter')).toBe('active');
    await emit('mail:read', { player: me().id, mail: 'grandmother_letter' });
    await reach('int.wick_cottage', 'entry');
    await talk('posy');
    await emit('node:broken', { player: me().id, node: 'weed', mapId: 'farm', tx: 1, ty: 1 }, 5);
    await emit('crop:planted', { player: me().id, crop: 'radish', mapId: 'farm', tx: 1, ty: 1 }, 5);
    await emit('crop:harvested', { player: me().id, crop: 'radish', item: 'radish', qty: 1, quality: 0, mapId: 'farm', tx: 1, ty: 1 }, 3);
    await emit('item:shipped', { item: 'radish', qty: 1, quality: 0, value: 30 });
    await reach('kettlewick', 'default');
    for (const v of ['oriel', 'odessa', 'wren', 'berto', 'lune']) await talk(v);
    await reach('farm', 'lantern_loam');
    expect(flag('lantern.loam.found')).toBe(true);
    await reach('farm', 'stone_toad');
    await reach('int.farmhouse', 'tea_chest');
    await talk('oriel');
    // the first offering, through the real action
    await offerOne('loam');
    for (const id of ['grandmother_letter', 'meet_posy', 'first_radishes', 'first_shipment', 'village_intro', 'loam_lantern', 'first_rite', 'tea_chest']) expect(state(id), id).toBe('done');
    expect(flag('story.loam_seen') && flag('story.tea_chest')).toBe(true);
  }, 120_000);

  it('Act II: Loam relit through the real awakening (scene skipped, relight committed)', async () => {
    await reach('kettlewick', 'ninefold_ring');
    await talk('yew');
    expect(state('the_eight_more')).toBe('done');
    h.g.debug.run('rite loam fill');
    await reach('farm', 'lantern_loam');
    await h.call('rites.light', { rite: 'loam' });
    h.secs(0.5); await h.t.flush();
    const cs = h.g.systems.get('cutscenes');
    expect(cs.current).toBe('rite.awaken.loam');
    await settle();
    expect(flag('rite.loam') && flag('lantern.loam.found') && flag('farm.glasshouse')).toBe(true);
    expect(flag('story.first_light.loam')).toBe(true); // story state machine
    expect(state('loam_relit')).toBe('done');
    await talk('yew');
    expect(state('yew_first_whisper')).toBe('done');
  }, 120_000);

  it('Act III: four lights, the Lanternfall confession', async () => {
    for (const r of ['leaf', 'stream', 'grove']) await lightDebug(r);
    expect(state('halfway_up')).toBe('done');
    await dateTo('autumn', 21);
    expect(state('lanternfall_y1')).toBe('active');
    await emit('festival:start', { festival: 'lanternfall' });
    await talk('oriel');
    expect(state('lanternfall_y1')).toBe('done');
    await lightDebug('hearth');
    for (const id of ['leaf_lantern', 'stream_lantern', 'grove_lantern', 'hearth_lantern']) expect(state(id), id).toBe('done');
  }, 120_000);

  it('Act IV: the Deep Stair, Dolm\'s question and the Firstflame', async () => {
    await lightDebug('stone');
    expect(flag('depths.lower')).toBe(true);
    await emit('floor:reached', { player: me().id, floor: 21 });
    await reach('hollow_stair', 'lodge.door'); // quest starts are checked on map changes (player:map)
    await talk('garrick');
    expect(state('keepers_notes')).toBe('done');
    await emit('floor:reached', { player: me().id, floor: 31 });
    expect(state('dolms_gates')).toBe('done');
    const depths = h.g.systems.get('depths');
    for (const f of [10, 20, 30, 40, 50, 60]) {
      await reach(`depths:${f}`, 'arrive');
      depths.bossDefeated(`depths:${f}`);
      await settle();
    }
    for (const f of ['depths.boss.brine_crock', 'depths.boss.unlit_keeper', 'depths.boss.old_kilnback', 'depths.dream_calmed']) expect(flag(f), f).toBe(true);
    for (const id of ['stone_lantern', 'the_deep_door', 'the_firstflame']) expect(state(id), id).toBe('done');
    expect(h.count('firstflame')).toBe(1);
    expect(flag('story.firstflame')).toBe(true);
    // the floor-60 scene qualifies for the local player there (story.auto aside)
    h.g.systems.get('story').setAuto(true);
    expect(h.g.conditions.test(h.g.systems.get('cutscenes').get('story.firstflame')!.when!.cond)).toBe(true);
    h.g.systems.get('story').setAuto(false);
    await reach('kettlewick', 'default');
    await talk('dorian'); await talk('yew');
    expect(state('the_keeping_words')).toBe('done');
  }, 180_000);

  it('Act V: the Long Night, eight lights, Tilly\'s Cairn', async () => {
    await dateTo('winter', 21);
    expect(state('long_night_y1')).toBe('active');
    await emit('festival:start', { festival: 'long_night_kindling' });
    await talk('posy');
    await lightDebug('herd');
    await lightDebug('craft');
    expect(flag('cloudgate.open')).toBe(true);
    for (const id of ['long_night_y1', 'herd_lantern', 'craft_lantern', 'eight_lights']) expect(state(id), id).toBe('done');
    await talk('hollis');
    await reach('cloudgate', 'tilly_cairn');
    expect(state('tillys_cairn')).toBe('done');
    expect(state('moon_lantern')).toBe('active');
  }, 120_000);

  it('Act VI: the Moon rite takes the Firstflame, and the finale commits through its trigger', async () => {
    const used = await offerAll('moon');
    expect(used).toContain('firstflame');
    expect(h.count('firstflame')).toBe(0);
    const rites = h.g.systems.get('rites');
    expect(rites.complete('moon')).toBe(true);
    expect(rites.lit('moon')).toBe(false); // the finale lights it, not the offering
    expect(h.g.conditions.test({ custom: { id: 'story.moon_ready' } })).toBe(true);
    // walk onto the saddle with scenes on: the finale triggers by itself
    const day0 = h.g.clock.dayIndex;
    h.g.systems.get('story').setAuto(true);
    h.travel('cloudgate', 'finale.20');
    const cs = h.g.systems.get('cutscenes');
    for (let i = 0; i < 12 && cs.current !== 'story.finale'; i++) { h.secs(0.5); await h.t.flush(); }
    expect(cs.current).toBe('story.finale');
    h.secs(3); await h.t.flush();
    cs.skip();
    for (let i = 0; i < 20 && cs.playing; i++) { h.secs(0.3); await h.t.flush(); }
    h.g.systems.get('story').setAuto(false);
    expect(cs.playing).toBe(false);
    expect(cs.seen('story.finale')).toBe(true);
    for (const f of ['rite.moon', 'lantern.moon', 'mist.silver', 'finale.done', 'story.postgame', 'story.credits']) expect(flag(f), f).toBe(true);
    for (let i = 0; i < 6 && state('moon_lantern') !== 'done'; i++) { h.secs(0.5); await h.t.flush(); }
    expect(state('moon_lantern')).toBe('done');
    expect(flag('story.finale')).toBe(true);
    expect(h.g.content.lore.has('lanterns_kept')).toBe(true);
    // the committer ended the night: let the night pipeline run to the next morning
    for (let i = 0; i < 20 && h.g.clock.minutes > 6 * 60 + 30; i++) { h.secs(1); await h.t.flush(); }
    await settle();
    expect(h.g.clock.dayIndex).toBe(day0 + 1); // free play resumes the next morning, at home
    expect(['int.farmhouse', 'farm']).toContain(h.me.entity.mapId);
    expect(state('light_kept')).toBe('active');
  }, 180_000);

  it('the epilogue in the square, and free play goes on', async () => {
    await reach('kettlewick', 'ninefold_ring');
    await talk('posy'); await talk('oriel');
    expect(state('light_kept')).toBe('done');
    expect(flag('story.epilogue')).toBe(true);
    expect(h.g.systems.get('story').phase().act).toBe(7);
    await nextDay();
    expect(h.g.clock.season).toBe('winter');
  }, 120_000);

  it('every main quest completed, each after the quests that lead to it', () => {
    const defs = h.g.content.quests.all().filter((d) => d.kind === 'main') as QuestDef[];
    const missing = defs.filter((d) => state(d.id) !== 'done').map((d) => d.id);
    expect(missing).toEqual([]);
    const at = (id: string) => done.indexOf(id);
    const bad: string[] = [];
    const deps = (c: unknown, out: string[] = []): string[] => {
      if (!c || typeof c !== 'object') return out;
      const o = c as Record<string, unknown>;
      const qq = o.quest as { id?: string; state?: string } | undefined;
      if (qq?.id && qq.state === 'done') out.push(qq.id);
      for (const k of ['all', 'any']) if (Array.isArray(o[k])) for (const x of o[k] as unknown[]) deps(x, out);
      return out;
    };
    for (const d of defs) {
      for (const n of d.next ?? []) if (defs.some((x) => x.id === n) && at(n) >= 0 && at(n) < at(d.id)) bad.push(`${n} before ${d.id}`);
      for (const p of deps(d.start)) if (at(p) > at(d.id)) bad.push(`${d.id} before its prerequisite ${p}`);
    }
    expect(bad).toEqual([]);
    expect(defs.length).toBeGreaterThanOrEqual(30);
  });

  it('every flag of story.md §8 is set by someone', () => {
    const MAIN = ['story.loam_seen', 'story.tea_chest', 'story.ledger_read', 'story.act2', 'story.yew_heard', 'story.four_lights',
      'story.oriel_confessed', 'story.moon_notes', 'story.firstflame', 'story.keeping_words', 'story.long_night_1', 'story.act5',
      'story.cairn', 'story.finale', 'story.epilogue'];
    const SYSTEM = ['lantern.loam.found', 'cloudgate.open', 'depths.boss.brine_crock', 'depths.boss.unlit_keeper', 'depths.boss.old_kilnback',
      'depths.dream_calmed', 'farm.glasshouse', 'recipe.tea_shed', 'farm.mist_gentle', 'tea.rare_cultivars', 'tarn.ferry', 'cedarhush.spirit_paths',
      'spirit_glade.open', 'steamrest.hot', 'steamrest.bathhouse', 'depths.lower', 'pasture.upper_meadow', 'ranch.silk', 'ranch.deluxe',
      'kettlewick.night_market', 'mist.silver', 'finale.done',
      ...['loam', 'leaf', 'stream', 'grove', 'hearth', 'stone', 'herd', 'craft', 'moon'].map((r) => `rite.${r}`)];
    const SIDE = ['story.oriel_minutes', 'story.school.letter', 'story.school.charter', 'story.school.pupils', 'story.school.saved',
      'story.bell.tried', 'story.bell.together', 'story.bell.cast', 'story.ledger.jar', 'story.ledger.found', 'story.ledger.paid',
      'story.ferry.patched', 'story.ferry.sail', 'story.ferry.crossed', 'story.sable.met', 'story.corra.letter', 'story.corra.unmasked',
      'story.reader_mask', 'story.ribbon_found', 'story.posy_lids', 'story.posy_won', 'story.fifty_years', 'story.badger_tale', 'story.wenna',
      'story.ropeway_letters', 'story.fen_rarity', 'story.ilka_wall', 'story.rivals_crossing', 'story.pim_lantern', 'story.bathhouse', 'story.play_staged'];
    expect([...MAIN, ...SYSTEM].filter((f) => !flag(f))).toEqual([]);
    const rewarded = new Set(h.g.content.quests.all().flatMap((d) => (d.rewards ?? []).filter((r) => r.type === 'flag').map((r) => (r as { flag: string }).flag)));
    expect(SIDE.filter((f) => !rewarded.has(f))).toEqual([]);
    if (notes.length) console.log(notes.join('\n'));
    const errs = h.errors().filter((e) => /story|cutscene/i.test(e));
    expect(errs).toEqual([]);
  });
});

/** The first offering of the Lantern of Loam: one radish into the first open slot. */
async function offerOne(rite: string): Promise<void> {
  me().inventory.set(20, { id: 'radish', qty: 1 } as never);
  await h.call('rites.offer', { rite, slot: 20 });
  await settle(0.2);
}
