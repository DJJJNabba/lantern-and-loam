/**
 * Romance cutscenes (owner: scenes-a): src/content/cutscenes/romance/*.ts.
 * Loads every SceneDef and checks: step vocabulary; actor references (spawned before use); spot / tile / object
 * references against the REAL maps named in the trigger; speaker ids; portrait emotions (also inline {e:x}); emotes;
 * prop sheets (atlas manifest), sfx / music / fx ids; text that fits the dialogue box; choices that have one branch
 * per answer; triggers (maps, times, hearts ids, festivals excluded). Then runs each scene headless through EVERY
 * answer combination × both outcomes of every condition branch and asserts it terminates and commits outcomes.
 * Run: npx vitest run tests/content/scenes_romance.test.ts
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { CutsceneStep } from '@/core/apis';
import type { Condition } from '@/core/schema/common';
import type { MapDef, NpcDef, ObjectDef } from '@/core/schema';
import type { IMap } from '@/core/world';
import { makeWorldTestGame } from '@/engine/world/testing';
import { BUILTIN_PRESETS, HELPER_PRESETS } from '@/engine/fx/presets';
import { Run } from '@/systems/cutscenes/runner';
import { STAGE_STEPS } from '@/systems/cutscenes/steps';
import type { Outcome, SceneDef, StepHandler, Target } from '@/systems/cutscenes/types';

type Mod<T> = Record<string, { default?: T | T[] }>;
const flat = <T>(mods: Mod<T>, skip?: (p: string) => boolean): T[] => Object.entries(mods)
  .filter(([p]) => !skip?.(p)).flatMap(([, m]) => (m.default === undefined ? [] : Array.isArray(m.default) ? m.default : [m.default]));

const sceneMods = import.meta.glob('/src/content/cutscenes/romance/[!_]*.ts', { eager: true }) as Mod<SceneDef>;
const scenes = flat(sceneMods);
const maps = flat(import.meta.glob('/src/content/maps/*.ts', { eager: true }) as Mod<MapDef>);
const objects = flat(import.meta.glob('/src/content/objects/*.ts', { eager: true }) as Mod<ObjectDef>);
const terrains = flat(import.meta.glob('/src/content/terrains/*.ts', { eager: true }) as Mod<{ id: string }>, (p) => p.endsWith('/base.ts'));
const npcs = flat(import.meta.glob('/src/content/npcs/[!_]*.ts', { eager: true }) as Mod<NpcDef>);
const sfxIds = new Set(flat(import.meta.glob(['/src/content/sfx/*.ts', '!**/_*'], { eager: true }) as Mod<{ id: string }>).map((d) => d.id));
const ambIds = new Set(flat(import.meta.glob(['/src/content/ambience/*.ts', '!**/_*'], { eager: true }) as Mod<{ id: string }>).map((d) => d.id));
const musicIds = new Set(flat(import.meta.glob(['/src/content/music/*.ts', '!**/_*'], { eager: true }) as Mod<{ id: string }>).map((d) => d.id));
const itemIds = new Set(flat(import.meta.glob('/src/content/items/**/*.ts', { eager: true }) as Mod<{ id: string }>).map((d) => d.id));
const npcIds = new Set(npcs.map((n) => n.id));

const manifestPath = resolve(process.cwd(), 'public/atlas/manifest.json');
const spriteIds: Set<string> | null = (() => {
  if (!existsSync(manifestPath)) return null;
  const m = JSON.parse(readFileSync(manifestPath, 'utf8')) as { sprites?: { id: string }[] | Record<string, unknown> };
  return new Set(Array.isArray(m.sprites) ? m.sprites.map((s) => s.id) : Object.keys(m.sprites ?? {}));
})();

const { world } = makeWorldTestGame({ sample: false, maps, objects: objects as never, terrains: terrains as never });
const mapCache = new Map<string, IMap | null>();
const mapOf = (id: string): IMap | null => {
  if (!mapCache.has(id)) { try { mapCache.set(id, world.map(id)); } catch { mapCache.set(id, null); } }
  return mapCache.get(id)!;
};

