/** Generic id -> definition registry. OWNED BY THE ORCHESTRATOR - do not edit. */
export class Registry<T extends { id: string }> {
  private readonly map = new Map<string, T>();
  private list: T[] | null = null;
  constructor(public readonly kind: string) {}

  /** Register one or many definitions. Later definitions with the same id replace earlier ones (with a console warning). */
  define(defs: T | readonly T[]): void {
    for (const d of Array.isArray(defs) ? (defs as readonly T[]) : [defs as T]) {
      if (!d || typeof d.id !== 'string') { console.warn(`[registry:${this.kind}] skipped definition without id`, d); continue; }
      if (this.map.has(d.id)) console.warn(`[registry:${this.kind}] duplicate id "${d.id}" - replacing`);
      this.map.set(d.id, d);
    }
    this.list = null;
  }
  /** Get a definition or throw a descriptive error. */
  get(id: string): T {
    const d = this.map.get(id);
    if (!d) throw new Error(`[registry:${this.kind}] unknown id "${id}"`);
    return d;
  }
  /** Get a definition or undefined. */
  find(id: string | null | undefined): T | undefined { return id == null ? undefined : this.map.get(id); }
  has(id: string): boolean { return this.map.has(id); }
  all(): readonly T[] { return (this.list ??= [...this.map.values()]); }
  filter(pred: (d: T) => boolean): T[] { return this.all().filter(pred); }
  ids(): string[] { return [...this.map.keys()]; }
  get size(): number { return this.map.size; }
}
