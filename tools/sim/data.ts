/**
 * Balance simulator — data layer. Loads the REAL content (same discovery rules as the game, via the validator's
 * headless loader) plus the underscore tuning tables, and offers small lookup helpers used by every model.
 * Owner: balance. Run any model with `npx vite-node tools/sim/run.ts`.
 */
import type {
  AnimalDef, BuildingDef, CropDef, FishDef, ForageDef, ItemDef, MachineDef, MonsterDef, NodeDef, QuestDef,
  RecipeDef, RiteDef, ShopDef, SkillDef, TreeDef, BiomeDef, MailDef, FestivalDef, Condition,
} from '@/core/schema';
import { QUALITY_PRICE_MULT, type Season } from '@/core/types';
import { loadContentDefs } from '../validate/load';
import { TRAP_TABLE, JUNK_TABLE } from '@/content/fish/_tables';
import { CHEST_TABLES } from '@/content/biomes/_loot';
import { GEODE_TABLES, SMELTING } from '@/content/items/depths_minerals';
import { TOOL_UPGRADES } from '@/content/items/tools';
import { RECIPE_CARD_PRICE } from '@/content/shops/_recipe_cards';
import { WEATHER_TABLES } from '@/engine/atmosphere/weather-table';

export const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter'];
export const DAYS = 28;
export const YEAR = 112;
/** Day index 0..111 of year one → season / day-of-season (1..28) / weekday (0 = Mon). */
export const seasonOf = (d: number): Season => SEASONS[Math.floor(d / DAYS) % 4]!;
export const dayOfSeason = (d: number): number => (d % DAYS) + 1;
export const weekday = (d: number): number => d % 7;
export const dateLabel = (d: number): string => d >= YEAR ? `Y2 ${seasonOf(d).slice(0, 2)} ${dayOfSeason(d)}` : `${seasonOf(d).slice(0, 2)} ${dayOfSeason(d)}`;
export const seasonStart = (s: Season): number => SEASONS.indexOf(s) * DAYS;

export interface NpcLite { id: string; name: string; birthday?: { season: Season; day: number }; gifts?: { love?: string[]; like?: string[]; dislike?: string[]; hate?: string[] } }
export interface MapLite { id: string; region?: string }

export interface Data {
  items: Map<string, ItemDef>;
  crops: Map<string, CropDef>;
  cropBySeed: Map<string, CropDef>;
  cropByProduce: Map<string, CropDef[]>;
  machines: MachineDef[];
  recipes: RecipeDef[];
  shops: ShopDef[];
  fish: FishDef[];
  forage: ForageDef[];
  nodes: NodeDef[];
  trees: TreeDef[];
  monsters: MonsterDef[];
  biomes: BiomeDef[];
  animals: AnimalDef[];
  buildings: BuildingDef[];
  skills: SkillDef[];
  rites: RiteDef[];
  quests: QuestDef[];
  mail: MailDef[];
  festivals: FestivalDef[];
  npcs: NpcLite[];
  maps: MapLite[];
  /** tag → item ids carrying it. */
  tagIndex: Map<string, string[]>;
  trap: typeof TRAP_TABLE; junk: typeof JUNK_TABLE; chests: typeof CHEST_TABLES; geodes: typeof GEODE_TABLES;
  smelting: typeof SMELTING; toolUpgrades: typeof TOOL_UPGRADES; recipeCardPrice: typeof RECIPE_CARD_PRICE;
  weather: typeof WEATHER_TABLES;
}

let cached: Data | null = null;

export async function loadData(fresh = false): Promise<Data> {
  if (cached && !fresh) return cached;
  const warn = console.warn; console.warn = () => {};
  let content: Awaited<ReturnType<typeof loadContentDefs>>['content'];
  try { ({ content } = await loadContentDefs()); } finally { console.warn = warn; }
  const C = content as unknown as Record<string, { all(): unknown[] }> & { registry(n: string): { all(): unknown[] } };
  const all = <T>(n: string): T[] => ((C[n] ?? C.registry(n)).all() as T[]);
  const items = new Map(all<ItemDef>('items').map((i) => [i.id, i]));
  const crops = new Map(all<CropDef>('crops').map((c) => [c.id, c]));
  const cropByProduce = new Map<string, CropDef[]>();
  for (const c of crops.values()) (cropByProduce.get(c.produce) ?? cropByProduce.set(c.produce, []).get(c.produce)!).push(c);
  const tagIndex = new Map<string, string[]>();
  for (const it of items.values()) for (const t of it.tags ?? []) (tagIndex.get(t) ?? tagIndex.set(t, []).get(t)!).push(it.id);
  cached = {
    items, crops, cropBySeed: new Map([...crops.values()].map((c) => [c.seed, c])), cropByProduce,
    machines: all('machines'), recipes: all('recipes'), shops: all('shops'), fish: all('fish'), forage: all('forage'),
    nodes: all('nodes'), trees: all('trees'), monsters: all('monsters'), biomes: all('biomes'), animals: all('animals'),
    buildings: all('buildings'), skills: all('skills'), rites: all('rites'), quests: all('quests'), mail: all('mail'),
    festivals: all('festivals'), npcs: all('npcs'), maps: all<MapLite>('maps').map((m) => ({ id: m.id, region: m.region })),
    tagIndex, trap: TRAP_TABLE, junk: JUNK_TABLE, chests: CHEST_TABLES, geodes: GEODE_TABLES, smelting: SMELTING,
    toolUpgrades: TOOL_UPGRADES, recipeCardPrice: RECIPE_CARD_PRICE, weather: WEATHER_TABLES,
  };
  return cached;
}

