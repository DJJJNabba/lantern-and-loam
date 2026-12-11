/**
 * The local theatre of one cutscene run: actor clones, props, lights, emotes, tweens, camera follow, atmosphere look,
 * letterbox, whispers and cards. Everything here is LOCAL (never replicated, never saved) and is torn down by
 * `dispose()`. Every game service is optional: headless tests run with no world, renderer or UI.
 */
import type { Game } from '@/core/game';
import type { IRenderer, SpriteCmd } from '@/core/render';
import type { AtmosphereState, Layer } from '@/core/render';
import type { UiFrame } from '@/core/ui';
import { TILE, type Dir, type Json, type RGB } from '@/core/types';
import type { IMap } from '@/core/world';
import { atmosphere } from '@/engine/atmosphere';
import { audioExt } from '@/engine/audio';
import { blendLook, snapshotLook } from './atmo';
import { hideEntity, showAll } from './hide';
import type { Run } from './runner';
import type { Target } from './types';

export interface Actor {
  id: string;
  sheet: string;
  x: number; y: number; z: number;
  facing: Dir;
  anim: string;
  animT: number;
  alpha: number;
  scale: number;
  flip: boolean;
  lit: boolean;
  layer: Layer;
  shadow: 'none' | 'blob' | 'cast';
  /** Gentle vertical bob amplitude (px) for floating spirits. */
  bob: number;
  light: { radius: number; color: RGB; intensity: number; dy: number; flicker: number } | null;
  emote: { id: string; t: number; dur: number } | null;
  hidden: boolean;
  /** Fixed frame (props), or null to animate. */
  frame: number | null;
  /** Resolved draw cache. */
  cache: { key: string; anim: string | null; flip: boolean; frame: number } | null;
}

export interface StageLight { x: number; y: number; radius: number; color: RGB; intensity: number; flicker: number }

interface Tween { t: number; dur: number; set: (k: number) => void; ease: (k: number) => number; resolve: () => void }

export const EASE: Record<string, (k: number) => number> = {
  linear: (k) => k,
  in: (k) => k * k,
  out: (k) => 1 - (1 - k) * (1 - k),
  inOut: (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2),
  sine: (k) => -(Math.cos(Math.PI * k) - 1) / 2,
  back: (k) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); },
};

const FACING_FRAME: Record<Dir, number> = { down: 0, up: 1, left: 2, right: 3 };
const HOLD_TO_SKIP = 1.0;

export class Stage {
  readonly actors = new Map<string, Actor>();
  readonly lights = new Map<string, StageLight>();
  private tweens: Tween[] = [];
  /** Letterbox bars 0..1 and their target. */
  letterbox = 0;
  letterboxTarget = 0;
  /** `hideOthers`: every real villager on the current map is hidden locally (re-checked each frame, so walk-ins too). */
  hideNpcs = false;
  /** Whisper (spirit speech) on screen. */
  whisper: { text: string; alpha: number; speaker?: string } | null = null;
  /** Vignette card. */
  card: { title: string; text: string; icon?: string; alpha: number } | null = null;
  /** Hold-to-skip progress 0..1 (drawn by the UI). */
  skipHold = 0;
  skippable = true;
  /** Camera follows this actor id ('player' = the real local player) or nothing. */
  follow: string | null = null;
  private camHeld = false;
  private zoomRestore: number | null = null;
  private musicRestore: string | null | undefined = undefined;
  private faded = false;
  /** Atmosphere blend: base snapshot, target look and weight. */
  private atmoBase: Partial<AtmosphereState> | null = null;
  atmoLook: Partial<AtmosphereState> | null = null;
  atmoW = 0;
  private readonly atmoOut: Record<string, unknown> = {};
  /** Map the scene plays on (the local player's map at start). */
  readonly mapId: string | null;
  private readonly cmd: SpriteCmd = { sprite: '', x: 0, y: 0 };
  /** Confirm pressed this frame (whispers / cards advance). */
  confirm = false;

  constructor(readonly game: Game, readonly run: Run) {
    const g = game as Partial<Game>;
    this.mapId = g.world?.current?.id ?? g.player?.mapId ?? null;
  }

  // ------------------------------------------------------------------------------------------------ helpers
  get g(): Partial<Game> { return this.game as Partial<Game>; }
  map(): IMap | null {
    const w = this.g.world;
    if (!w || !this.mapId) return null;
    try { return w.map(this.mapId); } catch { return null; }
  }

