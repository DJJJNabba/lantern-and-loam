/**
 * Balance simulator — scripted player archetypes. Each is a daily plan (minutes per activity by season), a field
 * plan, a purchase policy and a social habit. The year model (year.ts) plays them day by day. Owner: balance.
 */
import type { Season } from '@/core/types';

export interface DayPlan {
  /** Game minutes of farm work allowed (till/plant/water/harvest/machines). */
  farm: number;
  forage: number;
  fish: number;
  /** Depths visits per week (each up to `depthsHours`). */
  depthsPerWeek: number;
  depthsHours: number;
  /** Villagers talked to per day. */
  talks: number;
  /** Minutes of clearing / gathering wood, stone, clay, bamboo, fiber. */
  gather: number;
}

export interface Archetype {
  id: string;
  label: string;
  plan(season: Season, day: number): DayPlan;
  /** Field tiles the player wants to work (before cash/energy/time limits). */
  fieldTarget(day: number): number;
  /** 'cheap' = radish-like staples and gift seeds; 'best' = the highest profit per tile-day that fits. */
  crops: 'cheap' | 'best';
  /** Machines the player builds when unlocked and affordable: [machine item, target count by year end]. */
  machines: [string, number][];
  /** Buildings bought in priority order when cash ≥ cost × reserve. */
  buildings: string[];
  /** Animals per home (bought when the home exists and cash allows). */
  animals: Record<string, number>;
  /** Tea cuttings bought beyond Posy's two. */
  teaBushes: number;
  /** Tool upgrade priority (kind list) — each to the best tier the ore/bars allow. */
  tools: string[];
  /** Villagers talked to / gifted first. */
  friends: string[];
  giftsPerWeek: number;
  /** Share of the side-quest money the player picks up. */
  questShare: number;
  /** Availability effort (1 = goes after rite items, 3 = only stumbles on them). */
  effort: number;
  /** Cash kept back before a big purchase (× cost). */
  reserve: number;
  /** Year-two plan multiplier (more of everything). */
  y2: number;
}

const S = (o: Partial<DayPlan>): DayPlan => ({ farm: 0, forage: 0, fish: 0, depthsPerWeek: 0, depthsHours: 0, talks: 2, gather: 0, ...o });
const CORE = ['posy', 'odessa', 'ilka', 'sorrel', 'anselm', 'bram', 'berto', 'maribel', 'kesh', 'lune', 'hale', 'garrick', 'thessaly', 'yew', 'stellan', 'wren'];

