/**
 * Balance simulator — static audits on the real content: dominant strategies, dead content, exploits, grind walls,
 * shop arbitrage, gift availability, animal payback, building cost vs income, Depths health cost, fishing win
 * rates, xp curves. Each audit returns printable rows and findings (strings that start with the subject).
 * The balance tests (tests/content/balance.test.ts) assert the same functions. Owner: balance.
 */
import type { Season } from '@/core/types';
import { DAYS, SEASONS, YEAR, fmt, matching, price, shopPrice, unitValue, type Data } from './data';
import { cropStat, cropTier, inputsValue, routesFor } from './econ';
import { floorModel } from './combat';
import { winRate } from './fishing';
import { NEVER } from './avail';
import type { YearResult } from './year';
import { AFFECTION_MAX, FED, GRAZE, PET, START_AFFECTION, deluxeChance } from '@/systems/ranching/model';
import { CRITTER_SPAWNS } from '@/content/items/wild_critters';

export interface Audit { id: string; title: string; table: string[]; findings: string[] }

// ── 1. crops: bands and dominance ───────────────────────────────────────────────────────────────────────────────
export const CROP_BANDS: Record<string, [number, number]> = {
  staple: [2.5, 6], solid: [4, 9], showcase: [9, 18], paddy: [2.5, 9], log: [5, 11], rare: [25, 50],
};
export function cropAudit(D: Data): Audit {
  const table: string[] = []; const findings: string[] = [];
  const byTier = new Map<string, { id: string; season: Season; g: number }[]>();
  for (const c of D.crops.values()) {
    for (const s of c.seasons.length ? c.seasons : ['spring' as Season]) {
      if (c.seasons.length && c.seasons.indexOf(s) > 0 && c.seasons.includes(SEASONS[(SEASONS.indexOf(s) + 3) % 4]!)) continue;
      const st = cropStat(D, c, s); if (!st) continue;
      const tier = cropTier(D, c);
      (byTier.get(tier) ?? byTier.set(tier, []).get(tier)!).push({ id: c.id, season: s, g: st.gPerTileDay });
      table.push(`${tier.padEnd(9)} ${c.id.padEnd(18)} ${s.padEnd(7)} g/tile/day ${st.gPerTileDay.toFixed(1).padStart(5)} processed ${st.procGPerTileDay.toFixed(1).padStart(5)} (${st.via})`);
      const band = CROP_BANDS[tier];
      if (band && (st.gPerTileDay < band[0] || st.gPerTileDay > band[1])) findings.push(`${c.id}: ${st.gPerTileDay.toFixed(1)} g/tile/day outside the ${tier} band ${band[0]}–${band[1]}`);
    }
  }
  // dominance per season inside a tier: best vs second best of the same season
  for (const [tier, rows] of byTier) for (const s of SEASONS) {
    const r = rows.filter((x) => x.season === s).sort((a, b) => b.g - a.g);
    if (r.length >= 2 && r[0]!.g > r[1]!.g * 1.4 && tier !== 'rare') findings.push(`${r[0]!.id}: dominates ${tier} in ${s} (${r[0]!.g.toFixed(1)} vs ${r[1]!.id} ${r[1]!.g.toFixed(1)} g/tile/day, >40%)`);
  }
  return { id: 'crops', title: 'Crops: gold per tile per day by tier (economy.md §1 bands) and dominance', table, findings };
}

