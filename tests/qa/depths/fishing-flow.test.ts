/**
 * FISHING FLOW (qa-depths): cast → bite → fight → catch never soft-locks — cancel at every phase, cast into
 * non-water and off the map edge, two anglers on the same water tile, a full bag, 01:59, and a cave pool in the Depths.
 * "Not soft-locked" = the line returns to idle on its own and the angler is free to move again.
 */
import { describe, expect, it } from 'vitest';
import { TILE } from '@/core/types';
import type { LineState } from '@/systems/fishing/state';
import { anglerBot, playFight } from '@/systems/fishing/bot';
import { createIntegrationGame, type Harness } from '../../integration/_harness';

const lineOf = (h: Harness, pid = h.me.id) => h.g.state.perPlayer<LineState>('fishing.line', () => ({}) as LineState).of(pid);
async function setup(seed = 41): Promise<Harness> {
  const h = await createIntegrationGame({ seed });
  h.g.clock.set({ minutes: 600, season: 'spring' });
  h.travel('dev.pond', 'pond');
  await h.t.flush(); h.secs(0.3);
  h.g.debug.run('fish freeze on');   // the local client must not play the fight itself; the test drives it
  h.hold('fishing_rod_copper');
  return h;
}
async function cast(h: Harness, pid?: string): Promise<void> {
  const p = pid ? h.g.players.get(pid)! : h.me;
  const e = p.entity;
  e.facing = 'up';
  const tx = Math.floor(e.x / TILE), ty = Math.floor((e.y - 1) / TILE) - 1;
  if (pid) await h.t.actAs(pid, 'player.use', { tx, ty, charge: 1, facing: 'up' }); else await h.call('player.use', { tx, ty, charge: 1, facing: 'up' });
  await h.t.flush();
}
function biteNow(h: Harness, pid = h.me.id, fish = 'gilt_crucian'): void {
  lineOf(h, pid).update((d) => { d.catchId = fish; d.kind = 'fish'; d.t.biteAt = h.g.now; d.t.nibbles = []; });
  h.t.frames(3);
}
/** Run until the line is idle again (max s); returns the phases seen. */
function settleLine(h: Harness, max = 30, pid = h.me.id): string[] {
  const seen: string[] = [];
  for (let i = 0; i < max * 10; i++) { h.t.frames(6); const ph = lineOf(h, pid).value.phase; if (seen.at(-1) !== ph) seen.push(ph); if (ph === 'idle') break; }
  return seen;
}

