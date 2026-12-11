/**
 * Festival props: ObjectDefs registered at init (runtime content, every client) + their behaviours.
 *   fest.post      join board next to the host (interact → festival guide / host menu)
 *   fest.stall     the festival stall (struct.stall_festival art; interact → shop `festival_<id>`)
 *   fest.*         dressing (tea pots, mats, stakes, hooded lanterns, judge table, wish lanterns): view-only
 * Sprites: src/art/festivals/props.art.ts (`obj.fest.*`).
 */
import type { Game } from '@/core/game';
import type { ObjectDef } from '@/core/schema';
import type { Festivals } from './festivals';

export const PROP_DEFS: ObjectDef[] = [
  { id: 'fest.post', name: 'Festival Board', sprite: 'obj.fest.post', solid: true, behavior: 'fest_post', prompt: 'Join', shadow: 'blob', tags: ['festival'] },
  {
    id: 'fest.stall', name: 'Festival Stall', sprite: 'obj.struct.stall_festival', size: [3, 2], solid: true, behavior: 'fest_stall', prompt: 'Shop',
    light: { radius: 56, color: [1, 0.64, 0.3], dx: 0, dy: -30, flicker: 0.2, on: 'dark' }, shadow: 'cast', tags: ['festival'],
  },
  { id: 'fest.tea_pot', name: 'Potted Tea Bush', sprite: 'obj.fest.tea_pot', solid: true, behavior: 'fest_prop', shadow: 'blob', sway: 0.6, tags: ['festival'] },
  { id: 'fest.mat', name: 'Picnic Mat', sprite: 'obj.fest.mat', size: [2, 2], solid: false, layer: 'floor', behavior: 'fest_prop', shadow: 'none', variants: 4, tags: ['festival'] },
  { id: 'fest.stake', name: 'Lane Flag', sprite: 'obj.fest.stake', solid: false, behavior: 'fest_prop', shadow: 'blob', sway: 1, tags: ['festival'] },
  { id: 'fest.judge_table', name: 'Tasting Table', sprite: 'obj.fest.judge_table', size: [3, 1], solid: true, behavior: 'fest_prop', shadow: 'blob', tags: ['festival'] },
  {
    id: 'fest.hooded_lantern', name: 'Hooded Lantern', sprite: 'obj.fest.hooded_lantern', solid: true, behavior: 'fest_prop', shadow: 'blob',
    light: { radius: 30, color: [0.45, 0.55, 1], dy: -14, flicker: 0.1, on: 'dark' }, tags: ['festival'],
  },
  { id: 'fest.blossom_lantern', name: 'Blossom Lantern', sprite: 'obj.fest.blossom_lantern', solid: false, behavior: 'fest_prop', shadow: 'none', sway: 0.8, tags: ['festival'], light: { radius: 26, color: [1, 0.7, 0.75], dy: -18, flicker: 0.2, on: 'dark' } },
  { id: 'fest.duck_gate', name: 'Duck Gate', sprite: 'obj.fest.duck_gate', solid: false, behavior: 'fest_prop', shadow: 'blob', tags: ['festival'] },
  { id: 'fest.ribbon_post', name: 'Ribboned Post', sprite: 'obj.fest.ribbon_post', solid: true, behavior: 'fest_prop', shadow: 'blob', sway: 0.8, tags: ['festival'] },
];

export function registerProps(game: Game, fest: Festivals): void {
  const objs = game.content.objects;
  const warn = console.warn;
  console.warn = () => {};
  try { for (const d of PROP_DEFS) if (!objs.has(d.id)) objs.define(d); } finally { console.warn = warn; }
  const w = game.world;
  if (!w) return;
  w.behaviors.register({
    id: 'fest_post',
    onInteract(_obj, c) {
      const a = fest.active;
      if (!a || !fest.isOpen()) { c.player.notify('The festival board is not up yet.'); return true; }
      fest.sendHost({ npc: '' }, { player: c.player.id });
      return true;
    },
    prompt: () => (fest.isOpen() ? 'Festival' : null),
  });
  w.behaviors.register({
    id: 'fest_stall',
    onInteract(_obj, c) {
      const a = fest.active;
      const shop = a ? (fest.def(a.id)?.shop ?? `festival_${a.id}`) : '';
      if (!a || !fest.isOpen() || !game.content.shops.has(shop)) { c.player.notify('The stall is still being set up.'); return true; }
      fest.sendShop({ shop }, { player: c.player.id });
      return true;
    },
    prompt: () => (fest.isOpen() ? 'Shop' : null),
  });
  w.behaviors.register({ id: 'fest_prop', prompt: () => null });
}
