/**
 * Weather + ambient-life particles: rain (with splashes and puddle rings), snow, mist wisps, wind streaks, petals,
 * leaves, pollen, fireflies, butterflies, moths. Purely cosmetic and local (Math.random is fine here).
 * Pooled (no per-frame allocation), simulated only around the camera, density scaled by `ctx.density`.
 */
import type { IRenderer, Layer, SpriteCmd } from '@/core/render';
import type { Rect, RGB, Season } from '@/core/types';
import { dayHour } from './keyframes';
import { clamp, smoothstep } from './math';
import type { WeatherWeights } from './weather';

export interface ParticleCtx {
  /** Visible world rect (px). */
  view: Rect;
  weights: WeatherWeights;
  wind: number;
  gust: number;
  hour: number;
  season: Season;
  /** Days into the season (0..28). */
  dayPos: number;
  darkness: number;
  /** Fog density and the dawn ground-mist part of it. */
  fog: number;
  groundMist: number;
  /** Indoor/cave maps: no weather particles. */
  sky: boolean;
  /** 0..1 global density (low quality / touch devices get less). */
  density: number;
  /** Lit lamp positions (world px, light centre) for moths: flat [x0, y0, x1, y1, ...]. */
  lamps: ArrayLike<number>;
  lampCount: number;
  /** Optional: is this world point water? (rain rings vs splashes). */
  isWater?: (x: number, y: number) => boolean;
}

/** Upper bounds at density 1. */
export const MAX = { rain: 420, fx: 160, snow: 280, mist: 14, streak: 26, drift: 70, pollen: 40, firefly: 36, butterfly: 3, moth: 16 } as const;

interface P {
  alive: boolean; x: number; y: number; z: number; vx: number; vy: number; vz: number;
  t: number; life: number; ph: number; k: number; frame: number;
}
const mk = (): P => ({ alive: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, life: 0, ph: 0, k: 0, frame: 0 });
const pool = (n: number): P[] => Array.from({ length: n }, mk);

const R = Math.random;
const MARGIN = 40;
const FIREFLY_TINT: RGB = [0.85, 1, 0.5];
const FIREFLY_LIGHT: RGB = [0.75, 1, 0.45];

export class Particles {
  readonly rain = pool(MAX.rain);
  readonly fx = pool(MAX.fx);
  readonly snow = pool(MAX.snow);
  readonly mist = pool(MAX.mist);
  readonly streak = pool(MAX.streak);
  readonly drift = pool(MAX.drift);
  readonly pollen = pool(MAX.pollen);
  readonly firefly = pool(MAX.firefly);
  readonly butterfly = pool(MAX.butterfly);
  readonly moth = pool(MAX.moth);
  private time = 0;
  private butterflyTimer = 4;
  private readonly cmd: SpriteCmd = { sprite: '', x: 0, y: 0 };
  private lastView: Rect = { x: 0, y: 0, w: 0, h: 0 };
  /** Active counts after the last update (debug / tests). */
  readonly counts: Record<string, number> = {};

