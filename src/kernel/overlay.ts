/** Dev-only DOM overlay: lists module/runtime errors, and a small badge while no renderer is installed. */
import type { ErrorLog, KernelError } from './errors';

export function installErrorOverlay(errors: ErrorLog, doc: Document = document): () => void {
  const box = doc.createElement('div');
  box.setAttribute('data-kernel-overlay', '');
  Object.assign(box.style, {
    position: 'fixed', left: '8px', bottom: '8px', maxWidth: 'min(720px, calc(100vw - 16px))', maxHeight: '40vh', overflow: 'auto',
    font: '12px/1.4 ui-monospace, Consolas, monospace', color: '#ffe9e4', background: 'rgba(60, 10, 20, 0.88)',
    border: '1px solid #c0485a', borderRadius: '6px', padding: '6px 8px', zIndex: '9999', display: 'none', whiteSpace: 'pre-wrap',
    pointerEvents: 'auto', cursor: 'pointer',
  } satisfies Partial<CSSStyleDeclaration>);
  box.title = 'Click to collapse';
  let collapsed = false;
  box.addEventListener('click', () => { collapsed = !collapsed; render(); });
  doc.body.appendChild(box);

  const render = () => {
    const list: KernelError[] = errors.list;
    box.style.display = list.length ? 'block' : 'none';
    const head = `${list.length} module/runtime error${list.length === 1 ? '' : 's'} (window.__errors)`;
    box.textContent = collapsed ? `▸ ${head}` : `▾ ${head}\n` + list.map((e) => `• [${e.kind}] ${e.path}\n    ${e.message}${e.count > 1 ? `  (x${e.count})` : ''}`).join('\n');
  };
  const off = errors.onReport(() => render());
  render();
  return () => { off(); box.remove(); };
}

/** Small "alive" badge shown while no renderer provider exists. */
export function installStatusBadge(text: () => string, doc: Document = document): { update(): void; remove(): void } {
  const el = doc.createElement('div');
  Object.assign(el.style, {
    position: 'fixed', right: '8px', top: '8px', font: '12px/1.4 ui-monospace, Consolas, monospace', color: '#f4e8c8',
    background: 'rgba(26, 20, 35, 0.75)', borderRadius: '6px', padding: '4px 8px', zIndex: '9998', pointerEvents: 'none', whiteSpace: 'pre',
  } satisfies Partial<CSSStyleDeclaration>);
  doc.body.appendChild(el);
  let last = '';
  return {
    update() { const t = text(); if (t !== last) { el.textContent = t; last = t; } },
    remove() { el.remove(); },
  };
}

/**
 * Plain coloured frame (slow lantern-glow pulse) so the page is visibly alive with no renderer installed.
 * Only used when no renderer provider exists, so taking the canvas context here cannot conflict with it.
 */
export function makeFallbackFrame(canvas: HTMLCanvasElement): (time: number) => void {
  let gl: WebGL2RenderingContext | null = null;
  let ctx2d: CanvasRenderingContext2D | null = null;
  try { gl = canvas.getContext('webgl2'); } catch { gl = null; }
  if (!gl) { try { ctx2d = canvas.getContext('2d'); } catch { ctx2d = null; } }
  return (time) => {
    const dpr = Math.min(globalThis.devicePixelRatio || 1, 3);
    const w = Math.max(1, Math.floor(canvas.clientWidth * dpr)); const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const k = 0.5 + 0.5 * Math.sin(time * 0.8);
    const r = 0.10 + 0.05 * k; const g = 0.08 + 0.03 * k; const b = 0.14 + 0.02 * k;
    if (gl) { gl.viewport(0, 0, w, h); gl.clearColor(r, g, b, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
    else if (ctx2d) { ctx2d.fillStyle = `rgb(${r * 255 | 0},${g * 255 | 0},${b * 255 | 0})`; ctx2d.fillRect(0, 0, w, h); }
  };
}

/**
 * Production "something went wrong" toast: a small, non-blocking note when a runtime error is reported (at most once
 * a minute). The game keeps running; details stay in window.__errors / the console.
 */
export function installErrorToast(errors: ErrorLog, doc: Document = document, now: () => number = () => Date.now()): () => void {
  const el = doc.createElement('div');
  el.setAttribute('data-kernel-toast', '');
  el.setAttribute('role', 'status');
  Object.assign(el.style, {
    position: 'fixed', left: '50%', top: '10px', transform: 'translateX(-50%)', maxWidth: 'calc(100vw - 32px)',
    font: '13px/1.35 system-ui, sans-serif', color: '#f4e8c8', background: 'rgba(40, 24, 30, 0.9)',
    border: '1px solid #b9785a', borderRadius: '6px', padding: '6px 12px', zIndex: '9999', pointerEvents: 'none',
    opacity: '0', transition: 'opacity 0.3s', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
  } satisfies Partial<CSSStyleDeclaration>);
  el.textContent = 'Something went wrong. The game will keep running.';
  doc.body.appendChild(el);
  let last = -Infinity;
  let hide: ReturnType<typeof setTimeout> | null = null;
  const off = errors.onReport(() => {
    const t = now();
    if (t - last < 60_000) return;
    last = t;
    el.style.opacity = '1';
    if (hide) clearTimeout(hide);
    hide = setTimeout(() => { el.style.opacity = '0'; }, 5000);
  });
  return () => { off(); if (hide) clearTimeout(hide); el.remove(); };
}
