/**
 * Balance simulator — the year model. Plays an archetype day by day through year one (and year two) on the real
 * content: energy and time budgets, field plantings by season with real growth/yield/prices, machines and their
 * real processes, animals (real AnimalDefs, ranching affection constants), tea bushes and the tea chain, forage and
 * fishing hours (fishing.ts plays the real tension minigame), Depths visits floor by floor (combat.ts), skills from
 * the real xp curve and award rules, friendships from the npc constants, tool upgrades from TOOL_UPGRADES, buildings
 * from the BuildingDefs, quest money, and lantern offerings solved by avail.ts. Owner: balance.
 */
import type { CropDef } from '@/core/schema';
import type { Season } from '@/core/types';
import { DAYS, SEASONS, YEAR, dayOfSeason, price, seasonOf, shopPrice, weekday, type Data } from './data';
import { routesFor } from './econ';
import { bestFishingHour, rodTierAt } from './fishing';
import { floorModel, EXPECTED_GEAR } from './combat';
import { NEVER, solveAvailability, type AvailResult, type Timeline } from './avail';
import type { Archetype } from './archetypes';
import { TERRACE_JOBS } from '@/content/buildings/_terraces';

export const SKILLS = ['farming', 'foraging', 'fishing', 'delving', 'combat', 'teacraft'] as const;
type Skill = typeof SKILLS[number];

/** Terrace wall jobs (Ilka): costs live in content (src/content/buildings/_terraces.ts) since the final wave. */
const EXTRA_BUILDINGS: Record<string, { money: number; items: Record<string, number> }> = Object.fromEntries(
  TERRACE_JOBS.map((t) => [`terrace.${t.n}`, { money: t.money, items: Object.fromEntries(t.items.map((i) => [i.id, i.qty])) }]),
);

/**
 * Posy's two welcome cuttings: the crop they plant (mail `posy_welcome`), its days to first flush and the day her
 * first-tea lesson (`posy_first_tea`, deliver N leaves) can be handed in — all read from content.
 */
export function posyTea(D: Data): { crop: CropDef | undefined; mature: number; lessonDay: number } {
  const mail = D.mail.find((m) => m.id === 'posy_welcome');
  const att = (mail?.attachments ?? []).find((a) => a.type === 'item' && D.items.get(a.id)?.plants && D.crops.get(D.items.get(a.id)!.plants!)?.kind === 'bush');
  const n = att && att.type === 'item' ? att.qty : 0;
  const crop = att && att.type === 'item' ? D.crops.get(D.items.get(att.id)!.plants!) : undefined;
  const quest = D.quests.find((q) => q.id === 'posy_first_tea');
  const obj = quest?.objectives.find((o) => o.type === 'deliver') as { item: string; qty: number } | undefined;
  if (!crop || !n || !obj || obj.item !== crop.produce) return { crop, mature: 28, lessonDay: NEVER };
  const grow = crop.stages.reduce((a, b) => a + b, 0);
  const y = ((crop.yield?.min ?? 1) + (crop.yield?.max ?? 1)) / 2 + (crop.yield?.extraChance ?? 0);
  const harvests = Math.ceil(obj.qty / (n * y));
  // planted the day the parcel arrives (day 1), first flush when grown (in a flush season), then every regrowDays
  let first = 1 + grow; while (!crop.seasons.includes(seasonOf(first)) && first < YEAR) first++;
  return { crop, mature: grow, lessonDay: first + (harvests - 1) * (crop.regrowDays ?? 3) };
}
const FIELD_CAP: Record<string, number> = { base: 110, 'terrace.2': 90, 'terrace.3': 100, glasshouse: Number(globalThis.process?.env.SIM_GLASS ?? 36) };
const MATERIAL_BUY: Record<string, number> = { wood: 6, stone: 6, clay: 12, bamboo: 10, hardwood: 40, fiber: 4, resin: 30 };

export interface DayLog {
  day: number; cash: number; netWorth: number; income: number; energyLeftShare: number; tiles: number;
  levels: Record<Skill, number>; deepest: number;
}
export interface YearResult {
  arch: Archetype;
  days: DayLog[];
  milestones: Record<string, number>;
  incomeBySource: Record<string, number>;
  incomeBySeason: Record<string, Record<string, number>>;
  xpBySource: Record<string, number>;
  timeline: Timeline;
  avail: AvailResult;
  bottlenecks: { item: string; set: string; day: number; via: string }[];
  firstWeekEnergy: number[];
  notes: string[];
  /** Gross artisan output value by product id (whole run). */
  artisanBy: Record<string, number>;
  /** Year one: plain value of what went into machines vs what came out (× the same quality/perk multiplier). */
  artisanY1: { in: number; out: number };
}

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Seeded daily weather from the real season tables; festival days are clear. */
export function weatherYear(D: Data, days: number, seed = 7): string[] {
  const r = rng(seed); const out: string[] = [];
  const fest = new Set(D.festivals.map((f) => SEASONS.indexOf(f.season) * DAYS + f.day - 1));
  for (let d = 0; d < days; d++) {
    if (d === 0 || fest.has(d % YEAR)) { out.push('clear'); continue; }
    const t = D.weather[seasonOf(d)]; const tot = Object.values(t).reduce((a, b) => a + b, 0);
    let x = r() * tot; let w = 'clear';
    for (const [k, v] of Object.entries(t)) { if ((x -= v) <= 0) { w = k; break; } }
    out.push(w);
  }
  return out;
}

