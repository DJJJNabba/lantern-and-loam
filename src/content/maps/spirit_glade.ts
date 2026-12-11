/**
 * `spirit_glade` — the Spirit Glade (owner: map-wilds-a). 40×36, region 'forest'. Hidden; reached from Cedarhush by
 * the mist-veiled spirit paths; its only way out is the path back (S edge).
 *
 * Layout (north up): a round hollow in perpetual soft mist, walled by white-barked birches, mistblossoms and old
 * cedar. In the middle the Meeting Stones — nine low seats in a ring (each way-stone carries its Warden's count of
 * dots; Brumble's is a wide bench) round a nine-dot centre stone. The still Glade Pool (NE), the Everbloom (NW), an
 * inscription stone by the path, Sable's flat seat at the east edge and her mossy hollow under the roots (W).
 * Luminous forage grows on the mossy ground (zone `forage.glow`).
 * README: src/content/maps/README_wilds_a.md
 */
import type { MapDef } from '@/core/schema/world';
import type { Dir } from '@/core/types';
import { blobPoly, layoutBuilder, Mask, noiseField, trailMask, type Pt } from './_lib/wilds_a/grid';
import { nodes, pickWeighted, thicket, tree, understory } from './_lib/wilds_a/flora';
import { exit, keptSpot, must, sign } from './_lib/wilds_a/poi';
import { dressShore } from './_lib/wilds_a/water';

const ID = 'spirit_glade';
const W = 40, H = 36;

