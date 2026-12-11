/**
 * Content integrity gate (owner: devtools). The hard errors of tools/validate.ts as a Vitest suite:
 * every content module loads, ids are unique per registry, and every item id / tag referenced anywhere exists.
 * Full report with warnings and coverage gaps: `npx vite-node tools/validate.ts`.
 * Run: npx vitest run tests/content/integrity.test.ts
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { loadAll, registryOf, skipContentPath, type Loaded } from '../../tools/validate/load';
import { Collector, type Finding } from '../../tools/validate/types';
import { walkRefs } from '../../tools/validate/refs';
import { checkSchema } from '../../tools/validate/schema';
import { registryOf as kernelRegistryOf, skipContentPath as kernelSkip } from '@/kernel/loader';

let data: Loaded;
let findings: Finding[];
const fmt = (fs: Finding[]) => fs.map((f) => `${f.file} ${f.subject ?? ''}: ${f.msg}`);

beforeAll(async () => {
  const warn = console.warn; console.warn = () => {};
  try {
    data = await loadAll({ bake: false });
    const c = new Collector(data);
    const graph = walkRefs(c);
    checkSchema(c, graph);
    findings = c.findings;
  } finally { console.warn = warn; }
}, 60_000);

describe('content integrity', () => {
  it('uses the same discovery rules as the kernel loader', () => {
    for (const p of ['/src/content/items/tea.ts', '/src/content/crops/_data/rows.ts', '/src/content/_x/a.ts', '/src/content/npcs/_util.ts',
      '/src/content/maps/a.test.ts', '/src/content/items/sub/deep.ts', '/src/content/x.d.ts']) {
      expect(skipContentPath(p), p).toBe(kernelSkip(p));
      expect(registryOf(p), p).toBe(kernelRegistryOf(p));
    }
  });

  it('loads content', () => {
    expect(data.defs.length).toBeGreaterThan(0);
  });

  it('every content module loads and exports definitions with ids', () => {
    expect(data.loadErrors.map((e) => `${e.file}: ${e.message}`)).toEqual([]);
  });

  it('every art module imports and default-exports SpriteSource[]', () => {
    expect(data.art.errors.filter((e) => !e.id).map((e) => `${e.file}: ${e.message}`)).toEqual([]);
  });

  it('ids are unique within each registry', () => {
    expect(fmt(findings.filter((f) => f.check === 'dup-id'))).toEqual([]);
  });

  it('every referenced item id exists', () => {
    expect(fmt(findings.filter((f) => f.check === 'items-ref'))).toEqual([]);
  });

  it('every ingredient/gift tag matches at least one item', () => {
    expect(fmt(findings.filter((f) => f.check === 'tag-ref' || f.check === 'category-ref'))).toEqual([]);
  });

  it('references into populated registries resolve (objects, crops, npcs, terrains, biomes, monsters, fish)', () => {
    const hard = findings.filter((f) => f.sev === 'error' && f.domain === 'refs' && /-ref$|^machine-object$/.test(f.check)
      && !['items-ref', 'tag-ref', 'category-ref'].includes(f.check));
    expect(fmt(hard)).toEqual([]);
  });

  it('no impossible data (negative prices, bad stages/seasons, inverted ranges)', () => {
    const hard = findings.filter((f) => f.sev === 'error' && f.domain === 'schema');
    expect(fmt(hard)).toEqual([]);
  });
});
