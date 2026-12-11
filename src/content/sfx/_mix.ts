/**
 * Mix pass trims (dB) per id, measured by `dev/audio/mix-report.ts` against the class targets in the audio README
 * (UI ~-13 dBFS peak, commonest UI/steps ~-17..-19, tools ~-8, world ~-11, stingers ~-10, beds ~-36 dBFS RMS).
 * Content files wrap their default export in mixSfx()/mixAmb(); the recipe itself stays readable and the trims stay
 * in one auditable place. Re-run the report after changing a recipe and adjust its trim (or delete it).
 */
import type { AmbienceDef, SfxDef } from '@/core/schema/audio';

export const SFX_TRIM: Record<string, number> = {
  // in-context pass (audio-wiring, dev/audio/wiring-mix.ts): repeated in play -> quieter than their one-shot class
  'player.heartbeat': -4,
  'combat.hurt': 3.5, 'monster.die': 4, 'weapon.blade': 4.5, 'weapon.staff': 3, 'weapon.sickle': 5.5,
  'weapon.fist': 10, 'hit.ghost': 11, 'hit.crit': -2.5, 'player.dodge': 3, 'monster.earthy.idle': -4,
  'monster.earthy.windup': -3, 'monster.wet.alert': 3.5, 'monster.wet.die': 5, 'monster.lantern.idle': 8,
  'monster.lantern.alert': 11.5, 'monster.lantern.windup': 8.5, 'monster.lantern.attack': 6.5,
  'monster.lantern.die': 9, 'monster.crystal.idle': 5, 'monster.crystal.alert': 8.5, 'monster.crystal.windup': 6,
  'monster.crystal.attack': 3, 'monster.crystal.die': 9, 'monster.ember.idle': -6.5, 'monster.ember.alert': -4,
  'monster.ember.windup': -4.5, 'monster.dream.idle': 4.5, 'monster.dream.alert': 8.5, 'monster.dream.windup': 5.5,
  'monster.dream.attack': 6.5, 'monster.dream.die': 6.5, 'projectile.launch': 7.5, 'projectile.impact': 5,
  'projectile.ring': 7.5, 'telegraph.tick': 6, 'telegraph.warn': 10, 'boss.intro': -3, 'depths.ladder': 6,
  'depths.descend': 4, 'depths.waypoint': 5, 'depths.chest': 4, 'hazard.drip': -4, 'hazard.rumble': 3,
  'hazard.steam': 10, 'hazard.ember': 7.5, 'animal.hen': 11, 'animal.duck': 5, 'animal.goat': 9.5, 'animal.bees': 5,
  'animal.moth': 14, 'animal.koi': 3, 'animal.pet': 5, 'animal.happy': 4.5, 'animal.sad': 5, 'animal.eat': 14,
  'animal.cat': 6, 'bird.owl': 3, 'bird.heron': 3.5, 'animal.frog': 11, 'bird.song': 4, 'bird.song.2': 3.5,
  'insect.cicada': 5, 'insect.firefly': 12.5, 'harvest.quality': 6.5, 'seed.plant': 9, 'fertilizer.spread': 10,
  'crop.ready': 5.5, 'crop.wither': 7, 'weeds.pull': 14, 'weeds.cut': 12, 'flume.start': 5, 'flume.tick': 6,
  'flume.stop': 5.5, 'paddy.slosh': 3.5, 'paddy.flood': 12, 'sprinkler.spray': 11.5, 'crow.flee': 14,
  'scare.chime': 9.5, 'coin.medium': 2.5, 'coin.large': 3.5, 'shop.sell': 3.5, 'shop.bell': 7.5, 'item.get.key': 6.5,
  'toast.bad': 4, 'toast.info': 4, 'banner.in': 6.5, 'banner.out': 14, 'quest.start': 6, 'mail.arrive': 5.5,
  'mail.open': 13, 'level.up': 3, 'achievement': 5, 'energy.empty': 3, 'energy.restore': 2.5, 'buff.gain': 12,
  'buff.end': 14, 'day.flourish': -4, 'day.thud': -4.5, 'day.morning': 4, 'day.late': 14, 'tool.rod.cast': 7,
  'tool.reel': 10.5, 'tool.bite': 3, 'fish.cast': 6, 'fish.nibble': 8, 'fish.bite': -3, 'fish.reel': 9.5,
  'fish.strain': 14, 'fish.snap': 2.5, 'fish.slack': 9.5, 'fish.splash': 11, 'fish.catch.large': 4.5,
  'fish.catch.legendary': 3, 'fish.escape': 2.5, 'fish.treasure': 5.5, 'res.rustle': 4, 'foliage.rustle': 7.5,
  'res.thud': -6, 'res.forage': 4.5, 'res.net': 11.5, 'res.tap': 7.5, 'res.flutter': 14, 'step.grass': 3, 'step.sand': 8,
  'step.wade': -5.5, 'step.bridge': -5, 'step.leaves': 7.5, 'rite.open': 10, 'rite.kindle': 4, 'rite.bloom': 11.5,
  'rite.boon': 6.5, 'rite.fox': 7.5, 'rite.bell': 4, 'rite.thump': -4, 'rite.relight': 6.5, 'warden.loam': 8,
  'warden.leaf': 9.5, 'warden.stream': 10, 'warden.grove': 10.5, 'warden.hearth': 6, 'warden.stone': 4,
  'warden.herd': 12, 'warden.craft': 12, 'warden.moon': 6.5, 'spirit.mote': 11.5, 'mist.part': 14,
  'letter.unfold': 14, 'festival.clap': 9.5, 'festival.cheer': 13.5, 'lantern.float': 10, 'tool.till': 12,
  'tool.water': 8, 'tool.water.empty': 4, 'tool.water.refill': 5.5, 'tool.axe': -3, 'tool.axe.1': -3.5,
  'tool.axe.2': -4.5, 'tool.axe.3': -3.5, 'tree.creak': 12.5, 'tree.fall': 12, 'tree.thud': -6, 'tool.pick': 2.5,
  'tool.sickle': 10, 'tool.swing': 9, 'tool.charge': 8.5, 'tool.charge.full': 8, 'tool.shears': 14, 'tool.pail': 14,
  'tool.brush': 14, 'tool.net': 14, 'ui.click': -6, 'ui.open': -3.5, 'ui.tab': -3.5, 'ui.error': -3,
  'ui.confirm': -5, 'ui.coin': -4, 'ui.page': 7, 'ui.pick': -2.5, 'ui.drop': -2.5, 'ui.sort': 6, 'ui.scroll': 14,
  'ui.say': 7, 'ui.advance': 8.5, 'ui.choice.move': 4, 'ui.save': 8.5, 'ui.unfold': 14, 'ui.type': 5,
  'voice.low': -2.5, 'voice.gruff': -8, 'voice.calm': -3, 'item.place': -4, 'item.eat': 10.5, 'door.open': 3.5,
  'door.close': -3, 'door.locked': 7.5, 'door.slide': 7.5, 'door.curtain': 13, 'gate.open': 5.5, 'gate.close': 5,
  'chest.close': -3, 'mine.enter': 3.5, 'lantern.light': 5, 'lantern.ignite': 9, 'lantern.out': 14,
  'campfire.light': 4.5, 'forge.bellows': 10.5, 'forge.quench': 10.5, 'forge.upgrade': 6, 'kettle.boil': 10,
  'tea.pour': 12.5, 'cook.sizzle': 12.5, 'cook.chop': 5, 'cook.steam': 14, 'cook.lid': 5.5, 'cook.stir': 14,
  'cook.done': 3, 'machine.start': 3, 'machine.start.wooden': 3, 'machine.done.wooden': 3.5,
  'machine.start.metal': -2.5, 'machine.done.metal': 6.5, 'machine.start.press': 10.5, 'machine.start.loom': 5,
  'machine.done.loom': 6, 'well.winch': 7.5, 'bell.hand': 9.5, 'chime.gust': 3.5, 'chimes.tobin': 4,
  'water.bubbles': 4.5, 'hotspring.bubble': 4, 'splash.small': 4.5, 'splash.medium': 3.5, 'ferry.creak': 14,
  // systems' ids added later
  'combat.boss': 4, 'combat.chime': 8, 'combat.crit': -2.5, 'combat.dodge': 7, 'combat.hook': 6.5, 'combat.shot': 6.5,
  'combat.victory': 6.5, 'ranch.pet': 5, 'ranch.milk': 12.5, 'ranch.shear': 14, 'ranch.fill': 12,
};

