/**
 * Dev tools system (owner: devtools). Active only when `game.debug.enabled` AND (dev build OR `?debug=1`).
 *   F3        overlay: fps / frame ms / renderer stats, map, player tile + terrain, thing under the pointer, clock, net, errors
 *   ` (Backquote)  console over game.debug commands (history, Tab completion)
 *   ?scenario=<id> run tools/scenario/<id>.ts after boot (sets window.__scenarioDone)
 * On touch devices a small "dev" button toggles the overlay (tap) or the console (long-press).
 * See README.md.
 */
import { defineSystem, type Game } from '@/core/game';
import { DevConsole } from './console';
import { registerCommands } from './commands';
import { el, MONO } from './dom';
import { Overlay } from './overlay';
import { PerfGraph } from './panels';
import { runScenario, scenarioIds } from './scenario';

export interface DevtoolsApi {
  readonly active: boolean;
  toggleOverlay(on?: boolean): void;
  toggleConsole(on?: boolean): void;
  togglePerf(on?: boolean): void;
  runScenario(id: string): Promise<void>;
  scenarios(): string[];
}

declare module '@/core/game' {
  interface SystemApis { devtools: DevtoolsApi }
}

interface Ui { overlay: Overlay; console: DevConsole; perf: PerfGraph; pendingScenario: string | null; started: boolean }
// Dev-only DOM handles (not gameplay state, never saved or replicated), keyed by game so tests can make several games.
const uis = new WeakMap<Game, Ui>();

const NOOP: DevtoolsApi = {
  active: false, toggleOverlay() {}, toggleConsole() {}, togglePerf() {}, runScenario: async () => {}, scenarios: () => [],
};

export function devtoolsEnabled(game: Game): boolean {
  const dev = typeof import.meta !== 'undefined' && !!import.meta.env?.DEV;
  return !!game.debug?.enabled && (dev || game.debug.params.debug === '1') && typeof document !== 'undefined';
}

function touchButton(ui: Ui): void {
  const b = el('div', {
    position: 'fixed', left: '50%', top: '4px', transform: 'translateX(-50%)', font: MONO, fontSize: '11px', color: '#f3ead2', background: 'rgba(40,30,60,0.6)',
    border: '1px solid #6a5a90', borderRadius: '10px', padding: '2px 8px', zIndex: '9996', userSelect: 'none', touchAction: 'none',
  }, 'dev');
  b.setAttribute('data-devtools', 'button');
  let timer: ReturnType<typeof setTimeout> | null = null; let long = false;
  b.addEventListener('pointerdown', (e) => { e.stopPropagation(); long = false; timer = setTimeout(() => { long = true; ui.console.toggle(); }, 500); });
  b.addEventListener('pointerup', (e) => { e.stopPropagation(); if (timer) clearTimeout(timer); if (!long) ui.overlay.toggle(); });
  document.body.appendChild(b);
}

export default defineSystem<DevtoolsApi>({
  id: 'devtools',
  init(game) {
    if (!devtoolsEnabled(game)) return NOOP;
    const ui: Ui = {
      overlay: new Overlay(game), perf: new PerfGraph(), pendingScenario: game.debug.params.scenario || null, started: false,
      console: undefined as unknown as DevConsole,
    };
    const completers = registerCommands(game, {
      togglePerf: () => { ui.perf.toggle(); return ui.perf.visible; },
      toggleOverlay: () => { ui.overlay.toggle(); return ui.overlay.shown; },
    });
    ui.console = new DevConsole(game, completers);
    uis.set(game, ui);
    ui.console.print('Lantern & Loam dev console — "help" lists commands, Tab completes. F3 toggles the overlay.', '#9d8fc0');

    addEventListener('keydown', (e) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (e.code === 'F3') { ui.overlay.toggle(); e.preventDefault(); }
      else if (e.code === 'Backquote') { ui.console.toggle(); e.preventDefault(); }
    });
    if (game.input?.isTouch || (typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches)) touchButton(ui);
    game.events.on('game:ready', () => { ui.started = true; });
    if (game.debug.params.overlay === '1') ui.overlay.toggle(true);
    if (game.debug.params.perf === '1') ui.perf.toggle(true);

    return {
      active: true,
      toggleOverlay: (on) => ui.overlay.toggle(on),
      toggleConsole: (on) => ui.console.toggle(on),
      togglePerf: (on) => ui.perf.toggle(on),
      runScenario: (id) => runScenario(game, id),
      scenarios: scenarioIds,
    };
  },
  update(dt, game) {
    const ui = uis.get(game);
    if (!ui) return;
    ui.overlay.update(dt);
    ui.perf.push(game.renderer?.stats?.frameMs ?? dt * 1000);
    // Run a ?scenario= once the session is up and the kernel has applied the URL debug params (window.__ready).
    if (ui.pendingScenario && ui.started && (window as unknown as { __ready?: boolean }).__ready) {
      const id = ui.pendingScenario; ui.pendingScenario = null;
      void runScenario(game, id);
    }
  },
});