  /** Tween k 0→1 over `seconds`; instant when skipping. */
  tween(seconds: number, set: (k: number) => void, ease = 'sine'): Promise<void> {
    if (this.run.skipping || !(seconds > 0)) { set(1); return Promise.resolve(); }
    return new Promise((resolve) => this.tweens.push({ t: 0, dur: seconds, set, ease: EASE[ease] ?? EASE.sine, resolve }));
  }

  /** World position of a target (px, feet/anchor). Unknown targets resolve to the local player or the map centre. */
  resolve(t: Target | undefined): { x: number; y: number } {
    const fallback = () => {
      const e = this.g.player?.entity;
      if (e) return { x: e.x, y: e.y };
      const m = this.map();
      return m ? { x: (m.width * TILE) / 2, y: (m.height * TILE) / 2 } : { x: 0, y: 0 };
    };
    if (t === undefined || t === null) return fallback();
    if (typeof t === 'string') {
      if (t === 'player') return fallback();
      if (t.startsWith('spot:')) return this.resolve({ spot: t.slice(5) });
      const a = this.actors.get(t);
      if (a) return { x: a.x, y: a.y };
      return this.resolve({ spot: t });
    }
    let p: { x: number; y: number } | null = null;
    if (typeof t.x === 'number' && typeof t.y === 'number') p = { x: t.x, y: t.y };
    else if (typeof t.tx === 'number' && typeof t.ty === 'number') p = { x: t.tx * TILE + TILE / 2, y: t.ty * TILE + TILE - 2 };
    else if (t.actor) { const a = this.actors.get(t.actor); if (a) p = { x: a.x, y: a.y }; }
    else if (t.spot) {
      const s = this.map()?.spot(t.spot);
      if (s) p = { x: s.tx * TILE + TILE / 2, y: s.ty * TILE + TILE - 2 };
    } else if (t.object) {
      const m = this.map();
      const o = m?.objectsOf(t.object)[0];
      if (o && m) {
        const def = this.g.world!.objectDef(o.type);
        const [w, h] = def.size ?? [1, 1];
        p = { x: (o.tx + w / 2) * TILE, y: (o.ty + h) * TILE };
      }
    }
    p ??= fallback();
    return { x: p.x + (typeof t === 'object' ? t.dx ?? 0 : 0), y: p.y + (typeof t === 'object' ? t.dy ?? 0 : 0) };
  }

  /** Clamp a camera centre so the view stays on the map. */
  clampCam(x: number, y: number): { x: number; y: number } {
    const m = this.map(), cam = this.g.camera;
    if (!m || !cam) return { x, y };
    const vw = cam.bounds.w || 480, vh = cam.bounds.h || 270;
    const W = m.width * TILE, H = m.height * TILE;
    const cx = W <= vw ? W / 2 : Math.min(W - vw / 2, Math.max(vw / 2, x));
    const cy = H <= vh ? H / 2 : Math.min(H - vh / 2, Math.max(vh / 2, y));
    return { x: cx, y: cy };
  }

  async holdCamera(): Promise<void> {
    const cam = this.g.camera;
    if (!cam || this.camHeld) return;
    this.camHeld = true;
    await cam.panTo(cam.x, cam.y, 0);
  }

  // ------------------------------------------------------------------------------------------------ actors
  addActor(id: string, init: Partial<Actor>): Actor {
    const a: Actor = {
      id, sheet: '', x: 0, y: 0, z: 0, facing: 'down', anim: 'idle', animT: 0, alpha: 1, scale: 1, flip: false, lit: true,
      layer: 'sorted', shadow: 'blob', bob: 0, light: null, emote: null, hidden: false, frame: null, cache: null, ...init,
    };
    this.actors.set(id, a);
    return a;
  }

  hideReal(kind: 'npc' | 'player', id?: string): void {
    const g = this.g;
    if (kind === 'player') { hideEntity(this.game, g.player?.entity); return; }
    if (!id) return;
    let e = g.systems?.has('npc') ? safe(() => g.systems!.get('npc').entity(id)) : undefined;
    if (!e) e = this.map()?.entities.find((en) => en.kind === 'npc' && (en.data.npc === id || en.data.id === id || en.data.def === id));
    hideEntity(this.game, e);
  }

  /** Hide every real villager entity on the map the local player is on (clones are not entities). */
  hideAllNpcs(): void {
    const m = this.g.world?.current ?? this.map();
    if (!m) return;
    for (const e of m.entities) if (e.kind === 'npc' && !e.local.hidden) hideEntity(this.game, e);
  }

