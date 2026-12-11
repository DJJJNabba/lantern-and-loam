/**
 * The WebGL2 renderer (implements IRenderer from src/core/render.ts).
 *
 * Frame: begin() -> sprite()/light()/overlay() -> end(); then UI calls (flushed by end(), present() or a microtask).
 * GPU passes (world passes at low "world" resolution, composite at device resolution):
 *   water -> ground -> [water resolve] -> detail -> [shadow mask + apply] -> sorted/overhead/fx -> glow
 *   -> lights (light + halo MRT) -> bloom chain -> composite -> overlay -> UI
 */
import type { AtlasData, Frame } from '@/core/art';
import type { AtmosphereState, CameraState, IRenderer, Layer, LightCmd, RenderQuality, SpriteCmd, UiDraw } from '@/core/render';
import type { RGB, Vec2 } from '@/core/types';
import { DEFAULT_ATMOSPHERE } from './atmosphere-default';
import { copyInstance, F_BLOB, F_CAST, F_DYNPAL, F_OUTLINE, F_UNLIT, F_WET, FLOATS, InstanceList, stableOrder } from './batch';
import { FrameResolver } from './frames';
import type { Program } from './gl-util';
import { buildAtlasLayers, buildPaletteLut, planAtlasLayers } from './palette-lut';
import { LIGHT_FLOATS, Pipeline } from './pipeline';
import { detectTouch, pickUiScale, pickWorldScale } from './scale';
import { autoQualityStep, BENCH_FRAMES, benchmarkLevel, type AutoQualityState } from './quality';
import { WorldTargets } from './targets';
import { bloomPass, blitCompositePass, compositePass, shadowApplyPass, waterResolvePass } from './post-passes';
import { GpuTimer } from './gpu-timer';
import { UiBatch, type UiHost } from './ui-draw';
import { setPageMap, writeInstance } from './writer';
import { cullLights, LIGHT_BUDGET } from './lights';

const MARGIN = 4;
const MAGENTA: RGB = [1, 0.25, 0.9];
const CLEAR_ALBEDO = new Float32Array([0.07, 0.06, 0.1, 1]);
const CLEAR_ZERO = new Float32Array([0, 0, 0, 0]);

export interface RendererOptions {
  quality?: Partial<RenderQuality>;
  /** Force touch-style scale policy (null = detect). */
  touch?: boolean | null;
}


export class Renderer implements IRenderer, UiHost {
  readonly canvas: HTMLCanvasElement;
  readonly view = { w: 1, h: 1, scale: 2 };
  readonly uiView = { w: 400, h: 216, scale: 1 };
  readonly ui: UiDraw;
  readonly quality: RenderQuality = { bloom: true, shadows: true, water: true, fog: true, clouds: true, auto: true };
  time = 0;
  readonly stats = {
    drawCalls: 0, sprites: 0, lights: 0, frameMs: 0, cpuMs: 0, lightsSubmitted: 0, qualityLevel: 0,
    /** Per-pass GPU ms (EMA) while `gpuTiming` is on (EXT_disjoint_timer_query_webgl2). */
    gpu: {} as Record<string, number>,
    /** Resolutions this frame: device px, world target px, composite sub-pixels per world px (m = scale: direct). */
    res: { devW: 0, devH: 0, tw: 0, th: 0, scale: 0, m: 0 },
  };
  /**
   * Phones (devicePixelRatio > compositeCap) composite lighting / fog / bloom / grade at <= compositeCap px per CSS px
   * (m sub-pixels per world pixel) and blit that to the canvas with world-pixel-exact edges. On for auto and low
   * quality, off for high. See README "Reduced composite".
   */
  reduceComposite = true;
  compositeCap = 2;
  /**
   * Readability floor 0..0.6: the composite never lights a pixel below this (caves). The depths owner tunes it per
   * floor; an atmosphere state may also carry `ambientFloor` (the larger wins). Default 0 (off).
   */
  ambientFloor = 0;
  /** Max point lights drawn per frame (ARCHITECTURE §6 budget); extra lights are merged / culled nearest-first. */
  lightBudget = LIGHT_BUDGET;
  readonly frames = new FrameResolver();
  /** Last initialisation error (e.g. no WebGL2); the renderer then accepts calls and draws nothing. */
  error: string | null = null;

  private gl: WebGL2RenderingContext | null = null;
  private pipe: Pipeline | null = null;
  private targets: WorldTargets | null = null;
  private lost = false;
  private atlas: AtlasData | null = null;
  private uiBatch: UiBatch;

  private worldScaleSetting: number | 'auto' = 'auto';
  private uiScaleSetting: number | 'auto' = 'auto';
  private touchHint: boolean | null = null;
  private devW = 0;
  private devH = 0;
  private dpr = 0;
  private scaleDirty = true;

  private atm: AtmosphereState = DEFAULT_ATMOSPHERE;
  private viewLeft = 0;
  private viewTop = 0;
  private originX = 0;
  private originY = 0;
  private fracX = 0;
  private fracY = 0;
  private tw = 1;
  private th = 1;

