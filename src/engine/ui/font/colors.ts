/**
 * Colour names for text. The UI toolkit should plug the real palette in with `setColorResolver(name => ui.color(name))`;
 * until then this table of the ART_BIBLE ramp anchors is used so text is never invisible.
 */
import type { RGBA } from '@/core/types';
import type { ColorValue } from './types';

const RAMPS: Record<string, string[]> = {
  ink: ['#1a1423', '#2b2238', '#3d3350'],
  paper: ['#8a7a66', '#b8a888', '#dccdaa', '#f0e6c8', '#fbf6e4'],
  vermilion: ['#5c1420', '#8e1e26', '#c2302a', '#e85a36', '#f89060'],
  amber: ['#a04a10', '#d87818', '#f8a830', '#fdd060', '#fff2a8'],
  ember: ['#8a1c10', '#d03a18', '#f87830', '#ffc060'],
  straw: ['#6a4a1c', '#977024', '#c79c30', '#eac84c', '#f8e88c'],
  wood: ['#2f1e1c', '#4e3226', '#724a30', '#9a6a40', '#c29458', '#e2c084'],
  grass: ['#1f3b2f', '#2c5a3c', '#3f7d4a', '#5fa055', '#8cc063', '#c2de82'],
  leaf: ['#1c3a24', '#2a5a2e', '#3d7d36', '#5ea044', '#8dc25a', '#c4e07e'],
  water: ['#173a55', '#1f5873', '#2c7c8f', '#49a3a8', '#7cc7c0', '#b8e6d8'],
  sky: ['#4a80c0', '#78a8dc', '#a8ccf0', '#d8ecfc'],
  indigo: ['#10122a', '#1a1f44', '#2a3266', '#40508e', '#6478b8'],
  plum: ['#2a1838', '#44265a', '#663a80', '#8e5aa8', '#b88ccc'],
  blossom: ['#7a3050', '#a84a6a', '#d4748c', '#eea4b0', '#f8d0d4', '#fdeeee'],
  spirit: ['#2a6a8a', '#48a6c0', '#80dce0', '#c8fff0'],
  stone: ['#2e2a3a', '#454255', '#625f70', '#858390', '#aaa9ae', '#cfcfcc'],
  mist: ['#8fa3ad', '#b0c2c8', '#cfdcdc', '#e6efec', '#f6faf6'],
  snow: ['#a8b8d0', '#ccd8e8', '#e8f0f8', '#ffffff'],
  earth: ['#2e1d1a', '#4a2e24', '#6b4430', '#8f603f', '#b58658', '#d8b480'],
};
/** Friendly aliases usable in {c:...}. */
const ALIASES: Record<string, string> = {
  white: 'snow.3', black: 'ink.0', ink: 'ink.0', paper: 'paper.4', red: 'vermilion.2', gold: 'straw.3',
  amber: 'amber.2', green: 'grass.3', blue: 'sky.1', purple: 'plum.3', grey: 'stone.3', gray: 'stone.3',
};

export function hexToRgba(hex: string): RGBA | undefined {
  const m = /^#?([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(hex.trim());
  if (!m) return undefined;
  const n = parseInt(m[1], 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, m[2] ? parseInt(m[2], 16) / 255 : 1];
}

/** Built-in lookup: 'ramp.step', an alias, or '#rrggbb[aa]'. */
export function builtinColor(name: string): RGBA | undefined {
  if (name.startsWith('#')) return hexToRgba(name);
  const n = ALIASES[name] ?? name;
  const [ramp, step] = n.split('.');
  const r = RAMPS[ramp];
  if (!r) return undefined;
  const i = step === undefined ? r.length - 1 : Math.min(r.length - 1, Math.max(0, Number(step) | 0));
  return hexToRgba(r[i]);
}

let external: ((name: string) => RGBA | undefined) | null = null;

/** Plug in the game palette (e.g. `setColorResolver((n) => game.ui.color(n))`). Pass null to reset. */
export function setColorResolver(fn: ((name: string) => RGBA | undefined) | null): void {
  external = fn;
}

const MAGENTA: RGBA = [1, 0, 1, 1];

export function resolveColor(c: ColorValue, local?: (name: string) => RGBA | undefined): RGBA {
  if (typeof c !== 'string') return c;
  if (c.startsWith('#')) return hexToRgba(c) ?? MAGENTA;
  let v: RGBA | undefined;
  try { v = local?.(c) ?? external?.(c); } catch { v = undefined; }
  return v ?? builtinColor(c) ?? MAGENTA;
}

/** Relative luminance 0..1 (for picking a contrasting shadow/outline). */
export function luminance(c: RGBA): number {
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
