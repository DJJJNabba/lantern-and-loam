/**
 * Core primitive types shared by everything. OWNED BY THE ORCHESTRATOR - do not edit.
 */

/** Size of one world tile in world pixels. */
export const TILE = 16;

export type Dir = 'down' | 'up' | 'left' | 'right';
export const DIRS: readonly Dir[] = ['down', 'up', 'left', 'right'];
export const DIR_VEC: Readonly<Record<Dir, { x: number; y: number }>> = { down: { x: 0, y: 1 }, up: { x: 0, y: -1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export const SEASONS: readonly Season[] = ['spring', 'summer', 'autumn', 'winter'];
export const DAYS_PER_SEASON = 28;
export const DAYS_PER_WEEK = 7;
export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

/** `mist` is the signature weather of the highlands and has gameplay meaning (see GDD). `wind` = dry gusty day with drifting petals/leaves. */
export type Weather = 'clear' | 'cloudy' | 'mist' | 'rain' | 'storm' | 'snow' | 'wind';

/** Clock range, in minutes since midnight. A day runs 06:00 (360) to 02:00 next day (1560). */
export const DAY_START_MIN = 360;
export const DAY_END_MIN = 1560;

export interface GameDate { year: number; season: Season; /** 1..28 */ day: number }

export interface Vec2 { x: number; y: number }
export interface Rect { x: number; y: number; w: number; h: number }
export interface TilePos { tx: number; ty: number }

/** Colour components are 0..1 floats unless stated otherwise. */
export type RGB = readonly [number, number, number];
export type RGBA = readonly [number, number, number, number];

export type Json = null | boolean | number | string | Json[] | { [k: string]: Json };
export type JsonObject = { [k: string]: Json };

export type PlayerId = string;
export type Unsub = () => void;

/** Item quality tier: 0 plain, 1 fine, 2 superb, 3 radiant. */
export type Quality = 0 | 1 | 2 | 3;
export const QUALITY_NAMES = ['', 'Fine', 'Superb', 'Radiant'] as const;
export const QUALITY_PRICE_MULT = [1, 1.25, 1.5, 2] as const;

/** A stack of items. Must stay JSON-serialisable. */
export interface ItemStack { id: string; qty: number; quality?: Quality; meta?: Record<string, Json> }

export const tileOf = (px: number): number => Math.floor(px / TILE);
export const tileCenter = (t: number): number => t * TILE + TILE / 2;
