/**
 * In-page compositor for the video thumbnail (driven by thumbnail.ts): slanted panels of trailer frames, the game's
 * logo and a line in the game's title font. Everything on it comes from the game: the frames are filmed from it and
 * the logo and letters are rasterised from the art modules, at whole-pixel scales.
 */
import titleArt from '@/art/fonts/title.art';
import logoArt from '@/art/ui/logo.art';
import { palette } from '@/art/palette';
import { bakeOne, fontFrom, measure, run, type Font } from './titles';

export interface Panel {
  /** The frame, as a data URL. */
  src: string;
  /** Point of interest in the picture, 0..1 (the picture excludes letterbox bars: see `bars`). */
  cx: number; cy: number;
  /** 1 = the picture just covers the panel; below 1 it stops short of the bottom, which the logo covers anyway. */
  zoom: number;
  /** Letterbox bars to ignore, as fractions of the frame height (top, bottom). */
  bars?: [number, number];
}
export interface ThumbConfig {
  w: number; h: number;
  panels: Panel[];
  /** Words and their colours, drawn on one line under the logo. */
  line: [string, string][];
  /** Where the point of interest sits in each panel, as a fraction of the height (the logo covers the lower half). */
  focusY?: number;
  /** Logo width as a fraction of the canvas width. */
  logoWidth?: number;
}

const INK = '#1a1423';

const mk = (w: number, h: number): HTMLCanvasElement => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
const load = (src: string): Promise<HTMLImageElement> => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('image failed to load')); i.src = src; });

function logoLayers(): { color: HTMLCanvasElement; glow: HTMLCanvasElement; w: number; h: number } {
  const f = bakeOne(logoArt, 'ui.logo').frames[0];
  const color = mk(f.w, f.h), glow = mk(f.w, f.h);
  const c1 = color.getContext('2d')!, c2 = glow.getContext('2d')!;
  const a = c1.createImageData(f.w, f.h), b = c2.createImageData(f.w, f.h);
  for (let i = 0; i < f.w * f.h; i++) {
    const idx = f.idx[i];
    if (!idx) continue;
    a.data[i * 4] = palette.rgba[idx * 4]; a.data[i * 4 + 1] = palette.rgba[idx * 4 + 1]; a.data[i * 4 + 2] = palette.rgba[idx * 4 + 2];
    a.data[i * 4 + 3] = f.alpha ? f.alpha[i] : 255;
    const e = palette.emissive[idx] ?? 0;
    if (e > 0) { b.data[i * 4] = 255; b.data[i * 4 + 1] = 190; b.data[i * 4 + 2] = 80; b.data[i * 4 + 3] = Math.min(255, 96 + e); }
  }
  c1.putImageData(a, 0, 0); c2.putImageData(b, 0, 0);
  return { color, glow, w: f.w, h: f.h };
}

/** A copy of `src` scaled by a whole number with hard pixels. */
function pixelScale(src: HTMLCanvasElement, s: number): HTMLCanvasElement {
  const c = mk(src.width * s, src.height * s), x = c.getContext('2d')!;
  x.imageSmoothingEnabled = false;
  x.drawImage(src, 0, 0, c.width, c.height);
  return c;
}
/** The shape of `src` filled with one colour. */
function silhouette(src: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const c = mk(src.width, src.height), x = c.getContext('2d')!;
  x.drawImage(src, 0, 0);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
  return c;
}