  private readonly lists: Record<Layer, InstanceList> = {
    water: new InstanceList(), ground: new InstanceList(2048), detail: new InstanceList(), shadow: new InstanceList(),
    sorted: new InstanceList(2048), overhead: new InstanceList(), fx: new InstanceList(), glow: new InstanceList(),
  };
  private readonly shadowList = new InstanceList(1024);
  private readonly overlayList = new InstanceList(256);
  private gpu = new Float32Array(4096 * FLOATS);
  private order: Int32Array = new Int32Array(2048);
  private lightData = new Float32Array(64 * LIGHT_FLOATS);
  private lightCount = 0;

  private sRowA = 0;
  private sRowB = 0;
  private sMix = 0;
  private winRow = -1;
  private sunX = 0;
  private sunY = 1;
  private castLen = 0;
  private castAlpha = 0;
  private blobAlpha = 0.3;
  private fog = 0;

  private inFrame = false;
  private uiScheduled = false;
  private readonly t0 = performance.now();
  private frameStart = 0;
  private lastBegin = 0;
  private probeFrames = 0;
  private slowFrames = 0;
  private autoLevel = 0;
  private renderErrors = 0;
  /** Auto quality: seconds of slow / recovered frames, seconds needed to restore (backs off on relapse). */
  private slowFor = 0;
  private goodFor = 0;
  private recoverNeed = 5;
  private restoredAt = -1e9;
  private atlasBytes = 0;
  private atlasLayers = 0;
  private wetFrames = new WeakMap<object, boolean>();
  private timer: GpuTimer | null = null;
  private timing = false;
  /** Seconds of benchmark left (auto quality decides quickly at start / after benchmark()). */
  private benchLeft = 0;
  private benchSamples: number[] = [];
  /** The frame loop is idling (frames throttled on purpose): its frame intervals say nothing about the device. */
  isIdle: () => boolean = () => false;

  constructor(canvas: HTMLCanvasElement, opts: RendererOptions = {}) {
    this.canvas = canvas;
    this.uiBatch = new UiBatch(this);
    this.ui = this.uiBatch;
    if (opts.quality) Object.assign(this.quality, opts.quality);
    if (opts.touch !== undefined) this.touchHint = opts.touch;
    canvas.addEventListener('webglcontextlost', this.onLost, false);
    canvas.addEventListener('webglcontextrestored', this.onRestored, false);
    this.initGl();
    this.syncSize();
    this.benchmark();
  }

  // ------------------------------------------------------------------ lifecycle

  private initGl(): void {
    try {
      const gl = this.gl ?? this.canvas.getContext('webgl2', {
        alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: true,
        preserveDrawingBuffer: false, powerPreference: 'high-performance',
      });
      if (!gl) { this.error = 'WebGL2 is not available'; return; }
      this.gl = gl;
      this.pipe = new Pipeline(gl);
      this.targets = new WorldTargets(gl, this.pipe.floatLight);
      this.timer = new GpuTimer(gl);
      this.timer.enabled = this.timing;
      this.uploadAtlas();
      this.error = null;
    } catch (e) {
      this.error = (e as Error).message;
      this.pipe = null;
      this.targets = null;
      console.error(this.error);
    }
  }

  private onLost = (e: Event): void => {
    e.preventDefault();
    this.lost = true;
    this.pipe = null;
    this.targets?.forget();
    this.targets = null;
    this.timer?.reset();
  };

  private onRestored = (): void => {
    this.lost = false;
    this.initGl();
    this.scaleDirty = true;
  };

  destroy(): void {
    this.canvas.removeEventListener('webglcontextlost', this.onLost);
    this.canvas.removeEventListener('webglcontextrestored', this.onRestored);
    this.targets?.dispose();
    this.pipe = null;
    this.targets = null;
  }

  // ------------------------------------------------------------------ atlas / scale / quality

  setAtlas(atlas: AtlasData): void {
    this.atlas = atlas ?? null;
    this.uploadAtlas();
  }

  private uploadAtlas(): void {
    try {
      const lut = buildPaletteLut(this.atlas?.palette);
      const maxSize = this.pipe?.maxTexSize ?? 8192;
      const layers = planAtlasLayers(this.atlas ?? undefined, maxSize);
      this.frames.setAtlas(this.atlas, lut.index, lut.rows, layers.builtinLayer);
      setPageMap(layers.map);
      this.atlasBytes = layers.bytes; this.atlasLayers = layers.layers;
      this.wetFrames = new WeakMap();
      if (this.pipe && !this.lost) {
        // GPU repack (no 16 M-texel CPU loop at boot); the CPU path stays as the fallback
        try { this.pipe.setAtlasPages(layers, this.atlas?.pages ?? []); }
        catch (e) { console.warn('[render] GPU atlas upload failed, using the CPU path', e); this.pipe.setAtlas(buildAtlasLayers(this.atlas ?? undefined, maxSize)); }
        this.pipe.setPalette(lut);
      }
    } catch (e) {
      console.error('[render] setAtlas failed', e);
    }
  }

