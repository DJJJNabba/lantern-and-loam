/**
 * The art INPUT set: every source file whose text can change what the atlas bakes to. Used by tools/bake-atlas.ts
 * (Node, via vite-node) and by the sprites provider in DEV only (dynamic import behind `import.meta.env.DEV`, so
 * production bundles never contain these raw strings).
 *
 * Keep this list in sync with what art modules import from outside src/art: `tools/bake-atlas.ts` scans the import
 * graph of these files and warns about any dependency that is not covered.
 */
import { hashArtSources, isArtInput, normalisePath } from './art-hash';
import { ATLAS_FORMAT } from './atlas-format';

const raw = import.meta.glob([
  '/src/art/**/*.ts',
  '/src/core/art.ts',
  '/src/content/crops/_data/**/*.ts',
  '/src/content/items/furniture.ts',
  '/src/content/objects/furn_*.ts',
  '/src/engine/ui/font/*.ts',
  '/src/engine/sprites/atlas-format.ts',
  '!**/*.test.ts',
], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

/** Path -> source text of every art input (normalised '/src/...' paths). */
export function artSources(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [p, text] of Object.entries(raw)) if (isArtInput(p)) out[normalisePath(p)] = text;
  return out;
}

/** The content hash of the art inputs present in this build (salted with the atlas binary format). */
export function artHash(): string {
  return hashArtSources(artSources(), `atlas-format:${ATLAS_FORMAT}`);
}
