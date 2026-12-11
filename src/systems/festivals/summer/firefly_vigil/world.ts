/**
 * Firefly Vigil cosmetics (every client, local only): a darker, bluer night while the lanterns are hooded, hundreds of
 * fireflies blinking around the view, and the wish lanterns people release rising from the bridge. Wish lanterns come
 * from the replicated festival data (`ctx.data.lanterns`), so every player sees everyone's.
 */
import type { Game } from '@/core/game';
import type { AtmosphereState } from '@/core/render';
import { atmosphere } from '@/engine/atmosphere';

interface Fly { x: number; y: number; ph: number; sp: number }
interface Local { flies: Fly[]; overridden: boolean; seen: Map<string, number> }
const locals = new WeakMap<Game, Local>();
const VIGIL: Partial<AtmosphereState> = { ambient: [0.2, 0.22, 0.46], windowGlow: 0.35, vignette: 0.4, saturation: 0.82 };

function local(game: Game): Local {
  let l = locals.get(game);
  if (!l) locals.set(game, (l = { flies: [], overridden: false, seen: new Map() }));
  return l;
}

export interface WishLantern { id: string; x: number; y: number; by: string }

export function updateVigil(game: Game, dt: number): void {
  const l = local(game);
  // The hooded night (yield to cutscenes, which own the override while they play).
  let playing = false;
  try { playing = game.systems.has('cutscenes') && game.systems.get('cutscenes').playing; } catch { playing = false; }
  if (!playing) { try { atmosphere.override(VIGIL); l.overridden = true; } catch { /* no atmosphere */ } }
  const b = game.camera?.bounds;
  if (!b) return;
  const want = game.ui?.touch ? 50 : 90;
  while (l.flies.length < want) l.flies.push({ x: b.x + Math.random() * b.w, y: b.y + Math.random() * b.h, ph: Math.random() * 20, sp: 0.4 + Math.random() * 0.8 });
  for (const f of l.flies) {
    f.x += Math.sin(game.now * f.sp + f.ph) * 6 * dt;
    f.y += Math.cos(game.now * f.sp * 0.7 + f.ph) * 4 * dt;
    if (f.x < b.x - 20 || f.x > b.x + b.w + 20 || f.y < b.y - 20 || f.y > b.y + b.h + 20) { f.x = b.x + Math.random() * b.w; f.y = b.y + Math.random() * b.h; }
  }
}

export function resetVigil(game: Game): void {
  const l = locals.get(game);
  if (!l) return;
  if (l.overridden) { try { atmosphere.override(null); } catch { /* */ } }
  l.overridden = false;
  l.flies.length = 0;
}

export function drawVigil(game: Game, lanterns: readonly WishLantern[]): void {
  const r = game.renderer;
  const l = locals.get(game);
  if (!r || !l) return;
  const t = game.now;
  let lights = 0;
  for (const f of l.flies) {
    const blink = Math.max(0, Math.sin(t * 1.7 * f.sp + f.ph) * 1.6 - 0.6);
    if (blink <= 0.05) continue;
    r.sprite({ sprite: 'fx.firefly', x: f.x, y: f.y, layer: 'overhead', alpha: Math.min(1, blink), lit: false, shadow: 'none' });
    if (blink > 0.7 && lights < 6) { lights++; r.light({ x: f.x, y: f.y, radius: 14, color: [0.8, 1, 0.45], intensity: 0.35 }); }
  }
  // Wish lanterns rise slowly, sway, fade near the top of the sky.
  for (const w of lanterns) {
    let s = l.seen.get(w.id);
    if (s === undefined) { s = t; l.seen.set(w.id, s); }
    const a = t - s;
    if (a > 40) continue;
    const y = w.y - 10 - a * 9, x = w.x + Math.sin(a * 0.6 + w.x) * 6 + a * 1.5;
    const al = Math.min(1, a * 2) * Math.min(1, (40 - a) / 8);
    r.sprite({ sprite: 'fx.fest.wish_lantern', frame: 1, x, y, layer: 'overhead', alpha: al, lit: false, shadow: 'none' });
    if (lights < 10) { lights++; r.light({ x, y: y - 6, radius: 30, color: [1, 0.66, 0.32], intensity: 0.8 * al, flicker: 0.3 }); }
  }
}
