/**
 * Story content (owner: storydata): the Nine Lanterns, quests, mail, festivals, story items and villager gift tastes.
 * Checks ids resolve, rite sets are satisfiable and paced across the year, quest chains are acyclic and reachable
 * from the starter chain, every flag used is declared in docs/design/story.md, and gift tastes are well formed.
 * Run: npx vitest run tests/content/story.test.ts
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Condition, FestivalDef, ItemDef, MailDef, NpcDef, QuestDef, Reward, RiteDef } from '@/core/schema';
import { loadAll, type Loaded } from '../../tools/validate/load';
import { Collector } from '../../tools/validate/types';
import { walkRefs, type ItemGraph } from '../../tools/validate/refs';
import { checkWorld, type MapInfo } from '../../tools/validate/world';
import { CRITTER_SPAWNS } from '@/content/items/wild_critters';
import starterQuests from '@/content/quests/starter';
import mainQuests from '@/content/quests/main';
import storylineQuests from '@/content/quests/storylines';
import villagerQuests from '@/content/quests/villagers';
import favourQuests from '@/content/quests/favours';
import ottilieMail from '@/content/mail/ottilie';
import lanternMail from '@/content/mail/lanterns';
import calendarMail from '@/content/mail/calendar';
import friendMail from '@/content/mail/friends';
import festivals from '@/content/festivals/festivals';
import storyItems from '@/content/items/story_keys';

const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
const RITES = ['loam', 'leaf', 'stream', 'grove', 'hearth', 'stone', 'herd', 'craft', 'moon'];
const LOCATIONS: Record<string, [string, string]> = {
  loam: ['farm', 'lantern_loam'], leaf: ['terrace_road', 'lantern_leaf'], stream: ['mirror_tarn', 'lantern_stream'],
  grove: ['cedarhush', 'lantern_grove'], hearth: ['steamrest', 'lantern_hearth'], stone: ['hollow_stair', 'lantern_stone'],
  herd: ['high_pasture', 'lantern_herd'], craft: ['whisperstalk', 'lantern_craft'], moon: ['cloudgate', 'lantern_moon'],
};
const FESTIVALS: Record<string, [string, number]> = {
  first_flush: ['spring', 13], mistblossom_viewing: ['spring', 26], paddy_splash: ['summer', 11], firefly_vigil: ['summer', 27],
  harvest_table: ['autumn', 14], lanternfall: ['autumn', 28], steam_snow_fair: ['winter', 12], long_night_kindling: ['winter', 28],
};
const VILLAGERS = ['wren', 'tobin', 'sorrel', 'ilka', 'kesh', 'maribel', 'dorian', 'lune', 'oriel', 'posy', 'hale', 'odessa', 'pim', 'juno',
  'fen', 'yew', 'berto', 'hollis', 'maren', 'linnet', 'garrick', 'sable', 'bram', 'nessa', 'anselm', 'thessaly', 'ysolde', 'stellan'];
/** Item sources that a player can reach in the first spring (shops open from day 1, spring festivals, spring mail). */
const EARLY_SOURCES = /^(shop:(pantry|teahouse|forge|carpentry|fishmonger|lodge|inn|fen_cart|pasture|apothecary|festival_first_flush|festival_mistblossom_viewing)|mail:(posy_welcome|posy_first_week)|node:(depths\.(rock|gem)_cellar|wild))/;
const STORY_MD = readFileSync(resolve(__dirname, '../../docs/design/story.md'), 'utf8');

const myQuests: QuestDef[] = [...mainQuests, ...storylineQuests, ...villagerQuests, ...favourQuests];
const allQuests: QuestDef[] = [...starterQuests, ...myQuests];
const myMail: MailDef[] = [...ottilieMail, ...lanternMail, ...calendarMail, ...friendMail];

let data: Loaded;
let graph: ItemGraph;
let items: Map<string, ItemDef>;
let rites: RiteDef[];
const critters = new Set(CRITTER_SPAWNS.map((c) => c.item));

