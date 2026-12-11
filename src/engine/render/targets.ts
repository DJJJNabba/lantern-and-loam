/** Low-resolution world render targets (recreated on resize / context restore). */
import { createFbo, createTexture } from './gl-util';

export interface Tex { tex: WebGLTexture; fbo: WebGLFramebuffer; w: number; h: number }

export class WorldTargets {
  w = 0;
  h = 0;
  albedo!: WebGLTexture;
  unlit!: WebGLTexture;
  glow!: WebGLTexture;
  aux!: WebGLTexture;
  shadow!: WebGLTexture;
  light!: WebGLTexture;
  halo!: WebGLTexture;
  /** MRT: albedo, unlit, glow, aux. */
  world!: WebGLFramebuffer;
  /** Albedo only (resolve / shadow apply passes). */
  albedoOnly!: WebGLFramebuffer;
  shadowFbo!: WebGLFramebuffer;
  /** MRT: light, halo. */
  lightFbo!: WebGLFramebuffer;
  /** Bloom chain: down[0]=1/2, down[1]=1/4, down[2]=1/8; up[0]=1/4, up[1]=1/2. */
  down: Tex[] = [];
  up: Tex[] = [];
  /** Reduced composite (phones): world target x m sub-pixels per world px, or null when compositing direct. */
  comp: (Tex & { m: number }) | null = null;
  /** 1 for RGBA16F light maps, 0.5 for RGBA8 fallback (light values are stored halved). */
  lightEnc = 1;
  private all: WebGLTexture[] = [];
  private fbos: WebGLFramebuffer[] = [];

  constructor(private gl: WebGL2RenderingContext, private floatLight: boolean) {}

  ensure(w: number, h: number): boolean {
    if (w === this.w && h === this.h && this.world) return false;
    this.dispose();
    const gl = this.gl;
    this.w = w; this.h = h;
    const rgba = (filter: number) => this.track(createTexture(gl, w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, filter));
    this.albedo = rgba(gl.NEAREST);
    this.unlit = rgba(gl.NEAREST);
    this.glow = rgba(gl.LINEAR);
    this.aux = rgba(gl.NEAREST);
    this.shadow = this.track(createTexture(gl, w, h, gl.R8, gl.RED, gl.UNSIGNED_BYTE, gl.NEAREST));
    if (this.floatLight) {
      this.light = this.track(createTexture(gl, w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR));
      this.halo = this.track(createTexture(gl, w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR));
      this.lightEnc = 1;
    } else {
      this.light = rgba(gl.LINEAR);
      this.halo = rgba(gl.LINEAR);
      this.lightEnc = 0.5;
    }
    this.world = this.fbo([this.albedo, this.unlit, this.glow, this.aux]);
    this.albedoOnly = this.fbo([this.albedo], false);
    this.shadowFbo = this.fbo([this.shadow], false);
    this.lightFbo = this.fbo([this.light, this.halo]);
    const mk = (div: number): Tex => {
      const tw = Math.max(1, Math.ceil(w / div)), th = Math.max(1, Math.ceil(h / div));
      const tex = this.track(createTexture(gl, tw, th, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR));
      return { tex, fbo: this.fbo([tex], false), w: tw, h: th };
    };
    this.down = [mk(2), mk(4), mk(8)];
    this.up = [mk(4), mk(2)];
    return true;
  }

  /** (Re)allocate the reduced-composite target for m sub-pixels per world px (call after ensure). */
  ensureComp(m: number): Tex & { m: number } {
    const c = this.comp;
    if (c && c.m === m && c.w === this.w * m && c.h === this.h * m) return c;
    const gl = this.gl;
    if (c) { gl.deleteFramebuffer(c.fbo); gl.deleteTexture(c.tex); this.all = this.all.filter((t) => t !== c.tex); this.fbos = this.fbos.filter((f) => f !== c.fbo); }
    const w = this.w * m, h = this.h * m;
    const tex = this.track(createTexture(gl, w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR));
    this.comp = { tex, fbo: this.fbo([tex], false), w, h, m };
    return this.comp;
  }

  /** Estimated bytes of every target (4 RGBA8 MRT + R8 shadow + 2 light maps + bloom chain). */
  bytes(): number {
    const n = this.w * this.h;
    if (!n) return 0;
    const light = this.floatLight ? 8 : 4;
    let b = n * (4 * 4 + 1 + 2 * light);
    for (const t of [...this.down, ...this.up]) b += t.w * t.h * 4;
    if (this.comp) b += this.comp.w * this.comp.h * 4;
    return b;
  }

  private track(t: WebGLTexture): WebGLTexture { this.all.push(t); return t; }
  /** RGBA8 / R8 single targets are always complete; only the MRT and float targets are checked (sync round trip). */
  private fbo(t: WebGLTexture[], check = true): WebGLFramebuffer { const f = createFbo(this.gl, t, check); this.fbos.push(f); return f; }

  dispose(): void {
    const gl = this.gl;
    for (const f of this.fbos) gl.deleteFramebuffer(f);
    for (const t of this.all) gl.deleteTexture(t);
    this.fbos = []; this.all = []; this.down = []; this.up = []; this.comp = null;
    this.w = this.h = 0;
  }

  /** Forget GL objects without deleting them (after context loss they are already gone). */
  forget(): void { this.fbos = []; this.all = []; this.down = []; this.up = []; this.comp = null; this.w = this.h = 0; this.world = undefined as unknown as WebGLFramebuffer; }
}
