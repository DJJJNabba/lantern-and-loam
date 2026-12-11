/**
 * Software IRenderer for Node tools and tests: collects the world view's SpriteCmds / LightCmds and rasterises them
 * into an RGBA image (palette rows, `@season` variants, flips, scale, rotation, alpha, tint, emissive pixels, a
 * simple light composite). It is how tools/map-preview.ts renders a map with the *same* drawing code as the game.
 * No shaders: water is the art's own colour, no cast shadows, no fog/bloom.
 */
import type { AtlasData, Frame, ISpriteStore } from '@/core/art';
import type { AtmosphereState, CameraState, IRenderer, Layer, LightCmd, RenderQuality, SpriteCmd, UiDraw } from '@/core/render';
import type { Rect, RGB } from '@/core/types';

const LAYERS: Record<Layer, number> = { water: 0, ground: 1, detail: 2, shadow: 3, sorted: 4, overhead: 5, fx: 6, glow: 7 };

interface Item { c: SpriteCmd; layer: number; key: number; seq: number }

const noopUi: UiDraw = { w: 400, h: 216, sprite: () => {}, nine: () => {}, rect: () => {}, pushClip: () => {}, popClip: () => {} };

export interface SoftLook {
  /** Ambient light multiplier (1,1,1 = unlit day). */
  ambient: RGB;
  /** `season.<s>` row for seasonal sprites ('' = base). */
  seasonRow: string;
  /** 0..1 blend of the `windows.lit` row into non-seasonal sprites. */
  windowGlow: number;
  /** Apply point lights (night previews). */
  lights: boolean;
}

export class SoftRenderer implements IRenderer {
  readonly canvas = null as unknown as HTMLCanvasElement;
  readonly view: { w: number; h: number; scale: number };
  readonly uiView = { w: 400, h: 216, scale: 1 };
  readonly ui = noopUi;
  readonly quality: RenderQuality = { bloom: false, shadows: false, water: false, fog: false, clouds: false };
  readonly time = 0;
  readonly stats = { drawCalls: 0, sprites: 0, lights: 0 };
  /** Solid white frame (flat terrain fallbacks), registered in the store as `wv.white`. */
  readonly frames: { white: Frame };
  readonly items: Item[] = [];
  readonly lights: LightCmd[] = [];
  private seq = 0;
  private cam: CameraState = { x: 0, y: 0 };

  constructor(private readonly store: ISpriteStore & { add?(b: readonly import('@/core/art').BakedSprite[]): unknown }, readonly rect: Rect) {
    this.view = { w: rect.w, h: rect.h, scale: 1 };
    if (!store.has('wv.white')) store.add?.([{ id: 'wv.white', w: 1, h: 1, anchor: [0, 0], frames: [{ w: 1, h: 1, idx: new Uint8Array([1]) }] }]);
    this.frames = { white: store.frame('wv.white') };
  }

  setAtlas(_a: AtlasData): void {}
  palRow(id: string): number { const i = this.store.atlas.palette.rows.findIndex((r) => r.id === id); return i < 0 ? 0 : i; }
  setScale(): void {}
  setQuality(): void {}
  begin(camera: CameraState, _a: AtmosphereState): void { this.cam = camera; this.items.length = 0; this.lights.length = 0; this.seq = 0; }
  sprite(cmd: SpriteCmd): void {
    const layer = LAYERS[cmd.layer ?? 'sorted'] ?? 4;
    this.items.push({ c: { ...cmd }, layer, key: cmd.sortY ?? cmd.y, seq: this.seq++ });
    this.stats.sprites++;
  }
  light(cmd: LightCmd): void { this.lights.push({ ...cmd }); this.stats.lights++; }
  overlay(_c: SpriteCmd): void {}
  end(): void {}
  screenToWorld(x: number, y: number): { x: number; y: number } { return { x, y }; }
  screenToUi(x: number, y: number): { x: number; y: number } { return { x, y }; }
  worldToUi(x: number, y: number): { x: number; y: number } { return { x: x - this.cam.x, y: y - this.cam.y }; }

