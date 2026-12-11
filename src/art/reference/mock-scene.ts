/**
 * Mock scene composer for the golden reference set (Node tool, not loaded by the game).
 *   npx vite-node src/art/reference/mock-scene.ts -- day|night|dusk|terrain [season=autumn] [--out path.png]
 * Shows how the pieces sit together, and is a working example of dual-grid terrain composition
 * (display tiles offset by half a tile; mask bits = which of the 4 surrounding world tiles have the terrain).
 */
import { writePng } from '../../../tools/png';
import type { BakedSprite, SpriteSource } from '@/core/art';
import { NIGHT, blitIndexed, bloom, darken, rgbaImage, type PoolLight, type RgbaImage } from '@/art/kit';

const mods = ['terrain', 'nature', 'props', 'house', 'character', 'items', 'ui'];
const sprites = new Map<string, BakedSprite>();
for (const m of mods) {
  try {
    const mod = await import(`/src/art/reference/${m}.art.ts`);
    for (const s of mod.default as SpriteSource[]) {
      try { sprites.set(s.id, s.bake()); } catch (e) { console.warn('bake fail', s.id, (e as Error).message); }
    }
  } catch (e) { console.warn('skip module', m, (e as Error).message); }
}
const get = (id: string): BakedSprite | undefined => sprites.get(id);

const mode = process.argv.find((a) => ['day', 'night', 'terrain', 'dusk'].includes(a)) ?? 'day';
const season = process.argv.find((a) => a.startsWith('season='))?.slice(7);
const row = season ? `season.${season}` : undefined;

// world map: g grass, d dirt, w water, W wall top marker (grass, terrace)
const MAP = [
  'gggggggggggggggggggggggggggggggg',
  'gggggggggggggggggggggggggggggggg',
  'gggggggggggggggggggggggggggggggg',
  'gggggggggggggggggggggggggggggggg',
  'gggggggggggggddddddggggggggggggg',
  'gggggggggggggddggggggggggggggggg',
  'gggggggggggggddggggggggggggggggg',
  'gggggggggggggddggggggggggggggggg',
  'gggggggggggggddggggggggggggggggg',
  'ggggggggggggdddggggggggggggggggg',
  'gggggggggggdddgggggggggggggggggg',
  'ggggggggggdddgggggggggggggwwwggg',
  'gggggggggdddgggggggggggwwwwwwwgg',
  'ggggggggdddggggggggggwwwwwwwwwgg',
  'gggggggdddgggggggggggwwwwwwwwggg',
  'ggggggdddgggggggggggggggwwwwgggg',
  'gggggdddgggggggggggggggggggggggg',
  'ggggdddggggggggggggggggggggggggg',
];
const TW = MAP[0].length, TH = MAP.length, T = 16;
const at = (x: number, y: number): string => MAP[Math.max(0, Math.min(TH - 1, y))][Math.max(0, Math.min(TW - 1, x))];

const S = 3;
const img = rgbaImage(TW * T * S, TH * T * S, [0, 0, 0]);
const L: PoolLight[] = [];
const put = (id: string, x: number, y: number, frame = 0, opts: { flipX?: boolean; tl?: boolean } = {}): void => {
  const sp = (season && get(`${id}@${season}`)) || get(id);
  if (!sp) { console.warn('missing', id); return; }
  const f = sp.frames[frame % sp.frames.length];
  const ax = opts.tl ? 0 : sp.anchor[0], ay = opts.tl ? 0 : sp.anchor[1];
  blitIndexed(img, f, (x - ax) * S, (y - ay) * S, { scale: S, row: sp.meta?.seasonal ? row : undefined, flipX: opts.flipX });
};
const hash = (x: number, y: number): number => (((x * 73856093) ^ (y * 19349663)) >>> 0) % 997;

