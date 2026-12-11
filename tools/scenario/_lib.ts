/**
 * Scenario contract + helpers (not a scenario itself: '_' files are skipped by the loader).
 * A scenario is a browser-safe module in tools/scenario/<id>.ts that default-exports `defineScenario({...})`.
 * It runs when the game is started with `?scenario=<id>` (dev builds or `debug=1`), after the debug URL params.
 * See src/systems/devtools/README.md.
 */
import type { Game } from '@/core/game';

export interface ScenarioHelpers {
  /** Run a debug command line (same as the backtick console). */
  cmd(line: string): unknown;
  /** Resolve after `seconds` of real time. */
  wait(seconds: number): Promise<void>;
  /** First map id of the list that exists in content (or undefined). */
  pickMap(ids: string[]): string | undefined;
  /** Travel the local player to a map/spot (no transition). Resolves when there. */
  travel(map: string, spot?: string): Promise<void>;
  /** Hide (or show) the HUD if the UI exists. */
  hud(visible: boolean): void;
  log(...args: unknown[]): void;
}

export interface Scenario {
  /** Must equal the file name (tools/scenario/<id>.ts). */
  id: string;
  description?: string;
  /**
   * Debug params applied before `run` (same names as the URL params of ARCHITECTURE §7):
   * map, spot, tx, ty, time, day, season, year, weather, freeze, give, money, flags, hud, cmd.
   * URL params given explicitly win over these.
   */
  params?: Record<string, string>;
  run(game: Game, h: ScenarioHelpers): void | Promise<void>;
}

export const defineScenario = (s: Scenario): Scenario => s;

/** Preferred showcase maps, most finished first. */
export const SHOWCASE_MAPS = ['farm', 'kettlewick', 'terrace_road', 'cedarhush', 'dev.sample'];