  /** Targets per system for the current conditions (exported for tests and tuning). */
  targets(c: ParticleCtx): Record<keyof typeof MAX, number> {
    const w = c.weights, d = clamp(c.density);
    const h = dayHour(c.hour);
    const day = smoothstep(6.2, 7.2, h) * (1 - smoothstep(18.5, 19.5, h));
    const night = smoothstep(19.4, 20.6, h) * (1 - smoothstep(25.2, 26, h));
    const wet = clamp(w.rain + w.storm);
    const snowy = w.snow;
    const calm = clamp(1 - wet - snowy * 0.7);
    const areaK = clamp((c.view.w * c.view.h) / (480 * 270), 0.4, 2.5);
    const sky = c.sky ? 1 : 0;
    const spring = c.season === 'spring' ? 1 : 0, summer = c.season === 'summer' ? 1 : 0, autumn = c.season === 'autumn' ? 1 : 0;
    const fireflySeason = summer + spring * smoothstep(18, 28, c.dayPos) * 0.5 + autumn * (1 - smoothstep(0, 10, c.dayPos)) * 0.6;
    const n = (v: number, max: number) => Math.round(clamp(v * d * sky, 0, max));
    return {
      rain: n((w.rain * 230 + w.storm * 380) * areaK, MAX.rain),
      fx: MAX.fx,
      snow: n(snowy * 220 * areaK, MAX.snow),
      mist: n(clamp((c.fog - 0.12) * 1.6 + c.groundMist * 2) * 12, MAX.mist),
      streak: n(clamp((c.wind - 0.5) * 2.2) * 22 * calm, MAX.streak),
      drift: n((spring * (6 + 42 * clamp(c.wind - 0.2)) + autumn * (8 + 46 * clamp(c.wind - 0.2)) + w.wind * (spring + autumn) * 10) * calm * (0.5 + 0.5 * day) * areaK, MAX.drift),
      pollen: n((spring + summer) * 26 * day * clamp(1 - wet - snowy - w.mist * 0.6) * areaK, MAX.pollen),
      firefly: n(fireflySeason * 30 * night * clamp(1 - wet - snowy - w.wind * 0.6) * areaK, MAX.firefly),
      butterfly: n((spring + summer) * 3 * day * clamp(w.clear + w.wind * 0.5 + w.cloudy * 0.5), MAX.butterfly),
      moth: n(smoothstep(0.55, 0.8, c.darkness) * (1 - wet) * (c.season === 'winter' ? 0 : 1) * 16, MAX.moth),
    };
  }

