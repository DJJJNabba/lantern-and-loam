// E6c — a waypoint lantern in a lantern hall of the Vaults catches on the half-beat: flame, glow, the shrine revealed.
import { defineShot, ease, lerp } from '../shot';
import type { WorldObject } from '@/core/world';

export default defineShot({
  id: 'e6_waypoint',
  params: 'map=hollow_stair&time=1100&freeze=1&hud=0&marker=0&seed=11',
  seconds: 1.2,
  worldScale: 8,
  ambience: { 'cave.stone': 0.7 },
  async setup(t) {
    const g = t.game;
    const api = g.systems.get('depths');
    api.enter(g.player, 25);
    await t.until(() => g.world.current.id === 'depths:25');
    await t.wait(1.2);
    t.cmd('godmode on');
    t.cmd('killall');
    const map = g.world.current;
    const ui = g.ui as unknown as { toast: unknown; toasts: { draw(): void } };
    ui.toast = () => {}; ui.toasts.draw = () => {};
    const v = (g as unknown as { worldview?: { setHighlight(h: unknown): void } }).worldview;
    if (v) { v.setHighlight({ mapId: '-', tx: -99, ty: -99 }); v.setHighlight = () => {}; }
    const wp = map.objectsOf('waypoint')[0] as WorldObject;
    t.s.wp = wp.uid;
    const side = map.isFree(wp.tx + 1, wp.ty + 1) ? 1 : -1;
    const p = g.player;
    const wx = wp.tx * 16 + 8, wy = wp.ty * 16 + 12;
    t.s.gx = wx + side * 18; t.s.gy = wy + 18;
    g.world.teleport(p.entity, map.id, wx + side * 34, wy + 32, 'up');
    t.cam.hold(wx + side * 8, wy - 2);
  },
  preroll: 0.2,
  frame(t, i) {
    const g = t.game, e = g.player.entity;
    const dx = (t.s.gx as number) - e.x, dy = (t.s.gy as number) - e.y, d = Math.hypot(dx, dy);
    if (i < 16 && d > 1.2) t.move(dx / d, dy / d); else { t.move(0, 0); if (i < 30) e.facing = 'up'; }
    if (i === 18) {
      const o = g.world.current.object(t.s.wp as number)!;
      g.net.call('player.interact', { tx: o.tx, ty: o.ty }).then((r) => { if (!(r as { handled?: boolean }).handled) t.mark('light refused'); }, (err) => t.mark('light failed ' + String(err)));
      t.mark('waypoint_lit');
    }
  },
  look(t, i) {
    const k = ease.out((i - 18) / 30), on = i >= 18 ? 1 : 0, pop = on * Math.exp(-(i - 18) / 10);
    return { zoom: lerp(1.85, 1.95, ease.smooth(i / t.frames)), drift: 1, exposure: 0.92 + 0.04 * k * on, contrast: 1.1, bloom: 0.28 + 0.15 * k * on, bloomThreshold: 0.9, highlights: [0.96, 0.93, 0.86], rays: 0.45 * k * on, raysX: 0.47, raysY: 0.3, streak: 0.15 + 0.2 * pop, vignette: 0.55 };
  },
});
