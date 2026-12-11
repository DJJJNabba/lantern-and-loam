/**
 * Full-screen / light shaders: lights (MRT light + halo), water resolve, shadow apply, dual-Kawase bloom, composite.
 * World targets are stored with GL orientation: uv.y = 1 is the TOP of the view.
 */

const HEAD = `#version 300 es
precision highp float;
precision highp int;
`;

const HASH = `
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
`;

export const FULLSCREEN_VS = HEAD + `
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
`;

export const LIGHT_VS = HEAD + `
layout(location=0) in vec4 iL;   // x y radius haloRadius
layout(location=1) in vec4 iC;   // r g b intensity
uniform vec2 uOrigin;
uniform vec2 uSize;
out vec2 vD;
flat out vec4 vL;
flat out vec4 vC;
void main() {
  int vid = gl_VertexID;
  vec2 c = vec2(float(vid == 1 || vid == 4 || vid == 5), float(vid == 2 || vid == 3 || vid == 5));
  vec2 off = (c * 2.0 - 1.0) * iL.w;
  vD = off; vL = iL; vC = iC;
  vec2 n = (iL.xy + off - uOrigin) / uSize;
  gl_Position = vec4(n.x * 2.0 - 1.0, 1.0 - n.y * 2.0, 0.0, 1.0);
}
`;

export const LIGHT_FS = HEAD + `
uniform float uEnc;
in vec2 vD;
flat in vec4 vL;
flat in vec4 vC;
layout(location=0) out vec4 oL;
layout(location=1) out vec4 oH;
void main() {
  float d = length(vD);
  float r = d / max(vL.z, 0.001);
  float il = r < 1.0 ? (1.0 - r * r) : 0.0;
  il *= il;
  float hr = d / max(vL.w, 0.001);
  float h = hr < 1.0 ? pow(1.0 - hr, 2.8) : 0.0;
  vec3 c = vC.rgb * vC.a;
  oL = vec4(c * il * uEnc, 1.0);
  oH = vec4(c * h * uEnc, 1.0);
}
`;

/** Water resolve: depth tint towards deep water, animated shoreline foam, receding wave lines, rain rings. */
export const WATER_RESOLVE_FS = HEAD + HASH + `
uniform sampler2D uAux;
uniform sampler2D uNoise;
uniform vec2 uTexel;
uniform vec2 uOrigin;
uniform vec2 uSize;
uniform float uTime;
uniform vec3 uDeep;
uniform vec3 uFoam;
uniform float uRain;
in vec2 vUv;
out vec4 o;
float wat(vec2 uv) { return texture(uAux, uv).r; }
void main() {
  float m = wat(vUv);
  if (m < 0.01) { o = vec4(0.0, 0.0, 0.0, 1.0); return; }
  float dist = 10.0;
  for (int i = 1; i <= 8; i++) {
    float r = float(i);
    if (r >= dist) break;
    if (wat(vUv + vec2(r, 0.0) * uTexel) < 0.5 || wat(vUv - vec2(r, 0.0) * uTexel) < 0.5 ||
        wat(vUv + vec2(0.0, r) * uTexel) < 0.5 || wat(vUv - vec2(0.0, r) * uTexel) < 0.5) { dist = r; break; }
    float dr = r * 0.7071;
    if (wat(vUv + vec2(dr, dr) * uTexel) < 0.5 || wat(vUv - vec2(dr, dr) * uTexel) < 0.5 ||
        wat(vUv + vec2(dr, -dr) * uTexel) < 0.5 || wat(vUv - vec2(dr, -dr) * uTexel) < 0.5) dist = min(dist, r + 0.4);
  }
  vec2 wp = floor(uOrigin + vec2(vUv.x, 1.0 - vUv.y) * uSize);
  float depthT = smoothstep(1.5, 10.0, dist) * 0.62 * m;
  float n = texture(uNoise, wp / 256.0 + vec2(uTime * 0.004, 0.0)).g;
  float lap = 0.5 + 0.5 * sin(uTime * 1.7 - dist * 1.1 + n * 7.0);
  float f = 0.0;
  if (dist <= 1.01) f = 0.5 + 0.4 * lap;
  else if (dist <= 2.01) f = 0.08 + 0.3 * lap * lap;
  float wave = sin(uTime * 1.15 - dist * 0.95 + n * 6.0);
  if (dist > 2.0 && dist < 6.0) f = max(f, smoothstep(0.9, 1.0, wave) * 0.4 * (1.0 - dist / 6.0) * 1.6);
  f = floor(f * 5.0 + 0.5) / 5.0;
  if (uRain > 0.0) {
    for (int k = 0; k < 2; k++) {
      float sz = k == 0 ? 11.0 : 7.0;
      vec2 sh = k == 0 ? vec2(0.0) : vec2(3.0, 5.0);
      vec2 cell = floor((wp + sh) / sz);
      float h1 = hash12(cell + float(k) * 31.0);
      float age = fract(uTime * (0.55 + 0.3 * h1) + hash12(cell + 17.3));
      float cyc = floor(uTime * (0.55 + 0.3 * h1) + hash12(cell + 17.3));
      if (hash12(cell + cyc * 7.13) < uRain * 0.55 && age < 0.7) {
        age /= 0.7;
        vec2 ctr = cell * sz - sh + sz * 0.5 + (vec2(hash12(cell + 3.1), hash12(cell + 7.7)) - 0.5) * (sz - 8.0);
        float d = length(wp + 0.5 - ctr);
        float rr = age * (sz * 0.45);
        float ring = 1.0 - smoothstep(0.25, 0.85, abs(d - rr));
        f = max(f, ring * (1.0 - age) * 0.75);
      }
    }
  }
  f *= m;
  o = vec4(uDeep * depthT * (1.0 - f) + uFoam * f, (1.0 - depthT) * (1.0 - f));
}
`;