  setMusic(id: string | null, fade?: number): void {
    const a = this.g.audio;
    if (!a) return;
    if (this.musicRestore === undefined) this.musicRestore = a.currentMusic;
    try { const ext = audioExt(this.game); if (ext) ext.pushMusic(id, { fade, key: 'cutscene' }); else a.music(id, { fade }); } catch { /* audio optional */ }
  }

  setZoom(scale: number | 'reset'): void {
    const r = this.g.renderer;
    if (!r) return;
    if (this.zoomRestore === null) this.zoomRestore = r.view.scale;
    try { r.setScale(scale === 'reset' ? this.zoomRestore : Math.max(1, Math.round(scale)), 'auto'); } catch { /* optional */ }
  }

  markFaded(black: boolean): void { this.faded = black; }

  /** Start blending a look in (`w` 0→1) over seconds; `null` blends back out. */
  async atmosphere(look: Partial<AtmosphereState> | null, seconds: number): Promise<void> {
    if (look) {
      if (!this.atmoBase) this.atmoBase = snapshotLook(atmosphere.state);
      const from = this.atmoLook && this.atmoW > 0 ? blendLook(this.atmoBase, this.atmoLook, this.atmoW) : null;
      if (from) { this.atmoBase = { ...this.atmoBase, ...from }; }
      this.atmoLook = { ...(this.atmoLook ?? {}), ...look };
      this.atmoW = 0;
      await this.tween(seconds, (k) => { this.atmoW = k; });
    } else if (this.atmoLook) {
      const w0 = this.atmoW;
      await this.tween(seconds, (k) => { this.atmoW = w0 * (1 - k); });
      this.atmoLook = null;
      atmosphere.override(null);
    }
  }

  // ------------------------------------------------------------------------------------------------ frame
  update(dt: number): void {
    if (this.hideNpcs) this.hideAllNpcs();
    // tweens
    if (this.tweens.length) {
      const done: Tween[] = [];
      for (const t of this.tweens) {
        t.t += dt;
        const k = this.run.skipping ? 1 : Math.min(1, t.t / t.dur);
        try { t.set(t.ease(k)); } catch { /* bad setter */ }
        if (k >= 1) done.push(t);
      }
      if (done.length) { this.tweens = this.tweens.filter((t) => !done.includes(t)); for (const t of done) t.resolve(); }
    }
    for (const a of this.actors.values()) {
      a.animT += dt;
      if (a.emote) { a.emote.t += dt; if (a.emote.t >= a.emote.dur) a.emote = null; }
    }
    // letterbox
    const lt = this.letterboxTarget;
    this.letterbox += Math.sign(lt - this.letterbox) * Math.min(Math.abs(lt - this.letterbox), dt * 3.2);
    // camera follow
    const cam = this.g.camera;
    if (cam && this.follow && this.camHeld) {
      const p = this.follow === 'player' ? this.resolve('player') : this.actors.get(this.follow);
      if (p) {
        const c = this.clampCam(p.x, p.y - 12);
        const k = this.run.skipping ? 1 : 1 - Math.exp(-dt * 5);
        cam.x += (c.x - cam.x) * k; cam.y += (c.y - cam.y) * k;
      }
    }
    // atmosphere
    if (this.atmoLook && this.atmoBase) atmosphere.override(blendLook(this.atmoBase, this.atmoLook, this.atmoW, this.atmoOut) as Partial<AtmosphereState>);
  }

  /** World-space drawing (draw hook on the scene's map). */
  drawWorld(map: IMap, r: IRenderer): void {
    if (map.id !== this.mapId) return;
    const sprites = this.g.sprites;
    const cmd = this.cmd;
    for (const a of this.actors.values()) {
      if (a.hidden || a.alpha <= 0.01 || !a.sheet) continue;
      const frame = a.frame ?? this.frameOf(a);
      const bob = a.bob ? Math.sin(this.run.time * 1.6 + a.x * 0.01) * a.bob : 0;
      cmd.sprite = a.sheet; cmd.frame = frame; cmd.x = a.x; cmd.y = a.y; cmd.sortY = a.y; cmd.layer = a.layer;
      cmd.alpha = a.alpha; cmd.flipX = a.cache?.flip ? !a.flip : a.flip; cmd.scaleX = a.scale; cmd.scaleY = a.scale;
      cmd.z = a.z + bob; cmd.lit = a.lit; cmd.shadow = a.shadow;
      r.sprite(cmd);
      if (a.light) r.light({ x: a.x, y: a.y + a.light.dy - a.z, radius: a.light.radius, color: a.light.color, intensity: a.light.intensity * Math.min(1, a.alpha * 1.4), flicker: a.light.flicker });
      if (a.emote && sprites) {
        const id = sprites.has(`ui.emote.${a.emote.id}`) ? `ui.emote.${a.emote.id}` : 'fx.cutscene.dots';
        const k = Math.min(1, a.emote.t / 0.18), out = Math.min(1, (a.emote.dur - a.emote.t) / 0.2);
        const head = this.headHeight(a);
        r.sprite({ sprite: id, x: a.x, y: a.y - head - a.z - 2 - (1 - k) * 4, layer: 'overhead', alpha: Math.max(0, Math.min(k, out)), lit: false, scaleX: 0.6 + 0.4 * k, scaleY: 0.6 + 0.4 * k, sortY: a.y + 999 });
      }
    }
    for (const L of this.lights.values()) if (L.intensity > 0.01 && L.radius > 1) r.light(L);
  }