function dual(id: string, has: (t: string) => boolean): void {
  const sp = get(id);
  if (!sp) return;
  const variants = (sp.meta?.variants as number) ?? 1;
  for (let j = 0; j <= TH; j++)
    for (let i = 0; i <= TW; i++) {
      const m = (has(at(i - 1, j - 1)) ? 1 : 0) | (has(at(i, j - 1)) ? 2 : 0) | (has(at(i - 1, j)) ? 4 : 0) | (has(at(i, j)) ? 8 : 0);
      if (!m) continue;
      const v = m === 15 ? hash(i, j) % variants : 0;
      blitIndexed(img, sp.frames[v * 16 + m], (i * T - T / 2) * S, (j * T - T / 2) * S, { scale: S, row: sp.meta?.seasonal ? row : undefined });
    }
}

// ground: dirt everywhere, grass over it, water overlay
dual('ref.terrain.dirt', () => true);
dual('ref.terrain.grass', (t) => t === 'g');
dual('ref.terrain.water', (t) => t === 'w');

if (mode !== 'terrain') {
  const lit = mode !== 'day';
  // terrace wall face (rows 7-8) in two runs, leaving a gap where the path steps down
  const wall = get('ref.wall.terrace');
  if (wall) {
    const { rows, mids, cols } = wall.meta?.wall as { rows: number; mids: number; cols: string[] };
    const run = (t0: number, t1: number): void => {
      for (let tx = t0; tx <= t1; tx++) {
        const col = tx === t0 ? 0 : tx === t1 ? mids + 1 : 1 + (tx % mids);
        for (let r = 0; r < rows; r++) blitIndexed(img, wall.frames[r * cols.length + col], tx * T * S, (7 * T + r * T) * S, { scale: S, row });
      }
    };
    run(0, 12);
    run(15, 31);
  }
  const items: Array<[number, () => void]> = [];
  const add = (y: number, fn: () => void): void => { items.push([y, fn]); };
  add(100, () => put('ref.house.facade', 128, 101, lit ? 1 : 0));
  add(104, () => put('ref.tree.cedar', 40, 104));
  add(60, () => put('ref.tree.cedar', 66, 62));
  add(102, () => put('ref.tree.deciduous', 360, 104));
  add(250, () => put('ref.tree.deciduous', 470, 262));
  add(99, () => put('ref.lantern.stone', 252, 100, lit ? 1 : 0));
  add(101, () => put('ref.lantern.paper', 152, 84, lit ? 1 : 0));
  for (const [x, y] of [[280, 198], [302, 200], [324, 198], [290, 222], [312, 224], [334, 222]] as const) add(y, () => put('ref.bush.tea', x, y));
  add(246, () => put('ref.rock.mossy', 330, 250));
  add(160, () => put('ref.rock.mossy', 120, 162));
  add(164, () => put('ref.char.player', 214, 166, 0));
  items.sort((p, q) => p[0] - q[0]).forEach(([, fn]) => fn());
  if (lit) {
    L.push({ x: 252 * S, y: 88 * S, radius: 72 * S, color: [1.0, 0.62, 0.25], intensity: 0.95 });
    L.push({ x: 152 * S, y: 74 * S, radius: 56 * S, color: [1.0, 0.6, 0.25], intensity: 0.85 });
    L.push({ x: 116 * S, y: 76 * S, radius: 60 * S, color: [1.0, 0.65, 0.3], intensity: 0.55 });
  }
}

const finish = (im: RgbaImage): void => {
  if (mode === 'night') { darken(im, NIGHT, L); bloom(im, 3 * S, 0.7); }
  if (mode === 'dusk') { darken(im, [0.72, 0.56, 0.7], L); bloom(im, 3 * S, 0.5); }
};
finish(img);
const outArg = process.argv.indexOf('--out');
const out = outArg > 0 ? process.argv[outArg + 1] : `.scratch/artkit/mock-${mode}${season ? '-' + season : ''}.png`;
writePng(out, img.w, img.h, img.data);
console.log('wrote', out);
