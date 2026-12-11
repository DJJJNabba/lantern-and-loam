/**
 * Balance simulator — the balance changelog as data. Every number the balance pass changed in src/content, with the
 * value before and after and why. `applyBaseline(D)` writes the OLD values back into a loaded Data (in memory only)
 * so `run.ts --baseline` can replay the "before" curves; docs/design/balance.md's changelog table mirrors this list.
 * Owner: balance. (Mutates shared content objects: run the baseline in its own process.)
 */
import type { Data } from './data';

export interface Change {
  file: string;
  field: string;
  old: number | string;
  new: number | string;
  why: string;
  /** Write a value (old or new) into the loaded data. */
  set(D: Data, v: number | string): void;
}

type M = Record<string, unknown> & { aiProps?: Record<string, unknown> };
const mon = (D: Data, id: string) => D.monsters.find((m) => m.id === id) as unknown as M;
const animal = (D: Data, id: string) => D.animals.find((a) => a.id === id) as unknown as Record<string, unknown>;
const biomeGen = (D: Data, id: string) => (D.biomes.find((b) => b.id === id)!.gen ?? {}) as Record<string, unknown>;
const node = (D: Data, id: string) => D.nodes.find((n) => n.id === id)!;
const fish = (D: Data, id: string) => D.fish.find((f) => f.id === id) as unknown as Record<string, unknown>;
const entry = (D: Data, shop: string, item: string) => D.shops.find((s) => s.id === shop)!.stock.find((e) => e.item === item) as unknown as Record<string, unknown>;

const DEPTH_WHY = 'Depths: floors 31–60 cost 35–60% health for an attentive player with the expected gear (band 10–25%); late bosses 86–100%';
const dmg = (id: string, o: number, n: number, why = DEPTH_WHY): Change => ({
  file: id.match(/fogwright|kilnback|dream/) ? 'src/content/monsters/depths_bosses.ts' : 'src/content/monsters/depths_lower.ts',
  field: `${id}.damage`, old: o, new: n, why, set: (D, v) => { mon(D, id).damage = v; },
});
const cd = (id: string, o: number, n: number): Change => ({
  file: 'src/content/monsters/depths_lower.ts', field: `${id}.aiProps.cooldown`, old: o, new: n,
  why: 'attacks every ~1 s left no window to answer the telegraph; floor raised to 1.4 s', set: (D, v) => { mon(D, id).aiProps!.cooldown = v; },
});
const gen = (id: string, o: number, n: number): Change => ({
  file: 'src/content/biomes/depths.ts', field: `${id}.gen.monsters`, old: o, new: n,
  why: 'base monster count (+1 per two floors is the system rule): the 6th–8th floor of each lower biome had 8–9 fights', set: (D, v) => { biomeGen(D, id).monsters = v; },
});
const vein = (id: string): Change => ({
  file: 'src/content/nodes/depths.ts', field: `${id}.drops[0].qty`, old: '[2, 4]', new: '[2, 3]',
  why: 'a spring visit sold for ~2× depths.md §8.5 (250–450); the doc\'s own first lever. 25 copper ore still comes from one 5-floor visit',
  set: (D, v) => { (node(D, id).drops[0] as { qty?: unknown }).qty = v === '[2, 4]' ? [2, 4] : [2, 3]; },
});
const ANIMAL_WHY = 'payback (product − feed, real affection ramp) was 23–50 days; target 10–20';
const price = (id: string, o: number, n: number): Change => ({ file: 'src/content/animals/livestock.ts', field: `${id}.price`, old: o, new: n, why: ANIMAL_WHY, set: (D, v) => { animal(D, id).price = v; } });
const shop = (shopId: string, item: string, o: number | string, n: number, why: string, file = 'src/content/shops/outskirts.ts'): Change => ({
  file, field: `${shopId} → ${item}.price`, old: o, new: n, why,
  set: (D, v) => { const e = entry(D, shopId, item); if (v === 'default') delete e.price; else e.price = v; },
});