export const ARCHETYPES: Archetype[] = [
  {
    id: 'casual', label: 'Casual (2 h of effort a day, small field, talks to people)',
    plan: (s) => S({ farm: 70, forage: s === 'winter' ? 40 : 30, fish: s === 'winter' ? 20 : 0, talks: 5, gather: 20 }),
    fieldTarget: (d) => Math.min(30, 15 + d), crops: 'cheap',
    machines: [['pickling_crock', 2], ['drying_rack', 1]], buildings: ['coop'], animals: { hen: 3 }, teaBushes: 0,
    tools: ['watering_can'], friends: CORE, giftsPerWeek: 3, questShare: 0.45, effort: 2.5, reserve: 1.6, y2: 1.2,
  },
  {
    id: 'farmer', label: 'Farmer (optimises crops and artisan goods)',
    // economy.md §11 strong player: 15 tiles +3/day to 60 in spring, 90–150 in summer (copper can + flumes)
    plan: (s) => S({ farm: s === 'winter' ? 240 : 480, forage: 40, fish: s === 'winter' ? 120 : 45, depthsPerWeek: s === 'winter' ? 3 : 0.5, depthsHours: 5, talks: 3, gather: 90 }),
    fieldTarget: (d) => (d < 28 ? Math.min(60, 15 + 3 * d) : Math.min(150, 60 + 3 * (d - 28))), crops: 'best',
    machines: [['pickling_crock', 24], ['preserves_pot', 6], ['fermenting_cask', 16], ['drying_rack', 4], ['oil_press', 2], ['mill', 1], ['bee_hive', 4]],
    buildings: ['coop', 'barn', 'farmhouse_kitchen', 'terrace.2', 'well', 'terrace.3', 'tea_shed'], animals: { hen: 4, shaggy_cow: 2 }, teaBushes: 6,
    tools: ['watering_can', 'hoe', 'axe', 'pickaxe'], friends: CORE, giftsPerWeek: 4, questShare: 0.55, effort: 1.3, reserve: 1.15, y2: 1.6,
  },
  {
    id: 'angler', label: 'Angler (fishes most days, small field)',
    plan: (s) => S({ farm: 90, forage: 20, fish: s === 'winter' ? 420 : 480, talks: 3, gather: 30 }),
    fieldTarget: (d) => Math.min(40, 15 + d), crops: 'best',
    machines: [['pickling_crock', 4], ['drying_rack', 1]], buildings: ['coop', 'farmhouse_kitchen'], animals: { hen: 2 }, teaBushes: 0,
    tools: ['fishing_rod', 'watering_can'], friends: ['kesh', 'thessaly', ...CORE], giftsPerWeek: 3, questShare: 0.5, effort: 1.5, reserve: 1.3, y2: 1.3,
  },
  {
    id: 'delver', label: 'Delver (the Hollow Stair four days a week)',
    plan: (s) => S({ farm: 90, forage: 20, fish: 0, depthsPerWeek: s === 'spring' ? 3 : 4, depthsHours: 9, talks: 2, gather: 30 }),
    fieldTarget: (d) => Math.min(40, 15 + d), crops: 'best',
    machines: [['pickling_crock', 4]], buildings: ['coop', 'farmhouse_kitchen'], animals: { hen: 2 }, teaBushes: 0,
    tools: ['pickaxe', 'watering_can', 'axe'], friends: ['garrick', 'hale', ...CORE], giftsPerWeek: 2, questShare: 0.5, effort: 1.5, reserve: 1.2, y2: 1.3,
  },
  {
    id: 'tea', label: 'Tea-maker (bushes, the tea chain, the Kettle & Crane)',
    plan: (s) => S({ farm: 300, forage: 60, fish: 0, depthsPerWeek: 0.5, depthsHours: 4, talks: 3, gather: 60 }),
    fieldTarget: (d) => Math.min(80, 15 + d * 2), crops: 'best',
    machines: [['pickling_crock', 6], ['drying_rack', 2], ['tea_cellar_shelf', 4]], buildings: ['coop', 'tea_shed', 'farmhouse_kitchen'], animals: { hen: 2 },
    teaBushes: 40, tools: ['watering_can', 'hoe'], friends: ['posy', 'ysolde', 'wren', ...CORE], giftsPerWeek: 4, questShare: 0.5, effort: 1.4, reserve: 1.15, y2: 1.5,
  },
  {
    id: 'rancher', label: 'Rancher (coop and barn first, artisan dairy)',
    plan: (s) => S({ farm: 260, forage: 40, fish: 0, depthsPerWeek: 0.5, depthsHours: 4, talks: 3, gather: 80 }),
    fieldTarget: (d) => Math.min(70, 15 + d * 2), crops: 'best',
    machines: [['pickling_crock', 6], ['cheese_press', 3], ['churn', 2], ['loom', 2]],
    buildings: ['coop', 'barn', 'farmhouse_kitchen', 'coop_large', 'barn_large'], animals: { hen: 6, duck: 4, shaggy_cow: 4, goat: 4, angora_rabbit: 2 }, teaBushes: 0,
    tools: ['watering_can'], friends: ['bram', 'anselm', ...CORE], giftsPerWeek: 3, questShare: 0.5, effort: 1.5, reserve: 1.1, y2: 1.5,
  },
  {
    id: 'completionist', label: 'Completionist (a bit of everything, chases every lantern)',
    plan: (s) => S({ farm: 300, forage: 90, fish: 90, depthsPerWeek: s === 'winter' ? 3 : 1.5, depthsHours: 6, talks: 6, gather: 60 }),
    fieldTarget: (d) => Math.min(120, 15 + d * 3), crops: 'best',
    machines: [['pickling_crock', 12], ['preserves_pot', 3], ['fermenting_cask', 8], ['drying_rack', 2], ['cheese_press', 1], ['tea_cellar_shelf', 2]],
    buildings: ['coop', 'barn', 'farmhouse_kitchen', 'terrace.2', 'tea_shed', 'terrace.3'], animals: { hen: 4, duck: 2, shaggy_cow: 2, goat: 1 }, teaBushes: 8,
    tools: ['watering_can', 'pickaxe', 'hoe', 'axe', 'fishing_rod'], friends: CORE, giftsPerWeek: 6, questShare: 0.85, effort: 1, reserve: 1.15, y2: 1.5,
  },
];
