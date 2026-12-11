/**
 * Kettlewick square (lore.md §7.3): the weather-cock crane on its column with the Long Bench round its base, the
 * Ninefold Ring of witness lanterns, the notice board, Maribel's noodle cart, benches, market stalls, paper-lantern
 * strings and Tobin's chime post. Places the square's REQUIRED SPOTS (cast.md Appendix B). Owner: map-village.
 */
import { FIXED, type Pt, type Village } from './kit';

/** Ninefold Ring around the crane: centre between the crane's two footprint tiles, radius 3.4, first lantern south. */
export const CRANE: Pt = [55, 42];
const RING_ORDER = ['loam', 'leaf', 'stream', 'grove', 'hearth', 'stone', 'herd', 'craft', 'moon'];

export function ringTiles(): Pt[] {
  const cx = CRANE[0] + 1, cy = CRANE[1] + 0.5, r = 3.4;
  const out: Pt[] = [];
  for (let k = 0; k < 9; k++) {
    const a = Math.PI / 2 + (k * 2 * Math.PI) / 9;
    out.push([Math.round(cx + r * Math.cos(a) - 0.5), Math.round(cy + r * Math.sin(a) - 0.5)]);
  }
  return out;
}

export function buildSquare(v: Village): void {
  const { m } = v;
  const [cx, cy] = CRANE;

  // the crane and the Long Bench round its base (Stellan's throne faces the river)
  v.obj('struct.crane_pole', cx, cy, FIXED);
  v.bench('stone', cx, cy + 1, 'square.bench.1');
  m.spot('square.crane', cx + 2, cy, 'left');
  m.spot('crane', cx + 2, cy + 1, 'up');

  // Ninefold Ring: nine witness lanterns, verse order clockwise from the south
  ringTiles().forEach(([x, y], i) => v.obj(`struct.ring_${RING_ORDER[i]}`, x, y, FIXED));
  m.spot('ninefold_ring', cx + 1, cy + 4, 'up');
  m.spot('lantern.post.1', cx + 1, cy + 4, 'up');

  // notice board beside the crane, under its little roof
  v.obj('struct.notice_board', 49, 40, FIXED);
  m.spot('square.board', 49, 41, 'up');
  m.spot('notice_board', 50, 41, 'up');

  // Maribel's noodle cart in the crane's shadow: she stands behind it (north), four stools on the customer side
  v.obj('struct.stall_festival', 48, 44, { ...FIXED, shop: 'noodles', spot: 'square.noodle_stall' });   // shop: content/shops
  m.spot('square.noodle_stall', 49, 43, 'down');
  for (let i = 0; i < 4; i++) {
    m.spot(`square.noodle_stool.${i + 1}`, 48 + i, 46, 'up');
    v.deco('obj.furn.stool', 48 + i, 46);
  }
  v.bench('wood', 45, 45, 'square.bench.3', undefined, 'right');           // the gossip bench beside the cart

  // benches: under the Elder Hall eaves (shady side), and by its steps with the whole square in view
  v.bench('wood', 50, 36, 'square.bench.2', 'square.bench.2.b');
  v.bench('stone', 43, 39, 'square.bench.4');

  // open ground for games and snowball fights
  m.spot('square.center', 60, 47, 'left');
  m.spot('square.center.2', 56, 48, 'right');
  m.spot('square.center.3', 46, 48, 'up');

  // Dolm's Change: two rows of nine hollows worn into a flagstone (lore.md §6.8)
  v.deco('decor.pebbles.a', 52, 48, { layer: 'detail' });
  v.deco('decor.pebbles.c', 53, 48, { layer: 'detail', dx: 2 });
  m.spot('pebble_board', 52, 49, 'up');

  // market stalls on the east side (daily pitches; the night market adds more in the marked pitches)
  v.obj('struct.stall_produce', 62, 38, FIXED);
  v.obj('struct.stall_tea', 62, 42, FIXED);

  // Tobin's chime post at the river edge, in sight of the ring's south lantern
  v.obj('yard.wind_chime', 61, 49, FIXED);
  m.spot('chime.post', 60, 49, 'right');

  // the great goldfan of the square (smelly nuts in autumn), and a bench in its shade
  v.tree('goldfan', 65, 46);
  v.bench('wood', 63, 45);

  // paper-lantern strings along the square's edges (connected runs read as one garland)
  for (const [x0, y, n] of [[47, 50, 3], [52, 50, 2], [65, 40, 1], [44, 47, 1], [58, 37, 2], [66, 47, 2], [43, 42, 1]] as const) {
    for (let i = 0; i < n; i++) v.soft('struct.lantern_string', x0 + i, y, FIXED);
  }
  // tall lantern posts at three corners of the square (the fourth is the river), so the open middle is never dark (the Ring stays dim until
  // its Wardens wake: that contrast is the point)
  for (const [lx, ly] of [[45, 38], [66, 37], [44, 49]] as const) v.lantern('lantern.post', lx, ly);
  // flower tubs at the square's corners
  for (const [x, y] of [[44, 36], [53, 36], [59, 36], [66, 44]] as const) v.soft('yard.flower_box', x, y, FIXED);
}