const levelOf = (xp: number, curve: number[]): number => { let l = 0; while (l < curve.length && xp >= curve[l]!) l++; return l; };

/** Value a harvested unit fetches raw (quality expectation by Farming level, Tiller perk). */
function qualityMult(level: number, fert = 0): number {
  const sup = 0.01 * level, fine = 0.03 * level + 0.03;
  const base = 1 + 0.25 * fine + 0.5 * sup;
  return base + fert * 0.22;
}

interface Planting { crop: CropDef; tiles: number; ripe: number; end: number; glass?: boolean }

export function simulateYear(D: Data, A: Archetype, opts: { days?: number; seed?: number; prior?: AvailResult } = {}): YearResult {
  const days = opts.days ?? YEAR * 2;
  const W = weatherYear(D, days, opts.seed ?? 7);
  const curve = D.skills.find((s) => s.id === 'farming')!.xp;
  const xp: Record<Skill, number> = { farming: 0, foraging: 0, fishing: 0, delving: 0, combat: 0, teacraft: 0 };
  const xpBySource: Record<string, number> = {};
  const addXp = (s: Skill, n: number, src: string) => { xp[s] += n; xpBySource[`${s}:${src}`] = (xpBySource[`${s}:${src}`] ?? 0) + n; };
  const lvl = (s: Skill) => levelOf(xp[s], curve);
  const skillDay: Record<string, number> = {};
  const hearts = new Map<string, number>(); const heartDay: Record<string, number> = {};
  const income: Record<string, number> = {}; const incomeBySeason: Record<string, Record<string, number>> = {};
  const milestones: Record<string, number> = {};
  const notes: string[] = [];
  const mark = (k: string, d: number) => { if (milestones[k] === undefined) milestones[k] = d; };
  let cash = 500; let spentAssets = 0;
  const mats: Record<string, number> = { wood: 0, stone: 0, clay: 0, fiber: 0, bamboo: 0, hardwood: 0, resin: 0 };
  const ores: Record<string, number> = {}; const bars: Record<string, number> = {};
  const tools: Record<string, number> = { hoe: 0, watering_can: 0, axe: 0, pickaxe: 0, sickle: 0, fishing_rod: 0 };
  const toolDay: Record<string, number> = {};
  let forgeBusyUntil = -1;
  const buildings = new Map<string, number>([["farmhouse", 0]]);
  const animals: { species: string; bought: number; aff: number; last: number; dx: number }[] = [];
  const animalDay: Record<string, number> = {};
  const machines = new Map<string, number[]>(); // item → slot free days
  const pendingOut: { day: number; value: number; src: string; xpFarm: number }[] = [];
  const artisanBy: Record<string, number> = {};
  const artisanY1 = { in: 0, out: 0 };
  const posy = posyTea(D);
  // the tea chain from content: common leaves per withered batch, the best plain finished cup (oolong)
  const teaBatch = D.machines.find((m) => m.id === 'machine.withering_rack')?.processes.find((p) => p.input.id === 'tea_leaf')?.input.qty ?? 3;
  const teaCup = Math.max(price(D, 'green_tea'), price(D, 'oolong_tea'), price(D, 'black_tea'));
  const kettleGrow = (D.crops.get('tea_kettlewick')?.stages ?? [28]).reduce((a, b) => a + b, 0);
  const teaBushes: { planted: number; mature: number }[] = [{ planted: 1, mature: posy.mature }, { planted: 1, mature: posy.mature }];
  const glassTea: { planted: number; mature: number }[] = [];
  let teaSets = 0;
  let deepest = 0; let wpStart = 0;
  const deepDay: Record<number, number> = {};
  const fieldPlants: Planting[] = [];
  let questsDone = 0;
  const questTotal = D.quests.reduce((a, q) => a + q.rewards.reduce((b, r) => b + (r.type === 'money' ? r.amount : 0), 0), 0);
  const prior = opts.prior;
  const flagDayPrior = (f: string) => prior?.flags.get(f) ?? NEVER;
  // rite money from the previous availability pass
  const riteMoney = new Map<number, number>();
  if (prior) for (const rite of D.rites) {
    for (const s of rite.offerings) { const d = prior.setDay.get(`${rite.id}/${s.id}`) ?? NEVER; if (d < days && s.reward?.type === 'money') riteMoney.set(d, (riteMoney.get(d) ?? 0) + s.reward.amount); }
    const ld = prior.litDay.get(rite.id) ?? NEVER; if (ld < days) for (const r of rite.rewards) if (r.type === 'money') riteMoney.set(ld + 1, (riteMoney.get(ld + 1) ?? 0) + r.amount);
  }
  const earn = (n: number, src: string, d: number) => {
    if (!(n > 0)) return; cash += n; income[src] = (income[src] ?? 0) + n;
    const k = d < YEAR ? seasonOf(d) : `y2.${seasonOf(d)}`; (incomeBySeason[k] ??= {})[src] = ((incomeBySeason[k] ??= {})[src] ?? 0) + n;
  };
  const spend = (n: number, asset = 0) => { cash -= n; spentAssets += asset; };
  const firstWeekEnergy: number[] = [];
  const logs: DayLog[] = [];

  const fieldCap = (d: number) => FIELD_CAP.base! + (buildings.has('terrace.2') ? FIELD_CAP['terrace.2']! : 0) + (buildings.has('terrace.3') ? FIELD_CAP['terrace.3']! : 0);
  const glassOpen = (d: number) => flagDayPrior('farm.glasshouse') <= d;
  const seedAvailable = (c: CropDef, d: number): number | null => {
    for (const s of D.shops) {
      if (!['pantry', 'apothecary', 'teahouse'].includes(s.id)) continue;
      for (const e of s.stock) {
        if (e.item !== c.seed) continue;
        const w = e.when;
        if (w?.season && !(Array.isArray(w.season) ? w.season : [w.season]).includes(seasonOf(d))) continue;
        if (w?.hearts && (hearts.get(w.hearts.npc) ?? 0) < (w.hearts.min ?? 0) * 250) continue;
        if (w?.skill && lvl(w.skill.id as Skill) < w.skill.min) continue;
        if (w?.flag && !(Array.isArray(w.flag) ? w.flag : [w.flag]).every((f) => flagDayPrior(f) <= d)) continue;
        return shopPrice(D, e);
      }
    }
    return null;
  };
  /** Window end (exclusive day) of the crop's consecutive seasons containing d. */
  const windowEnd = (c: CropDef, d: number): number => { let e = d - (d % DAYS) + DAYS; while (c.seasons.includes(seasonOf(e)) && e - d < 112) e += DAYS; return e; };
  const unitVal = (c: CropDef, d: number) => price(D, c.produce) * qualityMult(lvl('farming')) * (perk('farming.5a') ? 1.1 : 1);
  const perk = (p: string) => (p === 'farming.5a' && lvl('farming') >= 5 && A.crops === 'best' && A.id !== 'rancher') || (p === 'farming.5b' && lvl('farming') >= 5 && A.id === 'rancher')
    || (p === 'farming.10a' && lvl('farming') >= 10) || (p === 'fishing.5a' && lvl('fishing') >= 5) || (p === 'teacraft.5a' && lvl('teacraft') >= 5);

  /** Pick a crop for `tiles` new tiles on day d (glass: any crop incl. glasshouse-only). */
  const chooseCrop = (d: number, glass = false): { c: CropDef; seed: number } | null => {
    let best: { c: CropDef; seed: number; score: number } | null = null;
    for (const c of D.crops.values()) {
      if (c.kind === 'bush' || (c.tags ?? []).includes('rare')) continue;
      if (c.kind === 'log') continue;
      const onlyGlass = !c.seasons.length || (c.tags ?? []).includes('glasshouse_only');
      if (onlyGlass !== glass && !(glass && !onlyGlass)) continue;
      if (!glass && !c.seasons.includes(seasonOf(d))) continue;
      if (c.kind === 'paddy' && (tools.hoe! < 1 || A.crops === 'cheap')) continue;
      const seed = seedAvailable(c, d) ?? (glass && onlyGlass && glassOpen(d) ? (D.items.get(c.seed)?.buyPrice ?? 0) : null);
      if (seed === null || !seed) continue;
      if (A.crops === 'cheap' && seed > 40) continue;
      const g = c.stages.reduce((a, b) => a + b, 0);
      const end = glass ? d + 56 : windowEnd(c, d);
      const rem = end - d; if (g >= rem) continue;
      const y = ((c.yield?.min ?? 1) + (c.yield?.max ?? 1)) / 2 + (c.yield?.extraChance ?? 0);
      const harv = c.regrowDays ? 1 + Math.floor((rem - g) / c.regrowDays) : Math.floor(rem / g);
      const plantings = c.regrowDays ? 1 : harv;
      const water = c.water === 'daily' ? 0.15 : 0; // energy/time cost of watering, in chimes per tile-day
      const score = (harv * y * unitVal(c, d) - plantings * seed) / rem - water;
      if (!best || score > best.score) best = { c, seed, score };
    }
    return best && best.score > 0 ? { c: best.c, seed: best.seed } : null;
  };

  const machineCount = (m: string) => machines.get(m)?.length ?? 0;
  const process = (item: string, qty: number, d: number, quality: number): number => {
    // returns units processed; outputs scheduled
    let done = 0;
    const routes = routesFor(D, item).filter((r) => machineCount(r.machine.replace('machine.', '')) > 0 && r.addPerUnit > 5).sort((a, b) => b.addPerUnit - a.addPerUnit);
    for (const r of routes) {
      const slots = machines.get(r.machine.replace('machine.', ''))!;
      for (let i = 0; i < slots.length && done + r.process.input.qty <= qty; i++) {
        if (slots[i]! > d) continue;
        const daysBusy = Math.max(1, Math.ceil(r.process.minutes / 1440));
        slots[i] = d + daysBusy;
        const mult = qualityMult(quality) * (perk('farming.10a') ? 1.25 : 1) * (flagDayPrior('kettlewick.night_market') <= d ? 1.1 : 1);
        pendingOut.push({ day: d + daysBusy, value: r.outValue * mult, src: 'artisan', xpFarm: 2 });
        artisanBy[r.process.output.id] = (artisanBy[r.process.output.id] ?? 0) + r.outValue * mult;
        if (d < YEAR) { artisanY1.out += r.outValue * mult; artisanY1.in += r.inValue * mult; }
        done += r.process.input.qty;
      }
    }
    return done;
  };

  for (let d = 0; d < days; d++) {
    const s: Season = seasonOf(d);
    const y2 = d >= YEAR ? A.y2 : 1;
    const w = W[d]!;
    const rain = (w === 'rain' || w === 'storm');
    const festival = D.festivals.some((f) => SEASONS.indexOf(f.season) * DAYS + f.day - 1 === d % YEAR);
    const plan = A.plan(s, d);
    let minutes = (festival ? 0.4 : 1) * 1080;
    let energy = 270;
    const use = (e: number, m: number) => { energy -= e; minutes -= m; };
    let dayIncome = 0;
    const sell = (n: number, src: string) => { earn(n, src, d); dayIncome += n; };

    // morning: rite/quest money
    if (riteMoney.has(d)) sell(riteMoney.get(d)!, 'rites');
    const qShare = d < YEAR ? A.questShare * 0.8 * questTotal / YEAR : A.questShare * 0.2 * questTotal / YEAR;
    sell(qShare, 'quests'); questsDone += qShare;
    // machine outputs ready
    for (let i = pendingOut.length - 1; i >= 0; i--) if (pendingOut[i]!.day <= d) { const p = pendingOut[i]!; sell(p.value, p.src); addXp('farming', p.xpFarm, 'machine'); pendingOut.splice(i, 1); }

    // harvest
    for (let i = fieldPlants.length - 1; i >= 0; i--) {
      const p = fieldPlants[i]!;
      if (d >= p.end && !p.glass) { fieldPlants.splice(i, 1); continue; }
      if (p.ripe > d) continue;
      const c = p.crop;
      const y = ((c.yield?.min ?? 1) + (c.yield?.max ?? 1)) / 2 + (c.yield?.extraChance ?? 0);
      let units = p.tiles * y;
      use(0, p.tiles * 0.35);
      addXp('farming', p.tiles * c.xp, 'harvest');
      if (c.produce === 'tea_leaf') addXp('teacraft', units * 4, 'pick');
      const proc = process(c.produce, Math.floor(units * 0.98), d, lvl('farming'));
      units -= proc;
      sell(units * unitVal(c, d), 'crops');
      if (c.regrowDays && p.ripe + c.regrowDays < p.end) p.ripe = d + c.regrowDays;
      else fieldPlants.splice(i, 1);
    }

    if (globalThis.process?.env.SIMDBG && d === Number(globalThis.process.env.SIMDBG)) console.log(JSON.stringify(fieldPlants.map((p) => [p.crop.id, p.tiles, p.ripe, p.end])));
    // watering (daily crops on dry days), charge efficiency by can tier, flumes for planners
    // an upgraded can only helps once it is back from the forge (toolDay = the day Hale hands it over)
    const tier = (toolDay[`watering_can:${tools.watering_can}`] ?? 0) > d ? tools.watering_can! - 1 : tools.watering_can!;
    const perTile = [2, 4 / 3, 6 / 5, 8 / 9, 10 / 15][tier]!;
    const flume = A.crops === 'best' ? Math.min(0.8, Math.max(0, (d - 5) / 45)) : 0;
    const dry = fieldPlants.filter((p) => p.crop.water === 'daily' && !p.glass).reduce((a, p) => a + p.tiles, 0) * (rain ? 0 : 1) * (s === 'winter' ? 1 : 1) * (1 - flume);
    use(dry * perTile, dry * 0.45);

    // planting: fill to target
    const used = fieldPlants.filter((p) => !p.glass).reduce((a, p) => a + p.tiles, 0);
    let want = Math.min(Math.round(A.fieldTarget(d) * (d >= YEAR ? y2 : 1)), fieldCap(d)) - used;
    const farmMinutesLeft = () => plan.farm * y2 - (1080 - minutes);
    // winter has its own field crops (kale, turnip, enoki; daikon and leek carry over) — the pre-final-wave model
    // left the winter field fallow, which under-counted Stillsnow for every archetype
    while (want > 0 && cash > 30 && farmMinutesLeft() > 10) {
      const pick = chooseCrop(d); if (!pick) break;
      const n = Math.max(0, Math.min(want, Math.floor((cash - 20) / pick.seed), Math.floor(farmMinutesLeft() / 1.4), Math.floor(energy / 4)));
      if (n <= 0) break;
      const g = pick.c.stages.reduce((a, b) => a + b, 0);
      spend(n * pick.seed);
      fieldPlants.push({ crop: pick.c, tiles: n, ripe: d + g, end: windowEnd(pick.c, d) });
      use(n * 2 * (pick.c.kind === 'paddy' ? 1 : 1), n * 1.4);
      want -= n;
    }
    // day 1: gift seeds (radish 15 + Posy's parcel on day 2)
    if (d === 0) { const c = D.crops.get('radish')!; fieldPlants.push({ crop: c, tiles: 15, ripe: d + 4, end: DAYS }); use(15 * 4, 15 * 1.4); }
    if (d === 1) for (const [id, n] of [['mustard_greens', 10], ['scallion', 6]] as const) { const c = D.crops.get(id)!; fieldPlants.push({ crop: c, tiles: n, ripe: d + c.stages.reduce((a, b) => a + b, 0), end: DAYS }); use(n * 4, n * 1.4); }
    // glasshouse
    // a tea-maker fills the glasshouse with Kettlewick instead: bushes under glass flush in every season (farming
    // growth.ts: the dormant frame is skipped in the glasshouse), which is the tea-maker's winter loop
    const glassForTea = A.teaBushes >= 20;
    if (glassOpen(d) && glassForTea && glassTea.length < FIELD_CAP.glasshouse! && cash > 300 * 3 * A.reserve + 500) {
      for (let i = 0; i < 3 && glassTea.length < FIELD_CAP.glasshouse!; i++) { spend(300, 300); glassTea.push({ planted: d, mature: kettleGrow }); }
    }
    if (glassOpen(d) && A.crops === 'best' && !glassForTea) {
      const gUsed = fieldPlants.filter((p) => p.glass).reduce((a, p) => a + p.tiles, 0);
      if (gUsed < FIELD_CAP.glasshouse!) { const pick = chooseCrop(d, true); if (pick) { const n = Math.min(FIELD_CAP.glasshouse! - gUsed, Math.floor((cash - 100) / pick.seed)); if (n > 0) { spend(n * pick.seed); fieldPlants.push({ crop: pick.c, tiles: n, ripe: d + pick.c.stages.reduce((a, b) => a + b, 0), end: d + 999, glass: true }); } } }
    }

    // tea bushes
    const teaFlush = ['spring', 'summer', 'autumn'].includes(s);
    const matureGlass = glassTea.filter((b) => d - b.planted >= b.mature).length;
    const matureBushes = (teaFlush ? teaBushes.filter((b) => d - b.planted >= b.mature).length : 0) + matureGlass;
    if (matureBushes) {
      const leaves = matureBushes * 0.5 * (w === 'mist' ? 1.2 : 1);
      addXp('teacraft', leaves * 4, 'pick'); use(0, matureBushes * 0.3);
      const capacity = teaSets * 12;
      const toChain = Math.min(leaves, capacity);
      const teaMult = (perk('teacraft.5a') ? 1.2 : 1) * 1.1 * qualityMult(Math.min(10, lvl('teacraft') + 2));
      if (toChain > 0) { sell((toChain / teaBatch) * teaCup * teaMult, 'tea'); addXp('teacraft', (toChain / teaBatch) * 18, 'tea_machine'); use(0, (toChain / teaBatch) * 4); }
      sell((leaves - toChain) * price(D, 'tea_leaf'), 'tea');
    }
    // the four tea machines unlock with Posy's lesson (or Posy 2 hearts, the recipe fallback); a first set is cheap
    if (teaSets === 0 && (heartDay['posy:2'] !== undefined || d >= posy.lessonDay)) { teaSets = 1; mark('tea machines', d); }
    if (A.teaBushes > 0 && teaSets > 0 && teaSets < Math.ceil((teaBushes.length + glassTea.length) / 12) && cash > 600) { teaSets++; spend(300, 300); }

    // animals
    for (const a of animals) {
      const def = D.animals.find((x) => x.id === a.species)!;
      const fair = !rain && s !== 'winter' && w !== 'snow';
      a.aff = Math.min(1000, a.aff + 15 + 6 + (fair ? 8 : 0));
      if (!fair) spend(price(D, def.feed) * 2 * (def.feed === 'hay' || def.feed === 'grain_mash' ? 1 : 1));
      use(0, 2); addXp('farming', 1, 'care');
      if (d - a.bought >= def.matureDays && d - a.last >= def.productDays) {
        a.last = d;
        const deluxe = a.aff >= 400 ? (a.aff / 1000) * 0.5 : 0;
        // a deluxe product comes with probability `deluxe` (ranching model.ts); the pre-final-wave model processed
        // EVERY product as deluxe once affection passed 500, which doubled the rancher's cheese, butter and yarn
        a.dx += deluxe;
        const isDeluxe = a.dx >= 1 && !!def.deluxeProduct; if (isDeluxe) a.dx -= 1;
        const id = isDeluxe ? def.deluxeProduct! : def.product;
        const base = price(D, def.product) * (1 - deluxe) + price(D, def.deluxeProduct ?? def.product) * deluxe;
        const q = 1 + 0.35 * (a.aff / 1000);
        addXp('farming', 5, 'animal');
        const proc = process(id, 1, d, Math.min(3, Math.floor(a.aff / 300)));
        if (!proc) sell(base * q * (perk('farming.5b') ? 1.1 : 1), 'animals');
      }
    }

    // gathering (materials + xp), limited by energy
    // a Depths day skips the gathering, forage walk and fishing (farm chores still happen first)
    const visitToday = plan.depthsPerWeek > 0 && (weekday(d) * plan.depthsPerWeek) % 7 < plan.depthsPerWeek && !festival;
    const off = visitToday ? 0 : 1;
    const gMin = Math.min(plan.gather * y2 * off, minutes, energy / 1.4);
    if (gMin > 0) {
      const h = gMin / 60;
      mats.wood! += 30 * h * (tools.axe! >= 1 ? 1.3 : 1); mats.stone! += 20 * h * (tools.pickaxe! >= 1 ? 1.3 : 1); mats.fiber! += 12 * h; mats.clay! += 3 * h; mats.bamboo! += 8 * h;
      mats.hardwood! += (tools.axe! >= 1 ? 4 : 0.6) * h; mats.resin! += 0.6 * h;
      addXp('foraging', 40 * h, 'trees+nodes'); addXp('delving', 15 * h, 'rocks');
      use(84 * h, gMin);
    }

    // foraging walk
    const fMin = Math.min(plan.forage * y2 * off, minutes);
    if (fMin > 0) {
      const picks = Math.min(20, fMin / 60 * 6) * (s === 'winter' ? 0.7 : 1) * (w === 'mist' ? 1.3 : 1);
      const avg = forageAvg(D, s, d, flagDayPrior);
      sell(picks * avg.value * (lvl('foraging') >= 5 ? 1.2 : 1), 'forage'); addXp('foraging', picks * avg.xp, 'forage'); use(0, fMin);
    }

    // fishing
    const fiMin = Math.min(plan.fish * y2 * off * (rain ? 1.2 : 1), minutes, energy / 2.6 * 60);
    if (fiMin > 0) {
      const L = lvl('fishing');
      const h = bestFishingHour(D, s, L, deepest >= 11 ? ['river', 'lake', 'pond'] : ['river', 'lake', 'pond']);
      const hrs = fiMin / 60;
      sell(h.chimesPerHour * hrs * (perk('fishing.5a') ? 1.15 : 1), 'fishing'); addXp('fishing', h.xpPerHour * hrs, 'catch');
      use(hrs * 2.6, fiMin);
      if (rodTierAt(L) > tools.fishing_rod!) tools.fishing_rod = rodTierAt(L);
    }

    // depths
    if (visitToday && minutes > 120) {
      let mins = Math.min(plan.depthsHours * 60, minutes);
      // packed food: +200 energy and healing worth one more full health bar (~300 chimes of dishes)
      let en = energy + 200; spend(300);
      let health = 2.0; // full health + healing food
      let floor = Math.max(1, wpStart);
      const lower = flagDayPrior('rite.stone') <= d;
      let floors = 0;
      while (mins > 0 && floor <= 60) {
        if (floor > 30 && !lower) break;
        const fm = floorModel(D, floor, gearFor(deepest, floor, lvl('combat'), tools.pickaxe!));
        if (fm.healthShare > health || fm.energy > en || fm.minutes > mins) break;
        health -= fm.healthShare; en -= fm.energy; mins -= fm.minutes; floors++;
        sell(fm.loot * 0.75, 'depths');
        for (const [k, v] of Object.entries(fm.ore)) ores[k] = (ores[k] ?? 0) + v;
        addXp('delving', fm.xpDelving, 'nodes'); addXp('combat', fm.xpCombat, 'slay');
        if (floor > deepest) { deepest = floor; addXp('delving', 10 * Math.ceil(floor / 10), 'floor'); deepDay[floor] = d; }
        if (floor % 5 === 0) wpStart = Math.max(wpStart, floor);
        floor++;
      }
      energy = Math.min(energy, en); minutes -= Math.min(plan.depthsHours * 60, minutes) - mins;
      if (floors === 0) notes.push(`${d}: depths visit made no progress at floor ${floor}`);
    }
    // smelt ores (furnace at Delving 1; one coal each), credit ore sold in loot already ×0.75 → bars kept for tools
    if (lvl('delving') >= 1) for (const [ore, bar] of [['copper_ore', 'copper_bar'], ['iron_ore', 'iron_bar'], ['silver_ore', 'silver_bar'], ['gold_ore', 'gold_bar'], ['moonsteel_ore', 'moonsteel_bar']] as const) {
      const n = Math.floor(Math.min((ores[ore] ?? 0) / 5, ores.coal ?? 0));
      if (n > 0) { ores[ore]! -= n * 5; ores.coal! -= n; bars[bar] = (bars[bar] ?? 0) + n; }
    }

    // social
    const talks = Math.min(plan.talks + (festival ? 4 : 0), 12);
    for (let k = 0; k < talks; k++) {
      const npc = A.friends[(d * plan.talks + k) % A.friends.length]!;
      const before = hearts.get(npc) ?? 0;
      let pts = 20;
      if (k < Math.round(A.giftsPerWeek / 7 * talks) || (weekday(d) < 2 && k < A.giftsPerWeek / 2)) pts += 45;
      hearts.set(npc, Math.min(2500, before + pts));
      for (let b = 1; b <= 10; b++) if (before < b * 250 && before + pts >= b * 250) heartDay[`${npc}:${b}`] ??= d;
    }
    use(0, talks * 8);

    // ── purchases (evening) ─────────────────────────────────────────
    // tools at the forge
    if (d >= forgeBusyUntil && weekday(d) !== 4) {
      for (const kind of A.tools) {
        const t = tools[kind]!; if (t >= 4) continue;
        const up = D.toolUpgrades[t]!; const bar = up.bars[0]!;
        let have = bars[bar.id] ?? 0;
        const buyable = bar.id === 'copper_bar' ? 5 : bar.id === 'iron_bar' && deepest >= 10 ? 3 : bar.id === 'silver_bar' && deepest >= 20 ? 2 : 0;
        const bp = bar.id === 'copper_bar' ? 150 : bar.id === 'iron_bar' ? 300 : 600;
        const need = Math.max(0, bar.qty - have);
        const buyCost = need <= buyable * 2 ? need * bp : Infinity; // two visits of daily stock
        const extra = (up.bars[1] ? ((bars[up.bars[1].id] ?? 0) >= up.bars[1].qty ? 0 : Infinity) : 0);
        const cost = up.chimes + buyCost + extra;
        if (cash >= cost * A.reserve + 200) {
          if (need) bars[bar.id] = have = have + need;
          bars[bar.id]! -= bar.qty; spend(cost, up.chimes);
          tools[kind] = t + 1; toolDay[`${kind}:${t + 1}`] = d + up.days; forgeBusyUntil = d + up.days;
          mark('first tool upgrade', d + up.days);
          break;
        }
      }
    }
    // machines
    for (const [m, target] of A.machines) {
      const tgt = Math.round(target * Math.min(1, (d + 20) / 100) * (d >= YEAR ? 1.5 : 1));
      if (machineCount(m) >= tgt) continue;
      const r = D.recipes.find((x) => x.output.id === m);
      if (r?.unlock?.skill && lvl(r.unlock.skill.id as Skill) < r.unlock.skill.level) continue;
      if (r?.unlock?.hearts && !r.unlock.skill && (hearts.get(r.unlock.hearts.npc) ?? 0) < r.unlock.hearts.min * 250) continue;
      const cost = r ? r.inputs.reduce((a, i) => a + (i.id ? (MATERIAL_BUY[i.id] ?? (i.id.endsWith('_bar') ? (i.id === 'copper_bar' ? 150 : 300) : price(D, i.id) * 2)) : 20) * i.qty, 0) : 300;
      if (cash > cost * 2 + 500) { spend(cost, cost); machines.set(m, [...(machines.get(m) ?? []), d + 1]); }
    }
    // buildings
    for (const b of A.buildings) {
      if (buildings.has(b)) continue;
      const def = D.buildings.find((x) => x.id === b);
      if (def?.upgradesFrom && !buildings.has(def.upgradesFrom)) continue;
      if (def?.when?.flag && flagDayPrior(Array.isArray(def.when.flag) ? def.when.flag[0]! : def.when.flag) > d) continue;
      const cost = def ? { money: def.cost.money, items: Object.fromEntries(def.cost.items.map((i) => [i.id!, i.qty])) } : EXTRA_BUILDINGS[b];
      if (!cost) continue;
      let matCost = 0; for (const [k, q] of Object.entries(cost.items)) matCost += Math.max(0, q - (mats[k] ?? 0)) * (MATERIAL_BUY[k] ?? price(D, k) * 2);
      if (cash >= (cost.money + matCost) * A.reserve + 300) {
        for (const [k, q] of Object.entries(cost.items)) mats[k] = Math.max(0, (mats[k] ?? 0) - q);
        spend(cost.money + matCost, cost.money + matCost);
        buildings.set(b, d + (def?.days ?? 2));
        mark(b, d + (def?.days ?? 2));
        if (b === 'farmhouse_kitchen') mark('kitchen', d + 3);
      }
      break; // one big purchase in flight at a time, in priority order
    }
    // animals
    for (const [sp, n] of Object.entries(A.animals)) {
      const def = D.animals.find((x) => x.id === sp)!;
      const home = def.home === 'coop' ? 'coop' : def.home === 'barn' ? 'barn' : def.home;
      if ((buildings.get(home) ?? NEVER) > d) continue;
      const have = animals.filter((a) => a.species === sp).length;
      const want = Math.round(n * (d >= YEAR ? 1.5 : 1));
      const tool = def.collect === 'pail' ? 'milk_pail' : def.collect === 'shears' ? 'shears' : null;
      const toolCost = tool && !animals.some((a) => D.animals.find((x) => x.id === a.species)!.collect === def.collect) ? (D.items.get(tool)?.buyPrice ?? 0) : 0;
      if (have < want && cash >= (def.price + toolCost) * A.reserve + 300) {
        spend(def.price + toolCost, def.price); animals.push({ species: sp, bought: d, aff: 100, last: d, dx: 0 });
        animalDay[sp] ??= d; mark(`first ${sp}`, d);
      }
    }
    // tea cuttings
    if (A.teaBushes > teaBushes.length - 2 && weekday(d) !== 0 && s !== 'winter') {
      const n = Math.min(3, A.teaBushes - (teaBushes.length - 2));
      if (n > 0 && cash > 300 * n * A.reserve + 500) { spend(300 * n, 300 * n); for (let i = 0; i < n; i++) teaBushes.push({ planted: d, mature: kettleGrow }); }
    }

    // level-up days
    for (const sk of SKILLS) { const L = lvl(sk); for (let l = 1; l <= L; l++) skillDay[`${sk}:${l}`] ??= d; }
    if (deepest >= 10) mark('floor 10', deepDay[10] ?? d); if (deepest >= 30) mark('floor 30', deepDay[30] ?? d); if (deepest >= 60) mark('floor 60', deepDay[60] ?? d);
    if (d < 7) firstWeekEnergy.push(Math.max(0, energy) / 270);
    const assets = spentAssets + animals.reduce((a, x) => a + D.animals.find((y) => y.id === x.species)!.price * 0, 0);
    logs.push({ day: d, cash, netWorth: cash + assets, income: dayIncome, energyLeftShare: energy / 270, tiles: fieldPlants.reduce((a, p) => a + p.tiles, 0), levels: Object.fromEntries(SKILLS.map((k) => [k, lvl(k)])) as Record<Skill, number>, deepest });
  }

  // ── timeline for availability ───────────────────────────────────────
  const tl: Timeline = {
    name: A.id,
    skillAt: (sk, l) => (l <= 0 ? 0 : skillDay[`${sk === 'mining' ? 'delving' : sk}:${l}`] ?? NEVER),
    heartsAt: (n, b) => (b <= 0 ? 0 : heartDay[`${n}:${b}`] ?? NEVER),
    deepestAt: (f) => (f <= 0 ? 0 : Object.entries(deepDay).filter(([k]) => Number(k) >= f).reduce((a, [, v]) => Math.min(a, v), NEVER)),
    toolAt: (k, t) => (t <= 0 ? 0 : toolDay[`${k}:${t}`] ?? (k === 'fishing_rod' && tools.fishing_rod! >= t ? skillDay[`fishing:${[0, 3, 6, 9, 10][t]}`] ?? NEVER : NEVER)),
    buildingAt: (b) => buildings.get(b) ?? NEVER,
    // the player could buy one as soon as its home stands (rite pacing asks "obtainable", not "chosen")
    animalAt: (sp) => { const def = D.animals.find((a) => a.id === sp); const home = def ? (buildings.get(def.home) ?? NEVER) : NEVER; return Math.min(animalDay[sp] ?? NEVER, home < NEVER ? home + 1 : NEVER); },
    flagAt: (f) => {
      if (f === 'depths.boss.brine_crock') return deepDay[10] ?? NEVER;
      if (f === 'depths.boss.old_gutterwhisker') return deepDay[20] ?? NEVER;
      if (f === 'depths.boss.unlit_keeper') return deepDay[30] ?? NEVER;
      if (f === 'depths.boss.old_kilnback') return deepDay[50] ?? NEVER;
      if (f === 'depths.dream_calmed') return deepDay[60] ?? NEVER;
      if (f.startsWith('farmhouse.tier.')) return buildings.get('farmhouse_kitchen') ?? NEVER;
      return NEVER;
    },
    questAt: (q) => (q === 'posy_first_tea' ? Math.min(heartDay['posy:2'] ?? NEVER, posy.lessonDay + Math.ceil(A.effort)) : q === 'the_firstflame' ? deepDay[60] ?? NEVER : NEVER),
    effort: A.effort,
  };
  const avail = solveAvailability(D, tl);
  for (const [id, d] of avail.litDay) if (d < NEVER) mark(`lantern ${id} lit`, d);
  for (const rite of D.rites) {
    const first = Math.min(...rite.offerings.map((s) => avail.setDay.get(`${rite.id}/${s.id}`) ?? NEVER));
    if (first < NEVER) mark(`lantern ${rite.id} first set`, first);
  }
  const lit = [...avail.litDay.entries()].filter(([id, d]) => id !== 'moon' && d < NEVER).map(([, d]) => d).sort((a, b) => a - b);
  if (lit.length >= 8) mark('all eight lanterns', lit[7]!);
  // bottlenecks: the latest item of each set
  const bottlenecks: YearResult['bottlenecks'] = [];
  for (const rite of D.rites) for (const s of rite.offerings) {
    let worst: { item: string; day: number; via: string } | null = null;
    for (const it of s.items) {
      const ids = it.id ? [it.id] : (D.tagIndex.get(it.tag!) ?? []);
      let best: { item: string; day: number; via: string } | null = null;
      for (const i of ids) { const f = avail.first.get(i); if (f && (!best || f.day < best.day)) best = { item: i, day: f.day, via: `${f.kind}:${f.note}` }; }
      const b = best ?? { item: it.id ?? `#${it.tag}`, day: NEVER, via: 'none' };
      if (!worst || b.day > worst.day) worst = b;
    }
    if (worst) bottlenecks.push({ ...worst, set: `${rite.id}/${s.id}` });
  }
  return { arch: A, days: logs, milestones, incomeBySource: income, incomeBySeason, xpBySource, timeline: tl, avail, bottlenecks, firstWeekEnergy, notes, artisanBy, artisanY1 };
}

