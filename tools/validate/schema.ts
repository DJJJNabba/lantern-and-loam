/**
 * Schema sanity: load failures, duplicate ids, empty names/descriptions, negative prices, crop/tree stages,
 * seasons, time windows, weights, birthdays vs festivals, id style, tag typos. Owner: devtools.
 */
import type { CropDef, FishDef, ForageDef, ItemDef, MonsterDef, NodeDef, NpcDef, TreeDef } from '@/core/schema';
import { Collector } from './types';
import type { ItemGraph } from './refs';
import { ITEM_CATEGORIES, SEASONS, WATER_KINDS, docFestivalDays, editDistance, knownTags } from './known';

const SNAKE = /^[a-z][a-z0-9_]*$/;
const DOTTED = /^[a-z][a-z0-9_]*(\.[a-z0-9_]+)*$/;
/** Registries whose ids are dotted lowercase (objects, sprites, sfx, maps 'int.x'); the rest are snake_case. */
const DOTTED_REGISTRIES = new Set(['objects', 'sfx', 'music', 'ambience', 'maps', 'nodes', 'machines']);
const TEXT_FIELDS: Record<string, string[]> = {
  items: ['name', 'description'], crops: ['name'], trees: ['name'], animals: ['name'], machines: ['name'],
  buildings: ['name', 'description'], npcs: ['name', 'role', 'bio'], monsters: ['name'], nodes: ['name'], maps: ['name'],
  biomes: ['name'], quests: ['title', 'description'], shops: ['name'], skills: ['name', 'description'], rites: ['name', 'description', 'boon'],
  festivals: ['name', 'description'], lore: ['title', 'text'], mail: ['subject', 'body'],
};

