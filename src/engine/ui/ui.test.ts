/**
 * Headless integration tests: the real kernel loop + input, a recording fake renderer, and the UI provider.
 * Pointer coordinates are UI px (no screen mapper installed).
 */
import { describe, expect, it } from 'vitest';
import { defineProvider, defineSystem, type Game, type GameSystem } from '@/core/game';
import type { IRenderer, UiDraw } from '@/core/render';
import type { InputAction } from '@/core/services';
import type { ItemStack } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import { createTestGame, type TestGame } from '@/kernel/testing';
import uiProvider from './provider';
import type { Ui } from './ui';

interface Recorder extends UiDraw { rects: number; sprites: string[]; reset(): void }

function fakeRenderer(): IRenderer & { ui: Recorder } {
  const ui: Recorder = {
    w: 480, h: 270, rects: 0, sprites: [],
    sprite(s) { this.sprites.push(typeof s === 'string' ? s : s.sprite); },
    nine(s) { this.sprites.push(s); },
    rect() { this.rects++; },
    pushClip() {}, popClip() {},
    reset() { this.rects = 0; this.sprites.length = 0; },
  };
  const noop = () => {};
  return {
    canvas: undefined as unknown as HTMLCanvasElement,
    view: { w: 480, h: 270, scale: 4 }, uiView: { w: 480, h: 270, scale: 4 }, ui,
    quality: { bloom: true, shadows: true, water: true, fog: true, clouds: true }, time: 0,
    stats: { drawCalls: 0, sprites: 0, lights: 0 },
    setAtlas: noop, palRow: () => 0, setScale: noop, setQuality: noop, begin: noop, sprite: noop, light: noop, overlay: noop,
    end: noop, screenToWorld: (x, y) => ({ x, y }), screenToUi: (x, y) => ({ x, y }), worldToUi: (x, y) => ({ x, y }),
  };
}

const renderProvider = defineProvider({ id: 'render', order: 10, create(game) { game.renderer = fakeRenderer(); } });

async function setup(extra: { systems?: GameSystem[] } = {}): Promise<{ t: TestGame; ui: Ui; game: Game }> {
  const t = await createTestGame({ providers: [renderProvider, uiProvider], systems: extra.systems ?? [] });
  t.frames(2);
  return { t, ui: t.game.ui as unknown as Ui, game: t.game };
}

const input = (t: TestGame) => t.kernel.input;
function move(t: TestGame, x: number, y: number) { input(t).pointerMove(x, y, 'mouse'); t.frames(1); }
function click(t: TestGame, x: number, y: number) {
  input(t).pointerMove(x, y, 'mouse'); t.frames(1);
  input(t).pointerDown(x, y, 0, 'mouse'); t.frames(1);
  input(t).pointerUp(x, y, 0, 'mouse'); t.frames(1);
}
/** Key-style press: one frame down, then released. */
function key(t: TestGame, a: InputAction) { t.tap(a); t.frames(1); }

describe('screen stack', () => {
  it('open() resolves with the close result; buttons click with the mouse', async () => {
    const { t, ui } = await setup();
    let clicks = 0;
    ui.register({ id: 'test', draw(f: UiFrame) {
      if (f.button('ok', { x: 100, y: 100, w: 60, h: 18 }, 'OK')) clicks++;
      if (f.button('done', { x: 100, y: 130, w: 60, h: 18 }, 'Done')) f.close('bye');
    } });
    const p = ui.open<string>('test');
    expect(ui.isOpen('test')).toBe(true);
    expect(ui.blocking).toBe(true);
    expect(ui.top).toBe('test');
    t.frames(2);
    click(t, 120, 108);
    expect(clicks).toBe(1);
    click(t, 120, 138);
    expect(await p).toBe('bye');
    expect(ui.isOpen('test')).toBe(false);
    expect(t.errors).toEqual([]);
  });

  it('cancel closes the top screen unless onBack handles it; a press on the open frame is ignored', async () => {
    const { t, ui } = await setup();
    let backs = 0, eat = true;
    ui.register({ id: 'a', draw() {} });
    ui.register({ id: 'b', draw() {}, onBack: () => { backs++; return eat; } });
    void ui.open('a'); void ui.open('b');
    t.frames(1);
    key(t, 'cancel');
    expect(backs).toBe(1);
    expect(ui.top).toBe('b');
    eat = false;
    key(t, 'cancel');
    expect(ui.top).toBe('a');
    key(t, 'menu'); // menu also backs out of modal screens
    expect(ui.top).toBeNull();
  });

  it('unknown screens resolve undefined and never throw', async () => {
    const { ui } = await setup();
    await expect(ui.open('nope')).resolves.toBeUndefined();
  });

  it('a screen that throws in draw is reported, the UI keeps running', async () => {
    const { t, ui } = await setup();
    ui.register({ id: 'bad', draw() { throw new Error('boom'); } });
    void ui.open('bad');
    t.frames(3);
    expect(ui.isOpen('bad')).toBe(true);
    ui.close();
    t.frames(20);
    expect(ui.top).toBeNull();
  });
});

