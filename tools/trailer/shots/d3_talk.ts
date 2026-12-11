// D3 — A conversation: Granny Posy at the overlook above the farm road at four (her real schedule), the real dialogue
// box with her portrait and the typewriter. Her line (dialogue/posy.ts) turns from neutral to happy half-way.
import { defineShot, ease, lerp } from '../shot';
import { clearOthers, quiet } from './_town';

const LINE = 'You hum when you weed. Same three notes, wrong every time. {e:happy}She did that. Exactly that.';

export default defineShot({
  id: 'd3_talk',
  params: 'map=terrace_road&spot=wick_cottage.garden&time=0815&season=autumn&day=22&weather=clear&freeze=1&hud=0&marker=0&seed=1',
  seconds: 2.4,
  worldScale: 8,
  ambience: { 'birds.autumn': 0.5, wind: 0.3 },
  async setup(t) {
    const g = t.game;
    await t.until(() => g.world.current.id === 'terrace_road');
    await quiet(t);
    clearOthers(t, ['posy']);   // just the two of them (and Hob the cat)
    const npc = g.systems.get('npc');
    await t.until(() => !!npc.entity('posy'), 10);
    const e = npc.entity('posy')!;
    // stand beside her, a step down the slope, facing her
    g.world.teleport(g.player.entity, 'terrace_road', e.x - 22, e.y + 6, 'right');
    t.s.x = e.x - 10; t.s.y = e.y - 8;
    (g as unknown as { worldview?: { setHighlight(h: unknown): void } }).worldview?.setHighlight({ tx: -50, ty: -50 });   // no target outline
    t.cam.hold(t.s.x as number, (t.s.y as number) + 34);
    try { g.settings.set('ui.textSpeed', 90); } catch { /* */ }
    await t.wait(0.4);
    t.cmd(`npc say posy ${LINE}`);
  },
  preroll: 0.55,
  frame(t, i) {
    (t.game as unknown as { worldview?: { setHighlight(h: unknown): void } }).worldview?.setHighlight({ tx: -50, ty: -50 });
    t.cam.x = (t.s.x as number) + lerp(-3, 3, i / t.frames);
    if (i === 0) t.mark('line_typing');
  },
  look(t, i) {
    return { zoom: lerp(1.08, 1.12, ease.smooth(i / t.frames)), cx: 0.5, cy: 0.56, bloom: 0.32 };
  },
});