beforeAll(async () => {
  const warn = console.warn; console.warn = () => {};
  try {
    data = await loadAll({ bake: false });
    graph = walkRefs(new Collector(data));
    items = new Map(data.content.items.all().map((i) => [i.id, i]));
    rites = data.content.rites.all().filter((r) => !r.id.startsWith('dev_'));
  } finally { console.warn = warn; }
}, 90_000);

const obtainable = (id: string): boolean => (graph.sources.get(id)?.size ?? 0) > 0 || critters.has(id);
const withTag = (tag: string): ItemDef[] => [...items.values()].filter((i) => i.tags?.includes(tag) || i.category === tag);
const seasonsOf = (it: ItemDef | undefined): string[] => (it?.tags ?? []).filter((t) => t.startsWith('season.')).map((t) => t.slice(7));

function walkCond(c: Condition | undefined, out: { flags: string[]; quests: string[] }): void {
  if (!c) return;
  for (const f of ([] as string[]).concat(c.flag ?? [], c.notFlag ?? [])) out.flags.push(f);
  if (c.quest) out.quests.push(c.quest.id);
  c.all?.forEach((x) => walkCond(x, out)); c.any?.forEach((x) => walkCond(x, out)); if (c.not) walkCond(c.not, out);
}

describe('the Nine Lanterns', () => {
  it('defines exactly the nine rites at the lore locations', () => {
    expect(rites.map((r) => r.id).sort()).toEqual([...RITES].sort());
    for (const r of rites) expect([r.location.map, r.location.spot], r.id).toEqual(LOCATIONS[r.id]);
  });

  it('has 4-6 offering sets of 3-5 slots, unique ids, valid need counts', () => {
    for (const r of rites) {
      expect(r.offerings.length, r.id).toBeGreaterThanOrEqual(4);
      expect(r.offerings.length, r.id).toBeLessThanOrEqual(6);
      expect(new Set(r.offerings.map((o) => o.id)).size, r.id).toBe(r.offerings.length);
      for (const o of r.offerings) {
        expect(o.items.length, `${r.id}.${o.id}`).toBeGreaterThanOrEqual(2);
        expect(o.items.length, `${r.id}.${o.id}`).toBeLessThanOrEqual(5);
        if (o.need !== undefined) expect(o.need, `${r.id}.${o.id}`).toBeLessThan(o.items.length);
        expect(o.name.length, `${r.id}.${o.id}`).toBeGreaterThan(3);
      }
      expect(r.boon.length, r.id).toBeGreaterThan(40);
    }
  });

  it('uses some need-N sets, tag slots and quality requirements across the nine', () => {
    const sets = rites.flatMap((r) => r.offerings);
    expect(sets.filter((o) => o.need).length).toBeGreaterThanOrEqual(8);
    expect(sets.flatMap((o) => o.items).filter((i) => i.tag).length).toBeGreaterThanOrEqual(8);
    expect(sets.flatMap((o) => o.items).filter((i) => i.quality).length).toBeGreaterThanOrEqual(5);
  });

  it('every slot is satisfiable from obtainable items', () => {
    const bad: string[] = [];
    for (const r of rites) for (const o of r.offerings) for (const s of o.items) {
      if (s.id) { if (!items.has(s.id) || !obtainable(s.id)) bad.push(`${r.id}.${o.id}: ${s.id}`); }
      else if (s.tag) { if (!withTag(s.tag).some((i) => obtainable(i.id))) bad.push(`${r.id}.${o.id}: tag ${s.tag}`); }
      else bad.push(`${r.id}.${o.id}: empty slot`);
    }
    expect(bad).toEqual([]);
    // rare crops the Moon rite needs: their seeds must have a source too
    for (const seed of ['moonpetal_seeds', 'wardenroot_seeds']) expect(obtainable(seed), seed).toBe(true);
  });

  it('every lantern needs something from at least three seasons', () => {
    for (const r of rites) {
      // The Lantern of Loam is the tutorial lantern: by design it can be relit within the first spring.
      if (r.id === 'loam') continue;
      const forced = new Set<string>();
      for (const o of r.offerings) {
        const need = o.need ?? o.items.length;
        for (const s of SEASONS) {
          const only = o.items.filter((i) => i.id && seasonsOf(items.get(i.id)).length === 1 && seasonsOf(items.get(i.id))[0] === s).length;
          if (only > o.items.length - need) forced.add(s);
        }
      }
      expect([...forced].length, `${r.id} forces ${[...forced].join(',')}`).toBeGreaterThanOrEqual(3);
    }
  });

  it("Loam's first set is spring produce (completable in the first two weeks)", () => {
    const loam = rites.find((r) => r.id === 'loam')!;
    for (const s of loam.offerings[0].items) expect(seasonsOf(items.get(s.id!)), s.id).toContain('spring');
  });

  it('the Moon asks for the Firstflame and needs the other eight', () => {
    const moon = rites.find((r) => r.id === 'moon')!;
    expect([...(moon.requires ?? [])].sort()).toEqual(RITES.filter((r) => r !== 'moon').sort());
    expect(moon.offerings.flatMap((o) => o.items).some((i) => i.id === 'firstflame')).toBe(true);
    expect(items.get('firstflame')?.category).toBe('key');
  });
});