// ── 2. machines: ratio and value-add per machine-day ────────────────────────────────────────────────────────────
export function machineAudit(D: Data): Audit {
  const table: string[] = []; const findings: string[] = [];
  const perMachine = new Map<string, number[]>();
  for (const it of D.items.values()) {
    if (!['crop', 'forage', 'flower', 'fish', 'animal_product', 'tea', 'artisan', 'ore', 'resource'].includes(it.category)) continue;
    for (const r of routesFor(D, it.id)) {
      if (r.inValue <= 0) continue;
      const ratio = r.outValue / r.inValue;
      (perMachine.get(r.machine) ?? perMachine.set(r.machine, []).get(r.machine)!).push(r.addPerMachineDay);
      if (ratio < 1 && !/charcoal|furnace|mill|seed_maker|polisher/.test(r.machine)) findings.push(`${r.machine} ${it.id}→${r.process.output.id}: loses value (${fmt(r.inValue)} → ${fmt(r.outValue)})`);
    }
  }
  for (const [m, adds] of perMachine) {
    adds.sort((a, b) => a - b);
    table.push(`${m.padEnd(28)} inputs ${String(adds.length).padStart(3)}  add/machine-day median ${fmt(adds[Math.floor(adds.length / 2)]!).padStart(5)}  best ${fmt(adds[adds.length - 1]!).padStart(5)}`);
  }
  return { id: 'machines', title: 'Machines: value added per machine-day (median / best input)', table, findings };
}

// ── 3. shops: arbitrage (incl. sale multipliers, perks and flavoured outputs) ───────────────────────────────────
/** Best multiplier any shop or perk applies when the player sells this item (plain quality). */
export function bestSaleMult(D: Data, id: string): number {
  const it = D.items.get(id); if (!it) return 1;
  let m = 1;
  for (const s of D.shops) {
    if (!s.buys) continue;
    const hit = s.buys.match.some((x) => x.startsWith('category:') ? it.category === x.slice(9) : x.startsWith('tag:') ? (it.tags ?? []).includes(x.slice(4)) : x === it.id);
    if (hit) m = Math.max(m, s.buys.mult);
  }
  let perk = 1;
  if (['crop', 'flower'].includes(it.category)) perk = 1.1;
  if (it.category === 'animal_product') perk = 1.1;
  if (['artisan', 'cooked'].includes(it.category)) perk = 1.25;
  if (it.category === 'tea') perk = 1.2 * ((it.tags ?? []).includes('artisan') ? 1.25 : 1);
  if (it.category === 'fish') perk = 1.15;
  return m * perk;
}
export function shopAudit(D: Data): Audit {
  const table: string[] = []; const findings: string[] = [];
  for (const s of D.shops) for (const e of s.stock) {
    const it = D.items.get(e.item); if (!it || !it.price) continue;
    const buy = shopPrice(D, e);
    const sale = it.price * bestSaleMult(D, e.item);
    // best one-step machine output from this bought unit
    let proc = 0; let via = '';
    for (const r of routesFor(D, e.item)) {
      // extras (the black tea in a blend) could have been sold at their own best price instead
      const extras = (r.process.extra ?? []).reduce((a, x) => a + (x.id ? price(D, x.id) * bestSaleMult(D, x.id) : 0) * x.qty, 0);
      const fuel = r.inValue - it.price * r.process.input.qty - (r.process.extra ?? []).reduce((a, x) => a + (x.id ? price(D, x.id) : 0) * x.qty, 0);
      const per = (r.outValue * bestSaleMult(D, r.process.output.id) - extras - fuel) / r.process.input.qty;
      if (per > proc) { proc = per; via = r.process.output.id; }
    }
    const reach = Math.max(sale, proc);
    if (buy < reach) findings.push(`${s.id}:${e.item}: sells at ${buy} but one unit can fetch ${fmt(reach)}${proc >= sale ? ` (as ${via})` : ''}${e.stock ? ` — capped ${e.stock}/day` : ' — UNLIMITED'}`);
    else if (buy < reach * 1.15) table.push(`thin margin ${s.id}:${e.item} buy ${buy} vs best sale ${fmt(reach)}`);
  }
  return { id: 'shops', title: 'Shops: nothing sold below what a bought unit can fetch (sale mults, perks, one machine step)', table, findings };
}

