/**
 * Trigger reachability sweep (owner: fix-story). For EVERY cutscene with a `when` (romance, village, story), build a
 * plausible game state that satisfies it (tests/content/scene-solver.ts: date, weather, time, map + where to stand,
 * flags, bonds, courtship status, quest states, items), apply it to a real headless game (all content, all systems),
 * and let the REAL cutscenes system decide: the trigger must fire, the scene must run to its end (skipped: the
 * runner fast-forwards and commits), be recorded as seen, and must not fire a second time.
 * Scenes that cannot fire are listed in KNOWN_UNREACHABLE with the reason (keep it empty or justified).
 * Run: npx vitest run tests/content/scene_triggers.test.ts   (~1 min)
 */
import { beforeAll, describe, expect, it } from 'vitest';
import type { Condition } from '@/core/schema';
import { TILE } from '@/core/types';
import type { SceneDef } from '@/systems/cutscenes/types';
import { createIntegrationGame, type Harness } from '../integration/_harness';
import { concretize, ROMANCEABLE, solve } from './scene-solver';

/** Scenes this sweep does not drive, with the reason (they have their own end-to-end test). */
const COVERED_ELSEWHERE: Record<string, string> = {
  'story.finale': 'needs the full Moon rite; tests/integration/main-story.test.ts plays it through its trigger',
  'story.night_before': 'needs eight lit lanterns and the Moon sets; main-story covers the state',
  'story.letters': '',
};
/** Scenes that can never fire, with the reason. Must stay empty unless a reason is agreed. */
const KNOWN_UNREACHABLE: Record<string, string> = {};

let h: Harness;
let scenes: SceneDef[] = [];
const results: { id: string; ok: boolean; why: string }[] = [];

beforeAll(async () => {
  h = await createIntegrationGame({ seed: 11 });
  h.need('cutscenes', 'npc', 'quests', 'story', 'scenes');
  scenes = h.g.content.registry<SceneDef>('cutscenes').all().filter((d) => !!d.when);
}, 120_000);

const seenStore = () => h.g.state.perPlayer<{ seen: Record<string, number> }>('cutscenes', () => ({ seen: {} }));
const questStore = () => h.g.state.shared<{ q: Record<string, { state: string }> }>('quests', () => ({ q: {} }) as never);

function reset(target: string): void {
  const g = h.g;
  for (const f of g.flags.all()) g.flags.set(f, false);
  const npc = g.systems.get('npc');
  for (const n of g.content.npcs.all()) {
    npc.setStatus(h.me, n.id, null);
    const pts = npc.hearts(h.me, n.id);
    if (pts > 0) npc.addFriendship(h.me, n.id, -3000);
  }
  questStore().update((d) => { d.q = {}; });
  const now = g.clock.dayIndex;
  seenStore().of(h.me).update((d) => { d.seen = {}; for (const s of scenes) if (s.id !== target) d.seen[s.id] = now; });
  for (let i = 0; i < 36; i++) h.me.inventory.set(i, null);
}

function standAt(map: string, d: SceneDef, near: { spot: string; r: number } | null): string | null {
  const m = h.g.world.map(map);
  if (near) {
    const s = m.spot(near.spot);
    if (!s) return `spot ${near.spot} missing on ${map}`;
    // the player must be able to STAND within reach: nearest free tile within r - 0.5
    let best: { tx: number; ty: number; d: number } | null = null;
    const R = Math.ceil(near.r);
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const tx = s.tx + dx, ty = s.ty + dy, dd = Math.hypot(dx, dy);
      if (dd > near.r - 0.5 || tx < 0 || ty < 0 || tx >= m.width || ty >= m.height || !m.isFree(tx, ty)) continue;
      if (!best || dd < best.d) best = { tx, ty, d: dd };
    }
    if (!best) return `nowhere to stand within ${near.r} tiles of ${near.spot} on ${map}`;
    h.travel(map, undefined, best.tx, best.ty);
    return null;
  }
  if (d.when?.zone) {
    const z = m.zone?.(d.when.zone) ?? m.zones.find((zz) => zz.id === d.when!.zone);
    if (!z) return `zone ${d.when.zone} missing on ${map}`;
    for (let ty = z.area.y; ty < z.area.y + z.area.h; ty++) for (let tx = z.area.x; tx < z.area.x + z.area.w; tx++) {
      if (m.isFree(tx, ty)) { h.travel(map, undefined, tx, ty); return null; }
    }
    return `nowhere to stand in zone ${d.when.zone} on ${map}`;
  }
  const sp = m.spots?.find?.((s) => /^(start|entry|arrive|door|from\.)/.test(s.name)) ?? m.spots?.[0];
  if (sp) h.travel(map, undefined, sp.tx, sp.ty); else h.travel(map, undefined, Math.floor(m.width / 2), Math.floor(m.height / 2));
  return null;
}

