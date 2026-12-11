/**
 * Balance simulator — closed-form economics on the real data: crop gold per tile per day, machine routes and their
 * value-add per machine-day, recipe value ratios. Pure functions of `Data`. Owner: balance.
 */
import type { CropDef, ProcessDef } from '@/core/schema';
import { DAYS, SEASONS, matching, price, unitValue, type Data } from './data';
import type { Season } from '@/core/types';

// ── machines ─────────────────────────────────────────────────────────────────────────────────────────────────────

export interface Route {
  machine: string;
  process: ProcessDef;
  /** Plain value of everything that goes in (input + extras + fuel). */
  inValue: number;
  /** Plain value of what comes out. */
  outValue: number;
  /** Days the machine is busy. */
  days: number;
  /** Value added per input unit of `item`. */
  addPerUnit: number;
  /** Value added per machine-day. */
  addPerMachineDay: number;
}

/** Every machine route that accepts `item` as the main input. */
export function routesFor(D: Data, item: string): Route[] {
  const out: Route[] = [];
  const def = D.items.get(item); if (!def) return out;
  for (const m of D.machines) {
    const fuel = m.fuel ? (m.fuel.id ? price(D, m.fuel.id) : 0) * m.fuel.qty : 0;
    for (const p of m.processes) {
      if (!p.input) continue;
      const ok = p.input.id ? p.input.id === item : !!p.input.tag && (def.tags ?? []).includes(p.input.tag);
      if (!ok) continue;
      const o = D.items.get(p.output.id); if (!o) continue;
      if (o.category === 'seed' || o.category === 'sapling') continue;
      const extras = (p.extra ?? []).reduce((a, e) => a + (e.id ? price(D, e.id) : 0) * e.qty, 0);
      const inValue = def.price * p.input.qty + extras + fuel;
      const outValue = unitValue(D, o.id, 0, p.output.flavor ? item : undefined) * (p.output.qty ?? 1);
      const days = Math.max(p.minutes / 1440, 1 / 24);
      out.push({
        machine: m.id, process: p, inValue, outValue, days,
        addPerUnit: (outValue - inValue) / p.input.qty,
        addPerMachineDay: (outValue - inValue) / Math.max(days, 1), // a machine is collected at most ~once a day
      });
      break; // first matching process wins (row.ts rule 1)
    }
  }
  return out;
}

/** Best value per input unit after one machine step (raw if nothing beats it). */
export function bestUnitValue(D: Data, item: string, allowed?: (machine: string) => boolean): { value: number; via: string } {
  let best = { value: price(D, item), via: 'raw' };
  for (const r of routesFor(D, item)) {
    if (allowed && !allowed(r.machine)) continue;
    const extrasPer = (r.inValue - price(D, item) * r.process.input.qty) / r.process.input.qty;
    const v = r.outValue / r.process.input.qty - extrasPer;
    if (v > best.value) best = { value: v, via: `${r.machine.replace('machine.', '')}→${r.process.output.id}` };
  }
  return best;
}

// ── crops ────────────────────────────────────────────────────────────────────────────────────────────────────────

export const growDays = (c: CropDef): number => c.stages.reduce((a, b) => a + b, 0);
export const expYield = (c: CropDef): number => {
  const y = c.yield ?? { min: 1, max: 1 };
  return (Math.floor(y.min) + Math.max(Math.floor(y.min), Math.floor(y.max))) / 2 + (y.extraChance ?? 0);
};

/** Consecutive growing window (days) starting on day 1 of `from`; glasshouse = 112. */
export function windowDays(c: CropDef, from: Season): number {
  if (!c.seasons.length) return 4 * DAYS;
  let n = 0; let i = SEASONS.indexOf(from);
  for (let k = 0; k < 4 && c.seasons.includes(SEASONS[(i + k) % 4]!); k++) n += DAYS;
  return n;
}

