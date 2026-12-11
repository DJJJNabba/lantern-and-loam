/**
 * Software map preview: renders a whole map (or part of it) to PNG with the GAME'S OWN world view code
 * (src/engine/worldview: autotile, shore edges, walls, crossings, object frame rules, seasons, lit frames, lights)
 * through a software renderer, plus overlays for map makers.
 *
 *   npx vite-node tools/map-preview.ts -- <mapId> --out .scratch/<you>/map.png [options]
 *
 *   <mapId>            map id (template instances: 'depths:12')
 *   --out <png>        output path (default .scratch/map-preview/<mapId>.png)
 *   --scale <n>        integer pixel scale (default 2)
 *   --season <s>       spring | summer | autumn | winter (default spring): palette rows + @season sprites
 *   --dusk / --night   evening (windows glowing, lamps coming on) / night (dark ambient, lit frames, light pools)
 *   --spots            spots (dots + names) AND warps AND zones (all overlays)
 *   --warps            warps (cyan boxes + destination); building doors: green = door warp in front, red = missing
 *   --zones            zones (amber boxes + id + props)
 *   --grid             tile grid (every 8 tiles stronger, with coordinates)
 *   --rect x,y,w,h     render only this tile rect
 *   --window tx,ty     also report how many sprite commands a 480x270 game view centred on that tile submits
 *   --players          arrival spots (`from.*`, `entry`, `start`, `default`, `door.*`) drawn as a standing player +
 *                      a green ring, so you can see where people land and what they face
 *   --reach <spot>     shade walkable tiles NOT reachable on foot from that spot (red) and list unreachable spots
 *                      (same walkability as the game: terrain + solid objects; warps are not followed)
 *   --live             ignore the prebaked atlas (public/atlas) and bake every sprite from src/art (slower)
 *   --seed <n>         world seed (default 1)
 *   --list             print the map ids that exist and exit
 *
 * Sprites come from the prebaked atlas when its art hash is current (no baking: a 100x84 map renders in ~1-2 s),
 * else they are baked lazily from src/art. No water shader / shadows / fog. Content or art modules that fail to load are skipped with a warning; missing
 * terrain art falls back to flat colours, missing object art to reference stand-ins or a magenta box. Missing ids are
 * listed at the end.
 */
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { join, relative, resolve } from 'node:path';
import { writePng } from './png';
import type { AtlasData, BakedSprite, SpriteSource } from '@/core/art';
import { ATLAS_FORMAT, decodePage, fromManifest, type AtlasManifest } from '@/engine/sprites/atlas-format';
import type { MapDef, ObjectDef, TerrainDef } from '@/core/schema/world';
import type { AtmosphereState } from '@/core/render';
import type { Mutable, Game } from '@/core/game';
import type { RGB } from '@/core/types';
import { TILE } from '@/core/types';
import { palette } from '@/art/palette';
import { forEachLabelPixel, labelWidth } from '@/art/kit';
import { makeWorldTestGame } from '@/engine/world/testing';
import base from '@/content/terrains/base';
import { WorldView } from '@/engine/worldview/view';
import { LazySprites } from '@/engine/worldview/soft/lazy-store';
import { SoftRenderer, type SoftLook } from '@/engine/worldview/soft/soft-renderer';
import { DEFAULT_ATMOSPHERE } from '@/kernel/loop';

interface Args {
  map: string; out: string; scale: number; season: string; time: 'day' | 'dusk' | 'night';
  spots: boolean; warps: boolean; zones: boolean; grid: boolean; seed: number; list: boolean;
  rect: [number, number, number, number] | null; window: [number, number] | null;
  players: boolean; reach: string | null; live: boolean;
}

