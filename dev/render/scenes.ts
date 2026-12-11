/** Dev-only renderer demo scenes, selected with ?scene=day|golden|dusk|night|mist|rain|water|seasons|ui|stress. */
import type { AtmosphereState, CameraState, IRenderer } from '@/core/render';
import { DEFAULT_ATMOSPHERE } from '@/engine/render';
import { FONT_CHARS } from './test-art';
import { drawVillage, hash, text } from './world';

export interface Scene {
  camera(t: number): CameraState;
  atmosphere(t: number): AtmosphereState;
  draw(r: IRenderer, t: number): void;
  ui?(r: IRenderer, t: number): void;
}

const atm = (o: Partial<AtmosphereState>): AtmosphereState => ({ ...DEFAULT_ATMOSPHERE, ...o });
const CAM = { x: 372, y: 248 };
const cam = (x = CAM.x, y = CAM.y) => (t: number): CameraState => ({ x: x + Math.sin(t * 0.15) * 0.0, y });

const DAY = atm({
  ambient: [1.02, 1.0, 0.96], sunDir: { x: 0.3, y: 0.55 }, shadowLength: 0.45, shadowAlpha: 0.42,
  tint: [1, 1, 1], saturation: 1.05, contrast: 1.03, cloudShadow: 0.7, cloudDrift: { x: 9, y: 3 },
  wind: 0.25, gust: 0.35, bloom: 0.25, vignette: 0.12, waterSparkle: 0.8, seasonRow: 'season.summer',
  waterShallow: [0.3, 0.66, 0.68], waterDeep: [0.08, 0.24, 0.38],
});

const GOLDEN = atm({
  ambient: [1.1, 0.86, 0.6], sunDir: { x: 0.9, y: 0.42 }, shadowLength: 1.6, shadowAlpha: 0.55,
  tint: [1.04, 0.97, 0.88], saturation: 1.12, contrast: 1.05, cloudShadow: 0.25, wind: 0.2, gust: 0.25,
  bloom: 0.55, vignette: 0.22, waterSparkle: 1, seasonRow: 'season.summer', windowGlow: 0.15,
  waterShallow: [0.3, 0.6, 0.72], waterDeep: [0.1, 0.18, 0.34],
});

const DUSK = atm({
  ambient: [0.6, 0.46, 0.66], sunDir: { x: 0.92, y: 0.38 }, shadowLength: 2.4, shadowAlpha: 0.22,
  tint: [1.03, 0.95, 1.05], saturation: 1.05, contrast: 1.04, wind: 0.15, gust: 0.15,
  bloom: 0.85, vignette: 0.3, waterSparkle: 0.6, seasonRow: 'season.summer', windowGlow: 0.85,
  waterShallow: [0.36, 0.42, 0.6], waterDeep: [0.1, 0.1, 0.26],
});

const NIGHT = atm({
  ambient: [0.3, 0.36, 0.62], sunDir: { x: 0.2, y: 0.6 }, shadowLength: 0.4, shadowAlpha: 0,
  tint: [0.98, 0.98, 1.04], saturation: 0.95, contrast: 1.05, wind: 0.12, gust: 0.1,
  bloom: 1, vignette: 0.42, waterSparkle: 0.5, seasonRow: 'season.summer', windowGlow: 1,
  waterShallow: [0.2, 0.32, 0.5], waterDeep: [0.04, 0.07, 0.18],
});

const MIST = atm({
  ambient: [0.74, 0.78, 0.84], sunDir: { x: -0.8, y: 0.4 }, shadowLength: 1.2, shadowAlpha: 0.1,
  tint: [0.98, 1, 1.02], saturation: 0.72, contrast: 0.95, fogDensity: 0.72, fogColor: [0.8, 0.86, 0.88], fogDrift: { x: 7, y: 1.5 },
  wind: 0.08, gust: 0.05, bloom: 0.8, vignette: 0.25, waterSparkle: 0.15, seasonRow: 'season.spring', windowGlow: 0.6,
  waterShallow: [0.42, 0.58, 0.62], waterDeep: [0.18, 0.28, 0.36],
});

