/** Item schema. OWNED BY THE ORCHESTRATOR (ask before changing). */
import type { BuffSpec } from './common';

export type ItemCategory =
  | 'seed' | 'crop' | 'forage' | 'flower' | 'fish' | 'animal_product' | 'artisan' | 'tea' | 'cooked'
  | 'ore' | 'bar' | 'mineral' | 'gem' | 'artifact' | 'resource' | 'craftable' | 'furniture'
  | 'tool' | 'weapon' | 'gear' | 'charm' | 'bait' | 'fertilizer' | 'feed' | 'sapling' | 'book' | 'key' | 'misc';

export type ToolKind = 'hoe' | 'watering_can' | 'axe' | 'pickaxe' | 'sickle' | 'fishing_rod' | 'shears' | 'pail' | 'net' | 'lantern' | 'weapon';

export interface ToolSpec {
  kind: ToolKind;
  /** 0 worn, 1 copper, 2 iron, 3 silver, 4 moonsteel. */
  tier: number;
  /** Damage to nodes/trees per swing, or generic strength. */
  power?: number;
  /** Energy cost per use before skill reductions. */
  energy?: number;
  /** Watering can capacity etc. */
  capacity?: number;
  /** Max charge level (hold to affect an area): 0 = none. */
  charge?: number;
}

export interface WeaponSpec {
  type: 'blade' | 'staff' | 'sickle' | 'mallet';
  damage: [number, number];
  /** Swings per second. */
  speed: number;
  knockback?: number;
  critChance?: number;
  critMult?: number;
  /** Arc reach in px. */
  reach?: number;
  /** Depth (mine floor) around which it starts dropping, for loot tables. */
  level?: number;
}

export interface GearSpec {
  slot: 'hat' | 'boots' | 'charm';
  defense?: number;
  /** Permanent (while worn) stat modifiers, same stat keys as BuffSpec. */
  stats?: Record<string, number>;
  /** Named special effect implemented by a system, e.g. 'glow', 'magnet', 'mistwalker'. */
  effect?: string;
}

export interface ItemDef {
  /** snake_case, globally unique, e.g. 'tea_leaf_green', 'copper_ore', 'hoe_copper'. */
  id: string;
  name: string;
  description: string;
  category: ItemCategory;
  /** Sprite id for the 16x16 icon. Default `item.<id>`. */
  sprite?: string;
  /** Base sell price (quality multiplies it). 0 = cannot be sold. */
  price: number;
  /** Shop purchase price when a shop does not override it. Default price * 2. */
  buyPrice?: number;
  /** Max stack size. Default 999; tools/weapons/gear default to 1. */
  stack?: number;
  /**
   * Free-form tags used by recipes, gifts, quests and offerings. Conventions:
   * 'vegetable','fruit','grain','herb','mushroom','flower','tea_leaf','fish','egg','milk','wood','stone','gem',
   * 'sweet','spicy','savory','drink','season.spring' ... 'region.forest', 'rare', 'spirit'.
   */
  tags?: string[];
  /** Has quality tiers (crops, forage, fish, animal products, artisan goods, tea). */
  quality?: boolean;
  /** Eating/drinking: energy and health restored (quality scales it) plus buffs. */
  edible?: { energy: number; health?: number; buffs?: BuffSpec[]; drink?: boolean };
  /** Placing this item creates this object def id (craftables, furniture, saplings, machines). */
  places?: string;
  /** Using this item on tilled soil plants this crop id. */
  plants?: string;
  tool?: ToolSpec;
  weapon?: WeaponSpec;
  gear?: GearSpec;
  /** Fertilizer effect id + strength, bait/tackle effects, feed type ... interpreted by the owning system. */
  effect?: { id: string; value?: number };
  /**
   * "Flavoured" artisan output: the stack's meta.of holds the source item id.
   * name: '{0} Preserve' ({0} = source item name); price = source.price * mult + add.
   */
  flavored?: { name: string; mult: number; add: number };
  /** Optional lore line shown in the almanac. */
  lore?: string;
}
