/**
 * Browser boot (ARCHITECTURE §2):
 *  1. kernel services   2. content   3. providers (by order)   4. systems.init (dependency order)
 *  Two phases (loader.ts EARLY_*): 2 and 4 cover only what the title needs; the remaining content and systems load
 *  right after the title is interactive, and every session start waits for them (installLateGate).
 *  5. session: a 'title' system drives it, unless debug params are present (or there is no title) -> throwaway solo
 *  6. debug params applied after 'game:ready'; window.__ready = true after the first frame that follows.
 */
import type { Game } from '@/core/game';
import { applyDebugParams } from './debug-commands';
import { parseParams } from './debug';
import type { KernelError } from './errors';
import { attachDomInput, guessInitialMode } from './input/input-dom';
import { createKernel, type Kernel } from './kernel';
import { installHideAutosave } from './lifecycle';
import { loadContent, loadProviders, loadSystems, splitContent, splitSystems } from './loader';
import { installErrorOverlay, installErrorToast, installStatusBadge, makeFallbackFrame } from './overlay';
import { defaultBackend } from './save/backends';
import { browserStorage } from './settings';

interface KernelWindow { __game?: Game; __kernel?: Kernel; __errors?: KernelError[]; __ready?: boolean; __perf?: (detail?: boolean) => unknown }

