/**
 * GL resources and draw helpers: programs, instance/light buffers, VAOs, atlas + palette + noise textures.
 * Everything here is recreated after a context loss.
 */
import { FLOATS } from './batch';
import { createTexture, finishProgram, startProgram, type PendingProgram, type Program } from './gl-util';
import { buildNoiseTexture } from './noise';
import type { IndexedImage } from '@/core/art';
import { builtinBlock, type AtlasLayers, type AtlasPlan, type PaletteLut } from './palette-lut';
import { FLAT_FS, SHADOW_FS, SHADOW_VS, SPRITE_MRT_FS, SPRITE_VS, WATER_FS } from './shaders';
import { ATLAS_REPACK_FS, BLOOM_DOWN_FS, BLOOM_UP_FS, COMPOSITE_BLIT_FS, COMPOSITE_FS, FULLSCREEN_VS, LIGHT_FS, LIGHT_VS, SHADOW_APPLY_FS, WATER_RESOLVE_FS } from './shaders-post';

export const LIGHT_FLOATS = 8;
const STRIDE = FLOATS * 4;
const NOISE_SIZE = 128;

export class Pipeline {
  sprite: Program;
  water: Program;
  shadow: Program;
  flat: Program;
  light: Program;
  resolve: Program;
  shadowApply: Program;
  bloomDown: Program;
  bloomUp: Program;
  composite: Program;
  blit: Program;
  private repack: PendingProgram;

  instBuf: WebGLBuffer;
  uiBuf: WebGLBuffer;
  lightBuf: WebGLBuffer;
  instVao: WebGLVertexArrayObject;
  uiVao: WebGLVertexArrayObject;
  lightVao: WebGLVertexArrayObject;
  emptyVao: WebGLVertexArrayObject;

  atlasTex: WebGLTexture;
  palTex: WebGLTexture;
  noiseTex: WebGLTexture;
  floatLight: boolean;
  maxTexSize: number;
  drawCalls = 0;
  private pending: PendingProgram[] = [];

  constructor(private gl: WebGL2RenderingContext) {
    this.floatLight = !!gl.getExtension('EXT_color_buffer_float');
    gl.getExtension('EXT_float_blend');
    this.maxTexSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
    // submitted now, checked on first use (finish): compiles in parallel with the atlas download
    gl.getExtension('KHR_parallel_shader_compile');
    const P = (name: string, vs: string, fs: string): PendingProgram => { const p = startProgram(gl, name, vs, fs); this.pending.push(p); return p; };
    this.sprite = P('sprite', SPRITE_VS, SPRITE_MRT_FS);
    this.water = P('water', SPRITE_VS, WATER_FS);
    this.shadow = P('shadow', SHADOW_VS, SHADOW_FS);
    this.flat = P('flat', SPRITE_VS, FLAT_FS);
    this.light = P('light', LIGHT_VS, LIGHT_FS);
    this.resolve = P('water-resolve', FULLSCREEN_VS, WATER_RESOLVE_FS);
    this.shadowApply = P('shadow-apply', FULLSCREEN_VS, SHADOW_APPLY_FS);
    this.bloomDown = P('bloom-down', FULLSCREEN_VS, BLOOM_DOWN_FS);
    this.bloomUp = P('bloom-up', FULLSCREEN_VS, BLOOM_UP_FS);
    this.composite = P('composite', FULLSCREEN_VS, COMPOSITE_FS);
    this.blit = P('composite-blit', FULLSCREEN_VS, COMPOSITE_BLIT_FS);
    this.repack = startProgram(gl, 'atlas-repack', FULLSCREEN_VS, ATLAS_REPACK_FS);

    this.instBuf = gl.createBuffer()!;
    this.uiBuf = gl.createBuffer()!;
    this.lightBuf = gl.createBuffer()!;
    this.instVao = this.makeInstVao(this.instBuf);
    this.uiVao = this.makeInstVao(this.uiBuf);
    this.lightVao = gl.createVertexArray()!;
    gl.bindVertexArray(this.lightVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.lightBuf);
    for (let i = 0; i < 2; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, LIGHT_FLOATS * 4, i * 16);
      gl.vertexAttribDivisor(i, 1);
    }
    this.emptyVao = gl.createVertexArray()!;
    gl.bindVertexArray(null);

