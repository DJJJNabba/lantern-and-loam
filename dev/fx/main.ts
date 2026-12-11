/**
 * FX gallery: boots the real WebGL2 renderer with the fx art + reference terrain, and fires every particle preset in
 * a labelled grid on a loop, plus floating text, itemFly, hitstop, flash, shake and pop demos.
 *
 * URL params
 *   preset=all | id[,id...]   which cells (default all public presets + demos)
 *   t=<seconds>               emit once at 0, simulate to t with a fixed 1/60 step, then freeze (deterministic shots)
 *   night=1  season=autumn    lighting / seasonal palette        scale=<n>  world scale (default 3)
 *   period=<s>                loop period (default 1.8)          low=1      low-quality particle thinning
 *   labels=0  hud=0           hide labels / stats line           seed=<n>   particle rng seed
 * window.__ready after the first presented frame; window.__fx = the FxService.
 */
import { DEFAULT_ATMOSPHERE, Renderer } from '@/engine/render';
import type { AtmosphereState, CameraState } from '@/core/render';
import type { Game } from '@/core/game';
import { buildStore } from '@/engine/sprites/provider';
import { drawText, layoutText } from '@/engine/ui/font';
import { FxService, HELPER_PRESETS, attachFx, fxExt } from '@/engine/fx';

declare global { interface Window { __ready?: boolean; __fx?: FxService; __fxInfo?: unknown } }

const params = new URLSearchParams(location.search);
const num = (k: string, d: number) => { const v = Number(params.get(k)); return params.has(k) && Number.isFinite(v) ? v : d; };
const season = params.get('season') ?? 'summer';
const night = params.get('night') === '1';
const freezeAt = params.has('t') ? num('t', 0.25) : null;
const period = num('period', 1.8);
const showLabels = params.get('labels') !== '0';

const DEMOS = ['text', 'itemFly', 'hitstop', 'pop', 'flash', 'shake'];
const SOIL = new Set(['dirt', 'soil_dry', 'water', 'seeds', 'dust', 'hitstop']);
const WATER = new Set(['splash', 'ripple', 'bubble']);
const EMIT_Z: Record<string, number> = { leaves: 18, petals: 12, feathers: 8, hearts: 0, zzz: 0 };

