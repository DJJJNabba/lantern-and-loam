/** Placeable items (category 'craftable') for every farm machine; `places` = the machine object id. Owner: farmdata. */
import type { ItemDef } from '@/core/schema';
import { ALL_MACHINES, machineItem } from '../machines/_data';

export default ALL_MACHINES.map(machineItem) satisfies ItemDef[];
