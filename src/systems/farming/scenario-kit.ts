/**
 * Helpers for the tools/scenario/farm-*.ts scenarios (dev only). They act exactly like a player:
 * select a hotbar slot, stand next to a tile, call the `player.use` / `player.interact` actions.
 */
import type { Game } from '@/core/game';
import { TILE, type Dir } from '@/core/types';

const sleep = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000));

/** Put an item in the hotbar (giving it if missing) and select it. */
export async function hold(game: Game, id: string, qty = 1): Promise<void> {
  const p = game.player;
  const have = p.inventory.count(id);
  if (have < qty) p.give(id, qty - have, { silent: true });
  let slot = p.inventory.slots.findIndex((s) => s?.id === id);
  if (slot >= 12) {
    const free = p.inventory.slots.slice(0, 12).findIndex((s) => !s);
    const to = free >= 0 ? free : 11;
    await game.net.call('player.moveItem', { from: slot, to });
    slot = to;
  }
  if (slot >= 0) await game.net.call('player.hotbar', { slot });
}

/** Stand on the tile below/left/... of (tx, ty) facing it. */
export function standBy(game: Game, tx: number, ty: number, facing: Dir = 'up'): void {
  const e = game.player.entity;
  const off = { up: [0, 1], down: [0, -1], left: [1, 0], right: [-1, 0] }[facing];
  const sx = tx + off[0]!, sy = ty + off[1]!;
  game.world.teleport(e, e.mapId, sx * TILE + TILE / 2, sy * TILE + TILE - 2, facing);
  e.facing = facing;
}

export async function useAt(game: Game, tx: number, ty: number, facing: Dir = 'up', charge = 0): Promise<boolean> {
  standBy(game, tx, ty, facing);
  try { return (await game.net.call<{ handled: boolean }>('player.use', { tx, ty, facing, charge })).handled; } catch { return false; }
}

export async function interactAt(game: Game, tx: number, ty: number, facing: Dir = 'up'): Promise<boolean> {
  standBy(game, tx, ty, facing);
  try { return (await game.net.call<{ handled: boolean }>('player.interact', { tx, ty, facing })).handled; } catch { return false; }
}

/** End the day through the real pipeline; falls back to the farming debug grow if a summary screen holds it. */
export async function nextDay(game: Game): Promise<void> {
  let done = false;
  void game.clock.endDay().then(() => { done = true; });
  for (let i = 0; i < 60 && !done; i++) {
    await sleep(0.25);
    // The day system's summary waits for every player to dismiss it.
    try { await game.net.call('day.dismiss', {}); } catch { /* no day system / not yet */ }
  }
  if (!done) game.debug.run('farm grow 1');
}

export const wait = sleep;
