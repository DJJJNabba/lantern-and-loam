/**
 * FxService: implements IFx (particles, floating text, item fly, shake, hitstop, flash, fade, tweens, pop) on top of
 * whatever neighbours exist. Every neighbour (renderer, sprites, camera, world, players, settings, net) is optional
 * and read lazily from the game object, so the service never throws when one is missing.
 */
import type { Frame } from '@/core/art';
import type { Game } from '@/core/game';
import type { EmitOpts, IFx } from '@/core/services';
import type { PlayerId, RGB, RGBA, Season, Unsub } from '@/core/types';
import { hasColor, pal, rgbOf } from '@/art/palette';
import { ParticleSystem, type ParticleEmitOpts } from './particles';
import { BUILTIN_PRESETS } from './presets';
import { validatePreset } from './preset';
import { FloatTextLayer, type FloatTextOpts } from './text';
import { ItemFlyLayer, type ItemFly } from './fly';
import { PopSet, type PopState } from './pop';
import { Tweener } from './tween';
import { kernelOf } from '@/kernel/kernel';

/** Messages for the multiplayer seam (world-positioned calls made on the authority). JSON-safe. */
export type FxMirrorMsg =
  | { k: 'emit'; id: string; x: number; y: number; mapId: string; o?: EmitOpts }
  | { k: 'text'; text: string; x: number; y: number; mapId: string; o?: { color?: RGBA | string; icon?: string; rise?: number; font?: string; life?: number } }
  | { k: 'fly'; item: string; x: number; y: number; to: PlayerId; mapId: string; o?: { delay?: number } };

export type FxQuality = 'auto' | 'low' | 'high';

type G = Partial<Game>;
const INK: RGB = [0.07, 0.05, 0.1];
const OVERLAY_SPRITE = 'fx.px';

export class FxService implements IFx {
  readonly particles: ParticleSystem;
  readonly texts = new FloatTextLayer();
  readonly flies: ItemFlyLayer;
  readonly pops = new PopSet();
  readonly tweens = new Tweener();

  /** 0 while a hitstop is running, else 1. Others may scale their visual animation dt by it. */
  timeScale = 1;
  private hitstopLeft = 0;
  quality: FxQuality = 'auto';

  // shake (only used when there is no camera with shake(); readable as shakeOffset)
  readonly shakeOffset = { x: 0, y: 0 };
  private shakeAmp = 0;
  private shakeDur = 0;
  private shakeAge = 0;

  // flash / fade
  private flashColor: RGB = [1, 1, 1];
  private flashA = 0;
  private flashDur = 0;
  private flashAge = 0;
  private fadeA = 0;
  private fadeFrom = 0;
  private fadeTo = 0;
  private fadeDur = 0;
  private fadeAge = 0;
  private fadeWaiters: (() => void)[] = [];

  private readonly listeners: ((m: FxMirrorMsg) => void)[] = [];
  private readonly arriveListeners: ((playerId: PlayerId, item: string) => void)[] = [];
  private readonly mapIds: string[] = [''];
  private readonly mapIndex = new Map<string, number>([['', 0]]);
  private readonly warned = new Set<string>();
  private remote = false;
  private qualityTimer = 0;
  /** Optional camera override for pages without a camera service (dev gallery). */
  viewCenter: { x: number; y: number } | null = null;
  private readonly ovCmd = { sprite: OVERLAY_SPRITE, x: -2, y: -2, scaleX: 1, scaleY: 1, alpha: 0, tint: INK as RGB, layer: 'fx' as const };