async function tryScene(d: SceneDef): Promise<string | null> {
  const g = h.g;
  const cs = g.systems.get('cutscenes');
  const npc = g.systems.get('npc');
  const story = g.systems.get('story');
  reset(d.id);
  const plan = solve(d.when!.cond as Condition | undefined);
  const date = concretize(plan);
  if (!date) return 'no date/weather satisfies the trigger';
  const maps = d.when!.map === undefined ? ['kettlewick'] : Array.isArray(d.when!.map) ? d.when!.map : [d.when!.map];
  const map = maps[0]!;
  if (!g.world.hasMap(map)) return `map ${map} missing`;
  // flags (set after the reset; notFlags stay unset)
  for (const f of plan.flags) g.flags.set(f, true);
  // courtship before bonds (the romance cap lifts only when courting)
  for (const [n, s] of plan.status) npc.setStatus(h.me, n, s as 'courting' | 'partner');
  for (const [n, hh] of plan.hearts) {
    if (ROMANCEABLE.includes(n) && hh.min > 8 && !plan.status.has(n)) npc.setStatus(h.me, n, 'courting');
    npc.addFriendship(h.me, n, hh.min * 250 + 10);
  }
  for (const [q, st] of plan.quests) {
    if (st === 'not_started') continue;
    g.systems.get('quests').start(q);
    if (st === 'done') questStore().update((x) => { if (x.q[q]) x.q[q]!.state = 'done'; });
  }
  for (const [id, qty] of plan.items) h.me.inventory.set(20, { id, qty } as never);
  if (plan.customs.has('rained_yesterday')) g.state.shared<{ yesterday: string }>('atmosphere.weather', () => ({ yesterday: 'clear' })).update((x) => { x.yesterday = 'rain'; });
  story.setAuto(plan.customs.has('story.auto') ? true : false);
  // other custom predicates are left to their default state (e.g. `story.not_guest` holds for a solo player); if the
  // trigger then does not fire, the report names them
  const undriven = [...plan.customs].filter((c) => !['rained_yesterday', 'story.auto', 'scenes.rest'].includes(c));
  if (plan.unknown.length) return `solver: ${plan.unknown.join('; ')}`;
  // date, weather, time, place
  const t = d.when!.time ?? plan.time ?? [600, 1200];
  g.clock.set({ year: date.year, season: date.season, day: date.day, minutes: Math.max(t[0], 360) + 10 } as never);
  g.clock.setWeather(date.weather);
  const where = standAt(map, d, plan.near);
  if (where) return where;
  // let the real trigger decide
  let fired = false;
  for (let i = 0; i < 16 && !fired; i++) {
    cs.check();
    h.secs(0.3); await h.t.flush();
    if (cs.current === d.id) fired = true;
    else if (cs.playing) return `another scene played: ${cs.current}`;
  }
  if (!fired) {
    const why: string[] = [];
    const c = d.when!.cond;
    if (c && !g.conditions.test(c)) why.push('cond false');
    if (d.when!.time && (g.clock.minutes < d.when!.time[0] || g.clock.minutes >= d.when!.time[1])) why.push(`time ${g.clock.minutes}`);
    if ((g.world.current?.id ?? h.me.mapId) !== map) why.push('map');
    return `did not fire (${why.join(', ') || 'trigger'}${undriven.length ? `; undriven ${undriven.join(',')}` : ''}) on ${date.season} ${date.day} ${date.weather}`;
  }
  cs.skip();
  for (let i = 0; i < 30 && cs.playing; i++) { h.secs(0.3); await h.t.flush(); if (cs.playing) cs.skip(); }
  if (cs.playing) return 'did not finish';
  await h.t.flush();
  if (d.when!.once !== false && !cs.seen(d.id)) return 'not recorded as seen (no final commit)';
  // exactly once
  for (let i = 0; i < 4; i++) {
    cs.check(); h.secs(0.3); await h.t.flush();
    if (cs.current === d.id) { cs.skip(); return 'fired twice'; }
    if (cs.playing) { cs.skip(); for (let k = 0; k < 20 && cs.playing; k++) { h.secs(0.3); await h.t.flush(); } }
  }
  void TILE;
  return null;
}

describe('scene trigger reachability', () => {
  it('every scene with a trigger fires once, runs to the end and commits', async () => {
    expect(scenes.length).toBeGreaterThan(150);
    for (const d of scenes) {
      if (d.id in COVERED_ELSEWHERE) continue;
      let why: string | null;
      try { why = await tryScene(d); } catch (e) { why = `threw: ${(e as Error).message}`; }
      results.push({ id: d.id, ok: !why, why: why ?? '' });
    }
    const fired = results.filter((r) => r.ok).length;
    console.log(`scene sweep: ${fired}/${results.length} fired once and committed`);
    const bad = results.filter((r) => !r.ok && !(r.id in KNOWN_UNREACHABLE)).map((r) => `${r.id}: ${r.why}`);
    expect(bad).toEqual([]);
  }, 900_000);
});