export const CHANGES: Change[] = [
  dmg('mist_lurcher', 19, 15), dmg('prism_mite', 14, 12), cd('prism_mite', 1.0, 1.4), dmg('glasswing', 17, 14), dmg('seam_eel', 21, 16), cd('seam_eel', 1.0, 1.4),
  dmg('ember_beetle', 24, 20), dmg('ash_puff', 20, 17), dmg('slag_spitter', 22, 19), dmg('kindling_wyrm', 26, 20), cd('kindling_wyrm', 1.2, 1.4),
  dmg('hollow_stag', 32, 25), dmg('lullmoth', 26, 22), dmg('vein_knot', 28, 24), dmg('pale_leveret', 30, 23), cd('pale_leveret', 1.1, 1.4),
  dmg('fogwright', 23, 19), dmg('old_kilnback', 28, 23), dmg('delving_dream', 34, 28),
  gen('lantern_vaults', 5, 4), gen('mistglass_seams', 5, 4), gen('ember_roots', 6, 4), gen('sleeping_deep', 6, 4),
  vein('depths.vein_copper'), vein('depths.vein_iron'), vein('depths.vein_silver'), vein('depths.vein_gold'),
  price('duck', 1100, 620), price('angora_rabbit', 4000, 1300),
  { file: 'src/content/animals/livestock.ts', field: 'angora_rabbit.productDays', old: 4, new: 3, why: `${ANIMAL_WHY}; a 1,300 rabbit shorn every 4 days still took 24 days`, set: (D, v) => { animal(D, 'angora_rabbit').productDays = v; } },
  price('goat', 3000, 1050), price('bee_colony', 600, 380), price('silk_moth', 1200, 520), price('koi', 900, 480),
  shop('pasture', 'milk', 'default', 350, 'sold at 180 (2/day) and pressed into cheese worth up to 345 (Crocksmith + Night Market): bounded money loop'),
  shop('pasture', 'goat_milk', 'default', 500, 'sold at 280 (2/day) and pressed into goat cheese worth up to 495'),
  shop('inn', 'rice_wine', 'default', 460, 'sold at 340, turned into rice vinegar worth up to 450'),
  shop('festival_harvest_table', 'rice_wine', 'default', 460, 'same loop at the Harvest Table stall', 'src/content/shops/festivals.ts'),
  shop('fen_cart', 'chestnut_honey', 380, 400, 'sold at 380, casked into hill mead worth up to 390'),
  shop('fen_cart', 'dried_fruit', 420, 800, 'carries `fruit`, so it casks into a 520-chime wine (780 with perks); 3/week loop'),
  shop('fen_cart', 'ginger', 150, 230, 'pickled ginger fetches 225 with perks'),
  {
    file: 'src/content/crops/_data/rows-summer.ts', field: 'soybean.sell', old: 15, new: 18,
    why: '2.0 g/tile/day raw, below every staple (band 2.5–6); miso keeps its ×2.4 from 4 beans',
    set: (D, v) => { D.items.get('soybean')!.price = Number(v); const s = D.items.get('soybean_seeds')!; s.price = Math.max(1, Math.min(15, Math.floor(Number(v) * 0.4))); },
  },
  ...([
    ['frostcrown', 92, 54], ['old_petalback', 85, 59], ['lanternfall_king', 90, 62], ['deepmother', 98, 96],
    ['lanternfin_char', 40, 34], ['snowmelt_smelt', 40, 34], ['lampmoss_loach', 38, 34], ['reedmouth_pike', 58, 48], ['veilfin', 60, 54],
    ['hoarfrost_char', 62, 50], ['thunderhead_eel', 68, 62], ['mistglass_minnow', 72, 50], ['lampjaw', 74, 68],
  ] as const).map(([id, o, n]): Change => ({
    file: 'src/content/fish/_roster.ts', field: `${id}.difficulty`, old: o, new: n,
    why: 'refit to the tension TUNING of this wave (qa-depths: band/snap/strain now scale with difficulty, skill barely does): '
      + 'an attentive angler must land it ≥ 50 % at its min skill (legends ≥ 33 %), a casual one ≥ 60 % for early fish',
    set: (D, v) => { fish(D, id).difficulty = v; },
  })),
  { file: 'src/content/fish/_roster.ts', field: 'veilfin.minSkill', old: 3, new: 2, why: 'Stream `stand_like_sill` (2 of 4, paced autumn) slipped to Y2 for a farmer who fishes on rain days', set: (D, v) => { fish(D, 'veilfin').minSkill = v; } },
];

