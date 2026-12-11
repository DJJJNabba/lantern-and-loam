/**
 * A machine row = MachineDef + its world ObjectDef (behavior 'machine') + the placing ItemDef (category 'craftable').
 * Built into three registries by machines/*.ts, objects/farm_machines.ts and items/farm_machines.ts. Owner: farmdata.
 *
 * PROCESS SELECTION CONTRACT (for the machine system):
 * 1. Processes are tried IN ARRAY ORDER; the first whose `input` matches the inserted stack (id, or tag; enough qty),
 *    whose `extra` ingredients are all in the player's inventory, and whose `when` holds, is chosen. Specific ids are
 *    listed before tag catch-alls on purpose (Mistheart Cabbage → Ember Kraut before "any vegetable → Pickles").
 * 2. `keepQuality` → the output takes the inserted stack's quality.
 * 3. Object `props.pick === 'elapsed'` (oxidation basket): every process shares one input. Start the LONGEST one.
 *    When collected, the result is the process with the largest `minutes` ≤ elapsed time; collecting before the
 *    shortest finishes returns the input untouched. Left alone, it finishes as the longest.
 * 4. Object `props.producer` (bee hive): an input-less producer; see machines/_data/artisan.ts.
 */
import type { ItemDef, LightSpec, MachineDef, ObjectDef, ProcessDef } from '@/core/schema';
import type { Ingredient } from '@/core/schema';
import type { Json } from '@/core/types';

export interface MachineRow {
  /** Dotted object/machine id, `machine.<item>`. */
  id: string;
  /** Placing item id (snake_case). */
  item: string;
  name: string;
  /** Item description: one sentence, one sensory detail. */
  desc: string;
  /** Sell price of the placeable item. */
  price: number;
  size?: [number, number];
  processes: ProcessDef[];
  fuel?: Ingredient;
  light?: LightSpec;
  props?: Record<string, Json>;
  /** Item/object tags, e.g. 'tea_machine'. */
  tags: string[];
  prompt?: string;
}

/** Shorthand for a process. `input` is an item id, or `#tag`. */
export function proc(
  input: string, qty: number, output: string, minutes: number,
  opts: { out?: number; flavor?: boolean; keep?: boolean; extra?: Ingredient[]; when?: ProcessDef['when'] } = {},
): ProcessDef {
  const p: ProcessDef = {
    input: input.startsWith('#') ? { tag: input.slice(1), qty } : { id: input, qty },
    output: { id: output, ...(opts.out && opts.out !== 1 ? { qty: opts.out } : {}), ...(opts.flavor ? { flavor: true } : {}), keepQuality: opts.keep ?? true },
    minutes,
  };
  if (opts.extra) p.extra = opts.extra;
  if (opts.when) p.when = opts.when;
  return p;
}

export const machineDef = (r: MachineRow): MachineDef => ({
  id: r.id, name: r.name, processes: r.processes, ...(r.fuel ? { fuel: r.fuel } : {}),
});

export const machineObject = (r: MachineRow): ObjectDef => ({
  id: r.id,
  name: r.name,
  size: r.size ?? [1, 1],
  solid: true,
  layer: 'object',
  behavior: 'machine',
  item: r.item,
  remove: 'hand',
  shadow: 'blob',
  prompt: r.prompt ?? 'Use',
  tags: ['machine', ...r.tags],
  ...(r.props ? { props: r.props } : {}),
  ...(r.light ? { light: r.light } : {}),
});

export const machineItem = (r: MachineRow): ItemDef => ({
  id: r.item, name: r.name, description: r.desc, category: 'craftable', price: r.price,
  tags: ['machine', 'craftable', ...r.tags], places: r.id,
});
