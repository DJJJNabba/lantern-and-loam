/**
 * Master palette of Lantern & Loam. OWNED BY THE ART LEAD (artkit).
 *
 * Every pixel in the game is an index into this table. Colours are organised as named ramps from dark (`.0`) to light.
 * Reserved: 0 transparent, 1 white, 2 ink.0 (see PAL_* in src/core/art.ts).
 *
 *   pal('grass.3')        -> palette index
 *   ramp('grass')         -> [indices dark..light]
 *   shade(i, +1)          -> one step lighter along i's ramp (clamped)
 *   palette               -> PaletteData (base row + season/windows/tier/wet/dye rows)
 *
 * Do not add ad-hoc colours in sprite code. Need a colour? Ask the art lead to extend a ramp here.
 */
import { PAL_INK, PAL_TRANSPARENT, PAL_WHITE, type PaletteData, type PaletteRow } from '@/core/art';

export interface RampDef {
  name: string;
  /** Hex colours, dark -> light. */
  colors: string[];
  /** Emissive strength per step (0..255). Omitted = 0 (not emissive). */
  emissive?: number[];
}

/**
 * Ramp table. Shadows lean indigo/plum, lights lean cream/amber, greens lean jade. Saturation is kept moderate so the
 * emissive ramps (amber, ember, spirit, firefly) are the most saturated things on screen.
 * ORDER MATTERS: indices are assigned in this order (ink.0 must stay first -> index 2).
 */
