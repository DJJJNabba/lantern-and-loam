/**
 * `@winter` snow caps for outdoor props that had no winter variant (fences, gates, yard furniture, outdoor machines,
 * rocks and stumps, a few structures). Each `<id>@winter` bakes the original sprite and lays snow on every
 * upward-facing surface: a pale rim on top (the snow's own outline), a white body, a cool shade at the right end of
 * each run, a little mound on long runs. Emissive pixels (flames, lit paper) never get snow on them. Frame count,
 * size, anchor, anims and meta are the original's, so the store swaps them freely in winter.
 *
 * Only ids WITHOUT an existing `@winter` sprite are capped (checked at load), so this never makes a duplicate.
 */
import type { BakedSprite, IndexedImage, SpriteSource } from '@/core/art';
import { EMISSIVE_RAMPS, nameOf, pal } from '@/art/palette';
import fences from '@/art/farmobjects/fences.art';
import yardDecor from '@/art/farmobjects/yard-decor.art';
import yardWork from '@/art/farmobjects/yard-work.art';
import utility from '@/art/farmobjects/utility.art';
import artisan from '@/art/farmobjects/artisan.art';
import tea from '@/art/farmobjects/tea.art';
import animalProps from '@/art/animals/props.art';
import construction from '@/art/animals/construction.art';
import props from '@/art/props_extra/props.art';
import nodes from '@/art/flora/nodes.art';
import structures from '@/art/buildings/structures.art';
import irrigation from '@/art/farmobjects/irrigation.art';

const CAP: readonly string[] = [
  // fences and gates (everywhere on the farm)
  'obj.fence.bamboo', 'obj.fence.rope', 'obj.fence.stone', 'obj.fence.wood', 'obj.gate.bamboo', 'obj.gate.wood',
  // yard furniture
  'obj.yard.bench', 'obj.yard.bird_bath', 'obj.yard.stone_basin', 'obj.yard.kennel', 'obj.yard.rabbit_hutch', 'obj.yard.duck_house',
  'obj.yard.nest_box', 'obj.yard.hay_rack', 'obj.yard.bee_skep_decor', 'obj.yard.owl_perch', 'obj.yard.brush_peg',
  'obj.yard.milk_churn_stand', 'obj.yard.salt_lick',
  // machines that stand outdoors
  'obj.machine.bee_hive', 'obj.machine.charcoal_kiln', 'obj.machine.furnace', 'obj.machine.mill', 'obj.machine.seed_maker',
  'obj.machine.rice_polisher', 'obj.machine.withering_rack', 'obj.machine.drying_rack', 'obj.machine.fermenting_cask',
  'obj.machine.pickling_crock', 'obj.machine.miso_vat', 'obj.machine.vinegar_jar', 'obj.machine.stone_mill', 'obj.machine.oil_press',
  'obj.farm.scare_chime', 'obj.farm.bronze_scare_chime', 'obj.farm.mushroom_log',
  // props
  'obj.prop.cairn', 'obj.prop.firewood', 'obj.prop.ore_cart', 'obj.prop.tea_rack', 'obj.prop.telescope',
  // rocks and stumps
  'obj.node.boulder', 'obj.node.rock_large', 'obj.node.rock_mossy', 'obj.node.rock_small', 'obj.node.stump', 'obj.node.charred_stump',
  // structures
  'obj.struct.stone_toad', 'obj.struct.plot_stake', 'obj.struct.rubble_clearing', 'build.mine_mouth', 'build.ropeway_station',
];

const SNOW_RIM = pal('snow.0'), SNOW_SHADE = pal('snow.1'), SNOW_MID = pal('snow.2'), SNOW_LIT = pal('snow.3');
const emissive = (i: number): boolean => i !== 0 && EMISSIVE_RAMPS.includes(nameOf(i).split('.')[0]);
const hash = (x: number, y: number): number => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

/** Lay snow on the upward-facing surfaces of one frame. */
export function snowFrame(f: IndexedImage): IndexedImage {
  const { w, h, idx } = f;
  const at = (x: number, y: number): number => (x < 0 || y < 0 || x >= w || y >= h ? 0 : idx[y * w + x]);
  const isTop = (x: number, y: number): boolean => at(x, y) !== 0 && at(x, y - 1) === 0 && !emissive(at(x, y)) && !emissive(at(x, y + 1));
  const out = idx.slice();
  const put = (x: number, y: number, i: number): void => { if (x >= 0 && y >= 0 && x < w && y < h) out[y * w + x] = i; };
  for (let y = 0; y < h; y++) {
    let x = 0;
    while (x < w) {
      if (!isTop(x, y)) { x++; continue; }
      // a run of top pixels on this row (allow a 1 px step up/down: those are separate runs, which is fine)
      let e = x;
      while (e + 1 < w && isTop(e + 1, y)) e++;
      const len = e - x + 1;
      // a lone top pixel on a slope (roof pitch, rock shoulder) still holds snow; a lone spike does not
      const slope = len === 1 && (isTop(x - 1, y + 1) || isTop(x + 1, y + 1) || isTop(x - 1, y - 1) || isTop(x + 1, y - 1));
      if (slope) { put(x, y, SNOW_LIT); put(x, y - 1, SNOW_RIM); if (at(x, y + 1) && !emissive(at(x, y + 1))) put(x, y + 1, SNOW_MID); }
      if (len >= 2) {
        for (let k = x; k <= e; k++) {
          const end = k === e && len > 2;
          put(k, y, end ? SNOW_MID : SNOW_LIT);
          if (at(k, y + 1) && !emissive(at(k, y + 1)) && hash(k, y) < 0.55 && k !== x && k !== e) put(k, y + 1, SNOW_MID);
          put(k, y - 1, SNOW_RIM);
        }
        // long runs: a soft mound in the middle
        if (len >= 6) {
          for (let k = x + 2; k <= e - 2; k++) { put(k, y - 1, k === e - 2 ? SNOW_SHADE : SNOW_LIT); put(k, y - 2, SNOW_RIM); }
        }
      }
      x = e + 1;
    }
  }
  return { w, h, idx: out };
}

function capped(src: SpriteSource, id: string): SpriteSource {
  return {
    id,
    bake: (): BakedSprite => {
      const b = src.bake();
      return { ...b, id, frames: b.frames.map(snowFrame) };
    },
  };
}

const ALL: SpriteSource[] = [...fences, ...yardDecor, ...yardWork, ...utility, ...artisan, ...tea, ...animalProps, ...construction, ...props, ...nodes, ...structures, ...irrigation];
const byId = new Map(ALL.map((s) => [s.id, s] as const));

export default CAP.flatMap((id): SpriteSource[] => {
  const src = byId.get(id);
  if (!src || byId.has(`${id}@winter`)) return [];
  return [capped(src, `${id}@winter`)];
});
