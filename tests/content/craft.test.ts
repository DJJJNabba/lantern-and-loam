/**
 * Recipes, shops and skills (owner: craftdata). Run: npx vitest run tests/content/craft.test.ts
 * Loads every item file so references into other agents' data are checked against the real registry.
 */
import { describe, expect, it } from 'vitest';
import type { ItemDef, ObjectDef, RecipeDef, ShopDef, SkillDef } from '@/core/schema';
import cooking from '@/content/recipes/cooking';
import brewing from '@/content/recipes/brewing';
import craftFarm from '@/content/recipes/crafting_farm';
import craftHome from '@/content/recipes/crafting_home';
import craftSupplies from '@/content/recipes/crafting_supplies';
import village from '@/content/shops/village';
import outskirts from '@/content/shops/outskirts';
import festivals from '@/content/shops/festivals';
import skills from '@/content/skills/skills';
import craftObjects from '@/content/objects/craft_placeables';
import { RECIPE_CARD_PRICE } from '@/content/shops/_recipe_cards';
import { FORGE_COMMISSIONS } from '@/content/shops/_forge';
import { DISH_ROWS } from '@/content/recipes/_data/kitchen';
import { BREW_ROWS } from '@/content/recipes/_data/teapot';

const itemMods = import.meta.glob<{ default: ItemDef[] | ItemDef }>('/src/content/items/*.ts', { eager: true });
const objectMods = import.meta.glob<{ default: ObjectDef[] | ObjectDef }>('/src/content/objects/*.ts', { eager: true });
const flat = <T>(m: Record<string, { default: T[] | T }>): T[] =>
  Object.entries(m).filter(([p]) => !p.split('/').pop()!.startsWith('_')).flatMap(([, v]) => ([] as T[]).concat(v.default));

const ITEMS = flat(itemMods);
const items = new Map(ITEMS.map((i) => [i.id, i]));
const objects = new Set(flat(objectMods).map((o) => o.id));
const tags = new Set(ITEMS.flatMap((i) => i.tags ?? []));
const RECIPES: RecipeDef[] = [...cooking, ...brewing, ...craftFarm, ...craftHome, ...craftSupplies];
const SHOPS: ShopDef[] = [...village, ...outskirts, ...festivals];
const SKILLS = skills as SkillDef[];
const SKILL_IDS = new Set(SKILLS.map((s) => s.id));
const NPCS = new Set(Object.keys(import.meta.glob('/src/content/npcs/[a-z]*.ts')).map((p) => p.split('/').pop()!.replace('.ts', '')));
const STATIONS = new Set(['workbench', 'kitchen', 'tea_table', 'campfire']);
/** Every BuffSpec.stat key documented in docs/design/crafting.md §7 (the buff catalogue). */
const BUFF_STATS = new Set(['speed', 'luck', 'farming', 'foraging', 'fishing', 'mining', 'teacraft', 'attack', 'defense', 'crit',
  'maxEnergy', 'maxHealth', 'magnet', 'warmth', 'focus', 'calm', 'regen', 'glow', 'mistsight']);
/** Items that are deliberately not crafted or sold: gifts, chest/boss drops and forge commissions. */
const NOT_SOLD_OR_CRAFTED = new Set<string>();

const MY_ITEM_FILES = ['food_ingredients', 'food_dishes', 'food_brews', 'craft_equipment', 'craft_gear', 'craft_goods'];
const myItems = Object.entries(itemMods).filter(([p]) => MY_ITEM_FILES.some((f) => p.endsWith(`/${f}.ts`)))
  .flatMap(([, v]) => ([] as ItemDef[]).concat(v.default));

