import { describe, expect, it } from 'vitest';
import type { ItemDef } from '@/core/schema/item';
import type { UseCtx } from '@/core/world';
import { fakePlayer, makeWorldTestGame } from './testing';

const setup = () => {
  const t = makeWorldTestGame({ objects: [{ id: 'barrel', behavior: 'barrel' }] });
  const m = t.world.map('dev.sample');
  const me = t.world.spawn({ kind: 'player', mapId: 'dev.sample', x: 10 * 16 + 8, y: 22 * 16 + 14 });
  const ctx = (tx: number, ty: number, extra: Partial<UseCtx> = {}): UseCtx => ({
    game: t.game, player: fakePlayer(me), map: m, tx, ty, px: tx * 16 + 8, py: ty * 16 + 8, facing: 'right',
    stack: null, item: null, tool: null, charge: 0, ...extra,
  });
  return { ...t, m, me, ctx };
};
const seeds = { id: 'seed_x', name: 'Seed', description: '', category: 'seed', price: 1 } as unknown as ItemDef;

describe('interaction dispatch', () => {
  it('asks entity, then object behaviour, then tile handlers; first true wins', () => {
    const { world, m, ctx } = setup();
    const log: string[] = [];
    let entityAnswer = false, objectAnswer = false;
    world.entityKinds.register({ id: 'npc', onInteract: () => { log.push('entity'); return entityAnswer; } });
    world.behaviors.register({ id: 'barrel', onInteract: () => { log.push('object'); return objectAnswer; } });
    world.onInteract(() => { log.push('tile-low'); return true; }, -5);
    world.onInteract(() => { log.push('tile-high'); }, 5);
    m.placeObject('barrel', 12, 22);
    world.spawn({ kind: 'npc', mapId: 'dev.sample', x: 12 * 16 + 8, y: 22 * 16 + 12 });

    expect(world.dispatchInteract(ctx(12, 22))).toBe(true);
    expect(log).toEqual(['entity', 'object', 'tile-high', 'tile-low']);
    log.length = 0; objectAnswer = true;
    world.dispatchInteract(ctx(12, 22));
    expect(log).toEqual(['entity', 'object']);
    log.length = 0; entityAnswer = true;
    world.dispatchInteract(ctx(12, 22));
    expect(log).toEqual(['entity']);
  });

  it('does not target the acting player and fills ctx.object / ctx.entity', () => {
    const { world, m, ctx, me } = setup();
    let seen: UseCtx | undefined;
    world.entityKinds.register({ id: 'player', onUse: () => true });
    world.onTool('hoe', (c) => { seen = c; return true; });
    m.placeObject('barrel', 11, 22);
    expect(world.dispatchUse(ctx(11, 22, { tool: 'hoe' }))).toBe(true);
    expect(seen?.object?.type).toBe('barrel');
    expect(seen?.entity).toBeUndefined();
    expect(me.kind).toBe('player');
  });

  it('routes tools by kind and items by predicate, by priority, and handlers can unsubscribe', () => {
    const { world, ctx } = setup();
    const log: string[] = [];
    world.onTool('axe', () => { log.push('axe'); return true; });
    const off = world.onTool('hoe', () => { log.push('hoe-hi'); return true; }, 10);
    world.onTool('hoe', () => { log.push('hoe'); return true; });
    world.onItem((d) => d.category === 'seed', () => { log.push('seed'); return true; });
    world.onItem(() => false, () => { log.push('never'); return true; }, 100);
    world.dispatchUse(ctx(3, 25, { tool: 'hoe' }));
    off();
    world.dispatchUse(ctx(3, 25, { tool: 'hoe' }));
    world.dispatchUse(ctx(3, 25, { item: seeds, stack: { id: 'seed_x', qty: 1 } }));
    expect(world.dispatchUse(ctx(3, 25, { tool: 'pickaxe' }))).toBe(false);
    expect(log).toEqual(['hoe-hi', 'hoe', 'seed']);
  });

  it('dispatch is authority-only', () => {
    const { ctx, setMode, world } = setup();
    setMode('guest');
    expect(() => world.dispatchUse(ctx(1, 1))).toThrow(/authority/);
  });
});
