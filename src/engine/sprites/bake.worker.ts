/**
 * Bake worker: imports every art module (eagerly - worker bundles cannot code-split in iife format), bakes one shard
 * of the sprite list and posts the BakedSprites back (pixel buffers transferred). Protocol (see live-bake.ts):
 *   in : { shard: [k, n] }
 *   out: { type: 'progress', done, total } | { type: 'done', items, errors, modules } | { type: 'fatal', message }
 * A module that throws while loading makes the whole worker fail; the main thread then bakes on its own thread,
 * where the failing module is reported and skipped as usual.
 */
import { bakeItems, errorRecord, flattenModules, transferablesOf, type ErrorRecord } from './bake-core';

interface WorkerScope {
  postMessage(msg: unknown, transfer?: Transferable[]): void;
  onmessage: ((e: MessageEvent<{ shard: [number, number] }>) => void) | null;
}
const scope = self as unknown as WorkerScope;

const mods = import.meta.glob('/src/art/**/*.art.ts', { eager: true }) as Record<string, { default?: unknown }>;

scope.onmessage = async (e) => {
  try {
    const shard = e.data.shard;
    const errors: ErrorRecord[] = [];
    // Only shard 0 reports module-level problems (every worker sees the same modules).
    const items = flattenModules(Object.entries(mods), shard[0] === 0 ? errors : []);
    let last = 0;
    const baked = await bakeItems(items, {
      shard, sliceMs: 30, yieldFn: () => Promise.resolve(),
      onProgress: (done, total) => {
        const t = performance.now();
        if (t - last > 50 || done === total) { last = t; scope.postMessage({ type: 'progress', done, total }); }
      },
    }, errors);
    scope.postMessage({ type: 'done', items: baked, errors, modules: Object.keys(mods).sort() }, transferablesOf(baked));
  } catch (err) {
    scope.postMessage({ type: 'fatal', message: errorRecord('bake.worker', err).message });
  }
};
