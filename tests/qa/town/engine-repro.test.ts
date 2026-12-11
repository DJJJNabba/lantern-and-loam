/**
 * Minimal reproductions of issues outside qa-town's fix rights (owner noted per test). `it.fails` = the bug is
 * still there; when it is fixed the test starts failing → flip it to `it`.
 *
 * Run: npx vitest run tests/qa/town/engine-repro.test.ts
 */
import { beforeAll, describe, expect, it } from 'vitest';
import type { Game } from '@/core/game';
import { flood, harness, spotReached } from './_town';

let g: Game;
beforeAll(async () => { g = (await harness(3)).g; }, 120_000);

describe('engine/world (owner glue3)', () => {
  // QT-E1: A* walk grids are cached on map.walkVersion, which a weather change does not bump. Spirit-path veils are
  // solid() only off mist days (resources), so a map whose grid was built on a clear day keeps the veils closed for
  // villager paths on mist days (Sable never walks into the Spirit Glade while anyone watches; unwatched she snaps).
  it('a mist day opens the spirit-path veils for findPath too (walk grid follows weather)', () => {
    const m = g.world.map('cedarhush');
    const from = m.spot('spirit_path.end')!;
    const warp = m.warps.find((w) => w.to.map === 'spirit_glade')!;
    const to = { tx: warp.area.x, ty: warp.area.y };
    g.clock.setWeather('clear');
    expect(g.world.findPath('cedarhush', from, to, { maxSteps: 40000 })).toBeNull(); // veil closed: fine
    g.clock.setWeather('mist');
    // fix-town: the paths part only once the Grove lantern burns (rite.grove); the flag is a walk key too
    expect(g.world.findPath('cedarhush', from, to, { maxSteps: 40000 })).toBeNull();
    g.flags.set('rite.grove', true);
    const veil = m.objectsOf('node.bramble').find((o) => o.state.veil === true)!;
    expect(m.isSolid(veil.tx, veil.ty)).toBe(false); // the veil itself is open in mist ...
    expect(spotReached(m, flood(m, [from]), to)).toBe(''); // ... a live flood walks through to the glade warp ...
    expect(g.world.findPath('cedarhush', from, to, { maxSteps: 40000 })).not.toBeNull(); // ... but A* still says no
    g.flags.set('rite.grove', false);
    g.clock.setWeather('clear');
  });
});
