/**
 * Villager activities: what a `doing` (cast.md Appendix A) LOOKS like at a schedule stop - a hand prop, small looping
 * particles and a quiet positional sound. PURE table + selection (unit-tested); the per-frame view is
 * activity-view.ts. Unknown `doing` values return null = the npc system's plain idle/anim (graceful fallback).
 */

/** Where on the villager something attaches. */
export type Attach = 'hand' | 'front' | 'lap' | 'head' | 'pole' | 'ground';

export interface PropSpec {
  sprite: string;
  /** Anim name on the sprite (looped on the villager's own clock), else `frame`. */
  anim?: string;
  frame?: number;
  /** Alternate frames at this rate (simple 2-frame strokes) when no anim. */
  fps?: number;
  frames?: number[];
  at: Attach;
  dx?: number;
  dy?: number;
  /** Bob amplitude in px (stirring, drinking). */
  bob?: number;
}

export interface EmitSpec {
  preset: string;
  /** Emit at the nearest object whose type contains this word (within 2 tiles) instead: the anvil, the pot. */
  near?: string;
  /** Seconds between puffs (random in range). */
  every: [number, number];
  at: Attach;
  count?: number;
  scale?: number;
  dy?: number;
  /** Synced to the `use` work rhythm (impact frame) instead of `every`. */
  beat?: boolean;
}

export interface SoundSpec {
  ids: readonly string[];
  every: [number, number];
  volume: number;
  /** Only within this many tiles of the local player. */
  hearing: number;
  beat?: boolean;
}

export interface Activity {
  id: string;
  prop?: PropSpec;
  emit?: EmitSpec[];
  sound?: SoundSpec;
  /** Fishing: a line + float on the water in front. */
  float?: boolean;
  /** Children chasing each other around their stop (local theatre). */
  tag?: boolean;
  /** Occasional emote bubble ids. */
  emote?: { ids: readonly string[]; every: [number, number] };
}

export interface ActivityCtx {
  npc: string;
  map: string;
  spot?: string;
  /** NpcDef.age ('child' plays tag). */
  age?: string;
}

const SMITHS = new Set(['hale', 'tobin', 'garrick']);
const COOKS = new Set(['maribel', 'berto', 'ysolde', 'posy']);

const A = (a: Activity): Activity => a;

