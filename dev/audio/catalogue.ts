/**
 * Regenerates the id catalogue in src/engine/audio/README.md (between the CATALOGUE markers):
 *   npx vite-node dev/audio/catalogue.ts
 * Descriptions come from the `// comment` directly above each def in src/content/{sfx,ambience}, else from the id.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { AmbienceDef, SfxDef } from '@/core/schema/audio';
import { sfxDuration } from '@/engine/audio/recipe';

const ROOT = process.cwd();
const collect = <T>(mods: Record<string, unknown>): T[] => Object.values(mods).flatMap((m) => ((m as { default?: T[] }).default ?? []));
const sfx = collect<SfxDef>(import.meta.glob(['/src/content/sfx/*.ts', '!**/_*'], { eager: true }));
const amb = collect<AmbienceDef>(import.meta.glob(['/src/content/ambience/*.ts', '!**/_*'], { eager: true }));

/** id -> description from source comments. */
function comments(dir: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const f of readdirSync(join(ROOT, dir)).filter((n) => n.endsWith('.ts') && !n.startsWith('_'))) {
    const lines = readFileSync(join(ROOT, dir, f), 'utf8').split(/\r?\n/);
    lines.forEach((ln, i) => {
      const m = ln.match(/id: '([a-z0-9_.]+)'/);
      if (!m) return;
      const own = ln.match(/\/\/\s*(.+)$/);
      if (own) { out.set(m[1], own[1].trim()); return; }
      for (let k = i - 1; k >= Math.max(0, i - 2); k--) {
        const c = lines[k].match(/^\s*(?:\{\s*)?\/\/\s*(.+)$/);
        if (c && !/^-{3,}/.test(c[1])) { out.set(m[1], c[1].trim()); return; }
        if (/id: '/.test(lines[k])) return;
      }
    });
  }
  return out;
}
const sc = comments('src/content/sfx'), ac = comments('src/content/ambience');
/** Descriptions for ids without a source comment: patterns first, then short hand-written lines. */
const RULES: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^monster\.(\w+)\.(idle|alert|windup|attack|die)$/, (m) => `${m[1]} monster family: ${({ idle: 'idle mutter (quiet, throttled)', alert: 'noticed the player', windup: 'attack telegraph, rising (play at windup start)', attack: 'the attack lands/lunges', die: 'defeated, falls away + sparkle' } as Record<string, string>)[m[2]]}`],
  [/^harvest\.pop\.(\d)$/, (m) => `harvest pop + ladder note ${m[1]} (D pentatonic from D5; use min(7, streak))`],
  [/^machine\.(start|done)\.(\w+)$/, (m) => `${m[2]} machine ${m[1] === 'start' ? 'loaded / starts working' : 'finished, ready to collect'}`],
  [/^warden\.(\w+)$/, (m) => `the ${m[1]} Warden's presence: soft choir chord + signature timbre (~3.5 s, ducks music)`],
  [/^step\.(\w+)$/, (m) => `footstep on ${m[1]} (positional, quiet, heavily varied)`],
  [/^voice\.(\w+)$/, (m) => `dialogue voice blip: ${m[1]}`],
  [/^tool\.(axe|pick)\.(\d)$/, (m) => `${m[1] === 'axe' ? 'axe chop' : 'pickaxe on rock'}, fixed variant ${m[2]} (the base id randomises on its own)`],
  [/^animal\.(hen|duck|rabbit|goat|cow|bees|moth|koi|cat|dog|frog)$/, (m) => `${m[1]} call (AnimalDef.sound / ambient)`],
];
const DESC: Record<string, string> = {
  achievement: 'achievement unlocked fanfare', 'almanac.entry': 'collection/almanac entry filled: quill, stamp, chime',
  'bell.hand': 'small hand bell rung three times', 'boss.defeat': 'boss calmed/defeated: release into D major', 'boss.intro': 'boss arena intro: drums, swell, low bell chord',
  'boss.phase': 'boss changes phase: whoosh + tritone bell', 'chest.close': 'chest lid shut', 'chest.open': 'chest lid creak + bell run',
  'coin.small': 'one coin', 'coin.medium': 'a few coins', 'coin.large': 'a cascade of coins (big payout)', 'combat.hit': 'generic melee hit', 'combat.hurt': 'generic hurt (prefer player.hurt)',
  'combat.swing': 'generic weapon swing (prefer weapon.<type>)', 'cook.chop': 'knife on a board, three chops', 'cook.sizzle': 'pan sizzle ~1 s', 'cook.steam': 'steam puff', 'cook.stir': 'stirring a pot',
  'crow.caw': 'crow caw (eating crops)', 'depths.chest': 'Depths treasure chest opens', 'depths.descend': 'going down a floor', 'depths.ladder': 'climbing a ladder', 'depths.stairs': 'stairs/exit found on a floor',
  'door.close': 'plank door shut', 'door.open': 'plank door (default door)', 'energy.low': 'energy running low', 'fish.cast': 'rod cast whoosh', 'fish.catch': 'small catch fanfare',
  'fish.catch.large': 'large catch fanfare', 'fish.escape': 'the fish got away', 'fish.nibble': 'tentative nibble on the bobber', 'fish.plop': 'bobber lands in water', 'fish.slack': 'line goes slack',
  'flume.stop': 'flume gate closed, water dies away', 'forge.hammer': 'hammer on anvil', 'gate.close': 'field gate latch shut', 'heart.down': 'friendship dropped', 'heart.up': 'friendship rose',
  'hazard.drip': 'single big echoing drip', 'hazard.ember': 'ember crack/pop', 'hazard.rumble': 'cave rumble ~2 s', 'hazard.steam': 'steam vent hiss', 'hit.flesh': 'hit on a soft body', 'item.drop': 'item dropped on the ground',
  'item.get': 'got an item (small)', 'item.pickup': 'item vacuumed into the bag', 'kettle.boil': 'kettle coming to the boil ~1.6 s', 'level.up': 'skill level up', 'machine.done': 'generic machine done', 'machine.start': 'generic machine start',
  'player.hurt': 'the player takes damage', 'projectile.impact': 'projectile hits', 'projectile.launch': 'projectile fired', 'quest.done': 'quest complete fanfare', 'res.flutter': 'small birds taking off',
  'res.tap': 'tapping a spile into bark', 'res.thud': 'felled trunk hits the ground', 'shop.buy': 'purchase', 'shop.sell': 'sale', 'splash.large': 'big splash', 'splash.medium': 'medium splash', 'splash.small': 'small splash',
  'toast.bad': 'bad-news toast', 'toast.good': 'good-news toast', 'toast.info': 'neutral toast', 'tool.axe': 'axe chop (randomises among 3 bodies)', 'tool.bite': 'old bite cue (prefer fish.bite)',
  'tool.pick': 'pickaxe on rock (randomised)', 'tool.pick.break': 'rock breaks apart', 'tool.reel': 'old reel click (prefer fish.reel)', 'tool.rod.cast': 'old cast (prefer fish.cast)', 'tool.sickle': 'sickle swish',
  'tool.water': 'watering can pour', 'tree.thud': 'trunk hits the ground', 'ui.click': 'button press', 'ui.close': 'panel closes', 'ui.coin': 'money counter tick', 'ui.confirm': 'confirm/accept', 'ui.error': 'action refused',
  'ui.hover': 'focus/hover tick', 'ui.open': 'panel opens', 'ui.page': 'page turn', 'ui.tab': 'tab switch', 'ui.toast': 'generic toast', 'ui.toggle.on': 'checkbox/toggle on', 'ui.toggle.off': 'checkbox/toggle off',
  'ui.choice.move': 'dialogue choice cursor moved', 'ui.choice.confirm': 'dialogue choice picked', 'ui.voice': 'default dialogue blip', 'water.bubbles': 'bubbles rising', 'weapon.blade': 'blade swing',
  'weapon.staff': 'staff swing (low, airy)', 'weapon.sickle': 'sickle-weapon swing (fast)', 'weapon.mallet': 'mallet swing (heavy)', 'weapon.fist': 'unarmed swing', 'mail.arrive': 'letter in the mailbox',
  'monster.die': 'generic monster defeat', 'perk.choose': 'perk chosen', 'gate.open': 'field gate latch + creak', 'quest.progress': 'quest counter ticked up', 'item.drink': 'two gulps', 'item.eat': 'three bites',
  'hit.crit': 'critical hit accent', 'cook.lid': 'pot lid clink', 'cook.done': 'dish complete stinger', 'level.up.': '', 'banner.out': 'banner slides away', 'buff.end': 'buff wore off', 'buff.gain': 'buff gained',
  'animal.eat': 'munching feed', 'animal.purr': 'cat purr ~1 s', 'animal.sad': 'unhappy animal', 'bird.owl': 'owl hoo-hoo', 'bird.song': 'songbird phrase', 'bird.song.2': 'songbird trill + whistle',
  'tool.charge': 'tool charge step (pitch per level)', 'tool.charge.full': 'tool fully charged', 'tool.water.refill': 'can refilled at water', 'tool.water.empty': 'can is empty', 'tree.creak': 'trunk groaning before it falls',
  'tree.fall': 'crown sweeping down', 'ui.save': 'game saved', 'ui.scroll': 'list scroll tick', 'ui.slider': 'slider step (pitch by value)', 'ui.type': 'letter typed in a text field', 'weather.thunder': 'thunder clap + roll',
  'chime.gust': 'wind chime in a gust (farm chimes)', 'lantern.light': 'lantern lit (with bells)', 'ui.pick': 'item lifted from a slot', 'ui.drop': 'item set into a slot', 'ui.drag': 'drag over slots tick', 'ui.equip': 'equip item',
  'ui.split': 'split a stack', 'ui.sort': 'auto-sort', 'ui.trash': 'throw an item away', 'ui.invalid': 'cannot drop there (soft)', 'tool.axe.final': 'final chop: crack, creak, fall, thud (all in one)',
  'item.get.rare': 'rare item get', 'item.get.key': 'key item get (grand)', 'quest.start': 'quest accepted', 'banner.in': 'location/day banner in', 'energy.restore': 'energy restored',
  'cicadas': 'summer cicadas: swelling choruses', 'birds': 'generic day birds (atmosphere default)', 'crickets': 'night crickets', 'frogs': 'frogs near water at night', 'fire': 'hearth/campfire crackle',
  'cave.drips': 'generic cave drips', 'bamboo': 'bamboo grove: creaks + hollow knocks', 'chimes': 'village wind chimes (D pentatonic)', 'night.hush': 'night air with a far owl', 'rain.light': 'light rain outdoors',
  'rain.heavy': 'heavy rain outdoors', 'stream': 'brook babble', 'waterfall': 'waterfall roar', 'wind': 'everyday wind (atmosphere default)', 'river': 'a wide river', 'wind.gentle': 'gentle breeze', 'wind.strong': 'strong gusty wind, leaves thrown past',
  'animal.happy': 'animal is happy (hearts)', 'animal.pet': 'petting an animal', 'campfire.light': 'campfire catches', 'door.locked': 'locked door rattle', 'door.stairs': 'stairs between floors',
  'step.water': 'footstep in shallow water', 'step.wade': 'knee-deep wading', 'step.bridge': 'hollow planks over water', 'step.cave': 'cave stone with slap-back echo', 'step.leaves': 'dry leaves',
  'tool.till': 'soil settling into the furrow', 'tool.swing': 'tool swing through air', 'tool.net': 'bug net swish', 'crop.ready': 'crop ready to harvest', 'machine.start.wooden': '',
};
const human = (id: string) => {
  if (DESC[id]) return DESC[id];
  for (const [re, f] of RULES) { const m = id.match(re); if (m) return f(m); }
  return id.replace(/\./g, ' ').replace(/_/g, ' ');
};
const cell = (s: string) => s.replace(/\|/g, '/');