export const SHADOW_APPLY_FS = HEAD + `
uniform sampler2D uMask;
uniform vec3 uCool;
in vec2 vUv;
out vec4 o;
void main() {
  float s = clamp(texture(uMask, vUv).r, 0.0, 0.92);
  o = vec4(uCool * s, 1.0 - s);
}
`;

export const BLOOM_DOWN_FS = HEAD + `
uniform sampler2D uSrc;
uniform vec2 uHalf;
in vec2 vUv;
out vec4 o;
void main() {
  vec4 s = texture(uSrc, vUv) * 4.0;
  s += texture(uSrc, vUv - uHalf);
  s += texture(uSrc, vUv + uHalf);
  s += texture(uSrc, vUv + vec2(uHalf.x, -uHalf.y));
  s += texture(uSrc, vUv - vec2(uHalf.x, -uHalf.y));
  o = s / 8.0;
}
`;

export const BLOOM_UP_FS = HEAD + `
uniform sampler2D uSrc;
uniform sampler2D uBase;
uniform vec2 uHalf;
uniform float uBaseK;
in vec2 vUv;
out vec4 o;
void main() {
  vec2 h = uHalf;
  vec4 s = texture(uSrc, vUv + vec2(-h.x * 2.0, 0.0));
  s += texture(uSrc, vUv + vec2(-h.x, h.y)) * 2.0;
  s += texture(uSrc, vUv + vec2(0.0, h.y * 2.0));
  s += texture(uSrc, vUv + vec2(h.x, h.y)) * 2.0;
  s += texture(uSrc, vUv + vec2(h.x * 2.0, 0.0));
  s += texture(uSrc, vUv + vec2(h.x, -h.y)) * 2.0;
  s += texture(uSrc, vUv + vec2(0.0, -h.y * 2.0));
  s += texture(uSrc, vUv + vec2(-h.x, -h.y)) * 2.0;
  o = s / 12.0 + texture(uBase, vUv) * uBaseK;
}
`;

