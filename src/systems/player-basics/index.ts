/**
 * player-basics: drives the player service lifecycle (new-game kit, avatar spawning, position/map sync) and exposes
 * its API as `game.systems.get('players')`. The service itself is installed by src/engine/players/provider.ts.
 */
import { defineSystem, type Game } from '@/core/game';
import type { IInventory, IPlayer } from '@/core/player';
import type { ItemStack, PlayerId, Unsub } from '@/core/types';
import type { Entity, IMap, WorldObject } from '@/core/world';
import {
  checkPickup, pickUpObject, playersOf,
  type DropOpts, type InvRef, type InventoryResolver, type PickupCheck, type PlayerActions, type PlayersService,
  type PoseInput, type PoseState, type Prompt, type PromptSource, type UseCheck,
} from '@/engine/players';

export interface PlayersApi {
  /** The service (also `game.players`). */
  readonly service: PlayersService;
  /** Invokers of the player.* actions. */
  readonly actions: PlayerActions;
  /** Register how inventory refs of a kind (object behaviour id / type, or `ref.kind`) resolve (chests, shop carts). */
  registerInventory(kind: string, resolver: InventoryResolver): void;
  /** Resolve an inventory ref for a player id (authority use). */
  resolveInventory(ref: InvRef, player: string): IInventory | null;
  /** (authority) Drop an item on the ground (hop + magnet into players). */
  spawnDrop(mapId: string, x: number, y: number, stack: ItemStack, opts?: DropOpts): Entity | null;

  /**
   * Pose a player (seats, beds, fishing, cutscenes, festivals): `{ anim: 'sit', dir, lock: true }`, `'cheer'`,
   * `{ anim: 'hold', ms: 800 }`, `null` to clear. Replicated to every client. Authority: any player; guest: itself.
   */
  setPose(player: IPlayer | PlayerId, pose: PoseInput | null): void;
  poseOf(player: IPlayer | PlayerId): PoseState | null;
  /** Add an interaction prompt source ('Shop', 'Deliver', soil info). Higher priority wins; entities are 30. */
  registerPrompt(fn: PromptSource, priority?: number): Unsub;
  /** Add a "can the held item act on this tile" check (marker colour, touch Use button). */
  registerUseCheck(fn: UseCheck): Unsub;
  /** The local player's current interaction prompt (touch buttons label themselves with `.text`), or null. */
  readonly currentPrompt: Prompt | null;
  /** What the held item would do on the aim tile: `{ text: 'Water', ok }`, or null with empty hands. */
  readonly currentUse: { text: string; ok: boolean } | null;
  /** Named gear / held-item effect checks ('glow', 'magnet', 'sure_foot' ...). Combat owns combat effects. */
  hasEffect(player: IPlayer | PlayerId, id: string): boolean;
  effectValue(player: IPlayer | PlayerId, id: string): number | null;
  /** §12 pickup rules (protected, in use by another player, non-empty container, bag full). */
  checkPickup(map: IMap, obj: WorldObject, player: IPlayer, opts?: { spill?: boolean }): PickupCheck;
  /** (authority) Pick an object up honouring §12; throws ActionError (codes protected / in_use / full / confirm_spill). */
  pickUpObject(map: IMap, obj: WorldObject, player: IPlayer, opts?: { spill?: boolean }): boolean;
  /**
   * (authority) Intercept a pass-out (02:00 'late', 'exhausted', 'hurt…'): return true when you handled it (the farm
   * collapse — chime penalty, carried home — is skipped). Newest hook first. -> Unsub
   */
  onCollapse(fn: (player: IPlayer, reason: string) => boolean | void): Unsub;
  /** Body sheet / portrait sprite ids baked from a player's look. */
  spriteOf(player: PlayerId): string;
  portraitOf(player: PlayerId): string | null;
}

declare module '@/core/game' {
  interface SystemApis { players: PlayersApi }
}

function bundle(game: Game) {
  const b = playersOf(game);
  if (!b) throw new Error('[player-basics] the players provider is not installed');
  return b;
}

export default defineSystem<PlayersApi>({
  id: 'players',
  init(game) {
    const b = playersOf(game);
    if (!b) { game.debug?.log('players', 'player-basics: players provider missing; system inert'); }
    const svc = () => bundle(game).service;
    const pid = (p: IPlayer | PlayerId): PlayerId => (typeof p === 'string' ? p : p.id);
    return {
      get service() { return svc(); },
      get actions() { return bundle(game).actions; },
      registerInventory: (kind, resolver) => svc().registerInventory(kind, resolver),
      resolveInventory: (ref, player) => {
        const s = svc();
        const p = s.known(player) ? s.get(player) : undefined;
        return p ? s.resolveInventory(ref, p) : null;
      },
      spawnDrop: (mapId, x, y, stack, opts) => svc().spawnDrop(mapId, x, y, stack, opts),
      setPose: (p, pose) => svc().setPose(pid(p), pose),
      onCollapse: (fn) => svc().onCollapse(fn),
      poseOf: (p) => svc().poseOf(pid(p)),
      registerPrompt: (fn, priority) => svc().prompts.register(fn, priority),
      registerUseCheck: (fn) => svc().prompts.registerUseCheck(fn),
      get currentPrompt() { return playersOf(game)?.service.prompts.current ?? null; },
      get currentUse() { return playersOf(game)?.service.prompts.use ?? null; },
      hasEffect: (p, id) => svc().hasEffect(pid(p), id),
      effectValue: (p, id) => svc().effectValue(pid(p), id),
      checkPickup: (map, obj, player, opts) => checkPickup(svc(), map, obj, player, opts),
      pickUpObject: (map, obj, player, opts) => pickUpObject(svc(), map, obj, player, opts),
      spriteOf: (p) => svc().looks.spriteOf(p),
      portraitOf: (p) => svc().looks.portraitOf(p),
    };
  },
  newGame(game) { playersOf(game)?.service.newGame(); },
  start(game) { playersOf(game)?.service.start(); },
  simulate(dt, game) { playersOf(game)?.service.simulate(dt); },
});
