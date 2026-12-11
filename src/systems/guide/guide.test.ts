/** Pure tests: conditions, the hint scheduler, glyph layout, route hops, page unlocks. */
import { describe, expect, it } from 'vitest';
import type { Warp } from '@/core/world';
import { matchItem, matchText, testCond } from './cond';
import { HintEngine, type EngineOpts } from './engine';
import { hintText, tokenize, wordsFor } from './glyphs';
import { pageUnlocked } from './guide-tab';
import { currentObjective, nextHop, objectiveTarget } from './marker';
import type { Facts, GuidePageDef, HintDef, ItemInfo } from './types';

const hoe: ItemInfo = { id: 'hoe_worn', category: 'tool', tags: [], tool: 'hoe', tier: 0, plants: false, places: null, edible: false };
const seeds: ItemInfo = { id: 'radish_seeds', category: 'seed', tags: ['seed'], tool: null, tier: 0, plants: true, places: null, edible: false };

function facts(over: Partial<Facts> & { bag?: string[]; nearKeys?: string[]; ev?: Record<string, number>; seenIds?: string[]; soilKinds?: string[]; customs?: string[]; flags?: string[]; quests?: Record<string, 'active' | 'done'> } = {}): Facts {
  const f: Facts = {
    mode: 'kbm', coop: false, played: 100, map: 'farm', mapKind: 'outdoor', held: null, use: null, prompt: null,
    energy: 1, health: 1, minutes: 600, weather: 'clear', season: 'spring', dayIndex: 0, fishing: null,
    aim: () => false,
    near: (k) => (over.nearKeys ?? []).includes(k),
    has: (s) => (over.bag ?? []).includes(s),
    flag: (x) => (over.flags ?? []).includes(x),
    quest: (id) => over.quests?.[id] ?? 'not_started',
    events: (n) => over.ev?.[n] ?? 0,
    seen: (h) => (over.seenIds ?? []).includes(h),
    soil: (k) => (over.soilKinds ?? []).includes(k),
    custom: (id) => (over.customs ?? []).includes(id),
    ...over,
  };
  return f;
}

const hint = (id: string, when: HintDef['when'], extra: Partial<HintDef> = {}): HintDef => ({ kind: 'hint', id, topic: 'farm', title: id, text: id, when, ...extra });
const OPTS: EngineOpts = { cooldown: 10, afterDone: 2, firstDelay: 0, minShow: 1, ttl: 6, fade: 0.2 };

describe('conditions', () => {
  it('matches items, texts and maps', () => {
    expect(matchItem('tool:hoe', hoe)).toBe(true);
    expect(matchItem('tool:any', hoe)).toBe(true);
    expect(matchItem('seed', seeds)).toBe(true);
    expect(matchItem('tag:seed', seeds)).toBe(true);
    expect(matchItem('category:tool', seeds)).toBe(false);
    expect(matchItem('none', null)).toBe(true);
    expect(matchItem('radish_seeds', seeds)).toBe(true);
    expect(matchText('Add *', 'Add Tea Leaf')).toBe(true);
    expect(matchText('Ship*', 'Open crate')).toBe(false);
    expect(matchText('*', null)).toBe(false);
  });

  it('ANDs fields, ORs list values, supports all/any/not', () => {
    const f = facts({ held: hoe, use: { text: 'Till', ok: true }, map: 'depths:12', mapKind: 'cave', energy: 0.2, bag: ['wood'] });
    expect(testCond({ held: 'tool:hoe', use: 'Till', useOk: true }, f)).toBe(true);
    expect(testCond({ held: ['seed', 'tool:hoe'] }, f)).toBe(true);
    expect(testCond({ held: 'tool:hoe', useOk: false }, f)).toBe(false);
    expect(testCond({ map: 'depths:*' }, f)).toBe(true);
    expect(testCond({ map: 'kind:cave', energyBelow: 0.3 }, f)).toBe(true);
    expect(testCond({ any: [{ has: 'stone' }, { has: 'wood' }] }, f)).toBe(true);
    expect(testCond({ not: { has: 'wood' } }, f)).toBe(false);
    expect(testCond({ quest: 'meet_posy' }, facts({ quests: { meet_posy: 'active' } }))).toBe(true);
    expect(testCond({ quest: { id: 'meet_posy', state: 'done' } }, facts({ quests: { meet_posy: 'active' } }))).toBe(false);
    expect(testCond({ event: 'crop:planted', count: 3 }, facts({ ev: { 'crop:planted': 2 } }))).toBe(false);
    expect(testCond({ after: 1200 }, facts({ minutes: 1250 }))).toBe(true);
  });
});

