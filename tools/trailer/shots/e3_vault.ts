// E3 — the Lantern Vaults: a carved hall in near darkness; the player relights a dead vault lantern on the beat.
import { defineShot, ease, lerp } from '../shot';
import type { WorldObject } from '@/core/world';

export default defineShot({
  id: 'e3_vault',
  params: 'map=hollow_stair&time=1100&freeze=1&hud=0&marker=0&seed=11&give=vault_sword:1',
  seconds: 2.4,
  worldScale: 8,
  ambience: { 'cave.stone': 0.7 },
  async setup(t) {
    const g = t.game;
    const api = g.systems.get('depths');
    g.systems.get('combat').setAutoPopulate(false);
    api.enter(g.player, 30);
    await t.until(() => g.world.current.id === 'depths:30');
    await t.wait(1.2);
    t.cmd('godmode on');
    t.cmd('killall');
    const map = g.world.current;
    const v = (g as unknown as { worldview?: { setHighlight(h: unknown): void } }).worldview;
    if (v) { v.setHighlight({ mapId: '-', tx: -99, ty: -99 }); v.setHighlight = () => {}; }
    // the pillared hall of floor 30 (the Unlit Keeper's arena, its keeper not woken): the north-west niche lantern
    const lan = map.objectsOf('depths.vault_lantern').filter((o) => map.isFree(o.tx + 1, o.ty + 1) && map.isFree(o.tx, o.ty + 2))
      .sort((a, b) => a.ty - b.ty || a.tx - b.tx)[0] as WorldObject;
    t.s.lan = lan.uid;
    const p = g.player;
    const slot = p.inventory.slots.findIndex((s) => s?.id === 'vault_sword');
    await g.net.call('player.hotbar', { slot });
    // the Ninefold Knot (warden_favor): the lantern lights at a touch and its circle is half again as wide
    g.state.perPlayer<{ gear: Record<string, unknown> }>('player', () => ({ gear: {} })).of(p.id).update((d) => { d.gear = { ...d.gear, charm: { id: 'charm_ninefold_knot', qty: 1 } }; });
    // the player comes up out of the hall and works the lantern from the diagonal, so it stays in view
    const lx = lan.tx * 16 + 8, ly = lan.ty * 16 + 12;
    t.s.lx = lx; t.s.ly = ly;
    t.s.gx = lx + 19; t.s.gy = ly + 19;
    g.world.teleport(p.entity, map.id, lx + 44, ly + 52, 'up');
    t.cam.hold(lx + 2, ly + 38);
    await t.wait(0.3);
  },
  preroll: 0.2,
  frame(t, i) {
    const g = t.game, e = g.player.entity;
    const dx = (t.s.gx as number) - e.x, dy = (t.s.gy as number) - e.y, d = Math.hypot(dx, dy);
    if (i < 34 && d > 1.2) t.move(dx / d, dy / d); else { t.move(0, 0); if (i < 40) e.facing = 'up'; }
    if (i === 36) {
      const o = g.world.current.object(t.s.lan as number)!;
      g.net.call('player.interact', { tx: o.tx, ty: o.ty }).then((r) => { if (!(r as { handled?: boolean }).handled) t.mark('relight refused'); }, (err) => t.mark('relight failed ' + String(err)));
      t.mark('relight');
    }
    t.cam.x = (t.s.lx as number) + 2 - i * 0.03;
  },
  look(t, i) {
    // the hall wakes: exposure and glow swell out from the lantern after the relight
    const k = ease.out((i - 36) / 40), on = i >= 36 ? 1 : 0;
    const flare = on * Math.exp(-(i - 36) / 10);
    return {
      zoom: lerp(1.12, 1.22, ease.smooth(i / t.frames)), cy: 0.5, drift: 1,
      exposure: 1.1 + 0.1 * k * on + flare * 0.12, bloom: 0.45 + 0.3 * k * on + flare * 0.5, bloomThreshold: 0.8, highlights: [1.0, 0.97, 0.9],
      rays: 0.6 * k * on, raysX: 0.49, raysY: 0.22, streak: 0.15 + 0.2 * flare, vignette: 0.5 - 0.1 * k * on,
    };
  },
});
