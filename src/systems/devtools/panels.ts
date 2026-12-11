/** Floating dev panels: sprite viewer (`sprite <id>`) and the frame-time graph (`perf`). */
import type { Game } from '@/core/game';
import { drawScaled, indexedToImageData, paletteRow } from './blit';
import { draggable, el, isolate, panelStyle } from './dom';

/** Show every frame of a sprite (from the live atlas) plus its anims, in a draggable panel. */
export function showSprite(game: Game, id: string): string {
  const sprites = (game as Partial<Game>).sprites;
  if (!sprites) return 'no sprite store';
  if (!sprites.has(id)) return `no sprite "${id}" (see "missing" or dev/tools/sprites.html)`;
  const frames = sprites.frames(id);
  const atlas = sprites.atlas;
  const f0 = frames[0];
  const scale = Math.max(1, Math.min(8, Math.floor(160 / Math.max(f0.w, f0.h))));
  const panel = el('div', { ...panelStyle, right: '12px', top: '100px', maxWidth: '70vw', maxHeight: '80vh', overflow: 'auto', whiteSpace: 'normal' });
  panel.setAttribute('data-devtools', 'sprite');
  isolate(panel);
  const head = el('div', { display: 'flex', justifyContent: 'space-between', gap: '12px', marginBottom: '4px' });
  const anims = sprites.atlas.anims.get(id) ?? {};
  head.append(el('b', {}, `${id}  ${f0.w}×${f0.h}  ${frames.length} frame${frames.length === 1 ? '' : 's'}  anchor ${f0.ax},${f0.ay}`));
  const close = el('span', { cursor: 'pointer', color: '#ff9a8a' }, '✕');
  close.onclick = () => panel.remove();
  head.append(close);
  panel.append(head);
  if (Object.keys(anims).length) panel.append(el('div', { color: '#9d8fc0', marginBottom: '4px' }, `anims: ${Object.entries(anims).map(([k, a]) => `${k}[${a.frames.join(',')}]@${a.fps}`).join('  ')}`));
  const grid = el('div', { display: 'flex', flexWrap: 'wrap', gap: '6px' });
  const rgba = paletteRow(atlas.palette, game.clock ? `season.${game.clock.season}` : 0);
  for (const fr of frames) {
    const cv = el('canvas', { background: 'repeating-conic-gradient(#3a3350 0% 25%, #2a2440 0% 50%) 50% / 16px 16px', imageRendering: 'pixelated' });
    cv.width = fr.w * scale; cv.height = fr.h * scale;
    const page = atlas.pages[fr.page];
    if (page) drawScaled(cv.getContext('2d')!, indexedToImageData(page, rgba, fr.x, fr.y, fr.w, fr.h), 0, 0, scale);
    const cell = el('div', { textAlign: 'center' });
    cell.append(cv, el('div', { color: '#9d8fc0' }, String(fr.index)));
    grid.append(cell);
  }
  panel.append(grid);
  draggable(panel, head);
  document.body.appendChild(panel);
  return `showing ${id} (${frames.length} frames)`;
}

/** Rolling frame-time graph (ms per frame; lines at 16.7 and 33.3 ms). */
export class PerfGraph {
  readonly canvas: HTMLCanvasElement;
  private readonly samples = new Float32Array(240);
  private n = 0;
  visible = false;

  constructor() {
    this.canvas = el('canvas', { ...panelStyle, padding: '0', right: '8px', top: '8px', width: '240px', height: '80px', display: 'none', pointerEvents: 'none' });
    this.canvas.width = 240; this.canvas.height = 80;
    this.canvas.setAttribute('data-devtools', 'perf');
    document.body.appendChild(this.canvas);
  }

  toggle(on = !this.visible): void { this.visible = on; this.canvas.style.display = on ? 'block' : 'none'; }

  push(ms: number): void {
    this.samples[this.n++ % this.samples.length] = ms;
    if (!this.visible || this.n % 2) return;
    const ctx = this.canvas.getContext('2d'); if (!ctx) return;
    const W = 240; const H = 80; const max = 50;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(20,16,30,0.85)'; ctx.fillRect(0, 0, W, H);
    for (const [ms2, c] of [[16.7, '#4caf7a'], [33.3, '#d8a040']] as const) {
      ctx.fillStyle = c; ctx.fillRect(0, H - (ms2 / max) * H, W, 1);
    }
    let worst = 0; let sum = 0;
    for (let i = 0; i < W; i++) {
      const v = this.samples[(this.n - W + i + this.samples.length * 4) % this.samples.length];
      worst = Math.max(worst, v); sum += v;
      const h = Math.min(H, (v / max) * H);
      ctx.fillStyle = v > 33.3 ? '#ff6a5a' : v > 17.5 ? '#f0c050' : '#8fd0ff';
      ctx.fillRect(i, H - h, 1, h);
    }
    ctx.fillStyle = '#f3ead2'; ctx.font = '10px ui-monospace, monospace';
    ctx.fillText(`avg ${(sum / W).toFixed(1)} ms  worst ${worst.toFixed(1)} ms`, 4, 11);
  }

  destroy(): void { this.canvas.remove(); }
}
