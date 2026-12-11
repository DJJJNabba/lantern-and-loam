// E6d — the Sleeping Deep, floor 60: the moonmilk chamber and the Firstflame on its plinth; the player reaches for it.
import { defineShot, ease, lerp } from '../shot';
import type { WorldObject } from '@/core/world';


export default defineShot({
  id: 'e6_firstflame',
  params: 'map=hollow_stair&time=1100&freeze=1&hud=0&marker=0&seed=11&flags=rite.stone,depths.dream_calmed',
  seconds: 1.2,
  worldScale: 8,
  ambience: { 'cave.deep': 0.8 },
  async setup(t) {
    const g = t.game;
    g.systems.get('combat').setAutoPopulate(false);
    const api = g.systems.get('depths');
    api.enter(g.player, 60);
    await t.until(() => g.world.current.id === 'depths:60');
    await t.wait(1.5);
    const map = g.world.current;
    const ui = g.ui as unknown as { toast: unknown; toasts: { draw(): void } };
    ui.toast = () => {}; ui.toasts.draw = () => {};
    const v = (g as unknown as { worldview?: { setHighlight(h: unknown): void } }).worldview;
    if (v) { v.setHighlight({ mapId: '-', tx: -99, ty: -99 }); v.setHighlight = () => {}; }
    const ff = map.objectsOf('depths.firstflame')[0] as WorldObject;
    t.s.ff = ff.uid;
    const fx = ff.tx * 16 + 8, fy = ff.ty * 16 + 12;
    t.s.fx = fx; t.s.fy = fy;
    g.world.teleport(g.player.entity, map.id, fx - 60, fy + 1, 'right');
    t.cam.hold(fx - 14, fy - 8);
  },
  preroll: 0.2,
  frame(t, i) {
    const g = t.game, e = g.player.entity;
    if (e.x < (t.s.fx as number) - 18 && i < 34) t.move(1, 0); else { t.move(0, 0); e.facing = 'right'; }
    // the hand goes out to the flame (the rod-out "hold" pose of the character rig) as it flares on the beat
    if (i === 30) g.systems.get('players').setPose(g.player, { anim: 'hold', dir: 'right', lock: true });
    if (i === 36) t.mark('flame_flares');
  },
  look(t, i) {
    const pop = i >= 36 ? (1 - Math.exp(-(i - 36) / 2)) * Math.exp(-(i - 36) / 16) : 0;
    return { zoom: lerp(1.5, 1.65, ease.smooth(i / t.frames)), drift: 1, exposure: 0.76 + 0.03 * pop, contrast: 1.14, bloom: 0.22 + 0.22 * pop, bloomThreshold: 0.92, highlights: [0.98, 0.95, 0.9], rays: 0.2 + 0.45 * pop, raysX: 0.54, raysY: 0.45, streak: 0.15 + 0.4 * pop, vignette: 0.55 - 0.1 * pop };
  },
});
