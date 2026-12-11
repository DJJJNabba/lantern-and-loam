/** Post passes: dual-Kawase bloom chain and the device-resolution composite. */
import type { AtmosphereState, RenderQuality } from '@/core/render';
import type { RGB } from '@/core/types';
import { DEFAULT_ATMOSPHERE } from './atmosphere-default';
import type { Pipeline } from './pipeline';
import type { Tex, WorldTargets } from './targets';

const CLEAR_ZERO = new Float32Array([0, 0, 0, 0]);
const COOL_SHADOW: RGB = [0.1, 0.11, 0.24];
const FOAM: RGB = [0.86, 0.95, 0.92];
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Blur the glow target down to 1/8 and back up to 1/2 resolution. Returns the bloom texture (cleared when off). */
export function bloomPass(gl: WebGL2RenderingContext, pipe: Pipeline, T: WorldTargets, on: boolean): Tex {
  const out = T.up[1];
  if (!on) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, out.fbo);
    gl.viewport(0, 0, out.w, out.h);
    gl.clearBufferfv(gl.COLOR, 0, CLEAR_ZERO);
    return out;
  }
  let src = T.glow, sw = T.w, sh = T.h;
  const pd = pipe.bloomDown;
  gl.useProgram(pd.prog);
  for (const lv of T.down) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, lv.fbo);
    gl.viewport(0, 0, lv.w, lv.h);
    pipe.tex(pd, 'uSrc', 0, src);
    gl.uniform2f(pd.u.uHalf, 0.5 / sw, 0.5 / sh);
    pipe.fullscreen();
    src = lv.tex; sw = lv.w; sh = lv.h;
  }
  const pu = pipe.bloomUp;
  gl.useProgram(pu.prog);
  gl.uniform1f(pu.u.uBaseK, 1);
  // up[0] (1/4) = up(down[2]) + down[1];  up[1] (1/2) = up(up[0]) + down[0]
  let upSrc = T.down[2];
  for (let i = 0; i < 2; i++) {
    const dst = T.up[i], base = T.down[i === 0 ? 1 : 0];
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
    gl.viewport(0, 0, dst.w, dst.h);
    pipe.tex(pu, 'uSrc', 0, upSrc.tex);
    pipe.tex(pu, 'uBase', 1, base.tex);
    gl.uniform2f(pu.u.uHalf, 0.5 / upSrc.w, 0.5 / upSrc.h);
    pipe.fullscreen();
    upSrc = dst;
  }
  return out;
}

export interface CompositeArgs {
  devW: number; devH: number; scale: number; fracX: number; fracY: number;
  originX: number; originY: number; time: number;
  atm: AtmosphereState; quality: RenderQuality; fog: number; bloomOn: boolean; waterFx: boolean;
  /** Minimum light level 0..1 (readability floor; max of the renderer's `ambientFloor` and `atm.ambientFloor`). */
  floor?: number;
  /** Any point light this frame (else the light / halo fetches are skipped). Default true. */
  lit?: boolean;
  /** Reduced composite target (phones): composite into it, then blitCompositePass to the canvas. */
  sub?: (Tex & { m: number }) | null;
}

/**
 * Light, fog, bloom, grade, vignette and flash: into the default framebuffer at device resolution, or (`c.sub`) into
 * the reduced composite target at m sub-pixels per world pixel, which blitCompositePass then scales to the canvas.
 */
