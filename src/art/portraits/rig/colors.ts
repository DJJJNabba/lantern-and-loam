/**
 * Colour sets the rig draws with. All entries are palette names; nothing here is RGB.
 * Hair ramps are extended to 5 steps (outline, dark, mid, light, sheen) by borrowing a neighbouring ramp, because the
 * hair_* ramps only have 3 steps and a 48 px portrait needs a lit sheen and a coloured outline.
 */
import { pal, ramp } from '@/art/kit';
import type { HairColor } from './types';

export type Ramp5 = [number, number, number, number, number];

const N = (names: string[]): Ramp5 => names.map((n) => pal(n)) as Ramp5;

export const HAIR: Record<HairColor, Ramp5> = {
  black: N(['ink.0', 'hair_black.0', 'hair_black.1', 'hair_black.2', 'slate.3']),
  brown: N(['wood.0', 'hair_brown.0', 'hair_brown.1', 'hair_brown.2', 'wood.3']),
  chestnut: N(['earth.0', 'hair_chestnut.0', 'hair_chestnut.1', 'hair_chestnut.2', 'clay.3']),
  auburn: N(['vermilion.0', 'hair_auburn.0', 'hair_auburn.1', 'hair_auburn.2', 'autumn.4']),
  straw: N(['straw.0', 'hair_straw.0', 'hair_straw.1', 'hair_straw.2', 'straw.4']),
  grey: N(['stone.1', 'hair_grey.0', 'hair_grey.1', 'hair_grey.2', 'mist.3']),
  white: N(['stone.2', 'hair_white.0', 'hair_white.1', 'hair_white.2', 'white']),
  silver: N(['indigo.2', 'silver.0', 'silver.1', 'silver.2', 'silver.3']),
  copper: N(['autumn.0', 'autumn.1', 'autumn.2', 'autumn.3', 'autumn.4']),
  ash: N(['wood.0', 'hair_brown.1', 'stone.2', 'stone.3', 'stone.4']),
  plum: N(['plum.0', 'plum.1', 'plum.2', 'plum.3', 'plum.4']),
};

/** Skin: [deep/outline, shadow, base, light]. */
export function skinInks(skin: string): [number, number, number, number] {
  const r = ramp(skin);
  return [r[0], r[1], r[2], r[3]];
}

/** Any ramp padded/clamped to n steps (for cloth): step i of a ramp with fewer steps clamps to its lightest. */
export function steps(name: string): number[] {
  return ramp(name);
}

/** Step `i` of a ramp, clamped; negative counts from the light end (-1 = lightest). */
export function at(name: string, i: number): number {
  const r = ramp(name);
  const k = i < 0 ? r.length + i : i;
  return r[Math.max(0, Math.min(r.length - 1, k))];
}

/** Hair colour names accepted from free text (CharacterLook.hair.color). */
export function hairColorFrom(text: string | undefined): HairColor {
  const t = (text ?? '').toLowerCase();
  if (/silver/.test(t)) return 'silver';
  if (/white/.test(t)) return 'white';
  if (/ash|grey-brown|gray-brown/.test(t)) return 'ash';
  if (/grey|gray/.test(t)) return 'grey';
  if (/black|blue/.test(t)) return 'black';
  if (/auburn|red/.test(t)) return 'auburn';
  if (/copper|ginger|orange/.test(t)) return 'copper';
  if (/chestnut/.test(t)) return 'chestnut';
  if (/straw|blond|gold|yellow/.test(t)) return 'straw';
  if (/plum|purple|violet/.test(t)) return 'plum';
  return 'brown';
}