  /** Clear the collected commands (between passes). */
  clear(): void { this.items.length = 0; this.lights.length = 0; this.seq = 0; this.stats.sprites = 0; this.stats.lights = 0; }

  /** Rasterise everything collected so far into an RGBA image of `rect` (w*h*4). */
  render(look: SoftLook): Uint8Array {
    const { w, h } = this.rect;
    const rgb = new Float32Array(w * h * 3);
    const em = new Float32Array(w * h);
    const pal = this.store.atlas.palette;
    const rowOf = (id: string): Uint8Array => (pal.rows.find((r) => r.id === id) ?? pal.rows[0]).rgba;
    const emOf = (id: string): Uint8Array => (pal.rows.find((r) => r.id === id) ?? pal.rows[0]).emissive;
    const base = rowOf('base'), baseE = emOf('base');
    const season = look.seasonRow ? rowOf(look.seasonRow) : base, seasonE = look.seasonRow ? emOf(look.seasonRow) : baseE;
    const g = Math.max(0, Math.min(1, look.windowGlow));
    const win = rowOf('windows.lit'), winE = emOf('windows.lit');
    const mixed = new Uint8Array(1024), mixedE = new Uint8Array(256);
    for (let i = 0; i < 1024; i++) mixed[i] = base[i] + (win[i] - base[i]) * g;
    for (let i = 0; i < 256; i++) mixedE[i] = baseE[i] + (winE[i] - baseE[i]) * g;
    const seasonName = look.seasonRow.startsWith('season.') ? look.seasonRow.slice(7) : '';

    const items = this.items.slice().sort((a, b) => a.layer - b.layer || ((a.layer === 4 || a.layer === 5) ? a.key - b.key : 0) || a.seq - b.seq);
    for (const it of items) {
      const c = it.c;
      let f: Frame;
      if (typeof c.sprite === 'string') {
        const m0 = this.store.frames(c.sprite)[0]?.meta;
        f = this.store.frame(c.sprite, c.frame ?? 0, m0?.seasonal && seasonName ? seasonName : undefined);
      } else f = c.sprite;
      const img = this.store.atlas.pages[f.page];
      if (!img) continue;
      let lut = base, lutE = baseE;
      if (c.pal !== undefined) {
        const row = typeof c.pal === 'number' ? pal.rows[c.pal] : pal.rows.find((r) => r.id === c.pal);
        if (row) { lut = row.rgba; lutE = row.emissive; }
      } else if (f.meta?.seasonal) { lut = season; lutE = seasonE; }
      else if (g > 0) { lut = mixed; lutE = mixedE; }
      const glow = it.layer === 7, unlit = c.lit === false || glow;
      const alpha = c.alpha ?? 1;
      if (alpha <= 0.003) continue;
      const tint = c.tint;
      const sx = (c.scaleX ?? 1) * (c.flipX ? -1 : 1), sy = c.scaleY ?? 1;
      const rot = c.rot ?? 0, cs = Math.cos(rot), sn = Math.sin(rot);
      const ox = c.x - this.rect.x, oy = c.y - (c.z ?? 0) - this.rect.y;
      // bounding box of the transformed frame
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const [u, v] of [[0, 0], [f.w, 0], [0, f.h], [f.w, f.h]]) {
        const lx = (u - f.ax) * sx, ly = (v - f.ay) * sy;
        const X = ox + lx * cs - ly * sn, Y = oy + lx * sn + ly * cs;
        x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y);
      }
      const X0 = Math.max(0, Math.floor(x0)), X1 = Math.min(w, Math.ceil(x1)), Y0 = Math.max(0, Math.floor(y0)), Y1 = Math.min(h, Math.ceil(y1));
      if (X0 >= X1 || Y0 >= Y1 || sx === 0 || sy === 0) continue;
      for (let Y = Y0; Y < Y1; Y++) {
        for (let X = X0; X < X1; X++) {
          // inverse transform of the pixel centre
          const dx = X + 0.5 - ox, dy = Y + 0.5 - oy;
          const lx = dx * cs + dy * sn, ly = -dx * sn + dy * cs;
          const u = Math.floor(lx / sx + f.ax), v = Math.floor(ly / sy + f.ay);
          if (u < 0 || v < 0 || u >= f.w || v >= f.h) continue;
          const s = (f.y + v) * img.w + f.x + u;
          const idx = img.idx[s];
          if (!idx) continue;
          const a = (img.alpha ? img.alpha[s] / 255 : 1) * alpha;
          if (a <= 0) continue;
          let r = lut[idx * 4] / 255, gg = lut[idx * 4 + 1] / 255, b = lut[idx * 4 + 2] / 255;
          if (tint) { r *= tint[0]; gg *= tint[1]; b *= tint[2]; }
          const o = Y * w + X, o3 = o * 3;
          if (glow) { rgb[o3] += r * a; rgb[o3 + 1] += gg * a; rgb[o3 + 2] += b * a; em[o] = Math.max(em[o], a); continue; }
          rgb[o3] += (r - rgb[o3]) * a; rgb[o3 + 1] += (gg - rgb[o3 + 1]) * a; rgb[o3 + 2] += (b - rgb[o3 + 2]) * a;
          const e = unlit ? 1 : lutE[idx] / 255;
          em[o] += (e - em[o]) * a;
        }
      }
    }

    // light composite: albedo * (ambient + lights) blended towards albedo by emissive strength
    const amb = look.ambient;
    const lit = !(amb[0] >= 0.999 && amb[1] >= 0.999 && amb[2] >= 0.999) || (look.lights && this.lights.length > 0);
    const out = new Uint8Array(w * h * 4);
    let L: Float32Array | null = null;
    if (lit) {
      L = new Float32Array(w * h * 3);
      for (let i = 0; i < w * h; i++) { L[i * 3] = amb[0]; L[i * 3 + 1] = amb[1]; L[i * 3 + 2] = amb[2]; }
      if (look.lights) {
        // like the GPU renderer: point lights are attenuated by day (1 - 0.5 * smoothstep(.6, 1, ambient luma))
        const lum = amb[0] * 0.2126 + amb[1] * 0.7152 + amb[2] * 0.0722;
        const sm = Math.min(1, Math.max(0, (lum - 0.6) / 0.4)), day = 1 - 0.5 * sm * sm * (3 - 2 * sm);
        for (const l of this.lights) {
          const cx = l.x - this.rect.x, cy = l.y - this.rect.y, R = l.radius * 1.15, k = (l.intensity ?? 1) * 1.1 * day;
          const xa = Math.max(0, Math.floor(cx - R)), xb = Math.min(w, Math.ceil(cx + R)), ya = Math.max(0, Math.floor(cy - R)), yb = Math.min(h, Math.ceil(cy + R));
          for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) {
            const d2 = ((x - cx) ** 2 + (y - cy) ** 2) / (R * R);
            if (d2 >= 1) continue;
            const f = (1 - d2) * (1 - d2) * k, o = (y * w + x) * 3;
            L[o] += l.color[0] * f; L[o + 1] += l.color[1] * f; L[o + 2] += l.color[2] * f;
          }
        }
      }
    }
    for (let i = 0; i < w * h; i++) {
      let r = rgb[i * 3], gg = rgb[i * 3 + 1], b = rgb[i * 3 + 2];
      if (L) {
        const e = Math.min(1, em[i]);
        r *= Math.min(1.35, L[i * 3]) * (1 - e) + e; gg *= Math.min(1.35, L[i * 3 + 1]) * (1 - e) + e; b *= Math.min(1.35, L[i * 3 + 2]) * (1 - e) + e;
      }
      out[i * 4] = Math.max(0, Math.min(255, Math.round(r * 255)));
      out[i * 4 + 1] = Math.max(0, Math.min(255, Math.round(gg * 255)));
      out[i * 4 + 2] = Math.max(0, Math.min(255, Math.round(b * 255)));
      out[i * 4 + 3] = 255;
    }
    return out;
  }
}
