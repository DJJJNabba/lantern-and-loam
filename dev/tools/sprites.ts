/**
 * Sprite browser (owner: devtools). Bakes every src/art/**\/*.art.ts sprite in the page (broken modules/sprites are
 * listed, never fatal) and shows a searchable grid with animation playback, palette rows, backgrounds and zoom.
 * URL state: ?q=item.&row=season.autumn&bg=grass&zoom=4&sel=<id>&play=0
 */
import type { BakedSprite, PaletteData, SpriteSource } from '@/core/art';
import { indexedToImageData, paletteRow } from '@/systems/devtools/blit';

const MODULES = import.meta.glob('/src/art/**/*.art.ts') as Record<string, () => Promise<{ default?: unknown }>>;
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const q = $<HTMLInputElement>('q'); const rowSel = $<HTMLSelectElement>('row'); const bgSel = $<HTMLSelectElement>('bg');
const zoomSel = $<HTMLSelectElement>('zoom'); const playBtn = $<HTMLButtonElement>('play');
const grid = $<HTMLDivElement>('grid'); const detail = $<HTMLDivElement>('detail'); const errorsEl = $<HTMLDivElement>('errors');
const countEl = $<HTMLSpanElement>('count'); const chips = $<HTMLDivElement>('chips');

interface Entry { b: BakedSprite; file: string; card?: HTMLDivElement; canvas?: HTMLCanvasElement; frame: number; visible: boolean }
const entries: Entry[] = [];
const errors: string[] = [];
let palette: PaletteData | null = null;
let prefix = '';
let selected: Entry | null = null;
let detailAnim: string | null = null;
/** Cache: sprite id + row -> 1× canvases per frame. */
const cache = new Map<string, HTMLCanvasElement[]>();

const params = new URLSearchParams(location.search);
const state = { q: params.get('q') ?? '', row: params.get('row') ?? 'base', bg: params.get('bg') ?? 'checker', zoom: Number(params.get('zoom') ?? 2), play: params.get('play') !== '0' };

function saveUrl(): void {
  const p = new URLSearchParams();
  if (state.q) p.set('q', state.q); if (state.row !== 'base') p.set('row', state.row); if (state.bg !== 'checker') p.set('bg', state.bg);
  if (state.zoom !== 2) p.set('zoom', String(state.zoom)); if (!state.play) p.set('play', '0'); if (selected) p.set('sel', selected.b.id);
  history.replaceState(null, '', `${location.pathname}${p.toString() ? `?${p}` : ''}`);
}

function bgStyle(): string {
  if (!palette) return '#222';
  const css = (name: string, fallback: string) => {
    const i = palette!.names[name]; if (i === undefined) return fallback;
    const c = palette!.rgba; return `rgb(${c[i * 4]},${c[i * 4 + 1]},${c[i * 4 + 2]})`;
  };
  switch (state.bg) {
    case 'grass': return css('grass.3', '#5fa055');
    case 'dirt': return css('earth.3', '#8f603f');
    case 'dark': return css('ink.0', '#1a1423');
    case 'paper': return css('paper.3', '#f0e6c8');
    default: return 'repeating-conic-gradient(#3a3350 0% 25%, #2a2440 0% 50%) 50% / 16px 16px';
  }
}

function framesOf(e: Entry): HTMLCanvasElement[] {
  const key = `${e.b.id}|${state.row}`;
  let list = cache.get(key);
  if (list) return list;
  const rgba = palette ? paletteRow(palette, state.row) : new Uint8Array(1024);
  list = e.b.frames.map((f) => {
    const c = document.createElement('canvas'); c.width = f.w; c.height = f.h;
    try { c.getContext('2d')!.putImageData(indexedToImageData(f, rgba), 0, 0); } catch { /* bad frame */ }
    return c;
  });
  cache.set(key, list);
  return list;
}

function paint(canvas: HTMLCanvasElement, e: Entry, frame: number, zoom: number): void {
  const fr = framesOf(e)[frame % Math.max(1, e.b.frames.length)];
  const w = e.b.w * zoom; const h = e.b.h * zoom;
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h); ctx.imageSmoothingEnabled = false;
  if (fr) ctx.drawImage(fr, 0, 0, w, h);
}

