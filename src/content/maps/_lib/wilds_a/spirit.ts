/**
 * Spirit paths (owner: map-wilds-a; lore.md §5.2): narrow Hollen ways walled by an impassable thicket, each mouth
 * blocked by a mist veil (see poi.ts `veil`). Moss with a flat stone every few steps; they converge on a gate hollow.
 */
import type { MapBuilder } from '@/core/world';
import { Mask, trailMask, type Pt } from './grid';
import { thicket } from './flora';
import { veil } from './poi';

export interface SpiritPathSpec {
  /** Zone / veil id, e.g. 'spiritpath.a'. */
  id: string;
  /** Points from the veil tile (first) to the gate. */
  pts: Pt[];
  /** The tile just outside the veil (where the walker stands). */
  mouth: Pt;
}

/**
 * Carve the paths and the gate hollow (3×3 around `gate`), wall them with a 2-deep checkerboard thicket (only the
 * tiles beside each mouth stay open, and only next to the veil itself), and drop a veil on each first tile.
 * Returns the corridor and every tile it reserved (corridor + walls + mouths) so forest passes keep off.
 */
export function spiritPaths(m: MapBuilder, paths: SpiritPathSpec[], gate: Pt, pick: () => string, trees?: Mask): { corridor: Mask; reserved: Mask } {
  const corridor = new Mask(m.width, m.height).rect(gate[0] - 1, gate[1] - 1, 3, 3);
  const veils = new Mask(m.width, m.height);
  for (const p of paths) {
    const k = trailMask(m, p.pts, 1, 0);
    corridor.union(k); veils.set(p.pts[0]![0], p.pts[0]![1]);
    m.zone(p.id, k.bbox(0), { mist: true, veil: [p.pts[0]![0], p.pts[0]![1]], mouth: [p.mouth[0], p.mouth[1]] });
  }
  corridor.forEach((x, y) => {
    m.set(x, y, 'grass_lush');
    if ((x * 7 + y * 3) % 5 === 0) m.decor('decor.stepping_stones', x, y, { layer: 'detail' });   // a few flat stones in a line
  });
  const band = corridor.grow(2).subtract(corridor);
  const carved = new Mask(m.width, m.height);
  for (const p of paths) {
    const [ox, oy] = p.mouth;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = ox + dx, y = oy + dy;
      if (!band.has(x, y) && !(dx === 0 && dy === 0)) continue;
      let touches = false;   // touches a corridor tile that is not a veil?
      for (let ny = -1; ny <= 1 && !touches; ny++) for (let nx = -1; nx <= 1 && !touches; nx++) {
        if (corridor.has(x + nx, y + ny) && !veils.has(x + nx, y + ny)) touches = true;
      }
      if (!touches) { band.set(x, y, false); carved.set(x, y); }
    }
  }
  // wall tiles next to a mouth are ALL solid (a checkerboard gap there could slip round the veil)
  const solid = carved.grow(1);
  const near = new Mask(m.width, m.height); band.forEach((x, y) => { if (solid.has(x, y)) near.set(x, y); });
  thicket(m, near, pick, { open: corridor, extra: 1, placed: trees });
  thicket(m, band.subtract(near), pick, { open: corridor, extra: 0.3, placed: trees });
  for (const p of paths) veil(m, p.pts[0]![0], p.pts[0]![1], p.id);
  return { corridor, reserved: corridor.clone().union(band).union(near).union(carved) };
}