  palRow(id: string): number { return this.frames.palRow(id); }

  missing(): string[] { return [...this.frames.missing]; }

  setScale(world: number | 'auto', ui: number | 'auto'): void {
    this.worldScaleSetting = world;
    this.uiScaleSetting = ui;
    this.scaleDirty = true;
    this.syncSize();
  }

  setTouch(touch: boolean | null): void {
    this.touchHint = touch;
    this.scaleDirty = true;
    this.syncSize();
  }

  setQuality(q: Partial<RenderQuality>): void {
    // switching (back) to auto starts from full quality; the probe steps down again if frames are slow
    if (q.auto === true && !this.quality.auto) {
      Object.assign(this.quality, { bloom: true, shadows: true, water: true, fog: true, clouds: true });
      this.autoLevel = 0; this.slowFor = 0; this.goodFor = 0; this.recoverNeed = 5;
    }
    for (const k of ['bloom', 'shadows', 'water', 'fog', 'clouds', 'auto'] as const) {
      const v = q[k];
      if (typeof v === 'boolean') this.quality[k] = v;
    }
    this.stats.qualityLevel = this.quality.auto ? this.autoLevel : !this.quality.bloom && !this.quality.fog ? 2 : 0;
  }

  /**
   * Settings key `gfx.quality`: 'low' = no bloom / fog / cloud passes (and no cast shadows), 'high' = everything,
   * 'auto' (default) = high, stepping to low after 3 s of slow frames (> 26 ms) and back after a stable recovery.
   */
  setQualityMode(mode: 'auto' | 'low' | 'high'): void {
    this.reduceComposite = mode !== 'high';
    if (mode === 'low') this.setQuality({ auto: false, bloom: false, clouds: false, fog: false, shadows: false, water: true });
    else if (mode === 'high') this.setQuality({ auto: false, bloom: true, clouds: true, fog: true, shadows: true, water: true });
    else this.setQuality({ auto: true });
  }

  /** Per-pass GPU timing into `stats.gpu` (debug / perf probes; needs EXT_disjoint_timer_query_webgl2). */
  get gpuTiming(): boolean { return this.timing; }
  set gpuTiming(on: boolean) {
    this.timing = on;
    if (this.timer) this.timer.enabled = on;
    if (!on) for (const k in this.stats.gpu) delete this.stats.gpu[k];
  }

  /** Composite sub-pixels per world pixel this frame (= world scale: composite straight to the canvas). */
  private subPixels(): number {
    const S = this.view.scale;
    if (!this.reduceComposite || !(this.dpr > this.compositeCap)) return S;
    return Math.max(1, Math.min(S, Math.floor((S * this.compositeCap) / this.dpr)));
  }

  /** Estimated GPU texture memory in bytes (atlas array + world targets). */
  memory(): { atlas: number; atlasLayers: number; targets: number; total: number } {
    const targets = this.targets?.bytes?.() ?? 0;
    return { atlas: this.atlasBytes, atlasLayers: this.atlasLayers, targets, total: this.atlasBytes + targets };
  }

  /** Match the drawing buffer to the canvas' CSS size x devicePixelRatio and recompute scales when needed. */
  private syncSize(): void {
    const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
    let w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    let W: number, H: number;
    if (w > 0 && h > 0) { W = Math.max(1, Math.round(w * dpr)); H = Math.max(1, Math.round(h * dpr)); }
    else { W = Math.max(1, this.canvas.width); H = Math.max(1, this.canvas.height); }
    if (this.canvas.width !== W) this.canvas.width = W;
    if (this.canvas.height !== H) this.canvas.height = H;
    if (W === this.devW && H === this.devH && dpr === this.dpr && !this.scaleDirty) return;
    this.devW = W; this.devH = H; this.dpr = dpr; this.scaleDirty = false;
    const touch = this.touchHint ?? detectTouch();
    const S = this.worldScaleSetting === 'auto' ? pickWorldScale(H, touch) : Math.max(1, Math.round(this.worldScaleSetting));
    const U = this.uiScaleSetting === 'auto' ? pickUiScale(W, H, touch) : Math.max(1, Math.round(this.uiScaleSetting));
    this.view.scale = S; this.view.w = W / S; this.view.h = H / S;
    this.uiView.scale = U; this.uiView.w = Math.floor(W / U); this.uiView.h = Math.floor(H / U);
  }

  // ------------------------------------------------------------------ frame API

