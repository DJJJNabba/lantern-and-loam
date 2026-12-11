// C4 - the tea chain in a lantern-lit tea shed: withering rack -> rolling table -> oxidation basket -> firing pan, all
// working; on each beat the next machine finishes (real ready flag: chime + sparkle + product bubble), the camera
// tracking left to right; the farmer lifts the finished black tea off the firing pan (item pop + sparkle).
import { defineShot, ease, key } from '../shot';
import { TILE } from '@/core/types';

const ROW_Y = 4;
const MACHINES: [string, number, string, number, string?][] = [
  // object id, tile x, input item, qty, fuel/extra
  ['machine.withering_rack', 2, 'tea_leaf', 3],
  ['machine.rolling_table', 5, 'withered_leaf', 1],
  ['machine.oxidation_basket', 9, 'rolled_leaf', 1],
  ['machine.firing_pan', 12, 'oxidised_leaf_full', 1, 'wood'],
];
const BEATS = [0, 36, 72, 108];
const COLLECT_F = 126;

export default defineShot({
  id: 'c4_teacraft',
  params: 'map=farm&spot=start&time=1950&season=summer&day=9&weather=clear&freeze=1&hud=0&marker=0',
  seconds: 2.4,
  worldScale: 20,
  ambience: { fire: 0.35, 'night.hush': 0.25, crickets: 0.1 },
  async setup(t) {
    const g = t.game;
    await t.until(() => g.world.current?.id === 'farm');
    const b = g.systems.get('building');
    let bid = b.homes().find((h) => h.id === 'tea_shed')?.bid ?? null;
    if (!bid) { bid = b.placeNow('tea_shed', 'farm', 11, 60); b.finishNow(); }
    const map = b.ensureInterior(bid!)!;
    const me = g.player;
    const entry = map.spot('entry')!;
    g.world.teleport(me.entity, map.id, entry.tx * TILE + 8, entry.ty * TILE + 12, 'up');
    await t.until(() => g.world.current?.id === map.id);
    await g.net.call('player.hotbar', { slot: 11 });
    const T = (): number => g.clock.dayIndex * 1440 + g.clock.minutes;
    const objs: number[] = [];
    for (const [id, x, input, qty, fuel] of MACHINES) {
      const o = map.objectAt(x, ROW_Y) ?? map.placeObject(id, x, ROW_Y);
      if (!o) { console.error('PROBE cannot place', id); continue; }
      me.give(input, qty, { silent: true });
      if (fuel) me.give(fuel, 1, { silent: true });
      g.world.teleport(me.entity, map.id, x * TILE + 8, (ROW_Y + 2) * TILE - 2, 'up');
      const slot = me.inventory.slots.findIndex((s) => s?.id === input);
      try { await g.net.call('crafting.load', { map: map.id, uid: o.uid, slot }); } catch (e) { console.error('PROBE load', id, String(e)); }
      objs.push(o.uid);
    }
    // time the finishes: machine k is done after the (k+1)th ten-minute tick
    const now = T();
    objs.forEach((uid, k) => {
      const o = map.object(uid)!;
      const dur = Number(o.state.doneAt) - Number(o.state.startedAt);
      const doneAt = now + 10 * (k + 1);
      const patch: Record<string, number> = { startedAt: doneAt - dur, doneAt };
      if (o.type === 'machine.oxidation_basket') patch.stage = 0;   // already past the oolong stage; the full one lands on the beat
      map.patchObject(o, patch);
    });
    // the farmer waits by the firing pan
    g.world.teleport(me.entity, map.id, 13 * TILE + 9, (ROW_Y + 1) * TILE - 2, 'left');
    me.entity.facing = 'left';
    const wv = (g as unknown as { worldview?: { setHighlight?(h: unknown): void } }).worldview;
    if (wv?.setHighlight) { wv.setHighlight({ mapId: '-', tx: -999, ty: -999 }); wv.setHighlight = () => undefined; }
    t.s.map = map.id;
    t.cam.hold(5.6 * TILE, (ROW_Y + 0.4) * TILE);
  },
  preroll: 0.5,
  frame(t, i) {
    const g = t.game;
    const b = BEATS.indexOf(i);
    if (b >= 0) { g.clock.advance(10); t.mark(`done${b}`); }
    if (i === COLLECT_F) {
      void g.net.call('player.interact', { tx: 12, ty: ROW_Y, facing: 'left' }).catch((e) => console.error('PROBE collect', String(e)));
      t.mark('collect');
    }
    const k = i / t.frames;
    t.cam.x = key(i, [[0, 5.6 * TILE], [36, 6.6 * TILE], [72, 8.6 * TILE], [108, 10.2 * TILE], [143, 10.5 * TILE]], ease.inOut);
    t.cam.y = (ROW_Y + 0.4) * TILE;
    void k;
  },
  look(t, i) {
    return { zoom: 1.04 + 0.05 * ease.smooth(i / t.frames), drift: 1, bloom: 0.45, streak: 0.2, vignette: 0.4 };
  },
});