// ── 4. loops: unlimited-stock inputs → recipe/machine → profit ───────────────────────────────────────────────────
export function loopAudit(D: Data): Audit {
  const table: string[] = []; const findings: string[] = [];
  const unlimited = new Map<string, number>();
  for (const s of D.shops) for (const e of s.stock) if (!e.stock && !s.id.startsWith('festival_')) {
    const p = shopPrice(D, e); if (p > 0) unlimited.set(e.item, Math.min(unlimited.get(e.item) ?? Infinity, p));
  }
  const cost = (ing: { id?: string; tag?: string; qty: number }): number => {
    let best = Infinity; for (const i of matching(D, ing)) best = Math.min(best, unlimited.get(i) ?? Infinity); return best * ing.qty;
  };
  for (const r of D.recipes) {
    const c = r.inputs.reduce((a, i) => a + cost(i), 0); if (!isFinite(c)) continue;
    const out = D.items.get(r.output.id); if (!out) continue;
    const v = out.price * (r.output.qty ?? 1) * bestSaleMult(D, out.id);
    if (v > c) findings.push(`recipe ${r.id}: inputs all from unlimited shop stock (${fmt(c)}) → sells for ${fmt(v)}`);
    else table.push(`recipe ${r.id}: bought inputs ${fmt(c)} → ${fmt(v)} (ok)`);
  }
  for (const m of D.machines) for (const p of m.processes) {
    const c = cost(p.input) + (p.extra ?? []).reduce((a, i) => a + cost(i), 0) + (m.fuel ? cost(m.fuel) : 0);
    if (!isFinite(c)) continue;
    const out = D.items.get(p.output.id); if (!out || out.category === 'seed') continue;
    const ids = matching(D, p.input).filter((i) => unlimited.has(i));
    for (const src of ids.slice(0, 50)) {
      const cc = (unlimited.get(src) ?? 0) * p.input.qty + (p.extra ?? []).reduce((a, i) => a + cost(i), 0) + (m.fuel ? cost(m.fuel) : 0);
      const v = unitValue(D, out.id, 0, p.output.flavor ? src : undefined) * (p.output.qty ?? 1) * bestSaleMult(D, out.id);
      if (v > cc) findings.push(`${m.id}: ${src} bought at ${fmt(cc)} → ${out.id} ${fmt(v)} (unlimited loop)`);
    }
  }
  return { id: 'loops', title: 'Loops: unlimited-stock shop inputs through recipes/machines', table: table.slice(0, 10), findings };
}

// ── 5. recipes: dead content (negative value add) ────────────────────────────────────────────────────────────────
export function recipeAudit(D: Data): Audit {
  const table: string[] = []; const findings: string[] = [];
  for (const r of D.recipes) {
    if (r.kind === 'craft') continue;
    const out = D.items.get(r.output.id); if (!out) continue;
    const inMin = inputsValue(D, r.inputs, 'min'); const inMed = inputsValue(D, r.inputs, 'median');
    const v = out.price * (r.output.qty ?? 1);
    if (inMin > 0 && v < inMin) findings.push(`${r.id}: sells for ${v} < cheapest inputs ${inMin} (negative value add)`);
    table.push(`${r.kind} ${r.id.padEnd(28)} out ${String(v).padStart(4)} in min ${String(inMin).padStart(4)} median ${String(inMed).padStart(4)} ×${(v / Math.max(1, inMed)).toFixed(2)}`);
  }
  return { id: 'recipes', title: 'Cooking and brewing: value ratios, negative value add', table: table.slice(0, 20), findings };
}

// ── 6. energy foods ─────────────────────────────────────────────────────────────────────────────────────────────
export const ENERGY_PER_CHIME_CAP = 1.25;
export function energyAudit(D: Data): Audit {
  const table: string[] = []; const findings: string[] = [];
  for (const it of D.items.values()) {
    const e = it.edible?.energy ?? 0; if (e <= 0 || !it.price) continue;
    const r = e / it.price;
    if (r > ENERGY_PER_CHIME_CAP) findings.push(`${it.id}: ${e} energy for a ${it.price}-chime item (${r.toFixed(2)} energy per chime > ${ENERGY_PER_CHIME_CAP})`);
  }
  for (const s of D.shops) for (const e of s.stock) {
    const it = D.items.get(e.item); const en = it?.edible?.energy ?? 0; if (en <= 0) continue;
    const r = en / shopPrice(D, e);
    if (r > 0.65) findings.push(`${s.id}:${e.item}: ${en} energy for ${shopPrice(D, e)} chimes (${r.toFixed(2)} per chime)${e.stock ? '' : ' unlimited'}`);
  }
  table.push(`cap: any edible ≤ ${ENERGY_PER_CHIME_CAP} energy per chime of its sell price; shop food ≤ 0.65 energy per chime spent`);
  return { id: 'energy', title: 'Energy foods per chime', table, findings };
}