  begin(camera: CameraState, atmosphere: AtmosphereState): void {
    const now = performance.now();
    this.frameStart = now;
    this.probe(now);
    this.time = (now - this.t0) / 1000;
    this.inFrame = true;
    this.atm = atmosphere ?? DEFAULT_ATMOSPHERE;
    this.syncSize();
    const S = this.view.scale;
    const cx = (Number.isFinite(camera?.x) ? camera.x : 0) + (camera?.ox || 0);
    const cy = (Number.isFinite(camera?.y) ? camera.y : 0) + (camera?.oy || 0);
    const left = cx - this.devW / (2 * S), top = cy - this.devH / (2 * S);
    let ix = Math.floor(left), fx = Math.round((left - ix) * S) / S;
    if (fx >= 1) { ix += 1; fx -= 1; }
    let iy = Math.floor(top), fy = Math.round((top - iy) * S) / S;
    if (fy >= 1) { iy += 1; fy -= 1; }
    this.viewLeft = ix + fx; this.viewTop = iy + fy;
    this.originX = ix - MARGIN; this.originY = iy - MARGIN;
    this.fracX = fx + MARGIN; this.fracY = fy + MARGIN;
    this.tw = Math.ceil(this.devW / S) + 1 + 2 * MARGIN;
    this.th = Math.ceil(this.devH / S) + 1 + 2 * MARGIN;

    for (const k in this.lists) this.lists[k as Layer].reset();
    this.shadowList.reset();
    this.overlayList.reset();
    this.lightCount = 0;
    this.stats.sprites = 0;
    this.stats.lights = 0;

    const a = this.atm;
    this.frames.setSeasonRow(a.seasonRow ?? '');
    this.sRowA = this.frames.palRow(a.seasonRow);
    this.sRowB = a.seasonRowNext ? this.frames.palRow(a.seasonRowNext) : this.sRowA;
    this.sMix = a.seasonRowNext ? Math.min(1, Math.max(0, a.seasonMix ?? 0)) : 0;
    this.winRow = this.frames.palIndex.get('windows.lit') ?? -1;
    if (a.indoor) {
      this.sunX = 0; this.sunY = 1; this.castLen = 0.15; this.castAlpha = 0.3;
    } else {
      const l = Math.hypot(a.sunDir?.x ?? 0, a.sunDir?.y ?? 0) || 1;
      this.sunX = (a.sunDir?.x ?? 0) / l; this.sunY = (a.sunDir?.y ?? 1) / l;
      this.castLen = Math.max(0, a.shadowLength ?? 0);
      this.castAlpha = Math.min(1, Math.max(0, a.shadowAlpha ?? 0));
    }
    this.blobAlpha = 0.34 + 0.3 * this.castAlpha;
    this.fog = this.quality.fog && !a.indoor ? Math.min(1, Math.max(0, a.fogDensity ?? 0)) : 0;
  }

  sprite(cmd: SpriteCmd): void {
    if (!this.inFrame || !cmd) return;
    const x = cmd.x, y = cmd.y;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const fr = this.frames;
    const f = fr.resolve(cmd.sprite, cmd.frame ?? 0);
    const layer = cmd.layer && this.lists[cmd.layer] ? cmd.layer : 'sorted';
    const z = cmd.z ?? 0;
    const sxb = cmd.scaleX ?? 1, syb = cmd.scaleY ?? 1;
    const sx = cmd.flipX ? -sxb : sxb;
    const meta = f.meta;
    const sway = cmd.sway ?? (typeof meta?.sway === 'number' ? meta.sway : 0);
    const smax = Math.max(Math.abs(sxb), Math.abs(syb));
    const ext = (Math.max(f.w, f.h) + 2) * smax + Math.abs(sway) + 2;
    const cl = this.originX, ct = this.originY, cr = cl + this.tw, cb = ct + this.th;
    const phase = cmd.swayPhase ?? (x * 0.37 + y * 0.11);
    const alpha = cmd.alpha ?? 1;

    let rowA = 0, rowB = 0, mix = 0, flags = 0;
    if (cmd.pal !== undefined) { rowA = rowB = fr.palRow(cmd.pal); }
    else if (meta?.seasonal) { rowA = this.sRowA; rowB = this.sRowB; mix = this.sMix; flags |= F_DYNPAL; }
    else flags |= F_DYNPAL;
    if (cmd.lit === false) flags |= F_UNLIT;
    if (layer === 'ground' && this.isWet(f)) flags |= F_WET;
    const outline = cmd.outline && cmd.outline[3] > 0 ? cmd.outline : null;
    if (outline) flags |= F_OUTLINE;
    const tint = f === fr.placeholder ? MAGENTA : cmd.tint;

    if (!(x + ext < cl || x - ext > cr || y + ext < ct || y - ext - z > cb)) {
      if (layer === 'shadow') {
        writeInstance(this.shadowList, 0, f, x, y, 0, sway, f.ax, f.ay, sx, syb, 0, alpha, 0, phase, undefined, 0, 0, 0, 0, null);
      } else {
        writeInstance(this.lists[layer], cmd.sortY ?? y, f, x, y, z, sway, f.ax, f.ay, sx, syb, cmd.rot ?? 0, alpha, cmd.flash ?? 0, phase, tint, flags, rowA, rowB, mix, outline);
      }
      this.stats.sprites++;
    }

    if (layer === 'shadow' || layer === 'glow' || layer === 'water' || !this.quality.shadows) return;
    const mode = cmd.shadow ?? meta?.shadow ?? 'none';
    if (mode === 'none') return;
    const zf = 1 / (1 + Math.max(0, z) / 24);
    if (mode === 'cast' && this.castAlpha > 0.02 && this.castLen > 0.01) {
      const len = f.h * Math.abs(syb) * this.castLen + 4;
      const e2 = ext + len;
      if (x + e2 < cl || x - e2 > cr || y + e2 < ct || y - e2 > cb) return;
      writeInstance(this.shadowList, 0, f, x, y, 0, sway, f.ax, f.ay, sx, syb, 0, this.castAlpha * alpha * zf, 0, phase, undefined, F_CAST, 0, 0, 0, null);
    } else {
      if (x + ext < cl || x - ext > cr || y + ext < ct || y - ext > cb) return;
      const rx = Math.max(3, f.w * Math.abs(sxb) * 0.42) * (1 - Math.min(0.5, Math.max(0, z) / 48));
      const ry = Math.max(1.5, rx * 0.45);
      writeInstance(this.shadowList, 0, f, x, y + 0.5, 0, 0, 0, 0, rx, ry, 0, this.blobAlpha * alpha * zf, 0, 0, undefined, F_BLOB, 0, 0, 0, null);
    }
  }

