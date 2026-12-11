// B3 - Grandmother's letter: the game's real opening letter screen (title flow), the typewriter mid-flow, over the
// title diorama. Locked, centred framing with a gentle push-in on the text; the letter holds once the line
// "...I had eighty-one springs on this mountain" is typed (about f108).
import type { UiFrame } from '@/core/ui';
import { defineShot, ease, lerp } from '../shot';
import { seedRandom } from './b1_dawn';

interface TitleWin { __title?: { ctx: { loadProfile(): Record<string, unknown>; go(id: string, args?: unknown): void } } }
interface LetterScreen { draw(f: UiFrame): void }

const HOLD = 108;        // filmed frame where the typewriter stops
const CHARS_PER_S = 68;  // typing speed: ~30 characters in on frame 0, ~156 by HOLD

export default defineShot({
  id: 'b3_letter',
  params: 'ready=boot&titletime=dawn&titlefreeze=1',
  seconds: 2.4,
  worldScale: 8,
  ambience: { 'birds.spring': 0.35, 'wind.gentle': 0.2 },
  async setup(t) {
    const w = window as unknown as TitleWin;
    await t.until(() => w.__title && t.game.ui.top === 'title.main', 60);
    await t.wait(0.5);
    try { t.game.settings.set('ui.textSpeed', CHARS_PER_S); } catch { /* optional */ }
    // interface scale 7 (instead of 'auto'): the whole scroll fits inside the frame even at the end of the push-in
    (t.game.renderer as unknown as { setScale(w: number, u: number): void }).setScale(8, 7);
    // Film the paper and the words only: the letter screen draws through a frame view that drops the Skip / More
    // buttons, the page marker and the page-turn arrow, and stops the typewriter at HOLD (dt 0). View-only wrapper.
    const ui = t.game.ui as unknown as { screens: Map<string, LetterScreen> };
    const scr = ui.screens.get('title.letter')!;
    const draw = scr.draw.bind(scr);
    const s = t.s;
    scr.draw = (f: UiFrame) => draw(new Proxy(f, {
      get(target, prop) {
        if (prop === 'button') return () => false;
        if (prop === 'dt' && s.hold) return 0;
        const v = Reflect.get(target, prop) as unknown;
        if (prop === 'text') return (txt: string, ...a: unknown[]) => (/^\d+ \/ \d+$/.test(txt) ? undefined : (v as (...x: unknown[]) => unknown).call(target, txt, ...a));
        if (prop === 'sprite') return (id: string, ...a: unknown[]) => (id === 'ui.arrow.next' ? undefined : (v as (...x: unknown[]) => unknown).call(target, id, ...a));
        return typeof v === 'function' ? (v as (...x: unknown[]) => unknown).bind(target) : v;
      },
    }));
    const ctx = w.__title!.ctx;
    const prof = ctx.loadProfile();
    prof.name = 'Wren'; prof.farm = 'Ninth Step';
    ctx.go('title.letter', prof);
    await t.until(() => t.game.ui.top === 'title.letter', 10);
    seedRandom(3);
  },
  preroll: 1.1,    // the scroll unrolls (~0.66 s), then the first words type out before we roll
  frame(t, i) { if (i === HOLD) { t.s.hold = true; t.mark('hold'); } },
  look(t, i) {
    const k = ease.smooth(i / (t.frames - 1));
    return { zoom: lerp(1.0, 1.18, k), cx: 0.5, cy: 0.5, drift: 0, bloom: 0.22, vignette: 0.42, streak: 0 };
  },
});
