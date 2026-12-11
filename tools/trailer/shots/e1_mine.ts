// E1 — mining in the Root Cellars: three pickaxe hits on a copper vein on the beats, it breaks on the fourth.
import { defineShot, ease, lerp } from '../shot';
import type { WorldObject } from '@/core/world';

export default defineShot({
  id: 'e1_mine',
  params: 'map=hollow_stair&time=1100&freeze=1&hud=0&marker=0&seed=11&give=pickaxe_worn:1,hand_lantern:1',
  seconds: 2.4,
  worldScale: 8,
  ambience: { 'cave.earthy': 0.7 },
  async setup(t) {
    const g = t.game;
    const api = g.systems.get('depths');
    api.enter(g.player, 6);
    await t.until(() => g.world.current.id === 'depths:6');
    await t.wait(1.2);
    t.cmd('godmode on');
    t.cmd('killall');
    const map = g.world.current;
    const v = (g as unknown as { worldview?: { setHighlight(h: unknown): void } }).worldview;
    if (v) { v.setHighlight({ mapId: '-', tx: -99, ty: -99 }); v.setHighlight = () => {}; }
    // a copper vein with free floor to its left: the player works it side-on
    const stairs = map.objectsOf('depths.stairs_down');
    const veins = map.objectsOf('depths.vein_copper').filter((o) => map.isFree(o.tx - 1, o.ty) && map.isFree(o.tx - 2, o.ty) && !stairs.some((s) => Math.abs(s.tx - o.tx) < 6 && Math.abs(s.ty - o.ty) < 4));
    const node = veins[0] as WorldObject;
    t.s.node = node.uid;
    const p = g.player;
    const slot = p.inventory.slots.findIndex((s) => s?.id === 'pickaxe_worn');
    await g.net.call('player.hotbar', { slot });
    g.world.teleport(p.entity, map.id, (node.tx - 1) * 16 + 8, node.ty * 16 + 13, 'right');
    t.s.x = node.tx * 16; t.s.y = node.ty * 16;
    t.cam.hold(node.tx * 16 - 6, node.ty * 16 + 2);
    await t.wait(0.4);
  },
  preroll: 0.4,
  frame(t, i) {
    if (i === 0) {
      // the first impact lands ON frame 0: the swing starts 8 game frames before filming
      t.hold('use', true); t.advance(1 / 60); t.hold('use', false); t.advance(7 / 60);
    }
    if (i === 28 || i === 64 || i === 100) t.press('use');
    if (i === 0 || i === 36 || i === 72) t.mark('pick_hit');
    if (i === 108) t.mark('vein_breaks');
    t.cam.x = (t.s.x as number) - 4 + i * 0.04;
  },
  look(t, i) {
    // a small punch-in on every impact (beats), bigger on the break
    const b = i % 36, big = i >= 108 ? 1.8 : 1;
    const kick = 0.025 * big * Math.exp(-b / 5);
    return { zoom: lerp(1.62, 1.72, ease.smooth(i / t.frames)), roll: kick * 0.15, drift: 1, exposure: 1.12 + kick * 2, bloom: 0.5 + kick * 6, vignette: 0.42 };
  },
});