  light(cmd: LightCmd): void {
    if (!this.inFrame || !cmd) return;
    const { x, y } = cmd;
    let r = cmd.radius;
    if (!Number.isFinite(x) || !Number.isFinite(y) || !(r > 0)) return;
    const fl = Math.min(1, Math.max(0, cmd.flicker ?? 0));
    let inten = cmd.intensity ?? 1;
    if (fl > 0) {
      const s = x * 0.131 + y * 0.293, t = this.time;
      const n = Math.sin(t * 9.1 + s) * 0.5 + Math.sin(t * 15.7 + s * 2.3) * 0.3 + Math.sin(t * 3.3 + s * 0.7) * 0.2;
      inten *= 1 - fl * (0.16 + 0.16 * n);
      r *= 1 - fl * 0.035 * (n + 1);
    }
    r *= 1 + this.fog * 0.3;
    const halo = r * (1.3 + this.fog * 1.5);
    const cl = this.originX, ct = this.originY;
    if (x + halo < cl || x - halo > cl + this.tw || y + halo < ct || y - halo > ct + this.th) return;
    if ((this.lightCount + 1) * LIGHT_FLOATS > this.lightData.length) {
      const d = new Float32Array(this.lightData.length * 2); d.set(this.lightData); this.lightData = d;
    }
    const o = this.lightCount++ * LIGHT_FLOATS, d = this.lightData;
    d[o] = x; d[o + 1] = y; d[o + 2] = r; d[o + 3] = halo;
    d[o + 4] = cmd.color?.[0] ?? 1; d[o + 5] = cmd.color?.[1] ?? 1; d[o + 6] = cmd.color?.[2] ?? 1; d[o + 7] = inten;
    this.stats.lights++;
  }

  /** Ground art that is mostly shallow water (paddies; any sprite with `meta.wet`): its watery pixels reflect. */
  private isWet(f: Frame): boolean {
    let w = this.wetFrames.get(f);
    if (w === undefined) {
      const m = f.meta as { wet?: unknown } | undefined;
      w = m?.wet !== undefined ? !!m.wet : f.sprite.startsWith('terrain.paddy');
      this.wetFrames.set(f, w);
    }
    return w;
  }

  overlay(cmd: SpriteCmd): void {
    if (!this.inFrame || !cmd || !Number.isFinite(cmd.x) || !Number.isFinite(cmd.y)) return;
    const fr = this.frames;
    const f = fr.resolve(cmd.sprite, cmd.frame ?? 0);
    const sxb = cmd.scaleX ?? 1, syb = cmd.scaleY ?? 1;
    const row = cmd.pal !== undefined ? fr.palRow(cmd.pal) : 0;
    const outline = cmd.outline && cmd.outline[3] > 0 ? cmd.outline : null;
    writeInstance(this.overlayList, 0, f, cmd.x, cmd.y - (cmd.z ?? 0), 0, 0, f.ax, f.ay, cmd.flipX ? -sxb : sxb, syb, cmd.rot ?? 0, cmd.alpha ?? 1, cmd.flash ?? 0, 0,
      f === fr.placeholder ? MAGENTA : cmd.tint, outline ? F_OUTLINE : 0, row, row, 0, outline);
  }

  end(): void {
    if (!this.inFrame) return;
    this.inFrame = false;
    if (this.gl && this.pipe && this.targets && !this.lost && !this.gl.isContextLost() && this.programsReady()) {
      try { this.render(); }
      catch (e) { if (this.renderErrors++ < 3) console.error('[render] frame failed', e); }
    }
    this.present();
    this.stats.cpuMs = performance.now() - this.frameStart;
  }

