/** Local device settings (never replicated), persisted as one JSON blob in localStorage. Safe in Node (memory only). */
import type { ISettings } from '@/core/services';
import type { Json, Unsub } from '@/core/types';
import { clone } from './state/json';

export interface KeyValueStorage { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem?(k: string): void }

export const SETTINGS_KEY = 'lantern-loam.settings';

/** localStorage if usable (it can throw in private mode / sandboxed iframes), else null. */
export function browserStorage(): KeyValueStorage | null {
  try {
    const ls = (globalThis as { localStorage?: KeyValueStorage }).localStorage;
    if (!ls) return null;
    const k = '__ll_probe__';
    ls.setItem(k, '1'); ls.removeItem?.(k);
    return ls;
  } catch { return null; }
}

export class Settings implements ISettings {
  private data: Record<string, Json> = {};
  private readonly fns = new Set<(key: string) => void>();

  constructor(private readonly storage: KeyValueStorage | null = browserStorage(), private readonly key = SETTINGS_KEY) {
    try {
      const raw = storage?.getItem(key);
      if (raw) { const v = JSON.parse(raw); if (v && typeof v === 'object' && !Array.isArray(v)) this.data = v; }
    } catch { /* corrupt settings: start fresh */ }
  }

  get<T = Json>(key: string, fallback: T): T {
    return key in this.data ? (clone(this.data[key]) as T) : fallback;
  }

  set(key: string, value: Json): void {
    if (value === undefined || value === null) delete this.data[key];
    else this.data[key] = clone(value);
    try { this.storage?.setItem(this.key, JSON.stringify(this.data)); } catch { /* quota / private mode */ }
    for (const fn of [...this.fns]) { try { fn(key); } catch (e) { console.error('[settings] listener failed', e); } }
  }

  onChange(fn: (key: string) => void): Unsub { this.fns.add(fn); return () => this.fns.delete(fn); }

  /** All keys (diagnostics). */
  keys(): string[] { return Object.keys(this.data); }
}