const RAIN = atm({
  ambient: [0.6, 0.65, 0.74], sunDir: { x: 0.2, y: 0.6 }, shadowLength: 0.3, shadowAlpha: 0.05,
  tint: [0.95, 0.98, 1.04], saturation: 0.78, contrast: 1.02, fogDensity: 0.22, fogColor: [0.62, 0.68, 0.74], fogDrift: { x: -14, y: 4 },
  wind: 0.6, gust: 0.7, bloom: 0.6, vignette: 0.3, waterSparkle: 0.05, rain: 0.85, seasonRow: 'season.spring', windowGlow: 0.55,
  waterShallow: [0.3, 0.45, 0.52], waterDeep: [0.1, 0.18, 0.26],
});

const WATER = atm({
  ambient: [0.9, 0.74, 0.7], sunDir: { x: 0.9, y: 0.4 }, shadowLength: 1.9, shadowAlpha: 0.45,
  tint: [1.02, 0.97, 0.96], saturation: 1.1, contrast: 1.04, wind: 0.2, gust: 0.2,
  bloom: 0.8, vignette: 0.25, waterSparkle: 1, seasonRow: 'season.summer', windowGlow: 0.5,
  waterShallow: [0.3, 0.62, 0.74], waterDeep: [0.06, 0.16, 0.34],
});

const village = (a: AtmosphereState, lanternsOn: number, fireflies = 0, extra?: (r: IRenderer, t: number) => void, x = CAM.x, y = CAM.y): Scene => ({
  camera: cam(x, y),
  atmosphere: () => a,
  draw(r, t) {
    drawVillage(r, t, x, y, { lanternsOn, windowGlow: a.windowGlow, fireflies });
    extra?.(r, t);
  },
});

const rainOverlay = (r: IRenderer, t: number) => {
  const W = r.view.w, H = r.view.h;
  for (let i = 0; i < 320; i++) {
    const sp = 380 + hash(i, 4) * 160;
    const x = (((hash(i, 1) * (W + 40) - t * sp * 0.18) % (W + 40)) + W + 40) % (W + 40) - 20;
    const y = (((hash(i, 2) * (H + 20) + t * sp) % (H + 20)) + H + 20) % (H + 20) - 10;
    r.overlay({ sprite: 'fx.rain', x, y, rot: 0.18, alpha: 0.35 + hash(i, 3) * 0.4, scaleY: 1 + hash(i, 5) });
  }
};

const seasons: Scene = {
  camera: () => ({ x: 288, y: 120 }),
  atmosphere: () => atm({ ...DAY, cloudShadow: 0.3, seasonRow: 'season.spring', seasonRowNext: 'season.autumn', seasonMix: 0.5 }),
  draw(r) {
    const rows = ['season.spring', 'season.summer', 'season.autumn', 'season.winter'];
    rows.forEach((pal, k) => {
      const ox = k * 144;
      for (let j = -1; j < 17; j++) for (let i = 0; i < 9; i++) {
        r.sprite({ sprite: 'terrain.grass', frame: 16 + Math.floor(hash(i + k * 9, j, 1) * 3), x: ox + i * 16, y: j * 16, layer: 'ground', pal });
      }
      r.sprite({ sprite: 'tree.oak', x: ox + 50, y: 120, pal });
      r.sprite({ sprite: 'tree.oak', x: ox + 96, y: 176, pal });
      r.sprite({ sprite: 'obj.bush', x: ox + 30, y: 186, pal });
      r.sprite({ sprite: 'obj.bush', x: ox + 108, y: 104, pal });
      for (let i = 0; i < 12; i++) r.sprite({ sprite: 'detail.tuft', x: ox + 8 + hash(i, k, 2) * 120, y: 60 + hash(i, k, 3) * 160, pal });
    });
    // A seasonal sprite WITHOUT explicit pal follows the atmosphere cross-fade (spring -> autumn, 50%).
    r.sprite({ sprite: 'obj.bush', x: 288, y: 236, outline: [1, 0.9, 0.5, 1] });
  },
};