export function compositePass(gl: WebGL2RenderingContext, pipe: Pipeline, T: WorldTargets, bloom: Tex, c: CompositeArgs): void {
  const a = c.atm, q = c.quality, sub = c.sub ?? null;
  gl.bindFramebuffer(gl.FRAMEBUFFER, sub ? sub.fbo : null);
  if (sub) gl.viewport(0, 0, sub.w, sub.h); else gl.viewport(0, 0, c.devW, c.devH);
  const p = pipe.composite, u = p.u;
  gl.useProgram(p.prog);
  if (sub) { gl.uniform2f(u.uMap, 1 / sub.m, sub.h); gl.uniform2f(u.uMapOff, 0, 0); gl.uniform1f(u.uDither, 0); }
  else { gl.uniform2f(u.uMap, 1 / c.scale, c.devH); gl.uniform2f(u.uMapOff, c.fracX, c.fracY); gl.uniform1f(u.uDither, 1); }
  gl.uniform1f(u.uLit, c.lit === false ? 0 : 1);
  pipe.tex(p, 'uAlb', 0, T.albedo);
  pipe.tex(p, 'uUnlit', 1, T.unlit);
  pipe.tex(p, 'uAux', 2, T.aux);
  pipe.tex(p, 'uLight', 3, T.light);
  pipe.tex(p, 'uHalo', 4, T.halo);
  pipe.tex(p, 'uBloom', 5, bloom.tex);
  pipe.tex(p, 'uNoise', 6, pipe.noiseTex);
  const amb = a.ambient ?? DEFAULT_ATMOSPHERE.ambient;
  const ambL = (amb[0] + amb[1] + amb[2]) / 3;
  const t = c.time, indoor = !!a.indoor;
  gl.uniform2f(u.uDev, c.devW, c.devH);
  gl.uniform1f(u.uScale, c.scale);
  gl.uniform2f(u.uFrac, c.fracX, c.fracY);
  gl.uniform2f(u.uTSize, T.w, T.h);
  gl.uniform2f(u.uOrigin, c.originX, c.originY);
  gl.uniform1f(u.uTime, t);
  gl.uniform3f(u.uAmbient, amb[0], amb[1], amb[2]);
  // gentler dusk ramp (art punch list A3): lamps no longer jump from half to full gain inside ~40 minutes
  gl.uniform1f(u.uPointGain, 1 - 0.5 * smooth(0.5, 1.05, ambL));
  gl.uniform1f(u.uFloor, Math.min(0.6, Math.max(0, c.floor ?? 0)));
  gl.uniform1f(u.uEnc, T.lightEnc);
  const cloud = q.clouds && !indoor ? Math.min(1, Math.max(0, a.cloudShadow ?? 0)) : 0;
  gl.uniform1f(u.uCloud, cloud);
  gl.uniform2f(u.uCloudOff, -(a.cloudDrift?.x ?? 0) * t * 0.0019, -(a.cloudDrift?.y ?? 0) * t * 0.0019);
  gl.uniform1f(u.uFog, c.fog);
  const fc = a.fogColor ?? DEFAULT_ATMOSPHERE.fogColor;
  gl.uniform3f(u.uFogColor, fc[0], fc[1], fc[2]);
  gl.uniform2f(u.uFogOff, -(a.fogDrift?.x ?? 0) * t * 0.0026, -(a.fogDrift?.y ?? 0) * t * 0.0026);
  gl.uniform1f(u.uBloomK, c.bloomOn ? (a.bloom ?? 0) * 1.5 : 0);
  const dark = 1 - smooth(0.45, 1.0, ambL) * 0.65;
  gl.uniform1f(u.uGlare, 0.25 * Math.pow(1 - Math.min(1, ambL), 1.5));
  gl.uniform1f(u.uHaloGain, (0.2 + 0.6 * c.fog) * dark);
  const tn = a.tint ?? DEFAULT_ATMOSPHERE.tint;
  gl.uniform3f(u.uTint, tn[0], tn[1], tn[2]);
  gl.uniform1f(u.uSat, a.saturation ?? 1);
  gl.uniform1f(u.uContrast, a.contrast ?? 1);
  gl.uniform1f(u.uVignette, a.vignette ?? 0);
  gl.uniform1f(u.uFlash, a.flash ?? 0);
  gl.uniform1f(u.uSparkle, Math.min(1, Math.max(0, a.waterSparkle ?? 0)));
  gl.uniform1f(u.uWater, c.waterFx ? 1 : 0);
  const sky = skyReflection(a);
  gl.uniform3f(u.uSky, sky[0], sky[1], sky[2]);
  pipe.fullscreen();
}

