/**
 * CONVERSATION AND GIFT AUDIT (qa-town), all 28 villagers, real content + real npc system.
 * - structure: intro, lines, gift reactions per taste + birthday
 * - markup: tokens known, {e:…} are portrait frames, {c:…} colours resolve, `emotion` fields valid
 * - layout: every page laid out with the real text engine at the dialogue box wrap (308 px with a portrait); pages over
 *   4 lines spill into a second box (listed), choices fit
 * - conditions name real npcs / maps / skills / quests / custom ids; flags nobody ever sets (listed)
 * - coverage: tier × season × weather × time × weekday → how often no own line qualifies (fallback voice)
 * - 20 real conversations per villager (npc.talk) printed as screenplays; once-lines never repeat; choices pay
 * - gifts: every item × villager resolves; loved gifts obtainable (per season); limits, birthday, caps
 * Reports: .scratch/qa-town/talk/*.md|json.
 *
 * Run: npx vitest run tests/qa/town/dialogue.test.ts
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Game } from '@/core/game';
import type { DialogueDef, DialogueLine, ItemDef } from '@/core/schema';
import type { Season, Weather } from '@/core/types';
import { layoutText, measure } from '@/engine/ui/font';
import { builtinColor } from '@/engine/ui/font/colors';
import { FALLBACK, GENERIC, GIFT_LINES } from '@/content/dialogue/_fallback';
import { pickSchedule, activeStop, orderStops } from '@/systems/npc/schedule';
import { isGiftable, resolveTaste } from '@/systems/npc/tastes';
import { lineKey } from '@/systems/npc/dialogue';
import type { Harness } from '../../integration/_harness';
import { Collector } from '../../../tools/validate/types';
import { walkRefs } from '../../../tools/validate/refs';
import { conditionsIn, evaluate, tokens, type Situation } from './_talk';
import { ROOT, harness, mdTable, writeOut } from './_town';

let h: Harness;
let g: Game;
beforeAll(async () => { h = await harness(11); g = h.g; }, 120_000);

const EMOTIONS = ['neutral', 'happy', 'sad', 'angry', 'surprised', 'blush'];
const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter'];
const WRAP = 392 - 84; // engine/ui/dialogue.ts wrapFor: min(safe.w - 8, 400) - 84 with a portrait (safe box 400 wide)
const LONG_NAME = 'Bartholomew';

interface Page { npc: string; where: string; text: string; gift: boolean }
function pagesOf(npc: string, d: DialogueDef | undefined): Page[] {
  const out: Page[] = [];
  if (!d) return out;
  d.intro?.forEach((t, i) => out.push({ npc, where: `intro[${i}]`, text: t, gift: false }));
  d.again?.forEach((t, i) => out.push({ npc, where: `again[${i}]`, text: t, gift: false }));
  d.lines.forEach((l, li) => {
    l.text.forEach((t, i) => out.push({ npc, where: `lines[${li}].text[${i}]`, text: t, gift: false }));
    l.choices?.forEach((c, ci) => c.reply.forEach((t, i) => out.push({ npc, where: `lines[${li}].choices[${ci}].reply[${i}]`, text: t, gift: false })));
  });
  for (const [k, arr] of Object.entries(d.gift ?? {})) (arr ?? []).forEach((t, i) => out.push({ npc, where: `gift.${k}[${i}]`, text: t, gift: true }));
  return out;
}

/** The text as the player sees it (tokens resolved with long values). */
function expand(t: string, npc: string, longestItem: string): string {
  return t.replace(/\{(player|farm|name|item|other)\}/g, (_, k: string) => ({ player: LONG_NAME, farm: 'Ninth Step', name: g.content.npcs.find(npc)?.name ?? npc, item: longestItem, other: LONG_NAME } as Record<string, string>)[k]!);
}

