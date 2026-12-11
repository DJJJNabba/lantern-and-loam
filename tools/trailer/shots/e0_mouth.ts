// E0 — the mine mouth at dusk: the player walks up the quarry and into the dark doorway of the Hollow Stair.
import { defineShot, ease, lerp } from '../shot';

export default defineShot({
  id: 'e0_mouth',
  params: 'map=hollow_stair&spot=mine.mouth&time=1950&season=autumn&weather=clear&freeze=1&hud=0&marker=0&give=hand_lantern:1,copper_shortblade:1',
  seconds: 2.4,
  worldScale: 6,
  ambience: { wind: 0.35, 'cave.drips': 0.4 },
  async setup(t) {
    const g = t.game;
    await t.until(() => g.world.current.id === 'hollow_stair');
    const map = g.world.current;
    const s = map.spot('mine.mouth')!;
    const dx = s.tx * 16 + 8, dy = s.ty * 16 + 12;
    t.s.dx = dx; t.s.dy = dy;
    const p = g.player;
    const i = p.inventory.slots.findIndex((x) => x?.id === 'hand_lantern');
    if (i >= 0 && i < 12) await g.net.call('player.hotbar', { slot: i });
    g.world.teleport(p.entity, map.id, dx, dy + 116, 'up');
    await t.wait(0.5);
    const v = (g as unknown as { worldview?: { setHighlight(h: unknown): void } }).worldview;
    if (v) { v.setHighlight({ mapId: '-', tx: -99, ty: -99 }); v.setHighlight = () => {}; }
    t.cam.hold(dx - 200, 180);
  },
  preroll: 0.3,
  frame(t, i) {
    const dx = t.s.dx as number, dy = t.s.dy as number;
    t.cam.x = lerp(dx - 200, dx, ease.smooth(i / 150));
    t.cam.y = 180;
    const e = t.game.player.entity;
    if (e.y > dy + 1) t.move(0, -1);
    else {
      t.move(0, 0);
      if (t.s.in === undefined) { t.s.in = i; t.mark('at_door'); }
      e.y -= 0.9; e.facing = 'up';
      if (e.y < dy - 22 && !t.s.hid) { t.s.hid = 1; e.local.hidden = true; t.mark('inside'); }
    }
  },
  look(t, i) {
    const k = ease.smooth(i / t.frames);
    // wide on the quarry (Garrick on the Lodge porch, left) pushing in until the door sits low under the title
    return { zoom: lerp(1.05, 1.7, k), cy: 0.314, drift: 1, vignette: 0.55, exposure: 1.04, contrast: 1.1, saturation: 0.96, shadows: [0.92, 0.96, 1.08], bloom: 0.5, streak: 0.22 };
  },
});
