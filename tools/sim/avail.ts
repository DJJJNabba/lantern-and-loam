/**
 * Balance simulator — item availability. "On which day of the save can this player first hold item X?"
 * A fixed-point solver over every source in the real content (shops, crops, trees, forage, fish, traps, wild and
 * Depths nodes, monster drops, chests, geodes, machines, recipes, animals, smelting, rite and quest rewards), gated by
 * an archetype's progression `Timeline` (skills, hearts, deepest floor, tool tiers, buildings, flags) that the year
 * model produces. Rites are solved in the same loop: a set's reward and a lantern's flags arrive the day it completes.
 * Owner: balance.
 */
import type { Condition, CropDef } from '@/core/schema';
import type { Season } from '@/core/types';
import { DAYS, SEASONS, YEAR, dayOfSeason, matching, seasonOf, weatherProb, weekday, type Data } from './data';
import { winRate } from './fishing';
import { CRITTER_SPAWNS } from '@/content/items/wild_critters';

export const NEVER = 9999;
const HORIZON = YEAR * 2;

/** Progression assumptions of one archetype (first day each gate opens; NEVER if not within the horizon). */
export interface Timeline {
  name: string;
  skillAt(skill: string, level: number): number;
  heartsAt(npc: string, bonds: number): number;
  deepestAt(floor: number): number;
  toolAt(kind: string, tier: number): number;
  buildingAt(id: string): number;
  animalAt(species: string): number;
  /** Flags the timeline knows itself (depths bosses, farmhouse tiers, quest-set story flags). Rites add lantern flags. */
  flagAt(flag: string): number;
  questAt(id: string): number;
  /** Days a forage/fish item takes per unit once available (effort level): 1 = dedicated, 3 = casual. */
  effort: number;
}

export interface Source { kind: string; day: number; note: string }

export interface AvailResult {
  /** item → earliest day + how. */
  first: Map<string, Source>;
  /** rite set `rite/set` → day completable; lantern id → day lit. */
  setDay: Map<string, number>;
  litDay: Map<string, number>;
  flags: Map<string, number>;
}

/** First day ≥ from (within horizon) in `seasons`. */
function nextInSeasons(from: number, seasons: readonly Season[]): number {
  for (let d = Math.max(0, from); d < HORIZON; d++) if (seasons.includes(seasonOf(d))) return d;
  return NEVER;
}

/** Earliest day ≥ from at which a Condition can hold (static), and the expected extra wait for chance/weather/weekday. */
export function condDay(D: Data, c: Condition | undefined, from: number, tl: Timeline, flags: Map<string, number>): number {
  if (!c) return from;
  let d = from;
  const flagDay = (f: string) => Math.min(flags.get(f) ?? NEVER, tl.flagAt(f));
  if (c.flag) for (const f of Array.isArray(c.flag) ? c.flag : [c.flag]) d = Math.max(d, flagDay(f));
  if (c.hearts) d = Math.max(d, tl.heartsAt(c.hearts.npc, c.hearts.min ?? 0));
  if (c.skill) d = Math.max(d, tl.skillAt(c.skill.id, c.skill.min));
  if (c.quest && c.quest.state === 'done') d = Math.max(d, tl.questAt(c.quest.id));
  if (c.custom) {
    const a = Number(c.custom.args ?? 0);
    if (/deepest|floor_at_least/.test(c.custom.id)) d = Math.max(d, tl.deepestAt(a));
    if (c.custom.id === 'rained_yesterday') d += 0;
  }
  if (c.year !== undefined) d = Math.max(d, ((Array.isArray(c.year) ? c.year[0] : c.year) - 1) * YEAR);
  if (c.all) for (const x of c.all) d = Math.max(d, condDay(D, x, d, tl, flags));
  if (c.any) d = Math.max(d, Math.min(...c.any.map((x) => condDay(D, x, d, tl, flags))));
  if (d >= NEVER) return NEVER;
  if (c.season) d = nextInSeasons(d, Array.isArray(c.season) ? c.season : [c.season]);
  if (d >= NEVER) return NEVER;
  if (c.day !== undefined) {
    const [lo, hi] = Array.isArray(c.day) ? c.day : [c.day, c.day];
    let k = 0;
    while (k < HORIZON && (dayOfSeason(d) < lo || dayOfSeason(d) > hi || (c.season && !(Array.isArray(c.season) ? c.season : [c.season]).includes(seasonOf(d))))) { d++; k++; }
    if (k >= HORIZON) return NEVER;
  }
  if (c.dayOfWeek !== undefined) {
    const wd = Array.isArray(c.dayOfWeek) ? c.dayOfWeek : [c.dayOfWeek];
    let k = 0; while (!wd.includes(weekday(d)) && k < 7) { d++; k++; }
  }
  // expected waits for randomness (rotations roll daily; on a weekly shop the period is a week)
  if (c.chance !== undefined && c.chance > 0) d += Math.ceil((1 / c.chance - 1) * (c.dayOfWeek !== undefined ? 7 : 1));
  if (c.weather) d += Math.ceil(1 / Math.max(0.02, weatherProb(D, seasonOf(d), c.weather as string[])) - 1);
  return Math.min(d, NEVER);
}

