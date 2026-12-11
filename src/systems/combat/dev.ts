/**
 * Dev-only staging helpers for tools/scenario/combat-*.ts (never import from shipped code).
 * Exposes `window.__combatDev` so shot scripts can freeze/unfreeze and step time between screenshots.
 */
import type { Game } from '@/core/game';
import type { Entity } from '@/core/world';
import { kernelOf } from '@/kernel';
import { runtimeOf } from './index';
import { monOf, setState } from './monster';
import { brainOf, damageMonster } from './mobs';
import { monstersOn } from './runtime';

export interface CombatDev {
  freeze(on: boolean): void;
  /** Run for `seconds` (real time) then freeze again. */
  step(seconds: number): Promise<void>;
  /** Wait (unfrozen) until `pred()` or `timeout` seconds. */
  until(pred: () => boolean, timeout?: number): Promise<boolean>;
  monsters(): Entity[];
}

export function installDev(game: Game): CombatDev {
  const k = kernelOf(game);
  const sleep = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000));
  const dev: CombatDev = {
    freeze(on) { if (k) k.timeScale = on ? 0 : 1; },
    async step(seconds) { dev.freeze(false); await sleep(seconds); dev.freeze(true); },
    async until(pred, timeout = 5) {
      dev.freeze(false);
      const t0 = performance.now();
      while (!pred() && performance.now() - t0 < timeout * 1000) await sleep(0.016);
      return pred();
    },
    monsters: () => monstersOn(game, game.world.current.id),
  };
  (window as unknown as { __combatDev?: CombatDev }).__combatDev = dev;
  return dev;
}

/** Hold the weapon with this id (puts it in hotbar slot 7 if needed) through the real hotbar action. */
export async function holdWeapon(game: Game, id: string): Promise<void> {
  const p = game.player;
  let slot = p.inventory.slots.findIndex((s, i) => i < 12 && s?.id === id);
  if (slot < 0) { p.inventory.set(7, { id, qty: 1 }); slot = 7; }
  if (game.systems.has('players')) await game.systems.get('players').actions.hotbar({ slot });
}

/** Clear the map, then spawn monsters at offsets (px) from the player. Returns the entities. */
export function stage(game: Game, foes: { id: string; dx: number; dy: number; awake?: boolean }[]): Entity[] {
  const rt = runtimeOf(game);
  if (!rt) return [];
  for (const e of monstersOn(game, game.world.current.id)) game.world.despawn(e);
  const pe = game.player.entity;
  return foes.map((f) => rt.spawnMonster?.(pe.mapId, f.id, pe.x + f.dx, pe.y + f.dy, { awake: f.awake ?? true })).filter((e): e is Entity => !!e);
}

/** Skip a boss intro and optionally knock it into phase 2. */
export function bossReady(game: Game, e: Entity, phase2 = false): void {
  const rt = runtimeOf(game);
  const m = rt ? monOf(rt, e) : null;
  if (!rt || !m) return;
  if (!m.ai.n.__init) { m.ai.n.__init = 1; brainOf(m).init?.(m); }
  setState(m, 'idle');
  if (phase2) {
    const mhp = Number(e.data.mhp);
    game.world.patchEntity(e, { hp: Math.ceil(mhp * 0.52) });
    damageMonster(rt, e, { dmg: Math.ceil(mhp * 0.03), by: game.player });
  }
}

/** Put the local player in godmode (authority). */
export function god(game: Game): void { game.debug.run('godmode on'); }

/** Land the final blow on a monster as the local player. */
export function finish(game: Game, e: Entity): void {
  const rt = runtimeOf(game);
  if (rt) damageMonster(rt, e, { dmg: Number(e.data.hp) + 1, by: game.player, crit: true });
}
