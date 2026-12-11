/**
 * Shared types of the `building` system (Ilka's carpentry: farm buildings, upgrades, terrace walls, the glasshouse).
 * Everything here is plain JSON so it can live in stores.
 */
import type { BuildingDef } from '@/core/schema/farm';
import type { Ingredient } from '@/core/schema/common';
import type { Condition } from '@/core/schema/common';

/** One farm building the system knows about (placed by Ilka, or adopted from a map). Key = `bid`. */
export interface BuildingRec {
  /** BuildingDef id (current tier: 'coop', 'coop_large' ...). */
  id: string;
  map: string;
  tx: number;
  ty: number;
  /** Object uid of the exterior on `map` (refreshed when the object is swapped). */
  uid: number;
  /** dayIndex it was finished (or adopted). */
  day: number;
}

export type JobKind = 'build' | 'upgrade' | 'terrace';

/** Ilka's current job (one at a time - she is one person). */
export interface Job {
  kind: JobKind;
  /** BuildingDef id being built / upgraded to, or 'terrace.<n>'. */
  target: string;
  map: string;
  /** Top-left tile of the site (build) or of the building being upgraded / the terrace stairs foot. */
  tx: number;
  ty: number;
  /** Building being upgraded (upgrade) or the new building's id once built. */
  bid?: string;
  /** Site object uid (build). */
  site?: number;
  /** dayIndex ordered, and the dayIndex of the morning it is finished. */
  start: number;
  ready: number;
  by: string;
}

/** A finished event that clients celebrate once (terrace pan, glasshouse sparkle). */
export interface Beat { key: string; kind: 'terrace' | 'glasshouse' | 'built'; map: string; x: number; y: number; to?: { x: number; y: number }; text: string }

export interface BuildingState {
  next: number;
  buildings: Record<string, BuildingRec>;
  job: Job | null;
  /** Terrace walls rebuilt: n -> dayIndex. */
  terraces: Record<string, number>;
  /** Pending celebration beats (kept for 3 days). */
  beats: (Beat & { day: number })[];
}

/** A catalogue entry: a BuildingDef or a terrace job, as shown at the carpenter's. */
export interface Offer {
  key: string;
  kind: JobKind;
  name: string;
  description: string;
  /** Sprite to preview (build.<id> or a terrace stand-in). */
  sprite: string;
  money: number;
  items: Ingredient[];
  days: number;
  def?: BuildingDef;
  /** Existing building this upgrades (bid), when kind = upgrade. */
  from?: string;
  /** Why it cannot be ordered right now (null = orderable). */
  locked: string | null;
  when?: Condition;
}

export interface TerraceDef {
  n: number;
  name: string;
  description: string;
  money: number;
  items: Ingredient[];
  days: number;
  /** Terrace that must be rebuilt first. */
  after?: number;
  /** Wall band base row and slumped sections (x of the first column, width) on the real `farm` map. */
  wallBase: number;
  slumps: number[];
  slumpW: number;
  /** Stairs column (2 wide). */
  stairsX: number;
}