function parseArgs(argv: string[]): Args {
  const a: Args = { map: '', out: '', scale: 2, season: 'spring', time: 'day', spots: false, warps: false, zones: false, grid: false, seed: 1, list: false, rect: null, window: null, players: false, reach: null, live: false };
  const nums = (s: string | undefined): number[] => (s ?? '').split(',').map((v) => parseInt(v, 10));
  for (let i = 0; i < argv.length; i++) {
    const t = argv[i];
    if (t === '--') continue;
    else if (t === '--out') a.out = argv[++i];
    else if (t === '--scale') a.scale = Math.max(1, Math.min(8, parseInt(argv[++i], 10) || 2));
    else if (t === '--season') a.season = argv[++i];
    else if (t === '--night') a.time = 'night';
    else if (t === '--dusk') a.time = 'dusk';
    else if (t === '--spots') { a.spots = true; a.warps = true; a.zones = true; }
    else if (t === '--warps') a.warps = true;
    else if (t === '--zones') a.zones = true;
    else if (t === '--grid') a.grid = true;
    else if (t === '--seed') a.seed = parseInt(argv[++i], 10) || 1;
    else if (t === '--list') a.list = true;
    else if (t === '--players') a.players = true;
    else if (t === '--reach') a.reach = argv[++i] ?? null;
    else if (t === '--live') a.live = true;
    else if (t === '--rect') { const n = nums(argv[++i]); if (n.length === 4 && n.every(Number.isFinite)) a.rect = n as Args['rect']; }
    else if (t === '--window') { const n = nums(argv[++i]); if (n.length === 2 && n.every(Number.isFinite)) a.window = n as Args['window']; }
    else if (t.startsWith('--')) console.warn(`map-preview: unknown option ${t}`);
    else a.map = t;
  }
  if (!a.out) a.out = `.scratch/map-preview/${a.map.replace(/[^a-z0-9_.-]/gi, '_')}.png`;
  return a;
}

const ROOT = resolve(import.meta.dirname ?? '.', '..');
const warn = (m: string): void => console.warn(`map-preview: ${m}`);

function walk(dir: string, test: (f: string) => boolean, out: string[] = []): string[] {
  let entries: string[] = [];
  try { entries = readdirSync(dir); } catch { return out; }
  for (const e of entries) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) { if (!e.startsWith('_')) walk(p, test, out); }
    else if (test(e)) out.push(p);
  }
  return out;
}
const rel = (f: string): string => '/' + relative(ROOT, f).split('\\').join('/');

// ---------------------------------------------------------------------------------------------------- loading

async function loadContent(): Promise<{ maps: MapDef[]; objects: ObjectDef[]; terrains: TerrainDef[] }> {
  const files = walk(join(ROOT, 'src', 'content'), (e) => e.endsWith('.ts') && !e.startsWith('_') && !e.endsWith('.test.ts') && !e.endsWith('.d.ts')).sort();
  const out = { maps: [] as MapDef[], objects: [] as ObjectDef[], terrains: [] as TerrainDef[] };
  for (const f of files) {
    const r = rel(f);
    const reg = /\/content\/([^/]+)\//.exec(r)?.[1];
    if (reg !== 'maps' && reg !== 'objects' && reg !== 'terrains') continue;
    try {
      const mod = await import(/* @vite-ignore */ r);
      const d = mod.default;
      if (d === undefined) throw new Error('no default export');
      (out[reg] as unknown[]).push(...(Array.isArray(d) ? d : [d]));
    } catch (e) { warn(`SKIP content ${r}: ${(e as Error).message ?? e}`); }
  }
  return out;
}


/** The prebaked atlas (public/atlas) if it was baked from exactly the current art; else null (bake lazily). */
async function currentArtHash(): Promise<string | null> {
  try { const { artHash } = await import('@/engine/sprites/art-sources'); return artHash(); } catch { return null; }
}

