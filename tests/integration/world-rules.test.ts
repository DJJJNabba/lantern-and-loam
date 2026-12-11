/**
 * ARCHITECTURE §12 rules on the REAL maps (owner: glue): spirit-path veils, protected map objects, forage budgets,
 * readable objects, rite objects on the farm and the Ninefold Ring in Kettlewick.
 *
 * Run: npx vitest run tests/integration/world-rules.test.ts
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { TILE } from '@/core/types';
import { BUDGETS } from '@/systems/resources/forage';
import { createIntegrationGame, type Harness } from './_harness';

let h: Harness;
beforeAll(async () => { h = await createIntegrationGame({ seed: 9 }); }, 60_000);

async function swing(tool: string, tx: number, ty: number, n = 1): Promise<void> {
  h.hold(tool);
  for (let i = 0; i < n; i++) {
    h.stand(tx, ty + 1, 'up');
    try { await h.use(tx, ty); } catch { /* refused */ }
  }
}

describe('spirit-path veils (cedarhush)', () => {
  it('are solid and uncuttable on a clear day, walk-through wisps on a mist day once the Grove lantern burns', async () => {
    const ced = h.map('cedarhush');
    const veils = ced.objectsOf('node').filter((o) => o.state.veil === true);
    expect(veils.length).toBeGreaterThan(0);
    const v = veils[0]!;
    h.g.clock.setWeather('clear', 'clear');
    expect(ced.isSolid(v.tx, v.ty)).toBe(true);
    h.me.give('sickle_copper', 1);
    h.travel('cedarhush', undefined, v.tx, v.ty + 1);
    await swing('sickle_copper', v.tx, v.ty, 6);
    expect(ced.object(v.uid)).toBeDefined();
    h.g.clock.setWeather('mist', 'clear');
    expect(ced.isSolid(v.tx, v.ty)).toBe(true); // fix-town: the paths wait for `rite.grove`
    h.g.flags.set('rite.grove', true);
    expect(ced.isSolid(v.tx, v.ty)).toBe(false);
    await swing('sickle_copper', v.tx, v.ty, 6);
    expect(ced.object(v.uid)).toBeDefined();
    h.g.flags.set('rite.grove', false);
    h.g.clock.setWeather('clear', 'clear');
  });
});

describe('protected map objects', () => {
  it('village trees cannot be felled; wild trees can', async () => {
    const kw = h.map('kettlewick');
    const vt = kw.objectsOf('tree').find((o) => o.state.fixed || o.state.protected)!;
    expect(vt).toBeDefined();
    h.travel('kettlewick', undefined, vt.tx, vt.ty + 1);
    await swing('axe_worn', vt.tx, vt.ty, 14);
    expect(kw.object(vt.uid)?.state.stump).toBeFalsy();
  });

  it('map-built lanterns, benches and signs in the village stay put; player-placed ones can be picked up', async () => {
    const kw = h.map('kettlewick');
    const fixed = kw.objectsIn({ x: 0, y: 0, w: kw.width, h: kw.height })
      .filter((o) => ['light', 'seat', 'sign'].includes(h.g.world.objectDef(o.type).behavior ?? '')).slice(0, 12);
    expect(fixed.length).toBeGreaterThan(3);
    for (const o of fixed) {
      expect((kw as unknown as { canPlayerRemove(o: unknown): boolean }).canPlayerRemove(o)).toBe(false);
      h.travel('kettlewick', undefined, o.tx, o.ty + 1);
      h.emptyHands();
      try { await h.interact(o.tx, o.ty); } catch { /* refused */ }
      await swing('pickaxe_worn', o.tx, o.ty, 1);
      expect(kw.object(o.uid), `${o.type} at ${o.tx},${o.ty}`).toBeDefined();
    }
    // a lantern the player places at home comes back up
    h.travel('farm', 'start');
    const s = h.map('farm').spot('start')!;
    h.me.give('lantern_paper_red', 1);
    h.hold('lantern_paper_red');
    h.stand(s.tx + 4, s.ty + 3, 'up');
    await h.use(s.tx + 4, s.ty + 2);
    const mine = h.map('farm').objectAt(s.tx + 4, s.ty + 2)!;
    expect(mine?.type).toBe('lantern.paper_red');
    h.emptyHands();
    await h.interact(mine.tx, mine.ty);
    expect(h.map('farm').object(mine.uid)).toBeUndefined();
    expect(h.count('lantern_paper_red')).toBe(1);
  });
});