async function main(): Promise<void> {
  const canvas = document.getElementById('game') as HTMLCanvasElement;
  const r = new Renderer(canvas, { quality: { auto: false } });
  const sc = num('scale', 3);
  r.setScale(sc, sc);
  const loaders = {
    ...import.meta.glob('/src/art/fx/*.art.ts'),
    ...import.meta.glob('/src/art/fonts/*.art.ts'),
    ...import.meta.glob('/src/art/reference/{terrain,items,character,nature}.art.ts'),
  } as Record<string, () => Promise<unknown>>;
  const store = await buildStore(loaders, (...a) => console.debug('[sprites]', ...a));
  r.setAtlas(store.atlas);

  // a minimal game for the service: renderer, sprites, clock, settings, one fake player
  const player = { id: 'p1', mapId: '', entity: { x: 0, y: 0, mapId: '' } };
  const game = {
    renderer: r, sprites: store,
    clock: { season },
    settings: { get: <T>(k: string, d: T): T => (k === 'fx.quality' && params.get('low') === '1' ? ('low' as unknown as T) : d), set() {}, onChange: () => () => {} },
    players: { get: (id: string) => (id === 'p1' ? player : undefined), all: () => [player], onMap: () => [player] },
    input: { isTouch: false },
    debug: { log: (...a: unknown[]) => console.debug('[fx]', ...a) },
  } as unknown as Partial<Game>;
  const fx = new FxService(game);
  attachFx(game, fx);
  fx.particles.reseed(num('seed', 7));
  window.__fx = fx;

  // ---------------------------------------------------------------- grid
  const sel = params.get('preset') ?? 'all';
  const presets = fx.particles.ids().filter((id) => !HELPER_PRESETS.includes(id));
  const cells = sel === 'all' ? [...presets, ...DEMOS] : sel.split(',').filter(Boolean);
  const cols = Math.min(cells.length, num('cols', cells.length > 20 ? 8 : Math.ceil(Math.sqrt(cells.length))));
  const rows = Math.ceil(cells.length / cols);
  const CW = cells.length === 1 ? 128 : 80, CH = cells.length === 1 ? 96 : 68;
  const W = cols * CW, H = rows * CH;
  const camera: CameraState = { x: W / 2, y: H / 2 };
  fx.viewCenter = camera;
  const centre = (i: number) => ({ x: (i % cols) * CW + CW / 2, y: Math.floor(i / cols) * CH + CH / 2 + 8 });
  player.entity.x = 0; player.entity.y = 0;

  const atmos: AtmosphereState = {
    ...DEFAULT_ATMOSPHERE, seasonRow: `season.${season}`, shadowAlpha: 0.3, bloom: night ? 0.8 : 0.35,
    ...(night ? { ambient: [0.3, 0.36, 0.62] as const, tint: [0.9, 0.9, 1] as const, waterSparkle: 0.2 } : {}),
  };

  const fire = (i: number) => {
    const id = cells[i], c = centre(i);
    switch (id) {
      case 'text':
        fx.text('+12', c.x - 14, c.y - 4, { color: [1, 0.86, 0.38, 1] });
        fx.text('+3', c.x - 12, c.y - 4, { icon: 'ref.item.turnip' });
        fx.text('Rare!', c.x + 12, c.y - 4, { color: 'amber.4' });
        break;
      case 'itemFly': {
        player.entity.x = c.x + 22; player.entity.y = c.y + 10;
        fx.itemFly('ref.item.turnip', c.x - 18, c.y + 6, 'p1');
        fx.itemFly('ref.item.tea_leaf', c.x - 22, c.y + 2, 'p1', { delay: 0.12 });
        fx.pop('crop', 1);
        break;
      }
      case 'hitstop': fx.emit('dirt', c.x, c.y + 6); fx.hitstop(60); break;
      case 'pop': fx.pop('bush', 1); fx.emit('leaves', c.x, c.y + 4, { z: 10, count: 4 }); break;
      case 'flash': fx.flash([1, 0.95, 0.8, 0.35], 0.25); fx.emit('crit', c.x, c.y); break;
      case 'shake': fx.shake(3, 0.3); fx.emit('stone', c.x, c.y + 4); fx.emit('hit', c.x, c.y); break;
      default: fx.emit(id, c.x, c.y + 6, { z: EMIT_Z[id] ?? 0 });
    }
  };
  const fireAll = () => { for (let i = 0; i < cells.length; i++) fire(i); };

  // ---------------------------------------------------------------- frame
  const hud = document.getElementById('hud')!;
  if (params.get('hud') === '0') hud.style.display = 'none';
  let simTime = 0, nextFire = 0, frozen = false;
  if (freezeAt !== null) {
    fireAll();
    const steps = Math.round(freezeAt * 60);
    for (let s = 0; s < steps; s++) fx.update(1 / 60);
    frozen = true;
  }

  const drawBackdrop = () => {
    const tiles = (x0: number, y0: number, w: number, h: number, id: string, variants: number, layer: 'ground' | 'water') => {
      for (let ty = 0; ty < h; ty += 16) for (let tx = 0; tx < w; tx += 16) {
        const v = ((tx * 7 + ty * 13) >> 4) % variants;
        r.sprite({ sprite: id, frame: v * 16 + 15, x: x0 + tx, y: y0 + ty, layer });
      }
    };
    tiles(-64, -64, W + 128, H + 128, 'ref.terrain.grass', 4, 'ground');
    for (let i = 0; i < cells.length; i++) {
      const c = centre(i), id = cells[i];
      if (SOIL.has(id)) tiles(c.x - 24, c.y - 8, 48, 32, 'ref.terrain.dirt', 2, 'ground');
      if (WATER.has(id)) tiles(c.x - 32, c.y - 8, 64, 32, 'ref.terrain.water', 1, 'ground');
      if (id === 'itemFly') {
        r.sprite({ sprite: 'ref.char.player', x: player.entity.x, y: player.entity.y, shadow: 'blob' });
        const p = fx.popScale('crop');
        r.sprite({ sprite: 'ref.bush.tea', x: c.x - 18, y: c.y + 8, scaleX: 0.6 * p.sx, scaleY: 0.6 * p.sy, shadow: 'blob' });
      }
      if (id === 'pop') {
        const p = fx.popScale('bush');
        r.sprite({ sprite: 'ref.bush.tea', x: c.x, y: c.y + 8, scaleX: p.sx, scaleY: p.sy, shadow: 'blob' });
      }
    }
  };

  let frames = 0, last = performance.now();
  const loop = (now: number) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!frozen) {
      simTime += dt;
      if (simTime >= nextFire) { fireAll(); nextFire = simTime + period; }
      fx.update(dt);
    }
    const sh = fxExt(game).shakeOffset;
    r.begin({ x: camera.x, y: camera.y, ox: sh.x, oy: sh.y }, atmos);
    drawBackdrop();
    fx.draw();
    r.end();
    if (showLabels) {
      for (let i = 0; i < cells.length; i++) {
        const c = centre(i), p = r.worldToUi(c.x, c.y + CH / 2 - 14);
        const lay = layoutText(cells[i], { font: 'small' });
        drawText(r.ui, lay, Math.round(p.x - lay.w / 2), Math.round(p.y), { color: 'paper.4', outline: 'ink.0' });
      }
    }
    fx.drawUi();
    r.present();
    frames++;
    if (frames % 15 === 0) hud.textContent = JSON.stringify({ ...fxExt(game).stats, sprites: r.stats.sprites, cpuMs: r.stats.cpuMs?.toFixed(2) });
    window.__fxInfo = { ...fxExt(game).stats, cells: cells.length, missing: r.missing?.() ?? [] };
    if (frames === 2) window.__ready = true;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

main().catch((e) => { console.error(e); (window as unknown as { __errors: unknown[] }).__errors = [String(e)]; window.__ready = true; });
