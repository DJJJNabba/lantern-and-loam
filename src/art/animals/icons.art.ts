/**
 * Inventory icons for the animal-yard placing items (`item.yard_<id>`): each prop's first frame, fitted into the
 * 14x14 icon area (nearest-neighbour, majority-free sampling) and re-outlined.
 */
import { PixelCanvas, icon, outline } from '@/art/kit';
import type { SpriteSource } from '@/core/art';
import props from './props.art';
import insects from './insects.art';

function fit(src: SpriteSource, id: string): SpriteSource {
  return icon({
    id, outline: false,
    draw: (c) => {
      const b = src.bake(), f = PixelCanvas.from(b.frames[0]);
      // strip the source outline: crop to bounds, scale to fit 13x13
      const bb = f.bounds();
      if (!bb) return;
      const s = Math.min(1, 13 / Math.max(bb.w, bb.h));
      const w = Math.max(1, Math.round(bb.w * s)), h = Math.max(1, Math.round(bb.h * s));
      const ox = Math.floor((16 - w) / 2), oy = Math.floor((16 - h) / 2);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const v = f.get(bb.x + Math.min(bb.w - 1, Math.floor((x + 0.5) / s)), bb.y + Math.min(bb.h - 1, Math.floor((y + 0.5) / s)));
        if (v) c.set(ox + x, oy + y, v);
      }
      if (s < 1) outline(c, { inside: true });
    },
  });
}

const all = [...(props as SpriteSource[]), ...(insects as SpriteSource[])];
const by = (id: string): SpriteSource => all.find((s) => s.id === id)!;
const MAP: Array<[string, string]> = [
  ['nest_box', 'obj.yard.nest_box'], ['hay_rack', 'obj.yard.hay_rack'], ['salt_lick', 'obj.yard.salt_lick'],
  ['brush_peg', 'obj.yard.brush_peg'], ['milk_churn_stand', 'obj.yard.milk_churn_stand'], ['egg_basket', 'obj.yard.egg_basket'],
  ['duck_house', 'obj.yard.duck_house'], ['rabbit_hutch', 'obj.yard.rabbit_hutch'], ['cat_cushion', 'obj.yard.cat_cushion'],
  ['owl_perch', 'obj.yard.owl_perch'], ['incubator', 'obj.yard.incubator'], ['silkworm_tray', 'animal.silk_moth.tray'],
];

export default MAP.map(([k, src]) => fit(by(src), `item.yard_${k}`));