/** Write the pre-balance values into `D` (in memory). */
export function applyBaseline(D: Data): void { for (const c of CHANGES) c.set(D, c.old); }

/**
 * The balance pass's rule-level proposals that other owners' tests used to pin (crafting.test.ts / day.test.ts pinned
 * the pickle/preserve formulas, ranching.test.ts:93 the hen and cow prices). The final wave made those tests read
 * content and APPLIED them (see FINAL_WAVE); kept so `run.ts --proposed` still replays the old proposal on old data.
 */
export const PROPOSED: Change[] = [];
export function applyProposed(D: Data): void { for (const c of PROPOSED) c.set(D, c.new); }

// ── final wave (fix-economy) ─────────────────────────────────────────────────────────────────────────────────────
const item = (D: Data, id: string) => D.items.get(id)! as unknown as Record<string, unknown> & { flavored?: { mult: number; add: number }; tags?: string[] };
const procOf = (D: Data, machine: string, out: string) => D.machines.find((m) => m.id === machine)!.processes.find((p) => p.output.id === out)!;
const W = {
  artisan: 'artisan layer ~3× the strong curve (orchestrator B): pickles/preserves were 2-day machines at ×2.06–3.5, oil a 12-hour ×2.6–3',
  animal: ANIMAL_WHY,
  summer: 'summer was the weakest season (qa/year Y-11; orchestrator D): a summer paddy showcase and a paddy bonus',
};
const minutes = (machine: string, out: string, o: number, n: number, why = W.artisan): Change => ({
  file: 'src/content/machines/_data/artisan.ts', field: `${machine.replace('machine.', '')} → ${out}.minutes`, old: o, new: n, why,
  set: (D, v) => { procOf(D, machine, out).minutes = Number(v); },
});
const flavAdd = (id: string, o: number, n: number): Change => ({
  file: 'src/content/items/farm_artisan.ts', field: `${id}.flavored.add`, old: o, new: n, why: W.artisan,
  set: (D, v) => { item(D, id).flavored!.add = Number(v); },
});
const itemPrice = (file: string, id: string, o: number, n: number, why: string): Change => ({
  file, field: `${id}.price`, old: o, new: n, why, set: (D, v) => { item(D, id).price = Number(v); },
});

