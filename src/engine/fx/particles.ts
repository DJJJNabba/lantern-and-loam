/**
 * Pooled particle system: struct-of-arrays typed buffers, swap-remove compaction, zero allocation per frame.
 * Live particles occupy [0, live). When the budget is full, new particles recycle existing slots round-robin
 * (oldest-ish first), so the newest action always shows.
 *
 * Pure: no DOM, no renderer import. Colours, frame counts and season come from injected callbacks so it runs in tests.
 */
import type { LightCmd, SpriteCmd } from '@/core/render';
import type { EmitOpts } from '@/core/services';
import type { RGB, Season } from '@/core/types';
import { compilePreset, sampleCurve, type CompiledPreset } from './preset';

export interface ParticleHost {
  /** Palette colour name -> RGB 0..1 (undefined = unknown). */
  color(name: string): RGB | undefined;
  /** Number of frames of a sprite (>= 1). */
  frameCount(sprite: string): number;
  season(): Season;
}

export interface DrawTarget {
  sprite(cmd: SpriteCmd): void;
  light(cmd: LightCmd): void;
}

/** Extra emit options understood by the particle system (beyond the IFx contract). */
export interface ParticleEmitOpts extends EmitOpts {
  /** Start height above the ground (px). */
  z?: number;
}

const F_LANDED = 1, F_FLIP = 2, F_TOUCHED = 4, F_TINT = 8;
const MAX_LIGHTS = 16;
const MAX_LAND = 64;
const LQ = 6;
const TAU = Math.PI * 2;

export class ParticleSystem {
  readonly capacity: number;
  /** Max live particles (auto-thinning lowers it). */
  budget: number;
  /** Low quality: spawn counts are multiplied by each preset's `thin` factor (touch / slow devices). */
  low = false;
  live = 0;
  /** Particles that could not get a fresh slot and recycled one (diagnostics). */
  recycled = 0;

  // ---- struct of arrays
  readonly x: Float32Array; readonly y: Float32Array; readonly z: Float32Array;
  readonly vx: Float32Array; readonly vy: Float32Array; readonly vz: Float32Array;
  readonly floor: Float32Array; readonly age: Float32Array; readonly life: Float32Array; readonly delay: Float32Array;
  readonly rot: Float32Array; readonly spin: Float32Array; readonly size: Float32Array;
  readonly r: Float32Array; readonly g: Float32Array; readonly b: Float32Array;
  readonly wob: Float32Array; readonly wobF: Float32Array; readonly phase: Float32Array;
  readonly preset: Uint16Array; readonly sprite: Uint16Array; readonly frame: Uint16Array; readonly nfr: Uint16Array;
  readonly map: Uint16Array; readonly flags: Uint8Array;
  private readonly f32: Float32Array[];
  private readonly u16: Uint16Array[];

  private readonly presets = new Map<string, CompiledPreset>();
  private readonly presetList: CompiledPreset[] = [];
  private readonly spriteIds: string[] = [];
  private readonly spriteIdx = new Map<string, number>();
  private readonly frameCache = new Map<string, number>();
  private readonly colorCache = new Map<string, RGB | null>();
  private cursor = 0;
  private seed = 0x9e3779b9;

  // flash lights: x, y, radius, r, g, b, intensity, age, dur, map
  private readonly lights = new Float32Array(MAX_LIGHTS * 10);
  private nLights = 0;
  // deferred land spawns: x, y, z(floor), preset index, map, count
  private readonly landQ = new Float32Array(MAX_LAND * LQ);
  private nLand = 0;

  private readonly cmd: SpriteCmd = { sprite: '', x: 0, y: 0 };
  private readonly lcmd: { x: number; y: number; radius: number; color: [number, number, number]; intensity: number } = { x: 0, y: 0, radius: 0, color: [1, 1, 1], intensity: 1 };
  private readonly tmpTint: number[] = [1, 1, 1];

  constructor(private readonly host: ParticleHost, capacity = 2048, budget = 1500) {
    this.capacity = capacity;
    this.budget = Math.min(budget, capacity);
    const F = () => new Float32Array(capacity), U = () => new Uint16Array(capacity);
    this.x = F(); this.y = F(); this.z = F(); this.vx = F(); this.vy = F(); this.vz = F();
    this.floor = F(); this.age = F(); this.life = F(); this.delay = F(); this.rot = F(); this.spin = F(); this.size = F();
    this.r = F(); this.g = F(); this.b = F(); this.wob = F(); this.wobF = F(); this.phase = F();
    this.preset = U(); this.sprite = U(); this.frame = U(); this.nfr = U(); this.map = U();
    this.flags = new Uint8Array(capacity);
    this.f32 = [this.x, this.y, this.z, this.vx, this.vy, this.vz, this.floor, this.age, this.life, this.delay, this.rot,
      this.spin, this.size, this.r, this.g, this.b, this.wob, this.wobF, this.phase];
    this.u16 = [this.preset, this.sprite, this.frame, this.nfr, this.map];
  }

