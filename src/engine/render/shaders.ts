/**
 * Sprite shaders: one instanced vertex shader (quad corners from gl_VertexID) and fragment variants
 *   MRT    world sprites -> albedo, unlit, glow (bloom source), aux (water mask)
 *   WATER  water layer   -> same targets, with ripple distortion, shallow tint, shimmer, aux.r = 1
 *   SHADOW shadow mask   -> R8 mask (MAX blended): sprite silhouettes, sun-projected casts, soft blobs
 *   FLAT   overlay / UI  -> single premultiplied colour
 * Instance layout: see batch.ts.
 */

const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DArray;
`;

const VS_BODY = `
layout(location=0) in vec4 iPos;
layout(location=1) in vec4 iFrame;
layout(location=2) in vec4 iAnch;
layout(location=3) in vec4 iMisc;
layout(location=4) in vec4 iTint;
layout(location=5) in vec4 iPal;
layout(location=6) in vec4 iOut;
uniform vec2 uOrigin;
uniform vec2 uSize;
uniform float uTime;
uniform vec2 uWind;
uniform vec3 uSun;
uniform float uSnap;
out vec2 vTex;
out vec2 vWorld;
flat out vec4 vFrame;
flat out vec4 vTint;
flat out vec4 vPal;
flat out vec4 vMisc;
flat out vec4 vOut;
flat out vec2 vAnch;

float swayOffset(float amp, float phase, float x) {
  float t = uTime;
  float osc = sin(t * 1.35 + phase) * 0.6 + sin(t * 2.7 + phase * 1.73) * 0.25;
  float gw = sin(t * 0.55 - x * 0.015 + phase * 0.1);
  float gust = uWind.y * pow(max(gw, 0.0), 4.0);
  return amp * (osc * (0.3 + uWind.x * 0.7) + uWind.x * 0.5 + gust * 1.4);
}

void main() {
  int vid = gl_VertexID;
  vec2 c = vec2(float(vid == 1 || vid == 4 || vid == 5), float(vid == 2 || vid == 3 || vid == 5));
  int flags = int(iTint.w + 0.5);
  vec2 anchor = iPos.xy;
  if (uSnap > 0.5) anchor = floor(anchor + 0.5);
  vFrame = iFrame; vTint = iTint; vPal = iPal; vMisc = iMisc; vOut = iOut; vAnch = iAnch.xy;
  vec2 world;
#ifdef SHADOW
  if ((flags & 32) != 0) {
    vec2 r = iAnch.zw + 1.0;
    vec2 q = c * 2.0 - 1.0;
    vTex = q * r / max(iAnch.zw, vec2(0.5));
    world = anchor + q * r;
  } else {
    float e = 2.0;
    vec2 tex = c * (iFrame.zw + 2.0 * e) - e;
    vTex = tex;
    vec2 p = (tex - iAnch.xy) * iAnch.zw;
    if (iPos.w != 0.0) p.x += swayOffset(iPos.w, iMisc.w, iPos.x) * clamp(-p.y / max(iAnch.y * abs(iAnch.w), 1.0), 0.0, 1.5);
    if ((flags & 16) != 0) {
      float h = max(-p.y, 0.0);
      p = vec2(p.x, max(p.y, 0.0) * 0.5) + uSun.xy * (h * uSun.z);
    }
    world = anchor + p;
  }
#else
  float e = (flags & 4) != 0 ? 1.0 : 0.0;
  vec2 p;
  if ((flags & 8) != 0) {
    vec2 q = c * iAnch.zw;
    vTex = q;
    p = q - iAnch.xy;
  } else {
    vec2 tex = c * (iFrame.zw + 2.0 * e) - e;
    vTex = tex;
    p = (tex - iAnch.xy) * iAnch.zw;
  }
  if (iPos.w != 0.0) {
    float hgt = max(iAnch.y * abs(iAnch.w), 1.0);
    p.x += swayOffset(iPos.w, iMisc.w, iPos.x) * clamp(-p.y / hgt, 0.0, 1.5);
  }
  if (iMisc.x != 0.0) {
    float cs = cos(iMisc.x), sn = sin(iMisc.x);
    p = vec2(p.x * cs - p.y * sn, p.x * sn + p.y * cs);
  }
  world = anchor + vec2(0.0, -iPos.z) + p;
#endif
  vWorld = world;
  vec2 n = (world - uOrigin) / uSize;
  gl_Position = vec4(n.x * 2.0 - 1.0, 1.0 - n.y * 2.0, 0.0, 1.0);
}
`;

const FS_COMMON = `
uniform sampler2DArray uAtlas;
uniform sampler2D uPal;
uniform int uWinRow;
uniform float uWinGlow;
in vec2 vTex;
in vec2 vWorld;
flat in vec4 vFrame;
flat in vec4 vTint;
flat in vec4 vPal;
flat in vec4 vMisc;
flat in vec4 vOut;
flat in vec2 vAnch;