  constructor(private readonly game: G) {
    this.particles = new ParticleSystem({
      color: (n) => this.color(n),
      frameCount: (id) => { const s = this.game.sprites; return s && s.has(id) ? s.frames(id).length : 1; },
      season: () => (this.game.clock?.season ?? 'spring') as Season,
    });
    this.flies = new ItemFlyLayer({
      target: (id) => {
        const p = this.game.players?.get(id);
        const e = p?.entity;
        if (!e || !Number.isFinite(e.x)) return null;
        return { x: e.x, y: e.y, map: this.mapIdx(e.mapId ?? p.mapId) };
      },
      emit: (preset, x, y, z, map, count) => {
        this.particles.emit(preset, x, y, { count, z }, map);
      },
      arrived: (f: ItemFly) => {
        this.pops.pop(`player:${f.to}`, 0.6);
        for (const fn of this.arriveListeners) { try { fn(f.to, f.sprite); } catch { /* listener */ } }
      },
      frame: (id) => this.anchoredFrame(id),
    }, 32, () => this.particles.rand());
    for (const [id, def] of Object.entries(BUILTIN_PRESETS)) this.particles.define(id, def as Record<string, unknown>);
  }

  // ------------------------------------------------------------------ helpers

  private color(name: string): RGB | undefined {
    if (!hasColor(name)) return undefined;
    const c = rgbOf(pal(name));
    return [c[0] / 255, c[1] / 255, c[2] / 255];
  }
  private log(...a: unknown[]): void { try { this.game.debug?.log('fx', ...a); } catch { /* no debug */ } }
  private warnOnce(key: string, ...a: unknown[]): void { if (!this.warned.has(key)) { this.warned.add(key); this.log(...a); } }
  get reduceMotion(): boolean {
    try { return !!this.game.settings?.get<boolean>('reduceMotion', false); } catch { return false; }
  }
  private isAuthority(): boolean {
    try { return this.game.net ? this.game.net.isAuthority : true; } catch { return true; }
  }
  currentMap(): string {
    try { return this.game.world?.current?.id ?? ''; } catch { return ''; }
  }
  mapIdx(id: string | undefined): number {
    const k = id ?? '';
    let i = this.mapIndex.get(k);
    if (i === undefined) { i = this.mapIds.length; this.mapIds.push(k); this.mapIndex.set(k, i); }
    return i;
  }
  private mirror(m: FxMirrorMsg): void {
    for (const fn of this.listeners) { try { fn(m); } catch (e) { this.log('mirror listener failed', e); } }
  }
  private shouldMirror(local: boolean | undefined): boolean {
    return !local && !this.remote && this.listeners.length > 0 && this.isAuthority();
  }
  private anchoredFrame(id: string): Frame | null {
    const s = this.game.sprites;
    if (!s) return null;
    const f = s.frame(id);
    return { ...f, ax: f.w / 2, ay: f.h };
  }

  // ------------------------------------------------------------------ IFx

  emit(preset: string, x: number, y: number, opts?: EmitOpts & { local?: boolean; z?: number }): void {
    try {
      const mapId = opts?.mapId ?? this.currentMap();
      if (this.shouldMirror(opts?.local)) this.mirror({ k: 'emit', id: preset, x, y, mapId, o: opts ? stripLocal(opts) : undefined });
      if (!this.particles.has(preset)) { this.warnOnce(`p:${preset}`, `unknown preset '${preset}'`); return; }
      if (mapId !== this.currentMap()) return;
      this.particles.emit(preset, x, y, opts as ParticleEmitOpts | undefined, this.mapIdx(mapId));
    } catch (e) { this.log('emit failed', e); }
  }

  definePreset(id: string, preset: Record<string, unknown>): void {
    const errs = validatePreset(id, preset);
    if (errs.length) this.log(`preset '${id}' has problems (invalid fields use defaults):`, errs);
    try { this.particles.define(id, preset); } catch (e) { this.log('definePreset failed', e); }
  }

