/**
 * Owner hints for failing files (owner: release). Reads the file's header comment for "owner: <name>" (the project
 * convention), else guesses from the path. Hints, not truth: the orchestrator's assignment table wins.
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const cache = new Map<string, string>();

export function ownerHint(root: string, file: string): string {
  const rel = file.replace(/\\/g, '/').replace(/^.*?\/(src|tools|server|dev|tests|docs)\//, '$1/');
  const hit = cache.get(rel);
  if (hit) return hit;
  let owner = '';
  const abs = resolve(root, rel);
  if (existsSync(abs) && /\.(ts|md)$/.test(abs)) {
    try {
      const head = readFileSync(abs, 'utf8').slice(0, 1500);
      const m = /\b[Oo]wner(?:s)?\s*[:=]\s*`?([a-z][\w-]*(?:\s*(?:,|\/|\+)\s*[a-z][\w-]*)*)/.exec(head) ?? /\(owner:?\s*([a-z][\w-]*)/i.exec(head);
      if (m) owner = m[1].replace(/\s+/g, '');
    } catch { /* unreadable */ }
  }
  if (!owner) owner = guess(rel);
  cache.set(rel, owner);
  return owner;
}

function guess(rel: string): string {
  const p = rel.split('/');
  if (p[0] === 'src' && p[1] === 'systems') return p[2] ?? 'systems';
  if (p[0] === 'src' && p[1] === 'engine') return p[2] ?? 'engine';
  if (p[0] === 'src' && p[1] === 'art') return p[2] === 'items' ? `art-items-${p[3] ?? ''}` : `art-${p[2] ?? ''}`;
  if (p[0] === 'src' && p[1] === 'content') {
    const reg = p[2] ?? '';
    if (reg === 'maps') return /^int_/.test(p[3] ?? '') ? 'map-interiors' : /^dev_/.test(p[3] ?? '') ? 'map (dev)' : 'map-*';
    if (reg === 'dialogue') return 'dialogue-*';
    return `content/${reg}`;
  }
  if (p[0] === 'src' && p[1] === 'kernel') return 'kernel';
  if (p[0] === 'src' && p[1] === 'net') return 'net';
  if (p[0] === 'src' && p[1] === 'core') return 'orchestrator';
  if (p[0] === 'tests' && p[1] === 'qa') return `qa-${p[2] ?? ''}`;
  if (p[0] === 'tests') return p[1] === 'integration' ? 'glue' : `tests/${p[1] ?? ''}`;
  if (p[0] === 'tools' && (p[1] === 'check' || p[1] === 'smoke' || p[1] === 'release' || p[1] === 'check.ts')) return 'release';
  if (p[0] === 'tools') return 'devtools/orchestrator';
  if (p[0] === 'server') return 'net';
  if (p[0] === 'dev') return p[1] ?? 'dev';
  return '?';
}
