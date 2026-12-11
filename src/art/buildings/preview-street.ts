/**
 * Proof-shot composer for the building kit (Node tool, not loaded by the game).
 *   npx vite-node src/art/buildings/preview-street.ts -- street|lanterns|farmhouse [night] [winter] [--out path.png]
 * Lays buildings/structures on reference terrain, y-sorted, with the reference character for scale. Night mode uses
 * frame 1 (lit) and pools of light from each sprite's meta.light / meta.lights.
 */
import { writePng } from '../../../tools/png';
import type { BakedSprite, SpriteSource } from '@/core/art';
import { NIGHT, blitIndexed, bloom, darken, rgbaImage, type PoolLight } from '@/art/kit';

const mods = ['/src/art/reference/terrain.art.ts', '/src/art/reference/nature.art.ts', '/src/art/reference/character.art.ts',
  '/src/art/buildings/village.art.ts', '/src/art/buildings/farm.art.ts', '/src/art/buildings/structures.art.ts',
  '/src/art/buildings/lanterns-great.art.ts', '/src/art/buildings/lanterns.art.ts'];
const sprites = new Map<string, BakedSprite>();
for (const m of mods) {
  const mod = await import(m);
  for (const s of mod.default as SpriteSource[]) { try { sprites.set(s.id, s.bake()); } catch (e) { console.warn('bake fail', s.id, (e as Error).message); } }
}
const args = process.argv.slice(2);
const scene = args.find((a) => ['street', 'lanterns', 'farmhouse'].includes(a)) ?? 'street';
const night = args.includes('night'), winter = args.includes('winter');
const row = winter ? 'season.winter' : undefined;
const T = 16, S = 2;

type Item = [string, number, number, number?]; // id, x (px, anchor), y (px, anchor), frame override
let MAP: string[] = [];
const items: Item[] = [];
const chars: [number, number, number][] = [];

if (scene === 'street') {
  MAP = [
    'gggggggggggggggggggggggggggggggggggggggggggggg',
    'gggggggggggggggggggggggggggggggggggggggggggggg',
    'gggggggggggggggggggggggggggggggggggggggggggggg',
    'gggggggggggggggggggggggggggggggggggggggggggggg',
    'gggggggggggggggggggggggggggggggggggggggggggggg',
    'gggggggggggggggggggggggggggggggggggggggggggggg',
    'gggggggggggggggggggggggggggggggggggggggggggggg',
    'gddddddddddddddddddddddddddddddddddddddddddddg',
    'dddddddddddddddddddddddddddddddddddddddddddddd',
    'dddddddddddddddddddddddddddddddddddddddddddddd',
    'gddddddddddddddddddddddddddddddddddddddddddddg',
    'gggggggggggggggggggggggggggggggggggggggggggggg',
    'gggggggggggggggggggggggggggggggggggggggggggggg',
    'gggggggggggggggggggggggggggggggggggggggggggggg',
    'gggggggggggggggggggggggggggggggggggggggggggggg',
    'ggggggggggggggggggggggggggggggggggdddggggggggg',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwdddwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwdddwwwwwwwww',
    'ggggggggggggggggggggggggggggggggggdddggggggggg',
  ];
  const at = (tx: number, w: number): number => (tx + w / 2) * T;
  // north row of Kettle Row (footprint bottoms at tile row 7)
  items.push(['build.teahouse', at(1, 8), 7 * T], ['build.pantry', at(10, 6), 7 * T], ['build.forge', at(17, 6), 7 * T],
    ['build.apothecary', at(24, 5), 7 * T], ['build.house_a', at(30, 5), 7 * T], ['build.house_f', at(36, 4), 7 * T], ['build.house_e', at(41, 4), 7 * T]);
  // street furniture
  items.push(['obj.lantern.post', 9.5 * T, 7.6 * T], ['obj.lantern.post', 23.5 * T, 7.6 * T], ['obj.lantern.post', 35.5 * T, 7.6 * T]);
  // south side: market stalls, crane, ring lanterns, houses by the river
  items.push(['obj.struct.stall_produce', at(2, 3), 13 * T], ['obj.struct.stall_lanterns', at(6, 3), 13 * T], ['obj.struct.stall_tea', at(10, 3), 13 * T]);
  items.push(['obj.struct.crane_pole', at(18, 2), 13 * T], ['obj.struct.notice_board', at(22, 2), 12.6 * T]);
  const ringIds = ['loam', 'leaf', 'stream', 'grove', 'hearth', 'stone', 'herd', 'craft', 'moon'];
  ringIds.forEach((r, k) => { const a = (k / 9) * Math.PI * 2; items.push([`obj.struct.ring_${r}`, 19 * T + Math.cos(a) * 34, 12.2 * T + Math.sin(a) * 14, k < 3 ? 1 : 0]); });
  items.push(['build.house_b', at(25, 6), 14 * T], ['obj.lantern.paper_red', 32 * T, 14.4 * T]);
  items.push(['obj.struct.bridge_post', 33.6 * T, 15.6 * T], ['obj.struct.bridge_post', 37.4 * T, 15.6 * T], ['obj.struct.bridge_post_wood', 33.6 * T, 18.6 * T], ['obj.struct.bridge_post_wood', 37.4 * T, 18.6 * T]);
  items.push(['obj.lantern.stone_tall', 40 * T, 14.5 * T], ['obj.struct.bench_wood', 43 * T, 13 * T]);
  chars.push([15 * T, 9.4 * T, 0], [28 * T, 8.8 * T, 2]);
} else if (scene === 'lanterns') {
  MAP = Array.from({ length: 9 }, () => 'g'.repeat(34));
  const xs = [2, 5.5, 8, 11, 14.5, 18.5, 22, 25.5, 30];
  ['loam', 'leaf', 'stream', 'grove', 'hearth', 'stone', 'herd', 'craft', 'moon'].forEach((n, k) => items.push([`obj.struct.lantern_${n}`, xs[k] * T, 6.5 * T]));
  items.push(['obj.struct.offering_stone', 32.5 * T, 7.5 * T]);
  chars.push([16.5 * T, 8.2 * T, 0]);
} else {
  MAP = Array.from({ length: 9 }, () => 'g'.repeat(40));
  items.push(['build.farmhouse', 4.5 * T, 7 * T], ['build.farmhouse_kitchen', 14.5 * T, 7 * T], ['build.farmhouse_cellar', 24 * T, 7 * T], ['build.farmhouse_loft', 34 * T, 7 * T]);
  chars.push([4 * T, 8.5 * T, 0]);
}

