/**
 * IndexedDB cache of the last live-baked atlas, keyed by the art hash (dev) or build id (prod fallback). One entry
 * only: a new bake replaces the old one. Every call fails soft (private mode, blocked storage, no IndexedDB -> null).
 */
import type { AtlasData, IndexedImage } from '@/core/art';
import { fromManifest, toManifest, type AtlasManifest } from './atlas-format';

const DB = 'lantern-loam-atlas', STORE = 'atlas', SLOT = 'current';

interface Entry { key: string; manifest: AtlasManifest; pages: IndexedImage[] }

function open(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      const idb = (globalThis as { indexedDB?: IDBFactory }).indexedDB;
      if (!idb) return resolve(null);
      const req = idb.open(DB, 1);
      req.onupgradeneeded = () => { req.result.createObjectStore(STORE); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch { resolve(null); }
  });
}

/** The cached atlas for `key`, or null. */
export async function cacheGet(key: string): Promise<AtlasData | null> {
  const db = await open();
  if (!db) return null;
  try {
    const entry = await new Promise<Entry | undefined>((resolve, reject) => {
      const req = db.transaction(STORE, 'readonly').objectStore(STORE).get(SLOT);
      req.onsuccess = () => resolve(req.result as Entry | undefined);
      req.onerror = () => reject(req.error);
    });
    if (!entry || entry.key !== key) return null;
    return fromManifest(entry.manifest, entry.pages);
  } catch { return null; } finally { db.close(); }
}

/** Store `atlas` under `key` (replacing any previous entry). Resolves true on success. */
export async function cachePut(key: string, atlas: AtlasData, modules: readonly string[] = []): Promise<boolean> {
  const db = await open();
  if (!db) return false;
  try {
    const entry: Entry = { key, manifest: toManifest(atlas, { hash: key, modules }), pages: atlas.pages.map((p) => ({ w: p.w, h: p.h, idx: p.idx, ...(p.alpha ? { alpha: p.alpha } : {}) })) };
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(entry, SLOT);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    return true;
  } catch { return false; } finally { db.close(); }
}

/** Remove the cached atlas (debug: `?atlas=nocache` also skips reading it). */
export async function cacheClear(): Promise<void> {
  const db = await open();
  if (!db) return;
  try {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(SLOT);
      tx.oncomplete = () => resolve(); tx.onerror = () => resolve(); tx.onabort = () => resolve();
    });
  } finally { db.close(); }
}