/** Run an archetype twice so lantern boons and offering rewards feed back into the economy. */
export function playArchetype(D: Data, A: Archetype, opts: { days?: number; seed?: number } = {}): YearResult {
  const first = simulateYear(D, A, opts);
  const second = simulateYear(D, A, { ...opts, prior: first.avail });
  return simulateYear(D, A, { ...opts, prior: second.avail });
}

function gearFor(deepest: number, floor: number, combat: number, pick: number) {
  const g = EXPECTED_GEAR.find((x) => floor >= [1, 11, 21, 31, 41, 51][EXPECTED_GEAR.indexOf(x)]! && floor <= [10, 20, 30, 40, 50, 60][EXPECTED_GEAR.indexOf(x)]!)!;
  return { weapon: g.weapon, defense: g.defense, combat: Math.min(10, Math.max(combat, 0)), pick: Math.max(pick, Math.min(pick + 1, g.pick)) };
}

const forageCache = new Map<string, { value: number; xp: number }>();
/** Average value/xp of one forage pickup in a season on the maps open that day. */
export function forageAvg(D: Data, s: Season, d: number, flagDay: (f: string) => number): { value: number; xp: number } {
  const glade = flagDay('spirit_glade.open') <= d;
  const key = `${s}:${glade}`;
  const hit = forageCache.get(key); if (hit) return hit;
  let w = 0, v = 0, x = 0;
  for (const f of D.forage) {
    if (!f.seasons.includes(s)) continue;
    if (f.where.includes('spirit_glade') && !glade) continue;
    if (f.where.every((r) => r === 'pass')) continue;
    let p = 1;
    if (f.when?.weather) p = Math.min(1, ((D.weather[s] as Record<string, number>)[f.when.weather as string] ?? 0) / 100 * 2);
    w += f.weight * p; v += f.weight * p * price(D, f.item); x += f.weight * p * (f.xp ?? 5);
  }
  const r = { value: w ? v / w : 0, xp: w ? x / w : 0 };
  forageCache.set(key, r);
  return r;
}

export { dayOfSeason };
