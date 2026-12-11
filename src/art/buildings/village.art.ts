/**
 * Kettlewick village exteriors (`build.<id>`), drawn with the building kit. Frames: 0 = day, 1 = lit night.
 * Each also has an `@winter` variant. Footprints/doors must match src/content/objects/build_village.ts.
 */
import { building, compositeBuilding } from './kit';
import { VILLAGE, VILLAGE_COMPOSITE } from './specs-village';

export default [...VILLAGE.flatMap(building), ...VILLAGE_COMPOSITE.flatMap(compositeBuilding)];