describe('hint engine', () => {
  it('shows one hint at a time, once, after its hold time, highest priority first', () => {
    const defs = [hint('hint.a', { has: 'wood' }, { priority: 1 }), hint('hint.b', { has: 'wood' }, { priority: 5 })];
    const seen = new Set<string>();
    const e = new HintEngine(() => defs, OPTS);
    const ctx = { facts: facts({ bag: ['wood'] }), enabled: true, blocked: false, fishing: false, isSeen: (id: string) => seen.has(id) };
    expect(e.step(0.3, ctx)).toBeNull(); // hold 0.6 s
    const shown = e.step(0.4, ctx);
    expect(shown?.id).toBe('hint.b');
    seen.add('hint.b');
    expect(e.step(0.4, ctx)).toBeNull(); // b is up; a waits
    for (let i = 0; i < 40; i++) e.step(0.25, ctx); // b times out (6 s), then a 10 s cooldown
    expect(e.active).toBeNull();
    let next: HintDef | null = null;
    for (let i = 0; i < 60 && !next; i++) next = e.step(0.25, ctx);
    expect(next?.id).toBe('hint.a');
    seen.add('hint.a');
    for (let i = 0; i < 200; i++) expect(e.step(0.25, ctx)?.id).not.toBe('hint.b');
  });

  it('respects the toggle and never starts while blocked; pauses the shown one', () => {
    const defs = [hint('hint.x', {})];
    const e = new HintEngine(() => defs, OPTS);
    const base = { facts: facts(), fishing: false, isSeen: () => false };
    for (let i = 0; i < 20; i++) expect(e.step(0.25, { ...base, enabled: false, blocked: false })).toBeNull();
    for (let i = 0; i < 20; i++) expect(e.step(0.25, { ...base, enabled: true, blocked: true })).toBeNull();
    expect(e.step(1, { ...base, enabled: true, blocked: false })?.id).toBe('hint.x');
    for (let i = 0; i < 100; i++) e.step(0.25, { ...base, enabled: true, blocked: true });
    expect(e.active?.age).toBeLessThan(0.01); // paused while blocked
    e.step(0.25, { ...base, enabled: false, blocked: false });
    expect(e.active?.ending).toBe('disabled');
  });

  it('auto-dismisses when the player does the thing (done / doneEvent), with a short cooldown after', () => {
    let tilled = false;
    let planted = 0;
    const defs = [hint('hint.till', { held: 'tool:hoe' }, { done: { soil: 'tilled' } }), hint('hint.plant', { held: 'tool:hoe' }, { doneEvent: 'crop:planted' })];
    const seen = new Set<string>();
    const e = new HintEngine(() => defs, OPTS);
    const ctx = () => ({ facts: facts({ held: hoe, soilKinds: tilled ? ['tilled'] : [], ev: { 'crop:planted': planted } }), enabled: true, blocked: false, fishing: false, isSeen: (id: string) => seen.has(id) });
    let s = e.step(1, ctx()); expect(s?.id).toBe('hint.till'); seen.add(s!.id);
    e.step(0.5, ctx());
    tilled = true;
    e.step(0.6, ctx()); // minShow reached + done -> ending
    expect(e.active?.ending).toBe('done');
    e.step(0.3, ctx()); // faded out
    expect(e.active).toBeNull();
    expect(e.quietLeft).toBeLessThanOrEqual(OPTS.afterDone);
    s = null;
    for (let i = 0; i < 20 && !s; i++) s = e.step(0.25, ctx());
    expect(s?.id).toBe('hint.plant'); seen.add(s!.id);
    e.step(1.2, ctx());
    planted = 1;
    e.step(0.1, ctx());
    expect(e.active?.ending).toBe('done');
  });

  it('skips a hint whose done condition already holds (no flash), and fishing-only hints during a fight', () => {
    const defs = [hint('hint.till', { held: 'tool:hoe' }, { done: { soil: 'tilled' } }), hint('hint.tension', { fishing: 'fight' }, { duringFishing: true })];
    const e = new HintEngine(() => defs, OPTS);
    expect(e.step(2, { facts: facts({ held: hoe, soilKinds: ['tilled'] }), enabled: true, blocked: false, fishing: false, isSeen: () => false })).toBeNull();
    expect(e.step(2, { facts: facts({ held: hoe, fishing: 'fight' }), enabled: true, blocked: false, fishing: true, isSeen: () => false })?.id).toBe('hint.tension');
  });

  it('keeps mode-specific hints to their mode', () => {
    const defs = [hint('hint.pinch', {}, { modes: ['touch'] })];
    const e = new HintEngine(() => defs, OPTS);
    expect(e.step(2, { facts: facts({ mode: 'kbm' }), enabled: true, blocked: false, fishing: false, isSeen: () => false })).toBeNull();
    expect(e.step(2, { facts: facts({ mode: 'touch' }), enabled: true, blocked: false, fishing: false, isSeen: () => false })?.id).toBe('hint.pinch');
  });
});

describe('glyph text', () => {
  it('tokenizes glyphs, picks per-mode text and words', () => {
    expect(tokenize('Hold [use] to cast.')).toEqual([{ t: 'text', s: 'Hold ' }, { t: 'glyph', g: 'use' }, { t: 'text', s: ' to cast.' }]);
    expect(hintText({ any: 'a', touch: 't' }, 'touch')).toBe('t');
    expect(hintText({ any: 'a', touch: 't' }, 'gamepad')).toBe('a');
    expect(wordsFor(null, 'Press [use].', 'touch')).toBe('Press the Use button.');
    expect(wordsFor(null, '{b}[use]{/b} works. [menu] opens.', 'touch')).toBe('{b}The Use button{/b} works. The Menu button opens.');
  });
});

