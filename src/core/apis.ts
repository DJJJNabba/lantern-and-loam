/**
 * Cross-system API contracts agreed up front so systems written in parallel can call each other.
 * OWNED BY THE ORCHESTRATOR. Each interface is implemented by the system with that id (returned from its init()).
 * Always guard with `game.systems.has('<id>')` - a system may be missing or still being written.
 * Implementers may add members through declaration merging in their own files:
 *   declare module '@/core/apis' { interface MenuApi { myExtra(): void } }
 */
import type { ItemStack, PlayerId, Rect } from './types';
import type { IPlayer } from './player';
import type { ItemDef } from './schema/item';
import type { UiFrame } from './ui';
import type { Entity } from './world';

/** system id 'menu' - HUD + the tabbed pause/inventory menu. */
export interface MenuTab {
  id: string;
  title: string;
  /** `ui.icon.<name>` sprite id. */
  icon: string;
  order: number;
  /** Draw the tab's page inside `area` (already inside the UI safe box). */
  draw(f: UiFrame, area: Rect): void;
  onOpen?(): void;
  /** Small number badge on the tab (unread mail, new quests). */
  badge?(): number;
}
export interface MenuApi {
  registerTab(tab: MenuTab): void;
  /** Open the menu, optionally on a tab. */
  open(tabId?: string): void;
  /** Extra lines appended to item tooltips (e.g. "Loved by Wren", "Needed for the Lantern of Loam"). */
  addItemInfo(fn: (stack: ItemStack, def: ItemDef, player: IPlayer) => string | null): void;
  /** Rich-text tooltip for a stack (name, quality, description, price, food stats, extra lines). */
  describeItem(stack: ItemStack): string;
}

/** system id 'skills'. Award xp by emitting the 'skill:xp' event (works even before this system exists). */
export interface SkillsApi {
  level(player: IPlayer | PlayerId, skill: string): number;
  xp(player: IPlayer | PlayerId, skill: string): number;
  /** Perk ids look like 'farming.5a'. */
  hasPerk(player: IPlayer | PlayerId, perk: string): boolean;
}

/** system id 'npc' - villagers, schedules, friendship. */
export interface NpcApi {
  /** 0..10 bonds. */
  hearts(player: IPlayer | PlayerId, npc: string): number;
  /** (authority) Add friendship points (250 per bond). */
  addFriendship(player: IPlayer | PlayerId, npc: string, points: number, reason?: string): void;
  status(player: IPlayer | PlayerId, npc: string): 'stranger' | 'acquainted' | 'friend' | 'courting' | 'partner';
  /** Live entity of a villager if they are on a loaded map. */
  entity(npc: string): Entity | undefined;
  /** Where the villager currently is (even if that map is not loaded). */
  whereIs(npc: string): { map: string; spot?: string; tx?: number; ty?: number } | null;
  /** True if the villager is at (or within a few tiles of) a named spot - used by shops for counters. */
  isAt(npc: string, map: string, spot: string): boolean;
  /** Freeze/release a villager for cutscenes or shop talk (ref-counted by reason). */
  hold(npc: string, reason: string): void;
  release(npc: string, reason: string): void;
}

/** system id 'quests' - quests, mail, notice board. */
export interface QuestsApi {
  state(quest: string): 'not_started' | 'active' | 'done';
  /** (authority) */
  start(quest: string): void;
  /** (authority) Deliver a MailDef to everyone's mailbox next morning (or now). */
  sendMail(mail: string, opts?: { now?: boolean }): void;
}

/** system id 'crafting' - recipes, stations, machines. */
export interface CraftingApi {
  knows(player: IPlayer | PlayerId, recipe: string): boolean;
  /** (authority) */
  learn(player: IPlayer | PlayerId, recipe: string): void;
  /** Open the crafting screen for a station id ('workbench' | 'kitchen' | 'tea_table' | 'campfire' | 'hand'). */
  openStation(station: string): void;
}

/** system id 'shops'. */
export interface ShopsApi {
  /** Open a shop's buy/sell screen for the local player. */
  open(shop: string): void;
  isOpenNow(shop: string): boolean;
}

/** system id 'rites' - the Nine Lanterns. */
export interface RitesApi {
  lit(rite: string): boolean;
  litCount(): number;
  progress(rite: string): { done: number; total: number };
}

/** A scripted scene. Steps run in order; see the cutscene system README for the full vocabulary. */
export type CutsceneStep = Record<string, unknown> & { do: string };
export interface CutsceneDef { id: string; steps: CutsceneStep[] }
/** system id 'cutscenes' - local theatre (see ARCHITECTURE §3). */
export interface CutscenesApi {
  register(def: CutsceneDef): void;
  /** Play for the local player; resolves when finished. */
  play(idOrDef: string | CutsceneDef): Promise<void>;
  readonly playing: boolean;
}

/** system id 'farming'. */
export interface FarmingApi {
  /** (authority) Water a soil tile if tilled. */
  water(mapId: string, tx: number, ty: number): boolean;
  isTilled(mapId: string, tx: number, ty: number): boolean;
  isWatered(mapId: string, tx: number, ty: number): boolean;
}

/** system id 'day' - shipping and the nightly summary. */
export interface DayApi {
  /** (authority) Add a stack to tonight's shipment (sold at day end). */
  ship(stack: ItemStack, by?: IPlayer): void;
  /** Sale value of a stack (quality and perks applied). */
  valueOf(stack: ItemStack): number;
}

declare module './game' {
  interface SystemApis {
    menu: MenuApi;
    skills: SkillsApi;
    npc: NpcApi;
    quests: QuestsApi;
    crafting: CraftingApi;
    shops: ShopsApi;
    rites: RitesApi;
    cutscenes: CutscenesApi;
    farming: FarmingApi;
    day: DayApi;
  }
}