// ── 7. animals payback ──────────────────────────────────────────────────────────────────────────────────────────
export const ANIMAL_PAYBACK: [number, number] = [10, 20];
/**
 * Days until an animal's products (minus feed) repay its price, with daily care (pet + fed, grazing on 60 % of days
 * for grazers) driving affection by the real ranching constants, deluxe chance and product quality (model.ts).
 */
export function animalPayback(D: Data, species: string): { days: number; netDay30: number } {
  const a = D.animals.find((x) => x.id === species)!;
  const prod = price(D, a.product); const deluxe = price(D, a.deluxeProduct ?? a.product); const feed = price(D, a.feed);
  let aff = START_AFFECTION; let acc = 0; let last = 0; let net30 = 0;
  for (let d = 1; d < 200; d++) {
    const graze = a.grazes ? 0.6 : 0;
    aff = Math.min(AFFECTION_MAX, aff + PET + FED + GRAZE * graze);
    acc -= feed * (1 - graze) * (a.home === 'hive' ? 0.25 : 1);
    if (d >= a.matureDays && d - last >= a.productDays) {
      last = d;
      const dc = deluxeChance(aff);
      const f = aff / AFFECTION_MAX;
      const q = 1 + 0.25 * (0.6 - 0.25) * f + 0.5 * (0.25 - 0.08) * f + (aff >= 900 ? 1 * 0.08 * f : 0);
      const v = (prod * (1 - dc) + deluxe * dc) * q;
      acc += v; if (d >= 28 && d < 32) net30 = v / a.productDays - feed * (1 - graze);
    }
    if (acc >= a.price) return { days: d, netDay30: net30 };
  }
  return { days: 999, netDay30: net30 };
}
export function animalAudit(D: Data): Audit {
  const table: string[] = []; const findings: string[] = [];
  for (const a of D.animals) {
    const r = animalPayback(D, a.id);
    table.push(`${a.id.padEnd(14)} price ${String(a.price).padStart(5)} net/day at d30 ${r.netDay30.toFixed(1).padStart(6)} payback ${r.days >= 999 ? ' never' : String(r.days).padStart(3) + ' d'}`);
    if (r.days > ANIMAL_PAYBACK[1] || r.days < ANIMAL_PAYBACK[0]) findings.push(`${a.id}: pays back in ${r.days >= 999 ? 'never' : r.days} days (target ${ANIMAL_PAYBACK[0]}–${ANIMAL_PAYBACK[1]})`);
  }
  return { id: 'animals', title: 'Animals: payback days with the ranching affection ramp (product − feed)', table, findings };
}