describe('where-next routing', () => {
  // ARCHITECTURE §10 world graph (exit side does not matter here)
  const EDGES: [string, string][] = [['farm', 'terrace_road'], ['terrace_road', 'kettlewick'], ['farm', 'cedarhush'], ['farm', 'paddies'],
    ['paddies', 'mirror_tarn'], ['kettlewick', 'mirror_tarn'], ['kettlewick', 'high_pasture'], ['kettlewick', 'shrine_ruins'], ['shrine_ruins', 'steamrest'],
    ['shrine_ruins', 'cloudgate'], ['high_pasture', 'hollow_stair'], ['hollow_stair', 'cedarhush'], ['cedarhush', 'whisperstalk'], ['terrace_road', 'int.wick_cottage']];
  const warps = (m: string): Warp[] => EDGES.flatMap(([a, b]) => (a === m ? [b] : b === m ? [a] : [])).map((to) => ({ area: { x: 0, y: 0, w: 2, h: 1 }, to: { map: to }, kind: 'walk' as const }));
  const bfs = (from: string, to: string) => {
    const prev = new Map<string, { map: string; warp: Warp }>(); const q = [from]; const seen = new Set([from]);
    while (q.length) { const c = q.shift()!; for (const w of warps(c)) { if (seen.has(w.to.map)) continue; seen.add(w.to.map); prev.set(w.to.map, { map: c, warp: w }); q.push(w.to.map); } }
    if (!prev.has(to)) return null; const out = []; for (let m = to; m !== from; m = prev.get(m)!.map) out.unshift(prev.get(m)!); return out;
  };
  it('points at the first exit towards the target', () => {
    expect(nextHop(bfs, 'farm', 'int.wick_cottage')?.to.map).toBe('terrace_road');
    expect(nextHop(bfs, 'farm', 'kettlewick')?.to.map).toBe('terrace_road');
    expect(nextHop(bfs, 'farm', 'hollow_stair')?.to.map).toBe('cedarhush');
    expect(nextHop(bfs, 'whisperstalk', 'steamrest')?.to.map).toBe('cedarhush');
    expect(nextHop(bfs, 'farm', 'farm')).toBeNull();
    expect(nextHop(() => null, 'farm', 'nowhere')).toBeNull();
  });
  it('resolves objectives to places (villagers through whereIs, events through the target table)', () => {
    const targets = [{ kind: 'target' as const, id: 'target.letter', event: 'mail:read', match: { mail: 'grandmother_letter' }, map: 'farm', object: 'furn.mailbox' }];
    expect(objectiveTarget({ type: 'event', event: 'mail:read', match: { mail: 'grandmother_letter' }, qty: 1, text: '' }, targets, () => null)).toMatchObject({ map: 'farm', object: 'furn.mailbox' });
    expect(objectiveTarget({ type: 'talk', npc: 'posy' }, [], () => ({ map: 'int.wick_cottage', tx: 3, ty: 4 }))).toMatchObject({ map: 'int.wick_cottage', npc: 'posy' });
    expect(objectiveTarget({ type: 'reach', map: 'kettlewick' }, [], () => null)).toMatchObject({ map: 'kettlewick' });
    const def = { id: 'q', title: 'q', kind: 'main' as const, description: '', rewards: [], objectives: [{ type: 'deliver' as const, item: 'x', qty: 1, to: 'posy' }, { type: 'reach' as const, map: 'farm' }] };
    expect(currentObjective(def, [{ value: 0, total: 1 }, { value: 0, total: 1 }])?.type).toBe('reach');
    expect(currentObjective(def, [{ value: 0, total: 1 }, { value: 1, total: 1 }])?.type).toBe('deliver');
    expect(currentObjective(def, [{ value: 1, total: 1 }, { value: 1, total: 1 }])).toBeNull();
  });
});

describe('guide pages', () => {
  const page = (topic: GuidePageDef['topic'], always = false): GuidePageDef => ({ kind: 'page', id: `page.${topic}`, topic, title: topic, order: 0, icon: '', body: [], always });
  it('open from the start (controls) or once a hint of their topic was seen', () => {
    const hints = [hint('hint.rod', {}, { topic: 'fishing' })];
    expect(pageUnlocked(page('controls', true), hints, () => false, null)).toBe(true);
    expect(pageUnlocked(page('fishing'), hints, () => false, null)).toBe(false);
    expect(pageUnlocked(page('fishing'), hints, (id) => id === 'hint.rod', null)).toBe(true);
    expect(pageUnlocked({ ...page('depths'), unlock: { map: 'depths:*' } }, hints, () => false, facts({ map: 'depths:1' }))).toBe(true);
  });
});