  update(dt: number, c: ParticleCtx): void {
    this.time += dt;
    const v = c.view, lv = this.lastView;
    // Teleport / map change: start fresh instead of sweeping particles across the world.
    if (Math.abs(v.x - lv.x) > v.w || Math.abs(v.y - lv.y) > v.h) this.clear();
    lv.x = v.x; lv.y = v.y; lv.w = v.w; lv.h = v.h;
    const T = this.targets(c);
    const windX = 1; // wind blows towards +x (matches cloud/fog drift)
    const L = v.x - MARGIN, Tp = v.y - MARGIN, W = v.w + MARGIN * 2, H = v.h + MARGIN * 2;
    const wrap = (p: P) => {
      if (p.x < L) p.x += W; else if (p.x > L + W) p.x -= W;
      if (p.y < Tp) p.y += H; else if (p.y > Tp + H) p.y -= H;
    };
    const rx = () => L + R() * W, ry = () => Tp + R() * H;

    // --- rain: a drop falls in z onto its ground point, then splashes (or rings on water / puddles)
    this.fill(this.rain, T.rain, (p) => { p.x = rx(); p.y = ry(); p.z = 30 + R() * 140; p.vz = -(240 + R() * 90); });
    const slant = c.wind * 110 * windX;
    let alive = 0;
    for (const p of this.rain) {
      if (!p.alive) continue;
      p.z += p.vz * dt; p.x += slant * dt;
      if (p.z <= 0) {
        if (R() < 0.45) this.emitFx(p.x, p.y, c.isWater?.(p.x, p.y) || R() < 0.22 ? 1 : 0);
        if (alive >= T.rain) { p.alive = false; continue; }
        p.x = rx(); p.y = ry(); p.z = 100 + R() * 70; p.vz = -(240 + R() * 90);
      }
      alive++;
    }
    this.counts.rain = alive;

    // --- splash / ring fx
    alive = 0;
    for (const p of this.fx) { if (!p.alive) continue; p.t += dt; if (p.t >= p.life) p.alive = false; else alive++; }
    this.counts.fx = alive;

    // --- snow: drift down in z with sway, rest briefly on the ground
    this.fill(this.snow, T.snow, (p) => { p.x = rx(); p.y = ry(); p.z = R() * 110; p.vz = -(14 + R() * 16); p.ph = R() * 6.28; p.frame = R() < 0.55 ? 0 : R() < 0.6 ? 1 : 2; p.t = 0; });
    alive = 0;
    for (const p of this.snow) {
      if (!p.alive) continue;
      if (p.z > 0) {
        p.ph += dt * (1.2 + p.frame * 0.3);
        p.z += p.vz * dt; p.x += (Math.sin(p.ph) * 7 + c.wind * 40 * windX) * dt;
        p.t = 0;
      } else { p.z = 0; p.t += dt; if (p.t > 0.8) { if (alive >= T.snow) { p.alive = false; continue; } p.x = rx(); p.y = ry(); p.z = 90 + R() * 40; } }
      wrap(p); alive++;
    }
    this.counts.snow = alive;

    // --- mist wisps: slow broad drift, breathing alpha
    this.fill(this.mist, T.mist, (p) => { p.x = rx(); p.y = ry(); p.vx = 3 + R() * 4; p.ph = R() * 6.28; p.frame = R() < 0.5 ? 0 : 1; p.k = 1 + R() * 1.4; p.t = 0; });
    alive = this.stepWrap(this.mist, T.mist, dt, (p) => { p.x += (p.vx + c.wind * 14) * dt; p.ph += dt * 0.25; p.t += dt; }, wrap);
    this.counts.mist = alive;

    // --- wind streaks: fast, short-lived
    this.fill(this.streak, T.streak, (p) => this.spawnStreak(p, rx, ry));
    alive = 0;
    for (const p of this.streak) {
      if (!p.alive) continue;
      p.t += dt; p.x += p.vx * (0.7 + 0.6 * c.gust) * dt;
      if (p.t >= p.life) { if (alive >= T.streak) { p.alive = false; continue; } this.spawnStreak(p, rx, ry); }
      alive++;
    }
    this.counts.streak = alive;

    // --- drifting petals (spring) / leaves (autumn)
    const leafy = c.season === 'autumn';
    this.fill(this.drift, T.drift, (p) => { p.x = rx(); p.y = ry(); p.z = 6 + R() * 40; p.ph = R() * 6.28; p.vx = 10 + R() * 14; p.vy = 4 + R() * 8; p.k = leafy ? 1 : 0; p.frame = leafy ? Math.floor(R() * 3) * 2 : 0; });
    alive = this.stepWrap(this.drift, T.drift, dt, (p) => {
      p.ph += dt * (2 + c.wind * 3);
      const push = 1 + c.wind * 4 + c.gust * 2;
      p.x += (p.vx * push * windX + Math.sin(p.ph * 0.7) * 6) * dt;
      p.y += (p.vy + Math.cos(p.ph * 0.5) * 5) * dt;
      p.z = Math.max(2, p.z + Math.sin(p.ph) * 10 * dt);
    }, wrap);
    this.counts.drift = alive;

    // --- pollen motes
    this.fill(this.pollen, T.pollen, (p) => { p.x = rx(); p.y = ry(); p.z = 4 + R() * 28; p.ph = R() * 6.28; p.frame = R() < 0.7 ? 0 : 1; });
    alive = this.stepWrap(this.pollen, T.pollen, dt, (p) => {
      p.ph += dt * 0.6;
      p.x += (Math.sin(p.ph * 1.3) * 4 + 3 + c.wind * 20) * dt; p.y += Math.cos(p.ph) * 3 * dt; p.z += Math.sin(p.ph * 2.1) * 2 * dt;
    }, wrap);
    this.counts.pollen = alive;

    // --- fireflies: slow wander, blink
    this.fill(this.firefly, T.firefly, (p) => { p.x = rx(); p.y = ry(); p.z = 4 + R() * 18; p.ph = R() * 6.28; p.vx = R() * 6.28; p.k = 0.6 + R() * 0.9; });
    alive = this.stepWrap(this.firefly, T.firefly, dt, (p) => {
      p.vx += (R() - 0.5) * 2.4 * dt; // heading random walk
      p.x += Math.cos(p.vx) * 7 * dt; p.y += Math.sin(p.vx) * 5 * dt;
      p.z = 4 + 14 * (0.5 + 0.5 * Math.sin(this.time * 0.6 + p.ph * 3));
      p.ph += dt * p.k;
    }, wrap);
    this.counts.firefly = alive;

    // --- butterflies: an occasional visitor crossing the view
    this.butterflyTimer -= dt;
    alive = 0;
    for (const p of this.butterfly) {
      if (!p.alive) {
        if (this.butterflyTimer <= 0 && alive < T.butterfly) {
          this.butterflyTimer = 8 + R() * 22;
          const fromLeft = R() < 0.5;
          p.alive = true; p.x = fromLeft ? v.x - 8 : v.x + v.w + 8; p.y = v.y + 20 + R() * (v.h - 40); p.z = 14;
          p.vx = (fromLeft ? 1 : -1) * (12 + R() * 10); p.ph = R() * 6.28; p.frame = Math.floor(R() * 3) * 2; p.t = 0; p.life = 40;
          alive++;
        }
        continue;
      }
      p.t += dt; p.ph += dt * 3;
      p.x += (p.vx + Math.sin(p.ph * 0.9) * 10) * dt; p.y += Math.cos(p.ph * 0.7) * 12 * dt;
      p.z = 10 + 8 * Math.sin(p.ph * 1.3) + 4 * Math.sin(p.ph * 3.1);
      if (p.t > p.life || p.x < v.x - 40 || p.x > v.x + v.w + 40) { p.alive = false; continue; }
      alive++;
    }
    this.counts.butterfly = alive;

    // --- moths around lamps (2 per lamp, nearest lamps first as given)
    alive = 0;
    const lampN = Math.min(c.lampCount, Math.floor(T.moth / 2));
    for (let k = 0; k < this.moth.length; k++) {
      const p = this.moth[k], li = k >> 1;
      if (li >= lampN) { p.alive = false; continue; }
      if (!p.alive) { p.alive = true; p.ph = R() * 6.28; p.k = 5 + R() * 6; p.vx = (R() < 0.5 ? -1 : 1) * (2.2 + R() * 1.8); }
      p.ph += p.vx * dt;
      const lx = c.lamps[li * 2], ly = c.lamps[li * 2 + 1];
      const wob = Math.sin(this.time * 7 + k) * 1.5;
      p.x = lx + Math.cos(p.ph) * (p.k + wob); p.y = ly + Math.sin(p.ph) * (p.k * 0.55 + wob);
      alive++;
    }
    this.counts.moth = alive;
  }

