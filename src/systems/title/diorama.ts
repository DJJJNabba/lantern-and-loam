/**
 * The living title diorama, drawn with the real renderer in world space far away from every map:
 * sky strips (unlit, cross-faded by time of day), stars and moon, horizon glow, drifting clouds and mist bands, the
 * Grandmother's peaks, the terraced flank whose switchback lamps kindle one by one, Kettlewick's lit windows, tea rows,
 * the foreground wall with swaying grass, and a big paper lantern swinging on its bamboo pole. Fireflies at night.
 */
import type { Game } from '@/core/game';
import type { AtmosphereState, CameraState, IRenderer } from '@/core/render';
import { DEFAULT_ATMOSPHERE } from '@/engine/render/atmosphere-default';
import { BIG_LANTERN, FLANK_LAMPS, HOUSES, LAND_W, LAYERS, VILLAGE_LANTERNS, houseWindows, type LayerSpec } from '@/art/title/layout';
import { SKY_H, SKY_W, starField } from '@/art/title/sky.art';
import { LANTERN_STRING } from '@/art/title/props.art';
import { CYCLE_SECONDS, START_PHASE, lampLevel, moonProgress, sampleCycle, wrapPhase, type TitleLook } from './cycle';

/** World-space centre of the diorama (far from any map so nothing else is in view). */
const OX = -8000, OY = -8000;
const AMBER: [number, number, number] = [1, 0.68, 0.34];
const WARM: [number, number, number] = [1, 0.66, 0.3];

interface Fly { x: number; y: number; vx: number; vy: number; phase: number; life: number }

export class Diorama {
  /** Seconds since the title opened. */
  t = 0;
  /** Phase offset (0..1) added to the cycle; set by the `titletime` param or tests. */
  phase0 = START_PHASE;
  /** Freeze the cycle (screenshots). */
  frozen = false;
  private look: TitleLook = sampleCycle(START_PHASE);
  private readonly atmo: AtmosphereState = { ...DEFAULT_ATMOSPHERE, ambient: [1, 1, 1], tint: [1, 1, 1], fogColor: [1, 1, 1], sunDir: { x: 0.3, y: 0.6 } };
  private readonly cam: CameraState = { x: OX, y: OY };
  private readonly stars = starField(90, LAND_W, 170);
  private readonly flies: Fly[] = [];
  private pan = 0;
  private parX = 0;
  private parY = 0;
  private swing = 0;
  private swingV = 0;

  constructor(private readonly game: Game) {}

  get phase(): number { return wrapPhase(this.phase0 + (this.frozen ? 0 : this.t / CYCLE_SECONDS)); }
  get dark(): number { return this.look.dark; }

  private reduceMotion(): boolean {
    const s = this.game.settings;
    try { return !!(s.get('reduceMotion', false) || s.get('ui.reduceMotion', false)); } catch { return false; }
  }

  update(dt: number): void {
    this.t += dt;
    this.look = sampleCycle(this.phase);
    const calm = this.reduceMotion();
    this.pan = calm ? 0 : Math.sin(this.t * 0.04) * 16;
    // gentle pointer parallax on mouse devices (no hover on touch)
    const p = this.game.input?.pointer;
    const r = this.game.renderer;
    if (p && r && p.present && this.game.input.mode === 'kbm' && !calm) {
      const tx = (p.ui.x / Math.max(1, r.uiView.w) - 0.5) * 2, ty = (p.ui.y / Math.max(1, r.uiView.h) - 0.5) * 2;
      this.parX += (tx - this.parX) * Math.min(1, dt * 1.5);
      this.parY += (ty - this.parY) * Math.min(1, dt * 1.5);
    } else { this.parX *= 0.98; this.parY *= 0.98; }
    // the big lantern: a damped pendulum pushed by gusts
    const gust = calm ? 0 : Math.sin(this.t * 0.7) * 0.6 + Math.sin(this.t * 1.73 + 1) * 0.4;
    this.swingV += (-this.swing * 3.2 + gust * 0.35 - this.swingV * 0.6) * dt;
    this.swing += this.swingV * dt;
    if (calm) this.swing *= 0.9;
    this.updateFlies(dt);
  }

  camera(): CameraState { return this.cam; }