export const AMB_TRIM: Record<string, number> = {
  'rain.heavy': -6.5, 'waterfall': -7, 'crickets': 4, 'frogs': -2.5, 'fire': -4, 'cave.drips': 3.5, 'bamboo': 4.5,
  'chimes': 13.5, 'wind.strong': -4, 'river': -7, 'birds.spring': -5.5, 'birds.winter': 5.5, 'cicadas': 14,
  'fireflies': 8, 'paddies': 3, 'forge': -5, 'teahouse': 11.5, 'inn': 9.5, 'festival': 5, 'cave.earthy': 3,
  'cave.wet': 4.5, 'cave.stone': 6, 'cave.crystal': 8.5,
};

const MAX = 1.5;
const db = (d: number) => Math.pow(10, d / 20);

/** Apply a trim to an sfx: raise/lower def gain; overflow above 1.5 is pushed into the layer gains. */
export function trimSfx<T extends Omit<SfxDef, 'id'>>(def: T, dB: number): T {
  if (!dB) return def;
  let g = (def.gain ?? 0.7) * db(dB);
  let k = 1;
  if (g > MAX) { k = g / MAX; g = MAX; }
  return { ...def, gain: Math.round(g * 1000) / 1000, layers: k === 1 ? def.layers : def.layers.map((L) => ({ ...L, gain: Math.min(MAX, Math.round((L.gain ?? 0.5) * k * 1000) / 1000) })) };
}

export function mixSfx(defs: SfxDef[]): SfxDef[] { return defs.map((d) => trimSfx(d, SFX_TRIM[d.id] ?? 0)); }

export function mixAmb(defs: AmbienceDef[]): AmbienceDef[] {
  return defs.map((d) => {
    const t = AMB_TRIM[d.id];
    if (!t) return d;
    let g = (d.gain ?? 0.7) * db(t);
    let k = 1;
    if (g > MAX) { k = g / MAX; g = MAX; }
    return {
      ...d, gain: Math.round(g * 1000) / 1000,
      beds: k === 1 ? d.beds : d.beds?.map((b) => ({ ...b, gain: Math.min(MAX, (b.gain ?? 0.5) * k) })),
      events: k === 1 ? d.events : d.events?.map((e) => ({ ...e, gain: [e.gain?.[0] ?? 1, e.gain?.[1] ?? 1].map((x) => Math.min(MAX * 2, x * k)) as [number, number] })),
    };
  });
}
