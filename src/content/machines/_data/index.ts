/** Every farm machine row (tea-craft + artisan/utility). */
import { ARTISAN_MACHINES } from './artisan';
import { TEA_MACHINES } from './tea';

export * from './row';
export { ARTISAN_MACHINES, TEA_MACHINES };
export const ALL_MACHINES = [...TEA_MACHINES, ...ARTISAN_MACHINES];