export const RAMPS: readonly RampDef[] = [
  { name: 'ink', colors: ['#1a1423', '#2b2238', '#3d3350'] },
  // --- vegetation (seasonal rows remap grass / leaf / moss / bamboo)
  { name: 'grass', colors: ['#1d3a32', '#2a573f', '#3d7a4a', '#5d9c52', '#8abb5e', '#c0da7e'] },
  { name: 'moss', colors: ['#17302e', '#224a41', '#2f6a55', '#4a8a69', '#73ab7f', '#a8cf9d'] },
  { name: 'leaf', colors: ['#1a3628', '#28562f', '#3b7835', '#5b9b42', '#85b852', '#b6d672'] },
  { name: 'tea', colors: ['#1a3826', '#275230', '#3a7038', '#589242', '#8ab955', '#d2e88a'] },
  { name: 'cedar', colors: ['#132a2e', '#1c4040', '#285a52', '#3a7866', '#5b9a80'] },
  { name: 'bamboo', colors: ['#34532c', '#557c38', '#83a64a', '#b3c96a', '#dfe89a'] },
  { name: 'autumn', colors: ['#5a1e2a', '#8a2b25', '#b8452a', '#dd6e30', '#f0a040', '#f7d268'] },
  { name: 'blossom', colors: ['#6e2c52', '#a04a6e', '#d4748c', '#eea4b0', '#f8d0d4', '#fdeeee'] },
  // --- water & air
  { name: 'water', colors: ['#173a55', '#1f5873', '#2c7c8f', '#49a3a8', '#7cc7c0', '#b8e6d8'] },
  { name: 'deep', colors: ['#0f2238', '#152f4d', '#1c4266'] },
  { name: 'mist', colors: ['#8fa3ad', '#b0c2c8', '#cfdcdc', '#e6efec', '#f6faf6'] },
  { name: 'sky', colors: ['#4a80c0', '#78a8dc', '#a8ccf0', '#d8ecfc'] },
  { name: 'snow', colors: ['#a8b8d0', '#ccd8e8', '#e8f0f8', '#ffffff'] },
  // --- earth & stone
  { name: 'stone', colors: ['#2e2a3a', '#454255', '#625f70', '#858390', '#aaa9ae', '#cfcfcc'] },
  { name: 'slate', colors: ['#1e2636', '#2c3a50', '#40546c', '#5c738a', '#86a0b0'] },
  { name: 'earth', colors: ['#2e1d1f', '#4a2e28', '#6b4432', '#8f603f', '#b58658', '#d8b480'] },
  { name: 'clay', colors: ['#6a2e24', '#96462e', '#c0683c', '#e0935a'] },
  // --- materials
  { name: 'wood', colors: ['#2f1e20', '#4e3228', '#724a30', '#9a6a40', '#c29458', '#e2c084'] },
  { name: 'straw', colors: ['#6a4a1c', '#977024', '#c79c30', '#eac84c', '#f8e88c'] },
  { name: 'paper', colors: ['#8a7a6a', '#b8a88c', '#dccdaa', '#f0e6c8', '#fbf6e4'] },
  { name: 'vermilion', colors: ['#5c1420', '#8e1e26', '#c2302a', '#e85a36', '#f89060'] },
  { name: 'indigo', colors: ['#10122a', '#1a1f44', '#2a3266', '#40508e', '#6478b8'] },
  { name: 'plum', colors: ['#2a1838', '#44265a', '#663a80', '#8e5aa8', '#b88ccc'] },
  /** Undyed hemp cloth. `dye.*` rows remap this ramp; draw dyeable clothing with it. */
  { name: 'cloth', colors: ['#3e3436', '#6a5a52', '#988470', '#c4b294', '#e6dcc0'] },
  /** Window glass at day. `windows.lit` remaps it to amber. */
  { name: 'glass', colors: ['#1c2434', '#2c3c50', '#4a6478'] },
  // --- people
  { name: 'skin1', colors: ['#a05a62', '#d08a80', '#f0b8a0', '#fde2cc'] },
  { name: 'skin2', colors: ['#8a4a54', '#c07a6a', '#e4a480', '#f6caa2'] },
  { name: 'skin3', colors: ['#6e3a4a', '#a46452', '#cc8a60', '#e8b082'] },
  { name: 'skin4', colors: ['#522c40', '#84483e', '#b06a46', '#d0905c'] },
  { name: 'skin5', colors: ['#3a2036', '#5e3436', '#864a38', '#ac6a48'] },
  { name: 'hair_black', colors: ['#14162a', '#262c48', '#3e4a6c'] },
  { name: 'hair_brown', colors: ['#2e1c1e', '#50322a', '#7a4e38'] },
  { name: 'hair_chestnut', colors: ['#3e1c1a', '#6e3020', '#a04e2c'] },
  { name: 'hair_auburn', colors: ['#5a1a22', '#942e22', '#cc5a30'] },
  { name: 'hair_straw', colors: ['#8a6428', '#c8a040', '#f0d878'] },
  { name: 'hair_grey', colors: ['#4a4a5a', '#7a7a88', '#b0b0b8'] },
  { name: 'hair_white', colors: ['#9aa0b4', '#d0d4dc', '#f8f8f4'] },
  // --- metals (`tool` is the tier-remappable tool-head ramp; base looks like iron)
  { name: 'copper', colors: ['#5a2a24', '#a0502e', '#d8844a', '#f6c080'] },
  { name: 'iron', colors: ['#2e3440', '#565e6c', '#8a94a0', '#c8d0d6'] },
  { name: 'silver', colors: ['#4a5068', '#8890a8', '#c4cad8', '#f4f6fa'] },
  { name: 'moonsteel', colors: ['#3e3e70', '#6a74b0', '#a4c0e0', '#e0f4ff'], emissive: [0, 0, 40, 70] },
  { name: 'tool', colors: ['#2e3440', '#565e6c', '#8a94a0', '#c8d0d6'] },
  // --- emissive (ignore night darkness, feed bloom)
  { name: 'amber', colors: ['#a04a10', '#d87818', '#f8a830', '#fdd060', '#fff2a8'], emissive: [110, 170, 215, 245, 255] },
  { name: 'ember', colors: ['#8a1c10', '#d03a18', '#f87830', '#ffc060'], emissive: [120, 180, 230, 255] },
  { name: 'spirit', colors: ['#2a6a8a', '#48a6c0', '#80dce0', '#c8fff0'], emissive: [110, 170, 220, 255] },
  { name: 'firefly', colors: ['#a8c030', '#e0f060', '#f8ffb0'], emissive: [170, 220, 255] },
  // --- debug (placeholder checker only; never in real art)
  { name: 'debug', colors: ['#ff00ff'] },
];

export const EMISSIVE_RAMPS: readonly string[] = ['amber', 'ember', 'spirit', 'firefly', 'moonsteel'];

// ---------------------------------------------------------------------------------------------- build tables

const hex = (h: string): [number, number, number] => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const names: Record<string, number> = { transparent: PAL_TRANSPARENT, white: PAL_WHITE };
const rampIdx: Record<string, number[]> = {};
/** index -> [ramp name, step] */
const owner: Array<[string, number] | undefined> = [];
const baseRgba = new Uint8Array(256 * 4);
const baseEmissive = new Uint8Array(256);
baseRgba.set([255, 255, 255, 255], PAL_WHITE * 4);

let next = PAL_INK;
for (const r of RAMPS) {
  const list: number[] = [];
  r.colors.forEach((c, step) => {
    const i = next++;
    if (i > 255) throw new Error('palette overflow (> 256 colours)');
    const [cr, cg, cb] = hex(c);
    baseRgba.set([cr, cg, cb, 255], i * 4);
    baseEmissive[i] = r.emissive?.[step] ?? 0;
    names[`${r.name}.${step}`] = i;
    owner[i] = [r.name, step];
    list.push(i);
  });
  rampIdx[r.name] = list;
}
names.magenta = names['debug.0'];
/** Number of colours in use (including index 0). */
export const PALETTE_SIZE = next;

