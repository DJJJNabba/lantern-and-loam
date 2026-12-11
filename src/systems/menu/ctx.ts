/** Shared context handed to the HUD elements and screens of the menu system. */
import type { Game } from '@/core/game';
import type { ItemDef } from '@/core/schema/item';
import type { ItemStack, RGBA } from '@/core/types';
import type { MenuActions } from './actions';
import type { TabRegistry } from './tabs';
import type { MenuStores } from './state';

export interface MenuCtx {
  readonly game: Game;
  readonly stores: MenuStores;
  readonly actions: MenuActions;
  readonly tabs: TabRegistry;
  /** True once a session started (HUD hidden on the title screen). */
  readonly active: boolean;
  find(id: string): ItemDef | undefined;
  name(stack: ItemStack): string;
  describe(stack: ItemStack): string;
  openMenu(tab?: string): void;
  /** Local UI sound (never mirrored); guarded. */
  sfx(id: string, opts?: { volume?: number; pitch?: number; throttle?: number }): void;
  reduceMotion(): boolean;
  color(name: string, alpha?: number): RGBA;
  /** Run an action; on refusal show its reason as a toast (+ error sfx). Resolves `false` on failure. */
  run<R>(p: Promise<R>): Promise<R | false>;
  /** Local player's favourite-locked slots. */
  locked(): ReadonlySet<number>;
  /** Shared layout notes between HUD elements (filled each frame). */
  readonly layout: { leftTop: number; rightTop: number; badgeRight: number };
}
