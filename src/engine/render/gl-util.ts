/** Small WebGL2 helpers: programs, textures, framebuffers. */

export interface Program {
  prog: WebGLProgram;
  u: Record<string, WebGLUniformLocation | null>;
}

/** A program whose compile + link were submitted but not yet checked (see startProgram / finishProgram). */
export interface PendingProgram extends Program { name: string; vs: WebGLShader; fs: WebGLShader; done: boolean }

/**
 * Submit compile + link WITHOUT asking for the status: every status query is a synchronous round trip to the GPU
 * process, so submitting all programs first lets the driver compile them in parallel (KHR_parallel_shader_compile)
 * while the page keeps loading (the atlas). finishProgram checks and fills the uniform table in place.
 */
export function startProgram(gl: WebGL2RenderingContext, name: string, vs: string, fs: string): PendingProgram {
  const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs);
  const prog = gl.createProgram()!;
  gl.attachShader(prog, v); gl.attachShader(prog, f);
  gl.linkProgram(prog);
  return { name, prog, u: {}, vs: v, fs: f, done: false };
}

/** Check a started program (throws a readable error on failure) and fill its uniform table. Idempotent. */
export function finishProgram(gl: WebGL2RenderingContext, p: PendingProgram): Program {
  if (p.done) return p;
  p.done = true;
  if (!gl.getProgramParameter(p.prog, gl.LINK_STATUS) && !gl.isContextLost()) {
    for (const [s, kind] of [[p.vs, 'vertex'], [p.fs, 'fragment']] as const) {
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`[render] ${p.name} ${kind} shader: ${gl.getShaderInfoLog(s)}`);
    }
    throw new Error(`[render] ${p.name} link: ${gl.getProgramInfoLog(p.prog)}`);
  }
  gl.deleteShader(p.vs); gl.deleteShader(p.fs);
  const n = gl.getProgramParameter(p.prog, gl.ACTIVE_UNIFORMS) as number;
  for (let i = 0; i < n; i++) {
    const info = gl.getActiveUniform(p.prog, i);
    if (!info) continue;
    const key = info.name.replace(/\[0\]$/, '');
    p.u[key] = gl.getUniformLocation(p.prog, info.name);
  }
  return p;
}

export function compileProgram(gl: WebGL2RenderingContext, name: string, vs: string, fs: string): Program {
  return finishProgram(gl, startProgram(gl, name, vs, fs));
}

export interface Target {
  tex: WebGLTexture;
  w: number;
  h: number;
}

export function createTexture(gl: WebGL2RenderingContext, w: number, h: number, internal: number, format: number, type: number, filter: number, wrap: number = gl.CLAMP_TO_EDGE): WebGLTexture {
  const t = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  return t;
}

/** `check` = verify completeness (a synchronous GPU round trip; worth it only for formats that may be unsupported). */
export function createFbo(gl: WebGL2RenderingContext, textures: WebGLTexture[], check = true): WebGLFramebuffer {
  const fb = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  const bufs: number[] = [];
  textures.forEach((t, i) => {
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0);
    bufs.push(gl.COLOR_ATTACHMENT0 + i);
  });
  gl.drawBuffers(bufs);
  const status = check ? gl.checkFramebufferStatus(gl.FRAMEBUFFER) : gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  if (status !== gl.FRAMEBUFFER_COMPLETE && !gl.isContextLost()) throw new Error(`[render] framebuffer incomplete: 0x${status.toString(16)}`);
  return fb;
}
