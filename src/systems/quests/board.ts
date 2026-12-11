/**
 * Notice board: deterministic daily request generation (pure) + the shared board store and the accept action.
 * Requests are drawn only from things that can actually be had this season (crop/forage/fish seasons, early ore and
 * monsters once someone has been down the Hollow Stair, default cooking recipes).
 */
import type { Content } from '@/core/content';
import type { Game } from '@/core/game';
import { ActionError, type Store } from '@/core/net';
import type { QuestDef } from '@/core/schema/story';
import type { Season } from '@/core/types';
import type { QuestEngine } from './engine';
import type { BoardNote, BoardState } from './types';
import { VOICES, voiceFor, type Voice } from './voices';

export interface GenContext {
  season: Season;
  dayIndex: number;
  /** Deepest Hollow Stair floor reached so far (0 = never went down). */
  deepest: number;
  /** Uniform [0,1) source, deterministic per day. */
  rand: () => number;
}

type Cand = { kind: BoardNote['kind']; source?: string; item?: string; monster?: string; value: number; name: string };

const MAX_PRICE = 150;

/** Everything that could be asked for today. Exported for tests. */
export function candidates(c: Pick<Content, 'items' | 'crops' | 'forage' | 'fish' | 'recipes' | 'monsters'>, ctx: Pick<GenContext, 'season' | 'deepest'>): Cand[] {
  const out: Cand[] = [];
  const seen = new Set<string>();
  const add = (cand: Cand) => { const k = `${cand.kind}:${cand.item ?? cand.monster}`; if (!seen.has(k)) { seen.add(k); out.push(cand); } };
  const item = (id: string) => c.items.find(id);
  for (const crop of c.crops.all()) {
    if (!crop.seasons.includes(ctx.season) || crop.kind === 'bush' || crop.kind === 'log') continue;
    const it = item(crop.produce);
    if (!it || it.price <= 0 || it.price > MAX_PRICE || !item(crop.seed)) continue;
    add({ kind: 'bring', source: 'crop', item: it.id, value: it.price, name: it.name });
  }
  for (const f of c.forage.all()) {
    if (!f.seasons.includes(ctx.season)) continue;
    if (f.where.every((w) => w === 'spirit_glade' || w === 'pass')) continue; // hidden or locked places
    const it = item(f.item);
    if (!it || it.price <= 0 || it.price > MAX_PRICE) continue;
    add({ kind: 'bring', source: 'forage', item: it.id, value: it.price, name: it.name });
  }
  for (const f of c.fish.all()) {
    if (f.legendary || f.weather?.length || f.difficulty > 50) continue;
    if (f.seasons !== 'all' && !f.seasons.includes(ctx.season)) continue;
    if (f.waters.every((w) => w === 'cave' || w === 'tarn_deep')) continue;
    const it = item(f.id);
    if (!it || it.price <= 0 || it.price > MAX_PRICE) continue;
    add({ kind: 'bring', source: 'fish', item: it.id, value: it.price, name: it.name });
    add({ kind: 'catch', source: 'fish', item: it.id, value: it.price, name: it.name });
  }
  if (ctx.deepest >= 1) {
    for (const it of c.items.all()) {
      if (it.category === 'ore' && it.price > 0 && it.price <= 30) add({ kind: 'bring', source: 'ore', item: it.id, value: it.price, name: it.name });
    }
    for (const m of c.monsters.all()) {
      if (m.boss) continue;
      const reachable = (m.spawn ?? []).some((s) => (s.floors ? s.floors[0] <= Math.max(ctx.deepest, 5) : (s.biome ?? []).includes('root_cellars')));
      if (reachable) add({ kind: 'slay', monster: m.id, value: 25 + m.hp, name: m.name });
    }
  }
  for (const r of c.recipes.all()) {
    if (r.kind !== 'cook' || !r.unlock?.default) continue;
    const it = item(r.output.id);
    if (it && it.price > 0 && it.price <= MAX_PRICE * 2) add({ kind: 'bring', source: 'dish', item: it.id, value: it.price, name: it.name });
  }
  return out;
}