describe('qa-depths: fishing never soft-locks', () => {
  it('cancel while waiting, at the bite, and mid-fight: the line comes in and the angler is free', async () => {
    const h = await setup();
    // wait → reel
    await cast(h);
    expect(lineOf(h).value.phase).toBe('wait');
    await h.call('fishing.reel', { seq: lineOf(h).value.seq });
    settleLine(h);
    expect(lineOf(h).value.phase).toBe('idle');
    // bite → reel
    await cast(h); biteNow(h);
    expect(lineOf(h).value.phase).toBe('bite');
    await h.call('fishing.reel', { seq: lineOf(h).value.seq }).catch(() => {});
    settleLine(h);
    expect(lineOf(h).value.phase).toBe('idle');
    // fight → give up (the client sends an unfinished replay)
    await cast(h); biteNow(h);
    await h.call('fishing.hook', { seq: lineOf(h).value.seq });
    expect(lineOf(h).value.phase).toBe('fight');
    h.secs(1);
    await h.call('fishing.finish', { seq: lineOf(h).value.seq, toggles: [], steps: 30 }).catch(() => {});
    settleLine(h);
    expect(lineOf(h).value.phase).toBe('idle');
    // ...and simply walking away mid-fight also ends it
    await cast(h); biteNow(h);
    await h.call('fishing.hook', { seq: lineOf(h).value.seq });
    h.g.world.move(h.me.entity, 0, 60);
    settleLine(h);
    expect(lineOf(h).value.phase).toBe('idle');
    // a fight nobody finishes (client vanished) times out
    await cast(h); biteNow(h);
    await h.call('fishing.hook', { seq: lineOf(h).value.seq });
    settleLine(h, 160);
    expect(lineOf(h).value.phase).toBe('idle');
  }, 240_000);

  it('casting at dry ground and off the map edge does nothing harmful', async () => {
    const h = await setup(42);
    h.travel('dev.pond', 'default');
    await h.t.flush();
    await cast(h);
    expect(['idle', undefined]).toContain(lineOf(h).value.phase);
    h.stand(0, 1, 'up');
    await h.use(0, -1, 1).catch(() => {});
    await h.t.flush(); h.secs(1);
    expect(['idle', undefined]).toContain(lineOf(h).value.phase);
    expect(h.errors().filter((e) => /fishing/.test(e))).toEqual([]);
  }, 120_000);

  it('two anglers on the same water: both lines live independently; both land their fish', async () => {
    const h = await setup(43);
    h.t.addPlayer('p2');
    await h.t.flush();
    const p2 = h.g.players.get('p2')!;
    h.g.world.teleport(p2.entity, 'dev.pond', h.me.entity.x + 2, h.me.entity.y, 'up');
    p2.inventory.set(0, { id: 'fishing_rod_copper', qty: 1 });
    await cast(h); await cast(h, 'p2');
    expect(lineOf(h).value.phase).toBe('wait');
    expect(lineOf(h, 'p2').value.phase).toBe('wait');
    biteNow(h); biteNow(h, 'p2', 'tarn_perch');
    await h.call('fishing.hook', { seq: lineOf(h).value.seq });
    await h.t.actAs('p2', 'fishing.hook', { seq: lineOf(h, 'p2').value.seq });
    const a = playFight(lineOf(h).value.fight!, anglerBot()), b = playFight(lineOf(h, 'p2').value.fight!, anglerBot());
    h.secs(Math.max(a.steps, b.steps) / 60 + 0.2);
    const ra = await h.call<{ outcome: string }>('fishing.finish', { seq: lineOf(h).value.seq, toggles: a.toggles, steps: a.steps });
    const rb = await h.t.actAs('p2', 'fishing.finish', { seq: lineOf(h, 'p2').value.seq, toggles: b.toggles, steps: b.steps }) as { outcome: string };
    expect(ra.outcome).toBe(a.outcome);
    expect(rb.outcome).toBe(b.outcome);
    settleLine(h); settleLine(h, 30, 'p2');
    expect([lineOf(h).value.phase, lineOf(h, 'p2').value.phase]).toEqual(['idle', 'idle']);
  }, 120_000);

  it('a full bag: the catch is not silently lost (in the bag or on the ground), the line resets', async () => {
    const h = await setup(44);
    for (let i = 0; i < 36; i++) if (!h.me.inventory.get(i)) h.me.inventory.set(i, { id: 'stone', qty: 1 });
    // keep the rod in hand
    await cast(h); biteNow(h, h.me.id, 'gilt_crucian');
    await h.call('fishing.hook', { seq: lineOf(h).value.seq });
    const r = playFight(lineOf(h).value.fight!, anglerBot());
    h.secs(r.steps / 60 + 0.2);
    await h.call('fishing.finish', { seq: lineOf(h).value.seq, toggles: r.toggles, steps: r.steps });
    settleLine(h);
    const inBag = h.me.inventory.count('gilt_crucian');
    const onGround = h.map().entities.filter((e) => e.kind === 'drop' && JSON.stringify(e.data).includes('gilt_crucian')).length;
    if (r.outcome === 'caught') expect(inBag + onGround, 'caught fish vanished').toBeGreaterThan(0);
    expect(lineOf(h).value.phase).toBe('idle');
  }, 120_000);

  it('01:59 with a fish on: the night ends, the line resets, nothing hangs', async () => {
    const h = await setup(45);
    h.g.clock.set({ minutes: 1555 });
    await cast(h); biteNow(h);
    await h.call('fishing.hook', { seq: lineOf(h).value.seq }).catch(() => {});
    for (let i = 0; i < 40 && h.g.clock.minutes >= 1500; i++) { await h.t.flush(); h.secs(1); }
    await h.t.flush(); h.secs(3); await h.t.flush();
    expect(lineOf(h).value.phase).toBe('idle');
    expect(h.me.locked, 'angler still locked after the night').toBe(false);
  }, 180_000);

  it('cave pools in the Depths fish from the cave table', async () => {
    const h = await createIntegrationGame({ seed: 46 });
    const d = h.g.systems.get('depths');
    const f = h.g.systems.get('fishing');
    let found = 0;
    for (const floor of [12, 14, 16, 17, 18, 22, 33, 52]) {
      d.stores.shared.update((s) => { if (!s.waypoints.includes(floor)) s.waypoints.push(floor); });
      h.g.flags.set('rite.stone', true);
      d.enter(h.me, floor); await h.t.flush(); h.secs(0.5);
      const m = h.map();
      for (let y = 0; y < m.height; y++) for (let x = 0; x < m.width; x++) if (m.isWater(x, y) && f.waterAt(m.id, x, y) === 'cave') {
        const r = f.rollCatch(h.me, m.id, x, y, { noJunk: true });
        expect(['fish', 'none']).toContain(r.kind);
        if (r.kind === 'fish') { expect(h.g.content.fish.get(r.id).waters).toContain('cave'); found++; }
      }
    }
    expect(found).toBeGreaterThan(0);
  }, 180_000);
});