describe('input capture', () => {
  it('gameplay ignores input while a modal screen is open, and pointer presses over HUD widgets', async () => {
    const seen: string[] = [];
    const probe = defineSystem({ id: 'probe', init() {}, update(_dt, game) {
      if (game.input.pressed('use')) seen.push('use');
      if (game.input.pointer.pressed) seen.push('ptr');
    } });
    const { t, ui } = await setup({ systems: [probe] });
    ui.hud.add({ id: 'hb', draw(f) { f.button('b', { x: 10, y: 10, w: 40, h: 18 }, 'B'); } });
    t.frames(1);
    click(t, 300, 200); // empty world
    expect(seen).toContain('ptr');
    seen.length = 0;
    click(t, 20, 15); // on the HUD button
    expect(seen).toEqual([]);
    ui.register({ id: 'm', draw() {} });
    void ui.open('m');
    t.frames(1);
    key(t, 'use');
    click(t, 300, 200);
    expect(seen).toEqual([]);
  });
});

describe('keyboard / gamepad focus', () => {
  it('arrow keys move focus spatially and use/interact activates', async () => {
    const { t, ui } = await setup();
    const hits: string[] = [];
    ui.register({ id: 'menu', draw(f) {
      for (const [i, id] of ['a', 'b', 'c'].entries()) if (f.button(id, { x: 100, y: 40 + i * 24, w: 80, h: 18 }, id)) hits.push(id);
    } });
    void ui.open('menu');
    t.frames(2);
    key(t, 'down'); // first press reveals focus on 'a'
    key(t, 'down');
    key(t, 'interact');
    expect(hits).toEqual(['b']);
    key(t, 'down'); key(t, 'down'); key(t, 'use');
    expect(hits).toEqual(['b', 'c']);
    key(t, 'up'); key(t, 'up'); key(t, 'up'); key(t, 'interact');
    expect(hits).toEqual(['b', 'c', 'a']);
  });

  it('tab_next / tab_prev cycle tabs; sliders take left/right when focused', async () => {
    const { t, ui } = await setup();
    let tab = 0, vol = 0.5;
    ui.register({ id: 'opts', draw(f) {
      tab = f.tabs('t', { x: 40, y: 20, w: 200, h: 16 }, ['A', 'B', 'C'], tab);
      vol = f.slider('vol', { x: 40, y: 60, w: 120, h: 14 }, vol, 0, 1, 0.1);
    } });
    void ui.open('opts');
    t.frames(2);
    key(t, 'tab_next'); expect(tab).toBe(1);
    key(t, 'tab_prev'); key(t, 'tab_prev'); expect(tab).toBe(2);
    key(t, 'down'); key(t, 'down'); // reveal, then move from the tab row to the slider
    key(t, 'right'); key(t, 'right');
    expect(vol).toBeCloseTo(0.7, 5);
    key(t, 'left');
    expect(vol).toBeCloseTo(0.6, 5);
  });
});

describe('slots: drag & drop', () => {
  it('dragging an item from one slot to another reports dragStart and dropped with the source', async () => {
    const { t, ui } = await setup();
    const slots: (ItemStack | null)[] = [{ id: 'turnip', qty: 5 }, null];
    const log: string[] = [];
    ui.register({ id: 'inv', draw(f) {
      for (let i = 0; i < 2; i++) {
        const r = f.slot(`s${i}`, { x: 100 + i * 40, y: 100, w: 18, h: 18 }, slots[i]);
        if (r.dragStart) log.push(`start${i}`);
        if (r.clicked) log.push(`click${i}`);
        if (r.dropped) {
          const from = Number((f as UiFrame & { drag: { from: string } | null }).drag?.from.slice(1));
          log.push(`drop${from}->${i}`);
          [slots[from], slots[i]] = [slots[i], slots[from]];
        }
      }
    } });
    void ui.open('inv');
    t.frames(2);
    const inp = input(t);
    inp.pointerMove(109, 109); t.frames(1);
    inp.pointerDown(109, 109, 0); t.frames(1);
    for (let x = 112; x <= 149; x += 6) { inp.pointerMove(x, 109); t.frames(1); }
    inp.pointerUp(149, 109, 0); t.frames(1);
    expect(log).toEqual(['start0', 'drop0->1']);
    expect(slots[1]).toEqual({ id: 'turnip', qty: 5 });
    expect(slots[0]).toBeNull();
    // a plain click is a click, not a drag
    log.length = 0;
    click(t, 149, 109);
    expect(log).toEqual(['click1']);
  });

  it('right-click is an alt-click', async () => {
    const { t, ui } = await setup();
    let alt = 0;
    ui.register({ id: 'inv', draw(f) { if (f.slot('s', { x: 50, y: 50, w: 18, h: 18 }, { id: 'clay', qty: 2 }).altClicked) alt++; } });
    void ui.open('inv'); t.frames(2);
    const inp = input(t);
    inp.pointerMove(55, 55); t.frames(1);
    inp.pointerDown(55, 55, 2); t.frames(1);
    inp.pointerUp(55, 55, 2); t.frames(1);
    expect(alt).toBe(1);
  });
});