  atmosphere(): AtmosphereState {
    const a = this.atmo, l = this.look;
    a.ambient = l.ambient; a.tint = l.tint; a.saturation = l.saturation; a.contrast = l.contrast;
    a.fogDensity = l.fog; a.fogColor = l.fogColor; a.fogDrift = { x: 5, y: 0.5 };
    a.bloom = l.bloom; a.vignette = l.vignette; a.windowGlow = Math.min(1, l.dark * 1.15);
    a.shadowAlpha = 0; a.shadowLength = 0.5; a.cloudShadow = l.cloudShadow; a.cloudDrift = { x: 7, y: 1 };
    a.wind = 0.35; a.gust = 0.45; a.waterSparkle = 0; a.rain = 0; a.flash = 0; a.indoor = false; a.seasonRow = 'season.spring';
    return a;
  }

  /** Submit the whole scene (between renderer.begin and end). */
  draw(): void {
    const r = this.game.renderer;
    if (!r) return;
    const vw = r.view.w, vh = r.view.h;
    const B = OY + vh / 2; // bottom of the view
    const L = this.look;
    const t = this.t;
    const layerX = (par: number) => OX - this.pan * par - this.parX * 10 * par;
    const layerY = (spec: LayerSpec) => B - spec.base + this.parY * 4 * spec.par;

    // --- sky (unlit strips cross-faded) + horizon glow + stars + moon + clouds
    const skyBottom = B - 96;
    const x0 = OX - vw / 2 - 2;
    const tiles = Math.ceil((vw + 4) / SKY_W) + 1;
    const skyOrder: (keyof TitleLook['sky'])[] = ['night', 'dawn', 'day', 'dusk'];
    let base = true;
    for (const k of skyOrder) {
      const wgt = L.sky[k];
      if (wgt < 0.01) continue;
      for (let i = 0; i < tiles; i++) r.sprite({ sprite: `title.sky.${k}`, x: x0 + i * SKY_W, y: skyBottom - SKY_H, layer: 'ground', lit: false, alpha: base ? 1 : wgt, shadow: 'none' });
      base = false;
    }
    if (L.stars > 0.02) {
      const sx0 = layerX(0.02) - LAND_W / 2, sy0 = skyBottom - SKY_H + 6;
      for (const s of this.stars) {
        const tw = 0.55 + 0.45 * Math.sin(t * (1.3 + (s.phase % 1.7)) + s.phase * 5);
        r.sprite({ sprite: 'title.star', frame: s.kind, x: sx0 + s.x, y: sy0 + s.y + (SKY_H - 230), layer: 'ground', lit: false, alpha: L.stars * tw, shadow: 'none' });
      }
    }
    if (L.stars > 0.6) {
      // an occasional shooting star (every ~9 s, deterministic from time)
      const cyc = this.t / 9, k = Math.floor(cyc), f = cyc - k;
      if (f < 0.12) {
        const sx = OX - 180 + ((k * 137) % 300), sy = B - 250 + ((k * 61) % 50);
        const e = f / 0.12;
        r.sprite({ sprite: 'title.streak', x: sx + e * 60, y: sy + e * 22, rot: 0.35, layer: 'ground', lit: false, alpha: Math.sin(e * Math.PI) * L.stars, shadow: 'none' });
      }
    }
    const mp = moonProgress(this.phase);
    if (mp >= 0) {
      const ma = Math.min(1, Math.min(mp, 1 - mp) * 8);
      const mx = layerX(0.03) - 236 + mp * 150, my = B - 150 - Math.sin(mp * Math.PI) * 36;
      r.sprite({ sprite: 'title.moon', frame: 1, x: mx, y: my, layer: 'ground', lit: false, alpha: ma, scaleX: 2, scaleY: 2, shadow: 'none' });
      r.sprite({ sprite: 'title.moon', frame: 0, x: mx, y: my, layer: 'ground', lit: false, alpha: ma, shadow: 'none' });
    }
    if (L.horizon > 0.02) r.sprite({ sprite: 'title.horizon', x: layerX(0.04) + L.horizonU * 260, y: B - 86, layer: 'ground', lit: false, alpha: L.horizon, scaleX: 1.6, shadow: 'none' });
    for (let i = 0; i < 4; i++) {
      const sp = 3 + i * 1.3;
      const span = vw + 260;
      const cx = OX - span / 2 + ((t * sp + i * 210) % span);
      r.sprite({ sprite: `title.cloud.${i % 3}`, x: cx, y: B - 196 + i * 17, layer: 'ground', alpha: 0.75 - i * 0.08, shadow: 'none' });
    }

    // --- land, back to front, with mist bands between
    const land = (spec: LayerSpec) => r.sprite({ sprite: spec.id, x: layerX(spec.par), y: layerY(spec), layer: 'ground', shadow: 'none' });
    land(LAYERS.peaksFar);
    this.mist(r, B - 96, 0.08, 0.55, 0);
    land(LAYERS.peaksNear);
    this.mist(r, B - 84, 0.16, 0.6, 1);
    land(LAYERS.flank);
    this.flankLamps(r, layerX(LAYERS.flank.par), layerY(LAYERS.flank));
    this.mist(r, B - 70, 0.3, 0.45, 2);
    land(LAYERS.village);
    this.village(r, layerX(LAYERS.village.par), layerY(LAYERS.village));
    this.mist(r, B - 46, 0.5, 0.3 + L.fog * 0.6, 3);
    land(LAYERS.tea);
    land(LAYERS.wall);

    // --- foreground life: grass tufts (sway), the pole and the big lantern, fireflies
    const fx = layerX(1), fy = layerY(LAYERS.wall) - LAYERS.wall.h + 10;
    const tufts: [number, number][] = [[-236, 0], [-200, 1], [-150, 2], [-96, 0], [-30, 1], [40, 2], [110, 0], [160, 1], [232, 2]];
    for (const [u, f] of tufts) r.sprite({ sprite: 'title.tuft', frame: f, x: fx + u, y: fy + 2, layer: 'ground', sway: 1.5, swayPhase: u * 0.1, shadow: 'none' });
    this.bigLantern(r, B);
    this.drawFlies(r, B);
  }

