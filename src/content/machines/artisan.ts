/** Artisan and utility MachineDefs (crock, pot, cask, vat, press, loom, rack, mill, hive, kiln, furnace ...). */
import type { MachineDef } from '@/core/schema';
import { ARTISAN_MACHINES, machineDef } from './_data';

export default ARTISAN_MACHINES.map(machineDef) satisfies MachineDef[];
