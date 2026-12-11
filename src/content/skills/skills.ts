/**
 * The six skills (owner: craftdata). Ten levels each; perk choices at 5 and 10.
 * - `xp[i]` = TOTAL xp needed to reach level i+1 (xp[0] → level 1 … xp[9] → level 10).
 * - A perk CHOICE is two `levels` entries with the same level and perks '<skill>.<lvl>a' / '<skill>.<lvl>b';
 *   the skills system offers both and stores the pick (SkillsApi.hasPerk). Level-10 options are offered by the
 *   branch picked at 5 only if the owning system wants branches; by default all four are independent picks.
 * - `recipes` on a level are derived from the recipe data (every recipe whose unlock.skill names this skill/level),
 *   so they can never drift. The skills system calls crafting.learn for each on level-up.
 * - Skill id `delving` is the GDD's Delving skill. Wild rock nodes still emit `mining` xp and gear/buffs use the stat
 *   key `mining`; the skills system must treat 'mining' as an alias of 'delving' (crafting.md §9).
 * XP per action: docs/design/crafting.md §9.
 */
import type { RecipeDef, SkillDef } from '@/core/schema';
import cooking from '../recipes/cooking';
import brewing from '../recipes/brewing';
import farm from '../recipes/crafting_farm';
import home from '../recipes/crafting_home';
import supplies from '../recipes/crafting_supplies';

/** Shared xp curve: early levels come in a week, level 10 takes about two years of steady work. */
export const XP_CURVE = [100, 380, 770, 1300, 2150, 3300, 4800, 6900, 10000, 15000];

const ALL: RecipeDef[] = [...cooking, ...brewing, ...farm, ...home, ...supplies];
const recipesAt = (skill: string, level: number): string[] =>
  ALL.filter((r) => r.unlock?.skill?.id === skill && r.unlock.skill.level === level).map((r) => r.id);

type Lv = SkillDef['levels'][number];
function skill(id: string, name: string, description: string, texts: string[], perks: Record<string, string>): SkillDef {
  const levels: Lv[] = [];
  for (let level = 1; level <= 10; level++) {
    const recipes = recipesAt(id, level);
    const rec = recipes.length ? { recipes } : {};
    if (level === 5 || level === 10) {
      levels.push({ level, text: perks[`${level}a`], perk: `${id}.${level}a`, ...rec });
      levels.push({ level, text: perks[`${level}b`], perk: `${id}.${level}b` });
    } else {
      levels.push({ level, text: texts[level - 1], ...rec });
    }
  }
  return { id, name, description, xp: XP_CURVE, levels };
}