/** Can a crop be sown on day d and ripen in season (or under glass)? Returns the ripe day or NEVER. */
function ripeIfSown(c: CropDef, d: number, glass: number): number {
  const g = c.stages.reduce((a, b) => a + b, 0);
  if (c.kind === 'bush') {
    // perennials: mature after g days, then first flush in a listed season
    return nextInSeasons(d + g, c.seasons);
  }
  if (!c.seasons.length || d >= glass) return d >= glass ? d + g : NEVER;
  for (let s = d; s < HORIZON; s++) {
    if (!c.seasons.includes(seasonOf(s))) continue;
    // consecutive window from s
    let end = s - (s % DAYS) + DAYS; while (c.seasons.includes(seasonOf(end)) && end < HORIZON) end += DAYS;
    if (s + g <= end) return s + g;
    s = end - 1;
  }
  return NEVER;
}

/** Solve item availability and rite completion for one timeline. */
export function solveAvailability(D: Data, tl: Timeline, opts: { iterations?: number } = {}): AvailResult {
  const first = new Map<string, Source>();
  const flags = new Map<string, number>();
  const setDay = new Map<string, number>();
  const litDay = new Map<string, number>();
  const get = (id: string) => first.get(id)?.day ?? NEVER;
  const offer = (id: string, day: number, kind: string, note: string): boolean => {
    if (!(day < NEVER)) return false;
    const d = Math.max(0, Math.ceil(day));
    const cur = first.get(id);
    if (!cur || d < cur.day) { first.set(id, { kind, day: d, note }); return true; }
    return false;
  };
  const ingDay = (ing: { id?: string; tag?: string; qty: number }) => {
    const ids = matching(D, ing);
    let best = NEVER; for (const i of ids) best = Math.min(best, get(i));
    return best;
  };
  const flagDay = (f: string) => Math.min(flags.get(f) ?? NEVER, tl.flagAt(f));
  const glassDay = () => Math.min(flagDay('farm.glasshouse'), flagDay('lantern.loam'), flagDay('rite.loam'));
  const station = (s: string | undefined): number => {
    switch (s) {
      case undefined: case 'hand': return 0;
      case 'workbench': return 0;
      case 'campfire': return 0;
      case 'kitchen': return Math.min(tl.buildingAt('farmhouse_kitchen'), get('kitchen_stove'));
      case 'tea_table': return get('tea_table');
      default: return get(s);
    }
  };
  const unlockDay = (u: NonNullable<typeof D.recipes[number]['unlock']> | undefined): number => {
    if (!u || u.default) return 0;
    const alts: number[] = [];
    if (u.skill) alts.push(tl.skillAt(u.skill.id, u.skill.level));
    if (u.hearts) alts.push(tl.heartsAt(u.hearts.npc, u.hearts.min));
    if (u.quest) alts.push(tl.questAt(u.quest));
    if (u.flag) alts.push(flagDay(u.flag));
    if (u.shop) alts.push(0); // recipe card bought from that shop (shop hours permitting)
    return alts.length ? Math.min(...alts) : NEVER;
  };
  // static, timeline-only sources (seeded once)
  const seedStatic = () => {
    for (const k of ['hoe_worn', 'watering_can_worn', 'axe_worn', 'pickaxe_worn', 'sickle_worn', 'fishing_rod_worn']) offer(k, 0, 'kit', 'starter kit');
    offer('radish_seeds', 0, 'kit', 'starter kit (15)');
    for (const [id] of [['mustard_greens_seeds'], ['scallion_seeds'], ['tea_kettlewick_seeds']]) offer(id!, 1, 'mail', 'posy_welcome');
    for (const t of ['copper', 'iron', 'silver', 'moonsteel'] as const) for (const k of ['hoe', 'watering_can', 'axe', 'pickaxe', 'sickle', 'fishing_rod']) {
      const tier = ['worn', 'copper', 'iron', 'silver', 'moonsteel'].indexOf(t);
      offer(`${k}_${t}`, tl.toolAt(k, tier), 'forge', 'tool upgrade');
    }
    // wild nodes (outdoor, regrow): base resources
    for (const n of D.nodes) {
      if (n.id.startsWith('depths.')) continue;
      const tier = n.tier ?? 0; const tool = n.tool;
      const t0 = tl.toolAt(tool, tier);
      for (const dr of n.drops) {
        const p = dr.chance ?? 1;
        const base = condDay(D, dr.when, t0, tl, flags);
        offer(dr.item, base + Math.ceil((1 / (p * 10) - 1) * tl.effort), 'node', n.id);
      }
    }
    // wild trees: felled drops (axe, any tier) and shake drops
    for (const t of D.trees) {
      if (t.kind === 'fruit') continue;
      for (const dr of [...t.drops, ...(t.shake ?? [])]) {
        const base = condDay(D, dr.when, 0, tl, flags);
        offer(dr.item, base + Math.ceil((1 / ((dr.chance ?? 1) * 4) - 1) * tl.effort), 'tree', t.id);
      }
      if (t.tap) offer(t.tap.item, Math.min(get('tapper'), NEVER) + t.tap.days, 'tap', t.id);
    }
    // junk
    for (const j of D.junk) offer(j.id, 0, 'junk', 'fishing junk');
  };

  const regionMaps = (where: string[]): string[] => {
    const maps: string[] = [];
    for (const w of where) { if (D.maps.some((m) => m.id === w)) maps.push(w); for (const m of D.maps) if (m.region === w && !m.id.startsWith('dev') && !m.id.startsWith('int')) maps.push(m.id); }
    return [...new Set(maps)];
  };
  const mapOpen = (m: string): number => {
    if (m === 'spirit_glade') return Math.min(flagDay('spirit_glade.open'), flagDay('cedarhush.spirit_paths'), flagDay('lantern.grove'));
    if (m === 'cloudgate') return flagDay('cloudgate.open');
    if (m === 'depths' || m === 'hollow_stair') return 0;
    return 0;
  };

  const pass = (): boolean => {
    let changed = false;
    const o = (id: string, day: number, kind: string, note: string) => { if (offer(id, day, kind, note)) changed = true; };
    // shops
    for (const s of D.shops) {
      const festival = s.id.startsWith('festival_') ? D.festivals.find((f) => `festival_${f.id}` === s.id) : null;
      const open = s.id === 'night_market' ? flagDay('lantern.craft') : 0;
      for (const e of s.stock) {
        let d = condDay(D, e.when, open, tl, flags);
        if (festival) { const fd = SEASONS.indexOf(festival.season) * DAYS + festival.day - 1; d = d <= fd ? fd : (d - fd < YEAR ? fd + YEAR : NEVER); }
        else if (s.closed && s.closed.length >= 5) { const openDays = [0, 1, 2, 3, 4, 5, 6].filter((w) => !s.closed!.includes(w)); let k = 0; while (!openDays.includes(weekday(d)) && k < 7) { d++; k++; } }
        o(e.item, d, 'shop', s.id);
      }
    }
    // crops (incl. bushes) from seeds
    for (const c of D.crops.values()) {
      const sd = get(c.seed); if (sd >= NEVER) continue;
      let gate = sd;
      if (c.kind === 'paddy') gate = Math.max(gate, tl.toolAt('hoe', 1));
      if (c.kind === 'log') gate = Math.max(gate, get('mushroom_log'));
      const glass = (c.tags ?? []).includes('glasshouse_only') || !c.seasons.length ? glassDay() : glassDay();
      if (!c.seasons.length) { o(c.produce, Math.max(gate, glass) + c.stages.reduce((a, b) => a + b, 0), 'crop', `${c.id} (glasshouse)`); continue; }
      o(c.produce, ripeIfSown(c, gate, (c.tags ?? []).includes('glasshouse_only') ? glass : Math.min(glass, NEVER)), 'crop', c.id);
    }
    // fruit trees from saplings
    for (const t of D.trees) {
      if (t.kind !== 'fruit' || !t.fruit || !t.sapling) continue;
      const sd = get(t.sapling); if (sd >= NEVER) continue;
      o(t.fruit.item, nextInSeasons(sd + t.stages.reduce((a, b) => a + b, 0), t.fruit.seasons), 'tree', t.id);
      for (const dr of t.shake ?? []) o(dr.item, condDay(D, dr.when, sd + t.stages.reduce((a, b) => a + b, 0), tl, flags), 'shake', t.id);
    }
    // forage
    for (const f of D.forage) {
      const maps = regionMaps(f.where); if (!maps.length) continue;
      const open = Math.min(...maps.map(mapOpen));
      let d = nextInSeasons(open, f.seasons);
      d = condDay(D, f.when, d, tl, flags);
      // rarity: weight share in its region's daily budget (~2 spawns/day/map seen) and the player's effort
      o(f.item, d + Math.ceil(tl.effort * 0.5), 'forage', f.id);
    }
    // fish (minSkill + win-rate gate) and traps
    for (const f of D.fish) {
      const seasons = f.seasons === 'all' ? SEASONS : f.seasons;
      let gate = tl.skillAt('fishing', f.minSkill ?? 0);
      for (let lv = f.minSkill ?? 0; lv <= 10; lv++) { if (winRate(f, lv, 'attentive', 8) >= 0.5) { gate = Math.max(gate, tl.skillAt('fishing', lv)); break; } if (lv === 10) gate = NEVER; }
      if (f.waters.every((w) => w === 'cave')) gate = Math.max(gate, tl.deepestAt(11));
      if (f.waters.every((w) => w === 'tarn_deep')) gate = Math.max(gate, Math.min(flagDay('tarn.ferry'), flagDay('lantern.stream')));
      if (f.legendary) gate = Math.max(gate, Math.min(flagDay('rite.stream'), flagDay('lantern.stream'), gate + 0));
      let d = nextInSeasons(gate, seasons);
      if (d >= NEVER) continue;
      const pw = f.weather ? weatherProb(D, seasonOf(d), f.weather as string[]) : 1;
      const cands = D.fish.filter((g) => g.waters.some((w) => f.waters.includes(w)) && (g.seasons === 'all' || g.seasons.includes(seasonOf(d))));
      const share = f.weight / Math.max(1, cands.reduce((a, g) => a + g.weight, 0));
      // ~8 landed fish per fishing session at that water; a session every `effort` days
      d += Math.ceil((1 / Math.max(0.02, pw) - 1) + (1 / Math.min(1, share * 8) - 1) * tl.effort);
      o(f.id, d, 'fish', f.waters.join('/'));
    }
    const trap = get('fish_trap');
    if (trap < NEVER) for (const t of D.trap) {
      let gate = trap + 1;
      if (t.waters.every((w) => w === 'cave')) gate = Math.max(gate, tl.deepestAt(11));
      const share = t.weight / Math.max(1, D.trap.filter((x) => x.waters.some((w) => t.waters.includes(w))).reduce((a, x) => a + x.weight, 0));
      o(t.id, gate + Math.ceil(1 / share - 1), 'trap', t.waters.join('/'));
    }
    // Depths nodes, monsters, chests (floors × deepest reached; ~25 rocks, ~12 kills per floor; ~6 floors per visit)
    for (const n of D.nodes) {
      if (!n.id.startsWith('depths.')) continue;
      const lo = Math.min(...(n.spawn ?? [{ floors: [1, 10] as [number, number], weight: 1 }]).map((s) => s.floors?.[0] ?? biomeFloor(D, s.biome?.[0])));
      const gate = Math.max(tl.deepestAt(lo), tl.toolAt('pickaxe', n.tier ?? 0), lo > 30 ? flagDay('rite.stone') : 0);
      if (gate >= NEVER) continue;
      for (const dr of n.drops) {
        const p = dr.chance ?? 1;
        o(dr.item, gate + Math.ceil((1 / Math.min(1, p * 25) - 1) * 2), 'depths-node', n.id);
      }
    }
    for (const m of D.monsters) {
      const lo = Math.min(...(m.spawn ?? []).map((s) => s.floors?.[0] ?? biomeFloor(D, s.biome?.[0])), m.boss ? bossFloor(m.id) : 99);
      if (!(lo < 99)) continue;
      const gate = Math.max(tl.deepestAt(lo), lo > 30 ? flagDay('rite.stone') : 0);
      if (gate >= NEVER) continue;
      for (const dr of m.drops) { const p = dr.chance ?? 1; o(dr.item, gate + Math.ceil((1 / Math.min(1, p * (m.boss ? 1 : 12)) - 1) * 2), m.boss ? 'boss' : 'monster', m.id); }
    }
    for (const [biome, t] of Object.entries(D.chests)) {
      const b = D.biomes.find((x) => x.id === biome); if (!b) continue;
      const gate = Math.max(tl.deepestAt(b.floors[0]), b.floors[0] > 30 ? flagDay('rite.stone') : 0); if (gate >= NEVER) continue;
      const tot = t.entries.reduce((a, e) => a + e.weight, 0);
      const chestsPerVisit = 6 * Number(b.gen?.chestChance ?? 0.15);
      for (const e of t.entries) o(e.item, gate + Math.ceil((1 / Math.min(1, (e.weight / tot) * t.rolls * chestsPerVisit) - 1) * 2), 'chest', biome);
    }
    for (const [egg, rows] of Object.entries(D.geodes)) {
      const ed = get(egg); if (ed >= NEVER) continue;
      const tot = rows.reduce((a, r) => a + r.weight, 0);
      for (const r of rows) o(r.item, ed + Math.ceil((tot / r.weight) / 6), 'geode', egg); // ~6 eggs a visit
    }
    // smelting
    for (const s of D.smelting) {
      const d = Math.max(get('furnace'), get(s.ore), get('coal')); o(s.bar, d + 1, 'furnace', s.ore);
    }
    // machines (machine item must be held: recipe or shop)
    for (const m of D.machines) {
      const item = m.id.replace(/^machine\./, '');
      const md = get(item); if (md >= NEVER) continue;
      const fuel = m.fuel ? ingDay(m.fuel) : 0;
      for (const p of m.processes) {
        let d = Math.max(md, fuel, ingDay(p.input), ...(p.extra ?? []).map(ingDay));
        if (d >= NEVER) continue;
        d += Math.ceil(p.minutes / 1440);
        o(p.output.id, d, 'machine', m.id);
      }
      if (item === 'bee_hive') { o('wild_honey', md + 4, 'machine', 'bee_hive'); o('honey', md + 4, 'machine', 'bee_hive'); }
    }
    // recipes
    for (const r of D.recipes) {
      const d = Math.max(unlockDay(r.unlock), station(r.station), ...r.inputs.map(ingDay));
      if (d < NEVER) o(r.output.id, d, r.kind, r.id);
    }
    // animals
    for (const a of D.animals) {
      const ad = tl.animalAt(a.id); if (ad >= NEVER) continue;
      const tool = a.collect === 'pail' ? get('milk_pail') : a.collect === 'shears' ? get('shears') : 0;
      o(a.product, Math.max(ad + a.matureDays + a.productDays, tool), 'animal', a.id);
      if (a.deluxeProduct) o(a.deluxeProduct, Math.max(ad + a.matureDays + 24, tool), 'animal', `${a.id} (deluxe)`);
    }
    // quest rewards (story quests keyed to lantern progress), and mail attachments
    const questDay = (id: string): number => {
      const eight = flags.get('cloudgate.open') ?? NEVER;
      if (id === 'eight_lights') return eight;
      if (id === 'tillys_cairn') return eight < NEVER ? eight + 2 : NEVER;
      return tl.questAt(id);
    };
    const mailQuest = new Map<string, string>();
    for (const q of D.quests) for (const r of q.rewards) if (r.type === 'mail') mailQuest.set(r.id, q.id);
    for (const q of D.quests) {
      const qd = questDay(q.id); if (qd >= NEVER) continue;
      for (const r of q.rewards) if (r.type === 'item') o(r.id, qd, 'quest', q.id);
    }
    for (const m of D.mail) {
      const md = m.when ? condDay(D, m.when, 0, tl, flags) : questDay(mailQuest.get(m.id) ?? '');
      if (md >= NEVER) continue;
      for (const r of m.attachments ?? []) if (r.type === 'item') o(r.id, md, 'mail', m.id);
    }
    // critters (bug net from the Pantry or Juno)
    const net = get('bug_net');
    if (net < NEVER) for (const c of CRITTER_SPAWNS) {
      const maps = regionMaps(c.where); if (!maps.length) continue;
      o(c.item, condDay(D, c.when, nextInSeasons(net, c.seasons), tl, flags) + Math.ceil(tl.effort), 'critter', c.where.join('/'));
    }
    // rites: sets complete when their items are in hand; lanterns when all sets are
    for (const rite of D.rites) {
      let all = 0;
      for (const s of rite.offerings) {
        const days = s.items.map((it) => {
          const base = ingDay(it);
          return base + (it.qty > 1 ? qtyDelay(D, it, base, tl) : 0) + ((it as { quality?: number }).quality ? qualityDelay(it, tl) : 0);
        }).sort((a, b) => a - b);
        const need = s.need ?? s.items.length;
        let d = Math.ceil(days[need - 1] ?? NEVER);
        if (rite.requires) for (const r of rite.requires) d = Math.max(d, litDay.get(r) ?? NEVER);
        const key = `${rite.id}/${s.id}`;
        if (d < (setDay.get(key) ?? NEVER)) { setDay.set(key, d); changed = true; }
        if (s.reward?.type === 'item') o(s.reward.id, d, 'rite-set', key);
        all = Math.max(all, d);
      }
      if (all < (litDay.get(rite.id) ?? NEVER)) {
        litDay.set(rite.id, all); changed = true;
        for (const f of [rite.flag ?? `rite.${rite.id}`, `lantern.${rite.id}`, ...BOONS[rite.id] ?? []]) if (all < (flags.get(f) ?? NEVER)) flags.set(f, all + 1);
        for (const r of rite.rewards) if (r.type === 'item') o(r.id, all + 1, 'rite', rite.id);
      }
    }
    const lit = [...litDay.values()].filter((d) => d < NEVER).sort((a, b) => a - b);
    if (lit.length >= 8 && lit[7]! + 1 < (flags.get('cloudgate.open') ?? NEVER)) { flags.set('cloudgate.open', lit[7]! + 1); changed = true; }
    return changed;
  };

  seedStatic();
  for (let i = 0; i < (opts.iterations ?? 40); i++) if (!pass()) break;
  return { first, setDay, litDay, flags };
}