describe('scroll regions', () => {
  it('wheel scrolls and clamps; hidden rows are not clickable', async () => {
    const { t, ui } = await setup();
    let off = 0;
    const clicked: number[] = [];
    ui.register({ id: 'shop', draw(f) {
      off = f.scrollBegin('list', { x: 50, y: 50, w: 150, h: 60 }, 20 * 10);
      for (let i = 0; i < 10; i++) if (f.button(`r${i}`, { x: 50, y: 50 + off + i * 20, w: 140, h: 18 }, `Row ${i}`)) clicked.push(i);
      f.scrollEnd();
    } });
    void ui.open('shop'); t.frames(2);
    move(t, 100, 80);
    input(t).wheel(2); t.frames(30);
    expect(off).toBe(-48);
    input(t).wheel(50); t.frames(30);
    expect(off).toBe(-140);
    click(t, 100, 52); // row 7 is at the top now (y = 50 - 140 + 140 = 50)
    expect(clicked).toEqual([7]);
    click(t, 100, 130); // outside the region: rows clipped away must not react
    expect(clicked).toEqual([7]);
  });
});

describe('text input (desktop)', () => {
  it('click to edit, type, backspace, enter ends', async () => {
    const { t, ui } = await setup();
    let name = 'Ab';
    ui.register({ id: 'name', draw(f) { name = f.textInput('n', { x: 50, y: 50, w: 120, h: 16 }, name, { max: 6 }); } });
    void ui.open('name'); t.frames(2);
    click(t, 60, 56);
    const inp = input(t);
    inp.keyDown('KeyC', 'c'); inp.keyUp('KeyC'); t.frames(1);
    inp.keyDown('KeyE', 'e'); inp.keyUp('KeyE'); t.frames(1);
    expect(name).toBe('Abce');
    expect(ui.isOpen('name')).toBe(true); // typing 'e'/'c' did not trigger actions
    inp.keyDown('Backspace', 'Backspace'); inp.keyUp('Backspace'); t.frames(1);
    for (const ch of 'xyzw') { inp.keyDown(`Key${ch.toUpperCase()}`, ch); inp.keyUp(`Key${ch.toUpperCase()}`); t.frames(1); }
    expect(name).toBe('Abcxyz'); // max 6
    inp.keyDown('Enter', 'Enter'); inp.keyUp('Enter'); t.frames(1);
    inp.keyDown('KeyQ', 'q'); inp.keyUp('KeyQ'); t.frames(1);
    expect(name).toBe('Abcxyz');
  });
});

describe('dialogue', () => {
  it('confirm completes the page, then advances; choices resolve with the index', async () => {
    const { t, ui } = await setup();
    const p = ui.say({ speaker: 'Wren', portrait: 'portrait.wren', text: ['Hello {player}.', 'Tea or {e:happy}cake?'], choices: ['Tea', 'Cake'] });
    t.frames(2);
    expect(ui.blocking).toBe(true);
    key(t, 'interact'); // complete page 1
    key(t, 'interact'); // inside the grace window: ignored (no mis-skip)
    expect((ui as unknown as { dialogue: { page: number } }).dialogue.page).toBe(0);
    t.frames(20); // grace (0.25 s) over
    key(t, 'interact'); // -> page 2
    key(t, 'interact'); // complete page 2 -> choices
    key(t, 'interact'); // grace: must not pick 'Tea' unread
    t.frames(20);
    key(t, 'down'); // reveal focus on 'Tea' is automatic (default focus); move to Cake
    key(t, 'interact');
    await t.flush();
    await expect(p).resolves.toBe(1);
    t.frames(20);
    expect(ui.blocking).toBe(false);
  });

  it('calls queue and never overlap; say without choices resolves -1; ask cancels to -1', async () => {
    const { t, ui } = await setup();
    const order: string[] = [];
    const a = ui.say('First.').then((n) => order.push(`a${n}`));
    const b = ui.ask('Sure?', ['Yes', 'No']).then((n) => order.push(`b${n}`));
    t.frames(2);
    key(t, 'interact'); t.frames(20); key(t, 'interact');
    await t.flush();
    expect(order).toEqual(['a-1']);
    t.frames(30); // ask text reveals
    key(t, 'cancel');
    await t.flush();
    await Promise.all([a, b]);
    expect(order).toEqual(['a-1', 'b-1']);
  });

  it('typewriter reveals over time and taps skip', async () => {
    const { t, ui } = await setup();
    void ui.say('A fairly long line of text, with a pause. And more!');
    t.frames(3);
    const dlg = (ui as unknown as { dialogue: { reveal: number } }).dialogue;
    const r0 = dlg.reveal;
    expect(r0).toBeGreaterThan(0);
    expect(r0).toBeLessThan(10);
    click(t, 200, 200);
    expect(dlg.reveal).toBeGreaterThan(40);
  });
});

