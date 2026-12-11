/**
 * Shared vocabularies (ARCHITECTURE §9, schemas) and facts parsed from the design docs (cast.md REQUIRED SPOTS,
 * festival days, tag lists). Owner: devtools.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = (() => { try { return dirname(fileURLToPath(import.meta.url)); } catch { return null; } })();
/** Repo root (tools/validate/../..), falling back to the working directory. */
export const ROOT = here && /[\\/]tools[\\/]validate$/.test(here) ? resolve(here, '..', '..') : process.cwd();

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
export const WEATHERS = ['clear', 'cloudy', 'mist', 'rain', 'storm', 'snow', 'wind'] as const;
export const DIRS = ['down', 'up', 'left', 'right'] as const;
export const SKILLS = ['farming', 'foraging', 'fishing', 'delving', 'combat', 'teacraft'];
export const WATER_KINDS = ['river', 'lake', 'pond', 'spring', 'cave', 'paddy', 'tarn_deep'];
export const REGIONS = ['farm', 'village', 'forest', 'lake', 'springs', 'ruins', 'pass', 'grove', 'pasture', 'paddies', 'depths'];
export const ITEM_CATEGORIES = [
  'seed', 'crop', 'forage', 'flower', 'fish', 'animal_product', 'artisan', 'tea', 'cooked', 'ore', 'bar', 'mineral', 'gem',
  'artifact', 'resource', 'craftable', 'furniture', 'tool', 'weapon', 'gear', 'charm', 'bait', 'fertilizer', 'feed',
  'sapling', 'book', 'key', 'misc',
];
/** Maps that are not real places (cast.md Appendix A: absent villagers). */
export const VIRTUAL_MAPS = new Set(['offstage']);

/** ARCHITECTURE §9: animations every `char.*` sheet must have. Accepts `idle.down` and `idle_down`. */
export const CHAR_ANIMS: string[] = [
  ...['idle', 'walk', 'use', 'water', 'cast', 'hold', 'carry', 'carrywalk', 'sit'].flatMap((a) => DIRS.map((d) => `${a}.${d}`)),
  'sleep', 'hurt', 'cheer',
];
export const EMOTIONS = ['neutral', 'happy', 'sad', 'angry', 'surprised', 'blush'];

/** ARCHITECTURE §9 UI skin sprites. */
export const UI_SKIN: string[] = [
  'ui.panel', 'ui.panel.paper', 'ui.panel.wood', 'ui.panel.dark', 'ui.tooltip', 'ui.slot', 'ui.slot.selected', 'ui.slot.hotbar',
  'ui.button', 'ui.button.hover', 'ui.button.down', 'ui.button.disabled', 'ui.tab', 'ui.tab.active', 'ui.bar.frame',
  'ui.bar.energy', 'ui.bar.health', 'ui.bar.fill', 'ui.dialogue', 'ui.nameplate', 'ui.choice', 'ui.choice.selected',
  'ui.toast', 'ui.prompt', 'ui.input', 'ui.scroll.track', 'ui.scroll.thumb', 'ui.slider.track',
  'ui.slider.knob', 'ui.check', 'ui.check.on', 'ui.cursor', 'ui.cursor.hand', 'ui.arrow.next', 'ui.arrow.left',
  'ui.arrow.right', 'ui.quality.1', 'ui.quality.2', 'ui.quality.3', 'ui.bond.empty', 'ui.bond.half', 'ui.bond.full',
  'ui.close', 'ui.touch.stick.base', 'ui.touch.stick.knob', 'ui.touch.btn', 'ui.touch.btn.use', 'ui.touch.btn.interact',
  'ui.touch.btn.menu', 'ui.logo',
];
/** Nine-slice skin sprites (must carry meta.slice). */
export const UI_NINE = new Set(UI_SKIN.slice(0, 28));
export const UI_ICONS: string[] = [
  ...['coin', 'energy', 'health', 'clock', 'sun', 'moon', 'bond', 'quest', 'mail', 'map', 'bag', 'craft', 'skills', 'almanac',
    'social', 'settings', 'sort', 'trash', 'lock', 'check', 'cross', 'plus', 'minus', 'info', 'star', 'gift', 'key', 'hammer',
    'fish', 'leaf', 'sword', 'lantern', 'save', 'players', 'chat', 'emote'].map((n) => `ui.icon.${n}`),
  ...WEATHERS.map((w) => `ui.icon.weather.${w}`),
  ...SEASONS.map((s) => `ui.icon.season.${s}`),
];