/** Boon flags set by each relighting (src/systems/rites/README.md). */
export const BOONS: Record<string, string[]> = {
  loam: ['farm.glasshouse'], leaf: ['recipe.tea_shed', 'farm.mist_gentle', 'tea.rare_cultivars'], stream: ['tarn.ferry'],
  grove: ['cedarhush.spirit_paths', 'spirit_glade.open'], hearth: ['steamrest.hot', 'steamrest.bathhouse'], stone: ['depths.lower'],
  herd: ['pasture.upper_meadow', 'ranch.silk', 'ranch.deluxe'], craft: ['kettlewick.night_market'], moon: ['mist.silver', 'finale.done'],
};

function biomeFloor(D: Data, biome?: string): number {
  return D.biomes.find((b) => b.id === biome)?.floors[0] ?? 99;
}
function bossFloor(id: string): number {
  return ({ brine_crock: 10, old_gutterwhisker: 20, unlit_keeper: 30, fogwright: 40, old_kilnback: 50, delving_dream: 60 } as Record<string, number>)[id] ?? 99;
}

/** Extra days to gather `qty` of an ingredient once the first one is in hand (accumulation at the player's effort). */
export function qtyDelay(D: Data, ing: { id?: string; tag?: string; qty: number }, base: number, tl: Timeline): number {
  if (base >= NEVER) return 0;
  const ids = matching(D, ing);
  const it = ids.length ? D.items.get(ids[0]!) : undefined;
  const cat = it?.category;
  // per-day units a player collects of this kind while pursuing it
  const rate = ing.tag ? 4 : cat === 'resource' ? 40 : cat === 'crop' || cat === 'flower' ? 6 : cat === 'forage' ? 1.2 : cat === 'fish' ? 1 : cat === 'ore' ? 15 : 2;
  return Math.ceil(((ing.qty - 1) / rate) * tl.effort);
}
/** Quality slots: fine needs some Farming/fertilizer; superb usually needs fertilizer or mist. */
function qualityDelay(it: { quality?: number }, tl: Timeline): number {
  return (it.quality ?? 0) >= 2 ? 7 * tl.effort : 3 * tl.effort;
}
