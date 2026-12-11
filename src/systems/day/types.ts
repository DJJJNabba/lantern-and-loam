/**
 * Store shapes and API extensions of the `day` system (shipping, nightly sale + summary, morning, bedtime).
 * Everything persistent lives in the shared stores declared in index.ts:
 *   'day.shipment' (tonight's crate), 'day.ledger' (28-day history + lifetime totals), 'day.night' (summary gate).
 */
import type { GameDate, ItemStack, PlayerId, Unsub, Weather } from '@/core/types';
import type { ItemDef } from '@/core/schema/item';

/** Ledger / summary categories, in display order. */
export const CATEGORIES = ['farming', 'foraging', 'fishing', 'artisan', 'minerals', 'other'] as const;
export type ShipCategory = (typeof CATEGORIES)[number];

export const CATEGORY_LABEL: Record<ShipCategory, string> = {
  farming: 'Farming', foraging: 'Foraging', fishing: 'Fishing', artisan: 'Artisan', minerals: 'Minerals', other: 'Other',
};

/** One drop into the crate (kept separate so the last one can be taken back out). */
export interface ShipEntry { stack: ItemStack; by: PlayerId | null }
export interface ShipmentState { entries: ShipEntry[]; /** Bumps on every change (cosmetics). */ seq: number }

export interface LedgerDay { dayIndex: number; date: GameDate; total: number; cats: Record<ShipCategory, number> }
export interface LedgerState {
  /** Last 28 nights, oldest first. */
  days: LedgerDay[];
  /** Lifetime shipped quantity + value by item id (almanac). */
  lifetime: Record<string, { qty: number; value: number }>;
  total: number;
  /** dayIndex of the last night that was sold (guards against a double sale). -1 = never. */
  lastSold: number;
}

export interface SummaryItem { id: string; qty: number; quality: number; value: number; meta?: ItemStack['meta'] }
export interface SummaryLine { cat: ShipCategory; total: number; items: SummaryItem[] }
export interface LevelUp { player: PlayerId; name: string; skill: string; skillName: string; level: number }
export interface SummaryReport {
  dayIndex: number;
  date: GameDate;
  lines: SummaryLine[];
  total: number;
  before: number;
  after: number;
  forecast: Weather;
  wisdom: string | null;
  levelUps: LevelUp[];
}
export interface CollapseRecord { dayIndex: number; map: string; lost: number; reason: string }
export interface NightState {
  /** 'summary' while the end-of-day screen is up on every client. */
  phase: 'day' | 'summary';
  report: SummaryReport | null;
  /** Players who dismissed the current summary. */
  dismissed: Record<PlayerId, boolean>;
  /** Skill levels at dawn (level-up detection). */
  dawnLevels: Record<PlayerId, Record<string, number>>;
  /** Who collapsed last night, where, and what it cost (shown next morning). */
  collapses: Record<PlayerId, CollapseRecord>;
  /** Collapse fees charged to the shared purse tonight (capped per night, QA-COOP-12). */
  fee?: { dayIndex: number; total: number; cap: number };
}

/** Multiplier hook on sale values (perks, festivals, quests). Return 1 for "no change". */
export type ValueModifier = (stack: ItemStack, def: ItemDef, by: PlayerId | null) => number;

declare module '@/core/apis' {
  interface DayApi {
    /** Sale value of a stack for a given shipper (perks of that player apply). */
    valueFor(stack: ItemStack, by: PlayerId | null): number;
    /** True if this stack can go in the crate (price > 0, not a tool/key). */
    canShip(stack: ItemStack): boolean;
    /** Register a sale multiplier (perks etc.). */
    addValueModifier(fn: ValueModifier): Unsub;
    /** Tonight's crate contents (shared). */
    shipment(): readonly ShipEntry[];
    /** Daily history + lifetime totals by item (almanac). */
    ledger(): Readonly<LedgerState>;
    /** Ledger category of an item id. */
    categoryOf(itemId: string): ShipCategory;
    /** (local) The morning banner / season card is showing: quest fanfares and similar banners wait for it. */
    presenting(): boolean;
    /** After sunset (season dependent, 18:00-20:00) or before dawn. */
    isNight(): boolean;
    /** Game minutes from now until a clock time (`hhmm`, e.g. 1830; 0100 = 1 am tonight). Negative if passed. */
    minutesUntil(hhmm: number): number;
    /**
     * (authority) Let time pass for a service (nap, soak): advances the clock and shows a short fade with `text` on
     * every client (or only `opts.player`'s).
     */
    passTime(minutes: number, text?: string, opts?: { player?: PlayerId }): Promise<void>;
  }
}