describe('story items', () => {
  it('have one-sentence descriptions and a source', () => {
    for (const i of storyItems) {
      expect(i.description, i.id).toMatch(/[.!]$/);
      expect(i.description.slice(0, -1), i.id).not.toMatch(/[.!?] [A-Z]/);
      expect(obtainable(i.id), `${i.id} has no source`).toBe(true);
    }
  });
  it('bouquet and keepsake are giftable (not key items)', () => {
    for (const id of ['bouquet', 'keepsake']) expect(items.get(id)?.category, id).not.toBe('key');
  });
});

describe('quests', () => {
  it('ids are unique and every referenced id resolves', () => {
    const ids = new Set(allQuests.map((q) => q.id));
    expect(ids.size).toBe(allQuests.length);
    const npcs = new Set(data.content.npcs.ids());
    const mail = new Set(data.content.mail.ids());
    const bad: string[] = [];
    for (const q of myQuests) {
      if (q.giver && !npcs.has(q.giver)) bad.push(`${q.id}: giver ${q.giver}`);
      for (const n of q.next ?? []) if (!ids.has(n)) bad.push(`${q.id}: next ${n}`);
      const c = { flags: [] as string[], quests: [] as string[] }; walkCond(q.start, c);
      for (const r of c.quests) if (!ids.has(r)) bad.push(`${q.id}: start quest ${r}`);
      for (const o of q.objectives) {
        if ((o.type === 'talk') && !npcs.has(o.npc)) bad.push(`${q.id}: talk ${o.npc}`);
        if (o.type === 'deliver' && (!npcs.has(o.to) || !items.has(o.item))) bad.push(`${q.id}: deliver ${o.item} to ${o.to}`);
      }
      for (const r of q.rewards) if (r.type === 'mail' && !mail.has(r.id)) bad.push(`${q.id}: mail ${r.id}`);
      expect(q.description.length, q.id).toBeGreaterThan(40);
      expect(q.objectives.length, q.id).toBeGreaterThan(0);
    }
    expect(bad).toEqual([]);
  });

  it('has ~25 main quests and 40+ side quests, with a quest given by every villager', () => {
    expect(mainQuests.length).toBeGreaterThanOrEqual(22);
    expect(myQuests.filter((q) => q.kind === 'side').length).toBeGreaterThanOrEqual(40);
    const givers = new Set(allQuests.map((q) => q.giver));
    expect(VILLAGERS.filter((v) => !givers.has(v))).toEqual([]);
  });

  it('`next` chains are acyclic', () => {
    const by = new Map(allQuests.map((q) => [q.id, q]));
    const state = new Map<string, 1 | 2>();
    const visit = (id: string, path: string[]): void => {
      if (state.get(id) === 2) return;
      if (state.get(id) === 1) throw new Error(`cycle: ${[...path, id].join(' -> ')}`);
      state.set(id, 1);
      for (const n of by.get(id)?.next ?? []) visit(n, [...path, id]);
      state.set(id, 2);
    };
    for (const q of allQuests) expect(() => visit(q.id, [])).not.toThrow();
  });

  it('every quest is reachable from the starter chain', () => {
    const reach = new Set<string>(starterQuests.map((q) => q.id));
    let grew = true;
    while (grew) {
      grew = false;
      for (const q of allQuests) {
        if (reach.has(q.id)) continue;
        const fromNext = allQuests.some((p) => reach.has(p.id) && p.next?.includes(q.id));
        const c = { flags: [] as string[], quests: [] as string[] }; walkCond(q.start, c);
        const fromStart = q.start !== undefined && c.quests.every((r) => reach.has(r));
        if (fromNext || fromStart) { reach.add(q.id); grew = true; }
      }
    }
    expect(allQuests.filter((q) => !reach.has(q.id)).map((q) => q.id)).toEqual([]);
  });

  it('the main line reaches the finale', () => {
    const ids = new Set(mainQuests.map((q) => q.id));
    for (const id of ['tea_chest', 'loam_relit', 'the_firstflame', 'eight_lights', 'moon_lantern', 'light_kept']) expect(ids.has(id), id).toBe(true);
    expect(mainQuests.find((q) => q.id === 'moon_lantern')!.objectives[0]).toMatchObject({ type: 'flag', flag: 'rite.moon' });
  });
});

