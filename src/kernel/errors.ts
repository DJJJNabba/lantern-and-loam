/**
 * Kernel error log. Module load failures and runtime errors in hooks are collected here (deduplicated), mirrored to
 * `window.__errors` in the browser, and shown by the dev overlay (see overlay.ts). Never throws.
 */
export interface KernelError {
  /** Module path or hook id, e.g. '/src/systems/farming/index.ts' or 'system:farming.update'. */
  path: string;
  message: string;
  /** How many times this (path, message) happened. */
  count: number;
  /** 'load' = module failed to load/initialise; 'runtime' = a hook or handler threw later. */
  kind: 'load' | 'runtime';
}

type Listener = (e: KernelError) => void;

export class ErrorLog {
  readonly list: KernelError[] = [];
  private readonly listeners = new Set<Listener>();
  private readonly byKey = new Map<string, KernelError>();

  constructor(private readonly mirror: KernelError[] | null = null, private readonly quiet = false) {}

  report(path: string, err: unknown, kind: KernelError['kind'] = 'runtime'): KernelError {
    const message = errorMessage(err);
    const key = `${path}\u0000${message}`;
    let e = this.byKey.get(key);
    if (e) { e.count++; return e; }
    e = { path, message, count: 1, kind };
    this.byKey.set(key, e);
    this.list.push(e);
    this.mirror?.push(e);
    if (!this.quiet) console.error(`[kernel] ${kind} error in ${path}: ${message}`, err instanceof Error ? err : '');
    for (const l of this.listeners) { try { l(e); } catch { /* ignore */ } }
    return e;
  }

  onReport(fn: Listener): () => void { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  clear(): void { this.list.length = 0; this.byKey.clear(); if (this.mirror) this.mirror.length = 0; }
}

export function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message || err.name;
  if (typeof err === 'string') return err;
  try { return JSON.stringify(err); } catch { return String(err); }
}