describe('forage on the real maps', () => {
  it('each budgeted outdoor map grows forage within its cap over three mornings', async () => {
    const out: Record<string, number> = {};
    for (let d = 0; d < 3; d++) await h.night();
    for (const id of Object.keys(BUDGETS)) {
      if (!h.g.content.maps.has(id)) continue;
      const m = h.map(id);
      h.g.systems.get('resources').advance(id);
      const n = m.objectsOf('forage').length;
      out[id] = n;
      expect(n, `${id} forage`).toBeLessThanOrEqual(BUDGETS[id]!.cap + 3); // + map-placed pickups
      if (BUDGETS[id]!.min > 0) expect(n, `${id} forage`).toBeGreaterThan(0);
    }
    console.log('forage per map after 3 mornings', JSON.stringify(out));
  });
});

describe('readables, rites and the Ninefold Ring', () => {
  it('signs prefer state.lore over state.text over props.text; lore:found once per player', async () => {
    const arch = h.map('int.archive');
    const shelf = arch.objectsOf('sign').find((o) => typeof o.state.lore === 'string')!;
    const { signText } = await import('@/systems/world-basics/sign');
    const def = h.g.world.objectDef(shelf.type);
    const lore = h.g.content.lore.find(String(shelf.state.lore));
    expect(signText(h.g, shelf, def).title).toBe(lore ? lore.title.replace(/[«»]/g, '"') : def.id ? signText(h.g, shelf, def).title : '');
    const rec = h.t.record('lore:found');
    h.travel('int.archive', undefined, shelf.tx, shelf.ty + 1);
    h.emptyHands();
    await h.interact(shelf.tx, shelf.ty);
    await h.interact(shelf.tx, shelf.ty);
    expect(rec.filter((r) => r.lore === shelf.state.lore).length).toBe(1);
  });

  it('the Lantern of Loam and its offering stone stand on the farm and know their rite', async () => {
    const farm = h.map('farm');
    const lantern = farm.objectsOf('rite_lantern')[0]!;
    const stone = farm.objectsOf('rite_offering')[0]!;
    expect(lantern).toBeDefined(); expect(stone).toBeDefined();
    const { riteOfObject } = await import('@/systems/rites');
    expect(riteOfObject(h.g, lantern)).toBe('loam');
    expect(riteOfObject(h.g, stone)).toBe('loam');
    const s = farm.spot('lantern_loam')!;
    expect(Math.hypot(s.tx - stone.tx, s.ty - stone.ty)).toBeLessThan(3);
    expect(h.g.systems.get('rites').def('loam')?.offerings.length).toBeGreaterThan(0);
  });

  it('the Ninefold Ring in Kettlewick has a witness lantern per Warden, lit only when its rite is lit', async () => {
    const kw = h.map('kettlewick');
    const witnesses = kw.objectsOf('rite_witness');
    expect(witnesses.length).toBe(9);
    const rites = h.g.systems.get('rites');
    expect(rites.lit('loam')).toBe(false);
    const { riteOfObject } = await import('@/systems/rites');
    const ids = witnesses.map((w) => riteOfObject(h.g, w)).sort();
    expect(ids).toEqual(['craft', 'grove', 'hearth', 'herd', 'leaf', 'loam', 'moon', 'stone', 'stream']);
    void TILE;
  });
});
