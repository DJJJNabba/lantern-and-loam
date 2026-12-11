/**
 * Load the prebaked atlas written by tools/bake-atlas.ts (public/atlas/ -> served at <base>atlas/). Browser only.
 */
import type { AtlasData } from '@/core/art';
import { ATLAS_FORMAT, decodePage, fromManifest, streamInflate, type AtlasManifest } from './atlas-format';

export const ATLAS_DIR = 'atlas/';

function baseUrl(): string {
  const b = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
  return b.endsWith('/') ? b : b + '/';
}

/** The manifest, or null when absent / unreadable / another format. */
export async function fetchManifest(): Promise<AtlasManifest | null> {
  try {
    const res = await fetch(`${baseUrl()}${ATLAS_DIR}manifest.json`, { cache: 'no-cache' });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') ?? '';
    if (ct.includes('text/html')) return null; // SPA fallbacks answer 200 with index.html
    const m = (await res.json()) as AtlasManifest;
    return m && m.format === ATLAS_FORMAT && Array.isArray(m.pages) && Array.isArray(m.sprites) ? m : null;
  } catch {
    return null;
  }
}

/** Start downloading every page of the manifest (raw bytes, in parallel). */
export function fetchPages(m: AtlasManifest): Promise<Uint8Array>[] {
  return m.pages.map(async (p) => {
    // page files carry the art hash in their name, so the HTTP cache may keep them forever
    const res = await fetch(`${baseUrl()}${ATLAS_DIR}${p.file}`);
    if (!res.ok) throw new Error(`atlas page ${p.file}: HTTP ${res.status}`);
    return new Uint8Array(await res.arrayBuffer());
  });
}

/**
 * Inflate every page (downloading them unless `bytes` were prefetched with fetchPages) and rebuild the AtlasData.
 * Throws on any failure.
 */
export async function loadPrebaked(m: AtlasManifest, onProgress?: (f: number) => void, bytes?: Promise<Uint8Array>[]): Promise<AtlasData> {
  const inflate = streamInflate();
  if (!inflate) throw new Error('DecompressionStream unavailable');
  const raw = bytes && bytes.length === m.pages.length ? bytes : fetchPages(m);
  let done = 0;
  const pages = await Promise.all(m.pages.map(async (p, i) => {
    const img = await decodePage(await raw[i], inflate);
    if (img.w !== p.w || img.h !== p.h) throw new Error(`atlas page ${p.file}: size mismatch`);
    onProgress?.(++done / m.pages.length);
    return img;
  }));
  return fromManifest(m, pages);
}

/** Do two sorted module lists match? (the production staleness check) */
export function sameModules(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((p, i) => p === b[i]);
}
