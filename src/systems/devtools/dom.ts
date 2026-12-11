/** Tiny DOM helpers for the dev tools (dev-only; plain DOM by design). */
export const MONO = '12px/1.35 ui-monospace, Consolas, Menlo, monospace';

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, style: Partial<CSSStyleDeclaration> = {}, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  Object.assign(e.style, style);
  if (text !== undefined) e.textContent = text;
  return e;
}

export const panelStyle: Partial<CSSStyleDeclaration> = {
  position: 'fixed', font: MONO, color: '#f3ead2', background: 'rgba(20, 16, 30, 0.86)', border: '1px solid #4a3f66',
  borderRadius: '6px', padding: '6px 8px', zIndex: '9990', whiteSpace: 'pre', pointerEvents: 'auto',
  boxShadow: '0 2px 10px rgba(0,0,0,0.4)',
};

/** Make a panel draggable by a handle element. */
export function draggable(panel: HTMLElement, handle: HTMLElement): void {
  handle.style.cursor = 'move';
  handle.addEventListener('pointerdown', (e) => {
    const r = panel.getBoundingClientRect();
    const ox = e.clientX - r.left; const oy = e.clientY - r.top;
    const move = (m: PointerEvent) => {
      panel.style.left = `${Math.max(0, m.clientX - ox)}px`; panel.style.top = `${Math.max(0, m.clientY - oy)}px`;
      panel.style.right = 'auto'; panel.style.bottom = 'auto';
    };
    const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
    e.preventDefault();
  });
}

/** JSON with a length cap, for state dumps. */
export function short(v: unknown, max = 400): string {
  let s: string;
  try { s = JSON.stringify(v); } catch { s = String(v); }
  if (s === undefined) s = String(v);
  return s.length > max ? `${s.slice(0, max)}…` : s;
}

/** Keep DOM events inside dev panels from reaching the game (text inputs are already ignored by the kernel). */
export function isolate(e: HTMLElement): void {
  for (const t of ['pointerdown', 'pointerup', 'wheel', 'contextmenu']) e.addEventListener(t, (ev) => ev.stopPropagation());
}
