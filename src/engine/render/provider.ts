/**
 * Render provider (order 10): creates the WebGL2 renderer on <canvas id="game"> and installs it as game.renderer.
 * URL param `quality=low|high` forces a quality preset (high also disables the automatic fallback); otherwise the
 * settings key `gfx.quality` (auto | low | high) is applied and followed.
 */
import { defineProvider } from '@/core/game';
import { kernelOf } from '@/kernel';
import { Renderer } from './renderer';

export default defineProvider({
  id: 'render',
  order: 10,
  create(game) {
    let canvas = document.getElementById('game') as HTMLCanvasElement | null;
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.id = 'game';
      canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block;image-rendering:pixelated';
      document.body.appendChild(canvas);
    }
    const r = new Renderer(canvas);
    const params = new URLSearchParams(location.search);
    const q = params.get('quality');
    if (q === 'low') r.setQualityMode('low');
    else if (q === 'high') r.setQualityMode('high');
    else {
      // settings `gfx.quality` (auto | low | high), applied now and whenever it changes
      const apply = (): void => {
        try { const m = String(game.settings?.get('gfx.quality', 'auto')); r.setQualityMode(m === 'low' || m === 'high' ? m : 'auto'); } catch { /* no settings */ }
      };
      apply();
      try { game.settings?.onChange((k) => { if (k === 'gfx.quality') apply(); }); } catch { /* no settings */ }
    }
    if (params.get('touch') === '1') r.setTouch(true);
    if (params.get('gputime') === '1') r.gpuTiming = true;
    // auto quality: idle (throttled) frames are not slow frames; decide quickly at every session start
    try { const k = kernelOf(game); if (k) r.isIdle = () => k.loop.idling; } catch { /* no kernel (dev pages) */ }
    try { game.events?.on('game:ready', () => r.benchmark()); } catch { /* no events */ }
    if (r.error) game.debug?.log('render', r.error);
    game.renderer = r;
  },
});
