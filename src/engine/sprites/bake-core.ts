/**
 * Live baking core (pure, DOM-free; main thread, Web Worker and Node): load art modules, bake their SpriteSources in
 * time slices with progress callbacks, optionally only one shard (every n-th sprite) so several workers can share
 * the work. Errors are returned as records - callers decide where they go (window.__errors, postMessage ...).
 */
import type { BakedSprite, SpriteSource } from '@/core/art';

export type Loader = () => Promise<unknown>;

export interface ErrorRecord { source: string; message: string; stack?: string }

export const errorRecord = (source: string, e: unknown): ErrorRecord =>
  ({ source, message: e instanceof Error ? e.message : String(e), stack: e instanceof Error ? e.stack : undefined });

/** One sprite source with its global position (module path order, then array order). */
export interface SourceItem { index: number; path: string; source: SpriteSource }

/** Import modules (sorted by path) and flatten their default-exported SpriteSource[] in a stable global order. */
export async function loadSources(loaders: Record<string, Loader>, errors: ErrorRecord[] = []): Promise<SourceItem[]> {
  const paths = Object.keys(loaders).sort();
  const mods = await Promise.all(paths.map(async (p) => {
    try { return (await loaders[p]()) as { default?: unknown }; }
    catch (e) { errors.push(errorRecord(`art:${p}`, e)); return undefined; }
  }));
  return flattenModules(paths.map((p, i) => [p, mods[i]]), errors);
}

/** Same as loadSources for already-imported modules ([path, module] pairs; sorted here). */
export function flattenModules(mods: readonly (readonly [string, { default?: unknown } | undefined])[], errors: ErrorRecord[] = []): SourceItem[] {
  const out: SourceItem[] = [];
  for (const [path, mod] of [...mods].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))) {
    if (!mod) continue;
    const list = mod.default;
    if (!Array.isArray(list)) { errors.push(errorRecord(`art:${path}`, new Error('default export is not a SpriteSource[]'))); continue; }
    for (const source of list as SpriteSource[]) out.push({ index: out.length, path, source });
  }
  return out;
}

export interface BakeOpts {
  /** [k, n]: bake only items with index % n === k. Default: all. */
  shard?: readonly [number, number];
  /** Called after every slice with (done, total) for this shard. */
  onProgress?: (done: number, total: number) => void;
  /** Work per slice before yielding (ms). Default 12. 0 = never yield. */
  sliceMs?: number;
  /** How to yield (default: a macrotask). */
  yieldFn?: () => Promise<void>;
  now?: () => number;
}

export interface BakedItem { index: number; sprite: BakedSprite }

const macrotask = (): Promise<void> => new Promise((r) => setTimeout(r, 0));

/** Bake items (or one shard of them) in slices. Failing sprites become error records and are skipped. */
export async function bakeItems(items: readonly SourceItem[], o: BakeOpts = {}, errors: ErrorRecord[] = []): Promise<BakedItem[]> {
  const [k, n] = o.shard ?? [0, 1];
  const mine = items.filter((it) => it.index % n === k);
  const sliceMs = o.sliceMs ?? 12, yieldFn = o.yieldFn ?? macrotask, now = o.now ?? (() => performance.now());
  const out: BakedItem[] = [];
  let t0 = now();
  for (let i = 0; i < mine.length; i++) {
    const { index, path, source: s } = mine[i];
    try {
      if (!s || typeof s.bake !== 'function') throw new Error('invalid SpriteSource');
      out.push({ index, sprite: s.bake() });
    } catch (e) {
      errors.push(errorRecord(`art:${path}:${(s as { id?: string } | undefined)?.id ?? '?'}`, e));
    }
    if (sliceMs > 0 && now() - t0 >= sliceMs) {
      o.onProgress?.(i + 1, mine.length);
      await yieldFn();
      t0 = now();
    }
  }
  o.onProgress?.(mine.length, mine.length);
  return out;
}

/** Merge shard results back into global order. */
export function mergeBaked(parts: readonly (readonly BakedItem[])[]): BakedSprite[] {
  return parts.flat().sort((a, b) => a.index - b.index).map((b) => b.sprite);
}

/** ArrayBuffers referenced by baked sprites (deduplicated) - the transfer list for postMessage. */
export function transferablesOf(items: readonly BakedItem[]): ArrayBuffer[] {
  const set = new Set<ArrayBuffer>();
  for (const { sprite } of items) for (const f of sprite.frames) {
    set.add(f.idx.buffer as ArrayBuffer);
    if (f.alpha) set.add(f.alpha.buffer as ArrayBuffer);
  }
  return [...set];
}