  // ------------------------------------------------------------------ presets

  define(id: string, def: Record<string, unknown>): CompiledPreset {
    const prev = this.presets.get(id);
    const c = compilePreset(id, prev ? prev.index : this.presetList.length, def);
    if (prev) this.presetList[prev.index] = c; else this.presetList.push(c);
    this.presets.set(id, c);
    for (const s of c.sprites) this.spriteIndex(s);
    return c;
  }
  has(id: string): boolean { return this.presets.has(id); }
  get(id: string): CompiledPreset | undefined { return this.presets.get(id); }
  ids(): string[] { return [...this.presets.keys()]; }

  /** Deterministic cosmetic randomness (reseed for reproducible screenshots/tests). */
  reseed(seed: number): void { this.seed = seed >>> 0 || 1; }
  rand(): number {
    let t = (this.seed = (this.seed + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  private rr(r: readonly [number, number]): number { return r[0] === r[1] ? r[0] : r[0] + (r[1] - r[0]) * this.rand(); }

  private spriteIndex(id: string): number {
    let i = this.spriteIdx.get(id);
    if (i === undefined) { i = this.spriteIds.length; this.spriteIds.push(id); this.spriteIdx.set(id, i); }
    return i;
  }
  private frames(id: string): number {
    let n = this.frameCache.get(id);
    if (n === undefined) {
      try { n = Math.max(1, this.host.frameCount(id) | 0); } catch { n = 1; }
      this.frameCache.set(id, n);
    }
    return n;
  }
  /** Forget cached frame counts (call after the atlas changes). */
  invalidateSprites(): void { this.frameCache.clear(); }
  private rgb(name: string): RGB | null {
    let c = this.colorCache.get(name);
    if (c === undefined) {
      try { c = this.host.color(name) ?? null; } catch { c = null; }
      this.colorCache.set(name, c);
    }
    return c;
  }

  // ------------------------------------------------------------------ emit

  /** Spawn a preset (and its `with` presets). Returns the number of particles spawned (0 for unknown presets). */
  emit(presetId: string, x: number, y: number, opts: ParticleEmitOpts | undefined, mapIdx: number): number {
    return this.emitInner(presetId, x, y, opts, mapIdx, 0);
  }

  private emitInner(presetId: string, x: number, y: number, opts: ParticleEmitOpts | undefined, mapIdx: number, depth: number): number {
    const p = this.presets.get(presetId);
    if (!p || !Number.isFinite(x) || !Number.isFinite(y)) return 0;
    const inner = depth > 0;
    const base = !inner && opts?.count !== undefined && Number.isFinite(opts.count) ? Math.max(0, opts.count) : this.rr(p.count);
    let n = Math.round(base * (this.low ? p.thin : 1));
    if (base > 0 && n < 1) n = 1;
    this.spawn(p, x, y, opts?.z ?? 0, n, opts, mapIdx, inner);
    if (p.light && this.nLights < MAX_LIGHTS) {
      const o = this.nLights++ * 10, L = this.lights;
      L[o] = x; L[o + 1] = y - (opts?.z ?? 0) - 4; L[o + 2] = p.light.radius * (opts?.scale ?? 1);
      L[o + 3] = p.light.color[0]; L[o + 4] = p.light.color[1]; L[o + 5] = p.light.color[2];
      L[o + 6] = p.light.intensity; L[o + 7] = 0; L[o + 8] = p.light.seconds; L[o + 9] = mapIdx;
    }
    if (depth < 2) for (const w of p.with) n += this.emitInner(w, x, y, opts, mapIdx, depth + 1);
    return n;
  }

  private spawn(p: CompiledPreset, x: number, y: number, z0: number, n: number, opts: ParticleEmitOpts | undefined, mapIdx: number, inner = false): void {
    const season = p.seasonColors && Object.keys(p.seasonColors).length ? this.host.season() : undefined;
    const colorOpt = inner ? undefined : opts?.color;
    const colors = colorOpt ? null : (season && p.seasonColors[season]) || p.colors;
    const override = colorOpt ? this.rgb(colorOpt) : null;
    const tint = opts?.tint;
    const spMul = opts?.speed !== undefined && Number.isFinite(opts.speed) ? opts.speed : 1;
    const sizeMul = opts?.scale !== undefined && Number.isFinite(opts.scale) ? opts.scale : 1;
    const angle = opts?.angle !== undefined && Number.isFinite(opts.angle) ? opts.angle : p.angle;
    const spread = opts?.spread !== undefined && Number.isFinite(opts.spread) ? opts.spread : opts?.angle !== undefined ? Math.min(p.spread, Math.PI / 2) : p.spread;
    const spriteOverride = !inner && opts?.sprite ? this.spriteIndex(opts.sprite) : -1;
    for (let k = 0; k < n; k++) {
      let i: number;
      if (this.live < this.budget) i = this.live++;
      else { if (this.live === 0) return; i = this.cursor++ % this.live; this.recycled++; }
      const a = angle + (this.rand() - 0.5) * spread;
      const sp = this.rr(p.speed) * spMul;
      const rad = this.rr(p.radius), ra = this.rand() * TAU;
      this.x[i] = x + Math.cos(ra) * rad;
      this.y[i] = y + Math.sin(ra) * rad * 0.6;
      this.z[i] = z0 + this.rr(p.height);
      this.vx[i] = Math.cos(a) * sp;
      this.vy[i] = Math.sin(a) * sp * 0.7; // ground plane is foreshortened in ¾ view
      this.vz[i] = this.rr(p.up) * (spMul > 1 ? Math.sqrt(spMul) : spMul);
      this.floor[i] = p.floor ? this.rr(p.floor) : -1e9;
      this.age[i] = 0;
      this.life[i] = this.rr(p.life);
      this.delay[i] = this.rr(p.delay);
      this.rot[i] = this.rr(p.rot);
      this.spin[i] = this.rr(p.spin) * (this.rand() < 0.5 ? -1 : 1);
      this.size[i] = this.rr(p.size) * sizeMul;
      this.wob[i] = this.rr(p.wobble);
      this.wobF[i] = this.rr(p.wobbleFreq);
      this.phase[i] = this.rand() * TAU;
      let c: RGB | null = override;
      if (!c && colors && colors.length) c = this.rgb(colors[(this.rand() * colors.length) | 0]);
      let fl = p.flip && this.rand() < 0.5 ? F_FLIP : 0;
      let r = 1, g = 1, b = 1;
      if (c && p.tintSprites) { r = c[0]; g = c[1]; b = c[2]; fl |= F_TINT; }
      if (c && !p.tintSprites && override) { r = c[0]; g = c[1]; b = c[2]; fl |= F_TINT; }
      if (tint) { r *= tint[0]; g *= tint[1]; b *= tint[2]; fl |= F_TINT; }
      this.r[i] = r; this.g[i] = g; this.b[i] = b;
      this.flags[i] = fl;
      this.preset[i] = p.index;
      const si = spriteOverride >= 0 ? spriteOverride : this.spriteIndex(p.sprites[p.sprites.length === 1 ? 0 : (this.rand() * p.sprites.length) | 0]);
      this.sprite[i] = si;
      const nf = this.frames(this.spriteIds[si]);
      this.nfr[i] = nf;
      this.frame[i] = p.frames === 'first' || p.frames === 'life' ? 0 : (this.rand() * nf) | 0;
      this.map[i] = mapIdx;
    }
  }

  // ------------------------------------------------------------------ simulate

  update(dt: number): void {
    if (!(dt > 0)) return;
    const { x, y, z, vx, vy, vz, floor, age, life, delay, rot, spin, flags } = this;
    let i = 0;
    while (i < this.live) {
      if (delay[i] > 0) { delay[i] -= dt; if (delay[i] > 0) { i++; continue; } }
      age[i] += dt;
      if (age[i] >= life[i]) { this.kill(i); continue; }
      const p = this.presetList[this.preset[i]];
      if (flags[i] & F_LANDED) {
        // resting / sliding on the ground
        const k = Math.exp(-8 * dt);
        vx[i] *= k; vy[i] *= k;
        x[i] += vx[i] * dt; y[i] += vy[i] * dt;
        if (!p.restStill) rot[i] += spin[i] * dt;
        i++;
        continue;
      }
      if (p.drag > 0) { const k = Math.exp(-p.drag * dt); vx[i] *= k; vy[i] *= k; vz[i] *= k; }
      vz[i] -= p.gravity * dt;
      x[i] += vx[i] * dt; y[i] += vy[i] * dt; z[i] += vz[i] * dt;
      rot[i] += spin[i] * dt;
      if (z[i] <= floor[i] && vz[i] < 0) {
        z[i] = floor[i];
        if (!(flags[i] & F_TOUCHED)) {
          flags[i] |= F_TOUCHED;
          if (p.land && this.nLand < MAX_LAND) {
            const o = this.nLand++ * LQ, q = this.landQ;
            q[o] = x[i]; q[o + 1] = y[i]; q[o + 2] = floor[i]; q[o + 3] = this.presets.get(p.land)?.index ?? -1; q[o + 4] = this.map[i];
            q[o + 5] = Math.max(1, Math.round(this.rr(p.landCount) * (this.low ? p.thin : 1)));
          }
        }
        if (p.dieOnLand) { this.kill(i); continue; }
        const bv = -vz[i] * p.bounce;
        vx[i] *= p.friction; vy[i] *= p.friction;
        if (bv < 12) { vz[i] = 0; flags[i] |= F_LANDED; if (p.restStill) spin[i] = 0; }
        else { vz[i] = bv; spin[i] *= 0.6; }
      }
      i++;
    }
    // deferred land spawns
    for (let k = 0; k < this.nLand; k++) {
      const o = k * LQ, q = this.landQ, pi = q[o + 3];
      const lp = pi >= 0 ? this.presetList[pi] : undefined;
      if (!lp) continue;
      this.spawn(lp, q[o], q[o + 1], q[o + 2] > -1e8 ? q[o + 2] : 0, q[o + 5], undefined, q[o + 4]);
      for (const w of lp.with) this.emitInner(w, q[o], q[o + 1], undefined, q[o + 4], 1);
    }
    this.nLand = 0;
    // flash lights
    for (let k = this.nLights - 1; k >= 0; k--) {
      const o = k * 10, L = this.lights;
      L[o + 7] += dt;
      if (L[o + 7] >= L[o + 8]) {
        const last = --this.nLights * 10;
        if (o !== last) L.copyWithin(o, last, last + 10);
      }
    }
  }

  private kill(i: number): void {
    const last = --this.live;
    if (i !== last) {
      for (const a of this.f32) a[i] = a[last];
      for (const a of this.u16) a[i] = a[last];
      this.flags[i] = this.flags[last];
    }
  }

  clear(): void { this.live = 0; this.nLights = 0; this.nLand = 0; }

  // ------------------------------------------------------------------ draw

  /** Submit visible particles of map `mapIdx` inside the world rect [l,t,r,b]. Returns the number drawn. */
  draw(target: DrawTarget, mapIdx: number, l: number, t: number, r: number, b: number): number {
    const cmd = this.cmd;
    let drawn = 0;
    for (let i = 0; i < this.live; i++) {
      if (this.delay[i] > 0 || this.map[i] !== mapIdx) continue;
      const px = this.x[i], py = this.y[i], pz = this.z[i] > -1e8 ? this.z[i] : 0;
      if (px < l || px > r || py - pz < t || py - pz > b) continue;
      const p = this.presetList[this.preset[i]];
      const u = this.age[i] / this.life[i];
      const alpha = sampleCurve(p.alpha, u);
      if (alpha <= 0.01) continue;
      const s = sampleCurve(p.scale, u) * this.size[i];
      if (s <= 0.01) continue;
      const fl = this.flags[i];
      let frame = this.frame[i];
      const nf = this.nfr[i];
      if (nf > 1) {
        if (p.frames === 'life') frame = Math.min(nf - 1, (u * nf) | 0);
        else if (typeof p.frames === 'number') frame = ((this.phase[i] * 7 + this.age[i] * p.frames) | 0) % nf;
      }
      let wx = 0;
      if (this.wob[i] > 0 && !(fl & F_LANDED)) wx = Math.sin(this.phase[i] + this.age[i] * this.wobF[i] * TAU) * this.wob[i];
      cmd.sprite = this.spriteIds[this.sprite[i]];
      cmd.frame = frame;
      cmd.x = px + wx;
      cmd.y = py;
      cmd.z = pz;
      cmd.layer = p.layer;
      cmd.sortY = py;
      cmd.flipX = (fl & F_FLIP) !== 0;
      cmd.scaleX = s; cmd.scaleY = s;
      let rot = this.rot[i];
      if (p.align) {
        const sx = this.vx[i], sy = this.vy[i] - this.vz[i];
        if (sx * sx + sy * sy > 1) rot = Math.atan2(sy, sx);
      } else if (wx !== 0) rot += wx * 0.08;
      cmd.rot = rot;
      cmd.alpha = alpha > 1 ? 1 : alpha;
      if (fl & F_TINT) { this.tmpTint[0] = this.r[i]; this.tmpTint[1] = this.g[i]; this.tmpTint[2] = this.b[i]; cmd.tint = this.tmpTint as unknown as RGB; }
      else cmd.tint = undefined;
      cmd.lit = p.lit;
      target.sprite(cmd);
      drawn++;
    }
    const lc = this.lcmd, L = this.lights;
    for (let k = 0; k < this.nLights; k++) {
      const o = k * 10;
      if (L[o + 9] !== mapIdx) continue;
      const f = 1 - L[o + 7] / L[o + 8];
      lc.x = L[o]; lc.y = L[o + 1]; lc.radius = L[o + 2] * (0.7 + 0.3 * f);
      lc.color[0] = L[o + 3]; lc.color[1] = L[o + 4]; lc.color[2] = L[o + 5];
      lc.intensity = L[o + 6] * f * f;
      target.light(lc);
    }
    return drawn;
  }

  /** Active flash lights (diagnostics/tests). */
  get lightCount(): number { return this.nLights; }
}
