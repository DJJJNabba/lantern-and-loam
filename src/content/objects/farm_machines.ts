/** World objects for every farm machine (behavior 'machine'; MachineDef id === object id). Owner: farmdata. */
import type { ObjectDef } from '@/core/schema';
import { ALL_MACHINES, machineObject } from '../machines/_data';

export default ALL_MACHINES.map(machineObject) satisfies ObjectDef[];
