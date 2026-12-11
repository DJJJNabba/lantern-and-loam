/**
 * Movement feedback helpers of the local controller: brisk paths, bump-and-slide round people, footsteps, facing,
 * zoom bounds, highlight reporting. Pure-ish functions over the game + entity.
 */
import type { Game } from '@/core/game';
import type { TilePos, Vec2 } from '@/core/types';
import type { Entity, IMap, Warp } from '@/core/world';
import { feetTile } from './aim';
import { eventsBetween } from './anim';
import { emitFx, sfx } from './items';
import { bumpAvatar, type PlayerLocal } from './kinds';
import type { Player } from './player';
import type { PlayersService } from './service';

const STEP_BEAT = 0.3;
const MIN_ZOOM = 2;
const MAX_ZOOM = 8;

export function isPath(game: Game, e: Entity): boolean {
  try {
    const m = game.world.map(e.mapId);
    const t = feetTile(e);
    const d = m.terrainDef?.(t.tx, t.ty);
    const id = d?.id ?? m.terrainAt(t.tx, t.ty);
    return id.startsWith('path') || id.startsWith('bridge') || id === 'boardwalk';
  } catch { return false; }
}

/** Walking into someone (NPC, animal): a little squash, then slide round them instead of stopping dead. */
export function bumpAndSlide(game: Game, e: Entity, want: Vec2, step: number): Vec2 | null {
  const w = game.world;
  let other: Entity | null = null;
  try {
    for (const o of w.entitiesNear(e.mapId, e.x + want.x * 8, e.y + want.y * 6, 12)) {
      if (o === e || !o.solid || o.kind === 'drop') continue;
      other = o; break;
    }
  } catch { other = null; }
  if (!other) return null;
  bumpAvatar(e);
  // slide perpendicular, away from the other's centre
  const px = -want.y, py = want.x;
  const side = (other.x - e.x) * px + (other.y - e.y) * py > 0 ? -1 : 1;
  try { return w.move(e, px * side * step * 0.8, py * side * step * 0.8); } catch { return null; }
}

export function footsteps(game: Game, dt: number, map: IMap, e: Entity, L: PlayerLocal): void {
  const prev = L.stepT ?? 0;
  L.stepT = prev + dt;
  const def = L.resolved?.anim?.startsWith('walk') || L.resolved?.anim?.startsWith('carrywalk') ? L.resolved.def : null;
  let beat = false;
  // the walk anim's own clock (its cadence scales with speed): look at everything it played since the last call
  const from = L.stepAt !== undefined && L.stepAt <= e.animTime && e.animTime - L.stepAt < 0.5 ? L.stepAt : e.animTime - dt;
  L.stepAt = e.animTime;
  if (def?.events && Object.values(def.events).includes('step')) beat = eventsBetween(def, from, e.animTime).includes('step');
  else beat = Math.floor(L.stepT / STEP_BEAT) !== Math.floor(prev / STEP_BEAT);
  if (!beat) return;
  const { tx, ty } = feetTile(e);
  let fs: string | undefined;
  try { fs = map.terrainDef?.(tx, ty)?.footstep; } catch { fs = undefined; }
  let tid = ''; try { tid = map.terrainAt(tx, ty); } catch { /* */ } const ssn = (game as Partial<Game>).clock?.season; // per-terrain step variants (audio-wiring)
  if (fs) sfx(game, [/bridge/.test(tid) ? 'step.bridge' : /^(cave_floor|vault_floor)/.test(tid) ? 'step.cave' : tid === 'paddy' ? 'paddy.slosh' : /deep/.test(tid) ? 'step.wade' : fs === 'grass' && ssn === 'winter' ? 'step.snow' : fs === 'grass' && ssn === 'autumn' ? 'step.leaves' : `step.${fs}`, `step.${fs}`], { x: e.x, y: e.y, mapId: map.id, local: true, vary: 0.12, volume: 0.55 });
  if (fs === 'dirt' || fs === 'sand' || fs === 'snow') emitFx(game, fs === 'snow' ? 'snow_puff' : 'dust', e.x, e.y, { count: 2, mapId: map.id, scale: 0.6, local: true });
  else if (fs === 'water') emitFx(game, 'splash', e.x, e.y, { count: 2, mapId: map.id, scale: 0.5, local: true });
}
export function facingOf(v: Vec2, cur: Entity['facing']): Entity['facing'] {
  const ax = Math.abs(v.x), ay = Math.abs(v.y);
  if (ax < 0.01 && ay < 0.01) return cur;
  // hysteresis on diagonals: keep the current axis if it still matches
  if (Math.abs(ax - ay) < 0.2) {
    if ((cur === 'left' && v.x < 0) || (cur === 'right' && v.x > 0) || (cur === 'up' && v.y < 0) || (cur === 'down' && v.y > 0)) return cur;
  }
  return ax > ay ? (v.x > 0 ? 'right' : 'left') : (v.y > 0 ? 'down' : 'up');
}

/** Pinch-zoom bounds around the automatic world scale: one step in, two steps out, within 2..8. */
export function zoomBounds(uiScale?: number): [number, number] {
  const base = typeof uiScale === 'number' && uiScale > 0 ? Math.max(2, Math.min(6, uiScale)) : 3;
  return [Math.max(MIN_ZOOM, base - 1), Math.min(MAX_ZOOM, base + 2)];
}

export function inArea(w: Warp, tx: number, ty: number): boolean {
  return tx >= w.area.x && tx < w.area.x + w.area.w && ty >= w.area.y && ty < w.area.y + w.area.h;
}

export function pinchOf(game: Game): number {
  const v = (game.input as unknown as { pinch?: number }).pinch;
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 1;
}

/** Something on this tile reacts to interact (entity, object behaviour, hand pickup, door). Kept for callers. */
export function isInteractable(svc: PlayersService, map: IMap, t: TilePos, _self: Entity, p: Player): boolean {
  try { return !!svc.prompts.interaction(svc.prompts.query(p, map, t)); } catch { return false; }
}

interface HighlightView { setHighlight?(h: { mapId: string; tx: number; ty: number } | null): void }
/** Tell the world view which tile is aimed at (optional `game.worldview.setHighlight`). */
export function reportHighlight(game: Game, h: { mapId: string; tx: number; ty: number } | null): void {
  const v = (game as unknown as { worldview?: HighlightView }).worldview;
  try { v?.setHighlight?.(h); } catch { /* optional */ }
}