export async function boot(): Promise<Kernel> {
  const w = window as unknown as KernelWindow;
  w.__errors ??= [];
  w.__ready = false;
  const dev = import.meta.env.DEV;
  const params = parseParams(location.search);

  // 1. kernel
  const k = createKernel({
    params, backend: () => defaultBackend(), settingsStorage: browserStorage(), errorsMirror: w.__errors,
    inputMode: guessInitialMode(), freeze: dev,
  });
  w.__game = k.game;
  w.__kernel = k;
  // QA / F3: frame-time percentiles (+ per-hook ms once detail was switched on: __perf(true), then sample again)
  w.__perf = (detail?: boolean) => { if (detail !== undefined) { k.perf.detail = detail; k.perf.reset(); } return k.perf.report(); };
  addEventListener('error', (e) => k.report('window', e.error ?? e.message));
  addEventListener('unhandledrejection', (e) => k.report('promise', e.reason));
  if (dev || params.debug) installErrorOverlay(k.errors);
  else installErrorToast(k.errors);

  let canvas = document.getElementById('game') as HTMLCanvasElement | null;
  if (!canvas) { canvas = document.createElement('canvas'); canvas.id = 'game'; document.body.appendChild(canvas); }
  attachDomInput(k.input, canvas);
  const game = k.game as Partial<Game>;
  k.input.mapper = {
    toUi: (x, y) => (game.renderer ? game.renderer.screenToUi(x, y) : { x, y }),
    toWorld: (x, y) => (game.renderer ? game.renderer.screenToWorld(x, y) : { x, y }),
  };

  const bp = (s: string, f: number): void => {
    (globalThis as { __bootScreen?: { progress(stage: string, f: number): void } }).__bootScreen?.progress(s, f);
    if (f >= 1) try { performance.mark(`boot:${s}`); } catch { /* old browsers */ }
  };
  bp('boot', 1);
  // Module maps. Production never ships dev maps, '_' helpers as entries (they are bundled with the files that import
  // them) or the dev tooling system (F3 overlay, console, scenarios; a build made with VITE_DEVTOOLS=1 keeps it as a
  // lazy chunk fetched only with `?debug=1`). The build groups each area into one chunk (vite.config.ts); dev keeps one
  // lazily imported, isolated module per file.
  const contentMods = import.meta.env.PROD
    ? import.meta.glob(['/src/content/*/**/*.ts', '!**/*.test.ts', '!**/_*.ts', '!**/_*/**', '!/src/content/maps/dev_*.ts'])
    : import.meta.glob(['/src/content/*/**/*.ts', '!**/*.test.ts']);
  const providerMods = { ...import.meta.glob('/src/engine/*/provider.ts'), ...import.meta.glob('/src/net/provider.ts') };
  const systemMods = dev || (import.meta.env.VITE_DEVTOOLS === '1' && params.debug)
    ? import.meta.glob('/src/systems/*/index.ts')
    : import.meta.glob(['/src/systems/*/index.ts', '!/src/systems/devtools/index.ts']);
  // Two phases (loader.ts): the title needs only the providers, EARLY_SYSTEMS and EARLY_REGISTRIES; everything else
  // loads right after the title is interactive and is initialised before any session starts (installLateGate).
  const contentSplit = splitContent(contentMods);
  const systemSplit = splitSystems(systemMods);
  // Fetch (and parse) provider + early system code while content loads; the loaders below await the same promises
  // and report failures. (No module reads registries at import time, so the order of evaluation does not matter.)
  for (const imp of [...Object.values(providerMods), ...Object.values(systemSplit.early)]) imp().catch(() => { /* reported by the loader */ });

  // 2. content (early registries)
  const c = await loadContent(contentSplit.early, k.game.content, k.errors, (f) => bp('content', f * 0.99));
  k.debug.log('boot', `content: ${c.defs} definitions from ${c.files} files (+${Object.keys(contentSplit.late).length} after the title)`);
  // the late phase: remaining content + remaining systems, once
  let late: Promise<void> | null = null;
  let lateProgress = 0;
  const lateLoad = (): Promise<void> => (late ??= (async () => {
    const nSys = Object.keys(systemSplit.late).length;
    let sysDone = 0, contentF = 0;
    const upd = (): void => { lateProgress = 0.95 * (0.5 * contentF + 0.5 * (sysDone / Math.max(1, nSys))); };
    for (const imp of Object.values(systemSplit.late)) imp().catch(() => { /* reported by loadSystems */ }).finally(() => { sysDone++; upd(); });
    try {
      const r = await loadContent(contentSplit.late, k.game.content, k.errors, (f) => { contentF = f; upd(); });
      await loadSystems(systemSplit.late, k.game, k.systems, k.errors, (m) => console.warn(m));
      k.debug.log('boot', `late phase: ${r.defs} definitions from ${r.files} files; systems: ${k.systems.ids().join(', ')}`);
    } catch (e) { k.report('boot.late', e, 'load'); }
    lateProgress = 1;
    try { performance.mark('boot:late'); } catch { /* old browsers */ }
  })());
  installLateGate(k, lateLoad, () => lateProgress);

  bp('content', 1);
  // 3. providers
  k.providers.push(...await loadProviders(providerMods, k.game, k.errors));
  k.debug.log('boot', `providers: ${k.providers.map((p) => p.id).join(', ') || '(none)'}`);

  bp('providers', 1);
  // 4. systems (early: the title and what it needs)
  await loadSystems(systemSplit.early, k.game, k.systems, k.errors, (m) => console.warn(m));
  k.debug.log('boot', `systems: ${k.systems.ids().join(', ') || '(none)'}`);

  // Loop (with a visibly alive fallback frame when no renderer exists)
  let readyHook: (() => void) | null = null;
  const markReadyAfterNextFrame = (then?: () => void) => {
    readyHook = () => {
      w.__ready = true; readyHook = null;
      try { performance.mark('boot:ready'); } catch { /* old browsers */ }
      then?.();
    };
  };
  let badge: ReturnType<typeof installStatusBadge> | null = null;
  if (!game.renderer) {
    k.loop.fallbackFrame = makeFallbackFrame(canvas);
    badge = installStatusBadge(() => `Lantern & Loam - kernel running, no renderer yet\n${k.clock.format()}  ${k.clock.season} ${k.clock.day}, year ${k.clock.year}  ${k.clock.weather}`);
  }
  k.loop.afterFrame = () => {
    if (badge && k.loop.frames % 15 === 1) badge.update();
    readyHook?.();
  };
  k.loop.start();
  // Hidden tab: rAF stops; solo time stands still meanwhile (multiplayer keeps flowing on the host), and the next
  // visible frame starts fresh instead of catching up.
  // Co-op: a hidden tab keeps simulating (host) / talking to the relay (guest) on a timer, render-less, capped at
  // 2 s per tick (browsers throttle background timers to ~1 Hz), so guests never see the world freeze.
  let bgTimer: ReturnType<typeof setInterval> | null = null;
  let bgLast = 0;
  const stopBg = () => { if (bgTimer !== null) { clearInterval(bgTimer); bgTimer = null; } };
  // M-06: a back-swipe, an app switch or a tab kill never loses the day: autosave (solo + host) when the page hides.
  const hideSave = installHideAutosave(k);
  // M-11: idle the loop to ~15 fps on the title and under static menus (solo) until input arrives.
  k.loop.idleWhen = () => {
    if (document.hidden) return false;
    const st = k.session.state;
    if (st === 'title') return true;
    if (st !== 'playing' || k.net.mode !== 'solo') return false;
    const ui = game.ui;
    return !!ui && ui.blocking && ui.top !== null;
  };
  // M-10: keep the screen awake while a farm is being played (released on the title; re-taken when visible again).
  k.events.on('session:state', (e) => { void k.platform.keepAwake(e.state === 'playing'); });
  addEventListener('pagehide', () => hideSave('pagehide'));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      hideSave('hidden');
      if (k.net.mode === 'solo') k.clock.pause('hidden');
      else {
        stopBg();
        bgLast = performance.now();
        bgTimer = setInterval(() => {
          if (!document.hidden || k.net.mode === 'solo') { stopBg(); return; }
          const t = performance.now();
          const dt = (t - bgLast) / 1000;
          bgLast = t;
          k.loop.background(dt, 2);
        }, 250);
      }
    } else { stopBg(); k.clock.resume('hidden'); k.loop.resync(); }
  });

  bp('systems', 1);
  // 5. session
  if (k.systems.has('title') && !k.debug.hasSessionParams) {
    k.debug.log('boot', 'title system drives session start');
    markReadyAfterNextFrame(() => { void lateLoad(); });
    return k;
  }
  await lateLoad();
  await startDebugSession(k);
  // 6. debug params
  await applyDebugParams(k);
  markReadyAfterNextFrame();
  return k;
}