  private mist(r: IRenderer, y: number, par: number, alpha: number, k: number): void {
    const drift = (this.t * (2 + k * 0.7) + k * 97) % 256;
    const x = OX - this.pan * par - 384 + drift;
    for (let i = 0; i < 4; i++) r.sprite({ sprite: 'title.mist', frame: (i + k) % 2, x: x + i * 230, y, layer: 'ground', alpha: Math.min(1, alpha * (0.8 + this.look.fog * 1.4)), scaleX: 1.1, scaleY: 1.3, shadow: 'none' });
  }

  private flankLamps(r: IRenderer, lx: number, ly: number): void {
    const n = FLANK_LAMPS.length;
    for (let i = 0; i < n; i++) {
      const [u, v] = FLANK_LAMPS[i];
      const lv = lampLevel(i, n, this.look.dark);
      const x = lx + u, y = ly - v - 2;
      if (lv <= 0.01) { r.sprite({ sprite: 'title.lamp', frame: 1, x, y, layer: 'ground', shadow: 'none' }); continue; }
      const tw = 0.82 + 0.18 * Math.sin(this.t * (2.1 + i * 0.37) + i * 1.9);
      r.sprite({ sprite: 'title.lamp', frame: 0, x, y, layer: 'ground', alpha: Math.min(1, lv * 1.2) * tw, shadow: 'none' });
      r.light({ x, y, radius: 9, color: AMBER, intensity: 0.7 * lv * tw, flicker: 0.3 });
    }
  }

