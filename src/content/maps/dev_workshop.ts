/**
 * `dev.workshop` — crafting test yard (owner: crafting). Every crafting station on a cedar deck with two auto-stocked
 * chests each (ingredients of that station's recipes), every machine object in labelled rows (tea chain first, in
 * order), a compost bin, ripe Lantern Poppies beside the bee hive, and chests of machine inputs beside each row.
 * Spots: `default`, `workbench`, `kitchen`, `tea_table`, `campfire`, `tea_row`, `states`, `artisan_row`.
 * Stocking reads content at build time (deterministic: same content → same map on every client).
 */
import type { MapDef } from '@/core/schema';
import type { Ingredient } from '@/core/schema/common';
import type { Game } from '@/core/game';
import type { Json } from '@/core/types';

const W = 46, H = 32;
type Stack = { id: string; qty: number } | null;

/** First item id carrying a tag (stable: registry order). */
function tagItem(game: Game, tag: string): string | null {
  return game.content.items.all().find((d) => d.tags?.includes(tag))?.id ?? null;
}

/** Distinct ingredient item ids (tags resolved), most used first. */
function stockFor(game: Game, ings: Ingredient[]): string[] {
  const n = new Map<string, number>();
  for (const i of ings) {
    const id = i.id ?? (i.tag ? tagItem(game, i.tag) : null);
    if (id && game.content.items.has(id)) n.set(id, (n.get(id) ?? 0) + 1);
  }
  return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([id]) => id);
}

/** Split ids into chests of 36 slots. */
function chests(ids: string[], count: number, qty = 60): Stack[][] {
  const out: Stack[][] = [];
  for (let c = 0; c < count; c++) {
    const slots: Stack[] = new Array(36).fill(null);
    ids.slice(c * 36, c * 36 + 36).forEach((id, i) => { slots[i] = { id, qty }; });
    out.push(slots);
  }
  return out;
}

const STATION_ROW: { obj: string; station: string; x: number; y: number }[] = [
  { obj: 'furn.workbench', station: 'workbench', x: 4, y: 4 },
  { obj: 'furn.stove', station: 'kitchen', x: 15, y: 4 },
  { obj: 'furn.tea_table', station: 'tea_table', x: 26, y: 4 },
  { obj: 'yard.campfire', station: 'campfire', x: 38, y: 5 },
];

export default {
  id: 'dev.workshop',
  name: 'Workshop Yard',
  kind: 'outdoor',
  region: 'farm',
  width: W,
  height: H,
  build(m, ctx) {
    const game = ctx.game;
    m.fill('grass');
    m.patches('grass_lush', { x: 0, y: 0, w: W, h: H }, { scale: 5, threshold: 0.6 });
    // Station deck
    m.rect('floor_wood', 1, 2, W - 2, 8);
    m.rect('path_stone', 1, 10, W - 2, 1);
    // Machine rows on packed dirt
    m.rect('dirt', 1, 12, W - 2, 3);
    m.rect('dirt', 1, 16, W - 2, 3);
    m.rect('dirt', 1, 20, W - 2, 4);
    m.rect('dirt', 1, 25, W - 2, 5);

    const recipes = game?.content.recipes.all() ?? [];
    for (const s of STATION_ROW) {
      m.object(s.obj, s.x, s.y);
      const ings = recipes.filter((r) => (r.station ?? 'hand') === s.station || (s.station === 'kitchen' && r.station === 'campfire')).flatMap((r) => r.inputs);
      const stock = game ? stockFor(game, ings) : [];
      const [a, b] = chests(stock, 2);
      m.object('furn.chest', s.x, s.y + 3, { items: a as unknown as Json });
      m.object('furn.chest', s.x + 2, s.y + 3, { items: b as unknown as Json });
      m.spot(s.station, s.x, s.y + 2, 'up');
    }

    // Machines: tea chain first (in processing order), then everything else.
    const machines = (game?.content.objects.all() ?? []).filter((o) => o.behavior === 'machine' || o.behavior === 'compost');
    const TEA = ['machine.withering_rack', 'machine.rolling_table', 'machine.oxidation_basket', 'machine.firing_pan', 'machine.stone_mill', 'machine.tea_cellar_shelf'];
    const tea = TEA.filter((id) => machines.some((o) => o.id === id));
    const rest = machines.map((o) => o.id).filter((id) => !TEA.includes(id));
    const size = (id: string): [number, number] => (machines.find((o) => o.id === id)?.size as [number, number] | undefined) ?? [1, 1];
    const at = new Map<string, { x: number; y: number }>();
    const row = (ids: string[], x0: number, y: number, gap: number) => {
      let x = x0;
      for (const id of ids) {
        const [w] = size(id);
        if (m.object(id, x, y) && !at.has(id)) at.set(id, { x, y });
        x += w + gap;
        if (x > W - 3) break;
      }
    };
    row(tea, 6, 13, 3);
    // State showcase: three withering racks + three oxidation baskets (scenarios load them into different states).
    row(['machine.withering_rack', 'machine.withering_rack', 'machine.withering_rack', 'machine.oxidation_basket', 'machine.oxidation_basket', 'machine.oxidation_basket'], 6, 17, 3);
    const half = Math.ceil(rest.length / 2);
    row(rest.slice(0, half), 6, 21, 2);
    row(rest.slice(half), 6, 26, 2);

    // Machine-input chests at the start of each row.
    const machineIngs: Ingredient[] = [];
    for (const md of game?.content.machines.all() ?? []) {
      for (const p of md.processes) { machineIngs.push(p.input, ...(p.extra ?? [])); }
      if (md.fuel) machineIngs.push(md.fuel);
    }
    const extra = ['tea_leaf', 'tea_leaf_first_flush', 'tea_leaf_bold', 'tea_leaf_broad', 'tea_bud', 'tea_leaf_shade', 'withered_leaf', 'rolled_leaf', 'oxidised_leaf_light', 'oxidised_leaf_full', 'wood', 'coal']
      .filter((id) => game?.content.items.has(id));
    const minputs = [...new Set([...extra, ...(game ? stockFor(game, machineIngs) : [])])];
    const [c1, c2, c3] = chests(minputs, 3);
    m.object('furn.chest', 2, 13, { items: c1 as unknown as Json });
    m.object('furn.chest', 2, 21, { items: c2 as unknown as Json });
    m.object('furn.chest', 2, 26, { items: c3 as unknown as Json });

    // Ripe flowers for the bee hive (crop objects; the farming system owns their behaviour).
    const hive = at.get('machine.bee_hive');
    if (hive) {
      for (let i = -1; i <= 1; i++) m.object('crop', hive.x + i, hive.y + 2, { crop: 'poppy', days: 30, planted: 0 });
    }

    m.spot('default', 22, 11, 'up');
    m.spot('tea_row', 12, 15, 'up');
    m.spot('states', 14, 19, 'up');
    m.spot('artisan_row', 18, 24, 'up');
    m.light(39, 6, { radius: 40, color: [1, 0.6, 0.3], flicker: 0.4 });
  },
} satisfies MapDef;