export function checkSchema(root: Collector, graph: ItemGraph): void {
  const c = root.in('schema');
  const load = root.in('load');
  const { data } = c;
  const { content } = data;

  // ---- load failures and duplicates
  for (const e of data.loadErrors) load.error('load-failed', e.file, e.message);
  for (const e of data.art.errors) load.add(e.id ? 'warning' : 'error', e.id ? 'sprite-bake' : 'art-load-failed', e.file, e.id ? `${e.id}: ${e.message}` : e.message);
  const where = new Map<string, string[]>();
  for (const d of data.defs) (where.get(`${d.registry}:${d.id}`) ?? where.set(`${d.registry}:${d.id}`, []).get(`${d.registry}:${d.id}`)!).push(d.file);
  for (const [k, files] of where) if (files.length > 1) load.error('dup-id', files[0], `duplicate ${k} in ${files.join(', ')}`);
  for (const d of data.art.dupes) load.error('dup-sprite', d.files[0], `duplicate sprite id "${d.id}" in ${d.files.join(', ')} (first wins)`);
  const known = new Set(Object.keys(content).filter((k) => k !== 'registry'));
  for (const f of data.files) if (!known.has(f.registry)) c.info('unknown-registry', f.file, `directory src/content/${f.registry} is not a core registry (loaded into an extra registry)`);
  for (const f of data.files) if (f.count === 0) c.warn('empty-file', f.file, 'content module exports no definitions');

  // ---- id style + required text
  for (const d of data.defs) {
    const w = `${d.registry}:${d.id}`;
    const style = DOTTED_REGISTRIES.has(d.registry) ? DOTTED : d.registry === 'forage' ? /^[a-z][a-z0-9_]*(@[a-z0-9_]+)?$/ : SNAKE;
    if (!style.test(d.id)) c.warn('id-style', w, `id "${d.id}" should be ${style === SNAKE ? 'snake_case' : 'dotted lowercase'}`);
    for (const f of TEXT_FIELDS[d.registry] ?? []) {
      const v = d.def[f];
      if (typeof v !== 'string' || !v.trim()) c.warn('empty-text', w, `${f} is empty or missing`);
    }
  }

  // ---- items
  for (const it of content.items.all() as ItemDef[]) {
    const w = `items:${it.id}`;
    if (!ITEM_CATEGORIES.includes(it.category)) c.error('item-category', w, `unknown category "${it.category}"`);
    if (typeof it.price !== 'number' || it.price < 0 || !Number.isFinite(it.price)) c.error('price', w, `price ${it.price} must be a number ≥ 0`);
    if (it.buyPrice !== undefined && !(it.buyPrice >= 0)) c.error('price', w, `buyPrice ${it.buyPrice} must be ≥ 0`);
    if (it.stack !== undefined && !(Number.isInteger(it.stack) && it.stack >= 1)) c.error('stack', w, `stack ${it.stack} must be an integer ≥ 1`);
    if (it.flavored && !it.flavored.name.includes('{0}')) c.warn('flavored', w, `flavored.name "${it.flavored.name}" has no {0}`);
    if (it.tool && (it.category !== 'tool' || !(it.tool.tier >= 0 && it.tool.tier <= 4))) c.warn('tool', w, `tool spec: category ${it.category}, tier ${it.tool.tier} (expected category 'tool', tier 0..4)`);
    if (it.weapon && it.weapon.damage[0] > it.weapon.damage[1]) c.error('weapon', w, `damage range [${it.weapon.damage}] is inverted`);
    if (it.edible && it.edible.energy < 0 && !(it.tags ?? []).includes('bad')) c.info('edible', w, `edible energy ${it.edible.energy} is negative`);
  }

  // ---- crops & trees
  const seasonList = (v: unknown, w: string, what: string) => {
    if (!Array.isArray(v)) { c.error('seasons', w, `${what} must be an array`); return; }
    for (const s of v) if (!(SEASONS as readonly string[]).includes(s)) c.error('seasons', w, `${what}: unknown season "${s}"`);
    if (new Set(v).size !== v.length) c.warn('seasons', w, `${what} lists a season twice`);
  };
  const stages = (v: unknown, w: string) => {
    if (!Array.isArray(v) || !v.length) { c.error('stages', w, 'stages must be a non-empty array of days'); return; }
    if (v.some((d) => !(Number.isInteger(d) && d >= 1))) c.error('stages', w, `stages [${v}] must be integers ≥ 1`);
  };
  for (const d of content.crops.all() as CropDef[]) {
    const w = `crops:${d.id}`;
    stages(d.stages, w);
    seasonList(d.seasons, w, 'seasons');
    if (Array.isArray(d.seasons) && !d.seasons.length && !(d.tags ?? []).includes('glasshouse_only') && d.kind !== 'bush') c.warn('seasons', w, 'no seasons and not tagged glasshouse_only: it can never grow');
    if (d.regrowDays !== undefined && !(d.regrowDays >= 1)) c.error('regrow', w, `regrowDays ${d.regrowDays} must be ≥ 1`);
    if (d.yield && !(d.yield.min >= 1 && d.yield.min <= d.yield.max)) c.error('yield', w, `yield {min ${d.yield.min}, max ${d.yield.max}} is invalid`);
    if (d.mist !== undefined && !(d.mist >= -1 && d.mist <= 1)) c.error('mist', w, `mist ${d.mist} not in -1..1`);
    if (!(d.xp >= 0)) c.warn('xp', w, `xp ${d.xp}`);
    const days = (d.stages ?? []).reduce((a, b) => a + b, 0);
    if (d.kind === 'field' && d.seasons?.length === 1 && days > 27) c.warn('season-length', w, `${days} days to ripen does not fit one 28-day season`);
  }
  for (const d of content.trees.all() as TreeDef[]) {
    const w = `trees:${d.id}`;
    stages(d.stages, w);
    if (!(d.hp > 0)) c.error('hp', w, `hp ${d.hp} must be > 0`);
    if (d.fruit) seasonList(d.fruit.seasons, w, 'fruit.seasons');
    if (d.tap && !(d.tap.days >= 1)) c.error('tap', w, `tap.days ${d.tap.days} must be ≥ 1`);
  }
  for (const d of content.animals.all()) if (!(d.price >= 0) || !(d.productDays >= 1)) c.error('animal', `animals:${d.id}`, `price ${d.price} / productDays ${d.productDays} invalid`);

  // ---- wilds & depths
  const window = (t: [number, number], w: string, what: string) => {
    if (!Array.isArray(t) || t.length !== 2 || !(t[0] >= 0 && t[1] <= 1560 && t[0] < t[1])) c.error('time-window', w, `${what} [${t}] must be [from, to) within 0..1560`);
  };
  for (const d of content.fish.all() as FishDef[]) {
    const w = `fish:${d.id}`;
    if (d.seasons !== 'all') seasonList(d.seasons, w, 'seasons');
    d.time?.forEach((t, i) => window(t, w, `time[${i}]`));
    for (const wa of d.waters ?? []) if (!WATER_KINDS.includes(wa)) c.error('water-kind', w, `unknown water kind "${wa}"`);
    if (!d.waters?.length) c.error('water-kind', w, 'no waters: it can never be caught');
    if (!(d.weight > 0)) c.warn('weight', w, `weight ${d.weight} must be > 0`);
    if (!(d.difficulty >= 1 && d.difficulty <= 100)) c.error('difficulty', w, `difficulty ${d.difficulty} not in 1..100`);
    if (!(d.size?.[0] > 0 && d.size[0] <= d.size[1])) c.error('size', w, `size [${d.size}] invalid`);
  }
  for (const d of content.forage.all() as ForageDef[]) {
    const w = `forage:${d.id}`;
    seasonList(d.seasons, w, 'seasons');
    if (!(d.weight > 0)) c.warn('weight', w, `weight ${d.weight} must be > 0`);
    if (!d.where?.length) c.error('forage-where', w, 'where is empty: it can never spawn');
  }
  const spawnW = (s: { weight: number; floors?: [number, number] }[] | undefined, w: string) => s?.forEach((x, i) => {
    if (!(x.weight > 0)) c.warn('weight', w, `spawn[${i}].weight ${x.weight} must be > 0`);
    if (x.floors && !(x.floors[0] >= 1 && x.floors[0] <= x.floors[1])) c.error('floors', w, `spawn[${i}].floors [${x.floors}] invalid`);
  });
  for (const d of content.nodes.all() as NodeDef[]) { if (!(d.hp > 0)) c.error('hp', `nodes:${d.id}`, `hp ${d.hp}`); spawnW(d.spawn, `nodes:${d.id}`); }
  for (const d of content.monsters.all() as MonsterDef[]) {
    const w = `monsters:${d.id}`;
    if (!(d.hp > 0) || !(d.damage >= 0) || !(d.speed >= 0)) c.error('monster', w, `hp ${d.hp} / damage ${d.damage} / speed ${d.speed} invalid`);
    spawnW(d.spawn, w);
  }
  for (const d of content.biomes.all()) if (!(d.floors[0] <= d.floors[1])) c.error('floors', `biomes:${d.id}`, `floors [${d.floors}] inverted`);
  for (const s of content.shops.all()) {
    if (s.hours) window(s.hours, `shops:${s.id}`, 'hours');
    s.stock?.forEach((e, i) => { if (e.price !== undefined && !(e.price >= 0)) c.error('price', `shops:${s.id}`, `stock[${i}] price ${e.price}`); });
  }

  // ---- npcs: birthdays
  const fest = new Set([
    ...content.festivals.all().map((f) => `${f.season} ${f.day}`),
    ...docFestivalDays().map((f) => `${f.season} ${f.day}`),
  ]);
  const bdays = new Map<string, string[]>();
  for (const n of content.npcs.all() as NpcDef[]) {
    const w = `npcs:${n.id}`;
    const b = n.birthday;
    if (!b || !(SEASONS as readonly string[]).includes(b.season) || !(b.day >= 1 && b.day <= 28)) { c.error('birthday', w, `birthday ${JSON.stringify(b)} invalid`); continue; }
    const k = `${b.season} ${b.day}`;
    if (fest.has(k)) c.warn('birthday-festival', w, `birthday ${k} collides with a festival day`);
    (bdays.get(k) ?? bdays.set(k, []).get(k)!).push(n.id);
    if (!['child', 'adult', 'elder'].includes(n.age)) c.error('npc-age', w, `age "${n.age}"`);
    if (n.romanceable && n.age !== 'adult') c.error('npc-romance', w, `romanceable but age is ${n.age}`);
  }
  for (const [k, ids] of bdays) if (ids.length > 1) c.info('birthday-shared', `npcs:${ids[1]}`, `${ids.join(' and ')} share the birthday ${k}`);

  // ---- tags: used once and not in the docs' vocabulary -> probable typo
  const vocab = knownTags();
  const all = [...graph.tagUse.keys()];
  for (const [t, n] of graph.tagUse) {
    if (n > 1 || vocab.has(t)) continue;
    const near = all.filter((o) => o !== t && (graph.tagUse.get(o) ?? 0) > 1 && editDistance(t, o) <= 2);
    const near2 = [...vocab].filter((o) => o !== t && editDistance(t, o) <= 1);
    const owner = graph.tags.get(t)?.[0];
    const where2 = owner ? `items:${owner}` : (content.crops.all().find((d) => d.tags?.includes(t)) ? `crops:${content.crops.all().find((d) => d.tags?.includes(t))!.id}` : '');
    c.info('tag-once', where2, `tag "${t}" is used once and is not in docs/design/*.md${near.length || near2.length ? ` (typo of "${[...near, ...near2][0]}"?)` : ''}`);
  }
}