// ---------------------------------------------------------------------------------------------- lookup helpers

/** Palette index of a named colour ('grass.3', 'ink.0', 'white', 'transparent'). Throws on unknown names. */
export function pal(name: string): number {
  const i = names[name];
  if (i === undefined) throw new Error(`palette: unknown colour '${name}'`);
  return i;
}
/** True if the name exists. */
export const hasColor = (name: string): boolean => names[name] !== undefined;
/** Indices of a ramp, dark -> light. Throws on unknown ramp. */
export function ramp(name: string): number[] {
  const r = rampIdx[name];
  if (!r) throw new Error(`palette: unknown ramp '${name}'`);
  return r;
}
export const hasRamp = (name: string): boolean => rampIdx[name] !== undefined;
export const rampNames = (): string[] => RAMPS.map((r) => r.name);
/** [ramp, step] of an index, or undefined for 0/1. */
export function rampOf(index: number): { name: string; step: number; indices: number[] } | undefined {
  const o = owner[index];
  return o ? { name: o[0], step: o[1], indices: rampIdx[o[0]] } : undefined;
}
/** Move `steps` along the index's ramp (positive = lighter), clamped to the ramp. White/transparent are returned as-is. */
export function shade(index: number, steps: number): number {
  const o = owner[index];
  if (!o) return index;
  const list = rampIdx[o[0]];
  return list[Math.max(0, Math.min(list.length - 1, o[1] + steps))];
}
/** Darkest step of the index's ramp (used for coloured outlines). */
export function darkest(index: number): number {
  const o = owner[index];
  return o ? rampIdx[o[0]][0] : PAL_INK;
}
/** Name of an index, e.g. 'grass.3'. */
export function nameOf(index: number): string {
  if (index === PAL_TRANSPARENT) return 'transparent';
  if (index === PAL_WHITE) return 'white';
  const o = owner[index];
  return o ? `${o[0]}.${o[1]}` : `#${index}`;
}
/** RGB 0..255 of an index in the base row. */
export function rgbOf(index: number): [number, number, number] {
  return [baseRgba[index * 4], baseRgba[index * 4 + 1], baseRgba[index * 4 + 2]];
}

// ---------------------------------------------------------------------------------------------- rows

function lerpHex(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)];
}
/** Resample a colour list to n entries (linear in RGB). */
function resample(colors: string[], n: number): [number, number, number][] {
  const src = colors.map(hex);
  if (n === 1) return [src[Math.floor(src.length / 2)]];
  const out: [number, number, number][] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * (src.length - 1);
    const a = Math.floor(t), b = Math.min(src.length - 1, a + 1);
    out.push(lerpHex(src[a], src[b], t - a));
  }
  return out;
}

/** Mutable row builder: start from the base table and remap whole ramps. */
export class RowBuilder {
  readonly rgba = new Uint8Array(baseRgba);
  readonly emissive = new Uint8Array(baseEmissive);
  constructor(readonly id: string) {}
  /** Replace ramp `target` with `colors` (resampled to its length). `emissive` per target step, optional. */
  set(target: string, colors: string[], emissive?: number[] | number): this {
    const list = ramp(target);
    const cols = resample(colors, list.length);
    list.forEach((idx, s) => {
      this.rgba.set([...cols[s], 255], idx * 4);
      this.emissive[idx] = typeof emissive === 'number' ? emissive : emissive?.[s] ?? 0;
    });
    return this;
  }
  /** Replace ramp `target` with the colours (and emissive) of ramp `source`. */
  from(target: string, source: string): this {
    const def = RAMPS.find((r) => r.name === source);
    if (!def) throw new Error(`palette: unknown ramp '${source}'`);
    const list = ramp(target);
    const em = def.emissive
      ? list.map((_, s) => def.emissive![Math.round((s / Math.max(1, list.length - 1)) * (def.emissive!.length - 1))])
      : undefined;
    return this.set(target, def.colors, em);
  }
  build(): PaletteRow {
    return { id: this.id, rgba: this.rgba, emissive: this.emissive };
  }
}

