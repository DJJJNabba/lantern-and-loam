/**
 * Live bake (the fallback when no matching prebaked atlas exists): shard the sprite list over N Web Workers, merge in
 * global order and pack on the main thread. If workers are unavailable or any of them fails, bake on the main thread
 * in ~12 ms slices instead (the page stays responsive and the boot screen keeps animating).
 */
import type { AtlasData, BakedSprite } from '@/core/art';
import { bakeAtlas } from '@/art/kit/atlas';
import { palette } from '@/art/palette';
import { bakeItems, loadSources, mergeBaked, type BakedItem, type ErrorRecord, type Loader } from './bake-core';

export interface LiveBakeOpts {
  /** 0..1 overall progress. */
  onProgress?: (f: number) => void;
  log?: (...a: unknown[]) => void;
  /** Worker count; 0 = main thread only. Default: min(4, cores - 1). */
  workers?: number;
}

export interface LiveBakeResult { atlas: AtlasData; via: 'worker' | 'main'; errors: ErrorRecord[] }

export function defaultWorkerCount(): number {
  if (typeof Worker === 'undefined') return 0;
  const cores = (globalThis.navigator as Navigator | undefined)?.hardwareConcurrency || 2;
  return Math.max(1, Math.min(4, cores - 1));
}

function bakeInWorkers(n: number, onProgress?: (f: number) => void): Promise<{ parts: BakedItem[][]; errors: ErrorRecord[] }> {
  return new Promise((resolve, reject) => {
    const workers: Worker[] = [];
    const done: number[] = new Array(n).fill(0), totals: number[] = new Array(n).fill(1);
    const parts: BakedItem[][] = new Array(n);
    const errors: ErrorRecord[] = [];
    let finished = 0, failed = false;
    const stop = () => { for (const w of workers) w.terminate(); };
    const fail = (why: string) => { if (failed) return; failed = true; stop(); reject(new Error(why)); };
    for (let k = 0; k < n; k++) {
      let w: Worker;
      try {
        w = new Worker(new URL('./bake.worker.ts', import.meta.url), { type: 'module', name: `atlas-bake-${k}` });
      } catch (e) { fail(`worker: ${(e as Error).message}`); return; }
      workers.push(w);
      w.onerror = (e) => { e.preventDefault?.(); fail(`worker ${k}: ${e.message || 'load error'}`); };
      w.onmessageerror = () => fail(`worker ${k}: message error`);
      w.onmessage = (e: MessageEvent<{ type: string; done?: number; total?: number; items?: BakedItem[]; errors?: ErrorRecord[]; message?: string }>) => {
        const m = e.data;
        if (m.type === 'progress') {
          done[k] = m.done ?? 0; totals[k] = Math.max(1, m.total ?? 1);
          onProgress?.(done.reduce((a, b) => a + b, 0) / totals.reduce((a, b) => a + b, 0));
        } else if (m.type === 'done') {
          parts[k] = m.items ?? [];
          errors.push(...(m.errors ?? []));
          w.terminate();
          if (++finished === n && !failed) resolve({ parts, errors });
        } else if (m.type === 'fatal') fail(`worker ${k}: ${m.message}`);
      };
      w.postMessage({ shard: [k, n] });
    }
  });
}

/** Bake every art module behind `loaders` and pack one atlas. Never throws for bad art (errors are returned). */
export async function liveBake(loaders: Record<string, Loader>, o: LiveBakeOpts = {}): Promise<LiveBakeResult> {
  const log = o.log ?? (() => {});
  const n = o.workers ?? defaultWorkerCount();
  let baked: BakedSprite[] | null = null;
  let errors: ErrorRecord[] = [];
  let via: LiveBakeResult['via'] = 'main';
  if (n > 0) {
    try {
      const r = await bakeInWorkers(n, (f) => o.onProgress?.(f * 0.95));
      baked = mergeBaked(r.parts);
      errors = r.errors;
      via = 'worker';
    } catch (e) {
      log(`worker bake failed, baking on the main thread: ${(e as Error).message}`);
    }
  }
  if (!baked) {
    errors = [];
    o.onProgress?.(0.02);
    const items = await loadSources(loaders, errors);
    o.onProgress?.(0.1);
    baked = mergeBaked([await bakeItems(items, { onProgress: (d, t) => o.onProgress?.(0.1 + 0.85 * (d / Math.max(1, t))) }, errors)]);
  }
  const atlas = bakeAtlas(baked, palette, { onWarn: (m) => log(m) });
  o.onProgress?.(1);
  return { atlas, via, errors };
}
