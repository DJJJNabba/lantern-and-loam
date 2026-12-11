/** Cosmetic festival dressing drawn in world space on every client: hanging strings (bunting, lanterns, garlands). */
import type { Game } from '@/core/game';
import type { FestString } from './store';

const PENNANT_CYCLE: Record<string, number[]> = {
  bunting: [0, 1, 2, 3, 4], leaves: [2], blossom: [3, 4], lanterns: [0], hooded: [5],
};

export function drawStrings(game: Game, strings: readonly FestString[], mapId: string): void {
  const r = game.renderer;
  if (!r) return;
  const b = game.camera?.bounds;
  const t = game.now;
  const night = (() => { try { return game.clock.minutes >= 19 * 60 || game.clock.minutes < 6 * 60; } catch { return false; } })();
  let lights = 0;
  for (const s of strings) {
    if (s.map !== mapId) continue;
    if (b && (Math.max(s.x0, s.x1) < b.x - 16 || Math.min(s.x0, s.x1) > b.x + b.w + 16 || Math.max(s.y0, s.y1) < b.y - 16 || Math.min(s.y0, s.y1) - s.h > b.y + b.h + 16)) continue;
    const dx = s.x1 - s.x0, dy = s.y1 - s.y0;
    const len = Math.hypot(dx, dy);
    const n = Math.max(2, Math.round(len / 8));
    const sway = Math.sin(t * 1.3 + s.x0 * 0.05) * 1.2;
    const pt = (k: number): [number, number] => {
      const sag = s.sag * 4 * k * (1 - k) + sway * 4 * k * (1 - k);
      return [s.x0 + dx * k, s.y0 + dy * k - s.h + sag];
    };
    // Cord.
    let [px, py] = pt(0);
    for (let i = 1; i <= n; i++) {
      const [x, y] = pt(i / n);
      const sl = Math.hypot(x - px, y - py);
      r.sprite({ sprite: 'fx.fest.cord', x: px, y: py, layer: 'overhead', scaleX: sl + 0.5, rot: Math.atan2(y - py, x - px), shadow: 'none' });
      px = x; py = y;
    }
    // Hanging pieces.
    const lantern = s.style === 'lanterns' || s.style === 'hooded' || s.style === 'blossom';
    const step = lantern ? 18 : 9;
    const count = Math.max(1, Math.floor(len / step));
    const cyc = PENNANT_CYCLE[s.style] ?? [0];
    for (let i = 1; i < count; i++) {
      const k = i / count;
      const [x, y] = pt(k);
      const wob = Math.sin(t * 2.1 + i * 1.7 + s.x0) * 0.08;
      if (lantern) {
        const frame = s.style === 'hooded' ? 2 : s.style === 'blossom' ? 1 : 0;
        r.sprite({ sprite: 'fx.fest.lantern', frame, x, y, layer: 'overhead', rot: wob, shadow: 'none' });
        if (night && lights < 12 && i % 2 === 1) {
          lights++;
          const col: [number, number, number] = s.style === 'hooded' ? [0.42, 0.5, 1] : s.style === 'blossom' ? [1, 0.68, 0.74] : [1, 0.66, 0.32];
          r.light({ x, y: y + 4, radius: s.style === 'hooded' ? 18 : 26, color: col, intensity: s.style === 'hooded' ? 0.5 : 0.8, flicker: 0.2 });
        }
      } else if (s.style === 'leaves') {
        r.sprite({ sprite: 'fx.fest.leaf', frame: i % 2, x, y, layer: 'overhead', rot: wob * 2, shadow: 'none' });
      } else {
        r.sprite({ sprite: 'fx.fest.pennant', frame: cyc[i % cyc.length]!, x, y, layer: 'overhead', rot: wob, shadow: 'none' });
      }
    }
  }
}