async function loadPrebaked(hash: string): Promise<AtlasData | null> {
  try {
    const dir = join(ROOT, 'public', 'atlas');
    const m = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8')) as AtlasManifest;
    if (m.format !== ATLAS_FORMAT || m.hash !== hash) return null;
    const pages = await Promise.all(m.pages.map((p) => decodePage(new Uint8Array(readFileSync(join(dir, p.file))), (d) => inflateSync(d))));
    return fromManifest(m, pages);
  } catch (e) { warn(`no prebaked atlas (${(e as Error).message ?? e}) - baking sprites from src/art`); return null; }
}

// ---------------------------------------------------------------------------------------------------- bake cache
// With ~20 agents editing art the prebaked atlas and the global art hash change constantly, so baked sprites are
// cached PER ART MODULE (.scratch/.map-preview-cache/modules.json), keyed by the module's text + the helper files of
// its art domain + the shared kit/palette/contract inputs. Unchanged modules are neither imported nor baked again.

type SerialSprite = Omit<BakedSprite, 'frames'> & { frames: { w: number; h: number; idx: string; alpha?: string }[] };
interface ModEntry { key: string; ids: string[]; baked: Record<string, SerialSprite> }
interface ModCache { v: 2; modules: Record<string, ModEntry> }
const CACHE_DIR = join(ROOT, '.scratch', '.map-preview-cache');
const CACHE_FILE = join(CACHE_DIR, 'modules.json');
const b64 = (u: Uint8Array): string => Buffer.from(u.buffer, u.byteOffset, u.byteLength).toString('base64');
const unb64 = (s: string): Uint8Array => new Uint8Array(Buffer.from(s, 'base64'));
const toSerial = (s: BakedSprite): SerialSprite => ({ ...s, frames: s.frames.map((f) => ({ w: f.w, h: f.h, idx: b64(f.idx), ...(f.alpha ? { alpha: b64(f.alpha) } : {}) })) });
const fromSerial = (s: SerialSprite): BakedSprite => ({ ...s, frames: s.frames.map((f) => ({ w: f.w, h: f.h, idx: unb64(f.idx), ...(f.alpha ? { alpha: unb64(f.alpha) } : {}) })) });

/** Every art module (rel path) with its cache key. */
function scanArt(): Map<string, string> {
  const sha = (t: string): string => createHash('sha1').update(t).digest('hex');
  const read = (f: string): string => { try { return readFileSync(f, 'utf8'); } catch { return ''; } };
  const all = (dir: string, out: string[] = []): string[] => {
    let es: string[] = [];
    try { es = readdirSync(dir); } catch { return out; }
    for (const e of es) { const p = join(dir, e); if (statSync(p).isDirectory()) all(p, out); else if (e.endsWith('.ts') && !e.endsWith('.test.ts')) out.push(p); }
    return out;
  };
  const artDir = join(ROOT, 'src', 'art');
  const files = all(artDir).sort();
  const commonFiles = [
    ...files.filter((f) => rel(f).startsWith('/src/art/kit/') || /^\/src\/art\/[^/]+\.ts$/.test(rel(f))),
    join(ROOT, 'src', 'core', 'art.ts'), ...all(join(ROOT, 'src', 'content', 'crops', '_data')).sort(),
    join(ROOT, 'src', 'content', 'items', 'furniture.ts'), ...all(join(ROOT, 'src', 'engine', 'ui', 'font')).sort(),
    ...walk(join(ROOT, 'src', 'content', 'objects'), (e) => e.startsWith('furn_')).sort(),
  ];
  const common = sha(commonFiles.map((f) => rel(f) + '\n' + read(f)).join('\n'));
  const domainOf = (f: string): string => rel(f).split('/')[3] ?? '';
  const helpers = new Map<string, string>();
  for (const f of files) {
    if (f.endsWith('.art.ts') || rel(f).startsWith('/src/art/kit/')) continue;
    const d = domainOf(f);
    if (!d || d.endsWith('.ts')) continue;
    helpers.set(d, (helpers.get(d) ?? '') + rel(f) + '\n' + read(f));
  }
  const keys = new Map<string, string>();
  for (const f of files) {
    if (!f.endsWith('.art.ts')) continue;
    const r = rel(f);
    if (r.split('/').some((seg) => seg.startsWith('_'))) continue;   // same rule as loadArt
    keys.set(r, sha(common + sha(helpers.get(domainOf(f)) ?? '') + read(f)));
  }
  return keys;
}