const ui: Scene = {
  ...village(DAY, 0),
  ui(r, t) {
    const u = r.ui;
    u.rect(0, 0, u.w, u.h, [0.06, 0.05, 0.1, 0.45]);
    const sx = Math.floor((u.w - 400) / 2), sy = Math.floor((u.h - 216) / 2);
    u.nine('ui.panel', sx + 20, sy + 14, 360, 188);
    text(r, FONT_CHARS, 'LANTERN & LOAM', sx + 36, sy + 28, [0.55, 0.12, 0.14], 2);
    text(r, FONT_CHARS, 'RENDERER UI PASS: NINE-SLICE, CLIP, RECT', sx + 36, sy + 44, [0.17, 0.13, 0.25]);
    for (let i = 0; i < 8; i++) {
      u.nine('ui.slot', sx + 36 + i * 20, sy + 58, 18, 18);
      if (i % 3 !== 2) u.sprite('ui.icon.tea', sx + 37 + i * 20, sy + 59);
    }
    u.rect(sx + 36 + 3 * 20 - 1, sy + 57, 20, 20, [0.98, 0.66, 0.2, 0.35]);
    // energy bar
    u.nine('ui.slot', sx + 36, sy + 84, 120, 10);
    u.rect(sx + 38, sy + 86, 116 * (0.5 + 0.3 * Math.sin(t)), 6, [0.53, 0.75, 0.3, 1]);
    // clipped scrolling list with a nested clip
    u.nine('ui.slot', sx + 36, sy + 100, 150, 88);
    u.pushClip(sx + 39, sy + 103, 144, 82);
    const scroll = (t * 12) % 60;
    for (let i = 0; i < 14; i++) {
      const y = sy + 106 + i * 10 - scroll;
      u.rect(sx + 39, y - 2, 144, 9, i % 2 ? [0.94, 0.9, 0.78, 1] : [0.86, 0.8, 0.66, 1]);
      text(r, FONT_CHARS, `ITEM ${i + 1}  TEA LEAF`, sx + 44, y, [0.17, 0.13, 0.25]);
    }
    u.pushClip(sx + 120, sy + 90, 200, 60);
    u.rect(sx + 150, sy + 103, 30, 82, [0.75, 0.18, 0.16, 0.5]);
    u.popClip();
    u.popClip();
    // sprites: scaled, flipped, palette row, flash
    u.sprite('char.villager', sx + 220, sy + 96, { scale: 3 });
    u.sprite('char.villager', sx + 280, sy + 96, { scale: 3, flipX: true, flash: 0.5 + 0.5 * Math.sin(t * 4) });
    u.sprite('obj.lantern', sx + 330, sy + 110, { scale: 2 });
    u.sprite('obj.lantern', sx + 352, sy + 110, { scale: 2, pal: 'lantern.off' });
    u.sprite('missing.sprite.id', sx + 220, sy + 172);
    text(r, FONT_CHARS, 'MISSING ID -> PLACEHOLDER', sx + 240, sy + 178, [0.17, 0.13, 0.25]);
  },
};

// Stress: ~6000 sprites (tiles + swaying, shadowed props) and 64 flickering lights, night + fog + bloom.
const STRESS_N = 5400;
const stressProps = Array.from({ length: STRESS_N }, (_, i) => {
  const k = hash(i, 9);
  return {
    sprite: k < 0.45 ? 'detail.tuft' : k < 0.7 ? 'obj.bush' : k < 0.9 ? 'char.villager' : 'tree.oak',
    x: 110 + hash(i, 1) * 520, y: 110 + hash(i, 2) * 300,
  };
});
const stress: Scene = {
  camera: (t) => ({ x: 370 + Math.sin(t * 0.3) * 12, y: 260 + Math.cos(t * 0.25) * 8 }),
  atmosphere: () => atm({ ...NIGHT, fogDensity: 0.3 }),
  draw(r, t) {
    for (let j = 0; j < 24; j++) for (let i = 0; i < 40; i++) {
      r.sprite({ sprite: 'terrain.grass', frame: 16 + ((i * 7 + j * 3) % 3), x: 40 + i * 16, y: 96 + j * 16, layer: 'ground' });
    }
    for (const p of stressProps) r.sprite({ sprite: p.sprite, x: p.x, y: p.y });
    for (let i = 0; i < 64; i++) {
      r.light({ x: 110 + hash(i, 11) * 520, y: 110 + hash(i, 12) * 300, radius: 40 + hash(i, 13) * 40, color: [1, 0.7, 0.35], intensity: 1, flicker: 0.5 });
    }
    void t;
  },
};

export const SCENES: Record<string, Scene> = {
  day: village(DAY, 0),
  golden: village(GOLDEN, 0),
  dusk: village(DUSK, 0.9, 8),
  night: village(NIGHT, 1, 24),
  mist: village(MIST, 1),
  rain: village(RAIN, 1, 0, rainOverlay),
  water: village(WATER, 1, 0, undefined, 250, 300),
  seasons,
  ui,
  stress,
};
