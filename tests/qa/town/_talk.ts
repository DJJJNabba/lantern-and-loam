/**
 * Pure helpers for the conversation audit (qa-town): a condition evaluator over a hypothetical situation (so the
 * whole tier × season × weather × time × weekday space can be swept without touching the game clock), and a walker
 * that lists every Condition inside a structure.
 */
import type { Condition } from '@/core/schema';
import type { Season, Weather } from '@/core/types';

export interface Situation {
  /** speaker id + bonds with them; other villagers' bonds are 0 */
  npc: string; hearts: number;
  season: Season; weather: Weather; time: number; dow: number; day: number; year: number;
  map?: string;
  flags: ReadonlySet<string>;
}
export interface Eval { ok: boolean; chance: boolean }

const list = <T>(v: T | T[]): T[] => (Array.isArray(v) ? v : [v]);
const inRange = (v: number, r: number | [number, number]): boolean => (Array.isArray(r) ? v >= r[0] && v <= r[1] : v === r);

/** Evaluate like src/kernel/conditions.ts; `chance` counts as passing but is reported. */
export function evaluate(c: Condition | undefined, s: Situation): Eval {
  if (!c) return { ok: true, chance: false };
  let chance = false;
  const fail = { ok: false, chance: false };
  if (c.season !== undefined && !list(c.season).includes(s.season)) return fail;
  if (c.day !== undefined && !inRange(s.day, c.day)) return fail;
  if (c.dayOfWeek !== undefined && !list(c.dayOfWeek).includes(s.dow)) return fail;
  if (c.year !== undefined && (Array.isArray(c.year) ? !inRange(s.year, c.year) : s.year < c.year)) return fail;
  if (c.time !== undefined && !(s.time >= c.time[0] && s.time < c.time[1])) return fail;
  if (c.weather !== undefined && !list(c.weather).includes(s.weather)) return fail;
  if (c.map !== undefined && (!s.map || !list(c.map).includes(s.map))) return fail;
  if (c.flag !== undefined && !list(c.flag).every((f) => s.flags.has(f))) return fail;
  if (c.notFlag !== undefined && list(c.notFlag).some((f) => s.flags.has(f))) return fail;
  if (c.hearts !== undefined) {
    const h = c.hearts.npc === s.npc ? s.hearts : 0;
    if (c.hearts.min !== undefined && h < c.hearts.min) return fail;
    if (c.hearts.max !== undefined && h > c.hearts.max) return fail;
  }
  if (c.hasItem !== undefined) return fail;
  if (c.skill !== undefined && c.skill.min > 0) return fail;
  if (c.quest !== undefined && c.quest.state !== 'not_started') return fail;
  if (c.custom !== undefined) {
    const id = c.custom.id;
    if (id === 'misty') { if (s.weather !== 'mist') return fail; }
    else if (id === 'npc.met') { if ((c.custom.args as { npc?: string })?.npc !== s.npc) return fail; }
    else if (id === 'npc.status') { const st = (c.custom.args as { status?: string | string[] })?.status; if (!list(st ?? []).some((x) => x === (s.hearts >= 2 ? 'friend' : 'acquainted'))) return fail; }
    else return fail; // festival, rained_yesterday, almanac.*, depths.* … not true for a fresh save
  }
  for (const sub of c.all ?? []) { const r = evaluate(sub, s); if (!r.ok) return fail; chance ||= r.chance; }
  if (c.any !== undefined) { const rs = c.any.map((x) => evaluate(x, s)); const okr = rs.filter((r) => r.ok); if (!okr.length) return fail; chance ||= okr.every((r) => r.chance); }
  if (c.not !== undefined) { const r = evaluate(c.not, s); if (r.ok && !r.chance) return fail; }
  if (c.chance !== undefined) chance = true;
  return { ok: true, chance };
}

/** Every Condition object nested in a value (when/any/all/not). */
export function conditionsIn(c: Condition | undefined, out: Condition[] = []): Condition[] {
  if (!c || typeof c !== 'object') return out;
  out.push(c);
  for (const x of c.all ?? []) conditionsIn(x, out);
  for (const x of c.any ?? []) conditionsIn(x, out);
  if (c.not) conditionsIn(c.not, out);
  return out;
}

/** Tokens a page uses: `{name}` / `{name:arg}` (not `{{`). */
export function tokens(text: string): { name: string; arg?: string }[] {
  const out: { name: string; arg?: string }[] = [];
  for (const m of text.matchAll(/(?<!\{)\{([^{}:]+)(?::([^{}]*))?\}/g)) out.push({ name: m[1]!, ...(m[2] !== undefined ? { arg: m[2] } : {}) });
  return out;
}