const groups = new Map<string, SfxDef[]>();
for (const d of [...sfx].sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))) {
  const g = d.id.split('.')[0];
  groups.set(g, [...(groups.get(g) ?? []), d]);
}
const lines: string[] = [];
lines.push(`${sfx.length} sfx, ${amb.length} ambience beds. Columns: id · seconds · flags (P = positional-friendly world sound, D = ducks music) · what it is.`, '');
lines.push('| id | s | | description |', '|---|---|---|---|');
for (const [, defs] of groups) {
  for (const d of defs) {
    const ui = d.tags?.some((t) => t === 'ui' || t === 'stinger' || t === 'voice' || t === 'story');
    const flags = `${ui ? '' : 'P'}${d.duck ? 'D' : ''}`;
    lines.push(`| \`${d.id}\` | ${sfxDuration(d).toFixed(2)} | ${flags} | ${cell(sc.get(d.id) ?? human(d.id))} |`);
  }
}
lines.push('', '| ambience | description |', '|---|---|');
for (const d of [...amb].sort((a, b) => a.id.localeCompare(b.id))) lines.push(`| \`${d.id}\` | ${cell(ac.get(d.id) ?? human(d.id))} |`);

const readme = join(ROOT, 'src/engine/audio/CATALOGUE.md');
writeFileSync(readme, ['# Audio id catalogue (generated: `npx vite-node dev/audio/catalogue.ts`)', '', ...lines, ''].join('\n'));
console.log(`wrote ${readme}: ${sfx.length} sfx, ${amb.length} ambience`);
