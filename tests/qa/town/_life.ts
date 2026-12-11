/**
 * Village-life simulator for qa-town: runs the REAL npc system over the real maps at an accelerated clock and
 * samples every villager every few game minutes. Pure observation; the analysis lives in village-life.test.ts.
 */
import type { Game } from '@/core/game';
import type { NpcDef, ScheduleStop } from '@/core/schema';
import type { Season, Weather } from '@/core/types';
import type { Harness } from '../../integration/_harness';
import type { AgentState, NpcShared } from '@/systems/npc/types';

export interface Sample { t: number; map: string; tx: number; ty: number; stop: number; arrived: boolean; doing?: string }
export interface ShopSample { t: number; shop: string; reason: string; open: boolean; note: boolean; planned: boolean }
export interface DayRun {
  key: string; season: Season; day: number; dow: number; weather: Weather;
  plans: Record<string, { plan: string; stops: ScheduleStop[] }>;
  samples: Record<string, Sample[]>;
  shops: ShopSample[];
  logs: string[];
  ms: number;
}

export const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const STEP_MIN = 10;
export const DAY_START = 360;
export const DAY_LAST = 1550;

function agents(g: Game): Record<string, AgentState> {
  return (g.state.shared<NpcShared>('npc', () => ({ day: -1, agents: {}, overrides: {} })).value.agents) as Record<string, AgentState>;
}

/** Capture the `npc` debug channel (no route / no path / missing spot). Idempotent. */
export function captureNpcLog(g: Game): string[] {
  const dbg = g.debug as unknown as { log: (ch: string, ...a: unknown[]) => void; __qa?: string[] };
  if (dbg.__qa) return dbg.__qa;
  const buf: string[] = [];
  const orig = dbg.log.bind(dbg);
  dbg.log = (ch: string, ...a: unknown[]) => {
    if (ch === 'npc') buf.push(a.map((x) => (typeof x === 'string' ? x : x instanceof Error ? x.message : JSON.stringify(x))).join(' '));
    try { orig(ch, ...a); } catch { /* */ }
  };
  dbg.__qa = buf;
  return buf;
}

/**
 * Simulate one day 06:00 → 01:50 with the given date and weather. `park` = where the player stands (a map with a
 * player gets collisions and door sfx; default: an empty corner of cloudgate so every villager walks unwatched).
 */
export function simulateDay(h: Harness, o: { year?: number; season: Season; day: number; weather: Weather; speed?: number; park?: { map: string; spot: string } }): DayRun {
  const g = h.g;
  const t0 = Date.now();
  const log = captureNpcLog(g);
  const logStart = log.length;
  const park = o.park ?? { map: 'cloudgate', spot: 'cloud_sea' };
  try { h.travel(park.map, park.spot); } catch { h.travel('farm', 'start'); }
  g.clock.set({ year: o.year ?? 1, season: o.season, day: o.day, minutes: DAY_START });
  g.clock.setWeather(o.weather, o.weather);
  // the npc system re-plans on its next step when the day index changed; force it if it did not
  const npc = g.systems.get('npc');
  h.secs(0.05);
  const shops = g.systems.has('shops') ? g.systems.get('shops') : null;
  const shopDefs = g.content.shops.all().filter((s) => s.keeper && !s.id.startsWith('festival_'));
  const run: DayRun = {
    key: `${o.season}-${o.day}-${DOW[(o.day - 1) % 7]}-${o.weather}`, season: o.season, day: o.day, dow: g.clock.dayOfWeek, weather: o.weather,
    plans: {}, samples: {}, shops: [], logs: [], ms: 0,
  };
  for (const def of g.content.npcs.all()) {
    const p = npc.planOf(def.id);
    run.plans[def.id] = { plan: p?.plan ?? 'none', stops: [...(p?.stops ?? [])] };
    run.samples[def.id] = [];
  }
  const speed = o.speed ?? 20;
  const record = (): void => {
    const now = g.clock.minutes;
    const ag = agents(g);
    for (const id of Object.keys(run.samples)) {
      const a = ag[id];
      if (!a) continue;
      run.samples[id]!.push({ t: now, map: a.map, tx: a.tx, ty: a.ty, stop: a.stop, arrived: a.arrived, ...(a.doing ? { doing: a.doing } : {}) });
    }
    if (shops) {
      for (const def of shopDefs) {
        let st;
        try { st = shops.status(def.id); } catch { continue; }
        if (st.reason !== 'open' && st.reason !== 'away') continue; // closed by hours / day / flag
        const plan = run.plans[def.keeper!]?.stops ?? [];
        let idx = -1;
        for (let i = 0; i < plan.length; i++) if (plan[i]!.time <= now) idx = i;
        const cur = plan[idx];
        // the keeper's plan has them at the counter for 20+ minutes already (walking time allowed)
        const planned = !!cur && /^counter|stall$|^fen\.cart$|station\.cart$|post\.counter/.test(cur.spot) && cur.time <= now - 20;
        run.shops.push({ t: now, shop: def.id, reason: st.reason, open: st.open, note: st.opens !== undefined, planned });
      }
    }
  };
  record();
  while (g.clock.minutes < DAY_LAST) {
    const before = g.clock.minutes;
    g.clock.speed = speed;
    h.t.run((STEP_MIN * 0.75) / speed);
    g.clock.speed = 1;
    if (g.clock.minutes <= before) break; // clock stopped (day ended?)
    record();
  }
  run.logs = log.slice(logStart);
  run.ms = Date.now() - t0;
  return run;
}

export function stopTile(g: Game, s: ScheduleStop): { tx: number; ty: number; solid: boolean } | null {
  if (s.map === 'offstage' || !g.world.hasMap(s.map)) return null;
  const sp = g.world.map(s.map).spot(s.spot);
  if (!sp) return null;
  return { tx: sp.tx, ty: sp.ty, solid: g.world.map(s.map).isSolid(sp.tx, sp.ty) };
}

export const homeOf = (d: NpcDef): { map: string; spot: string } => d.home;