function readModCache(): ModCache | null {
  try { const c = JSON.parse(readFileSync(CACHE_FILE, 'utf8')) as ModCache; return c.v === 2 ? c : null; } catch { return null; }
}

/** Import the given art modules; returns their sources and the ids each one exports. */
async function importArt(mods: readonly string[], into: Map<string, SpriteSource>, ids: Map<string, string[]>): Promise<void> {
  for (const r of mods) {
    try {
      const mod = await import(/* @vite-ignore */ r);
      if (!Array.isArray(mod.default)) throw new Error('default export is not a SpriteSource[]');
      const list: string[] = [];
      for (const s of mod.default as SpriteSource[]) if (s && typeof s.id === 'string') { list.push(s.id); if (!into.has(s.id)) into.set(s.id, s); }
      ids.set(r, list);
    } catch (e) { warn(`SKIP art ${r}: ${(e as Error).message ?? e}`); ids.set(r, []); }
  }
}

function writeModCache(keys: Map<string, string>, prev: ModCache | null, imported: Map<string, string[]>, baked: readonly BakedSprite[]): void {
  try {
    mkdirSync(CACHE_DIR, { recursive: true });
    const byId = new Map(baked.map((b) => [b.id, b] as const));
    const modules: Record<string, ModEntry> = {};
    for (const [r, key] of keys) {
      const old = prev?.modules[r];
      const ids = imported.get(r) ?? (old?.key === key ? old.ids : undefined);
      if (!ids) continue;
      const keep = old?.key === key ? { ...old.baked } : {};
      for (const id of ids) { const b = byId.get(id); if (b) keep[id] = toSerial(b); }
      modules[r] = { key, ids, baked: keep };
    }
    writeFileSync(CACHE_FILE, JSON.stringify({ v: 2, modules } satisfies ModCache));
  } catch (e) { warn(`bake cache not written: ${(e as Error).message ?? e}`); }
}

/** Walkable tiles reachable on foot from a tile (4-neighbour flood fill over the game's walkability). */
function reachable(map: { width: number; height: number; isSolid(x: number, y: number): boolean }, sx: number, sy: number): Uint8Array {
  const W = map.width, H = map.height, seen = new Uint8Array(W * H);
  const q: number[] = [];
  const push = (x: number, y: number): void => {
    if (x < 0 || y < 0 || x >= W || y >= H || seen[y * W + x] || map.isSolid(x, y)) return;
    seen[y * W + x] = 1; q.push(y * W + x);
  };
  push(sx, sy);
  // a spot inside furniture (bed, counter): start from its walkable neighbours
  if (!q.length) { push(sx + 1, sy); push(sx - 1, sy); push(sx, sy + 1); push(sx, sy - 1); }
  for (let i = 0; i < q.length; i++) {
    const x = q[i] % W, y = (q[i] - x) / W;
    push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1);
  }
  return seen;
}

const ARRIVAL = /^(from\.|door\.|entry$|start$|default$)/;

// ---------------------------------------------------------------------------------------------------- atmosphere

