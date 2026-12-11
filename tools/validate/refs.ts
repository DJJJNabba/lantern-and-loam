/**
 * Referential integrity: walks every definition once, validates each id it points at, and records the item graph
 * (how each item is obtained = sources, what consumes it = uses) for the economy checks. Owner: devtools.
 */
import type {
  AnimalDef, BiomeDef, BuildingDef, Condition, CropDef, DialogueDef, Drop, FestivalDef, FishDef, ForageDef, Ingredient,
  ItemDef, MachineDef, MailDef, MonsterDef, NodeDef, NpcDef, ObjectDef, QuestDef, RecipeDef, Reward, RiteDef, ShopDef,
  SkillDef, TerrainDef, TreeDef, AmbienceDef, MapDef,
} from '@/core/schema';
import { Collector } from './types';
import { ITEM_CATEGORIES, REGIONS, SEASONS, SKILLS, VIRTUAL_MAPS, nearest } from './known';

/** Registries whose content is expected to arrive in later waves: a dangling id into them is a coverage gap. */
const GAP_REGISTRIES = new Set(['maps', 'shops', 'recipes', 'quests', 'mail', 'festivals', 'skills', 'dialogue', 'sfx', 'music', 'ambience', 'lore']);

export interface ItemGraph {
  /** item id -> how it can be obtained ('crop:cabbage', 'shop:pantry', 'drop:node.copper' ...). */
  sources: Map<string, Set<string>>;
  /** item id -> what consumes or references it ('machine:machine.loom', 'gift:wren', 'cost:coop' ...). */
  uses: Map<string, Set<string>>;
  /** tag -> item ids carrying it. */
  tags: Map<string, string[]>;
  /** tag -> number of definitions (items, crops, objects) carrying it. */
  tagUse: Map<string, number>;
  /** sfx ids referenced by content (for orphan/coverage reporting). */
  sfxRefs: Map<string, Set<string>>;
}