/** Frame to show at time t: the first anim (or the one picked in the detail view), else cycle all frames at 6 fps. */
function frameAt(e: Entry, t: number, anim?: string | null): number {
  const anims = e.b.anims ?? {};
  const name = anim ?? Object.keys(anims)[0];
  const a = name ? anims[name] : undefined;
  if (a && a.frames.length) {
    const i = Math.floor(t * a.fps);
    return a.frames[a.loop === false ? Math.min(i, a.frames.length - 1) : i % a.frames.length];
  }
  return e.b.frames.length > 1 ? Math.floor(t * 6) % e.b.frames.length : 0;
}

const io = new IntersectionObserver((list) => { for (const it of list) { const e = (it.target as HTMLElement & { __e?: Entry }).__e; if (e) e.visible = it.isIntersecting; } }, { rootMargin: '200px' });

function card(e: Entry): HTMLDivElement {
  const d = document.createElement('div') as HTMLDivElement & { __e?: Entry };
  d.className = 'card'; d.__e = e;
  const cv = document.createElement('canvas');
  cv.style.background = bgStyle();
  const anims = Object.keys(e.b.anims ?? {});
  d.append(cv);
  const id = document.createElement('div'); id.className = 'id'; id.textContent = e.b.id; id.title = `${e.b.id}\n${e.file}`;
  const meta = document.createElement('div'); meta.className = 'meta';
  meta.textContent = `${e.b.w}×${e.b.h} · ${e.b.frames.length}f${anims.length ? ` · ${anims.length} anim` : ''}${e.b.meta?.seasonal ? ' · seasonal' : ''}`;
  d.append(id, meta);
  d.onclick = () => select(e);
  e.card = d; e.canvas = cv;
  paint(cv, e, 0, state.zoom);
  io.observe(d);
  return d;
}

function matches(e: Entry): boolean {
  if (prefix && !e.b.id.startsWith(prefix)) return false;
  const words = state.q.toLowerCase().split(/\s+/).filter(Boolean);
  return words.every((w) => e.b.id.toLowerCase().includes(w) || e.file.toLowerCase().includes(w));
}

function render(): void {
  grid.textContent = '';
  let n = 0;
  for (const e of entries) {
    if (!matches(e)) { e.visible = false; continue; }
    if (!e.card) card(e);
    e.canvas!.style.background = bgStyle();
    paint(e.canvas!, e, e.frame, state.zoom);
    grid.append(e.card!);
    n++;
  }
  countEl.textContent = `${n} / ${entries.length} sprites`;
  if (selected) showDetail(selected);
  saveUrl();
}

function select(e: Entry): void {
  selected?.card?.classList.remove('sel');
  selected = e; detailAnim = null; e.card?.classList.add('sel');
  showDetail(e); saveUrl();
}

let detailCanvas: HTMLCanvasElement | null = null;
function showDetail(e: Entry): void {
  const b = e.b;
  detail.textContent = '';
  const h = document.createElement('h2'); h.textContent = b.id; detail.append(h);
  const info = document.createElement('div');
  info.textContent = `${b.w}×${b.h} · ${b.frames.length} frames · anchor ${b.anchor.join(',')} · ${e.file}`;
  detail.append(info);
  const z = Math.max(state.zoom, Math.min(8, Math.floor(220 / Math.max(b.w, b.h))));
  detailCanvas = document.createElement('canvas');
  detailCanvas.style.cssText = `background:${bgStyle()};image-rendering:pixelated;margin-top:8px;max-width:100%`;
  detail.append(detailCanvas);
  const anims = Object.entries(b.anims ?? {});
  if (anims.length) {
    const bar = document.createElement('div');
    for (const [name, a] of anims) {
      const btn = document.createElement('button'); btn.textContent = `${name} [${a.frames.join(',')}] ${a.fps}fps${a.loop === false ? ' once' : ''}`;
      if (name === detailAnim) btn.className = 'on';
      btn.onclick = () => { detailAnim = name; t0 = performance.now(); showDetail(e); };
      bar.append(btn);
    }
    detail.append(bar);
  }
  const frames = document.createElement('div'); frames.className = 'frames';
  b.frames.forEach((_, i) => {
    const cell = document.createElement('div'); const cv = document.createElement('canvas');
    cv.style.background = bgStyle(); paint(cv, e, i, Math.max(1, Math.floor(z / 2)));
    cell.append(cv, document.createTextNode(String(i))); frames.append(cell);
  });
  detail.append(frames);
  const pre = document.createElement('pre'); pre.textContent = JSON.stringify({ anchor: b.anchor, meta: b.meta ?? {}, anims: b.anims ?? {} }, null, 1); detail.append(pre);
  paint(detailCanvas, e, frameAt(e, 0, detailAnim), z);
  (detailCanvas as HTMLCanvasElement & { __z?: number }).__z = z;
}

