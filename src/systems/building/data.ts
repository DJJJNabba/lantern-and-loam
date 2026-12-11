/**
 * Static data of the building system that is not in content: terrace wall geometry, the farmhouse tier chain and
 * small lookup helpers. Terrace job COSTS (chimes, materials, days) live in content —
 * src/content/buildings/_terraces.ts — so balance can tune them (balance.md §7.2 #3).
 */
import type { Game } from '@/core/game';
import type { BuildingDef } from '@/core/schema/farm';
import { TERRACE_JOBS } from '@/content/buildings/_terraces';
import type { TerraceDef } from './types';

/**
 * Wall rows / slump columns of each terrace job; mirror src/content/maps/_lib/farm/farm-build.ts
 * (`F.wallA = 38`, `F.wallB = 18`, slumps A at x 66, 80 and B at x 29, 49, 83, 6 wide; stairs A x57, B x69).
 */
const TERRACE_GEOMETRY: Record<number, Pick<TerraceDef, 'wallBase' | 'slumps' | 'slumpW' | 'stairsX'>> = {
  2: { wallBase: 38, slumps: [66, 80], slumpW: 6, stairsX: 57 },
  3: { wallBase: 18, slumps: [29, 49, 83], slumpW: 6, stairsX: 69 },
};

/** Ilka's terrace wall repairs (GDD §5): content costs + map geometry. */
export const TERRACES: TerraceDef[] = TERRACE_JOBS
  .filter((j) => TERRACE_GEOMETRY[j.n])
  .map((j) => ({ ...j, items: j.items.map((i) => ({ ...i })), ...TERRACE_GEOMETRY[j.n]! }));

export const terraceDef = (n: number): TerraceDef | undefined => TERRACES.find((t) => t.n === n);

/** Farmhouse tier by BuildingDef id (1 = grandmother's one room). */
export const FARMHOUSE_TIERS: Record<string, number> = { farmhouse: 1, farmhouse_kitchen: 2, farmhouse_cellar: 3, farmhouse_loft: 4 };

/** Building kinds that house animals. */
export const ANIMAL_KINDS = new Set(['coop', 'barn', 'pond', 'silkhouse', 'hive']);

/** Kinds never sold in the catalogue (restored by story or present from the start). */
export const NOT_FOR_SALE = new Set(['farmhouse', 'glasshouse']);

export function buildingDef(game: Game, id: string): BuildingDef | undefined {
  try { return game.content.buildings.find(id) as BuildingDef | undefined; } catch { return undefined; }
}

export function allBuildingDefs(game: Game): BuildingDef[] {
  try { return game.content.buildings.all() as BuildingDef[]; } catch { return []; }
}

/** Exterior object id of a building def. */
export const objectIdOf = (def: BuildingDef): string => def.object ?? `build.${def.id}`;

/** Construction-site object id for a building def (registered by this system at init). */
export const siteIdOf = (defId: string): string => `site.${defId}`;

/** Template id -> instance id for a building: `int.coop` + bid -> `int.coop:<bid>`. */
export const instanceId = (template: string, bid: string): string => `${template}:${bid}`;

/** Door tile [dx, dy] of a building's exterior ObjectDef. */
export function doorOffset(game: Game, def: BuildingDef): [number, number] | null {
  try {
    const d = game.world.objectDef(objectIdOf(def)).props?.door;
    if (Array.isArray(d) && typeof d[0] === 'number' && typeof d[1] === 'number') return [d[0], d[1]];
  } catch { /* no world */ }
  return null;
}