// (palette index, alpha) of a frame texel; zero outside the frame.
vec2 texel(ivec2 t) {
  ivec2 sz = ivec2(vFrame.zw + 0.5);
  if (t.x < 0 || t.y < 0 || t.x >= sz.x || t.y >= sz.y) return vec2(0.0);
  vec4 s = texelFetch(uAtlas, ivec3(ivec2(vFrame.xy + 0.5) + t, int(vPal.w + 0.5)), 0);
  float idx = floor(s.r * 255.0 + 0.5);
  return vec2(idx, idx < 0.5 ? 0.0 : s.g);
}

// Wrap a texel coordinate into [0, frame size). Float mod() can land exactly on the size at a tile seam on some mobile
// GPUs (x - y*floor(x/y) with x/y = 1.9999), which samples outside the frame: a transparent 1-px line per repeat.
ivec2 wrapTexel(vec2 v) {
  ivec2 n = max(ivec2(vFrame.zw + 0.5), ivec2(1));
  ivec2 t = ivec2(mod(v, vec2(n)));
  t -= n * ivec2(greaterThanEqual(t, n));
  t += n * ivec2(lessThan(t, ivec2(0)));
  return t;
}

vec4 palette(float idx) {
  int i = int(idx);
  vec4 a = texelFetch(uPal, ivec2(i, int(vPal.x + 0.5)), 0);
  if (vPal.z > 0.0) a = mix(a, texelFetch(uPal, ivec2(i, int(vPal.y + 0.5)), 0), vPal.z);
  if (uWinRow >= 0 && uWinGlow > 0.0 && (int(vTint.w + 0.5) & 2) != 0) {
    vec4 b = texelFetch(uPal, ivec2(i, 0), 0);
    vec4 w = texelFetch(uPal, ivec2(i, uWinRow), 0);
    if (any(greaterThan(abs(w - b), vec4(0.003)))) a = mix(a, w, uWinGlow);
  }
  return a;
}

