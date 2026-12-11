/**
 * Footprints in snow and wet sand (cosmetic, local, every client): every avatar on the viewed map leaves a pair of
 * small dents every ~9 px walked; they fade over a few seconds. A fixed ring buffer, drawn through a world draw hook
 * with the shared white texel (no allocation per frame, no sprite needed).
 */
import type { Game } from '@/core/game';
import type { IRenderer } from '@/core/render';
import { TILE, type Dir } from '@/core/types';
import type { Entity, IMap } from '@/core/world';
import { whiteTexel } from './marker';

const MAX = 64;
const LIFE = 5;
const STRIDE = 9;

interface Print { map: string; x: number; y: number; t: number; side: number; dir: Dir; snow: boolean; used: boolean }

export class Footprints {
  private readonly prints: Print[] = Array.from({ length: MAX }, () => ({ map: '', x: 0, y: 0, t: 0, side: 0, dir: 'down' as Dir, snow: true, used: false }));
  private next = 0;
  private readonly walked = new WeakMap<Entity, { x: number; y: number; d: number; side: number }>();
  time = 0;

  constructor(private readonly game: Game) {}

  /** Which surface takes prints at the feet: 'snow', 'sand' (wet: rain or next to water) or null. */
  surface(map: IMap, x: number, y: number): 'snow' | 'sand' | null {
    const tx = Math.floor(x / TILE), ty = Math.floor((y - 1) / TILE);
    let fs: string | undefined, id = '';
    try { const d = map.terrainDef?.(tx, ty); fs = d?.footstep; id = d?.id ?? map.terrainAt(tx, ty); } catch { return null; }
    if (fs === 'snow' || id.includes('snow')) return 'snow';
    if (fs !== 'sand' && !id.includes('sand')) return null;
    if (id.includes('wet')) return 'sand';
    let rain = false;
    try { const w = (this.game as Partial<Game>).clock?.weather; rain = w === 'rain' || w === 'storm'; } catch { rain = false; }
    if (rain) return 'sand';
    try {
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && map.isWater(tx + dx, ty + dy)) return 'sand';
    } catch { /* bounds */ }
    return null;
  }

  /** Track an avatar (call from its animate). */
  track(e: Entity, map: IMap | null): void {
    let w = this.walked.get(e);
    if (!w) { w = { x: e.x, y: e.y, d: 0, side: 0 }; this.walked.set(e, w); }
    const step = Math.hypot(e.x - w.x, e.y - w.y);
    w.x = e.x; w.y = e.y;
    if (step > 24) { w.d = 0; return; } // teleport
    w.d += step;
    if (w.d < STRIDE || !map) return;
    w.d = 0;
    const s = this.surface(map, e.x, e.y);
    if (!s) return;
    w.side ^= 1;
    const p = this.prints[this.next];
    this.next = (this.next + 1) % MAX;
    const horiz = e.facing === 'left' || e.facing === 'right';
    const off = w.side ? 2 : -2;
    p.map = map.id; p.x = e.x + (horiz ? 0 : off); p.y = e.y - 1 + (horiz ? off * 0.5 : 0); p.t = this.time;
    p.side = w.side; p.dir = e.facing; p.snow = s === 'snow'; p.used = true;
  }

  draw(map: IMap, r: IRenderer): void {
    const f = whiteTexel((this.game as Partial<Game>).sprites);
    if (!f) return;
    for (const p of this.prints) {
      if (!p.used || p.map !== map.id) continue;
      const age = this.time - p.t;
      if (age > LIFE) { p.used = false; continue; }
      const a = (1 - age / LIFE) * (p.snow ? 0.5 : 0.38);
      const tint = p.snow ? SNOW : SAND;
      const horiz = p.dir === 'left' || p.dir === 'right';
      r.sprite({ sprite: f, x: Math.round(p.x) - (horiz ? 1 : 1), y: Math.round(p.y) - 1, scaleX: horiz ? 3 : 2, scaleY: horiz ? 2 : 3, layer: 'detail', alpha: a, tint, lit: true });
    }
  }
}

const SNOW = [0.55, 0.62, 0.78] as const;
const SAND = [0.42, 0.33, 0.24] as const;