let t0 = performance.now();
function tick(now: number): void {
  const t = (now - t0) / 1000;
  if (state.play) {
    for (const e of entries) {
      if (!e.visible || e.b.frames.length < 2 || !e.canvas) continue;
      const f = frameAt(e, t);
      if (f !== e.frame) { e.frame = f; paint(e.canvas, e, f, state.zoom); }
    }
    if (selected && detailCanvas && selected.b.frames.length > 1) paint(detailCanvas, selected, frameAt(selected, t, detailAnim), (detailCanvas as HTMLCanvasElement & { __z?: number }).__z ?? state.zoom);
  }
  requestAnimationFrame(tick);
}

async function boot(): Promise<void> {
  try { palette = (await import('@/art/palette')).palette; } catch (e) { errors.push(`palette: ${(e as Error).message}`); }
  for (const r of palette?.rows ?? []) { const o = document.createElement('option'); o.value = o.textContent = r.id; rowSel.append(o); }
  const paths = Object.keys(MODULES).sort();
  const mods = await Promise.all(paths.map(async (p) => { try { return { p, m: await MODULES[p]() }; } catch (e) { errors.push(`${p}: ${(e as Error).message}`); return { p, m: null }; } }));
  const seen = new Set<string>();
  for (const { p, m } of mods) {
    if (!m) continue;
    const list = m.default;
    if (!Array.isArray(list)) { errors.push(`${p}: default export is not a SpriteSource[]`); continue; }
    for (const s of list as SpriteSource[]) {
      if (!s || typeof s.bake !== 'function') { errors.push(`${p}: invalid SpriteSource`); continue; }
      if (seen.has(s.id)) { errors.push(`${p}: duplicate id ${s.id}`); continue; }
      seen.add(s.id);
      try { const b = s.bake(); entries.push({ b, file: p.replace(/^\/src\/art\//, ''), frame: /^(crop|tree)\./.test(b.id) ? b.frames.length - 1 : 0, visible: false }); }
      catch (e) { errors.push(`${p} ${s.id}: bake failed: ${(e as Error).message}`); }
    }
  }
  entries.sort((a, b) => a.b.id.localeCompare(b.b.id));
  errorsEl.textContent = errors.length ? `${errors.length} problem${errors.length === 1 ? '' : 's'}:\n${errors.join('\n')}` : '';
  const prefixes = new Map<string, number>();
  for (const e of entries) { const k = e.b.id.split('.')[0]; prefixes.set(k, (prefixes.get(k) ?? 0) + 1); }
  const chip = (label: string, value: string) => {
    const b = document.createElement('button'); b.textContent = label; if (value === prefix) b.className = 'on';
    b.onclick = () => { prefix = value; for (const c of chips.children) c.classList.remove('on'); b.classList.add('on'); render(); };
    chips.append(b);
  };
  chip(`all ${entries.length}`, '');
  for (const [k, n] of [...prefixes].sort()) chip(`${k} ${n}`, `${k}.`);

  q.value = state.q; rowSel.value = state.row; bgSel.value = state.bg; zoomSel.value = String(state.zoom); playBtn.classList.toggle('on', state.play);
  q.oninput = () => { state.q = q.value; render(); };
  rowSel.onchange = () => { state.row = rowSel.value; render(); };
  bgSel.onchange = () => { state.bg = bgSel.value; render(); };
  zoomSel.onchange = () => { state.zoom = Number(zoomSel.value); render(); };
  playBtn.onclick = () => { state.play = !state.play; playBtn.classList.toggle('on', state.play); saveUrl(); };
  addEventListener('keydown', (e) => {
    if (e.target === q) return;
    if (e.key === '/') { q.focus(); e.preventDefault(); }
    if (e.key === '+' || e.key === '=') { state.zoom = Math.min(8, state.zoom + 1); zoomSel.value = String(state.zoom); render(); }
    if (e.key === '-') { state.zoom = Math.max(1, state.zoom - 1); zoomSel.value = String(state.zoom); render(); }
  });
  render();
  const sel = params.get('sel'); const se = sel ? entries.find((e) => e.b.id === sel) : undefined;
  if (se) select(se);
  requestAnimationFrame(tick);
  (window as unknown as { __ready?: boolean }).__ready = true;
}

void boot();