export default [
  skill('farming', 'Farming', 'Tilling, sowing, watering and harvesting; tending animals and running the artisan machines.', [
    'Smashed cucumber and the lantern post. Watering and hoeing cost a little less energy.',
    'Pickling crock, quickroot tonic, dew moss, barrels and flower boxes.',
    'Preserves pot, grain mill, bee hive, drip heads, perilla rolls and miso tofu skewers.',
    'Oil press, charcoal kiln, rich loam, sesame noodles and perilla fritters.',
    '',
    'Fermenting cask, deep dew moss and ink rice porridge. Fine-quality harvests more often.',
    'Swiftroot tonic. Superb-quality harvests more often.',
    'The seed sorter.',
    'Your crops shrug off one night of late frost.',
  ], {
    '5a': 'Tiller — crops sell for 10% more.', '5b': 'Herder — animal products sell for 10% more and animals grow fond faster.',
    '10a': 'Crocksmith — artisan goods from your machines sell for 25% more.',
    '10b': 'Terrace Keeper — tilled soil next to a flume never dries, and harvests have a 10% chance of a second crop.',
  }),
  skill('foraging', 'Foraging', 'Gathering wild food, felling and tapping trees, and reading the woods.', [
    'Bamboo shoot simmer and brookmint infusion. Axe swings cost less energy.',
    'Hanging-pole lanterns, potted ferns, fiddlehead fritters and cedar-cap buns.',
    'Tappers, snowroot broth and thornhip infusion. Wild trees sometimes drop an extra seed.',
    'Woven rugs and potted bamboo. Mushrooms you pick are fine quality more often.',
    '',
    'Hillside fritters. Forage on mist days is never plain quality.',
    'Felled trees give one more piece of hardwood.',
    'Brass tappers and the bonsai pots.',
    'You can see glowing forage through the mist from twice as far.',
  ], {
    '5a': 'Gatherer — 20% chance to pick a double of any forage.',
    '5b': 'Woodsman — trees and stumps drop 25% more wood and hardwood.',
    '10a': 'Mist-Reader — on mist days, one extra spirit forage appears near you on every map.',
    '10b': 'Tapper — tappers work 25% faster and never need emptying to keep working (up to 3 stored).',
  }),
  skill('fishing', 'Fishing', 'Reading water, the tension line, traps and tackle.', [
    'Root bait, cork floats. The float settles a little faster.',
    'Bran balls and glass shrimp dumplings.',
    'Bamboo fish traps, split sinkers and the crayfish pot.',
    'Glowmoss bait and salt-crust fish. Slack grace +10%.',
    '',
    'Dewcap paste, silk leaders and glazed eel rice.',
    'Sinker dough. Junk catches are rarer.',
    'Seam-fin lures. Tackle wears out half as fast.',
    'The red cord knot. Surges are telegraphed a beat earlier.',
  ], {
    '5a': 'Angler — fish sell for 15% more.', '5b': 'Trapper — fish traps never catch junk and ignore bait (always a catch).',
    '10a': 'Line Singer — the tension arc is 20% wider before the line snaps.',
    '10b': 'Legend Seeker — legendary fish bite twice as often, and quality on every catch rolls one tier higher 10% of the time.',
  }),
  skill('delving', 'Delving', 'Breaking stone, finding the stairs and bringing ore up from the Hollow Stair.', [
    'The furnace. Pickaxe swings cost less energy.',
    'Wick beads and moss-tuft fertilizer.',
    'Tallow candles. Ore veins drop one extra ore 10% of the time.',
    'Lamplit cave stew. Stairs are revealed a little sooner.',
    '',
    'The mistglass visor. Coal seams drop double coal 20% of the time.',
    'Stone eggs turn up more often.',
    'Gem nodes sparkle through one tile of wall.',
    'You lose one fewer stack when you fall in the Depths.',
  ], {
    '5a': 'Prospector — ore nodes drop one extra ore 25% of the time.', '5b': 'Stonebreaker — rocks break in one fewer swing.',
    '10a': 'Smelter — the furnace takes half the time and every fifth bar is free of coal.',
    '10b': 'Stairfinder — the stairs down are always revealed once half the floor\'s rocks are broken.',
  }),
  skill('combat', 'Combat', 'Fighting in the Depths: swing, dodge-step, and knowing when to run.', [
    'Moss-knot charms. +5 max health.',
    'Bat-felt hoods. Dodge-step costs less energy.',
    'Eft-skin boots and chili bank crab. +5 max health.',
    'Crab-plate helms and kraut fried rice.',
    '',
    'Glasswing boots and the ember pot. +10 max health.',
    'Critical hits deal 10% more.',
    'Leveret-fur boots. +10 max health.',
    'The ember heart charm.',
  ], {
    '5a': 'Brawler — +15% damage with mallets and staffs.', '5b': 'Duelist — +15% damage with blades and sickles.',
    '10a': 'Warden\'s Guard — +3 defense, and knockback against you is halved.',
    '10b': 'Lantern-Heart — once per day, falling to 0 health in the Depths leaves you at 1 with a burst of light instead.',
  }),
  skill('teacraft', 'Teacraft', 'Picking, withering, rolling, firing and brewing tea; blends and cultivars.', [
    'The tea table (the withering rack, rolling table, oxidation basket and firing pan come from Granny Posy). Picking tea costs no energy.',
    'Toasted rice tea brews and the tea chest. Withering is a little faster.',
    'Tea-smoked eggs, white tea and jasmine brews.',
    'Mist tonic, plum oolong and ginger black brews.',
    '',
    'The tea cellar shelf, chrysanthemum and sunfruit brews.',
    'Brick tea and lullmoth tea brews.',
    'Tea leaves picked on mist mornings are always at least fine.',
    'Every finished tea you make has a 10% chance to rise one quality tier.',
  ], {
    '5a': 'Tea Master — finished teas sell for 20% more and Madam Ysolde pays 20% over the crate.',
    '5b': 'Steeper — brewed cups give buffs that last 50% longer.',
    '10a': 'Cultivar Keeper — tea bushes flush one day sooner and give an extra leaf 20% of the time.',
    '10b': 'Lantern Grade — radiant tea leaves can appear on any mist morning, not just from fertilized bushes.',
  }),
] satisfies SkillDef[];
