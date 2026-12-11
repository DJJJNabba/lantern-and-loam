// C9a - cooking: the real kitchen crafting screen, framed tight on the recipe detail. "Cook" is pressed on f18: the
// three ingredients fly into the dish box (0.32 s) and the Simmered Tofu Bowl pops out with sparkles on ~f37.
import { defineShot, ease, lerp } from '../shot';
import { CraftView } from '@/systems/crafting/ui';

const RECIPE = 'tofu_rice_bowl';
const PRESS_F = 17;   // the button fires in this frame's UI draw -> the fly starts on f18

export default defineShot({
  id: 'c9_cook',
  params: 'map=dev.workshop&spot=kitchen&time=1830&season=autumn&weather=clear&freeze=1&hud=0&marker=0',
  seconds: 1.2,
  worldScale: 8,
  ambience: { fire: 0.4 },
  async setup(t) {
    const g = t.game;
    await t.until(() => g.world.current?.id === 'dev.workshop');
    t.cmd('learn all');
    for (const [id, n] of [['steamed_rice', 3], ['tofu', 3], ['soy_sauce', 3]] as const) g.player.give(id, n, { silent: true });
    // Drive the real screen: remember the view, and "click" its Cook button on the frame we choose.
    const orig = CraftView.prototype.draw;
    CraftView.prototype.draw = function (this: CraftView, f, A, modal) {
      t.s.view = this;
      if (t.s.fire) {
        const button = f.button.bind(f);
        f.button = ((id: string, ...rest: unknown[]) => {
          const r = (button as (...a: unknown[]) => boolean)(id, ...rest);
          if (id === 'craft' && t.s.fire) { t.s.fire = false; t.mark('cook'); return true; }
          return r;
        }) as typeof f.button;
      }
      return orig.call(this, f, A, modal);
    };
    t.cmd('station kitchen');
    await t.until(() => !!t.s.view);
    const v = t.s.view as CraftView;
    v.sel = RECIPE;
    await t.wait(0.3);
  },
  preroll: 0.3,
  frame(t, i) {
    if (i === PRESS_F) t.s.fire = true;
  },
  look(t, i) {
    return { zoom: lerp(1.27, 1.36, ease.smooth(i / t.frames)), cx: 0.7, cy: 0.535, drift: 1, bloom: 0.2, vignette: 0.3 };
  },
});