  draw(r: IRenderer, c: ParticleCtx): void {
    const t = this.time;
    const rainFrame = c.wind < 0.35 ? 0 : c.wind < 0.7 ? 1 : 2;
    for (const p of this.rain) if (p.alive) this.put(r, 'fx.weather.rain', rainFrame, p.x, p.y, 'fx', 0.75, p.z);
    for (const p of this.fx) {
      if (!p.alive) continue;
      const f = Math.min(p.k ? 3 : 2, Math.floor((p.t / p.life) * (p.k ? 4 : 3)));
      this.put(r, p.k ? 'fx.weather.ring' : 'fx.weather.splash', f, p.x, p.y, p.k ? 'detail' : 'fx', p.k ? 0.8 : 0.9);
    }
    for (const p of this.snow) if (p.alive) this.put(r, 'fx.weather.snow', p.frame, p.x, p.y, 'fx', p.z > 0 ? 0.95 : 0.95 * (1 - p.t / 0.8), p.z);
    for (const p of this.mist) {
      if (!p.alive) continue;
      const fadeIn = clamp(p.t / 3);
      const a = (0.16 + 0.14 * (0.5 + 0.5 * Math.sin(p.ph))) * fadeIn * clamp(c.fog * 1.4 + c.groundMist * 2);
      this.put(r, 'fx.weather.mist', p.frame, p.x, p.y, 'fx', a, 4, p.k, p.k * 0.8);
    }
    for (const p of this.streak) {
      if (!p.alive) continue;
      const e = Math.sin(Math.PI * clamp(p.t / p.life));
      this.put(r, 'fx.weather.streak', p.frame, p.x, p.y, 'fx', 0.5 * e, p.z);
    }
    for (const p of this.drift) {
      if (!p.alive) continue;
      const tumble = Math.sin(p.ph * 1.7);
      if (p.k) this.put(r, 'fx.weather.leaf', p.frame + (Math.abs(tumble) < 0.35 ? 1 : 0), p.x, p.y, 'fx', 1, p.z, 1, 1, tumble < 0);
      else this.put(r, 'fx.weather.petal', Math.floor((p.ph * 1.5) % 3), p.x, p.y, 'fx', 0.95, p.z);
    }
    for (const p of this.pollen) if (p.alive) this.put(r, 'fx.weather.pollen', p.frame, p.x, p.y, 'fx', 0.55 + 0.4 * Math.sin(p.ph * 5), p.z);
    let lights = 0;
    for (const p of this.firefly) {
      if (!p.alive) continue;
      const blink = Math.sin(p.ph * 2.3), on = blink > -0.2 ? clamp((blink + 0.2) / 0.6) : 0;
      if (on > 0.05) {
        this.put(r, 'fx.weather.glow', 0, p.x, p.y, 'glow', 0.45 * on, p.z, 1, 1, false, FIREFLY_TINT);
        if (lights < 8 && on > 0.5) { r.light({ x: p.x, y: p.y - p.z, radius: 14, color: FIREFLY_LIGHT, intensity: 0.45 * on }); lights++; }
      }
      this.put(r, 'fx.weather.firefly', on > 0.5 ? 0 : 1, p.x, p.y, 'fx', 0.25 + 0.75 * on, p.z);
    }
    for (const p of this.butterfly) {
      if (!p.alive) continue;
      const cmd = this.put(r, 'fx.weather.butterfly', p.frame + (Math.floor(t * 9 + p.ph) % 2), p.x, p.y, 'sorted', 1, p.z, 1, 1, p.vx < 0, undefined, true);
      void cmd;
    }
    for (let k = 0; k < this.moth.length; k++) {
      const p = this.moth[k];
      if (p.alive) this.put(r, 'fx.weather.moth', Math.floor(t * 14 + k) % 2, p.x, p.y, 'fx', 0.95, 0);
    }
  }