export const ACTIVITIES: Readonly<Record<string, Activity>> = {
  sweep: A({ id: 'sweep', prop: { sprite: 'living.broom', at: 'front', fps: 2.2, frames: [0, 1], dy: 1 }, emit: [{ preset: 'dust', every: [0.5, 0.9], at: 'front', count: 2, scale: 0.6 }], sound: { ids: ['foliage.rustle', 'res.rustle'], every: [1.6, 2.6], volume: 0.25, hearing: 7 } }),
  hammer_forge: A({ id: 'hammer_forge', emit: [{ preset: 'sparks', every: [1, 1], at: 'front', count: 5, scale: 0.7, beat: true, near: 'anvil' }], sound: { ids: ['forge.hammer'], every: [1, 1], volume: 0.45, hearing: 12, beat: true } }),
  hammer_wood: A({ id: 'hammer_wood', emit: [{ preset: 'woodchips', every: [1, 1], at: 'front', count: 2, scale: 0.6, beat: true }], sound: { ids: ['build.hammer'], every: [1, 1], volume: 0.35, hearing: 10, beat: true } }),
  carve: A({ id: 'carve', emit: [{ preset: 'woodchips', every: [1.2, 2.2], at: 'hand', count: 1, scale: 0.5 }], sound: { ids: ['res.tap', 'build.hammer'], every: [3, 6], volume: 0.18, hearing: 6 } }),
  saw: A({ id: 'saw', emit: [{ preset: 'sawdust', every: [0.5, 0.8], at: 'front', count: 2, scale: 0.6 }], sound: { ids: ['res.crack'], every: [4, 7], volume: 0.2, hearing: 8 } }),
  stir: A({ id: 'stir', prop: { sprite: 'living.bowl', at: 'front', dy: -2, bob: 1 }, emit: [{ preset: 'steam', every: [0.35, 0.6], at: 'front', count: 2, scale: 1, dy: -8 }], sound: { ids: ['cook.stir', 'cook.sizzle'], every: [3.5, 6.5], volume: 0.3, hearing: 8 } }),
  cook: A({ id: 'cook', emit: [{ preset: 'steam', every: [0.7, 1.2], at: 'front', count: 1, scale: 0.7, dy: -6 }], sound: { ids: ['cook.chop', 'cook.lid', 'cook.stir'], every: [4, 8], volume: 0.25, hearing: 7 } }),
  brew: A({ id: 'brew', prop: { sprite: 'living.cup', at: 'hand' }, emit: [{ preset: 'steam', every: [0.8, 1.4], at: 'front', count: 1, scale: 0.6, dy: -4 }], sound: { ids: ['tea.pour', 'kettle.boil'], every: [7, 12], volume: 0.25, hearing: 7 } }),
  serve: A({ id: 'serve', prop: { sprite: 'living.cup', at: 'hand' }, emit: [{ preset: 'steam', every: [1.4, 2.4], at: 'hand', count: 1, scale: 0.4, dy: -3 }], sound: { ids: ['tea.pour'], every: [9, 16], volume: 0.2, hearing: 6 } }),
  read: A({ id: 'read', prop: { sprite: 'living.book', at: 'lap', fps: 0.25, frames: [0, 0, 0, 1] } }),
  write: A({ id: 'write', prop: { sprite: 'living.paper', at: 'lap' } }),
  tend: A({ id: 'tend', prop: { sprite: 'living.can', at: 'hand', frame: 1 }, emit: [{ preset: 'water', every: [0.6, 1], at: 'front', count: 3, scale: 0.6 }], sound: { ids: ['tool.water'], every: [3.5, 6], volume: 0.18, hearing: 6 } }),
  fish: A({ id: 'fish', float: true, sound: { ids: ['fish.plop', 'fishing.plop'], every: [10, 18], volume: 0.25, hearing: 8 } }),
  drink_tea: A({ id: 'drink_tea', prop: { sprite: 'living.cup', at: 'hand', dy: -1, bob: 1 }, emit: [{ preset: 'steam', every: [1.6, 2.6], at: 'hand', count: 1, scale: 0.35, dy: -3 }], sound: { ids: ['item.drink'], every: [14, 24], volume: 0.15, hearing: 4 } }),
  eat: A({ id: 'eat', prop: { sprite: 'living.bowl', at: 'hand', bob: 1 }, emit: [{ preset: 'steam', every: [1.8, 3], at: 'head', count: 1, scale: 0.45, dy: 14 }], sound: { ids: ['item.eat'], every: [9, 15], volume: 0.15, hearing: 4 } }),
  play_chess: A({ id: 'play_chess', prop: { sprite: 'living.board', at: 'ground', dy: 10 }, sound: { ids: ['item.place'], every: [6, 11], volume: 0.15, hearing: 5 }, emote: { ids: ['idea', 'question'], every: [18, 32] } }),
  sleep: A({ id: 'sleep', emit: [{ preset: 'zzz', every: [2.8, 4.2], at: 'head', count: 1, scale: 0.8 }] }),
  sing: A({ id: 'sing', emit: [{ preset: 'notes', every: [1.2, 2.2], at: 'head', count: 1, scale: 0.7 }] }),
  pray: A({ id: 'pray', emit: [{ preset: 'glow_motes', every: [2.5, 4], at: 'hand', count: 2, scale: 0.6 }] }),
  light_lanterns: A({ id: 'light_lanterns', emit: [{ preset: 'ember', every: [1.4, 2.4], at: 'pole', count: 2, scale: 0.5 }] }),
  light_candles: A({ id: 'light_candles', emit: [{ preset: 'ember', every: [2, 3.2], at: 'hand', count: 1, scale: 0.4 }] }),
  feed: A({ id: 'feed', emit: [{ preset: 'seeds', every: [1.2, 2], at: 'front', count: 3, scale: 0.6 }], sound: { ids: ['fertilizer.spread'], every: [5, 9], volume: 0.15, hearing: 5 } }),
  tidy: A({ id: 'tidy', emit: [{ preset: 'dust', every: [1.4, 2.4], at: 'front', count: 1, scale: 0.5 }] }),
  wash: A({ id: 'wash', emit: [{ preset: 'splash', every: [1, 1.8], at: 'front', count: 2, scale: 0.5 }], sound: { ids: ['splash.small'], every: [3, 6], volume: 0.18, hearing: 6 } }),
  forage: A({ id: 'forage', emit: [{ preset: 'leaves', every: [2.5, 4], at: 'front', count: 1, scale: 0.6 }], sound: { ids: ['res.rustle'], every: [4, 7], volume: 0.18, hearing: 6 } }),
  paint: A({ id: 'paint', prop: { sprite: 'living.paper', at: 'hand' } }),
  chat: A({ id: 'chat', emote: { ids: ['happy', 'music', 'question'], every: [16, 30] } }),
  gossip: A({ id: 'gossip', emote: { ids: ['exclaim', 'happy', 'question'], every: [12, 22] } }),
  play: A({ id: 'play', tag: true }),
  dig: A({ id: 'dig', emit: [{ preset: 'dirt', every: [1, 1], at: 'front', count: 3, scale: 0.6, beat: true }], sound: { ids: ['tool.hoe', 'tool.till'], every: [1, 1], volume: 0.2, hearing: 6, beat: true } }),
  warm: A({ id: 'warm', emit: [{ preset: 'ember', every: [2.5, 4], at: 'front', count: 1, scale: 0.4 }] }),
  stargaze: A({ id: 'stargaze', emote: { ids: ['idea'], every: [25, 45] } }),
};