  text(text: string, x: number, y: number, opts?: { color?: RGBA | string; icon?: string; rise?: number; mapId?: string; font?: string; life?: number; local?: boolean }): void {
    try {
      const mapId = opts?.mapId ?? this.currentMap();
      if (this.shouldMirror(opts?.local)) {
        const o = opts ? { color: opts.color, icon: opts.icon, rise: opts.rise, font: opts.font, life: opts.life } : undefined;
        this.mirror({ k: 'text', text: String(text), x, y, mapId, o: o && dropUndef(o) });
      }
      if (mapId !== this.currentMap()) return;
      this.syncRatio();
      this.texts.spawn(String(text), x, y, this.mapIdx(mapId), opts as FloatTextOpts | undefined);
    } catch (e) { this.log('text failed', e); }
  }

  itemFly(itemId: string, x: number, y: number, to: PlayerId, opts?: { mapId?: string; delay?: number; local?: boolean }): void {
    try {
      const mapId = opts?.mapId ?? this.currentMap();
      if (this.shouldMirror(opts?.local)) this.mirror({ k: 'fly', item: itemId, x, y, to, mapId, o: opts?.delay !== undefined ? { delay: opts.delay } : undefined });
      if (mapId !== this.currentMap()) return;
      const sprite = itemId.includes('.') ? itemId : `item.${itemId}`;
      this.flies.spawn(sprite, x, y, to, this.mapIdx(mapId), opts?.delay ?? 0);
    } catch (e) { this.log('itemFly failed', e); }
  }

  shake(intensity: number, seconds = 0.25): void {
    if (this.reduceMotion || !(intensity > 0)) return;
    const cam = this.game.camera;
    try {
      if (cam && typeof cam.shake === 'function') { cam.shake(intensity, seconds); return; }
    } catch (e) { this.log('camera.shake failed', e); }
    if (intensity >= this.shakeAmp * (1 - this.shakeAge / Math.max(0.001, this.shakeDur))) {
      this.shakeAmp = Math.min(12, intensity); this.shakeDur = Math.max(0.05, seconds); this.shakeAge = 0;
    }
  }

  /**
   * Freeze-frame. Unified with the kernel: this also calls `kernelOf(game).hitstop(ms)` (world + entity animation
   * freeze), and a kernel hitstop started elsewhere freezes the fx visual sims too.
   */
  hitstop(ms: number): void {
    if (!(ms > 0)) return;
    this.hitstopLeft = Math.max(this.hitstopLeft, Math.min(ms, 250) / 1000);
    this.timeScale = 0;
    try { kernelOf(this.game as Game)?.hitstop(Math.min(ms, 250)); } catch { /* no kernel (tests) */ }
  }

  flash(color: RGBA, seconds: number): void {
    if (this.reduceMotion || !color || !(seconds > 0)) return;
    this.flashColor = [color[0], color[1], color[2]];
    this.flashA = Math.min(1, Math.max(0, color[3] ?? 1));
    this.flashDur = seconds; this.flashAge = 0;
  }

  fade(to: 'black' | 'clear', seconds: number): Promise<void> {
    return new Promise<void>((resolve) => {
      // resolve any earlier fade first: a new fade supersedes it
      this.settleFade();
      this.fadeFrom = this.fadeA;
      this.fadeTo = to === 'black' ? 1 : 0;
      this.fadeDur = Math.max(0, seconds);
      this.fadeAge = 0;
      if (this.fadeDur === 0 || this.fadeFrom === this.fadeTo) { this.fadeA = this.fadeTo; resolve(); return; }
      let done = false;
      const finish = () => { if (!done) { done = true; resolve(); } };
      this.fadeWaiters.push(finish);
      // safety: a hidden tab (no frames) must never hang day transitions
      if (typeof setTimeout === 'function') setTimeout(() => { if (!done) { this.fadeA = this.fadeTo; this.fadeDur = 0; this.settleFade(); } }, this.fadeDur * 1000 + 400);
    });
  }

  tween<T extends object>(target: T, to: Partial<Record<keyof T, number>>, seconds: number, ease?: string): Promise<void> {
    try { return this.tweens.tween(target, to, seconds, ease); } catch (e) { this.log('tween failed', e); return Promise.resolve(); }
  }