  /** Flush queued UI draws now (end() and a microtask do this automatically). */
  present(): void {
    const ui = this.uiBatch;
    if (ui.list.count === 0) { ui.reset(); return; }
    if (this.gl && this.pipe && !this.lost && !this.gl.isContextLost() && this.programsReady()) {
      if (this.devW === 0) this.syncSize();
      try { this.drawUi(); } catch (e) { if (this.renderErrors++ < 3) console.error('[render] ui failed', e); }
    }
    ui.reset();
  }

  /** Programs are compiled asynchronously (Pipeline); the first frame checks them. A failure disables rendering. */
  private programsReady(): boolean {
    try { this.pipe!.finish(); return true; }
    catch (e) {
      this.error = (e as Error).message;
      console.error(this.error);
      this.pipe = null;
      this.targets?.dispose();
      this.targets = null;
      return false;
    }
  }

  uiTouched(): void {
    if (this.inFrame || this.uiScheduled) return;
    this.uiScheduled = true;
    queueMicrotask(() => { this.uiScheduled = false; this.present(); });
  }

  // ------------------------------------------------------------------ coordinates

  screenToWorld(clientX: number, clientY: number): Vec2 {
    const d = this.clientToDevice(clientX, clientY);
    return { x: this.viewLeft + d.x / this.view.scale, y: this.viewTop + d.y / this.view.scale };
  }

  screenToUi(clientX: number, clientY: number): Vec2 {
    const d = this.clientToDevice(clientX, clientY);
    return { x: d.x / this.uiView.scale, y: d.y / this.uiView.scale };
  }

  worldToUi(x: number, y: number): Vec2 {
    const S = this.view.scale, U = this.uiView.scale;
    return { x: ((x - this.viewLeft) * S) / U, y: ((y - this.viewTop) * S) / U };
  }

  private clientToDevice(cx: number, cy: number): Vec2 {
    const r = this.canvas.getBoundingClientRect();
    const kx = r.width > 0 ? this.devW / r.width : 1, ky = r.height > 0 ? this.devH / r.height : 1;
    return { x: (cx - r.left) * kx, y: (cy - r.top) * ky };
  }

  // ------------------------------------------------------------------ auto quality

  /**
   * Auto quality: decide from a short benchmark (~1 s of frames, see quality.ts benchmarkLevel) instead of waiting for
   * the slow-frame timer. Called at construction and by the provider at every session start.
   */
  benchmark(): void {
    this.benchLeft = BENCH_FRAMES;
    this.benchSamples.length = 0;
  }

  private probe(now: number): void {
    const dt = this.lastBegin ? now - this.lastBegin : 0;
    this.lastBegin = now;
    if (dt <= 0 || dt > 250) return;
    // throttled (idle) frames are slow on purpose: they say nothing about the device
    let idle = false;
    try { idle = this.isIdle(); } catch { idle = false; }
    if (idle) return;
    this.stats.frameMs = this.stats.frameMs ? this.stats.frameMs * 0.95 + dt * 0.05 : dt;
    this.probeFrames++;
    if (!this.quality.auto) return;
    if (this.benchLeft > 0) {
      this.benchSamples.push(dt);
      if (--this.benchLeft === 0) {
        const lv = benchmarkLevel(this.benchSamples, this.autoLevel);
        if (lv !== this.autoLevel) { this.setAutoLevel(lv); this.restoredAt = now / 1000; }
        this.probeFrames = 60;
      }
      return;
    }
    if (this.probeFrames < 120) return;
    const step = autoQualityStep(this.autoState(), this.stats.frameMs, dt / 1000, now / 1000);
    this.slowFor = step.slowFor; this.goodFor = step.goodFor; this.recoverNeed = step.recoverNeed; this.restoredAt = step.restoredAt;
    if (step.level !== this.autoLevel) this.setAutoLevel(step.level);
  }

  private setAutoLevel(level: number): void {
    this.autoLevel = level;
    this.quality.bloom = this.quality.fog = this.quality.clouds = level < 1;
    this.quality.shadows = level < 2;
    this.stats.qualityLevel = level;
    this.probeFrames = 60;
    this.stats.frameMs = 0;
    this.slowFor = 0; this.goodFor = 0;
  }
  private autoState(): AutoQualityState {
    return { level: this.autoLevel, slowFor: this.slowFor, goodFor: this.goodFor, recoverNeed: this.recoverNeed, restoredAt: this.restoredAt };
  }

  // ------------------------------------------------------------------ GPU passes

