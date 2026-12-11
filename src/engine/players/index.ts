/** Public entry of the player service. See README.md. */
export { playersOf, installPlayers, type PlayersBundle } from './provider';
export { PlayersService, objectInventory, tiredBand, REACH_PX, INVENTORY_REACH_TILES, type InvRef, type InventoryResolver, type DropOpts, type PoseInput, type CollapseHook } from './service';
export { Player, foodValue } from './player';
export { reachTo, toolKindOf, type PlayerActions, type UseArgs, type UseResult, type MoveItemArgs } from './actions';
export { resolveAnim, playerSheet, poseChain, type Pose } from './anim';
export { REPICK_DELAY, withAnchor, itemSprite, dropStack, gripOf, magnetRadius } from './kinds';
export { sfx, bumpAct, PLACE_PRIORITY, EAT_PRIORITY } from './items';
export { WALK_SPEED, BRISK, frontTile, isInteractable, zoomBounds } from './controller';
export { chargeArea, CHARGE_AREAS, pointerTile, stickTile } from './aim';
export { PromptRegistry, canActHeuristic, removable, type Prompt, type PromptQuery, type PromptSource, type PromptResult, type UseCheck, type UseVerb } from './prompts';
export { checkPickup, pickUpObject, inUseBy, CONFIRM_SPILL, type PickupCheck } from './pickup';
export { LookSync } from './looks';
export * from './stores';
