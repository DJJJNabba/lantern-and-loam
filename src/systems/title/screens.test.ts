/**
 * Title screens driven headlessly with real mouse input (fake renderer, real UI toolkit):
 * the join flow (Change look -> Done keeps the Join tab + typed code, QA-COOP-08), preset clicks (QA-COOP-10).
 */
import { describe, expect, it } from 'vitest';
import { defineProvider, type Game } from '@/core/game';
import type { IRenderer, UiDraw } from '@/core/render';
import { createTestGame, type TestGame } from '@/kernel/testing';
import uiProvider from '@/engine/ui/provider';
import title from './index';
import { SCREENS } from './ctx';
import { presetIndex } from './look-editor';

function fakeRenderer(): IRenderer {
  const ui: UiDraw = {
    w: 480, h: 270,
    sprite() {}, nine() {}, rect() {}, pushClip() {}, popClip() {},
  } as unknown as UiDraw;
  const noop = () => {};
  return {
    canvas: undefined as unknown as HTMLCanvasElement,
    view: { w: 480, h: 270, scale: 4 }, uiView: { w: 480, h: 270, scale: 4 }, ui,
    quality: { bloom: true, shadows: true, water: true, fog: true, clouds: true }, time: 0,
    stats: { drawCalls: 0, sprites: 0, lights: 0 },
    setAtlas: noop, palRow: () => 0, setScale: noop, setQuality: noop, begin: noop, sprite: noop, light: noop, overlay: noop,
    end: noop, screenToWorld: (x: number, y: number) => ({ x, y }), screenToUi: (x: number, y: number) => ({ x, y }), worldToUi: (x: number, y: number) => ({ x, y }),
  } as unknown as IRenderer;
}
const renderProvider = defineProvider({ id: 'render', order: 10, create(game) { game.renderer = fakeRenderer(); } });

type Hit = { id: string; x: number; y: number; w: number; h: number };
const hits = (g: Game): Hit[] => { const u = g.ui as unknown as { prevHits: Hit[]; prevHitCount: number }; return u.prevHits.slice(0, u.prevHitCount); };

async function setup(): Promise<{ t: TestGame; g: Game }> {
  const t = await createTestGame({ providers: [renderProvider, uiProvider], systems: [title], start: false });
  t.frames(2);
  return { t, g: t.game };
}

function click(t: TestGame, id: string): void {
  let h: Hit | undefined;
  for (let i = 0; i < 30 && !h; i++) { h = hits(t.game).find((x) => x.id === id); if (!h) t.frames(1); }
  if (!h) throw new Error(`no widget ${id} (top ${t.game.ui.top})`);
  const x = h.x + h.w / 2, y = h.y + h.h / 2, inp = t.kernel.input;
  inp.pointerMove(x, y, 'mouse'); t.frames(1);
  inp.pointerDown(x, y, 0, 'mouse'); t.frames(1);
  inp.pointerUp(x, y, 0, 'mouse'); t.frames(2);
}

describe('title screens (mouse)', () => {
  it('QA-COOP-10: clicking a look preset applies it', async () => {
    const { t, g } = await setup();
    g.settings.set('player.name', 'Bo');
    g.systems.get('title').open('create', { mode: 'join' });
    t.frames(3);
    expect(g.ui.top).toBe(SCREENS.create);
    click(t, 'pre.3');
    click(t, 'c.begin'); // Done saves the profile
    const prof = g.settings.get<Record<string, unknown> | null>('player.look', null);
    expect(prof).toBeTruthy();
    // the saved look is preset 3
    const { fromLook } = await import('./look-editor');
    expect(presetIndex(fromLook(prof as never))).toBe(3);
  });

  it('QA-COOP-08: Join -> Change look -> Done returns to the Join tab with the code kept', async () => {
    const { t, g } = await setup();
    g.systems.get('title').open('together', { tab: 0 });
    t.frames(3);
    click(t, 't.tabs#1');
    for (const ch of 'KTRW') click(t, `k.${ch}`);
    g.settings.set('player.name', 'Bo');
    click(t, 'j.look');
    expect(g.ui.top).toBe(SCREENS.create);
    click(t, 'pre.2');
    click(t, 'c.begin');
    expect(g.ui.top).toBe(SCREENS.together);
    t.frames(2);
    // the Join button only exists on the Join tab, and it is enabled with the kept code
    expect(hits(g).some((h) => h.id === 'k.del')).toBe(true);
    expect(hits(g).some((h) => h.id === 't.join')).toBe(true);
    // the typed code survived the trip: Join knocks on KTRW
    const joined: string[] = [];
    (t.kernel.session as unknown as { join(room: string): Promise<void> }).join = async (room: string) => { joined.push(room); };
    click(t, 't.join');
    await t.flush();
    expect(joined).toEqual(['KTRW']);
  });
});
