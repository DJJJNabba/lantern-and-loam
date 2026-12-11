/**
 * Placeable furniture items (category 'furniture'), generated from the furniture catalogue in
 * src/content/objects/furn_*.ts (owner: art-interiors). Item id = object id with '.' → '_' (e.g. furn.low_table ↔
 * furn_low_table), except the fixed station items: chest, workbench, kitchen_stove, tea_table.
 * Icons: `item.<id>` (generated in src/art/interiors/icons.art.ts from the object sprites).
 */
import type { ItemDef } from '@/core/schema';
import { furnItem, type FurnSpec } from '../objects/furn_lib';
import { STATIONS } from '../objects/furn_stations';
import { HOME } from '../objects/furn_home';
import { LIGHTS } from '../objects/furn_light';
import { SHOP } from '../objects/furn_shop';
import { ARCH } from '../objects/furn_arch';

/** Every furniture spec, in catalogue order. */
export const FURNITURE_SPECS: readonly FurnSpec[] = [...STATIONS, ...HOME, ...LIGHTS, ...SHOP, ...ARCH];

export default FURNITURE_SPECS.map(furnItem).filter((i): i is ItemDef => i !== null) satisfies ItemDef[];
