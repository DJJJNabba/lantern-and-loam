/**
 * Terminology and proofreading (owner: fix-story) over every player-visible string in content
 * (./visible-text.ts): canonical place / season / festival / Warden names (lore.md, cast.md), the currency is
 * "chimes", British spelling, no accidental doubled words, no stray spacing, balanced inline markup.
 * Run: npx vitest run tests/content/terminology.test.ts
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { loadContentDefs } from '../../tools/validate/load';
import { visibleText, type TextRow } from './visible-text';

let rows: TextRow[] = [];
beforeAll(async () => {
  const warn = console.warn; console.warn = () => {};
  try { rows = visibleText((await loadContentDefs()).defs); } finally { console.warn = warn; }
}, 120_000);

const hits = (re: RegExp, allow: RegExp[] = []): string[] =>
  rows.filter((r) => re.test(r.text) && !allow.some((a) => a.test(r.text))).map((r) => `${r.src} (${r.who}): ${r.text.slice(0, 90)}`);

/** Wrong forms of canonical names → the canon spelling. */
const VARIANTS: [RegExp, string][] = [
  [/\bCedar ?hush\b(?<!Cedarhush)|\bCedar Hush\b/, 'Cedarhush'], [/\bMirrortarn\b|\bMirror tarn\b/, 'Mirror Tarn'],
  [/\bSteam Rest\b|\bSteamRest\b/, 'Steamrest'], [/\bCloud ?gate\b(?<!Cloudgate)|\bCloud Gate\b/, 'Cloudgate'],
  [/\bWhisper ?Stalk\b(?<!Whisperstalk)|\bWhisper Stalk\b/, 'Whisperstalk'], [/\bKettle ?[Ww]ick\b(?<!Kettlewick)|\bKettle Wick\b/, 'Kettlewick'],
  [/\bNine-?fold [Rr]ing\b(?<!Ninefold Ring)|\bNine-fold\b/, 'Ninefold Ring'], [/\bHollow Stairs\b/, 'Hollow Stair'],
  [/\bReeds Commons\b|\bReed's Common\b/, "Reed's Commons"], [/\bHigh ?Sun\b(?<!Highsun)|\bHigh Sun\b/, 'Highsun'],
  [/\bStill ?Snow\b(?<!Stillsnow)|\bStill Snow\b/, 'Stillsnow'], [/\bMist Bloom\b/, 'Mistbloom'], [/\bLantern Fall\b/, 'Lanternfall'],
  [/\bHush ?water\b(?<!Hushwater)|\bHush Water\b/, 'Hushwater'], [/\bOttily\b|\bOtilie\b|\bOttillie\b/, 'Ottilie'],
  [/\bBrumbel\b|\bPeko\b|\bRusset the\b(?= Fox)|\bObben\b|\bDolme\b|\bVespre\b/, 'Warden names'],
  [/\bKettle and Crane\b|\bKettle 'n' Crane\b/, 'Kettle & Crane'], [/\bFirst ?flame\b(?<!Firstflame)|\bFirst Flame\b/, 'Firstflame'],
  [/\bMist ?glass\b(?<!Mistglass|mistglass)|\bMist Glass\b/, 'mistglass'],
];

describe('terminology', () => {
  it('reads a lot of text', () => { expect(rows.length).toBeGreaterThan(8000); });

  it('canonical place, season, festival, Warden and shop names', () => {
    const bad: string[] = [];
    for (const [re, canon] of VARIANTS) for (const h of hits(re)) bad.push(`${canon}: ${h}`);
    expect(bad).toEqual([]);
  });

  it('money is chimes (a coin may be a coin; never gold, gp or dollars)', () => {
    expect(hits(/\b(\d+ ?g|gold coins?|gp|dollars?|bucks|silver pieces)\b/i, [/gold ?thread|golden|goldfan|gold leaf/i])).toEqual([]);
  });

  it('British spelling in player-visible text', () => {
    expect(hits(/\b(color|colors|colored|favor|favorite|honor|neighbor|neighbors|gray|center|theater|traveler|jewelry|mold|plow)\b/i)).toEqual([]);
  });

  it('no accidental doubled words (deliberate stammers and "tell you you\'re" allowed)', () => {
    const allow = /^(hi|ha|not|no|sit|ding|yes|go|so|now|there|very|oh|hm|hush|well|wait|come|stop|good|right|okay|ok|run|light|bye|shh|tick|knock|again|more|clap|tap|pull|row|in|up|down|that|bad|out|ho|la|dum|da|boom|ah|eh|mm|uh)$/i;
    const bad: string[] = [];
    for (const r of rows) for (const m of r.text.matchAll(/\b([A-Za-z]+) \1\b/g)) {
      const w = m[1]!;
      if (allow.test(w)) continue;
      if (/\b(you you're|it it's|you you'll|it it'll|that that's)/i.test(r.text)) continue;
      bad.push(`${r.src}: "${m[0]}" in ${r.text.slice(0, 80)}`);
    }
    expect(bad).toEqual([]);
  });

  it('no stray spacing, no space before punctuation, balanced inline markup', () => {
    const bad: string[] = [];
    for (const r of rows) {
      const t = r.text;
      if (/ {2,}/.test(t) && !r.src.startsWith('lore:song_')) bad.push(`${r.src}: double space`); // songs align call/answer columns
      if (/\s[,;:!?](?![.…])(\s|$)/.test(t.replace(/— ?[.,]/g, ''))) bad.push(`${r.src}: space before punctuation: ${t.slice(0, 70)}`);
      if (/^\s|\s$/.test(t)) bad.push(`${r.src}: leading/trailing space: ${t.slice(0, 50)}`);
      const opens = (t.match(/\{c:[a-z0-9.]+\}/g) ?? []).length, closes = (t.match(/\{\/c\}/g) ?? []).length;
      if (opens !== closes) bad.push(`${r.src}: unbalanced {c:…}{/c}: ${t.slice(0, 70)}`);
      for (const m of t.matchAll(/\{e:([a-z]+)\}/g)) if (!['neutral', 'happy', 'sad', 'angry', 'surprised', 'blush'].includes(m[1]!)) bad.push(`${r.src}: unknown emotion {e:${m[1]}}`);
      for (const m of t.matchAll(/\{([a-z]+)\}/g)) if (!['player', 'farm', 'name', 'item', 'other', 'b'].includes(m[1]!)) bad.push(`${r.src}: unknown placeholder {${m[1]}}`);
    }
    expect(bad).toEqual([]);
  });
});