const TW = MAP[0].length, TH = MAP.length;
const at2 = (x: number, y: number): string => MAP[Math.max(0, Math.min(TH - 1, y))][Math.max(0, Math.min(TW - 1, x))];
const img = rgbaImage(TW * T * S, TH * T * S, [0, 0, 0]);
const hash = (x: number, y: number): number => (((x * 73856093) ^ (y * 19349663)) >>> 0) % 997;
function dual(id: string, has: (t: string) => boolean): void {
  const sp = sprites.get(id);
  if (!sp) return;
  const variants = (sp.meta?.variants as number) ?? 1;
  for (let j = 0; j <= TH; j++)
    for (let i = 0; i <= TW; i++) {
      const m = (has(at2(i - 1, j - 1)) ? 1 : 0) | (has(at2(i, j - 1)) ? 2 : 0) | (has(at2(i - 1, j)) ? 4 : 0) | (has(at2(i, j)) ? 8 : 0);
      if (!m) continue;
      const v = m === 15 ? hash(i, j) % variants : 0;
      blitIndexed(img, sp.frames[v * 16 + m], (i * T - T / 2) * S, (j * T - T / 2) * S, { scale: S, row: sp.meta?.seasonal ? row : undefined });
    }
}
dual('ref.terrain.dirt', () => true);
dual('ref.terrain.grass', (t) => t === 'g');
dual('ref.terrain.water', (t) => t === 'w');

const lights: PoolLight[] = [];
const draw: [number, () => void][] = [];
for (const [id, x, y, fo] of items) {
  draw.push([y, () => {
    const sp = (winter && sprites.get(`${id}@winter`)) || sprites.get(id);
    if (!sp) { console.warn('missing', id); return; }
    const f = fo ?? (night && sp.frames.length > 1 ? 1 : 0);
    const frame = sp.frames[Math.min(f, sp.frames.length - 1)];
    blitIndexed(img, frame, Math.round((x - sp.anchor[0]) * S), Math.round((y - sp.anchor[1]) * S), { scale: S, row: sp.meta?.seasonal ? row : undefined });
    if (night && f >= 1) {
      const ls = (sp.meta?.lights as { dx: number; dy: number; radius: number; color: [number, number, number] }[] | undefined) ?? [];
      const one = sp.meta?.light as { dx?: number; dy: number; radius: number; color: [number, number, number] } | undefined;
      for (const l of [...ls, ...(one ? [one] : [])]) lights.push({ x: (x + (l.dx ?? 0)) * S, y: (y + l.dy) * S, radius: l.radius * 1.3 * S, color: l.color, intensity: 0.8 });
    }
  }]);
}
const ch = sprites.get('ref.char.player'); if (!ch) console.warn('no char', [...sprites.keys()].filter((k) => k.startsWith('ref')).join(','));
for (const [x, y, f] of chars) draw.push([y, () => { if (ch) blitIndexed(img, ch.frames[f % ch.frames.length], Math.round((x - ch.anchor[0]) * S), Math.round((y - ch.anchor[1]) * S), { scale: S }); }]);
draw.sort((a, b) => a[0] - b[0]).forEach(([, fn]) => fn());
// buildings without per-frame lights still glow through windows: add soft pools at windows of lit buildings
if (night) { darken(img, NIGHT, lights); bloom(img, 3 * S, 0.75); }
const oi = args.indexOf('--out');
const out = oi >= 0 ? args[oi + 1] : `.scratch/art-buildings/${scene}${night ? '-night' : ''}${winter ? '-winter' : ''}.png`;
writePng(out, img.w, img.h, img.data);
console.log('wrote', out);