// ── 8. gifts each season ────────────────────────────────────────────────────────────────────────────────────────
export function giftAudit(D: Data, res?: YearResult): Audit {
  const table: string[] = []; const findings: string[] = [];
  const first = res?.avail.first;
  const seasonal = (id: string, s: Season): boolean => {
    const it = D.items.get(id); if (!it) return false;
    const tags = it.tags ?? [];
    const st = tags.filter((t) => t.startsWith('season.'));
    const perishable = ['crop', 'forage', 'flower', 'fish'].includes(it.category);
    if (perishable && st.length && !st.includes(`season.${s}`)) {
      // storable from an earlier season counts if the player could have it by then
      return !!first && (first.get(id)?.day ?? NEVER) < SEASONS.indexOf(s) * DAYS + DAYS;
    }
    if (!first) return true;
    return (first.get(id)?.day ?? NEVER) < SEASONS.indexOf(s) * DAYS + DAYS;
  };
  const expand = (sel: string): string[] => sel.startsWith('tag:') ? D.tagIndex.get(sel.slice(4)) ?? [] : sel.startsWith('category:') ? [...D.items.values()].filter((i) => i.category === sel.slice(9)).map((i) => i.id) : [sel];
  for (const n of D.npcs) {
    const loves = (n.gifts?.love ?? []).flatMap(expand);
    const per = SEASONS.map((s) => loves.filter((id) => seasonal(id, s)).length);
    table.push(`${n.id.padEnd(9)} loved gifts available sp/su/au/wi: ${per.join('/')}`);
    SEASONS.forEach((s, i) => { if (!per[i]) findings.push(`${n.id}: no loved gift obtainable in ${s} of year one`); });
  }
  return { id: 'gifts', title: 'Gifts: loved items obtainable in each season (year one, farmer model)', table, findings };
}

// ── 9. Depths: health cost per floor, one-shots, TTK ────────────────────────────────────────────────────────────
/** Biome median of a regular floor's health cost (attentive player) and the cap on any single regular floor. */
export const FLOOR_HEALTH: [number, number] = [0.08, 0.25];
export const FLOOR_HEALTH_CAP = 0.35;
export function depthsAudit(D: Data): Audit {
  const table: string[] = []; const findings: string[] = []; const medians: number[][] = [];
  for (let f = 1; f <= 60; f++) {
    const m = floorModel(D, f);
    const boss = f % 10 === 0;
    if (f % 5 === 0 && !boss) continue;
    table.push(`floor ${String(f).padStart(2)} ${m.biome.padEnd(16)} monsters ${m.monsters} health ${(m.healthShare * 100).toFixed(0).padStart(3)}% maxHit ${(m.maxHitShare * 100).toFixed(0).padStart(2)}% ttk ${m.avgTtk.toFixed(1)}s rocks ${m.rocksBroken.toFixed(0)} energy ${m.energy.toFixed(0)} loot ${fmt(m.loot)}`);
    if (m.maxHitShare >= 1 / 3) findings.push(`floor ${f}: a single hit takes ${(m.maxHitShare * 100).toFixed(0)}% health`);
    if (boss && m.healthShare > 0.8) findings.push(`floor ${f} boss: costs ${(m.healthShare * 100).toFixed(0)}% health for the expected loadout (cap 80%)`);
    if (!boss && f % 10 !== 9) (medians[Math.floor((f - 1) / 10)] ??= []).push(m.healthShare);
    if (!boss && m.healthShare > FLOOR_HEALTH_CAP) findings.push(`floor ${f}: costs ${(m.healthShare * 100).toFixed(0)}% health (cap ${FLOOR_HEALTH_CAP * 100}%)`);
    if (!boss && m.monsters && (m.avgTtk < 0.5 || m.avgTtk > 4)) findings.push(`floor ${f}: average time-to-kill ${m.avgTtk.toFixed(1)} s (band 0.5–4)`);
  }
  medians.forEach((xs, i) => {
    const s = [...xs].sort((a, b) => a - b); const med = s[Math.floor(s.length / 2)] ?? 0;
    table.push(`biome ${i + 1} (floors ${i * 10 + 1}–${i * 10 + 10}): median regular floor ${(med * 100).toFixed(0)}% health`);
    if (med < FLOOR_HEALTH[0] || med > FLOOR_HEALTH[1]) findings.push(`floors ${i * 10 + 1}–${i * 10 + 10}: median floor costs ${(med * 100).toFixed(0)}% health (band ${FLOOR_HEALTH[0] * 100}–${FLOOR_HEALTH[1] * 100}%)`);
  });
  return { id: 'depths', title: 'Depths: health cost per floor (attentive player, expected gear), one-shots, TTK', table, findings };
}