const COURTABLE = ['wren', 'tobin', 'sorrel', 'ilka', 'kesh', 'maribel', 'dorian', 'lune'];
const KINDS = ['h2', 'h4', 'h6', 'h8', 'h10', 'bouquet', 'date1', 'date2', 'confession', 'home'];
const CONTROL = ['wait', 'set', 'branch', 'label', 'goto', 'together', 'seq', 'commit', 'end', 'give', 'flag', 'friendship', 'quest', 'mail', 'money', 'call'];
const VERBS = new Set([...CONTROL, ...Object.keys(STAGE_STEPS)]);
const EMOTIONS = new Set(['neutral', 'happy', 'sad', 'angry', 'surprised', 'blush']);
const EMOTES = new Set(['happy', 'sad', 'angry', 'love', 'question', 'exclaim', 'sleep', 'music', 'idea', 'sweat']);
const FX = new Set([...Object.keys(BUILTIN_PRESETS), ...HELPER_PRESETS]);
const FESTIVALS: [string, number][] = [['spring', 13], ['spring', 26], ['summer', 11], ['summer', 27], ['autumn', 14], ['autumn', 28], ['winter', 12], ['winter', 28]];
const MAX_PAGE = 170;
const MAX_CHOICE = 44;

type S = CutsceneStep & Record<string, unknown>;
/** Every step in document order, descending into branch lists and together / seq. */
function walk(list: readonly CutsceneStep[], out: S[] = []): S[] {
  for (const st of list) {
    const s = st as S;
    out.push(s);
    if (s.do === 'together') for (const it of (s.steps as (CutsceneStep | CutsceneStep[])[]) ?? []) walk(Array.isArray(it) ? it : [it], out);
    if (s.do === 'seq') walk((s.steps as CutsceneStep[]) ?? [], out);
    if (s.do === 'branch') for (const k of ['then', 'else']) if (Array.isArray(s[k])) walk(s[k] as CutsceneStep[], out);
  }
  return out;
}
const mapsOf = (d: SceneDef): string[] => (d.when?.map ? (Array.isArray(d.when.map) ? d.when.map : [d.when.map]) : []);
const pages = (t: unknown): string[] => (Array.isArray(t) ? (t as string[]) : typeof t === 'string' ? [t] : []);
const conds = (c: Condition | undefined, out: Condition[] = []): Condition[] => {
  if (!c) return out;
  out.push(c);
  for (const k of ['all', 'any'] as const) for (const x of c[k] ?? []) conds(x, out);
  if (c.not) conds(c.not, out);
  return out;
};

describe('romance scenes: inventory', () => {
  it('has 10 scenes for each of the 8 courtable villagers, ids unique', () => {
    const ids = scenes.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const npc of COURTABLE) for (const k of KINDS) expect(ids, `${npc}.${k}`).toContain(`romance.${npc}.${k}`);
  });
});

