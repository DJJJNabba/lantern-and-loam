/**
 * The guide in the real game (headless, every system + the real content and maps): hints fire from real state,
 * the where-next goal follows the starter chain through the real warp graph, seen/visited are per player, the
 * content is consistent.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { allContent } from '@/core/content';
import { createTestGame } from '@/kernel/testing';
import { createIntegrationGame, loadAllContent } from '../../../tests/integration/_harness';
import type { GuideDef, HintDef } from '@/content/guide/_types';
import guideSystem, { guideRuntime } from './index';
import { makePredicates } from './predicates';

beforeAll(async () => { await loadAllContent(); }, 120_000);

const guideDefs = (): readonly GuideDef[] => allContent.registry<GuideDef>('guide').all();
const hints = (): HintDef[] => guideDefs().filter((d): d is HintDef => d.kind === 'hint');

describe('guide content', () => {
  it('has ~60+ hints with unique ids, a page per topic, short text, known predicates and item ids', () => {
    const hs = hints();
    expect(hs.length).toBeGreaterThanOrEqual(60);
    const pages = guideDefs().filter((d) => d.kind === 'page');
    expect(pages.length).toBeGreaterThanOrEqual(10);
    expect(pages.length).toBeLessThanOrEqual(14);
    const topics = new Set(pages.map((p) => (p as { topic: string }).topic));
    const preds = makePredicates({} as never, {} as never);
    const problems: string[] = [];
    const checkItem = (sel: string, where: string) => {
      if (/^(tool|tag|category):|^(seed|edible|placeable|machine|any|none)$/.test(sel)) return;
      if (!allContent.items.has(sel)) problems.push(`${where}: unknown item ${sel}`);
    };
    const walk = (c: HintDef['when'] | undefined, where: string): void => {
      if (!c) return;
      if (c.custom && !preds[c.custom]) problems.push(`${where}: unknown predicate ${c.custom}`);
      for (const s of [c.held, c.has].flat()) if (typeof s === 'string') checkItem(s, where);
      for (const s of [c.near, c.aim].flat()) if (typeof s === 'string' && /^(obj|machine|furn|farm|yard|node|struct)\./.test(s) && !allContent.objects.has(s)) problems.push(`${where}: unknown object ${s}`);
      for (const sub of [...(c.all ?? []), ...(c.any ?? []), ...(c.not ? [c.not] : [])]) walk(sub, where);
    };
    for (const h of hs) {
      if (!topics.has(h.topic)) problems.push(`${h.id}: no page for topic ${h.topic}`);
      const texts = typeof h.text === 'string' ? [h.text] : Object.values(h.text);
      for (const t of texts) if (t && t.replace(/\[[a-z_]+\]/g, 'XX').length > 66) problems.push(`${h.id}: text too long (${t.length})`);
      walk(h.when, h.id); walk(h.done, h.id);
    }
    expect(problems).toEqual([]);
  });
});

describe('guide in the real game', () => {
  it('first minutes: the move hint shows, ends when you walk; the letter goal glows on the mailbox; then Posy via the Switchback', async () => {
    const h = await createIntegrationGame({ seed: 5 });
    h.need('guide', 'quests', 'players');
    const g = h.g, rt = guideRuntime(g)!;
    h.travel('farm', 'start');
    h.secs(3.5);
    expect(rt.engine.active?.def.id).toBe('hint.move');
    expect(g.systems.get('guide').seen()).toContain('hint.move');
    // walk off: the hint ends ("done") and it never comes back
    h.stand(g.world.map('farm').spot('start')!.tx + 4, g.world.map('farm').spot('start')!.ty + 2);
    h.secs(2);
    expect(rt.engine.active === null || rt.engine.active.def.id !== 'hint.move' || rt.engine.active.ending === 'done').toBe(true);
    await h.t.flush();
    expect(Object.keys(rt.store.local.value.seen)).toContain('hint.move');

    // the letter: target = the mailbox object on this map (no exit to take)
    const q = g.systems.get('quests');
    expect(q.state('grandmother_letter')).toBe('active');
    const goal = g.systems.get('guide').goal();
    expect(goal).toMatchObject({ quest: 'grandmother_letter', map: 'farm', via: null });
    const box = g.world.map('farm').objectsOf('furn.mailbox')[0];
    expect(Math.abs(goal!.x - (box.tx + 0.5) * 16)).toBeLessThan(17);

    // after the letter, track Posy: the lantern points to the Switchback exit with her portrait
    q.complete('grandmother_letter');
    await h.t.flush();
    await g.net.call('quests.track', { quest: 'meet_posy' });
    h.secs(0.5);
    rt.invalidateRoutes();
    const g2 = g.systems.get('guide').goal();
    expect(g2).toMatchObject({ quest: 'meet_posy', via: 'terrace_road' });
    // from Cedarhush the way to Posy goes back through the farm
    h.travel('cedarhush', 'from.farm');
    h.secs(0.5);
    expect(g.systems.get('guide').goal()?.via).toBe('farm');
    // the visit is recorded for the map
    await h.t.flush();
    expect(rt.visited('cedarhush')).toBe(true);
    expect(rt.visited('farm')).toBe(true);
  }, 60_000);

  it('teaches the hoe on tillable ground with the hoe in hand', async () => {
    const h = await createIntegrationGame({ seed: 9 });
    h.need('guide', 'players', 'farming');
    const g = h.g, rt = guideRuntime(g)!;
    for (const id of ['hint.move', 'hint.hotbar', 'hint.interact', 'hint.mailbox', 'hint.clear', 'hint.use']) await g.net.call('guide.seen', { id });
    // find tillable open ground on the farm
    const m = g.world.map('farm');
    let spot: { tx: number; ty: number } | null = null;
    for (let y = 50; y < 70 && !spot; y++) for (let x = 30; x < 60 && !spot; x++) {
      if (m.terrainDef?.(x, y)?.tillable && !m.objectAt(x, y) && m.isFree(x, y) && m.isFree(x, y + 1) && !m.objectAt(x, y + 1) && !m.objectsIn({ x: x - 3, y: y - 3, w: 7, h: 7 }).some((o) => g.world.objectDef(o.type).behavior === 'node')) spot = { tx: x, ty: y };
    }
    expect(spot).not.toBeNull();
    h.travel('farm', undefined, spot!.tx, spot!.ty + 1);
    h.stand(spot!.tx, spot!.ty + 1, 'up');
    h.hold('hoe_worn');
    h.secs(2.5);
    expect(rt.engine.active?.def.id).toBe('hint.till');
    // till: the hint closes as done
    await h.use(spot!.tx, spot!.ty);
    h.secs(2);
    expect(rt.engine.active?.def.id === 'hint.till' ? rt.engine.active.ending : 'gone').toMatch(/done|gone/);
  }, 60_000);
});

describe('per player', () => {
  it('seen hints and visits belong to the player who saw them; guests mutate through actions', async () => {
    allContent.registry<GuideDef>('guide').define([{ kind: 'hint', id: 'hint.zz_test', topic: 'farm', title: 't', text: 't', when: {} }]);
    const t = await createTestGame({ systems: [guideSystem] });
    const g = t.game;
    t.addPlayer('p2');
    await t.actAs('p2', 'guide.seen', { id: 'hint.zz_test' });
    await t.flush();
    const store = g.state.perPlayer<{ seen: Record<string, number> }>('guide', () => ({ seen: {} }));
    expect(store.of('p2').value.seen['hint.zz_test']).toBe(0);
    expect(store.of(g.player.id).value.seen['hint.zz_test']).toBeUndefined();
    // bad ids are refused
    expect(await t.actAs('p2', 'guide.seen', { id: '../../x' })).toBe(false);
    // reset clears only the caller
    await g.net.call('guide.seen', { id: 'hint.zz_test' });
    await t.actAs('p2', 'guide.reset', {});
    await t.flush();
    expect(store.of('p2').value.seen).toEqual({});
    expect(store.of(g.player.id).value.seen['hint.zz_test']).toBe(0);
  });
});