// ── 10. fishing win rates ───────────────────────────────────────────────────────────────────────────────────────
export function fishingAudit(D: Data): Audit {
  const table: string[] = []; const findings: string[] = [];
  for (const f of [...D.fish].sort((a, b) => a.difficulty - b.difficulty)) {
    const ms = f.minSkill ?? 0;
    const atMin = winRate(f, ms, 'attentive', 12); const casual = winRate(f, ms, 'casual', 12); const late = winRate(f, Math.min(10, ms + 4), 'casual', 12);
    table.push(`${f.id.padEnd(22)} ${f.pattern.padEnd(8)} d${String(f.difficulty).padStart(3)} min ${ms}  attentive@min ${(atMin * 100).toFixed(0)}%  casual@min ${(casual * 100).toFixed(0)}%  casual@min+4 ${(late * 100).toFixed(0)}%`);
    const floor = f.legendary ? 0.33 : 0.5;
    if (atMin < floor) findings.push(`${f.id}: an attentive angler at its min skill ${ms} lands it ${(atMin * 100).toFixed(0)}% of the time (< ${floor * 100}%)`);
    if (!f.legendary && ms <= 2 && casual < 0.6) findings.push(`${f.id}: a casual angler lands this early fish only ${(casual * 100).toFixed(0)}%`);
  }
  return { id: 'fishing', title: 'Fishing: win rates from the human bot on the real tension minigame', table, findings };
}

// ── 11. buildings vs income ─────────────────────────────────────────────────────────────────────────────────────
export function buildingAudit(D: Data, results: YearResult[]): Audit {
  const table: string[] = []; const findings: string[] = [];
  for (const r of results) {
    const inc = (a: number, b: number) => r.days.slice(a, b).reduce((s, x) => s + x.income, 0) / Math.max(1, b - a);
    for (const [k, d] of Object.entries(r.milestones)) {
      if (!['coop', 'barn', 'kitchen', 'terrace.2', 'terrace.3', 'tea_shed', 'first tool upgrade'].includes(k)) continue;
      table.push(`${r.arch.id.padEnd(13)} ${k.padEnd(18)} day ${d < NEVER ? d : '—'}  income/day the week before ${fmt(inc(Math.max(0, d - 7), d))}`);
    }
  }
  return { id: 'buildings', title: 'Buildings: when each archetype affords them', table, findings };
}

// ── 12. rites: offering availability vs story pacing (farmer model) and grind walls ──────────────────────────────
/** Paced dates from docs/design/story.md §3 ("typical" column), as day index of year one (Y2 = +112). */
export const PACED: Record<string, number> = {
  'loam/first_furrow': 13, 'loam/rows_in_the_high_sun': 41, 'loam/what_the_frost_spares': 69, 'loam/the_toads_bed': 97, 'loam/kept_fine': 55,
  'leaf/the_first_leaf': 20, 'leaf/two_leaves_and_a_bud': 48, 'leaf/three_cups': 55, 'leaf/what_the_macaque_steals': 69, 'leaf/its_honest': 83,
  'stream/snowmelt': 13, 'stream/long_days_on_the_water': 34, 'stream/return_the_first': 62, 'stream/ankle_deep': 55, 'stream/stand_like_sill': 83,
  'grove/fiddleheads_and_fog': 13, 'grove/take_one_of_three': 41, 'grove/the_long_way_round': 62, 'grove/what_the_mist_keeps': 27, 'grove/heartwood': 27,
  'hearth/a_spare_bowl': 20, 'hearth/obens_larder': 69, 'hearth/ember_and_root': 69, 'hearth/something_hot_in_stillsnow': 90, 'hearth/oben_never_eats_alone': 83,
  'stone/dolms_change': 27, 'stone/the_mountains_bones': 83, 'stone/cellar_gallery_vault': 83, 'stone/what_the_old_hands_left': 83, 'stone/what_a_badger_digs_for': 97,
  'herd/hen_and_duck': 55, 'herd/milk_and_wool': 83, 'herd/rest_the_high_meadow': 62, 'herd/fodder_for_the_long_winter': 83, 'herd/sure_footing': 83,
  'craft/vespers_palette': 62, 'craft/a_crooked_lantern': 27, 'craft/the_crock_shelf': 55, 'craft/made_by_hand': 27, 'craft/the_long_wait': 83,
};
export function riteAudit(D: Data, res: YearResult): Audit {
  const table: string[] = []; const findings: string[] = [];
  for (const rite of D.rites) for (const s of rite.offerings) {
    const key = `${rite.id}/${s.id}`;
    const d = res.avail.setDay.get(key) ?? NEVER;
    const paced = PACED[key];
    const slack = paced !== undefined ? 28 : 0; // a season of grace past the typical date
    const b = res.bottlenecks.find((x) => x.set === key);
    table.push(`${key.padEnd(40)} completable ${d < NEVER ? d : '—'} paced ${paced ?? '—'}  last item ${b?.item ?? ''} (${b?.via ?? ''})`);
    if (paced !== undefined && d > paced + slack) findings.push(`${key}: completable day ${d < NEVER ? d : 'never'} under the ${res.arch.id} model, paced ${paced} (+${slack}); bottleneck ${b?.item} via ${b?.via}`);
  }
  return { id: 'rites', title: `Rites: offering sets completable vs story.md pacing (${res.arch.id} model)`, table, findings };
}