/** Reduced composite -> canvas at device resolution (integer world-pixel edges, smooth light, dither). */
export function blitCompositePass(gl: WebGL2RenderingContext, pipe: Pipeline, sub: Tex & { m: number }, c: { devW: number; devH: number; scale: number; fracX: number; fracY: number; time: number }): void {
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, c.devW, c.devH);
  const p = pipe.blit, u = p.u;
  gl.useProgram(p.prog);
  pipe.tex(p, 'uComp', 0, sub.tex);
  gl.uniform2f(u.uDev, c.devW, c.devH);
  gl.uniform1f(u.uScale, c.scale);
  gl.uniform2f(u.uFrac, c.fracX, c.fracY);
  gl.uniform1f(u.uM, sub.m);
  gl.uniform2f(u.uCompSize, sub.w, sub.h);
  gl.uniform1f(u.uTime, c.time);
  pipe.fullscreen();
}

const SKY: [number, number, number] = [0, 0, 0];
/**
 * Dawn / dusk sky colour reflected on still water: the atmosphere's fog colour carries the sky tint at those hours
 * (rose dawn, peach sunset, lavender dusk); long shadows mark the low sun. Faded by rain and wind; none indoors.
 */
export function skyReflection(a: AtmosphereState): [number, number, number] {
  const twilight = Math.min(1, Math.max(0, ((a.shadowLength ?? 0) - 1.3) / 1.1));
  const still = (1 - 0.8 * Math.min(1, a.rain ?? 0)) * (1 - 0.5 * Math.min(1, a.wind ?? 0));
  const k = a.indoor ? 0 : 0.11 * twilight * still;
  const f = a.fogColor ?? DEFAULT_ATMOSPHERE.fogColor;
  SKY[0] = f[0] * k; SKY[1] = f[1] * k; SKY[2] = f[2] * k;
  return SKY;
}

/** Low-res water resolve into albedo (blend ONE, SRC_ALPHA): depth tint, foam, wave lines, rain rings. */
export function waterResolvePass(gl: WebGL2RenderingContext, pipe: Pipeline, T: WorldTargets, ox: number, oy: number, time: number, deep: RGB, rain: number): void {
  gl.bindFramebuffer(gl.FRAMEBUFFER, T.albedoOnly);
  gl.blendFunc(gl.ONE, gl.SRC_ALPHA);
  const p = pipe.resolve, u = p.u;
  gl.useProgram(p.prog);
  pipe.tex(p, 'uAux', 2, T.aux);
  pipe.tex(p, 'uNoise', 3, pipe.noiseTex);
  gl.uniform2f(u.uTexel, 1 / T.w, 1 / T.h);
  gl.uniform2f(u.uOrigin, ox, oy);
  gl.uniform2f(u.uSize, T.w, T.h);
  gl.uniform1f(u.uTime, time);
  gl.uniform3f(u.uDeep, deep[0], deep[1], deep[2]);
  gl.uniform3f(u.uFoam, FOAM[0], FOAM[1], FOAM[2]);
  gl.uniform1f(u.uRain, Math.min(1, Math.max(0, rain)));
  pipe.fullscreen();
}

/** Lerp albedo towards a cool shade by the shadow mask (blend ONE, SRC_ALPHA). */
export function shadowApplyPass(gl: WebGL2RenderingContext, pipe: Pipeline, T: WorldTargets): void {
  gl.bindFramebuffer(gl.FRAMEBUFFER, T.albedoOnly);
  gl.blendFunc(gl.ONE, gl.SRC_ALPHA);
  const p = pipe.shadowApply;
  gl.useProgram(p.prog);
  pipe.tex(p, 'uMask', 2, T.shadow);
  gl.uniform3f(p.u.uCool, COOL_SHADOW[0], COOL_SHADOW[1], COOL_SHADOW[2]);
  pipe.fullscreen();
}
