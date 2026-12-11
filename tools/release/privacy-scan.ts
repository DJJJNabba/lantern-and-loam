/**
 * Privacy scan of a built game (owner: release): lists every absolute URL and every network API in the shipped files.
 *
 *   npx tsx tools/release/privacy-scan.ts [dist]        (default dist/)
 *
 * Prints URLs grouped by host with the files they appear in, and counts of fetch( / XMLHttpRequest / WebSocket /
 * sendBeacon / EventSource per file. Source maps are skipped (not loaded by browsers). A URL appearing in the bundle
 * is not a request: the smoke test (tools/smoke) is what proves no request leaves the origin. Exit code is always 0.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

export interface PrivacyReport { urls: Record<string, string[]>; apis: Record<string, Record<string, number>> }

const API = /\bfetch\(|XMLHttpRequest|\bWebSocket\b|sendBeacon|EventSource/g;
const URL_RE = /\b(?:https?|wss?):\/\/[a-z0-9][a-z0-9.-]*(?::\d+)?/gi;
const IGNORE_HOSTS = /^(?:https?|wss?):\/\/(?:x|localhost|127\.0\.0\.1|www\.w3\.org)(?::\d+)?$/i;

export function privacyScan(dist: string): PrivacyReport {
  const out: PrivacyReport = { urls: {}, apis: {} };
  const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
  for (const f of walk(dist)) {
    if (!/\.(js|html|json|webmanifest|css)$/.test(f) || f.endsWith('.map') || /[\\/]atlas[\\/]/.test(f)) continue;
    const rel = relative(dist, f).replace(/\\/g, '/');
    const text = readFileSync(f, 'utf8');
    for (const m of text.matchAll(URL_RE)) {
      const host = m[0].toLowerCase();
      if (IGNORE_HOSTS.test(host)) continue;
      const list = out.urls[host] ?? (out.urls[host] = []);
      if (!list.includes(rel)) list.push(rel);
    }
    for (const m of text.matchAll(API)) {
      const k = m[0].replace('(', '');
      (out.apis[rel] ??= {})[k] = (out.apis[rel][k] ?? 0) + 1;
    }
  }
  return out;
}

const isMain = process.argv[1] && /privacy-scan\.ts$/.test(process.argv[1].replace(/\\/g, '/'));
if (isMain) {
  const dist = process.argv.slice(2).find((a) => !a.startsWith('-')) ?? 'dist';
  const r = privacyScan(dist);
  const hosts = Object.keys(r.urls).sort();
  console.log(`privacy-scan ${dist}: ${hosts.length} external hosts mentioned in shipped files`);
  for (const h of hosts) console.log(`  ${h}  <- ${r.urls[h].slice(0, 4).join(', ')}${r.urls[h].length > 4 ? ` (+${r.urls[h].length - 4})` : ''}`);
  console.log('network APIs by file:');
  for (const [f, a] of Object.entries(r.apis)) console.log(`  ${f}: ${Object.entries(a).map(([k, v]) => `${k} x${v}`).join(', ')}`);
}