  clear(): void {
    for (const list of [this.rain, this.fx, this.snow, this.mist, this.streak, this.drift, this.pollen, this.firefly, this.butterfly, this.moth]) for (const p of list) p.alive = false;
  }

  /** Total live particles. */
  get total(): number { let n = 0; for (const k in this.counts) n += this.counts[k]; return n; }

  // ------------------------------------------------------------------ internals
  private emitFx(x: number, y: number, ring: number): void {
    for (const p of this.fx) {
      if (p.alive) continue;
      p.alive = true; p.x = x; p.y = y; p.t = 0; p.k = ring; p.life = ring ? 0.55 : 0.22;
      return;
    }
  }

  private spawnStreak(p: P, rx: () => number, ry: () => number): void {
    p.alive = true; p.x = rx(); p.y = ry(); p.z = 6 + R() * 30; p.vx = 140 + R() * 90; p.t = 0; p.life = 0.5 + R() * 0.7; p.frame = R() < 0.6 ? 0 : 1;
  }

  /** Bring a pool up to `target` live particles (spawning a few per frame so systems ease in). */
  private fill(list: P[], target: number, spawn: (p: P) => void): void {
    let alive = 0;
    for (const p of list) if (p.alive) alive++;
    let budget = Math.max(2, Math.ceil(list.length / 30));
    for (const p of list) {
      if (alive >= target || budget <= 0) break;
      if (p.alive) continue;
      p.alive = true; p.t = 0; spawn(p); alive++; budget--;
    }
  }

  /** Step wrap-around particles; retire extras beyond `target` one per frame (gentle fade-out of a system). */
  private stepWrap(list: P[], target: number, dt: number, step: (p: P) => void, wrap: (p: P) => void): number {
    let alive = 0, retired = false;
    for (const p of list) {
      if (!p.alive) continue;
      if (alive >= target && !retired) { p.alive = false; retired = true; continue; }
      step(p); wrap(p); alive++;
    }
    void dt;
    return alive;
  }

  private put(r: IRenderer, sprite: string, frame: number, x: number, y: number, layer: Layer, alpha: number, z = 0, sx = 1, sy = 1, flipX = false, tint?: RGB, shadow = false): SpriteCmd {
    const c = this.cmd;
    c.sprite = sprite; c.frame = frame; c.x = x; c.y = y; c.z = z; c.layer = layer; c.alpha = alpha;
    c.scaleX = sx; c.scaleY = sy; c.flipX = flipX; c.tint = tint; c.shadow = shadow ? 'blob' : 'none';
    r.sprite(c);
    return c;
  }
}
