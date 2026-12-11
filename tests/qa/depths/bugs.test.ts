/**
 * Regression tests for bugs found by qa-depths (each one failed before its fix). See docs/qa/depths.md.
 */
import { describe, expect, it } from 'vitest';
import { TILE } from '@/core/types';
import { runtimeOf } from '@/systems/combat';
import { applyStatus } from '@/systems/combat/hurt';
import { createIntegrationGame } from '../../integration/_harness';
import { BAND_LOADOUT, equip } from './_delver';

async function onFloor(floor: number, seed = 5) {
  const h = await createIntegrationGame({ seed });
  h.g.flags.set('rite.stone', true);
  equip(h, BAND_LOADOUT[Math.min(5, Math.floor((floor - 1) / 10))]!);
  h.g.systems.get('depths').stores.shared.update((s) => { if (!s.waypoints.includes(floor)) s.waypoints.push(floor); });
  h.g.systems.get('depths').enter(h.me, floor);
  await h.t.flush(); h.secs(1); await h.t.flush();
  return h;
}

describe('qa-depths regressions', () => {
  it('QD-01: killing a boss\'s adds never opens the stairs while the boss lives (combat:floorCleared on boss floors)', async () => {
    for (const floor of [10, 30]) {
      const h = await onFloor(floor);
      const m = h.map();
      const boss = m.entities.find((e) => e.kind === 'monster' && e.data.boss !== undefined);
      expect(boss, `boss on ${floor}`).toBeTruthy();
      // the last "regular" (an add) falls, again and again: 50 % each time before the fix
      for (let i = 0; i < 12; i++) h.g.events.emit('combat:floorCleared' as never, { mapId: m.id, x: boss!.x, y: boss!.y + 40 } as never);
      await h.t.flush();
      expect(m.objectsOf('depths.stairs_down'), `stairs on ${floor} with the boss alive`).toHaveLength(0);
    }
  }, 120_000);

  it('QD-03: ground monsters walk around rocks instead of pressing into them forever (hop + chase)', async () => {
    for (const id of ['mossling', 'tallow_crawler', 'prism_mite']) {
      const h = await createIntegrationGame({ seed: 7 });
      h.travel('dev.arena', 'west');
      await h.t.flush(); h.secs(0.3);
      const g = h.g;
      const map = g.world.map('dev.arena');
      const rt = runtimeOf(g)!;
      g.systems.get('combat').setGodmode(h.me.id, true);
      // a 5-wide row of rocks between the player (10,20) and the monster (10,16)
      h.stand(10, 20, 'up');
      for (let x = 8; x <= 12; x++) { const o = map.objectAt(x, 18); if (o) map.removeObject(o); map.placeObject('depths.rock_cellar', x, 18); }
      const m = rt.spawnMonster!('dev.arena', id, 10 * TILE + 8, 16 * TILE + 12, { awake: true })!;
      let closest = 999;
      for (let i = 0; i < 60 * 14; i++) { h.t.frames(1); closest = Math.min(closest, Math.hypot(m.x - h.me.entity.x, m.y - h.me.entity.y)); }
      expect(closest, `${id} never got round the rocks`).toBeLessThan(26);
    }
  }, 120_000);

  it('QD-04 (blocker): after a boss falls, a new descent from its waypoint still has a guardian (echo) and a way down', async () => {
    const h = await onFloor(10, 21);
    const rt = runtimeOf(h.g)!;
    const live = () => h.map().entities.filter((e) => e.kind === 'monster' && Number(e.data.hp) > 0);
    const boss = live().find((e) => e.data.boss !== undefined)!;
    expect(boss).toBeTruthy();
    const { damageMonster } = await import('@/systems/combat/mobs');
    const { bossReady } = await import('@/systems/combat/dev');
    bossReady(h.g, boss);
    damageMonster(rt, boss, { dmg: 99999, by: h.me });
    h.secs(4); await h.t.flush();
    expect(h.g.flags.has('depths.boss.brine_crock')).toBe(true);
    const { surface } = await import('./_descent');
    await surface(h);
    h.g.systems.get('depths').enter(h.me, 10);
    await h.t.flush(); h.secs(1.5); await h.t.flush();
    const echo = live().find((e) => e.data.boss !== undefined);
    expect(echo, 'no guardian on floor 10 of the new descent: no boss, no stairs, no way down').toBeTruthy();
    expect(echo!.data.echo).toBe(1);
  }, 120_000);

  it('QD-05: a floor that unloads and rebuilds in the same descent keeps its surviving monsters (none stacked, beaten bosses stay beaten)', async () => {
    const h = await onFloor(3, 8);
    const d = h.g.systems.get('depths');
    const rt = runtimeOf(h.g)!;
    const { damageMonster } = await import('@/systems/combat/mobs');
    const mons = () => h.g.world.loaded().find((m) => m.id === 'depths:3')?.entities.filter((e) => e.kind === 'monster' && Number(e.data.hp) > 0) ?? [];
    const n0 = mons().length;
    expect(n0).toBeGreaterThan(1);
    damageMonster(rt, mons()[0]!, { dmg: 9999, by: h.me });
    h.secs(2); await h.t.flush();
    d.enter(h.me, 1); await h.t.flush(); h.secs(1);
    const { UNLOAD_GRACE } = await import('@/systems/depths/travel');
    h.secs(UNLOAD_GRACE + 3); await h.t.flush();
    expect(h.g.world.loaded().some((m) => m.id === 'depths:3')).toBe(false);
    d.enter(h.me, 3); await h.t.flush(); h.secs(1.5); await h.t.flush();
    const after = mons();
    expect(after.length, 'survivors respawn on rebuild').toBe(n0 - 1);
    for (let i = 0; i < after.length; i++) for (let j = i + 1; j < after.length; j++) expect(Math.hypot(after[i]!.x - after[j]!.x, after[i]!.y - after[j]!.y)).toBeGreaterThan(2);
  }, 180_000);

  it('QD-06 (major): the boss chest never walls the player in (floor 20: Gutterwhisker falls at an island tip)', async () => {
    const h = await onFloor(20, 3);
    const rt = runtimeOf(h.g)!;
    const m = h.map();
    const b = m.spot('boss')!;
    const boss = m.entities.find((e) => e.kind === 'monster' && e.data.boss !== undefined)!;
    const { bossReady } = await import('@/systems/combat/dev');
    const { damageMonster } = await import('@/systems/combat/mobs');
    bossReady(h.g, boss);
    h.stand(b.tx - 5, b.ty - 1, 'up');                     // the tip of the north-west island
    h.g.world.teleport(boss, m.id, (b.tx - 5) * TILE + 8, (b.ty - 2) * TILE + 12);
    damageMonster(rt, boss, { dmg: 99999, by: h.me });
    h.secs(3); await h.t.flush();
    const stairs = m.objectsOf('depths.stairs_down')[0]!;
    expect(stairs).toBeTruthy();
    const e = h.me.entity;
    const path = h.g.world.findPath(m.id, { tx: Math.floor(e.x / TILE), ty: Math.floor((e.y - 1) / TILE) }, { tx: stairs.tx, ty: stairs.ty }, { maxSteps: 6000, allowAdjacent: true });
    expect(path, 'stranded: the reward chest blocks the only way off the island').not.toBeNull();
  }, 120_000);

  it('QD-17: a prism mite that dies against a wall never splits into the wall', async () => {
    const h = await createIntegrationGame({ seed: 9 });
    h.travel('dev.arena', 'west');
    await h.t.flush(); h.secs(0.3);
    const g = h.g;
    const rt = runtimeOf(g)!;
    const map = g.world.map('dev.arena');
    const { damageMonster } = await import('@/systems/combat/mobs');
    // hug the west wall of the hall (x = 1 is wall, x = 2 floor)
    const m = rt.spawnMonster!('dev.arena', 'prism_mite', 2 * TILE + 3, 20 * TILE + 12, { awake: true })!;
    damageMonster(rt, m, { dmg: 999, by: h.me });
    h.t.frames(2);
    const kids = map.entities.filter((e) => e.kind === 'monster' && e.data.m === 'prism_mite' && e !== m);
    expect(kids.length).toBeGreaterThan(0);
    for (const k of kids) expect(map.isSolid(Math.floor(k.x / TILE), Math.floor((k.y - 1) / TILE)), `split at ${Math.round(k.x)},${Math.round(k.y)}`).toBe(false);
  }, 60_000);

  it('QD-02: a 0.6 slow really walks at 60 % (combat used 8 %/speed point, the controller reads 5 %)', async () => {
    const h = await onFloor(12);
    const rt = runtimeOf(h.g)!;
    applyStatus(rt, h.me, 'slow', 3, 0.6);
    h.t.frames(20);
    const mult = 1 + Math.max(-0.5, Math.min(1, h.me.stat('speed') * 0.05));
    expect(mult).toBeGreaterThan(0.55);
    expect(mult).toBeLessThan(0.65);
    applyStatus(rt, h.me, 'drowsy', 3);
    h.t.frames(20);
    const m2 = 1 + Math.max(-0.5, Math.min(1, h.me.stat('speed') * 0.05));
    expect(m2).toBeLessThan(0.65);
    void TILE;
  }, 60_000);
});