describe('recipes', () => {
  it('have unique ids', () => {
    const seen = new Set<string>();
    expect(RECIPES.map((r) => r.id).filter((id) => (seen.has(id) ? true : (seen.add(id), false)))).toEqual([]);
  });

  it('every input and output resolves to an existing item or tag', () => {
    const bad: string[] = [];
    for (const r of RECIPES) {
      if (!items.has(r.output.id)) bad.push(`${r.id}: output ${r.output.id}`);
      for (const i of r.inputs) {
        if (i.id && !items.has(i.id)) bad.push(`${r.id}: input ${i.id}`);
        if (i.tag && !tags.has(i.tag)) bad.push(`${r.id}: input tag ${i.tag}`);
        if (!(i.qty > 0)) bad.push(`${r.id}: qty ${i.qty}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('use known stations, skills, villagers and kinds', () => {
    const bad: string[] = [];
    for (const r of RECIPES) {
      if (r.station && !STATIONS.has(r.station)) bad.push(`${r.id}: station ${r.station}`);
      if (r.kind === 'cook' && !['kitchen', 'campfire'].includes(r.station ?? '')) bad.push(`${r.id}: cook needs kitchen/campfire`);
      if (r.kind === 'brew' && r.station !== 'tea_table') bad.push(`${r.id}: brew needs tea_table`);
      const u = r.unlock;
      if (!u || Object.keys(u).length === 0) bad.push(`${r.id}: no unlock`);
      if (u?.skill && (!SKILL_IDS.has(u.skill.id) || u.skill.level < 1 || u.skill.level > 10)) bad.push(`${r.id}: skill ${JSON.stringify(u.skill)}`);
      if (u?.hearts && (!NPCS.has(u.hearts.npc) || u.hearts.min < 1 || u.hearts.min > 10)) bad.push(`${r.id}: hearts ${JSON.stringify(u.hearts)}`);
      if (u?.shop && !SHOPS.some((s) => s.id === u.shop)) bad.push(`${r.id}: shop ${u.shop}`);
      if (u?.shop && !(RECIPE_CARD_PRICE[r.id] > 0)) bad.push(`${r.id}: recipe card has no price`);
    }
    expect(bad).toEqual([]);
  });

  it('every craftable-category item has a recipe or a shop source', () => {
    const made = new Set(RECIPES.map((r) => r.output.id));
    const sold = new Set(SHOPS.flatMap((s) => s.stock.map((e) => e.item)));
    const orphans = ITEMS.filter((i) => i.category === 'craftable' && !made.has(i.id) && !sold.has(i.id) && !NOT_SOLD_OR_CRAFTED.has(i.id));
    expect(orphans.map((i) => i.id)).toEqual([]);
  });

  it('every placeable lantern, fence, gate and path has a recipe', () => {
    const made = new Set(RECIPES.map((r) => r.output.id));
    const want = ITEMS.filter((i) => /^(lantern_|fence_|gate_|path_)/.test(i.id) && i.places);
    expect(want.filter((i) => !made.has(i.id)).map((i) => i.id)).toEqual([]);
  });

  it('there are at least 60 dishes, a speciality for each of the eight festivals, and a brew for every finished tea', () => {
    expect(DISH_ROWS.length).toBeGreaterThanOrEqual(60);
    const fests = ['first_flush', 'mistblossom_viewing', 'paddy_splash', 'firefly_vigil', 'harvest_table', 'lanternfall', 'steam_snow_fair', 'long_night_kindling'];
    for (const f of fests) expect(DISH_ROWS.some((d) => d.tags.includes(`festival.${f}`)), f).toBe(true);
    const teas = ITEMS.filter((i) => i.tags?.includes('tea') && i.category === 'tea').map((i) => i.id);
    const brewed = new Set(BREW_ROWS.flatMap((b) => b.in.map(([id]) => id)));
    expect(teas.filter((t) => !brewed.has(t))).toEqual([]);
  });

  it('cooking never pays less than the ingredients (id inputs; tags at their cheapest item)', () => {
    const cheapest = (tag: string) => Math.min(...ITEMS.filter((i) => i.tags?.includes(tag) && i.price > 0).map((i) => i.price));
    const bad: string[] = [];
    for (const r of RECIPES.filter((x) => x.kind !== 'craft')) {
      const out = items.get(r.output.id)!;
      const inV = r.inputs.reduce((a, i) => a + (i.id ? items.get(i.id)!.price : cheapest(i.tag!)) * i.qty, 0);
      const outV = out.price * (r.output.qty ?? 1);
      if (outV < inV) bad.push(`${r.id}: ${inV} in → ${outV} out`);
    }
    expect(bad).toEqual([]);
  });
});

describe('items owned by craftdata', () => {
  it('do not redefine anyone else\'s ids', () => {
    const counts = new Map<string, number>();
    for (const i of ITEMS) counts.set(i.id, (counts.get(i.id) ?? 0) + 1);
    expect(myItems.filter((i) => counts.get(i.id)! > 1).map((i) => i.id)).toEqual([]);
  });

  it('have a one-sentence description, and edible ones use catalogued buff stats', () => {
    const bad: string[] = [];
    for (const i of myItems) {
      const d = i.description.trim();
      if (!d.endsWith('.') || d.slice(0, -1).match(/[.!?]\s+[A-Z]/)) bad.push(`${i.id}: "${d}"`);
      for (const b of i.edible?.buffs ?? []) if (!BUFF_STATS.has(b.stat)) bad.push(`${i.id}: buff stat ${b.stat}`);
      for (const k of Object.keys(i.gear?.stats ?? {})) if (!BUFF_STATS.has(k)) bad.push(`${i.id}: gear stat ${k}`);
      if (i.places && !objects.has(i.places)) bad.push(`${i.id}: places ${i.places}`);
    }
    expect(bad).toEqual([]);
  });

  it('every buff stat used by any item is in the catalogue', () => {
    const used = new Set(ITEMS.flatMap((i) => (i.edible?.buffs ?? []).map((b) => b.stat)));
    expect([...used].filter((s) => !BUFF_STATS.has(s))).toEqual([]);
  });

  it('the fish trap object exists with the fish_trap behaviour', () => {
    expect(craftObjects.find((o) => o.id === 'craft.fish_trap')?.behavior).toBe('fish_trap');
    expect(items.get('tapper')?.places).toBe('tapper.wood');
    expect(items.get('brass_tapper')?.places).toBe('tapper.brass');
  });
});

describe('shops', () => {
  it('every stock entry resolves and sells at or above the item\'s ship price', () => {
    const bad: string[] = [];
    for (const s of SHOPS) {
      for (const e of s.stock) {
        const it = items.get(e.item);
        if (!it) { bad.push(`${s.id}: unknown ${e.item}`); continue; }
        const buy = e.price ?? it.buyPrice ?? it.price * 2;
        if (buy < it.price) bad.push(`${s.id}: ${e.item} sold for ${buy} < ship ${it.price}`);
        if (e.stock !== undefined && !(e.stock > 0)) bad.push(`${s.id}: ${e.item} stock ${e.stock}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('forge commissions name existing items and materials', () => {
    const bad = FORGE_COMMISSIONS.flatMap((c) => [c.item, ...c.materials.map((m) => m.id)]).filter((id) => !items.has(id));
    expect(bad).toEqual([]);
  });

  it('cover every shop in the brief with sane hours, keepers and buy selectors', () => {
    const want = ['pantry', 'forge', 'carpentry', 'teahouse', 'fishmonger', 'apothecary', 'pasture', 'lodge', 'inn', 'fen_cart', 'night_market', 'noodles',
      ...['first_flush', 'mistblossom_viewing', 'paddy_splash', 'firefly_vigil', 'harvest_table', 'lanternfall', 'steam_snow_fair', 'long_night_kindling'].map((f) => `festival_${f}`)];
    expect(SHOPS.map((s) => s.id).sort()).toEqual(want.sort());
    const bad: string[] = [];
    for (const s of SHOPS) {
      if (s.hours && !(s.hours[0] < s.hours[1] && s.hours[1] <= 26 * 60)) bad.push(`${s.id}: hours ${s.hours}`);
      if (s.keeper && !NPCS.has(s.keeper)) bad.push(`${s.id}: keeper ${s.keeper}`);
      if ((s.closed ?? []).some((d) => d < 0 || d > 6)) bad.push(`${s.id}: closed ${s.closed}`);
      if (!s.greet?.length) bad.push(`${s.id}: no greeting`);
      for (const m of s.buys?.match ?? []) if (m.startsWith('tag:') && !tags.has(m.slice(4))) bad.push(`${s.id}: buys ${m}`);
      const ids = s.stock.map((e) => `${e.item}|${JSON.stringify(e.when ?? null)}`);
      if (new Set(ids).size !== ids.length) bad.push(`${s.id}: duplicate stock entries`);
    }
    expect(bad).toEqual([]);
  });
});

describe('skills', () => {
  it('six skills cover levels 1–10 with perk choices at 5 and 10', () => {
    expect(SKILLS.map((s) => s.id).sort()).toEqual(['combat', 'delving', 'farming', 'fishing', 'foraging', 'teacraft']);
    for (const s of SKILLS) {
      expect(s.xp).toHaveLength(10);
      for (let i = 1; i < 10; i++) expect(s.xp[i], s.id).toBeGreaterThan(s.xp[i - 1]);
      const levels = new Set(s.levels.map((l) => l.level));
      for (let l = 1; l <= 10; l++) expect(levels.has(l), `${s.id} level ${l}`).toBe(true);
      for (const lv of [5, 10]) {
        expect(s.levels.filter((l) => l.level === lv).map((l) => l.perk).sort(), `${s.id} ${lv}`).toEqual([`${s.id}.${lv}a`, `${s.id}.${lv}b`]);
      }
      for (const l of s.levels) expect(l.text.length, `${s.id} ${l.level} text`).toBeGreaterThan(0);
    }
  });

  it('level recipe lists match the recipes\' skill unlocks exactly', () => {
    const listed = new Set(SKILLS.flatMap((s) => s.levels.flatMap((l) => (l.recipes ?? []).map((r) => `${s.id}:${l.level}:${r}`))));
    const want = new Set(RECIPES.filter((r) => r.unlock?.skill).map((r) => `${r.unlock!.skill!.id}:${r.unlock!.skill!.level}:${r.id}`));
    expect([...want].filter((x) => !listed.has(x))).toEqual([]);
    expect([...listed].filter((x) => !want.has(x))).toEqual([]);
  });
});
