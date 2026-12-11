/**
 * Content registries. OWNED BY THE ORCHESTRATOR.
 *
 * Data files live in `src/content/<registry>/**.ts` and DEFAULT-EXPORT an array of definitions (or a single one).
 * The kernel's content loader globs them at boot and registers each into the registry named by the directory:
 *
 *   // src/content/items/tea.ts
 *   import type { ItemDef } from '@/core/schema';
 *   export default [ { id: 'tea_leaf_green', name: 'Green Tea Leaf', ... } ] satisfies ItemDef[];
 *
 * Files/dirs starting with '_' are ignored. Nobody needs to edit a central list.
 */
import { Registry } from './registry';
import type {
  AmbienceDef, AnimalDef, BiomeDef, BuildingDef, CropDef, DialogueDef, FestivalDef, FishDef, ForageDef, ItemDef, LoreDef,
  MachineDef, MailDef, MapDef, MonsterDef, MusicDef, NodeDef, NpcDef, ObjectDef, QuestDef, RecipeDef, RiteDef, SfxDef,
  ShopDef, SkillDef, TerrainDef, TreeDef,
} from './schema';

export const content = {
  items: new Registry<ItemDef>('items'),
  crops: new Registry<CropDef>('crops'),
  trees: new Registry<TreeDef>('trees'),
  animals: new Registry<AnimalDef>('animals'),
  machines: new Registry<MachineDef>('machines'),
  buildings: new Registry<BuildingDef>('buildings'),
  terrains: new Registry<TerrainDef>('terrains'),
  objects: new Registry<ObjectDef>('objects'),
  maps: new Registry<MapDef>('maps'),
  npcs: new Registry<NpcDef>('npcs'),
  dialogue: new Registry<DialogueDef>('dialogue'),
  fish: new Registry<FishDef>('fish'),
  forage: new Registry<ForageDef>('forage'),
  nodes: new Registry<NodeDef>('nodes'),
  monsters: new Registry<MonsterDef>('monsters'),
  biomes: new Registry<BiomeDef>('biomes'),
  recipes: new Registry<RecipeDef>('recipes'),
  shops: new Registry<ShopDef>('shops'),
  skills: new Registry<SkillDef>('skills'),
  quests: new Registry<QuestDef>('quests'),
  mail: new Registry<MailDef>('mail'),
  festivals: new Registry<FestivalDef>('festivals'),
  rites: new Registry<RiteDef>('rites'),
  lore: new Registry<LoreDef>('lore'),
  sfx: new Registry<SfxDef>('sfx'),
  music: new Registry<MusicDef>('music'),
  ambience: new Registry<AmbienceDef>('ambience'),
};

export type Content = typeof content & {
  /** Create/fetch an extra registry for a domain not listed above (directory name = registry name). */
  registry<T extends { id: string }>(name: string): Registry<T>;
};

const extra = new Map<string, Registry<{ id: string }>>();
(content as Content).registry = function <T extends { id: string }>(name: string): Registry<T> {
  const known = (content as unknown as Record<string, unknown>)[name];
  if (known instanceof Registry) return known as Registry<T>;
  let r = extra.get(name);
  if (!r) { r = new Registry<{ id: string }>(name); extra.set(name, r); }
  return r as unknown as Registry<T>;
};

export const allContent = content as Content;