/** Dye targets available as `dye.<name>` rows (remap `cloth`). */
export const DYES: Readonly<Record<string, string[]>> = {
  indigo: ['#141632', '#232a58', '#34407a', '#4e62a0', '#7a8ec8'],
  plum: ['#2a1838', '#482a5e', '#6a4084', '#9262ac', '#bc94d0'],
  vermilion: ['#4e1420', '#84202a', '#b8362e', '#e0603c', '#f49a6a'],
  moss: ['#17302e', '#264e42', '#356e56', '#52906c', '#80b488'],
  straw: ['#5e4220', '#8c6828', '#ba9234', '#e0be52', '#f4e090'],
  slate: ['#1e2636', '#2e3e54', '#465a72', '#647c92', '#90a8b8'],
  rose: ['#4a1e34', '#7a3452', '#ac5674', '#d6849a', '#f2b8c2'],
  ochre: ['#4a2a18', '#7a4822', '#a8702e', '#d0a04a', '#ecd08a'],
  charcoal: ['#16141e', '#26232e', '#3a3644', '#56525e', '#7c7884'],
  undyed: RAMPS.find((r) => r.name === 'cloth')!.colors,
};
/** Build a `dye.<id>` row that recolours the `cloth` ramp with `colors` (5 hex, dark -> light). */
export function dyeRow(id: string, colors: string[]): PaletteRow {
  return new RowBuilder(`dye.${id}`).set('cloth', colors).build();
}

function buildRows(): PaletteRow[] {
  const rows: PaletteRow[] = [new RowBuilder('base').build()];
  rows.push(
    new RowBuilder('season.spring')
      .set('grass', ['#21402e', '#33633c', '#4b8a44', '#74ae4e', '#a6cc5c', '#d8ea8a'])
      .set('leaf', ['#1e3c26', '#30642e', '#4b8a34', '#74b043', '#a6d05a', '#d8ec8a'])
      .set('moss', ['#18342e', '#26523f', '#357452', '#529466', '#7cb47e', '#b0d6a0'])
      .set('bamboo', ['#385a2c', '#5c8638', '#8cb04a', '#bcd26a', '#e6ee9e'])
      .build(),
    new RowBuilder('season.summer')
      .set('grass', ['#183630', '#22513c', '#317246', '#4c9250', '#78b45a', '#b0d476'])
      .set('leaf', ['#16322a', '#20502e', '#2f7032', '#4a923c', '#78b44e', '#b0d670'])
      .build(),
    new RowBuilder('season.autumn')
      .set('grass', ['#2e2e26', '#4a4a2c', '#6c6630', '#968438', '#bca44a', '#dcc87a'])
      .from('leaf', 'autumn')
      .set('moss', ['#232c26', '#36422e', '#4e5a34', '#6e7a40', '#96a058', '#c0c486'])
      .set('bamboo', ['#5a4a24', '#80682c', '#a88c3a', '#ccb456', '#ecdc92'])
      .build(),
    new RowBuilder('season.winter')
      .set('grass', ['#5e6c88', '#8496b0', '#a8b8d0', '#ccd8e8', '#e8f0f8', '#ffffff'])
      .set('leaf', ['#2a1c22', '#40302e', '#5a463c', '#76604c', '#94806a', '#b4a28a'])
      .set('moss', ['#1e2a34', '#2c3e48', '#40565c', '#5c7474', '#82968e', '#aebcb2'])
      .set('bamboo', ['#3e4e3a', '#5c6e4c', '#7e8c64', '#a4ae84', '#cad2b0'])
      .set('tea', ['#22382a', '#324e32', '#48683a', '#6a8648', '#94a866', '#c4d0a0'])
      .build(),
    new RowBuilder('windows.lit').set('glass', ['#d87818', '#f8a830', '#fdd060'], [200, 235, 255]).build(),
    new RowBuilder('tier.copper').from('tool', 'copper').build(),
    new RowBuilder('tier.iron').from('tool', 'iron').build(),
    new RowBuilder('tier.silver').from('tool', 'silver').build(),
    new RowBuilder('tier.moonsteel').from('tool', 'moonsteel').build(),
    new RowBuilder('wet').set('earth', ['#1e1418', '#33201e', '#4a2e26', '#634030', '#7e5a40', '#9c7a58']).build(),
  );
  for (const [k, cols] of Object.entries(DYES)) rows.push(dyeRow(k, cols));
  return rows;
}

const ROWS = buildRows();

/** The master palette. */
export const palette: PaletteData = {
  size: PALETTE_SIZE,
  rgba: baseRgba.slice(0, PALETTE_SIZE * 4),
  emissive: baseEmissive,
  names,
  rows: ROWS,
};

/** Row index by id (0 = base if unknown). */
export function rowIndex(id: string | number | undefined): number {
  if (typeof id === 'number') return id >= 0 && id < ROWS.length ? id : 0;
  if (!id) return 0;
  const i = ROWS.findIndex((r) => r.id === id);
  return i < 0 ? 0 : i;
}
