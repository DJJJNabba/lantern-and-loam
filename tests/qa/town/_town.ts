/**
 * Shared helpers for the qa-town audits (owner: qa-town). Reuses the integration harness (real content, real
 * systems) and adds map walking, cast.md parsing and report writing.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Game } from '@/core/game';
import type { IMap, Spot, Warp, WorldObject } from '@/core/world';
import { TILE, type TilePos } from '@/core/types';
import { createIntegrationGame, type Harness } from '../../integration/_harness';

export const ROOT = join(__dirname, '..', '..', '..');
export const OUT = join(ROOT, '.scratch', 'qa-town');
export const LONG = !!process.env.QA_LONG;

export function writeOut(name: string, data: unknown): string {
  const p = join(OUT, name);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, typeof data === 'string' ? data : JSON.stringify(data, null, 1));
  return p;
}

let shared: Promise<Harness> | null = null;
/** One harness per test file (vitest isolates files). */
export function harness(seed = 3): Promise<Harness> {
  shared ??= createIntegrationGame({ seed });
  return shared;
}

export const isRealMap = (id: string): boolean => !id.startsWith('dev.') && !id.startsWith('dev_') && id !== 'offstage';
export function realMaps(g: Game): string[] {
  return g.content.maps.all().filter((d) => isRealMap(d.id) && !d.template).map((d) => d.id).sort();
}
export const outdoor = (g: Game, id: string): boolean => !id.startsWith('int.');

export const inArea = (w: Warp, tx: number, ty: number): boolean =>
  tx >= w.area.x && tx < w.area.x + w.area.w && ty >= w.area.y && ty < w.area.y + w.area.h;
export const warpLabel = (w: Warp): string => `${w.kind}@${w.area.x},${w.area.y}→${w.to.map}${w.to.spot ? '/' + w.to.spot : w.to.tx !== undefined ? `/${w.to.tx},${w.to.ty}` : ''}`;
export function landing(m: IMap, w: Warp): TilePos | null {
  if (w.to.spot) { const s = m.spot(w.to.spot); return s ? { tx: s.tx, ty: s.ty } : null; }
  if (w.to.tx !== undefined && w.to.ty !== undefined) return { tx: w.to.tx, ty: w.to.ty };
  return null;
}
export const chebyshev = (a: TilePos, b: TilePos): number => Math.max(Math.abs(a.tx - b.tx), Math.abs(a.ty - b.ty));
export function distToArea(w: Warp, p: TilePos): number {
  const dx = Math.max(w.area.x - p.tx, 0, p.tx - (w.area.x + w.area.w - 1));
  const dy = Math.max(w.area.y - p.ty, 0, p.ty - (w.area.y + w.area.h - 1));
  return Math.max(dx, dy);
}

/** What a solid tile holds: seat/bed object, other object, or terrain. null = walkable. */
export function solidKind(g: Game, m: IMap, tx: number, ty: number): 'seat' | 'bed' | 'object' | 'terrain' | null {
  if (!m.isSolid(tx, ty)) return null;
  const o = m.objectAt(tx, ty);
  if (!o) return 'terrain';
  const d = g.world.objectDef(o.type);
  if (d.behavior === 'seat' || (d.tags ?? []).includes('seat')) return 'seat';
  if (d.behavior === 'bed') return 'bed';
  return 'object';
}

/**
 * Flood fill over free tiles from some starts. Same-map warps are followed (pockets): a warp with `requires`
 * records its flag on every tile first reached through it. Returns tile index -> flags needed ('' = none).
 */
export function flood(m: IMap, starts: TilePos[], followWarps = true): Map<number, string> {
  const W = m.width;
  const out = new Map<number, string>();
  const q: [number, string][] = [];
  const push = (x: number, y: number, flag: string): void => {
    if (!m.inBounds(x, y) || !m.isFree(x, y)) return;
    const k = y * W + x;
    const prev = out.get(k);
    if (prev !== undefined && (prev === '' || prev.length <= flag.length)) return;
    out.set(k, flag); q.push([k, flag]);
  };
  for (const s of starts) {
    if (m.isFree(s.tx, s.ty)) push(s.tx, s.ty, '');
    else for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]] as const) push(s.tx + dx, s.ty + dy, '');
  }
  const local = followWarps ? m.warps.filter((w) => w.to.map === m.id) : [];
  while (q.length) {
    const [k, flag] = q.pop()!;
    if (out.get(k) !== flag) continue;
    const x = k % W, y = (k / W) | 0;
    push(x + 1, y, flag); push(x - 1, y, flag); push(x, y + 1, flag); push(x, y - 1, flag);
    for (const w of local) {
      if (!inArea(w, x, y)) continue;
      const t = landing(m, w);
      if (!t) continue;
      const f = w.requires ? [flag, w.requires].filter(Boolean).join('+') : flag;
      push(t.tx, t.ty, f);
      for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]] as const) push(t.tx + dx, t.ty + dy, f);
    }
  }
  return out;
}

/** Is a spot reached by a flood (its tile, or an orthogonal neighbour when the tile is solid)? Returns its flags. */
export function spotReached(m: IMap, reach: Map<number, string>, s: TilePos): string | undefined {
  const W = m.width;
  const here = reach.get(s.ty * W + s.tx);
  if (here !== undefined) return here;
  let best: string | undefined;
  for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]] as const) {
    const x = s.tx + dx, y = s.ty + dy;
    if (!m.inBounds(x, y)) continue;
    const f = reach.get(y * W + x);
    if (f !== undefined && (best === undefined || f.length < best.length)) best = f;
  }
  return best;
}

/** Arrival spots on a map: from.*, entry, start, door.* (landing tiles of interiors' exits). */
export function arrivalSpots(m: IMap): Spot[] {
  return m.spots.filter((s) => s.name.startsWith('from.') || s.name === 'entry' || s.name === 'start' || s.name.startsWith('door.'));
}

/** cast.md Appendix B: map -> spot -> used by. */
export function requiredSpots(): Map<string, Map<string, string>> {
  const out = new Map<string, Map<string, string>>();
  const text = readFileSync(join(ROOT, 'docs', 'design', 'cast.md'), 'utf8');
  const start = text.indexOf('# Appendix B');
  let map: string | null = null;
  for (const line of text.slice(start).split('\n')) {
    const h = /^###\s+`([^`]+)`/.exec(line);
    if (h) { map = h[1]!; out.set(map, new Map()); continue; }
    const row = /^\|\s*`([^`]+)`\s*\|[^|]*\|\s*([^|]*)\|/.exec(line);
    if (row && map) out.get(map)!.set(row[1]!, row[2]!.trim());
  }
  return out;
}

export function footprint(g: Game, o: WorldObject): TilePos[] {
  const d = g.world.objectDef(o.type);
  const [w, h] = d.size ?? [1, 1];
  const out: TilePos[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out.push({ tx: o.tx + x, ty: o.ty + y });
  return out;
}

export const hhmm = (m: number): string => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.round(m % 60)).padStart(2, '0')}`;
export const px2tile = (x: number): number => Math.floor(x / TILE);

/** Markdown table helper. */
export function mdTable(head: string[], rows: (string | number)[][]): string {
  const esc = (v: string | number): string => String(v).replace(/\|/g, '\\|').replace(/\n/g, ' ');
  return [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.map(esc).join(' | ')} |`)].join('\n');
}