/** Generate today's 1–3 notes. Pure and deterministic for the same content + context. */
export function generateRequests(c: Pick<Content, 'items' | 'crops' | 'forage' | 'fish' | 'recipes' | 'monsters' | 'npcs'>, ctx: GenContext): BoardNote[] {
  const pool = candidates(c, ctx);
  const givers = c.npcs.all().map((n) => n.id).filter((id) => id !== 'sable').sort();
  if (!pool.length || !givers.length) return [];
  const r = ctx.rand;
  const pick = <T>(a: readonly T[]): T => a[Math.floor(r() * a.length) % a.length]!;
  const count = 1 + Math.floor(r() * 3);
  const notes: BoardNote[] = [];
  const usedGiver = new Set<string>(), usedThing = new Set<string>();
  for (let n = 0, tries = 0; n < count && tries < 40; tries++) {
    const giver = pick(givers);
    if (usedGiver.has(giver)) continue;
    const voice = voiceFor(giver);
    // Prefer what this villager cares about, else anything.
    const liked = pool.filter((p) => voice.likes.includes(p.source ?? p.kind) || voice.likes.includes(p.kind));
    const cand = pick(liked.length && r() < 0.75 ? liked : pool);
    const key = cand.item ?? cand.monster ?? '';
    if (usedThing.has(key)) continue;
    usedGiver.add(giver); usedThing.add(key);
    notes.push(makeNote(c, `${ctx.dayIndex}.${n}`, giver, voice, cand, r));
    n++;
  }
  return notes;
}

function makeNote(c: Pick<Content, 'npcs'>, id: string, giver: string, v: Voice, cand: Cand, r: () => number): BoardNote {
  const qty = cand.kind === 'catch' ? 1
    : cand.kind === 'slay' ? 3 + Math.floor(r() * 4)
    : Math.max(1, Math.min(10, Math.round((60 + r() * 120) / Math.max(8, cand.value))));
  const mult = 2 + r(); // 2–3x item value
  const reward = Math.max(30, Math.round((cand.value * qty * mult) / 5) * 5);
  const lines = cand.kind === 'bring'
    ? v.lines[(cand.source ?? 'crop') as 'crop'] ?? v.lines.any ?? GENERIC.bring!
    : v.lines[cand.kind] ?? GENERIC[cand.kind]!;
  const tpl = lines[Math.floor(r() * lines.length) % lines.length]!;
  const text = fill(tpl, { qty: String(qty), thing: cand.name, things: qty > 1 ? plural(cand.name) : cand.name });
  const giverName = c.npcs.find(giver)?.name ?? giver;
  const title = cand.kind === 'slay' ? `${giverName}: Pests below` : cand.kind === 'catch' ? `${giverName}: A ${cand.name}` : `${giverName}: ${qty} ${qty > 1 ? plural(cand.name) : cand.name}`;
  return {
    id, giver, kind: cand.kind, ...(cand.source ? { source: cand.source } : {}), title, text: `${text}\n${v.sign}`,
    ...(cand.item ? { item: cand.item } : {}), ...(cand.monster ? { monster: cand.monster } : {}), qty, reward, friendship: 150,
  };
}

const GENERIC: Record<string, string[]> = {
  bring: ['Could someone bring me {qty} {things}?'],
  slay: ['{qty} {things} have been bothering the delvers on the upper floors. Please see to them.'],
  catch: ['I have a fancy for a {thing}. Fresh, if you can.'],
};

const fill = (tpl: string, vars: Record<string, string>) => tpl.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? '');
function plural(s: string): string {
  if (/(s|sh|ch|x)$/i.test(s)) return `${s}es`;
  if (/[^aeiou]y$/i.test(s)) return `${s.slice(0, -1)}ies`;
  if (/(fish|ore|rice|millet|sesame|corn|kale|parsley|thyme|cress|salt|mint)$/i.test(s)) return s;
  return `${s}s`;
}

