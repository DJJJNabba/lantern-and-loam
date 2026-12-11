/** Final fix wave (fix-engine): Y-04 entity id drift, QT-E1 walk grids follow outside passability rules. */
import { describe, expect, it } from 'vitest';
import type { Json } from '@/core/types';
import { makeWorldTestGame } from './testing';
import type { World } from './world';

describe('Y-04: entity ids do not drift across save -> load', () => {
  it('the saved counter clears the saved entities only; transient respawns do not push it up', () => {
    const a = makeWorldTestGame({ seed: 3 });
    a.world.map('dev.sample');
    const npc = a.world.spawn({ kind: 'npc', mapId: 'dev.sample', x: 60, y: 60 });
    a.world.spawn({ kind: 'player', mapId: 'dev.sample', x: 80, y: 80 });
    let saved = JSON.parse(JSON.stringify(a.saveAll())) as Record<string, Json>;
    const first = (saved.world as { nextEntity: number }).nextEntity;
    expect(first).toBe(npc.id + 1);
    for (let i = 0; i < 5; i++) {
      const b = makeWorldTestGame({ seed: 3 });
      b.loadAll(saved);
      b.world.map('dev.sample');
      b.world.spawn({ kind: 'player', mapId: 'dev.sample', x: 80, y: 80 }); // the avatar respawns on every load
      saved = JSON.parse(JSON.stringify(b.saveAll())) as Record<string, Json>;
    }
    expect((saved.world as { nextEntity: number }).nextEntity).toBe(first);
  });
});

describe('QT-E1: addWalkKey', () => {
  it('a passability rule outside the map (weather, a flag) rebuilds the cached A* grid when its key changes', () => {
    let open = false;
    const t = makeWorldTestGame({ seed: 1, objects: [{ id: 'veil', solid: true, behavior: 'veil' }] });
    const w = t.world as World;
    w.behaviors.register({ id: 'veil', solid: () => !open });
    const m = w.map('dev.sample');
    // a wall of veils across a corridor: find two free tiles with a column between them
    let row = -1;
    for (let y = 2; y < m.height - 2 && row < 0; y++) {
      let ok = true;
      for (let x = 0; x < m.width && ok; x++) if (!m.isFree(x, y)) ok = false;
      if (ok) row = y;
    }
    expect(row).toBeGreaterThan(0);
    // wall off everything above and below the row except a veil gate in the middle of a vertical cut
    const cut = Math.floor(m.width / 2);
    for (let y = 0; y < m.height; y++) if (m.isFree(cut, y) && !m.objectAt(cut, y)) m.placeObject('veil', cut, y);
    const from = { tx: cut - 3, ty: row }, to = { tx: cut + 3, ty: row };
    expect(w.findPath('dev.sample', from, to)).toBeNull();
    open = true;
    expect(m.isSolid(cut, row)).toBe(false);
    expect(w.findPath('dev.sample', from, to)).toBeNull(); // stale grid: nobody told the world
    const off = w.addWalkKey(() => (open ? 1 : 0));
    expect(w.findPath('dev.sample', from, to)).not.toBeNull();
    open = false;
    expect(w.findPath('dev.sample', from, to)).toBeNull();
    off();
  });
});
