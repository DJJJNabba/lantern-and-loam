/**
 * The trailer's cinematic camera: a WebGL2 post-processing pipeline that films the game canvas.
 *
 * The game renders at 3840x2160 (device pixel ratio 2); we film it down to 1920x1080 through mip-mapped sampling, so
 * pixel art stays clean under any zoom, roll or drift. On top: camera motion blur, tilt-shift, bloom, anamorphic
 * streaks, god rays, chromatic aberration, split-tone grade, vignette, letterbox, fades/flashes, titles and film grain.
 *
 * Convention: uv (0,0) is the TOP-left of the picture everywhere, and framebuffer row 0 holds the top row, so
 * gl.readPixels returns rows top-down, ready for the encoder.
 */
import type { Look } from './shot';

const VS = `#version 300 es
in vec2 p; out vec2 uv;
void main(){ uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;

const FS_SCENE = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D uGame;
uniform vec2 uCenter, uCenterPrev;
uniform float uZoom, uZoomPrev, uRoll, uAspect, uLod, uShutter;
uniform int uTaps;
vec2 xf(vec2 q, vec2 c, float z){
  vec2 d = (q - 0.5) * vec2(uAspect, 1.0);
  float s = sin(uRoll), co = cos(uRoll);
  d = vec2(d.x * co - d.y * s, d.x * s + d.y * co);
  d.x /= uAspect;
  return c + d / z;
}
void main(){
  vec3 acc = vec3(0.0);
  for (int i = 0; i < uTaps; i++) {
    float t = uTaps > 1 ? uShutter * float(i) / float(uTaps - 1) : 0.0;
    vec2 c = mix(uCenter, uCenterPrev, t);
    float z = mix(uZoom, uZoomPrev, t);
    acc += texture(uGame, xf(uv, c, z), uLod).rgb;
  }
  o = vec4(acc / float(uTaps), 1.0);
}`;

const FS_COPY = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D uTex; uniform vec2 uTexel;
void main(){
  vec3 c = texture(uTex, uv + uTexel * vec2(-0.5, -0.5)).rgb + texture(uTex, uv + uTexel * vec2(0.5, -0.5)).rgb
         + texture(uTex, uv + uTexel * vec2(-0.5, 0.5)).rgb + texture(uTex, uv + uTexel * vec2(0.5, 0.5)).rgb;
  o = vec4(c * 0.25, 1.0);
}`;

const FS_BRIGHT = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D uTex; uniform vec2 uTexel; uniform float uThreshold;
void main(){
  vec3 c = texture(uTex, uv + uTexel * vec2(-1.0, -1.0)).rgb + texture(uTex, uv + uTexel * vec2(1.0, -1.0)).rgb
         + texture(uTex, uv + uTexel * vec2(-1.0, 1.0)).rgb + texture(uTex, uv + uTexel * vec2(1.0, 1.0)).rgb;
  c *= 0.25;
  float l = max(c.r, max(c.g, c.b));
  float k = smoothstep(uThreshold, uThreshold + 0.22, l);
  o = vec4(c * k, 1.0);
}`;

const FS_BLUR = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D uTex; uniform vec2 uDir;
void main(){
  vec3 c = texture(uTex, uv).rgb * 0.2270270270;
  c += (texture(uTex, uv + uDir * 1.3846153846).rgb + texture(uTex, uv - uDir * 1.3846153846).rgb) * 0.3162162162;
  c += (texture(uTex, uv + uDir * 3.2307692308).rgb + texture(uTex, uv - uDir * 3.2307692308).rgb) * 0.0702702703;
  o = vec4(c, 1.0);
}`;

const FS_RAYS = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D uTex; uniform vec2 uLight;
void main(){
  vec2 d = (uLight - uv);
  vec3 acc = vec3(0.0); float w = 1.0, tot = 0.0;
  for (int i = 0; i < 48; i++) {
    float t = float(i) / 48.0;
    acc += texture(uTex, uv + d * t * 0.92).rgb * w; tot += w; w *= 0.965;
  }
  o = vec4(acc / tot, 1.0);
}`;