/** The quest a note becomes when accepted. */
export function noteQuest(note: BoardNote): QuestDef {
  const objectives: QuestDef['objectives'] =
    note.kind === 'bring' ? [{ type: 'deliver', item: note.item!, qty: note.qty, to: note.giver }]
    : note.kind === 'slay' ? [{ type: 'slay', ...(note.monster ? { monster: note.monster } : {}), qty: note.qty }]
    : [{ type: 'catch', fish: note.item!, qty: note.qty }];
  return {
    id: `req.${note.id}`, title: note.title.replace(/^[^:]+: /, ''), kind: 'request', giver: note.giver,
    description: note.text, objectives, days: 2,
    rewards: [{ type: 'money', amount: note.reward }, { type: 'friendship', npc: note.giver, points: note.friendship }],
  };
}

/** Upcoming festivals (within 3 days) and birthdays this week, for pinned notices. */
export function notices(c: Pick<Content, 'festivals' | 'npcs'>, season: Season, day: number): { kind: 'festival' | 'birthday'; title: string; text: string; npc?: string; day: number }[] {
  const out: { kind: 'festival' | 'birthday'; title: string; text: string; npc?: string; day: number }[] = [];
  for (const f of c.festivals.all()) {
    if (f.season === season && f.day >= day && f.day - day <= 3) {
      const when = f.day === day ? 'Today' : f.day - day === 1 ? 'Tomorrow' : `In ${f.day - day} days`;
      out.push({ kind: 'festival', title: f.name, text: `${when}. ${f.description}`, day: f.day });
    }
  }
  const week0 = Math.floor((day - 1) / 7) * 7 + 1;
  for (const n of c.npcs.all()) {
    const b = n.birthday;
    if (b && b.season === season && b.day >= day && b.day < week0 + 7) {
      const when = b.day === day ? 'today!' : `on ${WEEKDAY_NAMES[(b.day - 1) % 7]} (day ${b.day}).`;
      out.push({ kind: 'birthday', title: `${n.name}'s birthday`, text: `${n.name}'s birthday is ${when} A small gift goes a long way.`, npc: n.id, day: b.day });
    }
  }
  return out.sort((a, b) => a.day - b.day);
}

/** Small seeded PRNG (mulberry32) so generation does not depend on how much the game rng was used. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const MAX_REQUESTS = 3;
const WEEKDAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export class BoardService {
  readonly store: Store<BoardState>;
  readonly accept: (a: { id: string }) => Promise<string>;

  constructor(private readonly game: Game, private readonly engine: QuestEngine) {
    this.store = game.state.shared<BoardState>('board', () => ({ day: -1, notes: [], n: 0 }));
    this.accept = game.net.action('board.accept', (ctx, a: { id: string }) => {
      const i = this.store.value.notes.findIndex((n) => n.id === a?.id);
      const note = this.store.value.notes[i];
      if (!note) throw new ActionError('That note is gone', 'bad_args');
      if (note.taken) throw new ActionError('Someone already took that one', 'taken');
      const open = this.engine.active().filter((id) => this.engine.def(id)?.kind === 'request').length;
      if (open >= MAX_REQUESTS) throw new ActionError(`You can take ${MAX_REQUESTS} requests at a time`, 'full');
      const def = noteQuest(note);
      this.engine.define(def);
      this.store.update((d) => { d.notes[i]!.taken = ctx.player.id; d.notes[i]!.quest = def.id; });
      this.engine.start(def.id);
      return def.id;
    });
  }

  /** (authority) Post today's notes (idempotent per day). */
  refresh(force = false): void {
    const today = this.game.clock.dayIndex;
    if (!force && this.store.value.day === today) return;
    const seed = hashSeed(`${this.game.world?.seed ?? 0}:board:${today}`);
    const notes = generateRequests(this.game.content, { season: this.game.clock.season, dayIndex: today, deepest: this.engine.store.value.deepest, rand: seeded(seed) });
    this.store.reset({ day: today, notes, n: this.store.value.n + notes.length });
  }
}

function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export { VOICES };
