// E6b — the Warden-sealed chest of floor 20 (the Drip Galleries' guardian is beaten) opens on the half-beat: the lid,
// a spill of light and the hoard bursting out in arcs — the real boss-chest roll (guardian drops + two chest rolls).
import { defineShot, ease, lerp } from '../shot';
import type { WorldObject } from '@/core/world';

export default defineShot({
  id: 'e6_chest',
  params: 'map=hollow_stair&time=1100&freeze=1&hud=0&marker=0&seed=11',
  seconds: 1.2,
  worldScale: 8,
  ambience: { 'cave.wet': 0.7 },
  async setup(t) {
    const g = t.game;
    g.systems.get('combat').setAutoPopulate(false);
    const api = g.systems.get('depths');
    api.enter(g.player, 20);
    await t.until(() => g.world.current.id === 'depths:20');
    await t.wait(1.2);
    t.cmd('godmode on');
    const map = g.world.current;
    const ui = g.ui as unknown as { toast: unknown; toasts: { draw(): void } };
    ui.toast = () => {}; ui.toasts.draw = () => {};
    const v = (g as unknown as { worldview?: { setHighlight(h: unknown): void } }).worldview;
    if (v) { v.setHighlight({ mapId: '-', tx: -99, ty: -99 }); v.setHighlight = () => {}; }
    // the guardian's chest where the fight ended (as the depths system places it after a victory)
    const s = map.spot('chest') ?? map.spot('boss')!;
    let at: [number, number] | null = null;
    for (let r = 0; r < 4 && !at; r++) for (let y = -r; y <= r && !at; y++) for (let x = -r; x <= r && !at; x++) {
      const tx = s.tx + x, ty = s.ty + y;
      if (map.isFree(tx, ty) && map.isFree(tx + 1, ty) && map.isFree(tx, ty + 1) && map.isFree(tx + 1, ty + 1) && map.isFree(tx - 1, ty + 1) && map.isFree(tx + 2, ty + 2)) at = [tx, ty];
    }
    const chest = map.placeObject('depths.boss_chest', at![0], at![1]) as WorldObject;
    t.s.chest = chest.uid;
    const p = g.player;
    const cx = chest.tx * 16 + 16, cy = chest.ty * 16 + 12;
    t.s.gx = cx + 20; t.s.gy = cy + 18;
    g.world.teleport(p.entity, map.id, cx + 40, cy + 34, 'up');
    t.cam.hold(cx + 6, cy - 6);
  },
  preroll: 0.2,
  frame(t, i) {
    const g = t.game, e = g.player.entity;
    const dx = (t.s.gx as number) - e.x, dy = (t.s.gy as number) - e.y, d = Math.hypot(dx, dy);
    if (i < 16 && d > 1.2) t.move(dx / d, dy / d); else { t.move(0, 0); if (i < 30) e.facing = 'up'; }
    if (i === 18) {
      const o = g.world.current.object(t.s.chest as number)!;
      g.net.call('player.interact', { tx: o.tx, ty: o.ty }).then((r) => { if (!(r as { handled?: boolean }).handled) t.mark('open refused'); }, (err) => t.mark('open failed ' + String(err)));
      t.mark('chest_opens');
    }
  },
  look(t, i) {
    const pop = i >= 18 ? Math.exp(-(i - 18) / 12) : 0;
    return { zoom: lerp(1.6, 1.85, ease.inOut(i / t.frames)), drift: 1, exposure: 1.0 + 0.08 * pop, bloom: 0.45 + 0.35 * pop, bloomThreshold: 0.8, streak: 0.25 + 0.45 * pop, rays: 0.35 * pop, raysX: 0.48, raysY: 0.42, vignette: 0.45 };
  },
});