/** Grind walls: offering/quest items whose only sources are rare drops (< 15 %/day) or need > 10 days of one action. */
export function grindAudit(D: Data): Audit {
  const table: string[] = []; const findings: string[] = [];
  const wanted = new Map<string, number>();
  for (const r of D.rites) for (const s of r.offerings) for (const it of s.items) if (it.id) wanted.set(it.id, Math.max(wanted.get(it.id) ?? 0, it.qty));
  for (const q of D.quests) for (const o of q.objectives) if ((o.type === 'deliver' || o.type === 'collect') && o.item) wanted.set(o.item, Math.max(wanted.get(o.item) ?? 0, o.qty));
  for (const [id, qty] of wanted) {
    // per-day yield of the best repeatable source
    let perDay = 0; let via = '';
    const consider = (v: number, how: string) => { if (v > perDay) { perDay = v; via = how; } };
    for (const s of D.shops) for (const e of s.stock) if (e.item === id) consider((e.stock ?? 99) * (e.when?.chance ?? 1) * (s.closed && s.closed.length >= 5 ? 2 / 7 : 1) * (e.when?.dayOfWeek !== undefined ? 1 / 7 : 1), `shop ${s.id}`);
    for (const c of D.crops.values()) if (c.produce === id) consider(30, `crop ${c.id}`);
    for (const f of D.forage) if (f.item === id) consider(f.when?.weather ? 0.4 : 1.5, `forage ${f.id}`);
    for (const f of D.fish) if (f.id === id) consider(f.legendary ? 0.3 : 2, `fish`);
    for (const t of D.trap) if (t.id === id) consider(0.5, 'trap');
    for (const n of D.nodes) for (const dr of n.drops) if (dr.item === id) consider((dr.chance ?? 1) * (n.id.startsWith('depths.') ? 15 : 8) * (Array.isArray(dr.qty) ? (dr.qty[0] + dr.qty[1]) / 2 : dr.qty ?? 1), `node ${n.id}`);
    for (const m of D.monsters) for (const dr of m.drops) if (dr.item === id) consider((dr.chance ?? 1) * (m.boss ? 1 : 12), `monster ${m.id}`);
    for (const t of D.trees) for (const dr of [...t.drops, ...(t.shake ?? [])]) if (dr.item === id) consider((dr.chance ?? 1) * 4 * (Array.isArray(dr.qty) ? (dr.qty[0] + dr.qty[1]) / 2 : dr.qty ?? 1), `tree ${t.id}`);
    for (const m of D.machines) for (const p of m.processes) if (p.output.id === id) consider(4, `machine ${m.id}`);
    for (const r of D.recipes) if (r.output.id === id) consider(10, `recipe ${r.id}`);
    for (const a of D.animals) if (a.product === id || a.deluxeProduct === id) consider(a.product === id ? 2 / a.productDays : 0.3, `animal ${a.id}`);
    for (const [biome, t] of Object.entries(D.chests)) { const tot = t.entries.reduce((x, e) => x + e.weight, 0); for (const e of t.entries) if (e.item === id) consider(1.2 * t.rolls * e.weight / tot, `chest ${biome}`); }
    for (const [egg, rows] of Object.entries(D.geodes)) { const tot = rows.reduce((x, r) => x + r.weight, 0); for (const r of rows) if (r.item === id) consider(6 * r.weight / tot, `geode ${egg}`); }
    for (const c of CRITTER_SPAWNS) if (c.item === id) consider(c.when?.weather ? 0.5 : 1.5, `bug net ${c.where.join('/')}`);
    const days = perDay > 0 ? qty / perDay : Infinity;
    table.push(`${id.padEnd(24)} need ${String(qty).padStart(3)}  best ${perDay.toFixed(2)}/day via ${via}  → ${isFinite(days) ? days.toFixed(1) : '∞'} days`);
    const given = D.quests.some((q) => q.rewards.some((r) => r.type === 'item' && r.id === id)) || D.mail.some((m) => (m.attachments ?? []).some((r) => r.type === 'item' && r.id === id)) || D.items.get(id)?.category === 'key' || (D.items.get(id)?.tags ?? []).includes('story');
    if (!isFinite(days) && given) { table.push(`${id.padEnd(24)} story item (quest/mail reward)`); continue; }
    if (!isFinite(days)) findings.push(`${id}: no repeatable source`);
    else if (days > 10) findings.push(`${id}: ×${qty} needs ~${days.toFixed(0)} days of ${via} (> 10)`);
    else if (perDay < 0.15 && qty >= 1) findings.push(`${id}: best source ${via} gives ${(perDay * 100).toFixed(0)}% per day (< 15%) with no pity`);
  }
  return { id: 'grind', title: 'Grind walls: rite/quest items (days of one action, luck per day)', table, findings };
}

