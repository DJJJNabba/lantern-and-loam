/** Dev-only demo village for the renderer scenes: dual-grid terrain, props, lanterns, villagers. */
import type { IRenderer, SpriteCmd } from '@/core/render';
import type { RGB } from '@/core/types';

export const MAP_W = 48;
export const MAP_H = 32;
const T = 16;

export const hash = (x: number, y: number, s = 0): number => {
  let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};

/** 'g' grass, 'w' water, 'd' dirt. */
export const terrain: string[][] = [];
for (let y = 0; y < MAP_H; y++) {
  const row: string[] = [];
  for (let x = 0; x < MAP_W; x++) {
    const dx = (x + 0.5 - 15.5) / 8.6, dy = (y + 0.5 - 19.5) / 5.6;
    const n = (hash(x >> 1, y >> 1, 7) - 0.5) * 0.35;
    let c = Math.hypot(dx, dy) + n < 1 ? 'w' : 'g';
    if (c === 'g' && (y === 11 || y === 12)) c = 'd';
    if (c === 'g' && (x === 27 || x === 28) && y >= 10 && y <= 12) c = 'd';
    row.push(c);
  }
  terrain.push(row);
}
const cell = (x: number, y: number) => terrain[Math.min(MAP_H - 1, Math.max(0, y))][Math.min(MAP_W - 1, Math.max(0, x))];

export interface Prop { sprite: string; x: number; y: number; flip?: boolean; frame?: number }

export const trees: Prop[] = [
  [180, 166], [600, 158], [648, 300], [566, 378], [452, 404], [300, 150], [64, 170], [760, 220], [96, 440], [700, 440],
].map(([x, y]) => ({ sprite: 'tree.oak', x, y }));
export const pines: Prop[] = [[236, 140], [668, 210], [40, 120], [726, 360]].map(([x, y]) => ({ sprite: 'tree.pine', x, y }));
export const bushes: Prop[] = [[392, 166], [504, 168], [412, 252], [548, 252], [486, 330], [150, 214]].map(([x, y]) => ({ sprite: 'obj.bush', x, y }));
export const lanterns: Prop[] = [[248, 174], [360, 174], [536, 174], [640, 174], [404, 300], [176, 222], [312, 214]].map(([x, y]) => ({ sprite: 'obj.lantern', x, y }));
export const villagers: Prop[] = [{ sprite: 'char.villager', x: 432, y: 236 }, { sprite: 'char.villager', x: 292, y: 196, flip: true }];
export const HOUSE = { x: 448, y: 168 };

const flowers: Prop[] = [];
const tufts: Prop[] = [];
for (let i = 0; i < 400; i++) {
  const x = Math.floor(hash(i, 1, 3) * MAP_W * T), y = Math.floor(hash(i, 2, 3) * MAP_H * T);
  if (cell(Math.floor(x / T), Math.floor(y / T)) !== 'g' || cell(Math.floor((x + 8) / T), Math.floor((y + 8) / T)) !== 'g') continue;
  if (i % 3 === 0) flowers.push({ sprite: i % 2 ? 'detail.flowers' : 'detail.pebbles', x, y });
  else tufts.push({ sprite: 'detail.tuft', x, y });
}

export interface VillageOpts {
  lanternsOn: number;
  windowGlow: number;
  fireflies?: number;
  pal?: string;
}

const LANTERN: RGB = [1.0, 0.68, 0.34];