  pop(key: string | number, amount = 1, seconds?: number): Readonly<PopState> { return this.pops.pop(key, amount, seconds); }
  popScale(key: string | number): Readonly<{ sx: number; sy: number }> { return this.pops.scale(key); }

  // ------------------------------------------------------------------ seam

  onEmit(fn: (m: FxMirrorMsg) => void): Unsub {
    this.listeners.push(fn);
    return () => { const i = this.listeners.indexOf(fn); if (i >= 0) this.listeners.splice(i, 1); };
  }
  onFlyArrive(fn: (playerId: PlayerId, item: string) => void): Unsub {
    this.arriveListeners.push(fn);
    return () => { const i = this.arriveListeners.indexOf(fn); if (i >= 0) this.arriveListeners.splice(i, 1); };
  }
  applyRemote(msg: FxMirrorMsg): void {
    if (!msg || typeof msg !== 'object') return;
    this.remote = true;
    try {
      if (msg.k === 'emit') this.emit(msg.id, msg.x, msg.y, { ...(msg.o ?? {}), mapId: msg.mapId, local: true });
      else if (msg.k === 'text') this.text(msg.text, msg.x, msg.y, { ...(msg.o ?? {}), mapId: msg.mapId, local: true });
      else if (msg.k === 'fly') this.itemFly(msg.item, msg.x, msg.y, msg.to, { ...(msg.o ?? {}), mapId: msg.mapId, local: true });
    } catch (e) { this.log('applyRemote failed', e); } finally { this.remote = false; }
  }

  // ------------------------------------------------------------------ frame

  private syncRatio(): void {
    const r = this.game.renderer;
    if (r && r.view?.scale > 0 && r.uiView?.scale > 0) this.texts.pxRatio = r.uiView.scale / r.view.scale;
  }

  private updateQuality(dt: number): void {
    this.qualityTimer -= dt;
    if (this.qualityTimer > 0) return;
    this.qualityTimer = 1;
    let low = this.quality === 'low';
    if (this.quality === 'auto') {
      let pref: unknown;
      try { pref = this.game.settings?.get<string>('fx.quality', 'auto'); } catch { pref = 'auto'; }
      if (pref === 'low') low = true;
      else if (pref === 'high') low = false;
      else {
        const touch = !!this.game.input?.isTouch;
        const q = this.game.renderer?.quality;
        low = touch || (!!q && q.bloom === false && q.auto !== false);
      }
    }
    this.particles.low = low;
    this.particles.budget = Math.min(this.particles.capacity, low ? 900 : 1500);
  }

  /** Advance everything by a real-time delta (seconds). Visual sims are frozen during hitstop; tweens/fades are not. */
  update(dt: number): void {
    if (!(dt > 0)) return;
    this.updateQuality(dt);
    this.tweens.update(dt);
    // screen fx
    if (this.flashA > 0) { this.flashAge += dt; if (this.flashAge >= this.flashDur) this.flashA = 0; }
    if (this.fadeDur > 0 && this.fadeA !== this.fadeTo) {
      this.fadeAge += dt;
      const u = Math.min(1, this.fadeAge / this.fadeDur);
      this.fadeA = this.fadeFrom + (this.fadeTo - this.fadeFrom) * (u * u * (3 - 2 * u));
      if (u >= 1) { this.fadeA = this.fadeTo; this.settleFade(); }
    }
    if (this.shakeAmp > 0) {
      this.shakeAge += dt;
      const k = 1 - this.shakeAge / this.shakeDur;
      if (k <= 0) { this.shakeAmp = 0; this.shakeOffset.x = 0; this.shakeOffset.y = 0; }
      else {
        const a = this.shakeAmp * k * k, t = this.shakeAge * 60;
        this.shakeOffset.x = Math.round(a * Math.sin(t * 1.7 + 0.3) * Math.cos(t * 0.6));
        this.shakeOffset.y = Math.round(a * 0.8 * Math.sin(t * 2.3 + 1.1));
      }
    }
    // hitstop
    let sdt = dt;
    if (this.hitstopLeft > 0) {
      this.hitstopLeft -= dt;
      if (this.hitstopLeft > 0) sdt = 0; else { sdt = Math.min(dt, -this.hitstopLeft); this.hitstopLeft = 0; }
    }
    let kernelStop = 0;
    try { kernelStop = kernelOf(this.game as Game)?.loop.hitstopRemaining ?? 0; } catch { kernelStop = 0; }
    if (kernelStop > 0) sdt = 0;
    this.timeScale = this.hitstopLeft > 0 || kernelStop > 0 ? 0 : 1;
    this.step(sdt);
  }

