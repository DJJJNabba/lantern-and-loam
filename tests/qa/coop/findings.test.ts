/**
 * Open co-op findings as minimal failing tests (`it.fails` = the bug is still there; flip to `it` when fixed).
 * Ids match docs/qa/coop.md.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { createCoop, type Coop } from './_coop';

let c: Coop | null = null;
afterEach(() => { c?.close(); c = null; });

describe('open co-op findings', () => {
  // QA-COOP-01 (shops): shops.visit without `at` has no reach check, so any client can open a visit and buy from the
  // farm (the shared wallet pays). Expected: a visit needs the player at the counter (map + distance).
  it('QA-COOP-01 a guest on the farm cannot start a shop visit', async () => {
    c = await createCoop({ guests: 1 });
    c.host.g.clock.set({ minutes: 11 * 60 });
    await c.pump(4);
    const shops = c.host.g.systems.get('shops');
    const open = c.host.g.content.shops.all().find((d) => shops.isOpenNow(d.id));
    expect(open).toBeTruthy();
    const r = await c.act(c.guest, 'shops.visit', { shop: open!.id });
    expect(r.ok).toBe(false);
  }, 60000);

  // QA-COOP-02 (players/glue3): sleeping while the previous night's pipeline is still finishing (autosave + fade-in,
  // ~1 s after the morning starts) is accepted (asleep=true) but checkAllAsleep() returns early on `endingDay`
  // and nothing re-checks afterwards: everyone lies in bed and the day only ends at 02:00.
  it('QA-COOP-02 going to bed during the morning fade still ends the day', async () => {
    c = await createCoop({ guests: 1 });
    // hold the morning fade-in open so the night pipeline is reliably still running when everyone goes back to bed
    const clock = c.host.g.clock as unknown as { endingDay: boolean; hooks: { fadeIn?: () => unknown } };
    const orig = clock.hooks.fadeIn;
    let release: () => void = () => {};
    clock.hooks.fadeIn = () => new Promise<void>((r) => { release = r; });
    for (const p of c.all) await c.act(p, 'player.sleep', {});
    for (let i = 0; i < 400 && c.host.g.clock.dayIndex === 0; i++) { await c.pump(2); await c.host.t.flush(); }
    expect(c.host.g.clock.dayIndex).toBe(1);
    // straight back to bed the moment the morning starts (autosave + fade-in still running)
    expect(clock.endingDay).toBe(true);
    for (const p of c.all) await c.act(p, 'player.sleep', {});
    clock.hooks.fadeIn = orig;
    release();
    for (let i = 0; i < 400 && c.host.g.clock.dayIndex === 1; i++) { await c.pump(2); await c.host.t.flush(); }
    // first night done, players slept as soon as possible after it (while ending was still true in night 1)
    expect(c.host.g.clock.dayIndex).toBe(2);
  }, 120000);

  // QA-COOP-06 (depths): depths.enter has no location check: any client anywhere can teleport into floor 1
  // (or any lit waypoint floor). Expected: the mine mouth / lodge lantern rack / a Depths floor only.
  it('QA-COOP-06 depths.enter is refused away from the Hollow Stair', async () => {
    c = await createCoop({ guests: 1 });
    const r = await c.act(c.guest, 'depths.enter', { floor: 1 });
    expect(r.ok).toBe(false);
  }, 60000);
});
