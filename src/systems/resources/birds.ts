/**
 * Decorative small birds (LOCAL, cosmetic, Math.random): little flocks peck and hop on open grass of the local
 * player's outdoor map by day in fair weather, and scatter - flying up and away with a flutter - when any player comes
 * near. Never replicated, never saved; each client has its own.
 */
import type { Game } from '@/core/game';
import type { SpriteCmd } from '@/core/render';
import { TILE } from '@/core/types';
import type { IMap } from '@/core/world';
import { local, type Bird } from './local';
import { emit, isOutdoor, sfx } from './util';

const MAX_BIRDS = 7;
const SCARE = 38;
const GROUND = new Set(['grass', 'grass_lush', 'dirt', 'gravel']);
const TONES: readonly [number, number, number][] = [[1, 1, 1], [0.82, 0.86, 1], [1.05, 0.92, 0.8]];

function fairDay(game: Game): boolean {
  const m = game.clock.minutes;
  const w = game.clock.weather;
  return m >= 390 && m < 1110 && w !== 'rain' && w !== 'storm' && w !== 'snow';
}

function spawnFlock(game: Game, map: IMap, birds: Bird[]): void {
  const b = game.camera?.bounds;
  if (!b) return;
  for (let tries = 0; tries < 12; tries++) {
    const x = b.x + 24 + Math.random() * Math.max(1, b.w - 48), y = b.y + 24 + Math.random() * Math.max(1, b.h - 48);
    const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
    if (!map.inBounds(tx, ty) || !GROUND.has(map.terrainAt(tx, ty)) || !map.isFree(tx, ty)) continue;
    if (game.players.onMap(map.id).some((p) => p.entity && Math.hypot(p.entity.x - x, p.entity.y - y) < 90)) continue;
    const n = 2 + Math.floor(Math.random() * 3);
    const tone = Math.floor(Math.random() * TONES.length);
    for (let i = 0; i < n && birds.length < MAX_BIRDS; i++) {
      const bx = x + (Math.random() - 0.5) * 22, by = y + (Math.random() - 0.5) * 12;
      const btx = Math.floor(bx / TILE), bty = Math.floor(by / TILE);
      if (!map.inBounds(btx, bty) || !map.isFree(btx, bty)) continue;
      // arrive from the sky
      birds.push({ x: bx, y: by, z: 40 + Math.random() * 20, vx: 0, vy: 0, vz: -30, t: 0, state: 'fly', facing: Math.random() < 0.5 ? -1 : 1, next: 0.5, tone });
    }
    return;
  }
}

export function updateBirds(game: Game, dt: number): void {
  const l = local(game);
  let map: IMap;
  try { map = game.world.current; } catch { return; }
  if (!map || !game.renderer) return;
  if (l.birdMap !== map.id) { l.birds.length = 0; l.birdMap = map.id; l.birdClock = 2; }
  const birds = l.birds;
  const ok = isOutdoor(map) && fairDay(game) && map.def.region !== 'depths';
  l.birdClock -= dt;
  if (ok && l.birdClock <= 0) {
    l.birdClock = 6 + Math.random() * 10;
    if (birds.length < MAX_BIRDS - 1 && Math.random() < 0.6) spawnFlock(game, map, birds);
  }
  const players = game.players.onMap(map.id);
  for (let i = birds.length - 1; i >= 0; i--) {
    const b = birds[i];
    b.t += dt;
    if (b.state === 'fly') {
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      if (b.vz < 0 && b.z <= 0) { b.z = 0; b.vz = 0; b.state = 'peck'; b.next = 0.5 + Math.random(); b.vx = 0; b.vy = 0; }
      if (b.z > 140 || !ok && b.vz > 0 && b.z > 80) { birds.splice(i, 1); continue; }
      continue;
    }
    // scatter
    const near = players.find((p) => p.entity && Math.hypot(p.entity.x - b.x, p.entity.y - b.y) < SCARE);
    if (near || !ok) {
      const dx = b.x - (near?.entity.x ?? b.x - 1), dy = b.y - (near?.entity.y ?? b.y);
      const n = Math.max(1, Math.hypot(dx, dy));
      b.state = 'fly'; b.vx = (dx / n) * (70 + Math.random() * 30); b.vy = (dy / n) * 30 - 10; b.vz = 55 + Math.random() * 25;
      b.facing = b.vx < 0 ? -1 : 1;
      if (Math.random() < 0.5) emit(game, 'feathers', b.x, b.y - 3, { local: true, mapId: map.id, count: 2 });
      sfx(game, 'res.flutter', { x: b.x, y: b.y, mapId: map.id, local: true, throttle: 120, vary: 0.1 });
      continue;
    }
    b.next -= dt;
    if (b.next <= 0) {
      const r = Math.random();
      if (r < 0.45) { b.state = 'peck'; b.next = 0.3 + Math.random() * 0.8; }
      else if (r < 0.75) { b.state = 'hop'; b.next = 0.25; b.vx = b.facing * (12 + Math.random() * 10); b.vy = (Math.random() - 0.5) * 8; }
      else { b.state = 'peck'; b.facing = (b.facing * -1) as 1 | -1; b.next = 0.4 + Math.random(); }
    }
    if (b.state === 'hop') {
      const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt;
      if (map.isFree(Math.floor(nx / TILE), Math.floor(ny / TILE))) { b.x = nx; b.y = ny; }
      b.z = Math.sin(Math.min(1, (0.25 - b.next) / 0.25) * Math.PI) * 3;
      if (b.next <= 0.01) { b.state = 'peck'; b.z = 0; }
    }
  }
}

const cmd: SpriteCmd = { sprite: 'res.bird', x: 0, y: 0 };
export function drawBirds(game: Game): void {
  const l = local(game);
  if (!l.birds.length || !game.sprites?.has('res.bird')) return;
  let mapId = '';
  try { mapId = game.world.current.id; } catch { return; }
  if (mapId !== l.birdMap) return;
  const r = game.renderer;
  for (const b of l.birds) {
    const c = cmd;
    c.sprite = 'res.bird'; c.x = b.x; c.y = b.y; c.z = b.z; c.sortY = b.y; c.layer = b.z > 30 ? 'overhead' : 'sorted';
    c.flipX = b.facing < 0; c.shadow = 'blob'; c.alpha = 1; c.tint = TONES[b.tone]; c.scaleX = 1; c.scaleY = 1; c.rot = 0;
    c.frame = b.state === 'fly' ? 3 + (Math.floor(b.t * 14) % 2) : b.state === 'peck' ? (Math.floor(b.t * 3 + b.x) % 3 === 0 ? 1 : 0) : 2;
    r.sprite(c);
  }
}
