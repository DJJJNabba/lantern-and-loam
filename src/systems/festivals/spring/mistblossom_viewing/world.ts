/**
 * Mistblossom cosmetics (every client, local only): petals drifting across the view everywhere on the venue, thicker
 * during the noon silence, when the HUD also fades away. Nothing here is game state.
 */
import type { Game } from '@/core/game';

interface P { x: number; y: number; vx: number; vy: number; ph: number; f: number }
interface Local { ps: P[]; hidHud: boolean; silence: number }
const locals = new WeakMap<Game, Local>();

function local(game: Game): Local {
  let l = locals.get(game);
  if (!l) locals.set(game, (l = { ps: [], hidHud: false, silence: 0 }));
  return l;
}

export function updatePetals(game: Game, dt: number, silent: boolean): void {
  const l = local(game);
  const b = game.camera?.bounds;
  if (!b) return;
  l.silence += ((silent ? 1 : 0) - l.silence) * Math.min(1, dt * 0.8);
  const want = Math.round((40 + 70 * l.silence) * (game.ui?.touch ? 0.6 : 1));
  while (l.ps.length < want) l.ps.push({ x: b.x + Math.random() * b.w, y: b.y - 10 - Math.random() * b.h, vx: 6 + Math.random() * 10, vy: 9 + Math.random() * 10, ph: Math.random() * 6, f: 0 });
  if (l.ps.length > want) l.ps.length = want;
  const t = game.now;
  for (const p of l.ps) {
    p.x += (p.vx + Math.sin(t * 1.4 + p.ph) * 8) * dt;
    p.y += p.vy * dt;
    if (p.y > b.y + b.h + 8 || p.x > b.x + b.w + 20 || p.x < b.x - 30) { p.x = b.x - 20 + Math.random() * (b.w + 20); p.y = b.y - 8; }
  }
  // The silence: the HUD fades and comes back.
  const ui = game.ui;
  if (ui) {
    if (silent && !l.hidHud && ui.hud.visible) { ui.hud.visible = false; l.hidHud = true; }
    if (!silent && l.hidHud) { ui.hud.visible = true; l.hidHud = false; }
  }
}

/** Called when the local player leaves the venue or the festival ends (restores the HUD). */
export function resetPetals(game: Game): void {
  const l = locals.get(game);
  if (!l) return;
  if (l.hidHud && game.ui) game.ui.hud.visible = true;
  l.hidHud = false; l.ps.length = 0;
}

export function drawPetals(game: Game): void {
  const r = game.renderer;
  const l = locals.get(game);
  if (!r || !l) return;
  const t = game.now;
  for (const p of l.ps) {
    r.sprite({ sprite: 'fx.petal', x: p.x, y: p.y, layer: 'overhead', rot: Math.sin(t * 2 + p.ph) * 1.2, shadow: 'none', alpha: 0.9 });
  }
}
