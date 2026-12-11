// F6 - PLAY ANYWHERE. The game in touch mode (`touch=1`: floating stick, the contextual Use button, the hotbar),
// driven by real touches fed through the kernel's touch input (no thumb on screen): the farmer walks the field on the
// stick (knob pushed right), stops, and the Use button is pressed (highlight) to till, twice, then walks on. Over the
// first 48 frames the picture shrinks into a phone (`device` 0 -> 1) and holds while play continues.
import { TILE } from '@/core/types';
import { hold } from '@/systems/farming/scenario-kit';
import { defineShot, ease, lerp, type Ctx } from '../shot';
import { step } from './f1_relight';

interface TouchInput {
  touchStart(id: number, x: number, y: number): void;
  touchMove(id: number, x: number, y: number): void;
  touchEnd(id: number): void;
  mapper: { toUi(x: number, y: number): { x: number; y: number } } | null;
}
interface Rect { x: number; y: number; w: number; h: number }

const TX = 52, TY = 67;

/** UI virtual px -> the client coords the kernel touch input takes (inverse of its linear mapper). */
function fromUi(inp: TouchInput, x: number, y: number): [number, number] {
  const m = inp.mapper!;
  const a = m.toUi(0, 0), b = m.toUi(1000, 1000);
  const sx = (b.x - a.x) / 1000, sy = (b.y - a.y) / 1000;
  return [(x - a.x) / sx, (y - a.y) / sy];
}

const STICK = 1, BTN = 2;

export default defineShot({
  id: 'f6_mobile',
  params: 'map=farm&tx=52&ty=67&time=0930&season=spring&weather=clear&freeze=1&marker=0&touch=1',
  seconds: 2.4,
  worldScale: 14,
  ambience: { 'birds.spring': 0.7, 'wind.gentle': 0.3 },
  async setup(t) {
    const game = t.game;
    await t.until(() => game.world.current?.id === 'farm');
    const map = game.world.current!;
    for (let ty = TY - 2; ty <= TY + 2; ty++) for (let tx = TX - 3; tx <= TX + 14; tx++) {
      const o = map.objectAt(tx, ty);
      if (o) map.removeObject(o.uid);
    }
    await hold(game, 'hoe_worn');
    const e = game.player.entity;
    game.world.teleport(e, 'farm', TX * TILE + 8, TY * TILE + 14, 'right');
    (game.ui as unknown as { toasts: { draw(): void } }).toasts.draw = () => undefined;
    // the real touch HUD (clock, coins, energy, hotbar, stick, Use/Menu) without the first-day quest tracker, the
    // mail badges and the map-name card
    const ui = game.ui as unknown as { hudList: { el: { id: string; visible?: () => boolean } }[] };
    for (const h of ui.hudList) if (h.el.id.startsWith('quests.') || h.el.id === 'wb.title' || h.el.id === 'farming.card') h.el.visible = () => false;
    // a tighter world and larger touch controls: they must read inside the phone inset at 1080p
    const r = game.renderer as unknown as { setScale(w: number, u: number): void; uiView: { scale: number } };
    r.setScale(14, r.uiView.scale + 3);
    t.cam.followPlayer(true);
    await step(t, 0.4);
    const ov = (game.ui as unknown as { touchOv: { layout: { stickZone: Rect; stick: Rect; use: Rect } } }).touchOv;
    t.s.layout = ov.layout;
    // thumb down on the stick before the take starts, already pushing right
    const inp = t.kernel.input as unknown as TouchInput;
    const L = ov.layout;
    const sx = L.stick.x + L.stick.w / 2, sy = L.stick.y + L.stick.h / 2;
    t.s.stick = [sx, sy];
    inp.touchStart(STICK, ...fromUi(inp, sx, sy));
    await step(t, 0.1);
    inp.touchMove(STICK, ...fromUi(inp, sx + 16, sy + 1));
    await step(t, 0.4);
  },
  preroll: 0,
  frame(t, i) {
    const inp = t.kernel.input as unknown as TouchInput;
    const L = t.s.layout as { use: Rect };
    const [sx, sy] = t.s.stick as [number, number];
    const ux = L.use.x + L.use.w / 2, uy = L.use.y + L.use.h / 2;
    // walk right, stop, two taps on Use (till), walk on down-right
    if (i < 52) inp.touchMove(STICK, ...fromUi(inp, sx + 16 + Math.sin(i * 0.15) * 1.2, sy + 1));
    if (i === 52) inp.touchEnd(STICK);
    if (i === 60 || i === 92) { inp.touchStart(BTN, ...fromUi(inp, ux, uy)); t.mark('use'); }
    if (i === 68 || i === 100) inp.touchEnd(BTN);
    if (i === 112) inp.touchStart(STICK, ...fromUi(inp, sx, sy));
    if (i > 112) inp.touchMove(STICK, ...fromUi(inp, sx + lerp(0, 15, Math.min(1, (i - 112) / 6)), sy + 3));
  },
  look(t, i) {
    const d = ease.inOut(i / 48);
    // the cut's look pins deviceX 0.64 / deviceScale 0.6; this slide matches it at f48
    return { device: d, deviceScale: 0.6, deviceX: lerp(0.5, 0.64, d), zoom: 1.0, drift: 0, bloom: 0.22, saturation: 1.08 };
  },
});
