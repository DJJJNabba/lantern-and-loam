/**
 * Title layer for the trailer: the game's own pixel fonts and logo, rasterised from the art modules, animated on a
 * 1920x1080 2D canvas that the post pipeline composites over the picture.
 */
import type { BakedSprite, IndexedImage, SpriteSource } from '@/core/art';
import { palette } from '@/art/palette';
import titleArt from '@/art/fonts/title.art';
import bodyArt from '@/art/fonts/body.art';
import logoArt from '@/art/ui/logo.art';
import { TITLES, type Title } from './timeline';

interface Glyph { frame: number; advance: number; left?: number }
interface Metrics { lineHeight: number; baseline: number; cellW: number; cellH: number; space: number; capHeight: number; glyphs: Record<string, Glyph>; kerning?: Record<string, number> }
export interface Font { sheet: HTMLCanvasElement; m: Metrics; tinted: Map<string, HTMLCanvasElement> }

const W = 1920, H = 1080;
const PAPER = '#fbf6e4', AMBER = '#fdd060', MIST = '#cfdcdc', INK = '#1a1423';

export function bakeOne(src: unknown, id: string): BakedSprite {
  const list = (Array.isArray(src) ? src : [src]) as SpriteSource[];
  const s = list.find((x) => x.id === id) ?? list[0];
  return s.bake();
}
function canvas(w: number, h: number): HTMLCanvasElement { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }

export function fontFrom(b: BakedSprite): Font {
  const m = (b.meta as { font: Metrics }).font;
  const sheet = canvas(b.w * b.frames.length, b.h);
  const ctx = sheet.getContext('2d')!;
  const img = ctx.createImageData(sheet.width, sheet.height);
  b.frames.forEach((f: IndexedImage, i: number) => {
    for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
      if (!f.idx[y * f.w + x]) continue;
      const o = (y * sheet.width + i * b.w + x) * 4;
      img.data[o] = 255; img.data[o + 1] = 255; img.data[o + 2] = 255; img.data[o + 3] = f.alpha ? f.alpha[y * f.w + x] : 255;
    }
  });
  ctx.putImageData(img, 0, 0);
  return { sheet, m, tinted: new Map() };
}
function tint(f: Font, color: string): HTMLCanvasElement {
  let c = f.tinted.get(color);
  if (!c) {
    c = canvas(f.sheet.width, f.sheet.height);
    const x = c.getContext('2d')!;
    x.drawImage(f.sheet, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
    f.tinted.set(color, c);
  }
  return c;
}
export function measure(f: Font, text: string, spacing: number): number {
  let x = 0, prev = '';
  for (const ch of text) {
    const g = f.m.glyphs[ch];
    x += (g ? g.advance : f.m.space) + (f.m.kerning?.[prev + ch] ?? 0) + spacing;
    prev = ch;
  }
  return x - spacing;
}
/** Draw a text run at integer pixel scale. (x, y) is the top-left of the cell box. Returns the width in px. */
export function run(ctx: CanvasRenderingContext2D, f: Font, text: string, x: number, y: number, scale: number, color: string, spacing: number): number {
  const sheet = tint(f, color);
  ctx.imageSmoothingEnabled = false;
  let cx = 0, prev = '';
  for (const ch of text) {
    const g = f.m.glyphs[ch];
    cx += f.m.kerning?.[prev + ch] ?? 0;
    if (g) ctx.drawImage(sheet, g.frame * f.m.cellW, 0, f.m.cellW, f.m.cellH, Math.round(x + (cx - (g.left ?? 0)) * scale), Math.round(y), f.m.cellW * scale, f.m.cellH * scale);
    cx += (g ? g.advance : f.m.space) + spacing;
    prev = ch;
  }
  return (cx - spacing) * scale;
}

/** A pre-rendered text block: crisp layer (text + shadow) and a blurred glow layer. */
interface Block { crisp: HTMLCanvasElement; glow: HTMLCanvasElement; w: number; h: number; pad: number }

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeOut = (t: number): number => { t = 1 - clamp01(t); return 1 - t * t * t; };
const smooth = (t: number): number => { t = clamp01(t); return t * t * (3 - 2 * t); };

export class Titles {
  readonly canvas = canvas(W, H);
  private readonly ctx = this.canvas.getContext('2d')!;
  private readonly title: Font;
  private readonly body: Font;
  private readonly blocks = new Map<Title, { main: Block; sub?: Block }>();
  private readonly logo: { color: HTMLCanvasElement; glow: HTMLCanvasElement; w: number; h: number };
  private readonly tmp = canvas(W, H);

  constructor() {
    this.title = fontFrom(bakeOne(titleArt, 'font.title'));
    this.body = fontFrom(bakeOne(bodyArt, 'font.body'));
    const lb = bakeOne(logoArt, 'ui.logo');
    const f = lb.frames[0];
    const color = canvas(f.w, f.h), glow = canvas(f.w, f.h);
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
    this.logo = { color, glow, w: f.w, h: f.h };
  }

  private block(f: Font, text: string, scale: number, color: string, spacing: number, glowColor: string, glowPx: number): Block {
    const pad = Math.ceil(glowPx * 3 + scale * 2);
    const w = measure(f, text, spacing) * scale, h = f.m.cellH * scale;
    const crisp = canvas(w + pad * 2, h + pad * 2);
    const c = crisp.getContext('2d')!;
    // soft dark halo for legibility over bright footage, then a hard pixel shadow, then the text
    const halo = canvas(crisp.width, crisp.height);
    const hc = halo.getContext('2d')!;
    run(hc, f, text, pad, pad, scale, INK, spacing);
    c.filter = `blur(${Math.max(2, scale * 1.4)}px)`; c.globalAlpha = 0.85;
    c.drawImage(halo, 0, 0); c.drawImage(halo, 0, 0);
    c.filter = 'none'; c.globalAlpha = 0.9;
    run(c, f, text, pad + scale, pad + scale, scale, INK, spacing);
    c.globalAlpha = 1;
    run(c, f, text, pad, pad, scale, color, spacing);
    const glow = canvas(crisp.width, crisp.height);
    const g = glow.getContext('2d')!;
    const src = canvas(crisp.width, crisp.height);
    run(src.getContext('2d')!, f, text, pad, pad, scale, glowColor, spacing);
    g.filter = `blur(${glowPx}px)`;
    g.drawImage(src, 0, 0);
    return { crisp, glow, w, h, pad };
  }

  /** Draw a block with a left-to-right soft wipe (reveal 0..1), alpha and offset. (x, y) = top-left of the text box. */
  private put(b: Block, x: number, y: number, alpha: number, reveal: number, glowAlpha: number): void {
    const ctx = this.ctx;
    if (alpha <= 0.002) return;
    let layer: HTMLCanvasElement = b.crisp, glow: HTMLCanvasElement = b.glow;
    if (reveal < 0.999) {
      const t = this.tmp, tc = t.getContext('2d')!;
      const mask = (srcC: HTMLCanvasElement): HTMLCanvasElement => {
        const out = canvas(srcC.width, srcC.height), oc = out.getContext('2d')!;
        oc.drawImage(srcC, 0, 0);
        const edge = srcC.width * 0.22, px = -edge + (srcC.width + edge) * reveal;
        const grad = oc.createLinearGradient(px, 0, px + edge, 0);
        grad.addColorStop(0, 'rgba(0,0,0,1)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
        oc.globalCompositeOperation = 'destination-in';
        oc.fillStyle = grad; oc.fillRect(0, 0, out.width, out.height);
        return out;
      };
      void tc;
      layer = mask(b.crisp); glow = mask(b.glow);
    }
    ctx.imageSmoothingEnabled = true;
    if (glowAlpha > 0.002) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = alpha * glowAlpha;
      ctx.drawImage(glow, x - b.pad, y - b.pad);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.globalAlpha = alpha;
    ctx.drawImage(layer, x - b.pad, y - b.pad);
    ctx.globalAlpha = 1;
  }

  private blocksFor(t: Title): { main: Block; sub?: Block } {
    let b = this.blocks.get(t);
    if (b) return b;
    if (t.kind === 'caption') b = { main: this.block(this.body, t.text, 5, PAPER, 1, MIST, 10) };
    else if (t.kind === 'credit') b = { main: this.block(this.body, t.text, 3, MIST, 1, MIST, 6) };
    else if (t.kind === 'card') b = { main: this.block(this.title, t.text, 6, PAPER, 1, AMBER, 18), sub: t.sub ? this.block(this.body, t.sub, 4, AMBER, 1, AMBER, 8) : undefined };
    else b = { main: this.block(this.title, t.text, 4, PAPER, 1, AMBER, 12), sub: t.sub ? this.block(this.body, t.sub, 3, MIST, 1, MIST, 6) : undefined };
    this.blocks.set(t, b);
    return b;
  }

  /** Paint every title active at global frame g. Returns false when nothing is visible (the overlay can be skipped). */
  draw(g: number): boolean {
    const ctx = this.ctx;
    const active = TITLES.filter((t) => g >= t.from && g < t.to);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
    ctx.clearRect(0, 0, W, H);
    if (!active.length) return false;
    for (const t of active) {
      const age = g - t.from, left = t.to - g;
      if (t.kind === 'logo') { this.drawLogo(t, age, left); continue; }
      const b = this.blocksFor(t);
      const inF = t.kind === 'card' ? 34 : t.kind === 'lower' ? 22 : 36;
      const outF = t.kind === 'card' ? 20 : t.kind === 'lower' ? 14 : 30;
      const aIn = easeOut(age / inF), aOut = smooth(left / outF);
      const alpha = Math.min(1, age / (inF * 0.5)) * aOut;
      const reveal = t.kind === 'credit' ? 1 : easeOut(age / (inF * 1.25));
      if (t.kind === 'lower') {
        const x = Math.round(W * 0.075 - (1 - aIn) * 26), y = Math.round(H * (t.y ?? 0.735));
        // soft scrim behind the block (dark at the left, gone by the right) so both lines read over bright, busy footage
        const sw = Math.max(b.main.w, b.sub?.w ?? 0) + 260, sh = b.main.h + (b.sub ? b.sub.h + 16 : 0) + 64;
        const scrim = ctx.createLinearGradient(x - 70, 0, x - 70 + sw, 0);
        scrim.addColorStop(0, 'rgba(14,10,22,0.6)'); scrim.addColorStop(0.5, 'rgba(14,10,22,0.44)'); scrim.addColorStop(1, 'rgba(14,10,22,0)');
        ctx.filter = 'blur(26px)'; ctx.globalAlpha = alpha; ctx.fillStyle = scrim;
        ctx.fillRect(x - 70, y - 26, sw, sh);
        ctx.filter = 'none'; ctx.globalAlpha = 1;
        this.put(b.main, x, y, alpha, reveal, 0.5);
        const ly = y + b.main.h + 10;
        ctx.globalAlpha = alpha * 0.95;
        ctx.fillStyle = AMBER;
        ctx.fillRect(x, ly, Math.round((b.main.w + 24) * easeOut(age / (inF * 1.6))), 3);
        ctx.fillStyle = 'rgba(26,20,35,0.7)';
        ctx.fillRect(x + 3, ly + 3, Math.round((b.main.w + 24) * easeOut(age / (inF * 1.6))), 3);
        ctx.globalAlpha = 1;
        if (b.sub) this.put(b.sub, x, ly + 16, alpha * clamp01((age - 8) / 16), easeOut((age - 8) / (inF * 1.3)), 0.25);
      } else {
        const yFrac = t.y ?? (t.kind === 'caption' ? 0.5 : t.kind === 'credit' ? 0.8 : 0.4);
        const rise = t.kind === 'credit' ? 0 : (1 - aIn) * 14;
        const x = Math.round((W - b.main.w) / 2), y = Math.round(H * yFrac - b.main.h / 2 + rise);
        this.put(b.main, x, y, alpha, reveal, t.kind === 'card' ? 0.75 : 0.35);
        if (b.sub) this.put(b.sub, Math.round((W - b.sub.w) / 2), y + b.main.h + 18, alpha * clamp01((age - 12) / 18), easeOut((age - 12) / (inF * 1.3)), 0.4);
      }
    }
    return true;
  }

  private drawLogo(t: Title, age: number, left: number): void {
    const ctx = this.ctx, L = this.logo;
    const scale = 6;
    const w = L.w * scale, h = L.h * scale;
    const x = Math.round((W - w) / 2), y = Math.round(H * 0.4 - h / 2);
    const out = smooth(left / 60);
    const glowIn = easeOut(age / 50), wipe = easeOut((age - 18) / 70);
    const pulse = 0.82 + 0.18 * Math.sin(age / 60 * Math.PI * 2 * (100 / 60) / 4);
    // lantern glow first: wide soft halo + tight core
    ctx.imageSmoothingEnabled = true;
    ctx.globalCompositeOperation = 'lighter';
    ctx.filter = 'blur(46px)'; ctx.globalAlpha = 0.9 * glowIn * pulse * out;
    ctx.drawImage(L.glow, x, y, w, h);
    ctx.filter = 'blur(14px)'; ctx.globalAlpha = 0.8 * glowIn * pulse * out;
    ctx.drawImage(L.glow, x, y, w, h);
    ctx.filter = 'none'; ctx.globalCompositeOperation = 'source-over';
    // the logo itself: soft dark halo, then a left-to-right wipe at pixel scale
    if (wipe > 0.001) {
      const layer = canvas(w, h), lc = layer.getContext('2d')!;
      lc.imageSmoothingEnabled = false;
      lc.drawImage(L.color, 0, 0, w, h);
      if (wipe < 0.999) {
        const edge = w * 0.2, px = -edge + (w + edge) * wipe;
        const grad = lc.createLinearGradient(px, 0, px + edge, 0);
        grad.addColorStop(0, 'rgba(0,0,0,1)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
        lc.globalCompositeOperation = 'destination-in'; lc.fillStyle = grad; lc.fillRect(0, 0, w, h);
        lc.globalCompositeOperation = 'source-over';
      }
      // one light sweep across the letters after the reveal
      const sw = (age - 100) / 46;
      if (sw > 0 && sw < 1) {
        const sx = -w * 0.3 + w * 1.6 * sw;
        const grad = lc.createLinearGradient(sx - 90, 0, sx + 90, h * 0.6);
        grad.addColorStop(0, 'rgba(255,244,210,0)'); grad.addColorStop(0.5, 'rgba(255,244,210,0.85)'); grad.addColorStop(1, 'rgba(255,244,210,0)');
        lc.globalCompositeOperation = 'source-atop'; lc.fillStyle = grad; lc.fillRect(0, 0, w, h);
        lc.globalCompositeOperation = 'source-over';
      }
      ctx.filter = 'blur(10px)'; ctx.globalAlpha = 0.7 * out;
      ctx.drawImage(layer, x + 4, y + 8);
      ctx.filter = 'brightness(0)'; ctx.globalAlpha = 0.0;
      ctx.filter = 'none'; ctx.globalAlpha = out;
      ctx.drawImage(layer, x, y);
      ctx.globalAlpha = 1;
    }
    if (t.sub) {
      const key = t as Title & { __sub?: Block };
      const sb = key.__sub ?? (key.__sub = this.block(this.body, t.sub, 4, PAPER, 2, AMBER, 10));
      const a = clamp01((age - 78) / 40) * out;
      this.put(sb, Math.round((W - sb.w) / 2), y + h + 34, a, easeOut((age - 78) / 60), 0.4);
    }
  }
}