/** doing -> table key (synonyms). */
const ALIAS: Readonly<Record<string, string>> = {
  study: 'read', teach: 'read', mark: 'write', sort_mail: 'write', catalogue: 'write', copy_inscription: 'write', draw: 'paint',
  plan_route: 'write', inspect: 'read', bake: 'cook', grind: 'cook', chop: 'carve', mend: 'hammer_wood', nap: 'sleep',
  perform: 'sing', rehearse: 'sing', bless: 'pray', feed_ducks: 'feed', feed_birds: 'feed', leave_food: 'feed',
  water: 'tend', pick_tea: 'forage', tell_tales: 'chat', hold_court: 'chat', brag: 'gossip', argue: 'gossip',
  grumble: 'gossip', critique: 'gossip', fill_oil: 'light_candles', catch_frogs: 'play', splash: 'play', throw_snow: 'play',
  deliver: 'write', post_notice: 'write', count_stock: 'write', judge: 'write', shop: 'gossip', haggle: 'gossip', sell: 'chat',
  catch_bugs: 'forage', herd: 'sing', herd_ducks: 'sing', count_goats: 'sing', read_sky: 'stargaze', read_mist: 'stargaze',
  count_fireflies: 'stargaze', clean: 'tidy', treat: 'tidy', plant: 'dig', dig_bait: 'dig', shovel: 'dig', milk: 'feed',
  release_owl: 'feed', hang_chimes: 'hammer_wood', arm_wrestle: 'gossip', knit: 'read', warm: 'warm',
};

/** Plain-idle doings: the npc system's pose says it all (sitting, watching, waiting). Listed for coverage checks. */
export const IDLE_DOINGS: ReadonlySet<string> = new Set(['sit', 'stand', 'walk', 'absent', 'wait', 'watch', 'look_out', 'listen', 'rest', 'hide', 'patrol', 'climb', 'run', 'get_lost', 'swim', 'help', 'work', 'cast']);

/**
 * The activity for a villager at a stop, or null (plain idle). Context picks variants: a smith's hammer rings on the
 * anvil with sparks, anyone else's knocks timber; the cooks stir a pot; children at `play` chase each other.
 */
export function pickActivity(doing: string | undefined, c: ActivityCtx): Activity | null {
  if (!doing || doing === 'walk' || doing === 'absent' || doing === 'stand' || doing === 'wait') return null;
  if (doing === 'hammer') {
    const forge = SMITHS.has(c.npc) || /smithy|forge|anvil/.test(`${c.map} ${c.spot ?? ''}`);
    return ACTIVITIES[forge ? 'hammer_forge' : 'hammer_wood'];
  }
  if (doing === 'cook' && (COOKS.has(c.npc) || /noodle|stove|pot|kitchen|hearth/.test(c.spot ?? ''))) return ACTIVITIES.stir;
  const key = ALIAS[doing] ?? doing;
  const a = ACTIVITIES[key];
  if (!a) return null;
  // grown-ups at `play` keep the rig's cheer anim - except the teacher joining the children's game in the yard
  if (a.tag && c.age !== 'child' && !/^school\./.test(c.spot ?? '')) return null;
  return a;
}

/** Hand-ish attach point in px from the feet for a facing (character rig `meta.hand`, 24x32 frames). */
export function attachOffset(at: Attach, facing: string): [number, number] {
  const side = facing === 'left' ? -1 : facing === 'right' ? 1 : 0;
  switch (at) {
    case 'hand': return facing === 'up' ? [-5, -7] : facing === 'down' ? [5, -7] : [side * 6, -8];
    case 'front': return facing === 'up' ? [0, -10] : facing === 'down' ? [0, 4] : [side * 11, 0];
    case 'lap': return facing === 'up' ? [0, -9] : facing === 'down' ? [0, -6] : [side * 4, -7];
    case 'head': return [side * 2, -30];
    case 'pole': return facing === 'up' ? [-6, -36] : facing === 'down' ? [6, -36] : [side * 10, -34];
    case 'ground': return facing === 'up' ? [0, -14] : facing === 'down' ? [0, 12] : [side * 14, 2];
  }
}