/** Every number the final wave changed (structural changes — the Loam sets, Posy's rooted cutting — are in balance.md). */
export const FINAL_WAVE: Change[] = [
  flavAdd('pickles', 30, 10), flavAdd('preserves', 40, 15),
  {
    file: 'src/content/items/farm_artisan.ts', field: 'pickles.flavored.mult', old: 2, new: 1.75,
    why: `${W.artisan}; pickles were half of all artisan value. ×1.75+10 keeps cheap vegetables at ×2.0–2.2 and trims the expensive ones (squash ×1.78)`,
    set: (D, v) => { item(D, 'pickles').flavored!.mult = Number(v); },
  },
  minutes('machine.pickling_crock', 'pickles', 2 * 1440, 4 * 1440), minutes('machine.pickling_crock', 'ember_kraut', 3 * 1440, 5 * 1440),
  minutes('machine.preserves_pot', 'preserves', 2 * 1440, 3 * 1440),
  minutes('machine.fermenting_cask', 'fruit_wine', 6 * 1440, 7 * 1440),
  minutes('machine.drying_rack', 'dried_fruit', 1440, 2 * 1440), minutes('machine.drying_rack', 'dried_herb', 720, 1440),
  ...(['cheese', 'goat_cheese'] as const).map((out) => ({
    file: 'src/content/machines/_data/artisan.ts', field: `cheese_press → ${out}.minutes (both)`, old: 2 * 1440, new: 3 * 1440,
    why: `${W.artisan}; milk → cheese ×2.56 (cream-top ×3.07) on a 2-day press, above the day-machine band`,
    set: (D: Data, v: number | string) => { for (const p of D.machines.find((m) => m.id === 'machine.cheese_press')!.processes) if (p.output.id === out) p.minutes = Number(v); },
  })),
  minutes('machine.oil_press', 'sesame_oil', 720, 1440), minutes('machine.oil_press', 'perilla_oil', 720, 1440),
  itemPrice('src/content/items/farm_artisan.ts', 'sesame_oil', 230, 190, `${W.artisan}; 3 sesame (90) → ×2.1`),
  itemPrice('src/content/items/farm_artisan.ts', 'perilla_oil', 190, 140, `${W.artisan}; 4 perilla (64) → ×2.2`),
  {
    file: 'src/content/items/farm_artisan.ts', field: 'dried_fruit.tags', old: 'fruit,dried,sweet', new: 'dried,sweet',
    why: 'dried fruit carried `fruit`: it could be casked, preserved, vinegared and dried again (balance.md §7.2 #4)',
    set: (D, v) => { item(D, 'dried_fruit').tags = ['artisan', ...String(v).split(',')]; },
  },
  shop('fen_cart', 'dried_fruit', 800, 420, 'the cask loop is gone with the `fruit` tag: back to its original price'),
  { ...price('hen', 800, 620), why: `${ANIMAL_WHY} (hen 23 days); ranching.test.ts now reads the price from content` },
  { ...price('shaggy_cow', 2200, 1300), why: `${ANIMAL_WHY} (cow 27 days); same` },
  {
    file: 'src/content/crops/_data/rows-summer.ts', field: 'lotus stages · seed · sell', old: '16 · 100 · 280', new: '13 · 160 · 340', why: W.summer,
    set: (D, v) => {
      const [g, seed, sell] = String(v).split(' · ').map(Number) as [number, number, number];
      D.crops.get('lotus')!.stages = g === 13 ? [3, 3, 4, 3] : [4, 4, 4, 4];
      item(D, 'lotus_seeds').buyPrice = seed; item(D, 'lotus_root').price = sell;
    },
  },
  itemPrice('src/content/crops/_data/rows-summer.ts', 'sticky_rice', 32, 40, `${W.summer} (Pearl Rice 4.0 g/tile/day; the summer paddies sat at the band floor)`),
  itemPrice('src/content/crops/_data/rows-summer.ts', 'eggplant', 38, 44, `${W.summer}: Dusk Eggplant 5.0 g/tile/day, the weakest summer regrower`),
  itemPrice('src/content/crops/_data/rows-summer.ts', 'bottle_gourd', 55, 62, `${W.summer}`),
  {
    file: 'src/content/recipes/crafting_farm.ts', field: 'rolling_table.inputs', old: '30 wood + 1 hardwood', new: '30 wood + 5 fiber',
    why: 'the tea chain opens in spring week 2–3 now (orchestrator D); hardwood needs a copper axe or Ilka 2 hearts',
    set: (D, v) => { const r = D.recipes.find((x) => x.id === 'rolling_table')!; r.inputs = String(v).includes('hardwood') ? [{ id: 'wood', qty: 30 }, { id: 'hardwood', qty: 1 }] : [{ id: 'wood', qty: 30 }, { id: 'fiber', qty: 5 }]; },
  },
];
/** Write the pre-final-wave values back (in memory): `run.ts --pre-final`. */
export function applyPreFinal(D: Data): void { for (const c of FINAL_WAVE) c.set(D, c.old); }