describe('mail', () => {
  it('40+ letters, unique ids, reactions for every lantern', () => {
    expect(myMail.length).toBeGreaterThanOrEqual(40);
    const ids = myMail.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const r of RITES) expect(ids, r).toContain(`rite.${r}.reaction`);
  });
  it('has the five Ottilie letters and an invitation two days before each festival', () => {
    for (const id of ['ottilie_tea_chest', 'ottilie_to_posy', 'ottilie_moon_notes', 'ottilie_duck_letter', 'ottilie_almanac_last']) {
      expect(myMail.find((m) => m.id === id), id).toBeTruthy();
    }
    for (const [fid, [season, day]] of Object.entries(FESTIVALS)) {
      const inv = myMail.find((m) => m.id === `invite_${fid}`);
      expect(inv, fid).toBeTruthy();
      expect(inv!.when).toMatchObject({ season, day: [day - 2, day - 1] });
    }
  });
  it('mail sent by quests or rites has no `when`; recipe/item attachments resolve', () => {
    const sentByReward = new Set<string>();
    const collect = (rs: Reward[] | undefined) => rs?.forEach((r) => { if (r.type === 'mail') sentByReward.add(r.id); });
    allQuests.forEach((q) => collect(q.rewards)); rites.forEach((r) => collect(r.rewards));
    for (const m of myMail) {
      if (sentByReward.has(m.id)) expect(m.when, m.id).toBeUndefined();
      for (const a of m.attachments ?? []) {
        if (a.type === 'item') expect(items.has(a.id), `${m.id}: ${a.id}`).toBe(true);
        if (a.type === 'recipe') expect(data.content.recipes.has(a.id), `${m.id}: recipe ${a.id}`).toBe(true);
      }
    }
  });
});

describe('maps and spots', () => {
  let world: Map<string, MapInfo>;
  beforeAll(async () => {
    const warn = console.warn; const log = console.log; console.warn = () => {}; console.log = () => {};
    try { world = await checkWorld(new Collector(data)); } finally { console.warn = warn; console.log = log; }
  }, 120_000);
  const has = (map: string, spot?: string): boolean => {
    const info = world.get(map);
    return !!info?.map && (spot === undefined || info.spots.has(spot));
  };
  it('every rite stands on its lantern spot', () => {
    for (const r of rites) expect(has(r.location.map, r.location.spot), `${r.id}: ${r.location.map}/${r.location.spot}`).toBe(true);
  });
  it('every reach objective and festival venue exists', () => {
    const bad: string[] = [];
    for (const q of myQuests) for (const o of q.objectives) if (o.type === 'reach' && !has(o.map, o.spot)) bad.push(`${q.id}: ${o.map}/${o.spot ?? ''}`);
    for (const f of festivals as FestivalDef[]) if (!has(f.map)) bad.push(`festival ${f.id}: ${f.map}`);
    expect(bad).toEqual([]);
  });
});

