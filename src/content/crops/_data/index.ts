/** All farm crop rows. Import from here (not from the season files) so additions stay in one place. */
import { AUTUMN_ROWS, WINTER_ROWS } from './rows-autumn-winter';
import { BERRY_ROWS, POSY_TEA_ROWS, TEA_ROWS } from './rows-perennial';
import { GLASSHOUSE_ROWS, RARE_ROWS } from './rows-special';
import { SPRING_ROWS } from './rows-spring';
import { SUMMER_ROWS } from './rows-summer';

export * from './row';
export { SPRING_ROWS, SUMMER_ROWS, AUTUMN_ROWS, WINTER_ROWS, GLASSHOUSE_ROWS, RARE_ROWS, TEA_ROWS, POSY_TEA_ROWS, BERRY_ROWS };

/** The ~40 annual crops (everything except tea cultivars and berry bushes). */
export const ANNUAL_ROWS = [...SPRING_ROWS, ...SUMMER_ROWS, ...AUTUMN_ROWS, ...WINTER_ROWS, ...GLASSHOUSE_ROWS, ...RARE_ROWS];

/** Every crop row this module defines. */
export const ALL_CROP_ROWS = [...ANNUAL_ROWS, ...TEA_ROWS, ...POSY_TEA_ROWS, ...BERRY_ROWS];
