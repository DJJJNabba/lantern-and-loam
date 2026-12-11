/**
 * Ilka's terrace wall repairs (GDD §5, economy.md §14): the job costs, as content so balance can tune them.
 * The building system (src/systems/building/data.ts) adds the map geometry (wall rows, slumps, stairs) and runs the
 * jobs; the simulator (tools/sim/year.ts) prices them from here. The leading '_' keeps the content loader away (these
 * are not BuildingDefs). Owner: balance (numbers) / building (shape).
 */
import type { Ingredient } from '@/core/schema';

export interface TerraceJob {
  /** Terrace number: completion sets `farm.terrace.<n>`. */
  n: number;
  name: string;
  description: string;
  money: number;
  items: (Ingredient & { id: string })[];
  days: number;
  /** Terrace that must be finished first. */
  after?: number;
}

export const TERRACE_JOBS: TerraceJob[] = [
  {
    n: 2, name: 'Rebuild the Middle Step wall',
    description: 'Ilka resets the slumped stones of the middle retaining wall and clears the stairs, opening the wet middle step to paddies.',
    money: 2500, items: [{ id: 'stone', qty: 150 }, { id: 'wood', qty: 60 }], days: 2,
  },
  {
    n: 3, name: 'Rebuild the Upper Step wall',
    description: 'The high wall under the mist: Ilka hauls the boulders off the stairs and re-lays the collapsed courses, stone by stone.',
    money: 6000, items: [{ id: 'stone', qty: 250 }, { id: 'wood', qty: 100 }, { id: 'hardwood', qty: 20 }], days: 3, after: 2,
  },
];
