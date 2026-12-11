/** Terrain id table: maps TerrainDef ids to compact indices and caches per-index properties for hot loops. */
import type { TerrainDef } from '@/core/schema/world';
import type { Registry } from '@/core/registry';

const VOID_DEF: TerrainDef = { id: 'void', name: 'Void', kind: 'void', solid: true, priority: 0, autotile: 'single', buildable: false };

export class TerrainTable {
  private readonly ids: string[] = [];
  private readonly index = new Map<string, number>();
  private readonly defs: TerrainDef[] = [];
  /** Per-index flags (grown as ids are added). */
  solid = new Uint8Array(64);
  water = new Uint8Array(64);
  buildable = new Uint8Array(64);
  /** kind === 'wall' (wall pieces hang on these). */
  wall = new Uint8Array(64);
  private warned = new Set<string>();

  constructor(private readonly registry: Registry<TerrainDef> | undefined, private readonly log?: (...a: unknown[]) => void) {
    this.add('void');
  }

  /** Index of a terrain id, registering it on first use. Unknown ids become plain walkable ground (logged once). */
  idx(id: string): number {
    const i = this.index.get(id);
    return i !== undefined ? i : this.add(id);
  }
  id(i: number): string { return this.ids[i] ?? 'void'; }
  def(i: number): TerrainDef { return this.defs[i] ?? VOID_DEF; }
  defOf(id: string): TerrainDef { return this.def(this.idx(id)); }
  get size(): number { return this.ids.length; }

  private add(id: string): number {
    let def = this.registry?.find(id);
    if (!def) {
      if (id === 'void') def = VOID_DEF;
      else {
        if (!this.warned.has(id)) { this.warned.add(id); this.log?.('world', `unknown terrain "${id}" - treated as ground`); }
        def = { id, kind: 'ground', priority: 1, autotile: 'single' };
      }
    }
    const i = this.ids.length;
    if (i >= 65535) throw new Error('[world] too many terrain ids');
    this.ids.push(id); this.defs.push(def); this.index.set(id, i);
    if (i >= this.solid.length) {
      const grow = (a: Uint8Array<ArrayBuffer>): Uint8Array<ArrayBuffer> => { const n = new Uint8Array(a.length * 2); n.set(a); return n; };
      this.solid = grow(this.solid); this.water = grow(this.water); this.buildable = grow(this.buildable); this.wall = grow(this.wall);
    }
    this.solid[i] = terrainSolid(def) ? 1 : 0;
    this.water[i] = def.kind === 'water' || !!def.water ? 1 : 0;
    this.wall[i] = def.kind === 'wall' ? 1 : 0;
    this.buildable[i] = (def.buildable ?? (def.kind === 'ground' || def.kind === 'floor')) ? 1 : 0;
    return i;
  }
}

/** Solid unless explicitly walkable: water, wall and void kinds block by default. */
export function terrainSolid(def: TerrainDef): boolean {
  return def.solid ?? (def.kind === 'water' || def.kind === 'wall' || def.kind === 'void');
}