export interface CropStat {
  id: string; produce: string; kind: CropDef['kind']; seasons: Season[]; grow: number; regrow?: number;
  seed: number; sell: number; yield: number; harvests: number; window: number;
  profitPerTile: number; gPerTileDay: number; procGPerTileDay: number; via: string;
  /** Energy per tile per window (watering 2/day for daily crops, planting/till 2 each replant). */
  energyPerTile: number;
  /** Chimes per energy point. */
  gPerEnergy: number;
  xpPerTileDay: number;
}

/** Crop economics planted on day 1 of its first season (economy.md §2 method), using the real content. */
export function cropStat(D: Data, c: CropDef, from?: Season, opts: { qualityMult?: number; allowed?: (m: string) => boolean } = {}): CropStat | null {
  const seedDef = D.items.get(c.seed); const prod = D.items.get(c.produce);
  if (!seedDef || !prod) return null;
  const season = from ?? c.seasons[0] ?? 'spring';
  const window = c.kind === 'bush' ? 0 : windowDays(c, season);
  const seed = seedDef.buyPrice ?? seedDef.price * 2;
  const g = growDays(c);
  const y = expYield(c);
  let harvests = 0; let plantings = 0; let day = 0;
  if (c.regrowDays) {
    if (g <= window) { harvests = 1 + Math.floor((window - g) / c.regrowDays); plantings = 1; }
  } else {
    while (day + g <= window) { harvests++; plantings++; day += g; }
  }
  if (c.kind === 'bush' || !harvests) return null;
  const q = opts.qualityMult ?? 1;
  const sell = prod.price;
  const profit = harvests * y * sell * q - plantings * seed;
  const best = bestUnitValue(D, c.produce, opts.allowed);
  const procProfit = harvests * y * best.value * (best.via === 'raw' ? q : 1) - plantings * seed;
  const waterDays = c.water === 'daily' ? window : 0;
  const energyPerTile = waterDays * 2 + plantings * 2;
  const cr = c.xp;
  return {
    id: c.id, produce: c.produce, kind: c.kind, seasons: c.seasons, grow: g, regrow: c.regrowDays, seed, sell, yield: y,
    harvests, window, profitPerTile: profit, gPerTileDay: profit / window, procGPerTileDay: procProfit / window, via: best.via,
    energyPerTile, gPerEnergy: energyPerTile ? profit / energyPerTile : Infinity, xpPerTileDay: (harvests * cr) / window,
  };
}

/** Design tier of a crop row (economy.md §1 bands), from its tags and seed price. */
export function cropTier(D: Data, c: CropDef): 'staple' | 'solid' | 'showcase' | 'rare' | 'paddy' | 'log' {
  const seed = D.items.get(c.seed);
  if ((c.tags ?? []).includes('rare') || seed?.tags?.includes('rare')) return 'rare';
  if (c.kind === 'paddy') return (seed?.buyPrice ?? 0) >= 150 ? 'showcase' : 'paddy'; // Streamroot is the paddy showcase (economy.md §2)
  if (c.kind === 'log') return 'log';
  if (!c.seasons.length) return 'showcase';
  const s = D.items.get(c.produce)?.price ?? 0;
  if (!c.regrowDays && s >= 200) return 'showcase';
  if (c.regrowDays || c.kind === 'trellis') return 'solid';
  return 'staple';
}

/** Ingredient value of a recipe/process input list (cheapest matching item for tags). */
export function inputsValue(D: Data, inputs: { id?: string; tag?: string; qty: number }[], how: 'min' | 'median' = 'min'): number {
  let v = 0;
  for (const i of inputs) {
    const ids = matching(D, i).filter((x) => !(D.items.get(x)?.tags ?? []).includes('dish'));
    const vs = ids.map((x) => price(D, x)).filter((p) => p > 0).sort((a, b) => a - b);
    v += (how === 'min' ? vs[0] ?? 0 : vs[Math.floor(vs.length / 2)] ?? 0) * i.qty;
  }
  return v;
}
