/**
 * Flag ledger (owner: fix-story): every flag READ by a Condition / objective / branch anywhere in content, and every
 * flag SET by content outcomes (quest/rite/mail rewards, scene `flag` steps, dialogue choices, building/boss/script
 * defs) or by system code (SYSTEM_SETS below, kept in step with `grep -rn "flags.set(" src/systems src/engine`).
 * Used by tests/content/flags.test.ts and the audit script .scratch/fix-story/ledger.ts.
 */
import type { DefRec } from '../../tools/validate/load';

export interface FlagUse { flag: string; where: string }
export interface Ledger { reads: Map<string, string[]>; sets: Map<string, string[]> }

/** Flags set by system code with literal ids or fixed patterns (`*` = one or more dotted segments). */
export const SYSTEM_SETS: string[] = [
  // rites (src/systems/rites): rite.<id>, lantern.<id>, boons (RiteDef rewards are walked as content), eight lit
  'rite.*', 'lantern.*', 'cloudgate.open',
  // rites boons (src/systems/rites/wardens.ts `unlocks`)
  'farm.glasshouse', 'recipe.tea_shed', 'farm.mist_gentle', 'tea.rare_cultivars', 'tarn.ferry', 'cedarhush.spirit_paths',
  'spirit_glade.open', 'steamrest.hot', 'steamrest.bathhouse', 'pasture.upper_meadow', 'ranch.silk', 'ranch.deluxe',
  'kettlewick.night_market', 'mist.silver', 'finale.done',
  // depths / combat
  'depths.dream_calmed', 'depths.boss.*', 'depths.firstflame_taken', 'depths.lower',
  // quests system sightings (src/systems/quests/engine.ts SIGHTINGS)
  'lantern.loam.found',
  // building
  'farm.terrace.*', 'farmhouse.tier.*',
  // festivals
  'festival.*.held', 'festival.*.won.*', 'festival.keepsake.*', 'festival.long_night.kept',
  'festival.harvest_table.ribbon', 'festival.harvest_table.book', 'festival.steam_snow_fair.sculpture',
  'festival.steam_snow_fair.ice_fishing',
  // story system (src/systems/story)
  'story.first_light.*', 'story.postgame', 'story.credits',
  // almanac
  'archive.donated.*', 'archive.set.*', 'archive.masons.discount',
  // living (pets)
  'living.dog.adoptable',
];

const asList = (v: unknown): string[] => (typeof v === 'string' ? [v] : Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

function add(m: Map<string, string[]>, flag: string, where: string): void {
  if (!flag) return;
  const l = m.get(flag) ?? m.set(flag, []).get(flag)!;
  if (!l.includes(where)) l.push(where);
}

/** Registries whose top-level `flag` field is a flag the system SETS when the thing happens. */
const SETTING_TOP: Record<string, boolean> = { rites: true, buildings: true, monsters: true };

export function buildLedger(defs: DefRec[]): Ledger {
  const reads = new Map<string, string[]>();
  const sets = new Map<string, string[]>();
  const seen = new WeakSet<object>();
  const walk = (node: unknown, where: string, path: string[], top: boolean, registry: string): void => {
    if (!node || typeof node !== 'object') return;
    if (seen.has(node as object)) return;
    seen.add(node as object);
    if (Array.isArray(node)) { for (const n of node) walk(n, where, path, false, registry); return; }
    const o = node as Record<string, unknown>;
    const inRewards = path.some((p) => /^rewards?$/.test(p) || p === 'reward');
    const inObjectives = path.some((p) => p === 'objectives');
    let handled = false;
    if (o.do === 'flag') { for (const f of asList(o.flag)) add(sets, f, where); handled = true; }
    else if (o.type === 'flag' && typeof o.flag === 'string') { add(inObjectives && !inRewards ? reads : sets, o.flag, where); handled = true; } else if (Array.isArray(o.reply) && typeof o.flag === 'string') { add(sets, o.flag, where); handled = true; }
    else if (top && SETTING_TOP[registry] && typeof o.flag === 'string') { add(sets, o.flag, where); }
    // `flags: [...]` in festival rewards / custom outcomes
    if (inRewards && Array.isArray(o.flags)) for (const f of asList(o.flags)) add(sets, f, where);
    for (const [k, v] of Object.entries(o)) {
      if (typeof v === 'function') continue;
      if (!handled && (k === 'flag' || k === 'notFlag') && !(top && SETTING_TOP[registry] && k === 'flag')) {
        for (const f of asList(v)) add(reads, f, where);
        continue;
      }
      if (k === 'flag' && handled) continue;
      walk(v, where, [...path, k], false, registry);
    }
  };
  for (const d of defs) walk(d.def, `${d.registry}:${d.id}`, [], true, d.registry);
  return { reads, sets };
}

const toRe = (p: string): RegExp => new RegExp(`^${p.split('*').map((s) => s.replace(/[.]/g, '\\.')).join('[a-z0-9_.]+')}$`);
const SYS_RES = SYSTEM_SETS.map(toRe);
export const setBySystem = (flag: string): boolean => SYS_RES.some((r) => r.test(flag));

export function readNeverSet(l: Ledger): string[] {
  return [...l.reads.keys()].filter((f) => !l.sets.has(f) && !setBySystem(f)).sort();
}
export function setNeverRead(l: Ledger): string[] {
  return [...l.sets.keys()].filter((f) => !l.reads.has(f)).sort();
}
