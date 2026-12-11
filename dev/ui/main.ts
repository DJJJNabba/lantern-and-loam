/**
 * UI gallery boot: kernel + renderer + sprites + audio + ui providers only (independent of gameplay systems), then the
 * gallery screen and mock HUD from gallery.ts.
 *
 * URL params:  tab=0..3 (initial gallery tab)  open=0 (HUD only)  touch=1 (force touch mode)  dlg=1 (start a dialogue)
 * Test hooks:  window.__ui (the Ui), window.__find(id) -> CSS-px centre of a widget drawn last frame, window.__ready.
 */
import type { Game, Provider } from '@/core/game';
import { createKernel } from '@/kernel';
import { attachDomInput, guessInitialMode } from '@/kernel/input/input-dom';
import { loadContent } from '@/kernel/loader';
import type { Ui } from '@/engine/ui';
import { installGallery } from './gallery';

declare global {
  interface Window { __ui?: Ui; __game?: Game; __ready?: boolean; __find?: (id: string) => { x: number; y: number; w: number; h: number } | null; __errors?: unknown[] }
}

async function main(): Promise<void> {
  window.__ready = false;
  const params = Object.fromEntries(new URLSearchParams(location.search));
  const k = createKernel({ params, inputMode: guessInitialMode(), errorsMirror: (window.__errors ??= []) as never });
  const game = k.game;
  const canvas = document.getElementById('game') as HTMLCanvasElement;
  attachDomInput(k.input, canvas);
  k.input.mapper = {
    toUi: (x, y) => (game.renderer ? game.renderer.screenToUi(x, y) : { x, y }),
    toWorld: (x, y) => (game.renderer ? game.renderer.screenToWorld(x, y) : { x, y }),
  };
  try { await loadContent(import.meta.glob('/src/content/items/**/*.ts'), game.content, k.errors); } catch (e) { console.warn('content', e); }

  const mods = [
    () => import('@/engine/render/provider'),
    () => import('@/engine/sprites/provider'),
    () => import('@/engine/audio/provider'),
    () => import('@/engine/ui/provider'),
  ];
  for (const load of mods) {
    try {
      const p = (await load()).default as Provider;
      await p.create(game);
      k.providers.push(p);
    } catch (e) { console.warn('[ui-gallery] provider failed', e); }
  }
  window.__game = game;
  window.__ui = game.ui as unknown as Ui;
  window.__find = (id: string) => {
    const ui = window.__ui;
    const r = game.renderer;
    if (!ui || !r) return null;
    const hits = ui.debugHits;
    for (let i = hits.length - 1; i >= 0; i--) {
      const h = hits[i];
      if (h.key.endsWith('/' + id)) {
        const b = canvas.getBoundingClientRect();
        const sx = b.width / r.uiView.w, sy = b.height / r.uiView.h;
        return { x: b.left + (h.x + h.w / 2) * sx, y: b.top + (h.y + h.h / 2) * sy, w: h.w * sx, h: h.h * sy };
      }
    }
    return null;
  };

  installGallery(game, params);
  let frames = 0;
  k.loop.afterFrame = () => { if (++frames === 8) window.__ready = true; };
  k.loop.start();
}

main().catch((e) => { console.error('[ui-gallery] boot failed', e); });