describe.each(scenes.map((s) => [s.id, s] as const))('%s', (id, def) => {
  const steps = walk(def.steps);
  const npc = id.split('.')[1];
  const where = mapsOf(def);

  it('trigger: real maps, valid times, known villagers, never on a festival day', () => {
    expect(def.when, 'every romance scene has a trigger').toBeTruthy();
    for (const m of where) expect(mapOf(m), `map ${m}`).toBeTruthy();
    const t = def.when!.time;
    if (t) { expect(t[0]).toBeGreaterThanOrEqual(360); expect(t[1]).toBeGreaterThan(t[0]); expect(t[1]).toBeLessThanOrEqual(26 * 60); }
    if (def.when!.zone) for (const m of where) expect(mapOf(m)!.zones.some((z) => z.id === def.when!.zone), `zone ${def.when!.zone} on ${m}`).toBe(true);
    const all = conds(def.when!.cond);
    for (const c of all) if (c.hearts) expect(npcIds.has(c.hearts.npc), c.hearts.npc).toBe(true);
    expect(all.some((c) => c.hearts?.npc === npc || (c.custom?.id === 'npc.status' && (c.custom.args as { npc: string }).npc === npc)), 'gated on this villager').toBe(true);
    const fest = JSON.stringify(def.when!.cond);
    for (const [season, day] of FESTIVALS) expect(fest, 'festival days excluded').toContain(`{"season":"${season}","day":${day}}`);
  });

  it('steps: known verbs, spawned actors, real spots, speakers, emotions, emotes, ids, text fit', () => {
    const spawned = new Set<string>();
    const problems: string[] = [];
    const checkTarget = (t: Target | undefined, what: string): void => {
      if (t === undefined || t === 'player') return;
      if (typeof t === 'string') {
        if (t.startsWith('spot:')) return checkTarget({ spot: t.slice(5) }, what);
        if (spawned.has(t)) return;
        return checkTarget({ spot: t }, what);
      }
      if (t.actor !== undefined && !spawned.has(t.actor)) problems.push(`${what}: actor "${t.actor}" not spawned yet`);
      if (t.spot !== undefined) {
        if (!where.length) problems.push(`${what}: spot "${t.spot}" in a scene without a map`);
        for (const m of where) if (!mapOf(m)?.spot(t.spot)) problems.push(`${what}: no spot "${t.spot}" on ${m}`);
      }
      if (t.tx !== undefined && t.ty !== undefined) for (const m of where) {
        const mm = mapOf(m)!;
        if (t.tx < 0 || t.ty < 0 || t.tx >= mm.width || t.ty >= mm.height) problems.push(`${what}: tile ${t.tx},${t.ty} outside ${m}`);
      }
      if (t.object !== undefined) for (const m of where) if (!mapOf(m)!.objectsOf(t.object).length) problems.push(`${what}: no object ${t.object} on ${m}`);
    };
    for (let i = 0; i < steps.length; i++) {
      const s = steps[i];
      const at = `#${i} ${s.do}`;
      if (!VERBS.has(s.do)) problems.push(`${at}: unknown verb`);
      if (s.do === 'actor' || s.do === 'object') {
        const aid = String(s.id);
        if (!spawned.has(aid) && !s.remove) {
          if (!(s.npc || s.player || s.sheet)) problems.push(`${at}: "${aid}" updated before it was spawned`);
          if (s.npc && !npcIds.has(String(s.npc))) problems.push(`${at}: unknown villager ${String(s.npc)}`);
          if (s.sheet && spriteIds && !spriteIds.has(String(s.sheet)) && String(s.sheet) !== 'char.sable.unmasked' /* optional art, stage-guarded */) problems.push(`${at}: unknown sprite ${String(s.sheet)}`);
          spawned.add(aid);
        }
        checkTarget(s.at as Target, at);
      }
      for (const k of ['actor'] as const) if ((s.do === 'move' || s.do === 'face' || s.do === 'anim' || s.do === 'emote') && !spawned.has(String(s[k]))) problems.push(`${at}: actor "${String(s[k])}" not spawned`);
      if (s.do === 'move') for (const t of (Array.isArray(s.path) ? s.path : [s.to]) as Target[]) checkTarget(t, at);
      if (s.do === 'face' && s.toward !== undefined) checkTarget(s.toward as Target, at);
      if (s.do === 'camera' && s.pan !== undefined) checkTarget(s.pan as Target, at);
      if (s.do === 'camera' && typeof s.follow === 'string' && !spawned.has(s.follow)) problems.push(`${at}: follow "${s.follow}" not spawned`);
      if (s.do === 'fx' || s.do === 'light' || s.do === 'sfx') checkTarget(s.at as Target, at);
      if (s.do === 'emote' && !EMOTES.has(String(s.emote))) problems.push(`${at}: emote ${String(s.emote)}`);
      if (s.do === 'fx' && !FX.has(String(s.preset))) problems.push(`${at}: fx preset ${String(s.preset)}`);
      if (s.do === 'sfx') { const ids = (Array.isArray(s.id) ? s.id : [s.id]) as string[]; if (!ids.some((x) => sfxIds.has(x))) problems.push(`${at}: sfx ${ids.join('|')}`); }
      if (s.do === 'music' && s.id !== null && !musicIds.has(String(s.id))) problems.push(`${at}: music ${String(s.id)}`);
      if (s.do === 'ambience') for (const k of Object.keys((s.layers as Record<string, number>) ?? {})) if (!ambIds.has(k)) problems.push(`${at}: ambience ${k}`);
      if (s.do === 'give' && !itemIds.has(String(s.item))) problems.push(`${at}: item ${String(s.item)}`);
      if (s.do === 'friendship' && !npcIds.has(String(s.npc))) problems.push(`${at}: friendship npc ${String(s.npc)}`);
      if (s.do === 'say') {
        if (s.npc !== undefined && !npcIds.has(String(s.npc))) problems.push(`${at}: speaker ${String(s.npc)}`);
        if (s.emotion !== undefined && !EMOTIONS.has(String(s.emotion))) problems.push(`${at}: emotion ${String(s.emotion)}`);
        for (const p of pages(s.text)) {
          if (!p.trim()) problems.push(`${at}: empty page`);
          if (p.replace(/\{e:[a-z]+\}/g, '').length > MAX_PAGE) problems.push(`${at}: page too long (${p.length}): ${p.slice(0, 40)}…`);
          for (const m of p.matchAll(/\{e:([a-z]+)\}/g)) if (!EMOTIONS.has(m[1])) problems.push(`${at}: inline emotion ${m[1]}`);
          for (const m of p.matchAll(/\{([a-z]+)\}/g)) if (!['player', 'farm', 'name'].includes(m[1])) problems.push(`${at}: token {${m[1]}}`);
        }
        const ch = s.choices as string[] | undefined;
        if (ch) {
          if (ch.length < 2 || ch.length > 3) problems.push(`${at}: ${ch.length} choices`);
          for (const c of ch) if (c.length > MAX_CHOICE) problems.push(`${at}: choice too long: ${c}`);
          const branches = steps.slice(i + 1).filter((b) => b.do === 'branch' && b.var === (s.set ?? 'choice')).slice(0, ch.length);
          if (branches.length !== ch.length) problems.push(`${at}: ${ch.length} answers but ${branches.length} branches`);
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it('interiors: nobody stands where the dialogue box hides them', () => {
    // 480x270 view; the box + bottom bar cover screen y > ~214. Small rooms are centred, tall ones clamp to the floor.
    const problems: string[] = [];
    for (const m of where) {
      const map = mapOf(m)!;
      if (map.def.kind === 'outdoor') continue;
      const H = map.height * 16;
      const feetY = (row: number): number => (H <= 270 ? (270 - H) / 2 : -(H - 270)) + (row + 1) * 16;
      const rowOf = (t: Target | undefined): number | null => {
        if (!t || typeof t === 'string') return null;
        if (t.spot) { if (/^(exit|entry)$|^door\./.test(t.spot)) return null; const sp = map.spot(t.spot); return sp ? Math.floor((sp.ty * 16 + 14 + (t.dy ?? 0)) / 16) : null; }
        if (t.ty !== undefined) return t.ty + Math.floor(((t.dy ?? 0) + 14) / 16);
        return null;
      };
      steps.forEach((s, i) => {
        const leaving = steps.slice(i + 1, i + 5).some((n) => n.do === 'actor' && (n.remove || n.alpha === 0) && (n.id === s.id || n.id === s.actor));
        if (leaving) return;
        let t: Target | undefined;
        if ((s.do === 'actor' || s.do === 'object') && s.npc) t = s.at as Target;
        if (s.do === 'move') t = (Array.isArray(s.path) ? (s.path as Target[])[(s.path as Target[]).length - 1] : s.to) as Target;
        const r = rowOf(t);
        if (r !== null && feetY(r) > 214) problems.push(`#${i} ${s.do} ${String(s.id ?? s.actor)} -> row ${r} on ${m} (hidden under the dialogue box)`);
      });
    }
    expect(problems).toEqual([]);
  });

  it('nobody stands inside furniture (drawn under it by the y-sort)', () => {
    const defs = new Map(objects.map((o) => [o.id, o]));
    const problems: string[] = [];
    for (const m of where) {
      const map = mapOf(m)!;
      const feetOf = (t: Target | undefined): { x: number; y: number } | null => {
        if (!t || typeof t === 'string') return null;
        if (t.spot) { const sp = map.spot(t.spot); return sp ? { x: sp.tx * 16 + 8 + (t.dx ?? 0), y: sp.ty * 16 + 14 + (t.dy ?? 0) } : null; }
        if (t.tx !== undefined && t.ty !== undefined) return { x: t.tx * 16 + 8 + (t.dx ?? 0), y: t.ty * 16 + 14 + (t.dy ?? 0) };
        return null;
      };
      steps.forEach((s, i) => {
        let t: Target | undefined;
        if ((s.do === 'actor' || s.do === 'object') && (s.npc || s.player)) t = s.at as Target;
        if (s.do === 'move') t = (Array.isArray(s.path) ? (s.path as Target[])[(s.path as Target[]).length - 1] : s.to) as Target;
        const p = feetOf(t);
        if (!p) return;
        const tx = Math.floor(p.x / 16), ty = Math.floor(p.y / 16);
        for (const o of map.objectsIn({ x: tx, y: ty, w: 1, h: 1 })) {
          const d = defs.get(o.type);
          if (!d || d.layer === 'floor' || d.layer === 'overhead') continue;
          const bottom = (o.ty + (d.size?.[1] ?? 1)) * 16;
          if (p.y < bottom - 1) problems.push(`#${i} ${s.do} ${String(s.id ?? s.actor)} stands in ${o.type} on ${m} (feet ${p.y} < ${bottom}): add dy`);
        }
      });
    }
    expect(problems).toEqual([]);
  });

  it('has exactly one player choice (friendship scenes) or at most one (courtship)', () => {
    const asks = steps.filter((s) => s.do === 'say' && Array.isArray(s.choices)).length;
    if (/\.h\d+$/.test(id)) expect(asks).toBe(1);
    else expect(asks).toBeLessThanOrEqual(1);
  });

  it('terminates and commits on every answer × condition path', async () => {
    const asks = steps.filter((s) => s.do === 'say' && Array.isArray(s.choices)).map((s) => (s.choices as string[]).length);
    const combos: number[][] = [[]];
    for (const n of asks) { const next: number[][] = []; for (const c of combos) for (let k = 0; k < n; k++) next.push([...c, k]); combos.splice(0, combos.length, ...next); }
    for (const truth of [false, true]) for (const combo of combos) {
      const plan = [...combo];
      const logs: string[] = [];
      const commits: { ops: Outcome[]; final: boolean }[] = [];
      const handlers = new Map<string, StepHandler>(Object.entries(STAGE_STEPS));
      handlers.set('say', (st, run) => { const s = st as S; if (Array.isArray(s.choices)) run.vars[String(s.set ?? 'choice')] = plan.shift() ?? 0; });
      const run = new Run(id, def.steps, {
        handlers,
        commit: async (ops, final) => { commits.push({ ops, final }); },
        test: () => truth,
        log: (...a) => logs.push(a.map(String).join(' ')),
      });
      let done = false;
      const p = run.play().then(() => { done = true; });
      for (let i = 0; i < 20000 && !done; i++) { run.tick(0.5); await Promise.resolve(); }
      await p;
      expect(logs, `${id} [${combo.join(',')}] cond=${truth}`).toEqual([]);
      expect(commits.some((c) => c.final), 'final commit').toBe(true);
      const ops = commits.flatMap((c) => c.ops);
      expect(ops.length, `${id} [${combo.join(',')}] cond=${truth} commits something`).toBeGreaterThan(0);
      for (const o of ops) if (o.type === 'friendship') { expect(o.npc).toBe(npc); expect(o.points).toBeGreaterThan(0); expect(o.points).toBeLessThanOrEqual(60); }
    }
  });
});