// ── value helpers ────────────────────────────────────────────────────────────────────────────────────────────────

export const price = (D: Data, id: string): number => D.items.get(id)?.price ?? 0;
/** Ship value of one unit (flavoured goods use the source item; quality multiplies). Mirrors systems/day/value.ts. */
export function unitValue(D: Data, id: string, quality = 0, of?: string): number {
  const def = D.items.get(id); if (!def) return 0;
  let base = def.price;
  if (def.flavored && of) { const src = D.items.get(of); if (src) base = Math.round(src.price * def.flavored.mult + def.flavored.add); }
  const q = def.quality ? QUALITY_PRICE_MULT[quality] ?? 1 : 1;
  return Math.floor(base * q);
}
/** Default shop price of an entry. */
export const shopPrice = (D: Data, e: { item: string; price?: number }): number => {
  const it = D.items.get(e.item); return e.price ?? it?.buyPrice ?? (it ? it.price * 2 : 0);
};
/** Items matching an ingredient (id or tag). */
export const matching = (D: Data, ing: { id?: string; tag?: string }): string[] =>
  ing.id ? [ing.id] : ing.tag ? (D.tagIndex.get(ing.tag) ?? []) : [];
/** Cheapest / median plain value of the items an ingredient accepts (dishes excluded from tag picks). */
export function ingredientValue(D: Data, ing: { id?: string; tag?: string; qty: number }, how: 'min' | 'median' = 'min'): number {
  const ids = matching(D, ing).filter((i) => !D.items.get(i)?.tags?.includes('dish'));
  const vs = ids.map((i) => price(D, i)).filter((v) => v > 0).sort((a, b) => a - b);
  if (!vs.length) return 0;
  const v = how === 'min' ? vs[0]! : vs[Math.floor(vs.length / 2)]!;
  return v * ing.qty;
}

// ── conditions (static evaluation against a model state) ─────────────────────────────────────────────────────────

/** What the model knows about the world on a given day (for shop `when`, recipe unlocks, rites gates). */
export interface WorldState {
  day: number;            // 0..(YEAR*2)
  year: number;
  flags: Set<string>;
  hearts: (npc: string) => number;
  skill: (id: string) => number;
  deepest: number;
  quests: Set<string>;
}

/** Static test of a Condition: `chance` counts as true (rotations), weather/time as true (some day it holds). */
export function testCond(c: Condition | undefined, w: WorldState, opts: { weekdayStrict?: boolean } = {}): boolean {
  if (!c) return true;
  const s = seasonOf(w.day);
  if (c.season && !(Array.isArray(c.season) ? c.season : [c.season]).includes(s)) return false;
  if (c.day !== undefined) {
    const d = dayOfSeason(w.day);
    if (Array.isArray(c.day) ? d < c.day[0] || d > c.day[1] : d !== c.day) return false;
  }
  if (c.dayOfWeek !== undefined && opts.weekdayStrict && !(Array.isArray(c.dayOfWeek) ? c.dayOfWeek : [c.dayOfWeek]).includes(weekday(w.day))) return false;
  if (c.year !== undefined && (Array.isArray(c.year) ? w.year < c.year[0] || w.year > c.year[1] : w.year < c.year)) return false;
  if (c.flag && !(Array.isArray(c.flag) ? c.flag : [c.flag]).every((f) => w.flags.has(f))) return false;
  if (c.notFlag && (Array.isArray(c.notFlag) ? c.notFlag : [c.notFlag]).some((f) => w.flags.has(f))) return false;
  if (c.hearts && w.hearts(c.hearts.npc) < (c.hearts.min ?? 0)) return false;
  if (c.skill && w.skill(c.skill.id) < c.skill.min) return false;
  if (c.quest && c.quest.state === 'done' && !w.quests.has(c.quest.id)) return false;
  if (c.custom) {
    const id = c.custom.id; const a = Number(c.custom.args ?? 0);
    if ((id === 'depths.deepest_at_least' || id === 'depths.floor_at_least' || id === 'quests.deepest') && w.deepest < a) return false;
  }
  if (c.all && !c.all.every((x) => testCond(x, w, opts))) return false;
  if (c.any && !c.any.some((x) => testCond(x, w, opts))) return false;
  if (c.not && testCond(c.not, w, opts) && !c.not.chance && !c.not.weather) return false;
  return true;
}

/** Probability that a weather condition holds on a random day of a season (for forage/fish expectations). */
export function weatherProb(D: Data, s: Season, ws: string[] | string | undefined): number {
  if (!ws) return 1;
  const list = Array.isArray(ws) ? ws : [ws];
  const t = D.weather[s]; const tot = Object.values(t).reduce((a, b) => a + b, 0);
  return list.reduce((a, w) => a + ((t as Record<string, number>)[w] ?? 0), 0) / tot;
}

export const fmt = (n: number): string => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
export const pct = (x: number): string => `${Math.round(x * 100)}%`;