describe('toasts, prompt, hud', () => {
  it('toasts stack, merge repeats and expire', async () => {
    const { t, ui } = await setup();
    ui.toast('Picked up turnip', { icon: 'turnip', kind: 'item' });
    ui.toast('Picked up turnip', { icon: 'turnip', kind: 'item' });
    ui.toast('Saved', { kind: 'good' });
    const toasts = (ui as unknown as { toasts: { count: number; queued: number } }).toasts;
    expect(toasts.count + toasts.queued).toBe(2); // merged repeat; just after waking they gather for a moment
    t.run(1);
    expect(toasts.count).toBe(2);
    t.run(5);
    expect(toasts.count).toBe(0);
  });

  it('HUD elements draw in order, hide in menus, and the global switch hides all', async () => {
    const { t, ui } = await setup();
    const drawn: string[] = [];
    ui.hud.add({ id: 'b', order: 2, draw() { drawn.push('b'); } });
    const off = ui.hud.add({ id: 'a', order: 1, draw() { drawn.push('a'); } });
    ui.hud.add({ id: 'c', order: 3, hideInMenus: false, draw() { drawn.push('c'); } });
    t.frames(1);
    expect(drawn).toEqual(['a', 'b', 'c']);
    ui.register({ id: 'm', draw() {} });
    void ui.open('m');
    drawn.length = 0; t.frames(1);
    expect(drawn).toEqual(['c']);
    ui.close('m'); off();
    t.frames(1);
    drawn.length = 0; t.frames(1);
    expect(drawn).toEqual(['b', 'c']);
    ui.hud.visible = false;
    drawn.length = 0; t.frames(1);
    expect(drawn).toEqual([]);
  });

  it('prompt and colours never throw without art', async () => {
    const { t, ui } = await setup();
    ui.prompt('Talk', 100, 100);
    t.frames(10);
    ui.prompt(null);
    t.frames(10);
    expect(ui.color('ink.0')[3]).toBe(1);
    expect(ui.color('vermilion.2')[0]).toBeGreaterThan(0.5);
    expect(t.errors).toEqual([]);
  });
});

describe('toast queue (F-03, F-22, wake-up noise)', () => {
  it('max two on screen, duplicates merge, modal screens hold them, bad toasts are never held', async () => {
    const { t, ui } = await setup();
    t.frames(60 * 16); // past the wake window of the session start
    ui.toast('One'); ui.toast('Two'); ui.toast('Three'); ui.toast('Two');
    t.frames(2);
    expect(ui.toastState.visible).toEqual(['One', 'Two']);
    expect(ui.toastState.queued).toBe(1);
    t.frames(60 * 4);
    expect(ui.toastState.visible).toEqual(['Three']);
    t.frames(60 * 4);
    ui.register({ id: 'shop', draw() {} });
    void ui.open('shop'); t.frames(2);
    ui.toast('Held'); ui.toast('Broke', { kind: 'bad' });
    t.frames(2);
    expect(ui.toastState.visible).toEqual(['Broke']);
    expect(ui.toastState.queued).toBe(1);
    ui.close('shop'); t.frames(2);
    expect(ui.toastState.visible).toContain('Held');
  });

  it('holdToasts predicates hold; three toasts just after waking become one summary', async () => {
    const { t, ui, game } = await setup();
    let banner = true;
    ui.holdToasts(() => banner);
    game.events.emit('day:start', { date: game.clock.date, weather: 'clear', dayIndex: 1 });
    ui.toast('New: a letter'); t.frames(10); ui.toast('2 letters are waiting'); t.frames(10); ui.toast('Welcome home');
    t.frames(60);
    expect(ui.toastState.visible).toEqual([]);
    banner = false;
    t.frames(2);
    expect(ui.toastState.visible).toEqual(['New: a letter\n2 letters are waiting\nWelcome home']);
    expect(ui.toastState.queued).toBe(0);
  });
});