  /** Advance the visual simulations only (particles, text, flies, pops) by dt. */
  step(dt: number): void {
    if (!(dt > 0)) return;
    this.particles.update(dt);
    this.texts.update(dt);
    this.flies.update(dt);
    this.pops.update(dt);
  }

  private settleFade(): void {
    const w = this.fadeWaiters;
    this.fadeWaiters = [];
    for (const f of w) f();
  }

  /** World draw (between renderer.begin and end). */
  draw(): void {
    const r = this.game.renderer;
    if (!r) return;
    const map = this.mapIdx(this.currentMap());
    const cam = this.game.camera, vc = this.viewCenter;
    const vw = r.view?.w ?? 480, vh = r.view?.h ?? 270, m = 40;
    let l = -1e9, t = -1e9, rr = 1e9, b = 1e9;
    const cx = vc ? vc.x : cam && Number.isFinite(cam.x) ? cam.x : NaN;
    const cy = vc ? vc.y : cam && Number.isFinite(cam.y) ? cam.y : NaN;
    if (Number.isFinite(cx) && Number.isFinite(cy)) { l = cx - vw / 2 - m; rr = cx + vw / 2 + m; t = cy - vh / 2 - m; b = cy + vh / 2 + m; }
    this.particles.draw(r, map, l, t, rr, b);
    this.flies.draw((c) => r.sprite(c), map);
    // full-screen overlays
    const hasPx = !this.game.sprites || this.game.sprites.has(OVERLAY_SPRITE);
    if (!hasPx) return;
    const ov = this.ovCmd;
    ov.scaleX = vw + 4; ov.scaleY = vh + 4;
    if (this.flashA > 0 && this.flashDur > 0) {
      const u = this.flashAge / this.flashDur;
      ov.tint = this.flashColor; ov.alpha = this.flashA * (1 - u) * (1 - u);
      if (ov.alpha > 0.005) r.overlay(ov);
    }
    if (this.fadeA > 0.002) { ov.tint = INK; ov.alpha = Math.min(1, this.fadeA); r.overlay(ov); }
  }

  /** Screen-space pass (after the world): floating text. */
  drawUi(): void {
    const r = this.game.renderer;
    if (!r?.ui) return;
    this.syncRatio();
    const map = this.mapIdx(this.currentMap());
    this.texts.draw(r.ui, map, (x, y) => r.worldToUi(x, y));
  }

  /** Drop every live effect (map change, title screen). */
  clear(): void {
    this.particles.clear(); this.texts.clear(); this.flies.clear();
    this.flashA = 0; this.shakeAmp = 0; this.shakeOffset.x = 0; this.shakeOffset.y = 0;
  }

  get fadeAlpha(): number { return this.fadeA; }
}

function stripLocal(o: EmitOpts & { local?: boolean }): EmitOpts {
  const c: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o)) if (k !== 'local' && k !== 'mapId' && v !== undefined) c[k] = v;
  return c as EmitOpts;
}
function dropUndef<T extends object>(o: T): T {
  const c: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o)) if (v !== undefined) c[k] = v;
  return c as T;
}