  private village(r: IRenderer, lx: number, ly: number): void {
    const d = this.look.dark;
    let wi = 0;
    for (const hs of HOUSES) {
      for (const [u, v] of houseWindows(hs)) {
        const lv = Math.max(0, Math.min(1, (d - (0.22 + (wi % 5) * 0.08)) / 0.08));
        wi++;
        if (lv > 0) {
          r.sprite({ sprite: 'title.pane', x: lx + u - 0.5, y: ly - v - 0.5, layer: 'ground', alpha: lv, shadow: 'none' });
          r.light({ x: lx + u, y: ly - v - 1, radius: 6, color: WARM, intensity: 0.5 * lv, flicker: 0.1 });
        }
      }
    }
    // chimney smoke drifting from three roofs
    for (const [k, hs] of [[0, HOUSES[4]], [1, HOUSES[6]], [2, HOUSES[1]]] as const) {
      const cx = lx + hs.u - hs.w / 4, cy = ly - hs.v - hs.h - hs.roof;
      for (let j = 0; j < 5; j++) {
        const age = ((this.t * 0.35 + j / 5 + k * 0.31) % 1);
        const a = Math.sin(age * Math.PI) * 0.55;
        r.sprite({ sprite: 'title.puff', x: cx + age * 14 + Math.sin(age * 5 + k) * 2, y: cy - age * 26, layer: 'ground', alpha: a, scaleX: 0.5 + age * 1.1, scaleY: 0.5 + age * 0.9, shadow: 'none' });
      }
    }
    for (let i = 0; i < VILLAGE_LANTERNS.length; i++) {
      const [u, v] = VILLAGE_LANTERNS[i];
      const lv = lampLevel(i, VILLAGE_LANTERNS.length, d * 1.1);
      const x = lx + u, y = ly - v - 7;
      r.sprite({ sprite: 'title.lamp', frame: lv > 0.05 ? 2 : 3, x, y, layer: 'ground', shadow: 'none' });
      if (lv > 0.05) r.light({ x, y, radius: 14, color: AMBER, intensity: 0.8 * lv, flicker: 0.4 });
    }
  }

  private bigLantern(r: IRenderer, B: number): void {
    const px = OX + BIG_LANTERN.u - this.pan - this.parX * 10, py = B - BIG_LANTERN.v + this.parY * 4;
    r.sprite({ sprite: 'title.pole', x: px + 26, y: B + 6 + this.parY * 4, layer: 'ground', shadow: 'none' });
    const rot = this.swing * 0.28;
    const lit = Math.max(0, Math.min(1, (this.look.dark - 0.15) / 0.15));
    const hx = px, hy = py + 1;
    if (lit < 1) r.sprite({ sprite: 'title.lantern', frame: 1, x: hx, y: hy, rot, layer: 'ground', shadow: 'none' });
    if (lit > 0) {
      r.sprite({ sprite: 'title.lantern', frame: 0, x: hx, y: hy, rot, layer: 'ground', alpha: lit, shadow: 'none' });
      const cy = LANTERN_STRING + 19;
      const lxp = hx - Math.sin(rot) * cy, lyp = hy + Math.cos(rot) * cy;
      const fl = 0.9 + 0.1 * Math.sin(this.t * 7.3) * Math.sin(this.t * 3.1);
      r.light({ x: lxp, y: lyp, radius: 90, color: AMBER, intensity: 1.05 * lit * fl, flicker: 0.25 });
    }
  }

  private updateFlies(dt: number): void {
    const want = Math.round(Math.max(0, this.look.dark - 0.45) * 2 * 22);
    while (this.flies.length < want) {
      this.flies.push({ x: (Math.random() - 0.5) * 460, y: 20 + Math.random() * 70, vx: 0, vy: 0, phase: Math.random() * 6.28, life: 0 });
    }
    for (let i = this.flies.length - 1; i >= 0; i--) {
      const f = this.flies[i];
      f.life += dt;
      f.vx += (Math.sin(this.t * 0.9 + f.phase * 3) * 6 - f.vx) * dt;
      f.vy += (Math.cos(this.t * 0.7 + f.phase * 2) * 3 - f.vy) * dt;
      f.x += f.vx * dt; f.y += f.vy * dt;
      if (this.flies.length > want && f.life > 2 && Math.random() < dt * 0.5) this.flies.splice(i, 1);
    }
  }

  private drawFlies(r: IRenderer, B: number): void {
    for (const f of this.flies) {
      const blink = Math.max(0, Math.sin(this.t * 1.7 + f.phase * 4));
      const a = Math.min(1, f.life) * blink;
      if (a < 0.05) continue;
      const x = OX + f.x - this.pan * 0.85, y = B - f.y;
      r.sprite({ sprite: 'title.firefly', x, y, layer: 'ground', alpha: a, shadow: 'none' });
      if (a > 0.6) r.light({ x, y, radius: 6, color: [0.8, 1, 0.45], intensity: 0.4 * a });
    }
  }
}
