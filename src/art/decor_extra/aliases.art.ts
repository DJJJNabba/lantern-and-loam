/**
 * Decor ids that maps already reference but nobody drew under that name (owner: art-direction).
 * They are aliases of the decor artist's sprites (same pixels, so the atlas dedupes the frames), including every
 * `@season` variant the source has, so seasonal swaps keep working.
 *   decor.flower_yellow -> decor.wildflowers.yellow     decor.flower_white -> decor.wildflowers.white
 *   decor.tuft          -> decor.tuft.a                 decor.pebble       -> decor.pebbles.a
 */
import type { SpriteSource } from '@/core/art';
import plants from '@/art/decor/plants.art';
import objects from '@/art/decor/objects.art';

const ALIASES: Record<string, string> = {
  'decor.flower_yellow': 'decor.wildflowers.yellow',
  'decor.flower_white': 'decor.wildflowers.white',
  'decor.tuft': 'decor.tuft.a',
  'decor.pebble': 'decor.pebbles.a',
};

const sources = [...(plants as SpriteSource[]), ...(objects as SpriteSource[])];

function aliasesOf(to: string, from: string): SpriteSource[] {
  const out: SpriteSource[] = [];
  for (const s of sources) {
    if (s.id !== from && !s.id.startsWith(from + '@')) continue;
    const id = to + s.id.slice(from.length);
    out.push({ id, bake: () => ({ ...s.bake(), id }) });
  }
  return out;
}

export default Object.entries(ALIASES).flatMap(([to, from]) => aliasesOf(to, from));