    this.atlasTex = gl.createTexture()!;
    this.palTex = gl.createTexture()!;
    this.noiseTex = createTexture(gl, NOISE_SIZE, NOISE_SIZE, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR, gl.REPEAT);
    gl.bindTexture(gl.TEXTURE_2D, this.noiseTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NOISE_SIZE, NOISE_SIZE, gl.RGBA, gl.UNSIGNED_BYTE, buildNoiseTexture(NOISE_SIZE));
  }

  /** Check every submitted program (throws on a compile / link error). Cheap no-op once done. */
  finish(): void {
    if (!this.pending.length) return;
    const list = this.pending;
    this.pending = [];
    for (const p of list) finishProgram(this.gl, p);
  }

  private makeInstVao(buf: WebGLBuffer): WebGLVertexArrayObject {
    const gl = this.gl;
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    for (let i = 0; i < 7; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, STRIDE, i * 16);
      gl.vertexAttribDivisor(i, 1);
    }
    gl.bindVertexArray(null);
    return vao;
  }

  /** Point the bound instance VAO at instance `start` (WebGL2 has no base-instance draws). */
  private rebase(buf: WebGLBuffer, start: number): void {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    const base = start * STRIDE;
    for (let i = 0; i < 7; i++) gl.vertexAttribPointer(i, 4, gl.FLOAT, false, STRIDE, base + i * 16);
  }

  drawInstances(ui: boolean, start: number, count: number): void {
    if (count <= 0) return;
    const gl = this.gl;
    gl.bindVertexArray(ui ? this.uiVao : this.instVao);
    this.rebase(ui ? this.uiBuf : this.instBuf, start);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, count);
    this.drawCalls++;
  }

  drawLights(count: number): void {
    if (count <= 0) return;
    const gl = this.gl;
    gl.bindVertexArray(this.lightVao);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, count);
    this.drawCalls++;
  }

  fullscreen(): void {
    const gl = this.gl;
    gl.bindVertexArray(this.emptyVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.drawCalls++;
  }

  upload(ui: boolean, data: Float32Array, floats: number): void {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, ui ? this.uiBuf : this.instBuf);
    gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, Math.max(floats, FLOATS)), gl.STREAM_DRAW);
  }

  uploadLights(data: Float32Array, count: number): void {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.lightBuf);
    gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, Math.max(count, 1) * LIGHT_FLOATS), gl.STREAM_DRAW);
  }

  setAtlas(layers: AtlasLayers): void {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.atlasTex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RG8, layers.w, layers.h, layers.layers, 0, gl.RG, gl.UNSIGNED_BYTE, layers.data);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  }

  /**
   * Upload the atlas without building its RG8 texels on the CPU: allocate the texture array, then for each page
   * upload the index / alpha planes as R8 textures and let a tiny pass write them into the page's place in its layer
   * (plan.map). Saves a ~25 MB allocation and a 16 M-texel JS loop at boot. Throws if the GPU path fails (the caller
   * falls back to setAtlas(buildAtlasLayers(...))).
   */
  setAtlasPages(plan: AtlasPlan, pages: readonly IndexedImage[]): void {
    const gl = this.gl;
    const prog = finishProgram(gl, this.repack);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.atlasTex);
    gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RG8, plan.w, plan.h, plan.layers, 0, gl.RG, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    const bl = plan.builtinLayer, blk = builtinBlock();
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, plan.map[bl * 3 + 1]!, plan.map[bl * 3 + 2]!, plan.map[bl * 3]!, blk.w, blk.h, 1, gl.RG, gl.UNSIGNED_BYTE, blk.data);
    const tIdx = createTexture(gl, 1, 1, gl.R8, gl.RED, gl.UNSIGNED_BYTE, gl.NEAREST);
    const tAlpha = createTexture(gl, 1, 1, gl.R8, gl.RED, gl.UNSIGNED_BYTE, gl.NEAREST);
    const fbo = gl.createFramebuffer()!;
    try {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST);
      gl.useProgram(prog.prog);
      gl.bindVertexArray(this.emptyVao);
      for (let pi = 0; pi < pages.length; pi++) {
        const p = pages[pi]!, layer = plan.map[pi * 3]!, ox = plan.map[pi * 3 + 1]!, oy = plan.map[pi * 3 + 2]!;
        const pw = Math.min(p.w, plan.w - ox), ph = Math.min(p.h, plan.h - oy);
        if (pw <= 0 || ph <= 0) continue;
        gl.pixelStorei(gl.UNPACK_ROW_LENGTH, p.w);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tIdx);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, pw, ph, 0, gl.RED, gl.UNSIGNED_BYTE, p.idx);
        gl.uniform1i(prog.u.uIdx, 0);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tAlpha);
        if (p.alpha) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, pw, ph, 0, gl.RED, gl.UNSIGNED_BYTE, p.alpha);
        gl.uniform1i(prog.u.uAlpha, 1);
        gl.uniform1f(prog.u.uHasAlpha, p.alpha ? 1 : 0);
        gl.uniform2i(prog.u.uOff, ox, oy);
        gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, this.atlasTex, 0, layer);
        gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
        gl.viewport(ox, oy, pw, ph);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    } finally {
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindVertexArray(null);
      gl.deleteFramebuffer(fbo); gl.deleteTexture(tIdx); gl.deleteTexture(tAlpha);
    }
    const err = gl.getError();
    if (err !== gl.NO_ERROR && !gl.isContextLost()) throw new Error(`[render] atlas repack: GL error 0x${err.toString(16)}`);
  }

  setPalette(lut: PaletteLut): void {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.palTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, lut.rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, lut.data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  /** Bind a texture to a unit and point a sampler uniform at it. */
  tex(p: Program, name: string, unit: number, tex: WebGLTexture, target: number = this.gl.TEXTURE_2D): void {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(target, tex);
    const loc = p.u[name];
    if (loc) gl.uniform1i(loc, unit);
  }
}
