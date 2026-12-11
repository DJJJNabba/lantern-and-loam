/**
 * Item fly: the icon pops up out of (x, y) in a little arc, hangs a beat, then is magnetised into a player (homing
 * with rising speed), leaving a soft trail, and ends in a small sparkle. Purely cosmetic and local.
 */
import type { Frame } from '@/core/art';
import type { SpriteCmd } from '@/core/render';
import { ease } from './easing';

export interface FlyTarget { x: number; y: number; map: number }

export interface ItemFly {
  active: boolean;
  sprite: string;
  /** Re-anchored (bottom-centre) frame of the icon, when the sprite store could resolve it. */
  frame: Frame | null;
  to: string;
  map: number;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  age: number;
  delay: number;
  homing: boolean;
  speed: number;
  trail: number;
  scale: number;
  /** Seconds of ballistic pop before homing (shorter "catch" hop when spawned at the player's feet). */
  pop?: number;
}

export interface FlyHooks {
  target(playerId: string): FlyTarget | null;
  /** Spawn a cosmetic preset (trail / arrival sparkle). */
  emit(preset: string, x: number, y: number, z: number, map: number, count: number): void;
  /** Called when an item reaches its player (e.g. pop the player's HUD slot). */
  arrived?(fly: ItemFly): void;
  /** Resolve the icon to a frame anchored at its bottom-centre (icons are top-left anchored). */
  frame?(sprite: string): Frame | null;
}

const POP_TIME = 0.42;
const CATCH_TIME = 0.2;
const MAX_TIME = 2.6;
const CHEST = 14;

export class ItemFlyLayer {
  readonly items: ItemFly[] = [];
  private readonly cmd: SpriteCmd = { sprite: '', x: 0, y: 0, layer: 'overhead', shadow: 'blob' };

  constructor(private readonly hooks: FlyHooks, readonly max = 32, private readonly rand: () => number = Math.random) {}

  get count(): number { let n = 0; for (const f of this.items) if (f.active) n++; return n; }

  spawn(sprite: string, x: number, y: number, to: string, map: number, delay = 0): ItemFly | null {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    let f = this.items.find((i) => !i.active);
    if (!f) {
      if (this.items.length >= this.max) return null;
      f = { active: false, sprite: '', frame: null, to: '', map: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 0, delay: 0, homing: false, speed: 0, trail: 0, scale: 0 };
      this.items.push(f);
    }
    const a = this.rand() * Math.PI * 2;
    const sp = 14 + this.rand() * 14;
    // qa-feel: an item that is already at the player (a drop that magnetised in, a hand pickup) gets a quick catch
    // hop (~0.2 s) instead of the full 0.42 s pop, so the bag fills on the beat of the pickup sound
    let near = false;
    try { const t = this.hooks.target(to); near = !!t && t.map === map && Math.hypot(t.x - x, t.y - 8 - y) < 13; } catch { near = false; }
    Object.assign(f, {
      active: true, sprite, frame: this.frameOf(sprite), to, map, x, y, z: 6, vx: Math.cos(a) * sp * (near ? 0.3 : 1), vy: Math.sin(a) * sp * (near ? 0.15 : 0.5),
      vz: near ? 80 + this.rand() * 10 : 105 + this.rand() * 25,
      age: 0, delay: Math.max(0, delay), homing: false, speed: 0, trail: 0, scale: 0, pop: near ? CATCH_TIME : POP_TIME,
    });
    return f;
  }

  private frameOf(sprite: string): Frame | null {
    try { return this.hooks.frame?.(sprite) ?? null; } catch { return null; }
  }

  update(dt: number): void {
    if (!(dt > 0)) return;
    for (const f of this.items) {
      if (!f.active) continue;
      if (f.delay > 0) { f.delay -= dt; continue; }
      f.age += dt;
      // pop-in scale: 0 -> overshoot -> 1
      f.scale = ease('backOut', Math.min(1, f.age / 0.2));
      if (f.age > MAX_TIME) { this.finish(f, false); continue; }
      const popT = f.pop ?? POP_TIME;
      const tgt = f.age >= popT ? this.hooks.target(f.to) : null;
      if (!tgt || tgt.map !== f.map) {
        // ballistic pop (also the fallback when the player is gone): arc and settle
        f.vz -= 420 * dt;
        f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt;
        if (f.z < 0) { f.z = 0; f.vz = -f.vz * 0.35; f.vx *= 0.5; f.vy *= 0.5; }
        if (f.age >= popT && f.age > 1.0) { this.finish(f, false); }
        continue;
      }
      // homing: speed rises, z eases to chest height, a soft curve from the leftover velocity
      f.homing = true;
      const ty = tgt.y, tx = tgt.x;
      const dx = tx - f.x, dy = ty - f.y, dz = CHEST - f.z;
      const d = Math.hypot(dx, dy, dz);
      f.speed = Math.min(420, f.speed + 900 * dt + 40 * dt);
      const step = Math.min(d, (60 + f.speed) * dt);
      const k = Math.exp(-6 * dt);
      f.vx *= k; f.vy *= k; f.vz = 0;
      if (d > 0.001) { f.x += (dx / d) * step + f.vx * dt; f.y += (dy / d) * step + f.vy * dt; f.z += (dz / d) * step; }
      f.trail -= dt;
      if (f.trail <= 0) { f.trail = 0.035; this.hooks.emit('trail', f.x, f.y, f.z, f.map, 1); }
      if (d < 4 + step) {
        f.x = tx; f.y = ty; f.z = CHEST;
        this.finish(f, true);
      }
    }
  }

  private finish(f: ItemFly, arrived: boolean): void {
    f.active = false;
    if (arrived) {
      this.hooks.emit('sparkle', f.x, f.y, f.z, f.map, 4);
      try { this.hooks.arrived?.(f); } catch { /* cosmetic */ }
    } else this.hooks.emit('poof', f.x, f.y, f.z, f.map, 3);
  }

  clear(): void { for (const f of this.items) f.active = false; }

  draw(sprite: (cmd: SpriteCmd) => void, map: number): void {
    const c = this.cmd;
    for (const f of this.items) {
      if (!f.active || f.delay > 0 || f.map !== map) continue;
      let s = f.scale;
      if (f.homing) s *= 0.85;
      // gentle stretch along the vertical velocity while popping
      const st = f.homing ? 0 : Math.max(-0.15, Math.min(0.15, f.vz / 900));
      c.sprite = f.frame ?? f.sprite; c.frame = 0;
      c.x = f.x; c.y = f.y; c.z = f.z; c.sortY = f.y + 1000;
      c.scaleX = s * (1 - st); c.scaleY = s * (1 + st);
      c.alpha = 1;
      sprite(c);
    }
  }
}