export const COMPOSITE_FS = HEAD + HASH + `
uniform sampler2D uAlb;
uniform sampler2D uUnlit;
uniform sampler2D uAux;
uniform sampler2D uLight;
uniform sampler2D uHalo;
uniform sampler2D uBloom;
uniform sampler2D uNoise;
uniform vec2 uDev;
uniform float uScale;
uniform vec2 uFrac;
uniform vec2 uTSize;
uniform vec2 uOrigin;
uniform float uTime;
uniform vec3 uAmbient;
uniform float uPointGain;
uniform float uEnc;
uniform float uCloud;
uniform vec2 uCloudOff;
uniform float uFog;
uniform vec3 uFogColor;
uniform vec2 uFogOff;
uniform float uBloomK;
uniform float uGlare;
uniform float uHaloGain;
uniform vec3 uTint;
uniform float uSat;
uniform float uContrast;
uniform float uVignette;
uniform float uFlash;
uniform float uSparkle;
uniform float uWater;
uniform vec3 uSky;
uniform float uFloor;
// Render-target mapping: tp (world-target px, top-left origin) = (frag px from the top) * uMap.x + uMapOff.
// Direct to the canvas: uMap = (1/scale, devH), uMapOff = frac. Reduced composite (phones): the target is the world
// target at uMap.x = 1/m sub-pixels per world px, uMapOff = 0, and the blit pass adds the dither.
uniform vec2 uMap;
uniform vec2 uMapOff;
uniform float uDither;
uniform float uLit;
out vec4 o;
void main() {
  vec2 tp = vec2(gl_FragCoord.x, uMap.y - gl_FragCoord.y) * uMap.x + uMapOff;
  vec2 dp = (tp - uFrac) * uScale;   // device px, top-left origin
  vec2 uv = vec2(tp.x / uTSize.x, 1.0 - tp.y / uTSize.y);
  vec3 alb = texture(uAlb, uv).rgb;
  vec3 un = texture(uUnlit, uv).rgb;
  vec2 wp = uOrigin + tp;

  float cloud = 1.0;
  if (uCloud > 0.0) {
    vec2 q = wp * 0.0019 + uCloudOff;
    float n = texture(uNoise, q).r * 0.6 + texture(uNoise, q * 2.3 + 0.37).g * 0.4;
    cloud = 1.0 - uCloud * 0.45 * smoothstep(0.4, 0.68, n);
  }
  vec3 amb = uAmbient * cloud;
  vec3 lp = uLit > 0.0 ? texture(uLight, uv).rgb / uEnc * uPointGain : vec3(0.0);
  // Soft knee: stacked lanterns/windows add up without clipping plaster, snow and tatami to flat white
  // (unchanged below 0.6, about x0.7 at 1.6).
  lp = lp / (1.0 + 0.45 * max(lp - 0.6, 0.0));
  vec3 light = amb + lp;
  light = min(light, vec3(1.0)) + max(light - 1.0, vec3(0.0)) * 0.4;
  // Readability floor (caves): the darkest lit value never drops below uFloor.
  light = max(light, vec3(uFloor));
  vec3 col = alb * light + un * max(vec3(0.0), 1.0 - light);

  if (uWater > 0.0) {
    vec2 ax = texture(uAux, uv).rg;
    // open water (aux.r) reflects fully, wet ground (paddies, aux.g) a little less
    float wk = ax.r > 0.5 ? 1.0 : ax.g * 0.7;
    if (wk > 0.02) {
      // Twinkling sun/moon glints: single pixels that flare into a small plus at their peak.
      vec2 cell = floor(wp);
      float thr = 1.0 - 0.012 * uSparkle - 0.003;
      float g = 0.0;
      for (int k = 0; k < 5; k++) {
        vec2 o = k == 0 ? vec2(0.0) : k == 1 ? vec2(1.0, 0.0) : k == 2 ? vec2(-1.0, 0.0) : k == 3 ? vec2(0.0, 1.0) : vec2(0.0, -1.0);
        vec2 c = cell + o;
        float h = hash12(c);
        if (h < thr) continue;
        float h2 = hash12(c + 91.7);
        float tw = pow(max(sin(uTime * (1.6 + h2 * 2.4) + h * 40.0), 0.0), 10.0);
        g = max(g, k == 0 ? tw : smoothstep(0.55, 1.0, tw) * 0.55);
      }
      float ambL = dot(amb, vec3(0.33));
      vec3 glint = (amb * (0.5 + ambL) + lp * 1.6) * 1.3;
      vec3 add = glint * g * (0.35 + uSparkle);
      // Sky reflection lifts the water a little (warm at golden hour, indigo at night).
      add += amb * (0.06 + 0.06 * uSparkle);
      // Dawn / dusk: the sky colour itself lies on still water in soft horizontal bands.
      if (uSky.r + uSky.g + uSky.b > 0.0) {
        float band = 0.8 + 0.2 * sin(wp.y * 0.21 + sin(wp.x * 0.023 + uTime * 0.25) * 1.6 + uTime * 0.12);
        add += uSky * band;
      }
      // Emissive things above the water reflect as soft wobbling vertical streaks.
      float wob = sin(wp.y * 0.9 + uTime * 2.3) * 1.5 + sin(wp.y * 0.37 - uTime * 1.1) * 1.0;
      vec3 refl = texture(uBloom, uv + vec2(wob / uTSize.x, 14.0 / uTSize.y)).rgb * 0.45
                + texture(uBloom, uv + vec2(-wob / uTSize.x, 26.0 / uTSize.y)).rgb * 0.4
                + texture(uBloom, uv + vec2(wob * 1.5 / uTSize.x, 40.0 / uTSize.y)).rgb * 0.3;
      add += refl * 1.2;
      float shim = 0.55 + 0.45 * sin(wp.x * 0.5 + wp.y * 0.8 - uTime * 2.0);
      add += lp * alb * 0.35 * shim;
      col += add * wk;
    }
  }

  float fa = 0.0;
  if (uFog > 0.0) {
    vec2 q = wp * 0.0026 + uFogOff;
    vec2 warp = vec2(texture(uNoise, q * 0.5 + 0.31).r, texture(uNoise, q * 0.5 + 0.77).r) - 0.5;
    float n = texture(uNoise, q + warp * 0.35).a * 0.7 + texture(uNoise, q * 1.9 - uFogOff * 0.4 + warp * 0.5 + 0.13).r * 0.3;
    float sy = dp.y / uDev.y;
    fa = uFog * (0.62 + (n - 0.5) * 1.1) * (1.12 - sy * 0.24);
    fa *= 1.0 - 0.55 * clamp(dot(un, vec3(0.6)), 0.0, 1.0);
    // Surfaces a lantern lights keep their own colour: the fog thins there instead of tinting them purple.
    fa *= 1.0 - 0.5 * clamp(dot(lp, vec3(0.333)), 0.0, 1.0);
    fa = clamp(fa, 0.0, 0.93);
  }
  vec3 halo = uLit > 0.0 ? texture(uHalo, uv).rgb / uEnc : vec3(0.0);
  halo = halo / (1.0 + halo);   // tone-mapped: many halos in fog never sum to white glare
  // Fog brightness follows the ambient LUMINANCE; fogColor alone sets the hue (no tint-on-tint).
  vec3 fogC = uFogColor * (dot(amb, vec3(0.333)) * 0.92 + 0.06) + halo * uHaloGain;
  col = mix(col, fogC, fa);
  col += halo * uGlare;
  if (uBloomK > 0.0) col += texture(uBloom, uv).rgb * uBloomK;

  col *= uTint;
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(l), col, uSat);
  col = (col - 0.5) * uContrast + 0.5;
  vec2 v = vec2(dp.x, uDev.y - dp.y) / uDev - 0.5;
  v.x *= uDev.x / uDev.y * 0.75;
  col *= 1.0 - uVignette * smoothstep(0.32, 0.95, length(v));
  col = mix(col, alb * 1.7 + vec3(0.22, 0.25, 0.33), clamp(uFlash, 0.0, 1.0) * 0.85);
  col += uDither * (hash12(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 255.0;
  o = vec4(max(col, vec3(0.0)), 1.0);
}
`;