  private headHeight(a: Actor): number {
    const f = this.g.sprites?.frame(a.sheet, 0);
    return f ? Math.min(f.h, 120) * a.scale : 32;
  }

  /** Current frame index of an actor's sheet for its anim + facing (cached per anim/facing change). */
  private frameOf(a: Actor): number {
    const sprites = this.g.sprites;
    if (!sprites) return 0;
    const key = `${a.sheet}|${a.anim}|${a.facing}`;
    if (!a.cache || a.cache.key !== key) {
      const names = [`${a.anim}.${a.facing}`, `${a.anim}_${a.facing}`];
      let anim: string | null = null, flip = false;
      for (const n of names) if (sprites.anim(a.sheet, n)) { anim = n; break; }
      if (!anim && a.facing === 'left' && sprites.anim(a.sheet, `${a.anim}.right`)) { anim = `${a.anim}.right`; flip = true; }
      if (!anim && sprites.anim(a.sheet, a.anim)) anim = a.anim;
      if (!anim && sprites.anim(a.sheet, `idle.${a.facing}`)) anim = `idle.${a.facing}`;
      if (!anim && sprites.anim(a.sheet, 'idle')) anim = 'idle';
      const n = sprites.frames(a.sheet).length;
      a.cache = { key, anim, flip, frame: n >= 4 && !anim ? FACING_FRAME[a.facing] : 0 };
    }
    const c = a.cache;
    if (!c.anim) return c.frame;
    const def = sprites.anim(a.sheet, c.anim);
    if (!def || !def.frames.length) return 0;
    const i = Math.floor(a.animT * def.fps);
    return def.frames[def.loop === false ? Math.min(def.frames.length - 1, i) : i % def.frames.length];
  }

  /** Seconds a (non-looping) anim of an actor lasts, or 0. */
  animSeconds(a: Actor, anim: string): number {
    const s = this.g.sprites;
    const def = s?.anim(a.sheet, `${anim}.${a.facing}`) ?? s?.anim(a.sheet, anim);
    return def && def.fps > 0 ? def.frames.length / def.fps : 0;
  }

