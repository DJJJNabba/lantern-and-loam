/**
 * Festival venue spots (fix-town, final wave): where villagers stand on each festival day, built into the venue maps
 * so the festivals system finds them (`decor.spot` adds a spot only when the map lacks it) instead of pushing spots
 * into live maps. Names are the ones the festival modules use: `ff.*` First Flush, `mb.*` Mistblossom Viewing,
 * `fv.*` Firefly Vigil, `ps.*` Paddy Splash, `festb.<festival>.<npc>` (autumn/winter modules, + Long Night post stops).
 * Tiles were taken from each module's own setup on the real venue (free after its decor), one villager per tile.
 * Regenerate after moving a venue: .scratch/fix-town/fest.test.ts. Owner: map owners (fix-town).
 */
import type { MapBuilder } from '@/core/world';
import type { Dir } from '@/core/types';

type Row = [name: string, tx: number, ty: number, facing: Dir];

export const FESTIVAL_SPOTS: Record<string, Record<string, Row[]>> = {
  kettlewick: {
    first_flush: [
      ['ff.wren', 47, 40, 'down'], ['ff.pim', 52, 40, 'down'], ['ff.anselm', 45, 40, 'down'],
      ['ff.tobin', 54, 37, 'down'], ['ff.ilka', 55, 40, 'down'], ['ff.tally', 58, 44, 'down'],
      ['ff.back', 65, 45, 'down'], ['ff.back.2', 43, 49, 'down'], ['ff.fen', 63, 40, 'down'],
    ],
    mistblossom_viewing: [
      ['mb.lune', 61, 18, 'down'], ['mb.linnet', 51, 22, 'down'], ['mb.pim', 50, 23, 'down'],
      ['mb.juno', 52, 23, 'down'], ['mb.stellan', 63, 13, 'down'], ['mb.hollis', 47, 25, 'down'],
      ['mb.maribel', 59, 26, 'down'], ['mb.posy', 53, 16, 'down'], ['mb.ysolde', 54, 16, 'down'],
      ['mb.oriel', 58, 9, 'down'], ['mb.wren', 62, 20, 'down'], ['mb.tobin', 59, 5, 'down'],
      ['mb.ilka', 62, 9, 'down'], ['mb.kesh', 63, 26, 'down'], ['mb.dorian', 49, 14, 'down'],
      ['mb.sorrel', 47, 18, 'down'], ['mb.maren', 63, 14, 'down'], ['mb.garrick', 52, 9, 'down'],
      ['mb.bram', 49, 10, 'down'], ['mb.hale', 64, 17, 'down'], ['mb.odessa', 52, 25, 'down'],
      ['mb.thessaly', 60, 23, 'down'], ['mb.berto', 58, 24, 'down'], ['mb.nessa', 61, 5, 'down'],
      ['mb.anselm', 50, 17, 'down'], ['mb.fen', 53, 25, 'down'],
    ],
    firefly_vigil: [
      ['fv.posy', 44, 51, 'down'], ['fv.oriel', 49, 51, 'down'], ['fv.stellan', 53, 51, 'down'],
      ['fv.ilka', 54, 50, 'down'], ['fv.sorrel', 31, 56, 'down'], ['fv.hollis', 32, 56, 'down'],
      ['fv.maribel', 58, 50, 'down'], ['fv.berto', 60, 50, 'down'], ['fv.thessaly', 62, 51, 'down'],
      ['fv.anselm', 69, 51, 'down'], ['fv.bram', 74, 52, 'down'], ['fv.nessa', 77, 26, 'down'],
      ['fv.dorian', 75, 24, 'down'], ['fv.odessa', 48, 51, 'down'], ['fv.fen', 68, 49, 'down'],
      ['fv.sable', 84, 26, 'down'],
    ],
    harvest_table: [
      ['festb.harvest_table.oriel', 54, 42, 'down'], ['festb.harvest_table.berto', 58, 42, 'down'],
      ['festb.harvest_table.posy', 53, 46, 'down'], ['festb.harvest_table.garrick', 47, 47, 'left'],
      ['festb.harvest_table.pim', 45, 47, 'up'], ['festb.harvest_table.juno', 46, 47, 'up'],
      ['festb.harvest_table.dorian', 52, 46, 'down'], ['festb.harvest_table.linnet', 52, 45, 'down'],
      ['festb.harvest_table.hale', 54, 46, 'down'], ['festb.harvest_table.tobin', 55, 46, 'down'],
      ['festb.harvest_table.odessa', 55, 45, 'down'], ['festb.harvest_table.anselm', 57, 46, 'down'],
      ['festb.harvest_table.ilka', 58, 46, 'down'], ['festb.harvest_table.nessa', 59, 46, 'down'],
      ['festb.harvest_table.bram', 60, 46, 'down'], ['festb.harvest_table.wren', 61, 46, 'down'],
      ['festb.harvest_table.ysolde', 51, 48, 'up'], ['festb.harvest_table.kesh', 53, 49, 'up'],
      ['festb.harvest_table.thessaly', 54, 49, 'up'], ['festb.harvest_table.sorrel', 55, 49, 'up'],
      ['festb.harvest_table.maren', 56, 49, 'up'], ['festb.harvest_table.hollis', 57, 49, 'up'],
      ['festb.harvest_table.lune', 58, 49, 'up'], ['festb.harvest_table.yew', 59, 49, 'up'],
      ['festb.harvest_table.fen', 59, 48, 'up'],
    ],
    lanternfall: [
      ['festb.lanternfall.lune', 51, 50, 'down'], ['festb.lanternfall.pim', 49, 51, 'down'],
      ['festb.lanternfall.wren', 46, 50, 'down'], ['festb.lanternfall.tobin', 46, 59, 'up'],
      ['festb.lanternfall.sorrel', 47, 49, 'down'], ['festb.lanternfall.ilka', 47, 58, 'up'],
      ['festb.lanternfall.maribel', 50, 50, 'down'], ['festb.lanternfall.dorian', 49, 58, 'up'],
      ['festb.lanternfall.hale', 50, 49, 'down'], ['festb.lanternfall.odessa', 51, 58, 'up'],
      ['festb.lanternfall.fen', 54, 50, 'down'], ['festb.lanternfall.berto', 54, 59, 'up'],
      ['festb.lanternfall.hollis', 56, 50, 'down'], ['festb.lanternfall.maren', 56, 59, 'up'],
      ['festb.lanternfall.linnet', 58, 50, 'down'], ['festb.lanternfall.garrick', 58, 59, 'up'],
      ['festb.lanternfall.bram', 60, 50, 'down'], ['festb.lanternfall.nessa', 59, 60, 'up'],
      ['festb.lanternfall.anselm', 62, 49, 'down'], ['festb.lanternfall.thessaly', 61, 60, 'up'],
      ['festb.lanternfall.ysolde', 63, 51, 'down'],
    ],
    long_night_kindling: [
      ['festb.long_night_kindling.yew', 57, 5, 'right'], ['festb.long_night_kindling.lune', 56, 6, 'down'],
      ['festb.long_night_kindling.posy', 55, 46, 'up'], ['festb.long_night_kindling.wren', 45, 44, 'down'],
      ['festb.long_night_kindling.tobin', 47, 44, 'up'], ['festb.long_night_kindling.sorrel', 51, 44, 'down'],
      ['festb.long_night_kindling.ilka', 52, 45, 'up'], ['festb.long_night_kindling.kesh', 54, 45, 'down'],
      ['festb.long_night_kindling.dorian', 55, 44, 'up'], ['festb.long_night_kindling.hale', 57, 44, 'down'],
      ['festb.long_night_kindling.odessa', 60, 45, 'up'], ['festb.long_night_kindling.pim', 62, 45, 'down'],
      ['festb.long_night_kindling.juno', 63, 44, 'up'], ['festb.long_night_kindling.berto', 45, 47, 'down'],
      ['festb.long_night_kindling.hollis', 48, 48, 'up'], ['festb.long_night_kindling.maren', 50, 48, 'down'],
      ['festb.long_night_kindling.linnet', 52, 48, 'up'], ['festb.long_night_kindling.garrick', 54, 48, 'down'],
      ['festb.long_night_kindling.bram', 55, 47, 'up'], ['festb.long_night_kindling.nessa', 58, 48, 'down'],
      ['festb.long_night_kindling.anselm', 60, 48, 'up'], ['festb.long_night_kindling.thessaly', 62, 48, 'down'],
      ['festb.long_night_kindling.ysolde', 63, 47, 'up'], ['festb.long_night_kindling.fen', 62, 46, 'left'],
      ['festb.long_night_kindling.post.0', 53, 3, 'up'], ['festb.long_night_kindling.post.1', 54, 6, 'up'],
      ['festb.long_night_kindling.post.2', 58, 9, 'up'], ['festb.long_night_kindling.post.3', 57, 10, 'up'],
      ['festb.long_night_kindling.post.4', 53, 10, 'up'], ['festb.long_night_kindling.post.5', 54, 15, 'up'],
      ['festb.long_night_kindling.post.6', 58, 17, 'up'], ['festb.long_night_kindling.post.7', 54, 20, 'up'],
      ['festb.long_night_kindling.post.8', 58, 22, 'up'], ['festb.long_night_kindling.post.9', 54, 27, 'up'],
      ['festb.long_night_kindling.post.10', 54, 32, 'up'], ['festb.long_night_kindling.post.11', 58, 32, 'up'],
      ['festb.long_night_kindling.post.12', 58, 38, 'up'], ['festb.long_night_kindling.post.13', 59, 38, 'up'],
      ['festb.long_night_kindling.post.14', 65, 41, 'up'], ['festb.long_night_kindling.post.15', 66, 38, 'up'],
      ['festb.long_night_kindling.post.16', 64, 27, 'up'], ['festb.long_night_kindling.post.17', 68, 27, 'up'],
      ['festb.long_night_kindling.post.18', 77, 26, 'up'], ['festb.long_night_kindling.post.19', 77, 23, 'up'],
      ['festb.long_night_kindling.post.20', 83, 22, 'up'], ['festb.long_night_kindling.post.21', 82, 26, 'up'],
      ['festb.long_night_kindling.post.22', 87, 29, 'up'], ['festb.long_night_kindling.post.23', 90, 34, 'up'],
      ['festb.long_night_kindling.post.24', 90, 39, 'up'], ['festb.long_night_kindling.post.25', 96, 41, 'up'],
      ['festb.long_night_kindling.post.26', 94, 49, 'up'], ['festb.long_night_kindling.post.27', 86, 45, 'up'],
      ['festb.long_night_kindling.post.28', 81, 50, 'up'], ['festb.long_night_kindling.post.29', 39, 82, 'up'],
    ],
  },
  paddies: {
    paddy_splash: [
      ['ps.juno', 24, 37, 'down'], ['ps.oriel', 29, 27, 'down'], ['ps.ilka', 28, 27, 'down'],
      ['ps.tobin', 30, 27, 'down'], ['ps.pim', 23, 36, 'down'], ['ps.posy', 14, 33, 'down'],
      ['ps.ysolde', 16, 27, 'down'], ['ps.stellan', 19, 27, 'down'], ['ps.bram', 13, 36, 'down'],
      ['ps.hale', 6, 33, 'down'], ['ps.hollis', 40, 27, 'down'], ['ps.garrick', 17, 32, 'down'],
      ['ps.maren', 33, 27, 'down'], ['ps.sorrel', 35, 27, 'down'], ['ps.thessaly', 26, 34, 'down'],
      ['ps.kesh', 28, 35, 'down'], ['ps.odessa', 26, 25, 'down'], ['ps.yew', 21, 27, 'down'],
      ['ps.berto', 12, 34, 'down'], ['ps.nessa', 36, 27, 'down'], ['ps.wren', 16, 37, 'down'],
      ['ps.dorian', 15, 24, 'down'], ['ps.lune', 8, 33, 'down'], ['ps.fen', 26, 40, 'down'],
    ],
  },
  steamrest: {
    steam_snow_fair: [
      ['festb.steam_snow_fair.thessaly', 35, 41, 'down'], ['festb.steam_snow_fair.odessa', 34, 41, 'down'],
      ['festb.steam_snow_fair.kesh', 38, 42, 'up'], ['festb.steam_snow_fair.hale', 35, 34, 'down'],
      ['festb.steam_snow_fair.ilka', 26, 34, 'down'], ['festb.steam_snow_fair.stellan', 27, 34, 'down'],
      ['festb.steam_snow_fair.tobin', 24, 37, 'right'], ['festb.steam_snow_fair.pim', 13, 20, 'up'],
      ['festb.steam_snow_fair.juno', 14, 21, 'up'], ['festb.steam_snow_fair.linnet', 16, 20, 'left'],
      ['festb.steam_snow_fair.maren', 27, 33, 'down'], ['festb.steam_snow_fair.maribel', 32, 31, 'down'],
      ['festb.steam_snow_fair.wren', 23, 37, 'down'], ['festb.steam_snow_fair.sorrel', 25, 37, 'up'],
      ['festb.steam_snow_fair.dorian', 28, 37, 'down'], ['festb.steam_snow_fair.lune', 30, 37, 'up'],
      ['festb.steam_snow_fair.oriel', 31, 37, 'down'], ['festb.steam_snow_fair.fen', 34, 37, 'up'],
      ['festb.steam_snow_fair.yew', 24, 39, 'down'], ['festb.steam_snow_fair.hollis', 25, 38, 'up'],
      ['festb.steam_snow_fair.garrick', 28, 39, 'down'], ['festb.steam_snow_fair.bram', 30, 39, 'up'],
      ['festb.steam_snow_fair.anselm', 32, 39, 'down'], ['festb.steam_snow_fair.ysolde', 34, 39, 'up'],
    ],
  },
};

/**
 * Add every festival spot of a venue map (call at the end of its build; names never clash with daily spots). Wild
 * venues scatter rocks by world seed: a spot that lands on one moves to the nearest free tile (one per festival).
 */
export function festivalSpots(m: MapBuilder, mapId: string): void {
  for (const rows of Object.values(FESTIVAL_SPOTS[mapId] ?? {})) {
    const used = new Set<string>();
    for (const [name, tx, ty, facing] of rows) {
      let at: [number, number] = [tx, ty];
      if (!m.isFree(tx, ty) || used.has(`${tx},${ty}`)) {
        search: for (let r = 1; r <= 3; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const x = tx + dx, y = ty + dy;
          if (x >= 0 && y >= 0 && x < m.width && y < m.height && m.isFree(x, y) && !used.has(`${x},${y}`)) { at = [x, y]; break search; }
        }
      }
      used.add(`${at[0]},${at[1]}`);
      m.spot(name, at[0], at[1], facing);
    }
  }
}
