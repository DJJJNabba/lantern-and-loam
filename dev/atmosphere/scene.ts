/**
 * Minimal test scene for the atmosphere harness, built from the golden reference art (`ref.*`): terraced grass with a
 * path, a pond, a farmhouse, cedars, a deciduous tree, tea bushes, rocks, a stone and a paper lantern, the player.
 * Submits sprites + lights straight to the renderer (no world model needed).
 */
import type { Frame, ISpriteStore } from '@/core/art';
import type { IRenderer } from '@/core/render';
import type { RGB } from '@/core/types';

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
  'gggdddgggggggggggggggggggggggggg',
];
const TW = MAP[0].length, TH = MAP.length, T = 16;
export const SCENE_W = TW * T, SCENE_H = TH * T;
const at = (x: number, y: number): string => MAP[Math.max(0, Math.min(TH - 1, y))][Math.max(0, Math.min(TW - 1, x))];
const hash = (x: number, y: number): number => (((x * 73856093) ^ (y * 19349663)) >>> 0) % 997;

export const isWater = (x: number, y: number): boolean => at(Math.floor(x / T), Math.floor(y / T)) === 'w';

const LANTERN: RGB = [1.0, 0.66, 0.32];
const WINDOW: RGB = [1.0, 0.74, 0.42];

/** Lamp light centres (for moths). */
export const LAMPS = [252, 84, 152, 72];

export interface SceneOpts { darkness: number; windowGlow: number; t: number }

export function drawScene(r: IRenderer, sprites: ISpriteStore, o: SceneOpts): void {
  const has = (id: string) => sprites.has(id);
  const dual = (id: string, layer: 'water' | 'ground', inside: (t: string) => boolean) => {
    if (!has(id)) return;
    const frames = sprites.frames(id);
    const meta = frames[0]?.meta as { variants?: number } | undefined;
    const variants = meta?.variants ?? 1;
    for (let j = 0; j <= TH; j++)
      for (let i = 0; i <= TW; i++) {
        const m = (inside(at(i - 1, j - 1)) ? 1 : 0) | (inside(at(i, j - 1)) ? 2 : 0) | (inside(at(i - 1, j)) ? 4 : 0) | (inside(at(i, j)) ? 8 : 0);
        if (!m) continue;
        const v = m === 15 ? hash(i, j) % variants : 0;
        r.sprite({ sprite: frames[(v * 16 + m) % frames.length] as Frame, x: i * T - T / 2, y: j * T - T / 2, layer });
      }
  };
  // water underneath, land on top (dirt where there is land, grass over dirt)
  dual('ref.terrain.water', 'water', (t) => t === 'w');
  dual('ref.terrain.dirt', 'ground', (t) => t !== 'w');
  dual('ref.terrain.grass', 'ground', (t) => t === 'g');

  // terrace wall (rows 7-8), gap where the path steps down
  if (has('ref.wall.terrace')) {
    const frames = sprites.frames('ref.wall.terrace');
    const wm = frames[0]?.meta?.wall as { rows: number; mids: number; cols: string[] } | undefined;
    if (wm) {
      const run = (t0: number, t1: number) => {
        for (let tx = t0; tx <= t1; tx++) {
          const col = tx === t0 ? 0 : tx === t1 ? wm.mids + 1 : 1 + (tx % wm.mids);
          for (let k = 0; k < wm.rows; k++) r.sprite({ sprite: frames[k * wm.cols.length + col], x: tx * T, y: 7 * T + k * T, layer: 'ground' });
        }
      };
      run(0, 12); run(15, 31);
    }
  }

  const lit = o.darkness > 0.5 ? 1 : 0;
  r.sprite({ sprite: 'ref.house.facade', x: 128, y: 101, shadow: 'cast' });
  for (const [x, y] of [[40, 104], [66, 62], [470, 120], [20, 250]] as const) r.sprite({ sprite: 'ref.tree.cedar', x, y, shadow: 'cast', sway: 1 });
  for (const [x, y] of [[360, 104], [470, 262], [214, 300]] as const) r.sprite({ sprite: 'ref.tree.deciduous', x, y, shadow: 'cast', sway: 1.6 });
  r.sprite({ sprite: 'ref.lantern.stone', frame: lit, x: 252, y: 100, shadow: 'cast' });
  r.sprite({ sprite: 'ref.lantern.paper', frame: lit, x: 152, y: 84, shadow: 'none', sway: 1 });
  for (const [x, y] of [[280, 198], [302, 200], [324, 198], [290, 222], [312, 224], [334, 222], [268, 246], [290, 248]] as const) r.sprite({ sprite: 'ref.bush.tea', x, y, shadow: 'blob', sway: 0.6 });
  r.sprite({ sprite: 'ref.rock.mossy', x: 330, y: 250, shadow: 'cast' });
  r.sprite({ sprite: 'ref.rock.mossy', x: 120, y: 162, shadow: 'cast' });
  r.sprite({ sprite: 'ref.char.player', frame: 0, x: 214, y: 166, shadow: 'cast' });

  if (lit) {
    const f = 0.85 + 0.15 * Math.min(1, (o.darkness - 0.5) * 4);
    r.light({ x: 252, y: 86, radius: 72, color: LANTERN, intensity: 1.0 * f, flicker: 0.4 });
    r.light({ x: 152, y: 74, radius: 52, color: LANTERN, intensity: 0.9 * f, flicker: 0.5 });
  }
  if (o.windowGlow > 0.05) r.light({ x: 116, y: 80, radius: 56, color: WINDOW, intensity: 0.6 * o.windowGlow });
}
