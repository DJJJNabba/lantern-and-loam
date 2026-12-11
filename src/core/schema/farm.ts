/** Farming, ranching and artisan schemas. Owner: orchestrator; the farming/artisan system agents may extend additively. */
import type { Season } from '../types';
import type { Condition, Drop, Ingredient } from './common';

export interface CropDef {
  id: string;
  name: string;
  /** Seed item id. */
  seed: string;
  /** Harvested item id. */
  produce: string;
  seasons: Season[];
  /** Days spent in each growth stage. Sprite frames: 0..stages.length (last = ripe); +1 extra "picked" frame if regrowDays is set. */
  stages: number[];
  /** If set the plant stays after harvest and is ripe again after this many days. */
  regrowDays?: number;
  yield?: { min: number; max: number; extraChance?: number };
  /** field = tilled soil; paddy = flooded paddy tile; trellis = solid when grown; bush = perennial shrub (tea), survives seasons; log = mushroom log. */
  kind: 'field' | 'paddy' | 'trellis' | 'bush' | 'log';
  /** daily = must be watered each day to grow; flooded = needs paddy water; none = never needs water. */
  water: 'daily' | 'flooded' | 'none';
  /** -1..1 mist affinity: >0 grows faster / better quality on mist days, <0 suffers. */
  mist?: number;
  harvest: 'hand' | 'sickle';
  /** Farming xp per harvest. */
  xp: number;
  /** Sprite sheet id. Default `crop.<id>`. Frame size 16x32, anchor bottom-centre. */
  sprite?: string;
  tags?: string[];
}

export interface TreeDef {
  id: string;
  name: string;
  kind: 'wild' | 'fruit' | 'bamboo';
  /** Item that plants it (seed/sapling), if plantable. */
  sapling?: string;
  /** Days per growth stage; sprite `tree.<id>` has frames 0..stages.length (last = mature). */
  stages: number[];
  /** Chop hit points (mature). */
  hp: number;
  /** Drops when felled. */
  drops: Drop[];
  /** Fruit trees: item produced daily in these seasons (up to 3 stored). */
  fruit?: { item: string; seasons: Season[] };
  /** Tappable trees: item + days per yield. */
  tap?: { item: string; days: number };
  /** Random drops when shaken / over time (seeds, cones, nuts). */
  shake?: Drop[];
  /** Deciduous trees swap foliage with the season (palette row + `@winter` bare variant). */
  evergreen?: boolean;
  sprite?: string;
}

export interface AnimalDef {
  id: string;
  name: string;
  /** Building kind that houses it. */
  home: 'coop' | 'barn' | 'pond' | 'hive' | 'silkhouse';
  price: number;
  /** Days from purchase until it produces. */
  matureDays: number;
  product: string;
  /** Produced instead at high friendship. */
  deluxeProduct?: string;
  productDays: number;
  /** Tool needed to collect, or null if it is dropped on the floor / collected by hand. */
  collect: 'pail' | 'shears' | 'hand' | null;
  /** Feed item id eaten daily when not grazing. */
  feed: string;
  /** Goes outside to graze in fair weather. */
  grazes?: boolean;
  /** Sprite sheet id, default `animal.<id>`. */
  sprite?: string;
  sound?: string;
  description?: string;
}

/** A processing machine (an object def with behavior 'machine') and what it can turn into what. */
export interface MachineDef {
  /** Same id as the object def / placeable. */
  id: string;
  name: string;
  processes: ProcessDef[];
  /** Fuel consumed per process, if any. */
  fuel?: Ingredient;
}

export interface ProcessDef {
  /** What the player inserts. */
  input: Ingredient;
  /** Additional items consumed from the player's inventory. */
  extra?: Ingredient[];
  /** Result. `flavor: true` stores meta.of = input item id (see ItemDef.flavored). */
  output: { id: string; qty?: number; flavor?: boolean; keepQuality?: boolean };
  /** In-game minutes until done (1440 = a full day). */
  minutes: number;
  when?: Condition;
}

/** Farm building constructed by the carpenter. */
export interface BuildingDef {
  id: string;
  name: string;
  description: string;
  kind: 'coop' | 'barn' | 'pond' | 'hive' | 'silkhouse' | 'shed' | 'house' | 'greenhouse' | 'utility';
  /** Footprint in tiles. */
  size: [number, number];
  cost: { money: number; items: Ingredient[] };
  /** Construction days. */
  days: number;
  /** Object def id of the exterior. Default `build.<id>`. */
  object?: string;
  /** Template map id for the interior, if enterable. */
  interior?: string;
  /** Building id this upgrades from. */
  upgradesFrom?: string;
  capacity?: number;
  when?: Condition;
}
