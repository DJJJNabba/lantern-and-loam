/** Every dedicated crop drawing. Add new groups here. */
import type { CropArt } from '../lib/sheet';
import * as roots from './roots';
import * as leafy from './leafy';
import * as grains from './grains';
import * as fruiting from './fruiting';
import * as flowers from './flowers';
import * as trellis from './trellis';
import * as paddy from './paddy';
import * as logs from './logs';
import * as bushes from './bushes';

const isArt = (v: unknown): v is CropArt => !!v && typeof v === 'object' && typeof (v as CropArt).draw === 'function' && typeof (v as CropArt).id === 'string';

export const ALL_DEFS: CropArt[] = [roots, leafy, grains, fruiting, flowers, trellis, paddy, logs, bushes].flatMap((m) => Object.values(m).filter(isArt));
