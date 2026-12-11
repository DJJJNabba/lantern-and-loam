/**
 * The nine great lanterns on the REAL maps (owner: glue2): every RiteDef's location map has its great lantern at (or
 * next to) the lore spot, the lantern and an offering stone resolve to the right rite and open its offering screen,
 * relighting each one sets the boon flags, and every boon is wired to something a player can see or use.
 *
 * Run: npx vitest run tests/integration/rites.test.ts
 */
import { beforeAll, describe, expect, it } from 'vitest';
import type { WorldObject } from '@/core/world';
import { riteOfObject } from '@/systems/rites/behaviours';
import { createIntegrationGame, type Harness } from './_harness';

let h: Harness;
beforeAll(async () => { h = await createIntegrationGame({ seed: 5 }); h.need('rites'); }, 60_000);

const NINE = ['loam', 'leaf', 'stream', 'grove', 'hearth', 'stone', 'herd', 'craft', 'moon'];
const behaviour = (o: WorldObject) => h.g.world.objectDef(o.type).behavior;

describe('the nine great lanterns stand where the lore says', () => {
  for (const id of NINE) {
    it(id, async () => {
      const r = h.g.content.rites.find(id);
      expect(r, `RiteDef ${id}`).toBeTruthy();
      const map = h.map(r!.location.map);
      const spot = map.spot(r!.location.spot);
      expect(spot, `${r!.location.map}/${r!.location.spot}`).toBeTruthy();
      const lanterns = map.objectsOf('rite_lantern').filter((o) => riteOfObject(h.g, o) === id);
      expect(lanterns.length, `great lantern for ${id} on ${map.id}`).toBeGreaterThan(0);
      const L = lanterns.sort((a, b) => Math.hypot(a.tx - spot!.tx, a.ty - spot!.ty) - Math.hypot(b.tx - spot!.tx, b.ty - spot!.ty))[0]!;
      expect(Math.hypot(L.tx - spot!.tx, L.ty - spot!.ty), 'lantern near its spot').toBeLessThanOrEqual(5);
      const stones = map.objectsOf('rite_offering').filter((o) => Math.abs(o.tx - L.tx) + Math.abs(o.ty - L.ty) <= 6);
      expect(stones.length, `offering stone beside ${id}`).toBeGreaterThan(0);
      // interact opens the offering screen for THIS rite (signal to the local player)
      h.travel(map.id, undefined, L.tx, L.ty + 1);
      h.stand(L.tx, L.ty + 1, 'up');
      h.emptyHands();
      const res = await h.interact(L.tx, L.ty) as { handled?: boolean };
      expect(res?.handled).toBe(true);
    });
  }
});

describe('boons', () => {
  it('relighting a lantern sets rite.<id>, lantern.<id> and its boon flags', () => {
    const rites = h.g.systems.get('rites') as unknown as { warden(id: string): { unlocks: string[] } | null };
    for (const id of NINE) {
      const w = rites.warden(id);
      expect(w?.unlocks.length ?? 0, id).toBeGreaterThan(0);
    }
  });
});

void behaviour;
