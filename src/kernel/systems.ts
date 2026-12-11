/** ISystems registry + dependency ordering. Pure, DOM-free. */
import type { Game, GameSystem, ISystems, SystemApis } from '@/core/game';

export interface SortResult<T> { order: T[]; warnings: string[] }

/**
 * Topological sort by `deps` (stable: ties keep input order). A missing dep is a warning (the system still loads);
 * a cycle is a warning and the remaining systems are appended in input order.
 */
export function sortByDeps<T extends { id: string; deps?: string[] }>(items: readonly T[]): SortResult<T> {
  const warnings: string[] = [];
  const byId = new Map<string, T>();
  for (const it of items) {
    if (byId.has(it.id)) warnings.push(`duplicate system id "${it.id}" - keeping the first`);
    else byId.set(it.id, it);
  }
  const unique = [...byId.values()];
  const done = new Set<string>();
  const order: T[] = [];
  const visiting = new Set<string>();
  const visit = (it: T, chain: string[]) => {
    if (done.has(it.id)) return;
    if (visiting.has(it.id)) { warnings.push(`dependency cycle: ${[...chain, it.id].join(' -> ')}`); return; }
    visiting.add(it.id);
    for (const d of it.deps ?? []) {
      const dep = byId.get(d);
      if (!dep) { warnings.push(`system "${it.id}" depends on missing system "${d}"`); continue; }
      visit(dep, [...chain, it.id]);
    }
    visiting.delete(it.id);
    done.add(it.id);
    order.push(it);
  };
  for (const it of unique) visit(it, []);
  return { order, warnings };
}

export class Systems implements ISystems {
  /** Initialised systems in dependency order. */
  readonly list: GameSystem[] = [];
  private readonly apis = new Map<string, unknown>();

  get<K extends keyof SystemApis>(id: K): SystemApis[K] {
    if (!this.apis.has(id as string)) throw new Error(`[systems] system "${String(id)}" is not loaded (guard with game.systems.has("${String(id)}"))`);
    return this.apis.get(id as string) as SystemApis[K];
  }
  has(id: string): boolean { return this.apis.has(id); }
  ids(): string[] { return [...this.apis.keys()]; }

  /** Run `init` and register. Throws if init throws (the caller reports and skips). */
  add(s: GameSystem, game: Game): void {
    if (this.apis.has(s.id)) throw new Error(`[systems] duplicate system id "${s.id}"`);
    const api = s.init(game);
    this.apis.set(s.id, api ?? {});
    this.list.push(s);
  }
}
