/** Tea-craft MachineDefs (withering rack → rolling table → oxidation basket → firing pan, stone mill, cellar shelf). */
import type { MachineDef } from '@/core/schema';
import { TEA_MACHINES, machineDef } from './_data';

export default TEA_MACHINES.map(machineDef) satisfies MachineDef[];