describe('festivals', () => {
  it('match the GDD table with shops and activities', () => {
    const fs = festivals as FestivalDef[];
    expect(fs.map((f) => f.id).sort()).toEqual(Object.keys(FESTIVALS).sort());
    for (const f of fs) {
      expect([f.season, f.day], f.id).toEqual(FESTIVALS[f.id]);
      expect(f.shop, f.id).toBe(`festival_${f.id}`);
      expect(data.content.shops.has(f.shop!), f.id).toBe(true);
      expect(f.hours[0], f.id).toBeLessThan(f.hours[1]);
      expect(f.activities?.length ?? 0, f.id).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('flags', () => {
  it('every flag the story content uses is declared in docs/design/story.md', () => {
    const flags = new Set<string>();
    const fromCond = (c: Condition | undefined) => { const o = { flags: [] as string[], quests: [] as string[] }; walkCond(c, o); o.flags.forEach((f) => flags.add(f)); };
    for (const q of myQuests) {
      fromCond(q.start);
      for (const o of q.objectives) if (o.type === 'flag') flags.add(o.flag);
      for (const r of q.rewards) if (r.type === 'flag') flags.add(r.flag);
    }
    for (const m of myMail) fromCond(m.when);
    for (const r of rites) if (r.flag) flags.add(r.flag);
    const missing = [...flags].filter((f) => !STORY_MD.includes(`\`${f}\``));
    expect(missing).toEqual([]);
  });
});

describe('gift tastes', () => {
  it('every villager has well-formed tastes', () => {
    for (const id of VILLAGERS) {
      const g = (data.content.npcs.find(id) as NpcDef | undefined)?.gifts;
      expect(g, id).toBeTruthy();
      expect(g!.love!.length, `${id} loves`).toBeGreaterThanOrEqual(5);
      expect(g!.love!.length, `${id} loves`).toBeLessThanOrEqual(10);
      expect(g!.like!.length, `${id} likes`).toBeGreaterThanOrEqual(8);
      expect(g!.like!.length, `${id} likes`).toBeLessThanOrEqual(15);
      expect(g!.dislike!.length, `${id} dislikes`).toBeGreaterThan(0);
      expect(g!.hate!.length, `${id} hates`).toBeGreaterThan(0);
      for (const s of [...g!.love!, ...g!.like!, ...g!.dislike!, ...g!.hate!]) {
        if (s.startsWith('tag:')) expect(withTag(s.slice(4)).length, `${id}: ${s}`).toBeGreaterThan(0);
        else if (!s.startsWith('category:')) expect(items.has(s), `${id}: ${s}`).toBe(true);
      }
    }
  });

  it('every villager has at least two loves obtainable in the first spring', () => {
    const early = (it: ItemDef): boolean => seasonsOf(it).includes('spring') && !it.tags?.includes('rare')
      || [...(graph.sources.get(it.id) ?? [])].some((s) => EARLY_SOURCES.test(s))
      || (critters.has(it.id) && seasonsOf(it).includes('spring'));
    const short: string[] = [];
    for (const id of VILLAGERS) {
      const loves = (data.content.npcs.find(id) as NpcDef).gifts!.love!;
      const n = loves.filter((s) => s.startsWith('tag:') ? withTag(s.slice(4)).some(early) : !s.startsWith('category:') && early(items.get(s)!)).length;
      if (n < 2) short.push(`${id} (${n})`);
    }
    expect(short).toEqual([]);
  });
});