  private useSprite(p: Program, originX: number, originY: number, w: number, h: number, world: boolean): void {
    const gl = this.gl!, pipe = this.pipe!, a = this.atm, u = p.u;
    gl.useProgram(p.prog);
    gl.uniform2f(u.uOrigin, originX, originY);
    gl.uniform2f(u.uSize, w, h);
    if (u.uTime) gl.uniform1f(u.uTime, this.time);
    if (u.uWind) gl.uniform2f(u.uWind, a.wind ?? 0, a.gust ?? 0);
    if (u.uSun) gl.uniform3f(u.uSun, this.sunX, this.sunY, this.castLen);
    if (u.uSnap) gl.uniform1f(u.uSnap, 1);
    if (u.uWinRow) gl.uniform1i(u.uWinRow, world ? this.winRow : -1);
    if (u.uWinGlow) gl.uniform1f(u.uWinGlow, world ? Math.min(1, Math.max(0, a.windowGlow ?? 0)) : 0);
    pipe.tex(p, 'uAtlas', 0, pipe.atlasTex, gl.TEXTURE_2D_ARRAY);
    pipe.tex(p, 'uPal', 1, pipe.palTex);
  }

  /** Instance assembly cursor (instances) for put / putSorted (no per-frame closures). */
  private off = 0;

  private put(list: InstanceList): number {
    const s = this.off;
    if (list.count) this.gpu.set(list.data.subarray(0, list.count * FLOATS), s * FLOATS);
    this.off += list.count;
    return s;
  }

  private putSorted(list: InstanceList): number {
    const s = this.off, n = list.count;
    if (n) {
      this.order = stableOrder(list.keys, n, this.order);
      const ord = this.order, src = list.data, dst = this.gpu;
      for (let i = 0; i < n; i++) copyInstance(src, ord[i], dst, (s + i) * FLOATS);
    }
    this.off += n;
    return s;
  }