// Resolve the sprite pixel: colour, alpha, (emissive, unlit). False = transparent.
bool shade(out vec3 col, out float a, out vec2 eu) {
  int flags = int(vTint.w + 0.5);
  ivec2 t = ivec2(floor(vTex));
  if ((flags & 8) != 0) t = wrapTexel(floor(vTex));
  vec2 s = texel(t);
  col = vec3(0.0); a = 0.0; eu = vec2(0.0);
  if (s.y <= 0.0) {
    if ((flags & 4) != 0) {
      float n = max(max(texel(t + ivec2(1, 0)).y, texel(t - ivec2(1, 0)).y), max(texel(t + ivec2(0, 1)).y, texel(t - ivec2(0, 1)).y));
      if (n > 0.0) { col = vOut.rgb; a = vOut.a * vMisc.y; eu = vec2(0.0, 1.0); return a > 0.0; }
    }
    return false;
  }
  vec4 p = palette(s.x);
  col = mix(p.rgb * vTint.rgb, vec3(1.0), vMisc.z);
  a = s.y * vMisc.y;
  eu = vec2(p.a, (flags & 1) != 0 ? 1.0 : 0.0);
  return a > 0.0;
}
`;

export const SPRITE_VS = HEAD + VS_BODY;
export const SHADOW_VS = HEAD + '#define SHADOW 1\n' + VS_BODY;

export const SPRITE_MRT_FS = HEAD + FS_COMMON + `
uniform float uGlow;
layout(location=0) out vec4 oAlb;
layout(location=1) out vec4 oUnlit;
layout(location=2) out vec4 oGlow;
layout(location=3) out vec4 oAux;
void main() {
  vec3 c; float a; vec2 eu;
  if (!shade(c, a, eu)) discard;
  float e = eu.x, u = max(eu.y, e);
  if (uGlow > 0.5) { e = 1.0; u = 1.0; }
  oAlb = vec4(c * a, a);
  oUnlit = vec4(c * u * a, a);
  oGlow = vec4(c * e * a, a);
  // wet ground (paddies): bluish, darker pixels are standing water -> aux.g (composite adds sky / reflections)
  float wet = 0.0;
  if ((int(vTint.w + 0.5) & 64) != 0) wet = clamp((c.b - max(c.r, c.g * 0.82)) * 6.0, 0.0, 1.0) * (1.0 - smoothstep(0.55, 0.8, dot(c, vec3(0.33))));
  oAux = vec4(0.0, wet * a, 0.0, a);
}
`;

export const WATER_FS = HEAD + FS_COMMON + `
uniform float uTime;
uniform vec3 uShallow;
layout(location=0) out vec4 oAlb;
layout(location=1) out vec4 oUnlit;
layout(location=2) out vec4 oGlow;
layout(location=3) out vec4 oAux;
void main() {
  vec2 w = floor(vWorld) + 0.5;
  ivec2 t0 = ivec2(floor(vTex));
  vec2 s0 = texel(t0);
  if (s0.y <= 0.0) discard;
  // Ripple: shift sampling by whole pixels (stays crisp), wrapping inside the (seamless) water frame.
  float rx = sin(w.y * 0.45 + uTime * 1.9 + sin(w.x * 0.11 + uTime * 0.7) * 1.5);
  float ry = sin(w.x * 0.31 - uTime * 1.3 + w.y * 0.07);
  vec2 off = floor(vec2(rx * 1.2, ry * 0.6) + 0.5);
  vec2 s = texel(wrapTexel(floor(vTex) + off));
  if (s.y <= 0.0) s = s0;
  vec4 p = palette(s.x);
  vec3 c = p.rgb * vTint.rgb;
  float lum = dot(c, vec3(0.3, 0.55, 0.15));
  vec3 base = mix(c, uShallow * (0.55 + lum * 1.0), 0.62);
  // Drifting shimmer bands and brighter crests (whole pixels, so they stay crisp).
  float band = sin(w.x * 0.25 + sin(w.y * 0.21 + uTime * 0.7) * 2.0 + uTime * 0.8) * sin(w.y * 0.55 - uTime * 1.2 + w.x * 0.06);
  base += step(0.72, band) * 0.07 * (uShallow + 0.5) + step(0.93, band) * 0.1;
  // Slow, large-scale brightness swell so repeating tiles do not read as a grid.
  base *= 0.9 + 0.2 * (0.5 + 0.5 * sin(w.x * 0.045 + uTime * 0.21) * sin(w.y * 0.06 - uTime * 0.17 + w.x * 0.01));
  float a = s0.y * vMisc.y;
  oAlb = vec4(base * a, a);
  oUnlit = vec4(0.0, 0.0, 0.0, a);
  oGlow = vec4(p.rgb * p.a * a, a);
  oAux = vec4(a, 0.0, 0.0, a);
}
`;

export const SHADOW_FS = HEAD + FS_COMMON + `
layout(location=0) out vec4 oShadow;
float ta(ivec2 t) { return texel(t).y; }
void main() {
  int flags = int(vTint.w + 0.5);
  float a;
  if ((flags & 32) != 0) {
    float d = length(vTex);
    a = 1.0 - smoothstep(0.45, 1.0, d);
  } else {
    ivec2 t = ivec2(floor(vTex));
    if ((flags & 16) != 0) {
      float s = ta(t) * 4.0;
      s += (ta(t + ivec2(1, 0)) + ta(t - ivec2(1, 0)) + ta(t + ivec2(0, 1)) + ta(t - ivec2(0, 1))) * 2.0;
      s += ta(t + ivec2(1, 1)) + ta(t - ivec2(1, 1)) + ta(t + ivec2(1, -1)) + ta(t + ivec2(-1, 1));
      a = s / 16.0;
      float h = clamp((vAnch.y - vTex.y) / max(vAnch.y, 1.0), 0.0, 1.0);
      a *= mix(1.0, 0.65, h);
    } else {
      a = ta(t);
    }
  }
  a *= vMisc.y;
  if (a <= 0.004) discard;
  oShadow = vec4(a, 0.0, 0.0, a);
}
`;

export const FLAT_FS = HEAD + FS_COMMON + `
layout(location=0) out vec4 oCol;
void main() {
  vec3 c; float a; vec2 eu;
  if (!shade(c, a, eu)) discard;
  oCol = vec4(c * a, a);
}
`;