/**
 * Reduced composite -> canvas. Each device pixel takes its world pixel's block of m x m composite texels and samples
 * it bilinearly, clamped INSIDE the block: pixel-art edges stay exactly on world-pixel boundaries (integer scale),
 * light stays smooth within a pixel, nothing bleeds across a boundary. Adds the dither.
 */
export const COMPOSITE_BLIT_FS = HEAD + HASH + `
uniform sampler2D uComp;
uniform vec2 uDev;
uniform float uScale;
uniform vec2 uFrac;
uniform float uM;
uniform vec2 uCompSize;
uniform float uTime;
out vec4 o;
void main() {
  vec2 dp = vec2(gl_FragCoord.x, uDev.y - gl_FragCoord.y);
  vec2 tp = dp / uScale + uFrac;
  vec2 cell = floor(tp);
  vec2 c = cell * uM + clamp((tp - cell) * uM, vec2(0.5), vec2(uM - 0.5));
  vec3 col = texture(uComp, vec2(c.x / uCompSize.x, 1.0 - c.y / uCompSize.y)).rgb;
  col += (hash12(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 255.0;
  o = vec4(max(col, vec3(0.0)), 1.0);
}
`;

/** Atlas upload on the GPU: one indexed page (R8 index + R8 alpha planes) -> RG8 texels of a texture-array layer. */
export const ATLAS_REPACK_FS = HEAD + `
uniform sampler2D uIdx;
uniform sampler2D uAlpha;
uniform ivec2 uOff;
uniform float uHasAlpha;
out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy) - uOff;
  float i = texelFetch(uIdx, p, 0).r;
  float a = i == 0.0 ? 0.0 : (uHasAlpha > 0.5 ? texelFetch(uAlpha, p, 0).r : 1.0);
  o = vec4(i, a, 0.0, 1.0);
}
`;