/** Preview looks: what the atmosphere director roughly produces at noon / 20:15 / 22:30 (and indoors). */
function lookFor(time: Args['time'], season: string, indoor: boolean, mapAmbient?: RGB): { atmo: AtmosphereState; look: SoftLook } {
  const seasonRow = `season.${season}`;
  let ambient: RGB = [1, 1, 1], windowGlow = 0;
  if (time === 'dusk') { ambient = [0.62, 0.42, 0.8]; windowGlow = 0.95; }
  if (time === 'night') { ambient = [0.33, 0.28, 0.66]; windowGlow = 1; }
  if (indoor) {
    const day: RGB = mapAmbient ?? [0.92, 0.9, 0.88];
    ambient = time === 'day' ? day : time === 'dusk' ? [0.5, 0.45, 0.6] : [0.24, 0.25, 0.42];
    windowGlow = 0;
  }
  const atmo: AtmosphereState = { ...DEFAULT_ATMOSPHERE, ambient, seasonRow, windowGlow, indoor };
  return { atmo, look: { ambient, seasonRow, windowGlow, lights: time !== 'day' || indoor } };
}

// ---------------------------------------------------------------------------------------------------- overlays

class Image {
  readonly data: Uint8Array;
  constructor(readonly w: number, readonly h: number) { this.data = new Uint8Array(w * h * 4); }
  fill(x: number, y: number, w: number, h: number, c: RGB, a = 1): void {
    const x0 = Math.max(0, Math.floor(x)), y0 = Math.max(0, Math.floor(y)), x1 = Math.min(this.w, Math.floor(x + w)), y1 = Math.min(this.h, Math.floor(y + h));
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
      const o = (j * this.w + i) * 4, d = this.data;
      d[o] += (c[0] - d[o]) * a; d[o + 1] += (c[1] - d[o + 1]) * a; d[o + 2] += (c[2] - d[o + 2]) * a; d[o + 3] = 255;
    }
  }
}