// ── 13. xp curves ───────────────────────────────────────────────────────────────────────────────────────────────
export function xpAudit(results: YearResult[]): Audit {
  const table: string[] = []; const findings: string[] = [];
  const main: Record<string, string> = { farmer: 'farming', angler: 'fishing', delver: 'delving', tea: 'teacraft', rancher: 'farming' };
  for (const r of results) {
    const end = r.days[YEAR - 1]!;
    table.push(`${r.arch.id.padEnd(13)} year-one end levels ${Object.entries(end.levels).map(([k, v]) => `${k.slice(0, 2)} ${v}`).join(' ')}`);
    const m = main[r.arch.id];
    if (m && (end.levels[m as keyof typeof end.levels] < 8)) findings.push(`${r.arch.id}: main skill ${m} only level ${end.levels[m as keyof typeof end.levels]} at the end of year one (target ~10)`);
    if (r.arch.id === 'completionist') { const lo = Math.min(...Object.values(end.levels)); if (lo < 4) findings.push(`completionist: weakest skill level ${lo} at year end (target ~5)`); }
  }
  return { id: 'xp', title: 'Skills: levels at the end of year one', table, findings };
}

export function runAudits(D: Data, results: YearResult[]): Audit[] {
  const farmer = results.find((r) => r.arch.id === 'farmer') ?? results[0];
  return [
    cropAudit(D), machineAudit(D), recipeAudit(D), shopAudit(D), loopAudit(D), energyAudit(D), animalAudit(D),
    ...(farmer ? [giftAudit(D, farmer), riteAudit(D, farmer)] : []), grindAudit(D), depthsAudit(D), fishingAudit(D),
    ...(results.length ? [buildingAudit(D, results), xpAudit(results)] : []),
  ];
}

export { YEAR };