export default {
  id: ID,
  name: 'Spirit Glade',
  kind: 'outdoor',
  region: 'forest',
  width: W,
  height: H,
  ambience: ['night.hush', 'wind'],
  build(m) {
    const L = layoutBuilder(m, ID);
    m.spot('default', 19, 23, 'down');   // first spot (tools measure reachability from spots[0])
    const open = new Mask(W, H);
    const trees = new Mask(W, H);
    const keep = new Mask(W, H);
    const S = (name: string, x: number, y: number, f?: Dir): void => { keptSpot(m, open, name, x, y, f); keptSpot(m, keep, name, x, y, f); };
    const fine = noiseField(L, 3);

    // ------------------------------------------------------------------ the hollow
    m.fill('grass');
    const glade = new Mask(W, H).poly(blobPoly(L, 20, 16, 14.5, 11, { rough: 0.1 }));
    glade.forEach((x, y) => m.set(x, y, fine(x, y) > 0.42 ? 'grass_lush' : 'grass'));
    const path = trailMask(L, [[20, 35], [19, 31], [20, 26]], 2, 0.4);
    path.forEach((x, y) => m.set(x, y, 'grass_lush'));
    for (const [x, y] of [[20, 33], [19, 30], [20, 27]] as Pt[]) m.decor('decor.stepping_stones', x, y, { layer: 'detail' });
    open.union(glade).union(path.grow(1));

    // the Glade Pool (still; reflects another hour)
    const pool = new Mask(W, H).poly(blobPoly(L, 29, 10, 4.2, 2.8, { rough: 0.14 }));
    pool.grow(1).forEach((x, y) => m.set(x, y, 'gravel'));
    pool.paint(m, 'water_pond');
    S('glade_pool', 25, 12, 'right');

    // ------------------------------------------------------------------ the Meeting Stones
    const [cx, cy] = [19, 18];
    m.ellipse('grass_lush', cx, cy, 6.5, 5.5);
    sign(m, 'struct.marker_nine', cx, cy, 'Centre stone: «Sit with them. Say little.»', 'rhyme_wardens_counting');
    S('meeting_stones', cx, cy + 1, 'up');
    // nine low seats, one per Warden in the counting order (state.warden, state.dots = its place in the count)
    const WARDENS = ['brumble', 'pekoe', 'sill', 'russet', 'oben', 'dolm', 'tuft', 'vesper', 'hush'];
    for (let n = 1; n <= 9; n++) {
      const a = -Math.PI / 2 + ((n - 1) / 9) * Math.PI * 2;
      const x = Math.round(cx + Math.cos(a) * 5.2 - 0.5), y = Math.round(cy + Math.sin(a) * 4.1);
      must(m, 'struct.bench_stone', x, y, { warden: WARDENS[n - 1]!, dots: n });
    }

    // ------------------------------------------------------------------ the Everbloom, the inscription, Sable
    tree(m, 'mistblossom', 9, 10); trees.set(9, 10);
    S('everbloom', 9, 11, 'up');
    m.decor('decor.wildflowers.pink', 8, 12); m.decor('decor.wildflowers.white', 11, 11);
    sign(m, 'struct.ruin_wall', 22, 27, '«Come in mist. Leave something. Go home when it lifts.»', 'legend_russet_long_way');
    S('inscription', 23, 28, 'left');
    must(m, 'struct.bench_stone', 30, 21, { seat: 'sable' });
    S('sable_seat', 30, 22, 'up');
    // Sable's hollow: a mossy nook under the roots at the west edge
    m.ellipse('grass_lush', 6, 20, 1.6, 1.2);
    open.rect(5, 19, 3, 3);
    S('sable.hollow', 6, 20, 'right');
    m.decor('decor.moss_patch', 6, 20, { layer: 'detail' }); m.decor('decor.fern', 5, 21);

    for (const [x, y] of [[14, 12], [26, 18], [11, 18], [21, 9], [16, 24], [24, 22]] as Pt[]) S(`forage.glow.${x}_${y}`, x, y);

    // ------------------------------------------------------------------ the wall of trees
    exit(m, ID, 'cedarhush', 'S', 19, 3);
    open.rect(19, 32, 3, 4);
    const ring = new Mask(W, H).rect(0, 0, W, H).subtract(open);
    // white birch and mistblossom on the inside edge, old cedar behind
    const inner = open.grow(2);
    thicket(m, ring, (x, y) => (inner.has(x, y) ? pickWeighted(m, [['birch', 5], ['mistblossom', 2]]) : pickWeighted(m, [['cedar', 4], ['birch', 2], ['pine', 1]])), { extra: 0.4, placed: trees });
    // a few birches stand inside the glade too
    for (const [x, y] of [[13, 8], [27, 24], [12, 25], [32, 15]] as Pt[]) if (tree(m, 'birch', x, y)) trees.set(x, y);

    // ------------------------------------------------------------------ the mossy, luminous floor
    m.patches('grass_lush', { x: 4, y: 4, w: 32, h: 26 }, { scale: 3, threshold: 0.5, on: ['grass'] });
    understory(m, { x: 0, y: 0, w: W, h: H }, { density: 1.2, flowers: true });
    m.scatterDecor('decor.mushroom_ring', { x: 6, y: 6, w: 28, h: 22 }, { density: 0.006, on: ['grass_lush'] });
    dressShore(m, { lilies: ['water_pond'], lilyChance: 0.4, reeds: 0.25 });
    nodes(m, { x: 4, y: 4, w: 32, h: 26 }, open.clone().subtract(glade).union(new Mask(W, H).rect(cx - 7, cy - 6, 15, 13)).union(keep), 0.5, ['grass', 'grass_lush'], [['node.rock_mossy', 2], ['node.twig', 2]]);

    // ------------------------------------------------------------------ zones, lights
    m.spot('default', cx, cy + 5, 'up');
    m.zone('mist', { x: 0, y: 0, w: W, h: H }, { mist: 0.7, always: true });
    m.zone('forage.glow', glade.bbox(0), { forage: 'glow', mistOnly: true });
    m.zone('glade_pool', pool.bbox(1), { fish: 'pond', reflects: 'other_hour' });
    m.zone('meeting', { x: cx - 6, y: cy - 5, w: 13, h: 11 }, { ambience: { 'night.hush': 0.5 } });
    // mistmotes: a few cold soft lights (they only show in the dark / the mist)
    for (const [x, y, r] of [[cx, cy, 52], [29, 10, 40], [9, 10, 34], [6, 20, 22], [31, 21, 24]] as [number, number, number][]) {
      m.light(x, y, { radius: r, color: [0.62, 0.86, 1], flicker: 0.12, intensity: 0.7, on: 'dark' });
    }
  },
} satisfies MapDef;
