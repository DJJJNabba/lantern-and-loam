/** Wave-5 UI additions: dismiss, hud rects, toasts under hud=0, tooltip keep-out, typing pause, touch extras, text helpers. */
import { describe, expect, it } from 'vitest';
import { defineProvider } from '@/core/game';
import type { IRenderer, UiDraw } from '@/core/render';
import type { UiFrame } from '@/core/ui';
import { createTestGame, type TestGame } from '@/kernel/testing';
import { ellipsize, formatNumber } from './frame';
import { placeAvoiding } from './geom';
import uiProvider from './provider';
import { computeTouchLayout, TouchOverlay } from './touch';
import type { Ui } from './ui';

function fakeRenderer(): IRenderer {
  const ui: UiDraw & { sprites: string[] } = { w: 480, h: 270, sprites: [], sprite(s) { this.sprites.push(typeof s === 'string' ? s : s.sprite); }, nine(s) { this.sprites.push(s); }, rect() {}, pushClip() {}, popClip() {} };
  const noop = () => {};
  return {
    canvas: undefined as unknown as HTMLCanvasElement, view: { w: 480, h: 270, scale: 4 }, uiView: { w: 480, h: 270, scale: 4 }, ui,
    quality: { bloom: true, shadows: true, water: true, fog: true, clouds: true }, time: 0, stats: { drawCalls: 0, sprites: 0, lights: 0 },
    setAtlas: noop, palRow: () => 0, setScale: noop, setQuality: noop, begin: noop, sprite: noop, light: noop, overlay: noop,
    end: noop, screenToWorld: (x, y) => ({ x, y }), screenToUi: (x, y) => ({ x, y }), worldToUi: (x, y) => ({ x, y }),
  };
}
const renderProvider = defineProvider({ id: 'render', order: 10, create(game) { game.renderer = fakeRenderer(); } });
async function setup(): Promise<{ t: TestGame; ui: Ui }> {
  const t = await createTestGame({ providers: [renderProvider, uiProvider] });
  t.frames(2);
  return { t, ui: t.game.ui as unknown as Ui };
}

describe('ui extras', () => {
  it('dismiss() resolves the current and queued dialogue with -1, optionally closes screens', async () => {
    const { t, ui } = await setup();
    const a = ui.say('one'); const b = ui.ask('two?', ['y', 'n']);
    ui.register({ id: 's', draw() {} });
    const s = ui.open('s');
    t.frames(2);
    ui.dismiss({ screens: true });
    expect(await a).toBe(-1); expect(await b).toBe(-1); expect(await s).toBeUndefined();
    expect(ui.blocking).toBe(false);
  });
  it('hud.publish / hud.rect expire when not refreshed', async () => {
    const { t, ui } = await setup();
    let on = true;
    ui.hud.add({ id: 'trk', draw() { if (on) ui.hud.publish('trk', { x: 4, y: 30, w: 80, h: 20 }); } });
    t.frames(2);
    expect(ui.hud.rect('trk')).toEqual({ x: 4, y: 30, w: 80, h: 20 });
    on = false; t.frames(3);
    expect(ui.hud.rect('trk')).toBeNull();
  });
  it('hud hidden (hud=0) hides toasts', async () => {
    const { t, ui } = await setup();
    const toasts = (ui as unknown as { toasts: { draw: (...a: unknown[]) => void } }).toasts;
    let drawn = 0;
    const orig = toasts.draw.bind(toasts);
    toasts.draw = (...a: unknown[]) => { drawn++; orig(...a); };
    ui.hud.visible = false;
    ui.toast('Hello');
    t.frames(2);
    expect(drawn).toBe(0);
    ui.hud.visible = true;
    t.frames(1);
    expect(drawn).toBe(1);
  });
  it('a text field with the keyboard pauses gameplay keys', async () => {
    const { t, ui } = await setup();
    let v = '';
    ui.register({ id: 'name', draw(f: UiFrame) { v = f.textInput('n', { x: 100, y: 100, w: 100, h: 16 }, v); } });
    void ui.open('name');
    t.frames(2);
    const inp = t.kernel.input;
    inp.pointerMove(120, 105, 'mouse'); t.frames(1);
    inp.pointerDown(120, 105, 0, 'mouse'); t.frames(1); inp.pointerUp(120, 105, 0, 'mouse'); t.frames(2);
    expect(ui.editKey).not.toBeNull();
    expect(inp.typing).toBe(true);
    inp.keyDown('KeyE', 'e'); t.frames(1);
    expect(v).toBe('e');
    expect(inp.down('interact')).toBe(false);
    ui.close(); t.frames(2);
    expect(inp.typing).toBe(false);
  });
  it('tooltips avoid title rects and the anchor', () => {
    const anchor = { x: 100, y: 40, w: 16, h: 16 };
    const title = { x: 60, y: 10, w: 120, h: 14 };
    const r = placeAvoiding(anchor, 60, 20, { x: 0, y: 0, w: 480, h: 270 }, [title], 3, 'above');
    const hit = (a: typeof r, b: typeof r) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    expect(hit(r, title)).toBe(false);
    expect(hit(r, anchor)).toBe(false);
  });
  it('number formatting and ellipsis', () => {
    expect(formatNumber(1250)).toBe('1,250');
    expect(formatNumber(-1234567.5)).toBe('-1,234,567.5');
    expect(formatNumber(999)).toBe('999');
    const m = (s: string) => ({ w: s.length * 5 });
    expect(ellipsize('Golden Moonlit Persimmon Jam', 60, m)).toBe('Golden Moon…');
    expect(ellipsize('Jam', 60, m)).toBe('Jam');
  });
  it('touch overlay extras: slots, claim, action held, removal', () => {
    let pressed = 0;
    const virt: Record<string, boolean> = {};
    const inp = { setVirtual: (a: string, d: boolean) => { virt[a] = d; }, vibrate() {}, setVirtualMove() {} } as never;
    const ov = new TouchOverlay(() => inp, () => false);
    ov.resize(480, 270, 'left');
    ov.setActive(true);
    const off = ov.addButton({ id: 'dodge', action: 'dodge', label: 'Dodge', onPress: () => pressed++ });
    const L = computeTouchLayout(480, 270);
    const r = L.extras![0]!;
    expect(ov.layout.reserved.length).toBe(5);
    expect(ov.fingerDown(1, r.x + r.w / 2, r.y + r.h / 2)).toBe(true);
    expect(pressed).toBe(1); expect(virt.dodge).toBe(true);
    ov.fingerUp(1);
    expect(virt.dodge).toBe(false);
    off();
    expect(ov.layout.reserved.length).toBe(4);
    for (const x of L.extras!) for (const o of [L.use, L.interact, L.menu, L.hotbar]) {
      expect(x.x < o.x + o.w && o.x < x.x + x.w && x.y < o.y + o.h && o.y < x.y + x.h).toBe(false);
    }
  });
});
