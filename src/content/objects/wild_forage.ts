/**
 * Generic forage pickups and tappers. Owner: wilddata.
 * - forage.*: behavior 'forage'. The forage system stores the item id in obj.state (e.g. { item: 'dewcap' }) and draws
 *   that item's icon (props.drawItem) on top of the object sprite (a small shadow / soil tuft).
 * - tapper.*: behavior 'tapper'. Placed on a mature tappable tree (TreeDef.tap); props.speed multiplies tap days.
 */
import type { ObjectDef } from '@/core/schema';

export default [
  {
    id: 'forage.pickup', name: 'Forage', behavior: 'forage', layer: 'object', solid: false, shadow: 'blob',
    remove: 'hand', prompt: 'Pick', props: { drawItem: true, bob: false }, tags: ['forage'],
  },
  {
    id: 'forage.dig_spot', name: 'Wriggling Soil', behavior: 'forage', layer: 'floor', solid: false, shadow: 'none',
    remove: 'hand', prompt: 'Dig', variants: 2, seasonal: true,
    props: { drawItem: false, tool: 'hoe', handOk: true }, tags: ['forage', 'dig'],
  },
  {
    id: 'forage.glow', name: 'Glimmer', behavior: 'forage', layer: 'object', solid: false, shadow: 'none',
    remove: 'hand', prompt: 'Pick', props: { drawItem: true, bob: true },
    light: { radius: 22, color: [0.55, 0.95, 0.8], intensity: 0.7, flicker: 0.15, on: 'dark' },
    tags: ['forage', 'glow'],
  },
  {
    id: 'tapper.wood', name: 'Tapper', behavior: 'tapper', item: 'tapper', layer: 'object', solid: true,
    remove: 'hand', prompt: 'Collect', props: { speed: 1 }, tags: ['tapper'],
  },
  {
    id: 'tapper.brass', name: 'Brass Tapper', behavior: 'tapper', item: 'brass_tapper', layer: 'object', solid: true,
    remove: 'hand', prompt: 'Collect', props: { speed: 0.5 }, tags: ['tapper'],
  },
] satisfies ObjectDef[];
