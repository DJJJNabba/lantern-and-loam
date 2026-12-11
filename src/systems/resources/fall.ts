/**
 * Local tree animations (every client, purely cosmetic): the directional shake when a tree is hit or shaken, and the
 * fall when it is felled - trunk + canopy rotate about the stump away from the player, accelerating, land with a
 * bounce, a thud, a leaf burst and a screen kick, then cross-fade into the felled log frame, which puffs away as the
 * drops land. While a tree shakes its object view is hidden and this module draws it rotated instead.
 */
import type { Game } from '@/core/game';
import type { TreeDef } from '@/core/schema/farm';
import type { SpriteCmd } from '@/core/render';
import { TILE } from '@/core/types';
import type { WorldObject } from '@/core/world';
import { local, objKey, type Fall } from './local';
import { matureStage, treeDefOf, treeFrame, stageOf } from './trees';
import { emit, num, objectBase, reduceMotion, sfx, shake, str } from './util';

export const FALL_T = 0.74;
const LIFE = 2.15;
/**
 * After a hit the tree stays drawn by this module (still, opaque) for a while, so it does not flicker between the
 * worldview's behind-fade and the shake draw while the player keeps swinging at it (qa-feel debt 4).
 */
const WORK_HOLD = 1.4;

const canDraw = (game: Game): boolean => !!game.renderer && !!game.sprites;

export function startShake(game: Game, obj: WorldObject, dir: number, amp: number, dur: number): void {
  if (!canDraw(game) || reduceMotion(game)) return;
  try { if (game.world.current?.id !== obj.mapId) return; } catch { return; }
  local(game).shakes.set(objKey(obj.mapId, obj.uid), { mapId: obj.mapId, uid: obj.uid, t: 0, dur, dir, amp });
}

export function treeHiddenNow(game: Game, obj: WorldObject): boolean {
  return local(game).shakes.has(objKey(obj.mapId, obj.uid));
}

export function startFall(game: Game, obj: WorldObject, td: TreeDef, stage: number, fruit: number, dir: 1 | -1): void {
  if (!canDraw(game)) return;
  try { if (game.world.current?.id !== obj.mapId) return; } catch { return; }
  const { x, y } = objectBase(obj);
  local(game).shakes.delete(objKey(obj.mapId, obj.uid));
  local(game).falls.push({
    mapId: obj.mapId, x, y, sprite: td.sprite ?? `tree.${td.id}`, frame: treeFrame(game, td, stage, fruit),
    log: `tree.${td.id}.log`, dir, t: 0, landed: false, leaves: td.id === 'mistblossom' && game.clock.season === 'spring' ? 'petals' : 'leaves',
    scale: stage >= matureStage(td) ? 1 : 0.8,
  });
}

/** Advance local animations (every frame, every client). */
export function updateTreeFx(game: Game, dt: number): void {
  const l = local(game);
  for (const [k, s] of l.shakes) { s.t += dt; if (s.t >= s.dur + (s.dir ? WORK_HOLD : 0)) l.shakes.delete(k); }
  for (let i = l.falls.length - 1; i >= 0; i--) {
    const f = l.falls[i];
    const before = f.t;
    f.t += dt;
    if (!f.landed && f.t >= FALL_T) { f.landed = true; land(game, f); }
    if (before < 1.75 && f.t >= 1.75) {
      const lx = f.x + f.dir * 16;
      emit(game, 'poof', lx, f.y, { local: true, mapId: f.mapId, count: 8 });
      emit(game, 'sawdust', lx, f.y - 3, { local: true, mapId: f.mapId, count: 6 });
    }
    if (f.t >= LIFE) l.falls.splice(i, 1);
  }
}

function land(game: Game, f: Fall): void {
  const h = game.sprites.frame(f.sprite, f.frame).h * f.scale;
  const cx = f.x + f.dir * h * 0.62;
  const L = { local: true, mapId: f.mapId };
  emit(game, f.leaves, cx, f.y - 2, { ...L, count: 26, spread: Math.PI * 2, speed: 1.4, z: 6 });
  emit(game, 'leaves', f.x + f.dir * h * 0.35, f.y, { ...L, count: 10, z: 4 });
  emit(game, 'dust', cx, f.y, { ...L, count: 14, speed: 1.3 });
  emit(game, 'dust', f.x + f.dir * h * 0.3, f.y + 2, { ...L, count: 8 });
  shake(game, f.mapId, 2.6, 0.24);
  try { game.input?.vibrate?.(35); } catch { /* optional */ }
  sfx(game, 'tree.thud', { x: cx, y: f.y, mapId: f.mapId, local: true, vary: 0.05 });
}