async function render(cfg: ThumbConfig): Promise<{ png: string; missing: string }> {
  const W = cfg.w, H = cfg.h, u = W / 1280;
  const cv = mk(W, H), ctx = cv.getContext('2d')!;
  document.body.appendChild(cv);
  ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H);

  // --- slanted panels
  const n = cfg.panels.length, slant = n > 1 ? 0.09 * W : 0;
  const top = (k: number): number => (k <= 0 ? -slant : k >= n ? W + slant : (k * W) / n + slant / 2);
  const bot = (k: number): number => (k <= 0 ? -slant : k >= n ? W + slant : (k * W) / n - slant / 2);
  const focusY = cfg.focusY ?? 0.3;
  for (let i = 0; i < n; i++) {
    const p = cfg.panels[i], img = await load(p.src);
    const [b0, b1] = p.bars ?? [0, 0];
    const sy0 = img.height * b0, sh = img.height * (1 - b0 - b1), sw = img.width;
    const x0 = Math.max(0, Math.min(top(i), bot(i))), x1 = Math.min(W, Math.max(top(i + 1), bot(i + 1)));
    const bw = x1 - x0;
    const s = Math.max(bw / sw, H / sh) * p.zoom;
    // put the point of interest at (panel centre, focusY) without uncovering the top or the sides; the picture may
    // end above the bottom edge, where it fades into the night behind the logo
    const mid = (Math.max(0, (top(i) + bot(i)) / 2) + Math.min(W, (top(i + 1) + bot(i + 1)) / 2)) / 2;
    let dx = mid - p.cx * sw * s, dy = focusY * H - p.cy * sh * s;
    dx = Math.min(x0, Math.max(x1 - sw * s, dx));
    dy = Math.min(0, dy);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(top(i), 0); ctx.lineTo(top(i + 1), 0); ctx.lineTo(bot(i + 1), H); ctx.lineTo(bot(i), H); ctx.closePath();
    ctx.clip();
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.filter = 'saturate(1.18) contrast(1.06) brightness(1.04)';
    ctx.drawImage(img, 0, sy0, sw, sh, dx, dy, sw * s, sh * s);
    ctx.filter = 'none';
    const end = dy + sh * s;
    if (end < H) {
      const fade = ctx.createLinearGradient(0, end - 0.22 * H, 0, end);
      fade.addColorStop(0, 'rgba(26,20,35,0)'); fade.addColorStop(1, 'rgba(26,20,35,1)');
      ctx.fillStyle = fade; ctx.fillRect(0, end - 0.22 * H, W, 0.22 * H + 2);
    }
    ctx.restore();
  }
  // dividers: an ink band with a paper core
  for (let k = 1; k < n; k++) {
    for (const [width, color] of [[13 * u, INK], [3 * u, '#fbf6e4']] as const) {
      ctx.beginPath(); ctx.moveTo(top(k), -10); ctx.lineTo(bot(k), H + 10);
      ctx.lineWidth = width; ctx.strokeStyle = color; ctx.stroke();
    }
  }

  // --- shade: a vignette, and night falling towards the bottom where the logo sits
  const vg = ctx.createRadialGradient(W / 2, H * 0.4, W * 0.3, W / 2, H * 0.45, W * 0.78);
  vg.addColorStop(0, 'rgba(26,20,35,0)'); vg.addColorStop(1, 'rgba(26,20,35,0.5)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  const sh = ctx.createLinearGradient(0, 0, 0, H);
  sh.addColorStop(0, 'rgba(26,20,35,0.12)'); sh.addColorStop(0.3, 'rgba(26,20,35,0)');
  sh.addColorStop(0.52, 'rgba(26,20,35,0.5)'); sh.addColorStop(0.78, 'rgba(26,20,35,0.8)'); sh.addColorStop(1, 'rgba(26,20,35,0.94)');
  ctx.fillStyle = sh; ctx.fillRect(0, 0, W, H);

  // --- logo: dark halo, lantern glow, hard pixels
  const L = logoLayers();
  const ls = Math.max(1, Math.round(((cfg.logoWidth ?? 0.8) * W) / L.w));
  const big = pixelScale(L.color, ls), bigGlow = pixelScale(L.glow, ls);
  const lx = Math.round((W - big.width) / 2), ly = Math.round(H * 0.6 - big.height / 2);
  const halo = silhouette(big, INK);
  ctx.save();
  ctx.filter = `blur(${22 * u}px)`; ctx.globalAlpha = 0.9;
  ctx.drawImage(halo, lx, ly); ctx.drawImage(halo, lx, ly);
  ctx.filter = `blur(${5 * u}px)`; ctx.globalAlpha = 1;
  ctx.drawImage(halo, lx, ly + 4 * u);
  ctx.restore();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(big, lx, ly);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.filter = `blur(${16 * u}px)`; ctx.globalAlpha = 0.95;
  ctx.drawImage(bigGlow, lx, ly);
  ctx.filter = `blur(${44 * u}px)`; ctx.globalAlpha = 0.7;
  ctx.drawImage(bigGlow, lx, ly);
  ctx.restore();

  // --- the line under the logo, in the game's title font
  const font: Font = fontFrom(bakeOne(titleArt, 'font.title'));
  const text = cfg.line.map(([t]) => t).join('');
  const missing = [...new Set([...text].filter((ch) => ch !== ' ' && !font.m.glyphs[ch]))].join('');
  const ts = Math.max(1, Math.round((0.58 * W) / measure(font, text, 1)));
  const tw = measure(font, text, 1) * ts, tx = Math.round((W - tw) / 2), ty = Math.round(ly + big.height + 10 * u);
  const layer = mk(W, H), lc = layer.getContext('2d')!;
  const draw = (c: CanvasRenderingContext2D, ox: number, oy: number, force?: string): void => {
    let x = tx + ox;
    for (const [t, color] of cfg.line) { run(c, font, t, x, ty + oy, ts, force ?? color, 1); x += (measure(font, t, 1) + 1) * ts; }
  };
  draw(lc, 0, 0, INK);
  ctx.save();
  ctx.filter = `blur(${7 * u}px)`; ctx.globalAlpha = 0.95;
  ctx.drawImage(layer, 0, 0); ctx.drawImage(layer, 0, 0);
  ctx.restore();
  draw(ctx, ts, ts, INK);
  draw(ctx, 0, 0);

  return { png: cv.toDataURL('image/png'), missing };
}

(window as unknown as { __thumbnail: typeof render }).__thumbnail = render;
