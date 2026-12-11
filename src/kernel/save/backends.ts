/** Key-value backends for save slots: IndexedDB (browser), localStorage (fallback), memory (tests / Node). */
import type { KeyValueStorage } from '../settings';

export interface SaveBackend {
  readonly kind: 'indexeddb' | 'localstorage' | 'memory';
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  delete(key: string): Promise<void>;
  /** Keys starting with `prefix`. */
  keys(prefix: string): Promise<string[]>;
}

export class MemoryBackend implements SaveBackend {
  readonly kind = 'memory' as const;
  readonly data = new Map<string, string>();
  async get(key: string) { return this.data.get(key) ?? null; }
  async set(key: string, value: string) { this.data.set(key, value); }
  async delete(key: string) { this.data.delete(key); }
  async keys(prefix: string) { return [...this.data.keys()].filter((k) => k.startsWith(prefix)); }
}

const LS_PREFIX = 'lantern-loam.save.';

export class LocalStorageBackend implements SaveBackend {
  readonly kind = 'localstorage' as const;
  constructor(private readonly ls: KeyValueStorage & { key(i: number): string | null; readonly length: number }) {}
  async get(key: string) { return this.ls.getItem(LS_PREFIX + key); }
  async set(key: string, value: string) { this.ls.setItem(LS_PREFIX + key, value); }
  async delete(key: string) { this.ls.removeItem?.(LS_PREFIX + key); }
  async keys(prefix: string) {
    const out: string[] = [];
    for (let i = 0; i < this.ls.length; i++) {
      const k = this.ls.key(i);
      if (k && k.startsWith(LS_PREFIX + prefix)) out.push(k.slice(LS_PREFIX.length));
    }
    return out;
  }
}

export class IndexedDbBackend implements SaveBackend {
  readonly kind = 'indexeddb' as const;
  private constructor(private readonly db: IDBDatabase) {}

  static open(name = 'lantern-loam', timeoutMs = 3000): Promise<IndexedDbBackend> {
    return new Promise((resolve, reject) => {
      const idb = (globalThis as { indexedDB?: IDBFactory }).indexedDB;
      if (!idb) { reject(new Error('indexedDB unavailable')); return; }
      const t = setTimeout(() => reject(new Error('indexedDB open timed out')), timeoutMs);
      let req: IDBOpenDBRequest;
      try { req = idb.open(name, 1); } catch (e) { clearTimeout(t); reject(e); return; }
      req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains('kv')) req.result.createObjectStore('kv'); };
      req.onsuccess = () => { clearTimeout(t); resolve(new IndexedDbBackend(req.result)); };
      req.onerror = () => { clearTimeout(t); reject(req.error ?? new Error('indexedDB open failed')); };
      req.onblocked = () => { clearTimeout(t); reject(new Error('indexedDB blocked')); };
    });
  }

  private run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction('kv', mode);
      const req = fn(tx.objectStore('kv'));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error ?? req.error);
      tx.onabort = () => reject(tx.error ?? new Error('transaction aborted'));
    });
  }
  async get(key: string) { const v = await this.run('readonly', (s) => s.get(key)); return typeof v === 'string' ? v : null; }
  async set(key: string, value: string) { await this.run('readwrite', (s) => s.put(value, key)); }
  async delete(key: string) { await this.run('readwrite', (s) => s.delete(key)); }
  async keys(prefix: string) {
    const all = await this.run('readonly', (s) => s.getAllKeys());
    return (all as IDBValidKey[]).map(String).filter((k) => k.startsWith(prefix));
  }
}

/** Best available backend: IndexedDB, else localStorage, else memory. */
export async function defaultBackend(): Promise<SaveBackend> {
  try { return await IndexedDbBackend.open(); } catch { /* fall through */ }
  try {
    const ls = (globalThis as { localStorage?: KeyValueStorage & { key(i: number): string | null; length: number } }).localStorage;
    if (ls) { ls.setItem('__ll_probe__', '1'); ls.removeItem?.('__ll_probe__'); return new LocalStorageBackend(ls); }
  } catch { /* fall through */ }
  return new MemoryBackend();
}
