// D4 — Friendship: golden hour at the river steps beside Lantern Bridge. The player gives Lune a sheet of blue lantern
// paper (a gift she loves, npc tastes) on frame 36: her hearts emote, and the +80 points tip her over a bond - the
// knot-tying flourish. Then she goes down the steps and sits by the water (her plan for the evening), and the player
// sits beside her (the seat pose), both facing out over the Hushwater as the light warms.
import { defineShot, ease, key, lerp } from '../shot';
import { cast, clearOthers, quiet, tickIn } from './_town';

const SX = 60, SY = 52;          // the lower step of the river stairs (60-61, 51-52), the bridge two tiles west
const GIFT = 36;
const noHighlight = (g: unknown): void => { (g as { worldview?: { setHighlight(h: unknown): void } }).worldview?.setHighlight({ tx: -50, ty: -50 }); };

export default defineShot({
  id: 'd4_gift',
  params: 'map=kettlewick&spot=default&time=1730&season=autumn&day=22&weather=clear&freeze=1&hud=0&marker=0&seed=1',
  seconds: 2.4,
  worldScale: 8,
  ambience: { 'birds.autumn': 0.35, stream: 0.55, wind: 0.15 },
  async setup(t) {
    const g = t.game;
    await t.until(() => g.world.current.id === 'kettlewick');
    await quiet(t);
    clearOthers(t, ['lune']);
    // Lune at the top of the steps; on the next clock tick she goes down and sits by the water
    cast(t, 'kettlewick', { lune: [[-300, [SX + 1, SY - 2], 'left', 'stand'], [10, [SX + 1, SY], 'down', 'sit']] });
    g.world.teleport(g.player.entity, 'kettlewick', SX * 16 + 8, (SY - 2) * 16 + 12, 'right');
    // three bonds and most of the way to a fourth: this gift ties the knot
    t.cmd('npc hearts lune 3');
    g.systems.get('npc').addFriendship(g.player, 'lune', 200, 'trailer');
    noHighlight(g);
    await t.wait(0.6);
    t.cam.hold(SX * 16 + 2, SY * 16 - 16);
    t.cmd('speed 1');
    tickIn(t, 0.6 + (GIFT + 24) / 60);   // she turns for the steps a little after the gift
  },
  preroll: 0.6,
  frame(t, i) {
    const g = t.game;
    noHighlight(g);
    if (i === GIFT) { t.cmd('npc gift lune lantern_paper_blue quiet'); t.mark('gift'); }
    // the player follows her down the steps and sits
    if (i >= 66 && i < 100) t.move(0, 1);
    if (i === 100) {
      t.move(0, 0);
      g.world.teleport(g.player.entity, 'kettlewick', SX * 16 + 8, SY * 16 + 12, 'down');
      if (g.systems.has('players')) g.systems.get('players').setPose(g.player, { anim: 'sit', dir: 'down', lock: true });
    }
    if (i === 108) t.mark('sitting');
    t.cam.y = SY * 16 - 16 + i * 0.05;
    t.cam.x = SX * 16 + 2 + i * 0.04;
  },
  look(t, i) {
    const warm = ease.smooth(key(i, [[50, 0], [140, 1]]));
    return {
      zoom: lerp(1.82, 1.96, ease.smooth(i / t.frames)), cx: 0.5, cy: 0.5, drift: 1, bloom: lerp(0.34, 0.46, warm),
      tint: [lerp(1, 1.05, warm), lerp(1, 0.985, warm), lerp(1, 0.9, warm)], rays: 0.3, raysX: 0.05, raysY: 0.0,
    };
  },
});