export function walkRefs(c: Collector): ItemGraph {
  const { content } = c.data;
  const refs = c.in('refs');
  const audio = c.in('audio');
  const items = content.items;
  const tags = new Map<string, string[]>();
  const tagUse = new Map<string, number>();
  for (const it of items.all()) for (const t of it.tags ?? []) (tags.get(t) ?? tags.set(t, []).get(t)!).push(it.id);
  const countTags = (list: string[] | undefined) => { for (const t of list ?? []) tagUse.set(t, (tagUse.get(t) ?? 0) + 1); };
  for (const it of items.all()) countTags(it.tags);
  for (const d of content.crops.all()) countTags(d.tags);
  for (const d of content.objects.all()) countTags(d.tags);

  const g: ItemGraph = { sources: new Map(), uses: new Map(), tags, tagUse, sfxRefs: new Map() };
  const mark = (m: Map<string, Set<string>>, id: string, how: string) => (m.get(id) ?? m.set(id, new Set()).get(id)!).add(how);

  const reg = (name: string) => content.registry(name);
  const sevFor = (registry: string) => (GAP_REGISTRIES.has(registry) || reg(registry).size === 0 ? 'gap' : 'error');
  const hint = (id: string, pool: () => Iterable<string>) => { const n = nearest(id, pool()); return n ? ` (did you mean "${n}"?)` : ''; };

  /** Reference to an id in a registry. */
  const to = (registry: string, id: string | undefined, where: string, what: string, col: Collector = refs): boolean => {
    if (id === undefined || id === null) return true;
    if (typeof id !== 'string' || !id) { col.error('bad-ref', where, `${what}: expected a ${registry} id, got ${JSON.stringify(id)}`); return false; }
    if (registry === 'maps' && VIRTUAL_MAPS.has(id.split(':')[0])) return true;
    const r = reg(registry);
    if (r.has(id) || (registry === 'maps' && r.has(id.split(':')[0]))) return true;
    const sev = sevFor(registry);
    col.add(sev, sev === 'gap' ? `missing-${registry}` : `${registry}-ref`, where, `${what} → unknown ${registry} id "${id}"${sev === 'error' ? hint(id, () => r.ids()) : ''}`);
    return false;
  };
  const item = (id: string | undefined, where: string, what: string, role?: { source?: string; use?: string }): void => {
    if (id === undefined) return;
    if (to('items', id, where, what) && role) {
      if (role.source) mark(g.sources, id, role.source);
      if (role.use) mark(g.uses, id, role.use);
    }
  };
  const tag = (t: string, where: string, what: string, use?: string): void => {
    const list = tags.get(t);
    if (!list?.length) { refs.error('tag-ref', where, `${what}: no item carries tag "${t}"${hint(t, () => tags.keys())}`); return; }
    if (use) for (const id of list) mark(g.uses, id, use);
  };
  /** 'tag:x' | 'category:x' | item id. */
  const selector = (s: string, where: string, what: string, use?: string): void => {
    if (s.startsWith('tag:')) tag(s.slice(4), where, what, use);
    else if (s.startsWith('category:')) {
      const cat = s.slice(9);
      if (!ITEM_CATEGORIES.includes(cat)) refs.error('category-ref', where, `${what}: unknown item category "${cat}"`);
      else if (use) for (const it of items.all()) if (it.category === cat) mark(g.uses, it.id, use);
    } else item(s, where, what, use ? { use } : undefined);
  };
  const ingredient = (ing: Ingredient | undefined, where: string, what: string, use: string): void => {
    if (!ing) return;
    if (ing.id && ing.tag) refs.warn('ingredient', where, `${what}: has both id and tag (id wins?)`);
    if (ing.id) item(ing.id, where, what, { use });
    else if (ing.tag) tag(ing.tag, where, what, use);
    else refs.error('ingredient', where, `${what}: ingredient needs an id or a tag`);
    if (!(typeof ing.qty === 'number' && ing.qty > 0)) refs.error('ingredient', where, `${what}: qty must be > 0 (got ${ing.qty})`);
  };
  const drops = (list: Drop[] | undefined, where: string, what: string, source: string): void => {
    for (const [i, d] of (list ?? []).entries()) {
      item(d.item, where, `${what}[${i}]`, { source });
      if (d.chance !== undefined && !(d.chance > 0 && d.chance <= 1)) refs.error('drop-chance', where, `${what}[${i}] ${d.item}: chance ${d.chance} not in (0, 1]`);
      if (Array.isArray(d.qty) && !(d.qty[0] >= 0 && d.qty[0] <= d.qty[1])) refs.error('drop-qty', where, `${what}[${i}] ${d.item}: qty range [${d.qty}] is inverted`);
      cond(d.when, where, `${what}[${i}].when`);
    }
  };
  const reward = (r: Reward, where: string, what: string, source: string): void => {
    switch (r.type) {
      case 'item': item(r.id, where, what, { source }); break;
      case 'friendship': to('npcs', r.npc, where, what); break;
      case 'recipe': to('recipes', r.id, where, what); break;
      case 'mail': to('mail', r.id, where, what); break;
      case 'xp': if (!SKILLS.includes(r.skill) && !reg('skills').has(r.skill)) refs.error('skill-ref', where, `${what}: unknown skill "${r.skill}"`); break;
      case 'money': if (!(r.amount > 0)) refs.warn('reward', where, `${what}: money amount ${r.amount}`); break;
      default: break;
    }
  };
  const cond = (k: Condition | undefined, where: string, what: string): void => {
    if (!k || typeof k !== 'object') return;
    for (const s of ([] as string[]).concat((k.season as string | string[] | undefined) ?? [])) {
      if (!(SEASONS as readonly string[]).includes(s)) refs.error('condition', where, `${what}: unknown season "${s}"`);
    }
    if (k.hasItem) item(k.hasItem.id, where, `${what}.hasItem`);
    if (k.hearts) to('npcs', k.hearts.npc, where, `${what}.hearts`);
    if (k.quest) to('quests', k.quest.id, where, `${what}.quest`);
    if (k.skill && !SKILLS.includes(k.skill.id)) refs.error('skill-ref', where, `${what}: unknown skill "${k.skill.id}"`);
    for (const m of ([] as string[]).concat(k.map ?? [])) to('maps', m, where, `${what}.map`);
    if (k.time && !(k.time[0] < k.time[1])) refs.warn('time-window', where, `${what}: time [${k.time}] is empty or inverted`);
    k.all?.forEach((x, i) => cond(x, where, `${what}.all[${i}]`));
    k.any?.forEach((x, i) => cond(x, where, `${what}.any[${i}]`));
    if (k.not) cond(k.not, where, `${what}.not`);
  };
  const sfx = (registry: 'sfx' | 'music' | 'ambience', id: string | undefined, where: string, what: string): void => {
    if (!id) return;
    if (registry === 'sfx') mark(g.sfxRefs, id, where);
    to(registry, id, where, what, audio);
  };

  // ---- items
  for (const it of items.all() as ItemDef[]) {
    const w = `items:${it.id}`;
    if (it.places) to('objects', it.places, w, 'places');
    if (it.plants) {
      to('crops', it.plants, w, 'plants');
      const crop = content.crops.find(it.plants);
      if (crop && crop.seed !== it.id) refs.warn('plants-seed', w, `plants crop "${crop.id}" whose seed is "${crop.seed}"`);
    }
  }
  // ---- farm
  for (const d of content.crops.all() as CropDef[]) {
    const w = `crops:${d.id}`;
    item(d.seed, w, 'seed', { use: `plant:${d.id}` });
    item(d.produce, w, 'produce', { source: `crop:${d.id}` });
    const seed = items.find(d.seed);
    if (seed && seed.plants !== d.id) refs.warn('seed-plants', w, `seed item "${d.seed}" has plants: ${JSON.stringify(seed.plants)} (expected "${d.id}")`);
  }
  for (const d of content.trees.all() as TreeDef[]) {
    const w = `trees:${d.id}`;
    item(d.sapling, w, 'sapling', { use: `plant:${d.id}` });
    drops(d.drops, w, 'drops', `tree:${d.id}`);
    if (d.fruit) item(d.fruit.item, w, 'fruit', { source: `tree:${d.id}` });
    if (d.tap) item(d.tap.item, w, 'tap', { source: `tap:${d.id}` });
    drops(d.shake, w, 'shake', `tree:${d.id}`);
  }
  for (const d of content.animals.all() as AnimalDef[]) {
    const w = `animals:${d.id}`;
    item(d.product, w, 'product', { source: `animal:${d.id}` });
    item(d.deluxeProduct, w, 'deluxeProduct', { source: `animal:${d.id}` });
    item(d.feed, w, 'feed', { use: `feed:${d.id}` });
    if (d.sound) sfx('sfx', d.sound, w, 'sound');
  }
  for (const d of content.machines.all() as MachineDef[]) {
    const w = `machines:${d.id}`;
    const obj = content.objects.find(d.id);
    if (!obj) refs.error('machine-object', w, `no ObjectDef with id "${d.id}" (machine ids must equal their object id)`);
    else if (obj.behavior !== 'machine') refs.warn('machine-object', w, `object "${d.id}" has behavior ${JSON.stringify(obj.behavior)}, expected 'machine'`);
    ingredient(d.fuel, w, 'fuel', `fuel:${d.id}`);
    for (const [i, p] of d.processes.entries()) {
      if (p.input) ingredient(p.input, w, `processes[${i}].input`, `machine:${d.id}`);
      p.extra?.forEach((e, j) => ingredient(e, w, `processes[${i}].extra[${j}]`, `machine:${d.id}`));
      item(p.output?.id, w, `processes[${i}].output`, { source: `machine:${d.id}` });
      if (!(p.minutes > 0)) refs.error('process-time', w, `processes[${i}]: minutes must be > 0 (got ${p.minutes})`);
      cond(p.when, w, `processes[${i}].when`);
    }
  }
  for (const o of content.objects.all() as ObjectDef[]) {
    if (o.behavior === 'machine' && !content.machines.has(o.id)) refs.error('machine-object', `objects:${o.id}`, `behavior 'machine' but no MachineDef "${o.id}"`);
    if (o.item) item(o.item, `objects:${o.id}`, 'item');
  }
  for (const d of content.buildings.all() as BuildingDef[]) {
    const w = `buildings:${d.id}`;
    d.cost?.items?.forEach((ing, i) => ingredient(ing, w, `cost.items[${i}]`, `build:${d.id}`));
    if (d.interior) to('maps', d.interior, w, 'interior');
    if (d.upgradesFrom) to('buildings', d.upgradesFrom, w, 'upgradesFrom');
    if (d.object) to('objects', d.object, w, 'object');
    cond(d.when, w, 'when');
  }
  // ---- wilds & depths
  for (const d of content.fish.all() as FishDef[]) {
    const w = `fish:${d.id}`;
    item(d.id, w, 'fish item (FishDef.id = item id)', { source: `fish:${d.id}` });
    d.maps?.forEach((m) => to('maps', m, w, 'maps'));
  }
  for (const d of content.forage.all() as ForageDef[]) {
    const w = `forage:${d.id}`;
    item(d.item, w, 'item', { source: `forage:${d.id}` });
    to('objects', d.object ?? `forage.${d.item}`, w, d.object ? 'object' : 'object (default forage.<item>)');
    d.on?.forEach((t) => to('terrains', t, w, 'on'));
    for (const r of d.where ?? []) if (!REGIONS.includes(r) && !reg('maps').has(r)) refs.gap('missing-maps', w, `where: "${r}" is neither a region nor an existing map`);
    cond(d.when, w, 'when');
  }
  for (const d of content.nodes.all() as NodeDef[]) {
    const w = `nodes:${d.id}`;
    to('objects', d.id, w, 'NodeDef id (= object id)');
    drops(d.drops, w, 'drops', `node:${d.id}`);
    d.spawn?.forEach((s, i) => s.biome?.forEach((b) => to('biomes', b, w, `spawn[${i}].biome`)));
  }
  for (const d of content.monsters.all() as MonsterDef[]) {
    const w = `monsters:${d.id}`;
    drops(d.drops, w, 'drops', `monster:${d.id}`);
    d.spawn?.forEach((s, i) => { s.biome?.forEach((b) => to('biomes', b, w, `spawn[${i}].biome`)); cond(s.when, w, `spawn[${i}].when`); });
  }
  for (const d of content.biomes.all() as BiomeDef[]) {
    const w = `biomes:${d.id}`;
    to('terrains', d.floor, w, 'floor'); to('terrains', d.wall, w, 'wall');
    if (d.music) sfx('music', d.music, w, 'music');
    for (const h of String(d.gen?.hazards ?? '').split(',').map((s) => s.trim()).filter(Boolean)) to('objects', h, w, 'gen.hazards');
  }
  // ---- craft & story
  for (const d of content.recipes.all() as RecipeDef[]) {
    const w = `recipes:${d.id}`;
    item(d.output?.id, w, 'output', { source: `recipe:${d.id}` });
    d.inputs?.forEach((ing, i) => ingredient(ing, w, `inputs[${i}]`, `recipe:${d.id}`));
    if (d.unlock?.shop) to('shops', d.unlock.shop, w, 'unlock.shop');
    if (d.unlock?.quest) to('quests', d.unlock.quest, w, 'unlock.quest');
    if (d.unlock?.hearts) to('npcs', d.unlock.hearts.npc, w, 'unlock.hearts');
  }
  for (const d of content.shops.all() as ShopDef[]) {
    const w = `shops:${d.id}`;
    if (d.keeper) to('npcs', d.keeper, w, 'keeper');
    d.stock?.forEach((e, i) => { item(e.item, w, `stock[${i}]`, { source: `shop:${d.id}` }); cond(e.when, w, `stock[${i}].when`); });
    d.buys?.match.forEach((s) => selector(s, w, 'buys.match'));
  }
  for (const d of content.quests.all() as QuestDef[]) {
    const w = `quests:${d.id}`;
    if (d.giver) to('npcs', d.giver, w, 'giver');
    cond(d.start, w, 'start');
    d.next?.forEach((q) => to('quests', q, w, 'next'));
    d.rewards?.forEach((r, i) => reward(r, w, `rewards[${i}]`, `quest:${d.id}`));
    for (const [i, o] of (d.objectives ?? []).entries()) {
      const what = `objectives[${i}]`; const use = `quest:${d.id}`;
      switch (o.type) {
        case 'deliver': item(o.item, w, what, { use }); to('npcs', o.to, w, `${what}.to`); break;
        case 'ship': case 'collect': if (o.item) item(o.item, w, what, { use }); if (o.tag) tag(o.tag, w, what, use); break;
        case 'talk': to('npcs', o.npc, w, what); break;
        case 'reach': to('maps', o.map, w, what); break;
        case 'slay': if (o.monster) to('monsters', o.monster, w, what); break;
        case 'craft': if (o.recipe) to('recipes', o.recipe, w, what); if (o.item) item(o.item, w, what, { use }); break;
        case 'catch': if (o.fish) to('fish', o.fish, w, what); break;
        default: break;
      }
    }
  }
  for (const d of content.mail.all() as MailDef[]) {
    const w = `mail:${d.id}`;
    cond(d.when, w, 'when');
    d.attachments?.forEach((r, i) => reward(r, w, `attachments[${i}]`, `mail:${d.id}`));
  }
  for (const d of content.rites.all() as RiteDef[]) {
    const w = `rites:${d.id}`;
    to('maps', d.location?.map, w, 'location.map');
    d.requires?.forEach((r) => to('rites', r, w, 'requires'));
    d.rewards?.forEach((r, i) => reward(r, w, `rewards[${i}]`, `rite:${d.id}`));
    for (const o of d.offerings ?? []) {
      o.items?.forEach((ing, i) => ingredient(ing, w, `offerings.${o.id}.items[${i}]`, `offering:${d.id}`));
      if (o.reward) reward(o.reward, w, `offerings.${o.id}.reward`, `rite:${d.id}`);
    }
  }
  for (const d of content.festivals.all() as FestivalDef[]) {
    const w = `festivals:${d.id}`;
    to('maps', d.map, w, 'map');
    if (d.shop) to('shops', d.shop, w, 'shop');
  }
  for (const d of content.skills.all() as SkillDef[]) {
    for (const l of d.levels ?? []) l.recipes?.forEach((r) => to('recipes', r, `skills:${d.id}`, `levels[${l.level}].recipes`));
  }
  // ---- people
  for (const d of content.npcs.all() as NpcDef[]) {
    const w = `npcs:${d.id}`;
    if (d.shop) to('shops', d.shop, w, 'shop');
    for (const r of Object.keys(d.relations ?? {})) to('npcs', r, w, `relations.${r}`);
    for (const k of ['love', 'like', 'dislike', 'hate'] as const) d.gifts?.[k]?.forEach((s) => selector(s, w, `gifts.${k}`, `gift:${d.id}`));
    d.schedules?.forEach((s, i) => cond(s.when, w, `schedules[${s.id ?? i}].when`));
  }
  for (const d of content.dialogue.all() as DialogueDef[]) to('npcs', d.id, `dialogue:${d.id}`, 'dialogue id (= npc id)');
  // ---- audio references from world data
  for (const t of content.terrains.all() as TerrainDef[]) if (t.footstep) sfx('sfx', `step.${t.footstep}`, `terrains:${t.id}`, 'footstep');
  for (const m of content.maps.all() as MapDef[]) {
    if (m.music) sfx('music', m.music, `maps:${m.id}`, 'music');
    m.ambience?.forEach((a) => sfx('ambience', a, `maps:${m.id}`, 'ambience'));
  }
  for (const a of content.ambience.all() as AmbienceDef[]) a.events?.forEach((e, i) => { if (typeof e.sfx === 'string') sfx('sfx', e.sfx, `ambience:${a.id}`, `events[${i}].sfx`); });
  return g;
}