  /** Screen-space drawing: letterbox, whisper, card, skip hint. Called from the stage screen. */
  drawUi(f: UiFrame): void {
    const bar = Math.round(Math.max(14, f.h * 0.1) * this.letterbox);
    if (bar > 0) {
      f.draw.rect(0, 0, f.w, bar, [0.02, 0.02, 0.05, 1]);
      f.draw.rect(0, f.h - bar, f.w, bar, [0.02, 0.02, 0.05, 1]);
    }
    const s = f.safe;
    if (this.whisper && this.whisper.alpha > 0.01) {
      // lower third, over a soft dark band: heard more in the chest than the ear
      const w = this.whisper;
      const ww = Math.min(300, s.w - 40), wx = Math.round(s.x + (s.w - ww) / 2);
      const lines = w.text.split('\n').length;
      const y = Math.round(f.h - bar - 14 - lines * 12);
      for (let i = 0; i < 6; i++) {
        const k = 1 - i / 6;
        f.draw.rect(0, y - 6 - i * 2, f.w, lines * 12 + 10 + i * 4, [0.01, 0.03, 0.06, 0.11 * k * w.alpha]);
      }
      f.text(w.text, wx, y, { align: 'center', wrap: ww, color: 'spirit.3', shadow: 'ink.0', alpha: w.alpha, lineHeight: 12 });
      if (w.speaker) f.text(w.speaker, wx, y - 12, { align: 'center', wrap: ww, font: 'small', color: 'spirit.1', shadow: 'ink.0', alpha: w.alpha * 0.8 });
    }
    if (this.card && this.card.alpha > 0.01) {
      // a vignette card in the lower part of the frame, so what it describes stays in view above it
      const c = this.card, cw = Math.min(260, s.w - 40);
      const tt = f.measure(c.title, { wrap: cw - 16, font: 'title' }).h;
      const th = c.text ? f.measure(c.text, { wrap: cw - 24, lineHeight: 11 }).h : 0;
      const ch = 12 + tt + (th ? th + 6 : 0) + 6;
      const x = Math.round(s.x + (s.w - cw) / 2), y = Math.round(Math.min(s.y + s.h * 0.58, f.h - bar - ch - 6));
      const A = c.alpha;
      f.draw.rect(x - 2, y - 2, cw + 4, ch + 4, [0.04, 0.08, 0.12, 0.55 * A]);
      f.panel({ x, y, w: cw, h: ch }, 'dark');
      if (c.icon) f.sprite(c.icon, x + 10, y + 10, { alpha: A });
      f.text(c.title, x + 8, y + 7, { align: 'center', wrap: cw - 16, font: 'title', color: 'spirit.3', alpha: A, shadow: 'ink.0' });
      if (c.text) f.text(c.text, x + 12, y + 8 + tt + 6, { align: 'center', wrap: cw - 24, color: 'paper.4', alpha: A, lineHeight: 11 });
    }
    if (this.skippable && this.skipHold > 0.02) {
      const w = 54, x = f.w - w - 8, y = Math.max(2, Math.round((Math.max(10, bar) - 10) / 2));
      f.text('skip', x - 4, y + 1, { align: 'right', font: 'small', color: 'paper.3', alpha: 0.85 });
      f.draw.rect(x, y + 3, w, 3, [1, 1, 1, 0.15]);
      f.draw.rect(x, y + 3, Math.round(w * Math.min(1, this.skipHold / HOLD_TO_SKIP)), 3, [0.6, 0.95, 0.92, 0.9]);
    } else if (this.skippable && this.run.time > 0.8 && bar > 8) {
      // visible the whole scene (brighter at first), worded for the device in hand
      const t = skipHint(this.game);
      const a = this.run.time < 6 ? 0.75 : 0.4;
      f.text(t, f.w - 8, Math.round((bar - 8) / 2), { align: 'right', font: 'small', color: 'paper.2', alpha: a });
    }
  }

  /** Tear the theatre down: actors, hidden entities, camera, atmosphere, zoom, music, fade. */
  dispose(): void {
    for (const t of this.tweens) { try { t.set(1); } catch { /* ignore */ } t.resolve(); }
    this.tweens = [];
    this.actors.clear();
    this.lights.clear();
    showAll(this.game);
    const g = this.g;
    if (this.camHeld) { try { g.camera?.follow(null); } catch { /* optional */ } }
    if (this.atmoLook) atmosphere.override(null);
    if (this.zoomRestore !== null) { try { g.renderer?.setScale(this.zoomRestore, 'auto'); } catch { /* optional */ } }
    if (this.musicRestore !== undefined) { try { const ext = audioExt(this.game); if (ext) ext.popMusic('cutscene', { fade: 2 }); else g.audio?.music(this.musicRestore, { fade: 2 }); } catch { /* optional */ } }
    if (this.faded) { void g.fx?.fade('clear', 0.4); }
  }
}

export const HOLD_SKIP_SECONDS = HOLD_TO_SKIP;

function safe<T>(fn: () => T): T | undefined { try { return fn(); } catch { return undefined; } }

/** Read a JSON-ish number field. */
export const num = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
export const jsonOf = (v: unknown): Json => (v === undefined ? null : (v as Json));

/** "hold … to skip" for the current input device (the confirm binding on keyboards, A on pads, a finger on touch). */
export function skipHint(game: Game): string {
  const inp = game.input as (Game['input'] & { bindings?(): Record<string, string[]> }) | undefined;
  const mode = inp?.mode ?? 'kbm';
  if (mode === 'touch') return 'hold a finger down to skip';
  if (mode === 'gamepad') return 'hold [A] to skip';
  let key = 'E';
  try {
    const code = inp?.bindings?.().interact?.find((c) => c.startsWith('Key') || c.startsWith('Digit') || c === 'Space' || c === 'Enter');
    if (code) key = code.replace(/^Key|^Digit/, '');
  } catch { /* default */ }
  return `hold [${key}] to skip`;
}