interface HoldScreen { progress(f: number): void; done(): void }
type BootScreenHold = { hold?: (label: string) => HoldScreen };

/**
 * Every way into a session (title New / Continue / Join, and any other path through `save` start) waits for the
 * late phase first (remaining content + systems): `session.startNew/continue/join` are wrapped here (systems' `newGame`
 * already needs them) and a `save.beforeStart` hook covers the rest. While it waits the boot screen shows a short "hold" overlay.
 */
function installLateGate(k: Kernel, lateLoad: () => Promise<void>, progress: () => number): void {
  const wait = async (): Promise<void> => {
    let settled = false;
    const p = lateLoad().finally(() => { settled = true; });
    await Promise.resolve();
    if (settled) return;
    const hold = (globalThis as { __bootScreen?: BootScreenHold }).__bootScreen?.hold?.('Reading the almanac');
    const timer = hold ? setInterval(() => hold.progress(progress()), 100) : null;
    try { await p; } finally { if (timer) clearInterval(timer); hold?.done(); }
  };
  const s = k.session as unknown as Record<string, unknown>;
  for (const m of ['startNew', 'continue', 'join'] as const) {
    const f = s[m] as ((...a: unknown[]) => Promise<unknown>) | undefined;
    if (typeof f !== 'function') continue;
    s[m] = async (...a: unknown[]) => { await wait(); return f.apply(k.session, a); };
  }
  k.save.beforeStart(() => wait());
}

async function startDebugSession(k: Kernel): Promise<void> {
  const p = k.debug.params;
  if (p.net === 'join' && p.room) {
    try { await k.net.join(p.room, { name: p.name }); return; }
    catch (e) { k.report('net.join', e); }
  }
  try { await k.startThrowaway(p.seed ? Number(p.seed) : undefined); }
  catch (e) { k.report('session.start', e, 'load'); }
  if (p.net === 'host') {
    try { const r = await k.net.host({ room: p.room, name: p.name }); k.debug.log('net', `hosting room ${r.room} at ${r.url}`); }
    catch (e) { k.report('net.host', e); }
  }
}