/** Sprite id prefixes that content expects; sprites under these with no referencing content are "orphans". */
export const CONTENT_SPRITE_PREFIXES = ['item.', 'crop.', 'tree.', 'obj.', 'terrain.', 'char.', 'portrait.', 'animal.', 'monster.', 'build.'];

function read(path: string): string {
  try { return readFileSync(join(ROOT, path), 'utf8'); } catch { return ''; }
}

/** cast.md Appendix B: map id -> required spot names (with the villagers using them). */
export function requiredSpots(): Map<string, Map<string, string>> {
  const out = new Map<string, Map<string, string>>();
  const text = read('docs/design/cast.md');
  const start = text.indexOf('REQUIRED SPOTS');
  if (start < 0) return out;
  let map: string | null = null;
  for (const line of text.slice(start).split('\n')) {
    const h = /^###\s+`([^`]+)`/.exec(line);
    if (h) { map = h[1]; out.set(map, new Map()); continue; }
    if (/^#\s/.test(line) && map) break; // next top-level part
    const row = /^\|\s*`([^`]+)`\s*\|[^|]*\|\s*([^|]*)\|/.exec(line);
    if (row && map) out.get(map)!.set(row[1], row[2].trim());
  }
  return out;
}

/** Festival days from cast.md ("none on a festival day (Spring 13/26, Summer 11/27 ...)"). */
export function docFestivalDays(): { season: string; day: number }[] {
  const text = read('docs/design/cast.md');
  const m = /festival day \(([^)]*)\)/i.exec(text);
  if (!m) return [];
  const out: { season: string; day: number }[] = [];
  for (const part of m[1].split(',')) {
    const pm = /(spring|summer|autumn|winter)\s+([\d/]+)/i.exec(part.trim());
    if (pm) for (const d of pm[2].split('/')) out.push({ season: pm[1].toLowerCase(), day: Number(d) });
  }
  return out;
}

/** Every backticked token in docs/design/*.md plus ItemDef tag conventions: the "known" tag vocabulary. */
export function knownTags(): Set<string> {
  const out = new Set<string>(['vegetable', 'fruit', 'grain', 'herb', 'mushroom', 'flower', 'tea_leaf', 'fish', 'egg', 'milk',
    'wood', 'stone', 'gem', 'sweet', 'spicy', 'savory', 'drink', 'rare', 'spirit', ...SEASONS.map((s) => `season.${s}`)]);
  let files: string[] = [];
  try { files = readdirSync(join(ROOT, 'docs', 'design')).filter((f) => f.endsWith('.md')); } catch { /* none */ }
  for (const f of files) {
    const text = read(`docs/design/${f}`);
    for (const m of text.matchAll(/`([a-z][a-z0-9_.:<>|*-]*)`/g)) {
      const tok = m[1].replace(/^tag:/, '');
      out.add(tok);
      if (tok.includes('|')) { // `tea.first_flush|tea.leaf` or `season.spring|summer`
        const parts = tok.split('|'); const head = parts[0].includes('.') ? parts[0].slice(0, parts[0].lastIndexOf('.') + 1) : '';
        for (const p of parts) out.add(p.includes('.') ? p : head + p);
      }
    }
  }
  return out;
}

/** Levenshtein distance (small strings). */
export function editDistance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 3) return 99;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0]; prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const t = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = t;
    }
  }
  return prev[b.length];
}

export function nearest(id: string, pool: Iterable<string>, max = 2): string | undefined {
  let best: string | undefined; let d = max + 1;
  for (const p of pool) { const e = editDistance(id, p); if (e < d && p !== id) { d = e; best = p; } }
  return best;
}
