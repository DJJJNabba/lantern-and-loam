/**
 * Dev-only procedural palette for the renderer demo (the real one lives in src/art/palette.ts, owned by the art lead).
 * Ramps follow ART_BIBLE §2. Rows: base, season.*, windows.lit, lantern.off.
 */
import type { PaletteData, PaletteRow } from '@/core/art';

const RAMPS: [string, string[], number[]?][] = [
  ['ink', ['#1a1423', '#2b2238', '#3d3350']],
  ['grass', ['#1f3b2f', '#2c5a3c', '#3f7d4a', '#5fa055', '#8cc063', '#c2de82']],
  ['leaf', ['#1c3a24', '#2a5a2e', '#3d7d36', '#5ea044', '#8dc25a', '#c4e07e']],
  ['moss', ['#17302e', '#224a41', '#2f6a55', '#4a8a69', '#73ab7f', '#a8cf9d']],
  ['autumn', ['#5a1e22', '#8a2b25', '#b8452a', '#dd6e30', '#f0a040', '#f7d268']],
  ['blossom', ['#7a3050', '#a84a6a', '#d4748c', '#eea4b0', '#f8d0d4', '#fdeeee']],
  ['water', ['#173a55', '#1f5873', '#2c7c8f', '#49a3a8', '#7cc7c0', '#b8e6d8']],
  ['deep', ['#0f2238', '#152f4d', '#1c4266']],
  ['mist', ['#8fa3ad', '#b0c2c8', '#cfdcdc', '#e6efec', '#f6faf6']],
  ['stone', ['#2e2a3a', '#454255', '#625f70', '#858390', '#aaa9ae', '#cfcfcc']],
  ['slate', ['#1e2636', '#2c3a50', '#40546c', '#5c738a', '#86a0b0']],
  ['earth', ['#2e1d1a', '#4a2e24', '#6b4430', '#8f603f', '#b58658', '#d8b480']],
  ['wood', ['#2f1e1c', '#4e3226', '#724a30', '#9a6a40', '#c29458', '#e2c084']],
  ['straw', ['#6a4a1c', '#977024', '#c79c30', '#eac84c', '#f8e88c']],
  ['paper', ['#8a7a66', '#b8a888', '#dccdaa', '#f0e6c8', '#fbf6e4']],
  ['vermilion', ['#5c1420', '#8e1e26', '#c2302a', '#e85a36', '#f89060']],
  ['indigo', ['#10122a', '#1a1f44', '#2a3266', '#40508e', '#6478b8']],
  ['plum', ['#2a1838', '#44265a', '#663a80', '#8e5aa8', '#b88ccc']],
  ['sky', ['#4a80c0', '#78a8dc', '#a8ccf0', '#d8ecfc']],
  ['snow', ['#a8b8d0', '#ccd8e8', '#e8f0f8', '#ffffff']],
  ['skin', ['#8a4a4a', '#c07a62', '#e8a888', '#f8d0b0']],
  ['hair', ['#1c1830', '#3a2a4a', '#5a4060']],
  ['glass', ['#1c2638', '#2c3a52']],
  ['amber', ['#a04a10', '#d87818', '#f8a830', '#fdd060', '#fff2a8'], [150, 200, 235, 255, 255]],
  ['ember', ['#8a1c10', '#d03a18', '#f87830', '#ffc060'], [130, 190, 235, 255]],
  ['spirit', ['#2a6a8a', '#48a6c0', '#80dce0', '#c8fff0'], [150, 200, 240, 255]],
  ['firefly', ['#a8c030', '#e0f060', '#f8ffb0'], [210, 245, 255]],
];

const hex = (h: string): [number, number, number] => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

export interface TestPalette { data: PaletteData; P: (name: string) => number }

export function buildTestPalette(): TestPalette {
  const names: Record<string, number> = { white: 1, ink: 2 };
  const rgba = new Uint8Array(256 * 4);
  const emissive = new Uint8Array(256);
  rgba.set([255, 255, 255, 255], 4);
  rgba.set([26, 20, 35, 255], 8);
  let n = 3;
  for (const [ramp, cols, em] of RAMPS) {
    cols.forEach((c, i) => {
      const [r, g, b] = hex(c);
      rgba.set([r, g, b, 255], n * 4);
      emissive[n] = em?.[i] ?? 0;
      names[`${ramp}.${i}`] = n++;
    });
  }
  const P = (name: string): number => {
    const v = names[name];
    if (v === undefined) throw new Error(`test palette: unknown colour ${name}`);
    return v;
  };
  const row = (id: string, remap: Record<string, string[] | { from: string }>, em?: Record<string, number[]>): PaletteRow => {
    const r = new Uint8Array(rgba), e = new Uint8Array(emissive);
    for (const [ramp, val] of Object.entries(remap)) {
      const src = Array.isArray(val) ? val.map(hex) : RAMPS.find(([k]) => k === val.from)![1].map(hex);
      let i = 0;
      while (names[`${ramp}.${i}`] !== undefined) {
        const s = src[Math.min(i, src.length - 1)];
        r.set([s[0], s[1], s[2], 255], names[`${ramp}.${i}`] * 4);
        e[names[`${ramp}.${i}`]] = em?.[ramp]?.[i] ?? 0;
        i++;
      }
    }
    return { id, rgba: r, emissive: e };
  };
  const rows: PaletteRow[] = [
    { id: 'base', rgba: new Uint8Array(rgba), emissive: new Uint8Array(emissive) },
    row('season.spring', {
      grass: ['#24432f', '#33663f', '#4b8a4a', '#74b058', '#a6cf6a', '#d4e88e'],
      leaf: ['#21452a', '#336a33', '#4c8f3c', '#76b24c', '#a8d264', '#d6ec8e'],
    }),
    row('season.summer', {}),
    row('season.autumn', {
      grass: ['#3a3a22', '#56522a', '#7a6e33', '#9c8a3e', '#c0a44e', '#dcc070'],
      leaf: { from: 'autumn' },
    }),
    row('season.winter', {
      grass: ['#6f7f9a', '#97a8c2', '#bccbdc', '#d6e0ec', '#e8f0f8', '#ffffff'],
      leaf: ['#3a2c2e', '#54403c', '#6e5a58', '#a8b8d0', '#ccd8e8', '#e8f0f8'],
    }),
    row('windows.lit', { glass: ['#f8a830', '#fdd060'] }, { glass: [230, 255] }),
    row('lantern.off', { amber: ['#8a7a66', '#b8a888', '#dccdaa', '#f0e6c8', '#fbf6e4'], ember: ['#5c1420', '#8e1e26', '#c2302a', '#e85a36'] }),
  ];
  return { data: { size: n, rgba, emissive, names, rows }, P };
}
