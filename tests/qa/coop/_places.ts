/**
 * Put a peer where an authority-validated action is allowed (fix-coop, QA-COOP-01/-06/-09): the Hollow Stair mine
 * mouth for `depths.enter`, a shop's counter for `shops.visit`. Co-op sessions enforce these (`@/net/reach`).
 */
import { SHOP_EXTRAS } from '@/systems/shops/hours';
import type { Coop, Peer } from './_coop';

/** One tile in front of the Hollow Stair mouth (the door warp into `depths:1`). */
export async function toMineMouth(c: Coop, p: Peer): Promise<void> {
  const m = c.host.g.world.map('hollow_stair');
  const w = m.warps.find((x) => x.to.map.startsWith('depths'));
  if (!w) throw new Error('no mine mouth on hollow_stair');
  await c.place(p, 'hollow_stair', w.area.x, w.area.y + w.area.h, 'up');
}

/** In front of a shop's main counter (the keeper's spot + 2 tiles south). Returns the counter's map. */
export async function toCounter(c: Coop, p: Peer, shop: string): Promise<string> {
  const ref = SHOP_EXTRAS[shop]?.counters?.[0];
  if (!ref) throw new Error(`no counter for ${shop}`);
  const s = c.host.g.world.map(ref.map).spot(ref.spot);
  if (!s) throw new Error(`no spot ${ref.spot} on ${ref.map}`);
  await c.place(p, ref.map, s.tx, s.ty + 2, 'up');
  return ref.map;
}
