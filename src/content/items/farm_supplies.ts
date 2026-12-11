/**
 * Farm supplies: fertilizers / soil tonics and farm equipment placeables (flumes, drip heads, paddy sluice,
 * scare-chimes, mushroom logs). Equipment ObjectDefs: src/content/objects/farm_equipment.ts. Owner: farmdata.
 * Crafting recipes are written by the recipe agent; suggested inputs are in docs/design/economy.md §9.
 *
 * Fertilizer `effect` ids (interpreted by the farming system, applied to one tilled tile until harvest):
 *   quality  value = quality tier boost (1..3): shifts the harvest quality roll up by that many steps (capped)
 *   speed    value = fraction of total growth days removed (rounded down, min 1 day)
 *   retain   value = chance the soil is still watered next morning
 *   mist     value = 1: the tile counts as a mist day for mist-affinity crops (mist > 0) every day
 */
import type { ItemDef, ObjectDef } from '@/core/schema';

const fert = (id: string, name: string, price: number, buyPrice: number, effect: string, value: number, description: string, tags: string[] = []): ItemDef => ({
  // buyPrice 0 = never stocked by shops (reward-only); leave the default.
  id, name, description, category: 'fertilizer', price, ...(buyPrice > 0 ? { buyPrice } : {}), tags: ['fertilizer', ...tags], effect: { id: effect, value },
});

export interface EquipmentRow {
  item: string;
  name: string;
  desc: string;
  price: number;
  tags: string[];
  object: ObjectDef;
}

export const EQUIPMENT: EquipmentRow[] = [
  {
    item: 'bamboo_flume', name: 'Bamboo Flume', price: 3, tags: ['irrigation'],
    desc: 'A split length of bamboo on two crossed sticks that chuckles with running water.',
    object: { id: 'farm.flume', name: 'Bamboo Flume', layer: 'floor', solid: false, behavior: 'flume', connects: 'flume', props: { kind: 'segment' }, tags: ['irrigation'] },
  },
  {
    item: 'flume_gate', name: 'Flume Gate', price: 10, tags: ['irrigation'],
    desc: 'A little wooden paddle-gate that clacks shut and turns the water away down another channel.',
    object: { id: 'farm.flume_gate', name: 'Flume Gate', layer: 'floor', solid: false, behavior: 'flume', connects: 'flume', props: { kind: 'gate', open: true }, prompt: 'Open/Close', tags: ['irrigation'] },
  },
  {
    item: 'drip_head', name: 'Drip Head', price: 25, tags: ['irrigation'],
    desc: 'A clay spout with a ring of pin-holes that weeps a fine, steady patter onto the soil around it.',
    // Waters the 3×3 around itself every morning when connected to a flowing flume network.
    object: { id: 'farm.drip_head', name: 'Drip Head', layer: 'object', solid: true, behavior: 'flume', connects: 'flume', props: { kind: 'drip', reach: 1 }, tags: ['irrigation'] },
  },
  {
    item: 'paddy_sluice', name: 'Paddy Sluice', price: 30, tags: ['irrigation', 'paddy'],
    desc: 'A stone-lined notch with a wooden board that sends a cold, steady trickle into the paddies.',
    // Keeps every paddy tile in the same 4-connected paddy area flooded, as long as its flume network flows.
    object: { id: 'farm.paddy_sluice', name: 'Paddy Sluice', layer: 'floor', solid: false, behavior: 'flume', connects: 'flume', props: { kind: 'sluice' }, tags: ['irrigation', 'paddy'] },
  },
  {
    item: 'scare_chime', name: 'Scare-Chime', price: 20, tags: ['scare'],
    desc: 'A post hung with bamboo tubes and shell pieces that rattles a hollow tune at every gust.',
    object: { id: 'farm.scare_chime', name: 'Scare-Chime', behavior: 'scare_chime', props: { radius: 6 }, sway: 1, shadow: 'blob', tags: ['scare'] },
  },
  {
    item: 'bronze_scare_chime', name: 'Bronze Scare-Chime', price: 60, tags: ['scare'],
    desc: 'Tobin-style bronze bells on a cedar post whose high, clear ring carries across three terraces.',
    object: { id: 'farm.bronze_scare_chime', name: 'Bronze Scare-Chime', behavior: 'scare_chime', props: { radius: 10 }, sway: 1, shadow: 'blob', tags: ['scare'] },
  },
  {
    item: 'mushroom_log', name: 'Mushroom Log', price: 30, tags: ['log'],
    desc: 'A drilled length of hardwood, cool and damp, that smells of moss and wet stone.',
    // Plant mushroom spawn (crops of kind 'log') into it. Shade/mist helps (CropDef.mist).
    object: { id: 'farm.mushroom_log', name: 'Mushroom Log', behavior: 'crop_log', props: { accepts: 'log' }, shadow: 'blob', tags: ['log'] },
  },
];

const equipmentItems = EQUIPMENT.map((e): ItemDef => ({
  id: e.item, name: e.name, description: e.desc, category: 'craftable', price: e.price,
  tags: ['craftable', 'farm_equipment', ...e.tags], places: e.object.id,
}));

export default [
  fert('loam_fertilizer', 'Loam Fertilizer', 4, 15, 'quality', 1, 'Crumbly black compost that steams faintly on a cold morning and smells of leaf mould.'),
  fert('rich_loam', 'Rich Loam', 10, 40, 'quality', 2, 'Dark, heavy loam laced with bone meal that squeaks when squeezed.'),
  fert('spirit_loam', 'Spirit Loam', 40, 0, 'quality', 3, 'Soil from beneath a lantern stone that stays warm in your hand and glitters faintly.', ['spirit', 'rare']),
  fert('quickroot_tonic', 'Quickroot Tonic', 10, 30, 'speed', 0.1, 'A green-brown tonic that smells like nettles and fizzes when it hits the soil.'),
  fert('swiftroot_tonic', 'Swiftroot Tonic', 25, 70, 'speed', 0.25, 'A stronger tonic with a sharp tang that makes the soil hiss for a heartbeat.'),
  fert('dew_moss', 'Dew Moss', 8, 25, 'retain', 0.4, 'A mat of soft green moss that holds water like a sponge and is cold to the touch.'),
  fert('deep_dew_moss', 'Deep Dew Moss', 20, 50, 'retain', 0.8, 'Thick, spongy moss from the springs that drips steadily even when squeezed dry.'),
  fert('mist_tonic', 'Mist Tonic', 40, 120, 'mist', 1, 'A cloudy bottle that sends a cool white breath over the soil when unstoppered.', ['mist']),
  ...equipmentItems,
] satisfies ItemDef[];