const cmd: SpriteCmd = { sprite: '', x: 0, y: 0 };
function reset(c: SpriteCmd): SpriteCmd {
  c.frame = 0; c.layer = 'sorted'; c.sortY = undefined; c.flipX = false; c.scaleX = 1; c.scaleY = 1; c.rot = 0; c.alpha = 1;
  c.pal = undefined; c.sway = undefined; c.shadow = undefined; c.outline = null; c.tint = undefined; c.z = 0; c.flash = 0;
  return c;
}

/** Draw shaking trees and falling trunks on the local player's map (world-space, between renderer.begin/end). */
export function drawTreeFx(game: Game): void {
  const l = local(game);
  if (!l.shakes.size && !l.falls.length) return;
  const r = game.renderer;
  let mapId = '';
  try { mapId = game.world.current.id; } catch { return; }
  const me = (() => { try { return game.player?.entity; } catch { return undefined; } })();
  // draw the same seasonal variant the world view would (`tree.maple@spring`): the base id swapped the art on every hit
  let season = '';
  try { season = game.clock.season; } catch { /* no clock */ }
  const seasonal = (id: string): string => (season && game.sprites.has(`${id}@${season}`) ? `${id}@${season}` : id);
  for (const s of l.shakes.values()) {
    if (s.mapId !== mapId) continue;
    const map = game.world.map(mapId);
    const obj = map.object(s.uid);
    const td = obj ? treeDefOf(game, obj) : undefined;
    if (!obj || !td) { l.shakes.delete(objKey(s.mapId, s.uid)); continue; }
    const { x, y } = objectBase(obj);
    const sprite = seasonal(td.sprite ?? `tree.${td.id}`);
    const frame = treeFrame(game, td, stageOf(obj, td), num(obj.state.fruit));
    const fr = game.sprites.frame(sprite, frame);
    const k = Math.min(1, s.t / s.dur);
    const decay = (1 - k) * (1 - k);
    const wob = Math.sin(s.t * Math.PI * 2 * 6.5);
    // directional: first lean away from the blow, then ring out
    const rot = s.dir ? (s.dir * Math.abs(wob) * 0.6 + wob * 0.4) * s.amp * decay : wob * s.amp * decay;
    // the tree being worked stays opaque: fade only when the player is really BEHIND it (north of the trunk row,
    // under the canopy) — never when chopping from the side or the front
    const behind = !!me && me.mapId === mapId && Math.abs(me.x - x) < fr.w / 2 - 4 && me.y < y - TILE - 2 && me.y > y - fr.h + 8;
    const c = reset(cmd);
    c.sprite = sprite; c.frame = frame; c.x = x; c.y = y; c.sortY = y; c.rot = rot; c.alpha = behind ? 0.35 : 1;
    // a short, light hit flash: 0.35 over the whole crown for 60 ms read as the tree turning see-through (qa-feel)
    c.flash = s.dir && s.t < 0.045 ? 0.12 : 0;
    r.sprite(c);
    const tapped = str(obj.state.tapped);
    if (tapped) {
      const t = reset(cmd);
      t.sprite = `obj.${tapped}`; t.frame = obj.state.tapReady ? 1 : 0; t.x = x; t.y = y; t.sortY = y + 0.01; t.alpha = behind ? 0.35 : 1;
      r.sprite(t);
    }
  }
  for (const f of l.falls) {
    if (f.mapId !== mapId) continue;
    const p = Math.min(1, f.t / FALL_T);
    let ang = (Math.PI / 2) * Math.pow(p, 2.3);
    if (f.t > FALL_T) {
      const b = Math.min(1, (f.t - FALL_T) / 0.3);
      ang = Math.PI / 2 - 0.1 * Math.sin(b * Math.PI) * (1 - b);
    }
    const canopyA = f.t < FALL_T + 0.12 ? 1 : Math.max(0, 1 - (f.t - FALL_T - 0.12) / 0.38);
    if (canopyA > 0) {
      const c = reset(cmd);
      c.sprite = seasonal(f.sprite); c.frame = f.frame; c.x = f.x; c.y = f.y; c.sortY = f.y + 1; c.rot = f.dir * ang;
      c.scaleX = (1 - 0.42 * Math.pow(p, 1.5)) * f.scale; c.scaleY = f.scale; c.alpha = canopyA; c.shadow = 'none';
      r.sprite(c);
    }
    const logA = f.t < FALL_T ? 0 : f.t < FALL_T + 0.25 ? (f.t - FALL_T) / 0.25 : f.t < 1.75 ? 1 : Math.max(0, 1 - (f.t - 1.75) / 0.3);
    if (logA > 0 && game.sprites.has(f.log)) {
      const c = reset(cmd);
      c.sprite = f.log; c.x = f.x + f.dir * (TILE + 1); c.y = f.y + 2; c.sortY = f.y + 2; c.flipX = f.dir < 0; c.alpha = logA;
      c.shadow = 'blob';
      r.sprite(c);
    }
  }
}