async function main(): Promise<void> {
  const a = parseArgs(process.argv.slice(2));
  const t0 = performance.now();
  const content = await loadContent();
  if (process.env.MP_PROF) console.log('content', Math.round(performance.now() - t0));
  if (a.list || !a.map) {
    console.log(content.maps.map((m) => `${m.id}${m.template ? ' (template)' : ''}  ${m.width}x${m.height}  ${m.name}`).join('\n'));
    if (!a.map) console.log('\nusage: npx vite-node tools/map-preview.ts -- <mapId> --out file.png [--scale 2] [--season autumn] [--dusk|--night] [--spots] [--warps] [--zones] [--grid] [--rect x,y,w,h] [--window tx,ty]');
    return;
  }
  // sprites: prebaked atlas (current art) > per-module bake cache > bake from src/art (only changed modules imported)
  const hash = a.live ? null : await currentArtHash();
  const prebaked = hash ? await loadPrebaked(hash) : null;
  const keys = prebaked ? new Map<string, string>() : scanArt();
  const prev = prebaked || a.live ? null : readModCache();
  const sources = new Map<string, SpriteSource>();
  const imported = new Map<string, string[]>();
  const owner = new Map<string, string>();   // sprite id -> module, for modules served from the cache
  const cachedBaked: BakedSprite[] = [];
  const stale: string[] = [];
  for (const [r, key] of keys) {
    const e = prev?.modules[r];
    if (e && e.key === key) { for (const id of e.ids) owner.set(id, r); for (const sp of Object.values(e.baked)) cachedBaked.push(fromSerial(sp)); }
    else stale.push(r);
  }
  await importArt(stale, sources, imported);
  if (process.env.MP_PROF) console.log('art', Math.round(performance.now() - t0), prebaked ? 'prebaked' : `${keys.size - stale.length} modules cached (${cachedBaked.length} sprites), ${stale.length} imported`);
  const store = new LazySprites(sources, palette, warn, prebaked ?? undefined);
  if (cachedBaked.length) store.add(cachedBaked.filter((b) => !sources.has(b.id)));
  const baseIds = new Set(base.map((t) => t.id));
  const { game, world } = makeWorldTestGame({
    seed: a.seed, sample: false, maps: content.maps, objects: content.objects,
    terrains: content.terrains.filter((t) => !baseIds.has(t.id)),
  });
  const g = game as Mutable<Game>;
  g.sprites = store;
  (g as { now: number }).now = 0;
  const defId = a.map.split(':')[0];
  if (!content.maps.some((m) => m.id === defId)) { console.error(`map-preview: unknown map '${a.map}'. Known: ${content.maps.map((m) => m.id).join(', ')}`); process.exit(2); }
  const map = world.map(a.map);
  const W = map.width, H = map.height;
  const R = a.rect ? { x: a.rect[0] * TILE, y: a.rect[1] * TILE, w: a.rect[2] * TILE, h: a.rect[3] * TILE } : { x: 0, y: 0, w: W * TILE, h: H * TILE };
  const soft = new SoftRenderer(store, R);
  g.renderer = soft;
  const indoor = map.def.kind !== 'outdoor';
  const { atmo, look } = lookFor(a.time, a.season, indoor, map.def.ambient);
  // --players: a standing player at every arrival spot (drawn by the view like the real avatar)
  const arrivals = a.players ? map.spots.filter((sp) => ARRIVAL.test(sp.name)) : [];
  for (const sp of arrivals) {
    world.spawn({ kind: 'player', mapId: map.id, x: sp.tx * TILE + TILE / 2, y: sp.ty * TILE + TILE - 2, facing: sp.facing ?? 'down', sprite: 'char.player', anim: 'idle', data: {} });
  }

  const drawAll = (): WorldView => {
    const view = new WorldView(game);
    view.mapOverride = map;
    view.atmosphereOverride = atmo;
    // optional: sprite commands of one game-sized view (perf budget check)
    if (a.window) {
      const vw = 480, vh = 270;
      view.drawRect = { x: a.window[0] * TILE + 8 - vw / 2, y: a.window[1] * TILE + 8 - vh / 2, w: vw, h: vh };
      soft.begin({ x: 0, y: 0 }, atmo);
      soft.clear();
      view.draw();
      console.log(`map-preview: 480x270 view at ${a.window.join(',')}: ${soft.stats.sprites} sprite commands, ${soft.stats.lights} lights (terrain ${view.stats.terrain}, decor ${view.stats.decor}, objects ${view.stats.objects})`);
    }
    view.drawRect = R;
    soft.begin({ x: R.x, y: R.y }, atmo);
    soft.clear();
    view.draw();
    return view;
  };
  let view = drawAll();
  // ids this map needs from cached modules that were never baked: import just those modules and draw again
  const need = [...new Set(store.missing().map((id) => owner.get(id)).filter((r): r is string => !!r && !imported.has(r)))];
  if (need.length) {
    await importArt(need, sources, imported);
    store.setSources(sources);
    view = drawAll();
  }
  if (!prebaked && (imported.size || store.bakedList.length)) writeModCache(keys, prev, imported, store.bakedList);
  const sprites = soft.stats.sprites, lights = soft.stats.lights;
  if (process.env.MP_PROF) console.log('draw', Math.round(performance.now() - t0), `baked ${store.baked} sprites in ${Math.round(store.bakeMs)} ms`);
  const rgba = soft.render(look);
  if (process.env.MP_PROF) console.log('render', Math.round(performance.now() - t0));

  // ---- upscale + overlays at output resolution
  const S = a.scale, OW = R.w * S, OH = R.h * S;
  const out = new Image(OW, OH);
  for (let y = 0; y < OH; y++) {
    const sy = Math.floor(y / S) * R.w;
    for (let x = 0; x < OW; x++) {
      const s = (sy + Math.floor(x / S)) * 4, d = (y * OW + x) * 4;
      out.data[d] = rgba[s]; out.data[d + 1] = rgba[s + 1]; out.data[d + 2] = rgba[s + 2]; out.data[d + 3] = 255;
    }
  }
  const T = TILE * S, ls = Math.max(1, Math.ceil(S / 1.5));
  const ox = -R.x * S, oy = -R.y * S;
  const label = (text: string, x: number, y: number, fg: RGB, bg: RGB = [20, 16, 28]): void => {
    const w = labelWidth(text) * ls + 2 * ls, h = 7 * ls;
    const X = Math.max(0, Math.min(OW - w, x)), Y = Math.max(0, Math.min(OH - h, y));
    out.fill(X, Y, w, h, bg, 0.72);
    forEachLabelPixel(text, 0, 0, (px, py) => out.fill(X + ls + px * ls, Y + ls + py * ls, ls, ls, fg));
  };
  const box = (x: number, y: number, w: number, h: number, c: RGB, alpha = 0.18): void => {
    out.fill(x, y, w, h, c, alpha);
    const k = Math.max(1, ls);
    out.fill(x, y, w, k, c); out.fill(x, y + h - k, w, k, c); out.fill(x, y, k, h, c); out.fill(x + w - k, y, k, h, c);
  };
  if (a.grid) {
    for (let x = 0; x <= W; x++) out.fill(ox + x * T, 0, 1, OH, [255, 255, 255], x % 8 === 0 ? 0.45 : 0.14);
    for (let y = 0; y <= H; y++) out.fill(0, oy + y * T, OW, 1, [255, 255, 255], y % 8 === 0 ? 0.45 : 0.14);
    for (let y = 0; y < H; y += 8) for (let x = 0; x < W; x += 8) label(`${x},${y}`, ox + x * T + 2, oy + y * T + 2, [255, 255, 255]);
  }
  if (a.zones) {
    for (const z of map.zones) {
      box(ox + z.area.x * T, oy + z.area.y * T, z.area.w * T, z.area.h * T, [240, 180, 60], 0.12);
      const flat = (o: Record<string, unknown>, pre = ''): string[] => Object.entries(o).flatMap(([k, v]) =>
        v && typeof v === 'object' && !Array.isArray(v) ? flat(v as Record<string, unknown>, `${pre}${k}.`) : [`${pre}${k}:${Array.isArray(v) ? v.join('/') : String(v)}`]);
      const props = z.props ? flat(z.props).join(' ') : '';
      label(`zone ${z.id}${props ? ' ' + props : ''}`.slice(0, 64), ox + z.area.x * T + 2, oy + z.area.y * T + 2, [255, 214, 120]);
    }
  }
  const doorIssues: string[] = [];
  if (a.warps) {
    for (const w of map.warps) {
      box(ox + w.area.x * T, oy + w.area.y * T, w.area.w * T, w.area.h * T, [80, 220, 240], 0.3);
      const to = `${w.kind === 'door' ? 'door' : 'warp'} > ${w.to.map}${w.to.spot ? ':' + w.to.spot : w.to.tx !== undefined ? `@${w.to.tx},${w.to.ty}` : ''}${w.requires ? ' [' + w.requires + ']' : ''}`;
      label(to, ox + w.area.x * T, oy + (w.area.y + w.area.h) * T + 1, [160, 240, 255]);
    }
    // building doors: `props.door` / `meta.door` = [dx, dy] from the footprint top-left; the door warp sits in front
    const objs = (map as unknown as { objs: Map<number, { type: string; tx: number; ty: number }> }).objs;
    for (const o of objs.values()) {
      const def = world.objectDef(o.type);
      const meta = store.has(def.sprite ?? `obj.${o.type}`) ? store.frames(def.sprite ?? `obj.${o.type}`)[0]?.meta : undefined;
      const door = (def.props?.door ?? meta?.door) as unknown;
      if (!Array.isArray(door) || door.length < 2) continue;
      const dx = o.tx + Number(door[0]), dy = o.ty + Number(door[1]) + 1;
      const ok = map.warps.some((w) => dx >= w.area.x && dx < w.area.x + w.area.w && dy >= w.area.y && dy < w.area.y + w.area.h);
      box(ox + dx * T + T / 4, oy + dy * T + T / 4, T / 2, T / 2, ok ? [90, 230, 110] : [240, 60, 60], 0.7);
      if (!ok) doorIssues.push(`${o.type}@${o.tx},${o.ty} door tile ${dx},${dy}`);
    }
  }
  const reachIssues: string[] = [];
  if (a.reach) {
    const sp = map.spot(a.reach);
    if (!sp) warn(`--reach: no spot '${a.reach}' on ${map.id} (spots: ${map.spots.map((x) => x.name).join(', ')})`);
    else {
      const seen = reachable(map, sp.tx, sp.ty);
      let cut = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (seen[y * W + x] || map.isSolid(x, y)) continue;
        cut++;
        out.fill(ox + x * T, oy + y * T, T, T, [255, 40, 40], 0.42);
      }
      const near = (x: number, y: number): boolean => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => seen[(y + dy) * W + x + dx] === 1 && x + dx >= 0 && x + dx < W && y + dy >= 0 && y + dy < H);
      for (const s2 of map.spots) if (!near(s2.tx, s2.ty)) reachIssues.push(`${s2.name}@${s2.tx},${s2.ty}`);
      const cx = ox + sp.tx * T, cy = oy + sp.ty * T;
      box(cx - ls, cy - ls, T + 2 * ls, T + 2 * ls, [255, 255, 255], 0.25);
      label(`reach from ${sp.name}`, cx, cy - 8 * ls, [255, 255, 255]);
      console.log(`map-preview: --reach ${sp.name}: ${cut} walkable tiles unreachable (red)${reachIssues.length ? `; unreachable spots (${reachIssues.length}): ${reachIssues.join(', ')}` : '; every spot reachable'}`);
    }
  }
  for (const sp of arrivals) {
    if (sp.tx * TILE < R.x || sp.ty * TILE < R.y || sp.tx * TILE >= R.x + R.w || sp.ty * TILE >= R.y + R.h) continue;
    const cx = ox + sp.tx * T + T / 2, cy = oy + sp.ty * T + T - 2 * S;
    for (let k = 0; k < 24; k++) {
      const ang = (k / 24) * Math.PI * 2;
      out.fill(cx + Math.cos(ang) * T * 0.55 - ls, cy + Math.sin(ang) * T * 0.3 - ls, 2 * ls, 2 * ls, [90, 240, 120]);
    }
    if (!a.spots) label(sp.name, cx + T * 0.6, cy - 3 * ls, [170, 255, 190]);
  }
  if (a.spots) {
    for (const s of map.spots) {
      const cx = ox + s.tx * T + T / 2, cy = oy + s.ty * T + T / 2, r = Math.max(3, S * 2);
      out.fill(cx - r, cy - r, 2 * r, 2 * r, [255, 80, 120]);
      out.fill(cx - r + ls, cy - r + ls, 2 * r - 2 * ls, 2 * r - 2 * ls, [255, 230, 240]);
      label(`${s.name}${s.facing ? ' ' + s.facing[0] : ''}`, cx + r + 2, cy - 3 * ls, [255, 200, 220]);
    }
  }
  writePng(a.out, OW, OH, out.data);
  const missing = store.missing();
  console.log(`map-preview: ${map.id} ${W}x${H}, ${map.objectsIn({ x: 0, y: 0, w: W, h: H }).length} objects, ${map.decor?.length ?? 0} decor, ${sprites} sprite cmds, ${lights} lights (${a.time}, ${a.season}) -> ${a.out} (${OW}x${OH}) in ${Math.round(performance.now() - t0)} ms`);
  const flat = view.terrain.arts.map((t, i) => (t.kind === 'flat' ? view.terrain.defs[i]?.id : null)).filter(Boolean);
  if (flat.length) console.log(`map-preview: terrain without art (flat colour): ${flat.join(', ')}`);
  if (missing.length) console.log(`map-preview: missing art (${missing.length}): ${missing.join(', ')}`);
  if (doorIssues.length) console.log(`map-preview: building doors without a warp in front (${doorIssues.length}): ${doorIssues.join('; ')}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