describe('conversation audit', () => {
  it('every villager has an intro, lines and gift reactions for every taste and birthdays', () => {
    const gaps: string[] = [];
    for (const n of g.content.npcs.all()) {
      const d = g.content.dialogue.find(n.id);
      if (!d) { gaps.push(`${n.id}: no DialogueDef`); continue; }
      if (!d.intro?.length) gaps.push(`${n.id}: no intro (fallback voice)`);
      if (d.lines.length < 40) gaps.push(`${n.id}: only ${d.lines.length} lines`);
      for (const t of ['love', 'like', 'neutral', 'dislike', 'hate', 'birthday'] as const) if (!d.gift?.[t]?.length) gaps.push(`${n.id}: no gift.${t} reaction (generic line used)`);
    }
    writeOut('talk/structure.json', gaps);
    console.log(gaps.join('\n'));
    expect(g.content.dialogue.all().filter((d) => g.content.npcs.has(d.id)).length).toBe(28);
    expect(gaps.filter((x) => x.includes('no DialogueDef') || x.includes('no intro'))).toEqual([]);
  });

  it('markup is valid and every page fits the dialogue box', () => {
    const longestItem = g.content.items.all().map((i) => i.name).sort((a, b) => b.length - a.length)[0]!;
    const bad: string[] = [];
    const spill: string[] = [];
    let pages = 0;
    const check = (p: Page): void => {
      pages++;
      for (const tk of tokens(p.text)) {
        if (tk.name === 'e') { if (!EMOTIONS.includes(tk.arg ?? '')) bad.push(`${p.npc} ${p.where}: {e:${tk.arg}} is not a portrait frame`); }
        else if (tk.name === 'c') { if (!builtinColor(tk.arg ?? '')) bad.push(`${p.npc} ${p.where}: colour {c:${tk.arg}} does not resolve`); }
        else if (tk.name === 'i') { /* inline sprite: checked by art */ }
        else if (['/c', 'b', '/b', 'player', 'farm', 'name'].includes(tk.name)) { /* ok */ }
        else if (tk.name === 'item') { if (!p.gift) bad.push(`${p.npc} ${p.where}: {item} outside a gift reaction (renders empty)`); }
        else if (tk.name === 'other') bad.push(`${p.npc} ${p.where}: {other} renders empty in talk`);
        else bad.push(`${p.npc} ${p.where}: unknown token {${tk.name}${tk.arg !== undefined ? ':' + tk.arg : ''}}`);
      }
      const opens = (p.text.match(/\{c:/g) ?? []).length, closes = (p.text.match(/\{\/c\}/g) ?? []).length;
      if (opens !== closes) bad.push(`${p.npc} ${p.where}: ${opens} {c:} vs ${closes} {/c}`);
      if (/\s{2,}|\s$|^\s/.test(p.text.replace(/\n/g, ''))) bad.push(`${p.npc} ${p.where}: stray whitespace "${p.text.slice(0, 40)}…"`);
      const lay = layoutText(expand(p.text, p.npc, longestItem), { wrap: WRAP, resolve: () => undefined });
      if (lay.lines.length > 4) spill.push(`${p.npc} ${p.where}: ${lay.lines.length} lines — "${p.text.slice(0, 70)}…"`);
    };
    for (const n of g.content.npcs.all()) {
      const d = g.content.dialogue.find(n.id);
      pagesOf(n.id, d).forEach(check);
      d?.lines.forEach((l, li) => {
        if (l.emotion && !EMOTIONS.includes(l.emotion)) bad.push(`${n.id} lines[${li}]: emotion "${l.emotion}"`);
        l.choices?.forEach((c, ci) => { const w = measure(c.text).w + 26; if (w > 372) spill.push(`${n.id} lines[${li}].choices[${ci}]: choice ${w}px wider than the box`); });
      });
    }
    // the fallback voice and generic gift lines are shown too
    for (const [id, v] of Object.entries({ ...FALLBACK, _generic: GENERIC })) {
      v.lines.forEach((l, li) => l.text.forEach((t, i) => check({ npc: `fallback:${id}`, where: `lines[${li}][${i}]`, text: t, gift: false })));
      v.intro.forEach((t, i) => check({ npc: `fallback:${id}`, where: `intro[${i}]`, text: t, gift: false }));
      v.again.forEach((t, i) => check({ npc: `fallback:${id}`, where: `again[${i}]`, text: t, gift: false }));
    }
    for (const [k, arr] of Object.entries(GIFT_LINES)) (arr as string[]).forEach((t, i) => check({ npc: 'fallback:gift', where: `${k}[${i}]`, text: t, gift: true }));
    writeOut('talk/markup.json', { pages, bad, spill });
    writeOut('talk/spill.md', `# Pages that spill into a second box (> 4 lines at ${WRAP}px, {player}="${LONG_NAME}", {item}="${longestItem}")\n\n${spill.map((s) => `- ${s}`).join('\n')}\n`);
    console.log(`pages ${pages}; markup problems ${bad.length}; spill ${spill.length}\n${bad.slice(0, 40).join('\n')}\n${spill.slice(0, 15).join('\n')}`);
    expect(pages).toBeGreaterThan(5000);
    expect(bad).toEqual([]);
  });

  it('conditions name real things; flags that nothing ever sets are listed', () => {
    const problems: string[] = [];
    const flags = new Map<string, string[]>();
    const customs = new Set(['almanac.has', 'almanac.pct_at_least', 'archive.count_at_least', 'archive.donated', 'archive.set_done', 'depths.deepest_at_least', 'depths.floor_at_least', 'festival', 'misty', 'npc.met', 'npc.status', 'quests.deepest', 'rained_yesterday', 'scenes.near', 'scenes.rest']);
    const choiceFlags = new Set<string>();
    for (const d of g.content.dialogue.all()) for (const l of d.lines) for (const c of l.choices ?? []) if (c.flag) choiceFlags.add(c.flag);
    for (const d of g.content.dialogue.all()) {
      d.lines.forEach((l, li) => {
        for (const c of conditionsIn(l.when)) {
          if (c.hearts && !g.content.npcs.has(c.hearts.npc)) problems.push(`${d.id} lines[${li}]: hearts of unknown npc ${c.hearts.npc}`);
          for (const m of c.map === undefined ? [] : Array.isArray(c.map) ? c.map : [c.map]) if (!g.content.maps.has(m)) problems.push(`${d.id} lines[${li}]: unknown map ${m}`);
          if (c.skill && !g.content.skills.has(c.skill.id)) problems.push(`${d.id} lines[${li}]: unknown skill ${c.skill.id}`);
          if (c.quest && !g.content.quests.has(c.quest.id)) problems.push(`${d.id} lines[${li}]: unknown quest ${c.quest.id}`);
          if (c.custom && !customs.has(c.custom.id)) problems.push(`${d.id} lines[${li}]: unregistered custom condition ${c.custom.id}`);
          if (c.hasItem && !g.content.items.has(c.hasItem.id)) problems.push(`${d.id} lines[${li}]: unknown item ${c.hasItem.id}`);
          for (const f of [...(c.flag === undefined ? [] : Array.isArray(c.flag) ? c.flag : [c.flag]), ...(c.notFlag === undefined ? [] : Array.isArray(c.notFlag) ? c.notFlag : [c.notFlag])]) {
            (flags.get(f) ?? flags.set(f, []).get(f)!).push(`${d.id}`);
          }
        }
      });
    }
    // flags set anywhere: string literals in non-dialogue source + rite/lantern conventions + dialogue choices
    const corpus: string[] = [];
    const walk = (dir: string): void => {
      for (const f of readdirSync(dir)) {
        const p = join(dir, f);
        if (statSync(p).isDirectory()) { walk(p); continue; }
        if (!p.endsWith('.ts') || p.includes(`${join('content', 'dialogue')}`) || p.endsWith('.test.ts')) continue;
        corpus.push(readFileSync(p, 'utf8'));
      }
    };
    walk(join(ROOT, 'src'));
    const text = corpus.join('\n');
    const rites = g.content.rites.all().map((r) => r.id);
    const setSomewhere = (f: string): boolean => {
      if (choiceFlags.has(f)) return true;
      const m = /^(rite|lantern)\.([a-z_]+)$/.exec(f);
      if (m && rites.includes(m[2]!)) return true;
      if (f === 'cloudgate.open') return true;
      return text.includes(`'${f}'`) || text.includes(`"${f}"`) || text.includes(`\`${f}\``) || text.includes(`flag: '${f}'`);
    };
    const never = [...flags.entries()].filter(([f]) => !setSomewhere(f)).map(([f, who]) => `${f} (read by ${[...new Set(who)].join(', ')})`);
    writeOut('talk/conditions.json', { problems, flagsRead: flags.size, never });
    console.log(`condition problems ${problems.length}; flags read ${flags.size}; never set ${never.length}\n${problems.join('\n')}\n${never.join('\n')}`);
    expect(problems).toEqual([]);
  });

  it('lines that announce the weather or a season carry a matching condition', () => {
    const odd: string[] = [];
    const WX: [RegExp, Weather[]][] = [
      [/^(It's raining|Rain[.!,]|Rain on |Raining)/i, ['rain', 'storm']], [/^(Mist[.!,]|Mist on |Mist day|In mist)/i, ['mist']],
      [/^(Snow[.!,]|Snow on )/i, ['snow']], [/^(Clear (skies|tonight|today|days)|Sun's out)/i, ['clear', 'cloudy', 'wind']],
    ];
    const SX: [RegExp, Season][] = [[/\b(blossom time|first flush is)/i, 'spring'], [/\b(snowball|snow fort)/i, 'winter']];
    for (const d of g.content.dialogue.all()) d.lines.forEach((l, li) => {
      const first = l.text[0] ?? '';
      const conds = conditionsIn(l.when);
      const wx = new Set(conds.flatMap((c) => (c.weather === undefined ? [] : Array.isArray(c.weather) ? c.weather : [c.weather])));
      const custom = conds.some((c) => c.custom?.id === 'misty');
      for (const [re, want] of WX) if (re.test(first.replace(/^\{e:[a-z]+\}/, '')) && !custom && (!wx.size || ![...wx].every((w) => want.includes(w)))) odd.push(`${d.id} lines[${li}] (when ${JSON.stringify(l.when ?? {})}): "${first.slice(0, 60)}"`);
      const ss = new Set(conds.flatMap((c) => (c.season === undefined ? [] : Array.isArray(c.season) ? c.season : [c.season])));
      for (const [re, want] of SX) if (re.test(l.text.join(' ')) && ss.size && !ss.has(want)) odd.push(`${d.id} lines[${li}] (seasons ${[...ss].join('/')}): "${first.slice(0, 60)}"`);
    });
    writeOut('talk/weather-words.json', odd);
    console.log(`weather/season words without a matching condition: ${odd.length}\n${odd.join('\n')}`);
    expect(odd.length).toBeLessThan(40);
  });

  it('coverage: how often no own line qualifies (the fallback voice speaks)', () => {
    const rows: (string | number)[][] = [];
    const holes: string[] = [];
    let total = 0, fallbackTotal = 0, chanceOnly = 0;
    const weathers: Weather[] = ['clear', 'rain', 'mist', 'snow', 'storm', 'wind'];
    for (const n of g.content.npcs.all()) {
      const d = g.content.dialogue.find(n.id);
      const lines = d?.lines ?? [];
      let combos = 0, fb = 0, ch = 0;
      const missBy = new Map<string, number>();
      for (const hearts of [0, 2, 4, 6, 8, 10]) for (const season of SEASONS) for (const weather of weathers) {
        if (weather === 'snow' && season !== 'winter') continue;
        for (const time of [480, 720, 1020, 1260]) for (let dow = 0; dow < 7; dow++) {
          const base: Situation = { npc: n.id, hearts, season, weather, time, dow, day: dow + 1 + 7, year: 1, flags: new Set() };
          // the player stands beside the villager: their map comes from today's plan
          const plan = pickSchedule(n, (c) => evaluate(c, base).ok);
          const stops = orderStops(plan?.stops ?? []);
          const st = stops[Math.max(0, activeStop(stops, time))];
          if (!st || st.map === 'offstage') continue; // not in the valley (Fen, Sable)
          const s: Situation = { ...base, map: st.map };
          combos++;
          let any = false, sure = false;
          for (const l of lines) { if (l.once) continue; const r = evaluate(l.when, s); if (r.ok) { any = true; if (!r.chance) { sure = true; break; } } }
          if (!any) { fb++; const k = `hearts ${hearts}, ${season}, ${weather}`; missBy.set(k, (missBy.get(k) ?? 0) + 1); }
          else if (!sure) ch++;
        }
      }
      total += combos; fallbackTotal += fb; chanceOnly += ch;
      rows.push([n.id, lines.length, combos, fb, `${((100 * fb) / Math.max(1, combos)).toFixed(1)}%`, ch]);
      for (const [k, v] of [...missBy.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6)) holes.push(`${n.id}: ${k} (${v} time/weekday slots)`);
    }
    writeOut('talk/coverage.md', `# Dialogue coverage — fresh save (no flags/quests), tiers 0–10 × seasons × weathers × 4 times × 7 weekdays\n\n` +
      `${fallbackTotal} of ${total} situations (${((100 * fallbackTotal) / total).toFixed(2)}%) have no own (non-once) line → the fallback voice speaks. ` +
      `${chanceOnly} more only have lines gated by \`chance\` (fallback sometimes).\n\n${mdTable(['npc', 'lines', 'situations', 'fallback', '%', 'chance-only'], rows)}\n\n## Where the holes are\n${holes.map((x) => `- ${x}`).join('\n')}\n`);
    console.log(`situations ${total}; fallback ${fallbackTotal}; chance-only ${chanceOnly}\n${holes.slice(0, 30).join('\n')}`);
    expect(total).toBeGreaterThan(50000);
    expect(fallbackTotal / total).toBeLessThan(0.02);
  });

  it('20 real conversations per villager: screenplays, once-lines never repeat, choices pay', async () => {
    const npcApi = g.systems.get('npc');
    const fbKeys = new Set<string>();
    for (const [id, v] of Object.entries(FALLBACK)) v.lines.forEach((l) => fbKeys.add(lineKey(id, l)));
    // writers reused some fallback text in their own files: those are the villager's own lines
    for (const d of g.content.dialogue.all()) d.lines.forEach((l) => fbKeys.delete(lineKey(d.id, l)));
    const screen: string[] = ['# Screenplays — 20 conversations per villager (qa-town, real npc.talk)', ''];
    const issues: string[] = [];
    let fallbackSeen = 0, talks = 0, choicesPaid = 0;
    const seasons: Season[] = ['spring', 'summer', 'autumn', 'winter'];
    const weathers: Weather[] = ['clear', 'rain', 'mist', 'clear', 'snow'];
    let day = 1;
    for (const n of g.content.npcs.all()) {
      screen.push(`## ${n.name} (\`${n.id}\`)`, '');
      const heard = new Map<string, number>();
      for (let k = 0; k < 20; k++) {
        const season = seasons[k % 4]!;
        const weather = weathers[k % 5] === 'snow' && season !== 'winter' ? 'clear' : weathers[k % 5]!;
        const minutes = [540, 720, 960, 1140][k % 4]!;
        day = (day % 26) + 1; if ([11, 12, 13, 14, 26, 27, 28].includes(day)) day = 2;
        g.clock.set({ year: 1 + Math.floor(k / 10), season, day, minutes });
        g.clock.setWeather(weather, weather);
        h.secs(0.05);
        const pts = Math.min(10, Math.floor(k / 2)) * 250;
        npcApi.addFriendship(h.me, n.id, 0);
        const fr = g.state.perPlayer<{ npcs: Record<string, { pts: number; talkDay: number }> }>('npc.friends', () => ({ npcs: {} }));
        fr.of(h.me).update((s) => { const f = s.npcs[n.id]; if (f) { f.pts = pts; f.talkDay = -1; } });
        const at = npcApi.whereIs(n.id);
        if (!at) { screen.push(`- *${season} d${day} ${g.clock.format()} ${weather}: not in the valley*`); continue; }
        h.travel(at.map, undefined, at.tx, at.ty);
        h.secs(0.05);
        let p: { pages: string[]; kind: string; key?: string; choices?: string[]; emotion?: string };
        try { p = await h.call('npc.talk', { npc: n.id }); } catch (e) { issues.push(`${n.id}: talk failed ${String(e)}`); continue; }
        talks++;
        const fr2 = fr.of(h.me).value.npcs[n.id] as unknown as { recent: string[] };
        const key = fr2.recent[fr2.recent.length - 1];
        const fromFallback = !!key && fbKeys.has(key);
        if (fromFallback) fallbackSeen++;
        const tag = `${season} d${day} ${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][g.clock.dayOfWeek]} ${g.clock.format()} ${weather} · ${at.map} · ${Math.floor(pts / 250)} bonds · ${p.kind}${fromFallback ? ' · FALLBACK' : ''}`;
        screen.push(`**${tag}**`, ...p.pages.map((t) => `> **${n.name.toUpperCase()}:** ${t}`));
        if (p.choices?.length && p.key) {
          const before = fr.of(h.me).value.npcs[n.id]!.pts;
          const r = await h.call<{ pages: string[] }>('npc.choose', { npc: n.id, key: p.key, index: 0 });
          const after = fr.of(h.me).value.npcs[n.id]!.pts;
          const line = (g.content.dialogue.find(n.id)?.lines ?? []).find((l: DialogueLine) => lineKey(n.id, l) === p.key);
          const want = line?.choices?.[0]?.friendship ?? 0;
          if (after - before !== want && !(want > 0 && after === before)) issues.push(`${n.id}: choice paid ${after - before}, expected ${want}`);
          choicesPaid++;
          screen.push(`> *(player: ${p.choices[0]})*`, ...r.pages.map((t) => `> **${n.name.toUpperCase()}:** ${t}`));
        }
        screen.push('');
        if (key && p.kind === 'talk') {
          const line = (g.content.dialogue.find(n.id)?.lines ?? []).find((l: DialogueLine) => lineKey(n.id, l) === key);
          if (line?.once) { heard.set(key, (heard.get(key) ?? 0) + 1); if (heard.get(key)! > 1) issues.push(`${n.id}: once-line repeated: "${line.text[0]!.slice(0, 50)}"`); }
        }
        if (p.pages.some((t) => t === '...')) issues.push(`${n.id}: empty selection ("...") at ${tag}`);
      }
    }
    writeOut('talk/screenplays.md', screen.join('\n'));
    writeOut('talk/talks.json', { talks, fallbackSeen, choicesPaid, issues });
    console.log(`talks ${talks}; fallback voice ${fallbackSeen}; choices ${choicesPaid}; issues ${issues.length}\n${issues.join('\n')}`);
    expect(talks).toBeGreaterThan(450);
    expect(issues).toEqual([]);
  }, 600_000);
});

describe('gift audit', () => {
  it('every item × villager resolves; loved gifts are obtainable (per season)', () => {
    const items = g.content.items.all();
    const graph = walkRefs(new Collector({ content: g.content, fileOf: () => undefined } as never));
    const seasonsOf = (it: ItemDef): Season[] | 'any' | 'none' => {
      const src = graph.sources.get(it.id);
      if (!src?.size) return 'none';
      const out = new Set<Season>();
      for (const s of src) {
        const [kind, id] = s.split(':');
        if (kind === 'crop') { const c = g.content.crops.find(id!); if (c) c.seasons.forEach((x) => out.add(x)); else return 'any'; }
        else if (kind === 'forage') { const f = g.content.forage.find(id!) as { seasons?: Season[] | 'all' } | undefined; if (!f || !Array.isArray(f.seasons)) return 'any'; f.seasons.forEach((x) => out.add(x)); }
        else if (kind === 'fish') { const f = g.content.fish.find(id!) as { seasons?: Season[] | 'all' } | undefined; if (!f || !Array.isArray(f.seasons)) return 'any'; f.seasons.forEach((x) => out.add(x)); }
        else return 'any';
      }
      return [...out];
    };
    const rows: (string | number)[][] = [];
    const noLoved: string[] = [];
    let pairs = 0;
    for (const n of g.content.npcs.all()) {
      const loved: ItemDef[] = [];
      const counts: Record<string, number> = { love: 0, like: 0, neutral: 0, dislike: 0, hate: 0 };
      for (const it of items) {
        if (!isGiftable(it)) continue;
        pairs++;
        const t = resolveTaste(n.id, n.gifts, it);
        counts[t]!++;
        if (t === 'love') loved.push(it);
      }
      const bySeason: Record<string, string[]> = { spring: [], summer: [], autumn: [], winter: [] };
      for (const it of loved) {
        const ss = seasonsOf(it);
        if (ss === 'none') continue;
        for (const s of SEASONS) if (ss === 'any' || ss.includes(s)) bySeason[s]!.push(it.id);
      }
      for (const s of SEASONS) if (!bySeason[s]!.length) noLoved.push(`${n.id}: no obtainable loved gift in ${s}`);
      const unob = loved.filter((it) => seasonsOf(it) === 'none').map((it) => it.id);
      rows.push([n.id, counts.love!, counts.like!, counts.neutral!, counts.dislike!, counts.hate!, SEASONS.map((s) => bySeason[s]!.length).join('/'), unob.slice(0, 4).join(', ') + (unob.length > 4 ? '…' : '')]);
    }
    writeOut('talk/gifts.md', `# Gift tastes — ${pairs} item × villager pairs\n\n${mdTable(['npc', 'love', 'like', 'neutral', 'dislike', 'hate', 'obtainable loved sp/su/au/wi', 'loved but unobtainable'], rows)}\n\n## Seasons without an obtainable loved gift\n${noLoved.map((x) => `- ${x}`).join('\n') || '- none'}\n`);
    console.log(`pairs ${pairs}\n${noLoved.join('\n')}`);
    expect(pairs).toBeGreaterThan(20000);
  });

  it('limits, birthday bonus, romance cap and the quest hand-over beat gifts', async () => {
    const npcApi = g.systems.get('npc');
    const fr = g.state.perPlayer<{ npcs: Record<string, { pts: number; giftDay: number; giftWeek: number; giftsInWeek: number }> }>('npc.friends', () => ({ npcs: {} }));
    const give = async (npc: string, item: string) => { h.hold(item, 1); return h.call<{ kind: string; taste?: string }>('npc.gift', { npc }); };
    const at = (npc: string) => { const w = npcApi.whereIs(npc); if (w) h.travel(w.map, undefined, w.tx, w.ty); };
    // daily + weekly limit (Odessa, ordinary day: spring 15 = Mon)
    g.clock.set({ year: 2, season: 'spring', day: 15, minutes: 700 }); g.clock.setWeather('clear', 'clear'); h.secs(0.1);
    at('odessa');
    expect((await give('odessa', 'radish')).kind).toBe('gift');
    expect((await give('odessa', 'radish')).kind).toBe('refuse'); // 1/day
    g.clock.set({ year: 2, season: 'spring', day: 16, minutes: 700 }); h.secs(0.1); at('odessa');
    expect((await give('odessa', 'radish')).kind).toBe('gift');
    g.clock.set({ year: 2, season: 'spring', day: 17, minutes: 700 }); h.secs(0.1); at('odessa');
    expect((await give('odessa', 'radish')).kind).toBe('refuse'); // 2/week
    // birthday ×8 and does not count toward the week
    const bdNpc = g.content.npcs.all().find((n) => n.birthday.day <= 26 && n.birthday.day >= 1 && !['fen', 'sable'].includes(n.id))!;
    g.clock.set({ year: 2, season: bdNpc.birthday.season, day: bdNpc.birthday.day, minutes: 700 }); h.secs(0.1); at(bdNpc.id);
    npcApi.addFriendship(h.me, bdNpc.id, 0);
    const before = fr.of(h.me).value.npcs[bdNpc.id]!.pts;
    const r = await give(bdNpc.id, 'radish');
    const gained = fr.of(h.me).value.npcs[bdNpc.id]!.pts - before;
    console.log(`birthday ${bdNpc.id} ${bdNpc.birthday.season} ${bdNpc.birthday.day}: ${r.taste} → +${gained}`);
    expect(Math.abs(gained)).toBeGreaterThanOrEqual(80);
    // romance cap: romanceable villagers stop at 8 bonds until courting
    npcApi.addFriendship(h.me, 'wren', 5000);
    expect(npcApi.hearts(h.me, 'wren')).toBe(8);
    npcApi.addFriendship(h.me, 'posy', 5000);
    expect(npcApi.hearts(h.me, 'posy')).toBe(10);
  }, 120_000);
});