export function drawVillage(r: IRenderer, t: number, cx: number, cy: number, o: VillageOpts): void {
  const vw = r.view.w / 2 + 24, vh = r.view.h / 2 + 24;
  const x0 = Math.max(0, Math.floor((cx - vw) / T) - 1), x1 = Math.min(MAP_W - 1, Math.ceil((cx + vw) / T) + 1);
  const y0 = Math.max(0, Math.floor((cy - vh) / T) - 1), y1 = Math.min(MAP_H - 1, Math.ceil((cy + vh) / T) + 1);
  const pal = o.pal;
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
    const c = [cell(i, j), cell(i + 1, j), cell(i, j + 1), cell(i + 1, j + 1)];
    const px = i * T + 8, py = j * T + 8;
    if (c.includes('w')) r.sprite({ sprite: 'terrain.water', x: px, y: py, layer: 'water' });
    let land = 0, dirt = 0;
    c.forEach((v, k) => { if (v !== 'w') land |= 1 << k; if (v === 'd') dirt |= 1 << k; });
    if (land) r.sprite({ sprite: 'terrain.grass', frame: land === 15 ? 16 + Math.floor(hash(i, j, 1) * 3) : land, x: px, y: py, layer: 'ground', pal });
    if (dirt) r.sprite({ sprite: 'terrain.dirt', frame: dirt === 15 ? 16 + Math.floor(hash(i, j, 2) * 3) : dirt, x: px, y: py, layer: 'ground' });
  }
  for (const f of flowers) r.sprite({ sprite: f.sprite, x: f.x, y: f.y, layer: 'detail' });
  for (const f of tufts) r.sprite({ sprite: f.sprite, x: f.x, y: f.y, pal });
  for (const p of [...trees, ...pines, ...bushes]) r.sprite({ sprite: p.sprite, x: p.x, y: p.y, pal: p.sprite === 'tree.pine' ? undefined : pal });
  r.sprite({ sprite: 'build.house', x: HOUSE.x, y: HOUSE.y, pal: o.lanternsOn > 0.5 ? undefined : 'lantern.off' });
  for (const p of lanterns) {
    r.sprite({ sprite: p.sprite, x: p.x, y: p.y, pal: o.lanternsOn > 0.5 ? undefined : 'lantern.off' });
    if (o.lanternsOn > 0) r.light({ x: p.x, y: p.y - 22, radius: 64, color: LANTERN, intensity: 1.15 * o.lanternsOn, flicker: 0.5 });
  }
  if (o.lanternsOn > 0) r.light({ x: HOUSE.x + 16, y: HOUSE.y - 26, radius: 44, color: LANTERN, intensity: 0.9 * o.lanternsOn, flicker: 0.4 });
  if (o.windowGlow > 0) {
    for (const wx of [-16, 16]) r.light({ x: HOUSE.x + wx, y: HOUSE.y - 12, radius: 40, color: [1, 0.74, 0.42], intensity: 0.75 * o.windowGlow });
  }
  villagers.forEach((v, k) => {
    r.sprite({ sprite: v.sprite, frame: Math.floor(t * 2 + k) % 2, x: v.x, y: v.y, flipX: v.flip, outline: k === 0 ? [1, 0.93, 0.6, 1] : null });
  });
  const ff = o.fireflies ?? 0;
  for (let i = 0; i < ff; i++) {
    const bx = 80 + hash(i, 5) * 600, by = 120 + hash(i, 6) * 320;
    const x = bx + Math.sin(t * 0.7 + i) * 14, y = by + Math.sin(t * 0.9 + i * 1.7) * 9;
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.3 + i * 2.1);
    r.sprite({ sprite: 'fx.glow', x, y, layer: 'glow', tint: [0.75, 0.95, 0.35], alpha: 0.35 * pulse });
    r.sprite({ sprite: 'fx.firefly', x, y, layer: 'glow', alpha: 0.4 + 0.6 * pulse });
    if (i < 10) r.light({ x, y, radius: 14, color: [0.8, 1, 0.45], intensity: 0.5 * pulse });
  }
}

export function text(r: IRenderer, chars: string, s: string, x: number, y: number, tint: RGB, scale = 1): number {
  let cx = x;
  for (const ch of s.toUpperCase()) {
    const k = chars.indexOf(ch === ' ' ? '_' : ch);
    if (ch !== ' ' && k >= 0) r.ui.sprite('font.tiny', cx, y, { frame: k, tint, scale });
    cx += 4 * scale;
  }
  return cx - x;
}

export type { SpriteCmd };