const FS_FINAL = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D uScene, uSoft, uBloom, uStreak, uRays, uOverlay;
uniform float uBloomK, uStreakK, uRaysK, uCA, uExposure, uContrast, uSaturation, uVignette, uFade, uFlash, uBars, uGrain, uTime, uBlur, uHasOverlay;
uniform vec3 uTilt, uTint, uShadows, uHighlights, uFadeColor, uFlashColor;
uniform float uDevice, uDeviceScale;
uniform vec2 uDeviceCenter;
float hash(vec2 q){ vec3 p3 = fract(vec3(q.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
void main(){
  vec2 d = uv - 0.5;
  // q = where this output pixel looks in the picture (identity unless the device inset is on)
  float ds = mix(1.0, uDeviceScale, uDevice);
  vec2 dc = mix(vec2(0.5), uDeviceCenter, uDevice);
  vec2 q = (uv - dc) / ds + 0.5;
  vec2 dq = q - 0.5;
  vec3 sharp = vec3(texture(uScene, q + dq * uCA).r, texture(uScene, q).g, texture(uScene, q - dq * uCA).b);
  vec3 soft = texture(uSoft, q).rgb;
  float coc = smoothstep(uTilt.y, uTilt.y + 0.3, abs(q.y - uTilt.x)) * uTilt.z;
  vec3 col = mix(sharp, soft, clamp(max(coc, uBlur), 0.0, 1.0));
  col += texture(uBloom, q).rgb * uBloomK;
  col += texture(uStreak, q).rgb * vec3(0.55, 0.75, 1.0) * uStreakK;
  col += texture(uRays, q).rgb * vec3(1.0, 0.9, 0.72) * uRaysK;
  col *= uExposure * uTint;
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(l), col, uSaturation);
  col = (col - 0.5) * uContrast + 0.5;
  col *= mix(uShadows, uHighlights, smoothstep(0.0, 1.0, l));
  float v = length(d * vec2(1.0, 0.82)) * 1.42;
  col *= 1.0 - uVignette * smoothstep(0.45, 1.25, v);
  if (uDevice > 0.001) {
    // rounded screen + bezel + soft shadow over a blurred, darkened copy of the picture
    vec2 p = (uv - dc) * vec2(16.0 / 9.0, 1.0);
    vec2 hs = vec2(16.0 / 9.0, 1.0) * 0.5 * ds;
    float rad = 0.03 * uDevice, bez = 0.016 * uDevice;
    vec2 e = abs(p) - (hs - rad);
    float sd = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - rad;
    vec3 bg = texture(uSoft, uv).rgb;
    bg = mix(vec3(dot(bg, vec3(0.3333))), bg, 0.7) * mix(1.0, 0.3, uDevice);
    bg *= 1.0 - 0.6 * uDevice * smoothstep(0.09, 0.0, sd - bez);
    float rim = smoothstep(0.004, 0.0, abs(sd - bez + 0.002));
    vec3 body = vec3(0.045, 0.04, 0.055) + vec3(0.16, 0.15, 0.17) * rim * (0.4 + 0.6 * smoothstep(0.3, -0.5, p.y));
    vec3 outside = mix(body, bg, smoothstep(bez - 0.0015, bez + 0.0015, sd));
    col = mix(col, outside, smoothstep(-0.0012, 0.0012, sd));
  }
  col = mix(col, uFadeColor, uFade);
  col += uFlashColor * uFlash;
  // film grain, strongest in the mids, animated every frame
  float g = hash(uv * vec2(1920.0, 1080.0) + vec2(uTime * 61.7, uTime * 37.3)) - 0.5;
  float gl = clamp(dot(col, vec3(0.3333)), 0.0, 1.0);
  col += g * uGrain * (0.55 + 0.9 * gl * (1.0 - gl) * 2.0);
  // letterbox
  float barH = uBars * 0.1273;
  float inside = smoothstep(barH - 0.0007, barH + 0.0007, uv.y) * smoothstep(barH - 0.0007, barH + 0.0007, 1.0 - uv.y);
  col *= inside;
  // titles (premultiplied alpha)
  if (uHasOverlay > 0.5) { vec4 t = texture(uOverlay, uv); col = col * (1.0 - t.a) + t.rgb; }
  // dither against banding
  col += (hash(uv * vec2(1920.0, 1080.0) + 17.0 + uTime) - 0.5) / 255.0;
  o = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

interface Target { fbo: WebGLFramebuffer; tex: WebGLTexture; w: number; h: number }

export class Post {
  readonly canvas: HTMLCanvasElement;
  readonly gl: WebGL2RenderingContext;
  readonly w: number;
  readonly h: number;
  private readonly progs: Record<string, { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }> = {};
  private readonly game: WebGLTexture;
  private readonly overlay: WebGLTexture;
  private readonly scene: Target;
  private readonly half: Target;
  private readonly halfB: Target;
  private readonly q0: Target;
  private readonly q1: Target;
  private readonly q2: Target;
  private readonly streak: Target;
  private readonly rays: Target;
  private readonly float: boolean;
  private prev: { cx: number; cy: number; zoom: number } | null = null;
  readonly pixels: Uint8Array;

  constructor(w = 1920, h = 1080) {
    this.w = w; this.h = h;
    this.canvas = document.createElement('canvas');
    this.canvas.width = w; this.canvas.height = h;
    const gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    if (!gl) throw new Error('trailer: WebGL2 unavailable for the post pipeline');
    this.gl = gl;
    this.float = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
    gl.getExtension('OES_texture_float_linear');
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (const [name, fs] of Object.entries({ scene: FS_SCENE, copy: FS_COPY, bright: FS_BRIGHT, blur: FS_BLUR, rays: FS_RAYS, final: FS_FINAL })) this.progs[name] = this.program(fs);

    this.game = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.game);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    this.overlay = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.overlay);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    this.scene = this.target(w, h);
    this.half = this.target(w >> 1, h >> 1);
    this.halfB = this.target(w >> 1, h >> 1);
    this.q0 = this.target(w >> 2, h >> 2);
    this.q1 = this.target(w >> 2, h >> 2);
    this.q2 = this.target(w >> 2, h >> 2);
    this.streak = this.target(w >> 2, h >> 2);
    this.rays = this.target(w >> 2, h >> 2);
    this.pixels = new Uint8Array(w * h * 4);
  }

  private program(fs: string) {
    const gl = this.gl;
    const mk = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('trailer shader: ' + gl.getShaderInfoLog(s) + '\n' + src);
      return s;
    };
    const p = gl.createProgram()!;
    gl.attachShader(p, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'p');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('trailer program: ' + gl.getProgramInfoLog(p));
    const u: Record<string, WebGLUniformLocation | null> = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i)!; u[info.name] = gl.getUniformLocation(p, info.name); }
    return { p, u };
  }

  private target(w: number, h: number): Target {
    const gl = this.gl;
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    if (this.float) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fbo = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('trailer: incomplete framebuffer');
    return { fbo, tex, w, h };
  }

  private pass(name: string, dst: Target | null, textures: Record<string, WebGLTexture>, uniforms: Record<string, number | number[]>): void {
    const gl = this.gl;
    const pr = this.progs[name];
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.fbo : null);
    gl.viewport(0, 0, dst ? dst.w : this.w, dst ? dst.h : this.h);
    gl.useProgram(pr.p);
    let unit = 0;
    for (const [k, tex] of Object.entries(textures)) {
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex);
      const loc = pr.u[k]; if (loc) gl.uniform1i(loc, unit);
      unit++;
    }
    for (const [k, v] of Object.entries(uniforms)) {
      const loc = pr.u[k]; if (!loc) continue;
      if (typeof v === 'number') { if (k === 'uTaps') gl.uniform1i(loc, v); else gl.uniform1f(loc, v); }
      else if (v.length === 2) gl.uniform2f(loc, v[0], v[1]);
      else if (v.length === 3) gl.uniform3f(loc, v[0], v[1], v[2]);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** Forget the previous camera (first frame of a take: no motion blur). */
  resetMotion(): void { this.prev = null; }

  /**
   * Film one frame. `source` is the game canvas (or any canvas/bitmap); `overlay` the title layer (or null);
   * `worldShift` = how far the world camera moved this frame, in frame fractions (adds real motion blur to dollies).
   * Returns the RGBA pixels, rows top-down.
   */
  render(source: TexImageSource, L: Look, overlay: HTMLCanvasElement | OffscreenCanvas | null, time: number, worldShift: [number, number] = [0, 0], whip = false): Uint8Array {
    const gl = this.gl;
    const { w, h } = this;
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.game);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);

    // camera: keep the crop inside the frame unless a whip pan is flying through
    const zoom = Math.max(1, L.zoom);
    const halfW = 0.5 / zoom, halfH = 0.5 / zoom;
    let cx = L.cx, cy = L.cy;
    if (!whip) { cx = Math.min(1 - halfW, Math.max(halfW, cx)); cy = Math.min(1 - halfH, Math.max(halfH, cy)); }
    const prev = this.prev ?? { cx, cy, zoom };
    // previous camera as seen from this frame: post move + world camera move + explicit whip blur
    const pcx = prev.cx - worldShift[0] - L.motionX, pcy = prev.cy - worldShift[1] - L.motionY;
    const speedPx = Math.hypot((cx - pcx) * w * zoom, (cy - pcy) * h * zoom) + Math.abs(zoom - prev.zoom) * w * 0.5;
    const shutter = 0.5 * Math.min(1, Math.max(0, (speedPx - 2.5) / 6));
    const taps = shutter > 0.01 ? 24 : 1;
    this.prev = { cx, cy, zoom };

    this.pass('scene', this.scene, { uGame: this.game }, {
      uCenter: [cx, cy], uCenterPrev: [pcx, pcy], uZoom: zoom, uZoomPrev: prev.zoom, uRoll: L.roll, uAspect: w / h,
      uLod: L.blur * 3.2, uShutter: shutter, uTaps: taps,
    });
    // soft copy for tilt-shift / defocus: half res, two gaussian rounds
    this.pass('copy', this.half, { uTex: this.scene.tex }, { uTexel: [1 / w, 1 / h] });
    const spread = 1.6 + L.blur * 2.4;
    this.pass('blur', this.halfB, { uTex: this.half.tex }, { uDir: [spread / this.half.w, 0] });
    this.pass('blur', this.half, { uTex: this.halfB.tex }, { uDir: [0, spread / this.half.h] });
    this.pass('blur', this.halfB, { uTex: this.half.tex }, { uDir: [spread * 2 / this.half.w, 0] });
    this.pass('blur', this.half, { uTex: this.halfB.tex }, { uDir: [0, spread * 2 / this.half.h] });
    // bright pass at quarter res, then a wide soft bloom
    this.pass('bright', this.q0, { uTex: this.scene.tex }, { uTexel: [1 / w, 1 / h], uThreshold: L.bloomThreshold });
    this.pass('blur', this.q1, { uTex: this.q0.tex }, { uDir: [1.2 / this.q0.w, 0] });
    this.pass('blur', this.q2, { uTex: this.q1.tex }, { uDir: [0, 1.2 / this.q0.h] });
    this.pass('blur', this.q1, { uTex: this.q2.tex }, { uDir: [2.6 / this.q0.w, 0] });
    this.pass('blur', this.q2, { uTex: this.q1.tex }, { uDir: [0, 2.6 / this.q0.h] });
    // anamorphic streak: repeated horizontal blur of the bright pass
    this.pass('blur', this.q1, { uTex: this.q0.tex }, { uDir: [2 / this.q0.w, 0] });
    this.pass('blur', this.streak, { uTex: this.q1.tex }, { uDir: [5 / this.q0.w, 0] });
    this.pass('blur', this.q1, { uTex: this.streak.tex }, { uDir: [11 / this.q0.w, 0] });
    this.pass('blur', this.streak, { uTex: this.q1.tex }, { uDir: [19 / this.q0.w, 0] });
    // god rays
    if (L.rays > 0.001) this.pass('rays', this.rays, { uTex: this.q0.tex }, { uLight: [L.raysX, L.raysY] });

    let hasOverlay = 0;
    if (overlay) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.overlay);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, overlay);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      hasOverlay = 1;
    }
    this.pass('final', null, { uScene: this.scene.tex, uSoft: this.half.tex, uBloom: this.q2.tex, uStreak: this.streak.tex, uRays: this.rays.tex, uOverlay: this.overlay }, {
      uBloomK: L.bloom, uStreakK: L.streak, uRaysK: L.rays > 0.001 ? L.rays : 0, uCA: L.ca, uExposure: L.exposure, uContrast: L.contrast,
      uSaturation: L.saturation, uVignette: L.vignette, uFade: L.fade, uFlash: L.flash, uBars: L.bars, uGrain: L.grain, uTime: time,
      uBlur: L.blur, uHasOverlay: hasOverlay, uTilt: [L.tiltFocus, L.tiltRange, L.tilt], uTint: L.tint, uShadows: L.shadows,
      uHighlights: L.highlights, uFadeColor: L.fadeColor, uFlashColor: L.flashColor, uDevice: L.device, uDeviceScale: L.deviceScale, uDeviceCenter: [L.deviceX, L.deviceY],
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, this.pixels);
    return this.pixels;
  }
}