  private render(): void {
    const gl = this.gl!, pipe = this.pipe!, T = this.targets!, a = this.atm, q = this.quality, tm = this.timer;
    T.ensure(this.tw, this.th);
    pipe.drawCalls = 0;
    const L = this.lists;
    if (tm && this.timing) { tm.poll(); Object.assign(this.stats.gpu, tm.ms); }

    // Assemble all world instances in draw order.
    const total = L.water.count + L.ground.count + L.detail.count + this.shadowList.count + L.sorted.count + L.overhead.count + L.fx.count + L.glow.count + this.overlayList.count;
    if (this.gpu.length < total * FLOATS) this.gpu = new Float32Array(Math.max(total, (this.gpu.length / FLOATS) * 2) * FLOATS);
    this.off = 0;
    const rWater = this.put(L.water), rGround = this.put(L.ground), rDetail = this.put(L.detail), rShadow = this.put(this.shadowList);
    const rSorted = this.putSorted(L.sorted);
    this.putSorted(L.overhead);
    this.put(L.fx);
    const rGlow = this.put(L.glow), rOverlay = this.put(this.overlayList);
    const nFront = L.sorted.count + L.overhead.count + L.fx.count;
    pipe.upload(false, this.gpu, this.off * FLOATS);
    tm?.begin('world');

    const tw = this.tw, th = this.th, ox = this.originX, oy = this.originY;
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.SCISSOR_TEST);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // --- world MRT
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.world);
    gl.viewport(0, 0, tw, th);
    gl.clearBufferfv(gl.COLOR, 0, CLEAR_ALBEDO);
    gl.clearBufferfv(gl.COLOR, 1, CLEAR_ZERO);
    gl.clearBufferfv(gl.COLOR, 2, CLEAR_ZERO);
    gl.clearBufferfv(gl.COLOR, 3, CLEAR_ZERO);

    const waterFx = q.water && L.water.count > 0;
    if (L.water.count) {
      if (waterFx) {
        this.useSprite(pipe.water, ox, oy, tw, th, true);
        const sh = a.waterShallow ?? DEFAULT_ATMOSPHERE.waterShallow;
        gl.uniform3f(pipe.water.u.uShallow, sh[0], sh[1], sh[2]);
      } else {
        this.useSprite(pipe.sprite, ox, oy, tw, th, true);
        gl.uniform1f(pipe.sprite.u.uGlow, 0);
      }
      pipe.drawInstances(false, rWater, L.water.count);
    }
    this.useSprite(pipe.sprite, ox, oy, tw, th, true);
    gl.uniform1f(pipe.sprite.u.uGlow, 0);
    pipe.drawInstances(false, rGround, L.ground.count);

    if (waterFx) {
      waterResolvePass(gl, pipe, T, ox, oy, this.time, a.waterDeep ?? DEFAULT_ATMOSPHERE.waterDeep, a.rain ?? 0);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindFramebuffer(gl.FRAMEBUFFER, T.world);
      this.useSprite(pipe.sprite, ox, oy, tw, th, true);
      gl.uniform1f(pipe.sprite.u.uGlow, 0);
    }
    pipe.drawInstances(false, rDetail, L.detail.count);

    // --- shadows: MAX-blended mask, then lerp albedo towards a cool shade
    if (this.shadowList.count) {
      tm?.begin('shadows');
      gl.bindFramebuffer(gl.FRAMEBUFFER, T.shadowFbo);
      gl.clearBufferfv(gl.COLOR, 0, CLEAR_ZERO);
      gl.blendEquation(gl.MAX);
      gl.blendFunc(gl.ONE, gl.ONE);
      this.useSprite(pipe.shadow, ox, oy, tw, th, false);
      pipe.drawInstances(false, rShadow, this.shadowList.count);
      gl.blendEquation(gl.FUNC_ADD);
      shadowApplyPass(gl, pipe, T);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindFramebuffer(gl.FRAMEBUFFER, T.world);
      tm?.begin('world');
    }

    // --- sorted, overhead, fx, then additive glow
    this.useSprite(pipe.sprite, ox, oy, tw, th, true);
    gl.uniform1f(pipe.sprite.u.uGlow, 0);
    pipe.drawInstances(false, rSorted, nFront);
    if (L.glow.count) {
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.uniform1f(pipe.sprite.u.uGlow, 1);
      pipe.drawInstances(false, rGlow, L.glow.count);
    }

    // --- lights
    tm?.begin('lights');
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.lightFbo);
    gl.clearBufferfv(gl.COLOR, 0, CLEAR_ZERO);
    gl.clearBufferfv(gl.COLOR, 1, CLEAR_ZERO);
    this.stats.lightsSubmitted = this.lightCount;
    if (this.lightCount > this.lightBudget) {
      this.lightCount = cullLights(this.lightData, this.lightCount, this.lightBudget, this.viewLeft + this.devW / (2 * this.view.scale), this.viewTop + this.devH / (2 * this.view.scale));
      this.stats.lights = this.lightCount;
    }
    if (this.lightCount) {
      gl.blendFunc(gl.ONE, gl.ONE);
      const p = pipe.light;
      gl.useProgram(p.prog);
      gl.uniform2f(p.u.uOrigin, ox, oy);
      gl.uniform2f(p.u.uSize, tw, th);
      gl.uniform1f(p.u.uEnc, T.lightEnc);
      pipe.uploadLights(this.lightData, this.lightCount);
      pipe.drawLights(this.lightCount);
    }

    // --- bloom (dual Kawase on the glow target), then composite at device resolution
    gl.disable(gl.BLEND);
    const bloomOn = q.bloom && (a.bloom ?? 0) > 0;
    tm?.begin('bloom');
    const bloomTex = bloomPass(gl, pipe, T, bloomOn);
    const S = this.view.scale, m = this.subPixels();
    const sub = m < S ? T.ensureComp(m) : null;
    const res = this.stats.res;
    res.devW = this.devW; res.devH = this.devH; res.tw = tw; res.th = th; res.scale = S; res.m = m;
    tm?.begin('composite');
    compositePass(gl, pipe, T, bloomTex, {
      devW: this.devW, devH: this.devH, scale: S, fracX: this.fracX, fracY: this.fracY,
      originX: ox, originY: oy, time: this.time, atm: a, quality: q, fog: this.fog, bloomOn, waterFx,
      floor: Math.max(this.ambientFloor, Number((a as { ambientFloor?: number }).ambientFloor) || 0),
      lit: this.lightCount > 0, sub,
    });
    if (sub) {
      tm?.begin('blit');
      blitCompositePass(gl, pipe, sub, { devW: this.devW, devH: this.devH, scale: S, fracX: this.fracX, fracY: this.fracY, time: this.time });
    }
    tm?.begin('overlay');

    // --- overlay (screen-space, world virtual px, after lighting)
    if (this.overlayList.count) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      this.useSprite(pipe.flat, 0, 0, this.devW / this.view.scale, this.devH / this.view.scale, false);
      pipe.drawInstances(false, rOverlay, this.overlayList.count);
    }
    gl.bindVertexArray(null);
    tm?.end();
    this.stats.drawCalls = pipe.drawCalls;
  }

  private drawUi(): void {
    const gl = this.gl!, pipe = this.pipe!, ui = this.uiBatch, U = this.uiView.scale;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.devW, this.devH);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    pipe.upload(true, ui.list.data, ui.list.count * FLOATS);
    this.useSprite(pipe.flat, 0, 0, this.devW / U, this.devH / U, false);
    const segs = ui.segments;
    const before = pipe.drawCalls;
    this.timer?.begin('ui');
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i], end = i + 1 < segs.length ? segs[i + 1].start : ui.list.count;
      if (end <= s.start) continue;
      if (s.clip) {
        const [cx, cy, cw, ch] = s.clip;
        if (cw <= 0 || ch <= 0) continue;
        gl.enable(gl.SCISSOR_TEST);
        const x0 = Math.round(cx * U), y1 = Math.round((cy + ch) * U);
        gl.scissor(x0, this.devH - y1, Math.round((cx + cw) * U) - x0, y1 - Math.round(cy * U));
      } else gl.disable(gl.SCISSOR_TEST);
      pipe.drawInstances(true, s.start, end - s.start);
    }
    gl.disable(gl.SCISSOR_TEST);
    gl.bindVertexArray(null);
    this.timer?.end();
    this.stats.drawCalls += pipe.drawCalls - before;
  }
}
