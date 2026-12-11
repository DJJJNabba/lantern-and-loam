/**
 * The UI skin: "paper, ink and lacquer" (ART_BIBLE §6). Draws the `ui.*` sprites from ARCHITECTURE §9 when they exist,
 * otherwise a flat fallback from palette colours (paper fill, dark lacquered-wood border, brass corners) so every
 * widget is usable before the art lands. Never throws.
 */
import type { SpriteMeta } from '@/core/art';
import type { UiDraw } from '@/core/render';
import type { RGBA } from '@/core/types';
import type { ColorTable } from './colors';

/** style name -> nine-slice sprite id (first that exists wins). */
const STYLE_SPRITES: Record<string, string[]> = {
  panel: ['ui.panel'],
  paper: ['ui.panel.paper'],
  wood: ['ui.panel.wood'],
  dark: ['ui.panel.dark'],
  tooltip: ['ui.tooltip'],
  slot: ['ui.slot'],
  'slot.selected': ['ui.slot.selected'],
  'slot.hotbar': ['ui.slot.hotbar', 'ui.slot'],
  button: ['ui.button'],
  'button.hover': ['ui.button.hover'],
  'button.down': ['ui.button.down'],
  'button.disabled': ['ui.button.disabled'],
  tab: ['ui.tab'],
  'tab.active': ['ui.tab.active'],
  'bar.frame': ['ui.bar.frame'],
  dialogue: ['ui.dialogue', 'ui.panel'],
  nameplate: ['ui.nameplate'],
  choice: ['ui.choice'],
  'choice.selected': ['ui.choice.selected'],
  toast: ['ui.toast'],
  prompt: ['ui.prompt'],
  input: ['ui.input'],
  'scroll.track': ['ui.scroll.track'],
  'scroll.thumb': ['ui.scroll.thumb'],
  'slider.track': ['ui.slider.track'],
};

export class Skin {
  private readonly resolved = new Map<string, string | null>();
  private atlasStamp = -1;

  constructor(
    private readonly has: (id: string) => boolean,
    readonly colors: ColorTable,
    private readonly stamp: () => number = () => 0,
    private readonly metaOf: (id: string) => SpriteMeta | undefined = () => undefined,
  ) {}

  /** Sprite meta (nine-slice art may carry `content` insets, `labelDy`, `center`, `tail`). */
  meta(id: string): SpriteMeta | undefined {
    if (!this.hasSprite(id)) return undefined;
    try { return this.metaOf(id); } catch { return undefined; }
  }

  /** True when the style is drawn from real skin art (not the flat fallback). */
  isArt(style: string): boolean { return this.spriteFor(style) !== null; }

  c(name: string): RGBA { return this.colors.get(name); }
  ca(name: string, a: number): RGBA { return this.colors.alpha(name, a); }

  /** Sprite id for a style, or null when the art is missing (cached; refreshed when the atlas changes). */
  spriteFor(style: string): string | null {
    const st = this.stamp();
    if (st !== this.atlasStamp) { this.atlasStamp = st; this.resolved.clear(); this.present.clear(); }
    const hit = this.resolved.get(style);
    if (hit !== undefined) return hit;
    let id: string | null = null;
    const list = STYLE_SPRITES[style] ?? [`ui.panel.${style}`, `ui.${style}`];
    for (const cand of list) { if (this.safeHas(cand)) { id = cand; break; } }
    this.resolved.set(style, id);
    return id;
  }

  /** True when the sprite exists in the atlas. */
  hasSprite(id: string): boolean {
    const st = this.stamp();
    if (st !== this.atlasStamp) { this.atlasStamp = st; this.resolved.clear(); this.present.clear(); }
    const hit = this.present.get(id);
    if (hit !== undefined) return hit;
    const ok = this.safeHas(id);
    this.present.set(id, ok);
    return ok;
  }

  private readonly present = new Map<string, boolean>();

  private safeHas(id: string): boolean { try { return this.has(id); } catch { return false; } }

  // ------------------------------------------------------------------ panels

  panel(d: UiDraw, x: number, y: number, w: number, h: number, style = 'panel', alpha = 1): void {
    if (w <= 0 || h <= 0) return;
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    const id = this.spriteFor(style);
    if (id) { d.nine(id, x, y, w, h, alpha === 1 ? undefined : { alpha }); return; }
    // A state variant is missing but the base art exists: base sprite + a drawn state overlay (keeps one art style).
    const dot = style.lastIndexOf('.');
    if (dot > 0) {
      const base = this.spriteFor(style.slice(0, dot));
      if (base) {
        d.nine(base, x, y, w, h, alpha === 1 ? undefined : { alpha });
        const state = style.slice(dot + 1);
        if (state === 'hover' || state === 'selected' || state === 'active') this.frame(d, x + 1, y + 1, w - 2, h - 2, this.ca('amber.2', alpha), true);
        else if (state === 'down') d.rect(x + 1, y + 1, w - 2, h - 2, this.ca('ink.0', 0.18 * alpha));
        else if (state === 'disabled') d.rect(x + 1, y + 1, w - 2, h - 2, this.ca('stone.4', 0.55 * alpha));
        return;
      }
    }
    this.flat(d, x, y, w, h, style, alpha);
  }

  /** Rounded rect (corner pixels left out). */
  round(d: UiDraw, x: number, y: number, w: number, h: number, c: RGBA): void {
    if (w <= 2 || h <= 2) { d.rect(x, y, w, h, c); return; }
    d.rect(x + 1, y, w - 2, 1, c);
    d.rect(x, y + 1, w, h - 2, c);
    d.rect(x + 1, y + h - 1, w - 2, 1, c);
  }

  /** 1px outline. */
  frame(d: UiDraw, x: number, y: number, w: number, h: number, c: RGBA, rounded = false): void {
    const k = rounded ? 1 : 0;
    d.rect(x + k, y, w - 2 * k, 1, c);
    d.rect(x + k, y + h - 1, w - 2 * k, 1, c);
    d.rect(x, y + 1, 1, h - 2, c);
    d.rect(x + w - 1, y + 1, 1, h - 2, c);
  }

  private flat(d: UiDraw, x: number, y: number, w: number, h: number, style: string, a: number): void {
    const C = (n: string) => (a >= 1 ? this.c(n) : this.ca(n, a));
    switch (style) {
      case 'paper':
        this.round(d, x, y, w, h, C('wood.1'));
        d.rect(x + 1, y + 1, w - 2, h - 2, C('paper.3'));
        d.rect(x + 1, y + 1, w - 2, 1, C('paper.4'));
        d.rect(x + 1, y + h - 2, w - 2, 1, C('paper.2'));
        return;
      case 'wood':
        this.round(d, x, y, w, h, C('wood.0'));
        d.rect(x + 1, y + 1, w - 2, h - 2, C('wood.2'));
        d.rect(x + 1, y + 1, w - 2, 1, C('wood.3'));
        d.rect(x + 1, y + h - 2, w - 2, 1, C('wood.1'));
        return;
      case 'dark':
        this.round(d, x, y, w, h, this.ca('ink.0', 0.95 * a));
        d.rect(x + 1, y + 1, w - 2, h - 2, this.ca('ink.1', 0.92 * a));
        d.rect(x + 1, y + 1, w - 2, 1, this.ca('ink.2', a));
        return;
      case 'tooltip':
      case 'toast':
        d.rect(x + 1, y + h, w - 1, 1, this.ca('ink.0', 0.35 * a));
        d.rect(x + w, y + 1, 1, h, this.ca('ink.0', 0.35 * a));
        this.round(d, x, y, w, h, C(style === 'toast' ? 'wood.0' : 'wood.1'));
        d.rect(x + 1, y + 1, w - 2, h - 2, C('paper.4'));
        d.rect(x + 1, y + h - 2, w - 2, 1, C('paper.3'));
        return;
      case 'prompt':
        this.round(d, x, y, w, h, this.ca('ink.0', 0.9 * a));
        d.rect(x + 1, y + 1, w - 2, h - 2, this.ca('ink.1', 0.9 * a));
        d.rect(x + 1, y + 1, w - 2, 1, this.ca('ink.2', a));
        return;
      case 'slot': case 'slot.hotbar': case 'slot.selected': {
        const sel = style === 'slot.selected';
        this.round(d, x, y, w, h, C(sel ? 'amber.1' : 'wood.1'));
        d.rect(x + 1, y + 1, w - 2, h - 2, C(sel ? 'paper.4' : 'paper.2'));
        d.rect(x + 1, y + 1, w - 2, 1, C(sel ? 'amber.3' : 'paper.1'));
        d.rect(x + 1, y + 2, 1, h - 3, C(sel ? 'amber.3' : 'paper.1'));
        d.rect(x + 2, y + h - 2, w - 3, 1, C(sel ? 'paper.4' : 'paper.3'));
        if (sel) this.frame(d, x + 1, y + 1, w - 2, h - 2, C('amber.2'));
        return;
      }
      case 'button': case 'button.hover': case 'button.down': case 'button.disabled': {
        const dis = style === 'button.disabled', down = style === 'button.down', hov = style === 'button.hover';
        this.round(d, x, y, w, h, C(dis ? 'stone.2' : 'wood.0'));
        const fill = dis ? 'stone.4' : down ? 'paper.2' : hov ? 'paper.4' : 'paper.3';
        d.rect(x + 1, y + 1, w - 2, h - 2, C(fill));
        if (down) d.rect(x + 1, y + 1, w - 2, 1, C('paper.1'));
        else {
          d.rect(x + 1, y + 1, w - 2, 1, C(dis ? 'stone.5' : hov ? 'snow.3' : 'paper.4'));
          d.rect(x + 1, y + h - 3, w - 2, 2, C(dis ? 'stone.3' : hov ? 'straw.3' : 'paper.1'));
        }
        if (hov) this.frame(d, x, y, w, h, C('amber.1'), true);
        return;
      }
      case 'tab': case 'tab.active': case 'tab.hover': {
        const act = style === 'tab.active';
        if (style === 'tab.hover') {
          d.rect(x + 1, y, w - 2, 1, C('wood.1'));
          d.rect(x, y + 1, 1, h - 1, C('wood.1')); d.rect(x + w - 1, y + 1, 1, h - 1, C('wood.1'));
          d.rect(x + 1, y + 1, w - 2, h - 1, C('paper.3'));
          d.rect(x + 1, y + 1, w - 2, 1, C('amber.3'));
          d.rect(x + 1, y + h - 1, w - 2, 1, C('paper.1'));
          return;
        }
        d.rect(x + 1, y, w - 2, 1, C(act ? 'wood.0' : 'wood.1'));
        d.rect(x, y + 1, 1, h - 1, C(act ? 'wood.0' : 'wood.1'));
        d.rect(x + w - 1, y + 1, 1, h - 1, C(act ? 'wood.0' : 'wood.1'));
        d.rect(x + 1, y + 1, w - 2, h - 1, C(act ? 'paper.3' : 'paper.2'));
        d.rect(x + 1, y + 1, w - 2, act ? 2 : 1, C(act ? 'amber.2' : 'paper.3'));
        if (!act) d.rect(x + 1, y + h - 1, w - 2, 1, C('paper.1'));
        return;
      }
      case 'input':
        this.round(d, x, y, w, h, C('wood.1'));
        d.rect(x + 1, y + 1, w - 2, h - 2, C('paper.4'));
        d.rect(x + 1, y + 1, w - 2, 1, C('paper.2'));
        return;
      case 'nameplate':
        this.round(d, x, y, w, h, C('wood.0'));
        d.rect(x + 1, y + 1, w - 2, h - 2, C('wood.2'));
        d.rect(x + 1, y + 1, w - 2, 1, C('wood.3'));
        d.rect(x + 1, y + 1, 1, 1, C('straw.3')); d.rect(x + w - 2, y + 1, 1, 1, C('straw.3'));
        return;
      case 'choice':
        return;
      case 'choice.selected':
        this.round(d, x, y, w, h, this.ca('amber.3', 0.45 * a));
        d.rect(x, y + 1, 2, h - 2, C('amber.1'));
        return;
      case 'scroll.track':
        this.round(d, x, y, w, h, this.ca('paper.1', 0.7 * a));
        return;
      case 'scroll.thumb': case 'scroll.thumb.hover': {
        const hov = style === 'scroll.thumb.hover';
        this.round(d, x, y, w, h, C('wood.0'));
        d.rect(x + 1, y + 1, w - 2, h - 2, C(hov ? 'wood.3' : 'wood.2'));
        d.rect(x + 1, y + 1, w - 2, 1, C(hov ? 'wood.4' : 'wood.3'));
        return;
      }
      case 'slider.track':
        this.round(d, x, y, w, h, C('wood.1'));
        d.rect(x + 1, y + 1, w - 2, h - 2, C('paper.1'));
        return;
      case 'bar.frame':
        this.round(d, x, y, w, h, C('wood.0'));
        d.rect(x + 1, y + 1, w - 2, h - 2, C('ink.1'));
        return;
      case 'inset':
        this.round(d, x, y, w, h, C('paper.1'));
        d.rect(x + 1, y + 1, w - 2, h - 2, C('paper.2'));
        d.rect(x + 1, y + 1, w - 2, 1, C('paper.1'));
        return;
      case 'dialogue':
      case 'panel':
      default: {
        // lacquered frame: outline, lit band, body, inner lip; paper inside; brass corner fittings
        this.round(d, x, y, w, h, C('wood.0'));
        d.rect(x + 1, y + 1, w - 2, h - 2, C('wood.2'));
        d.rect(x + 2, y + 1, w - 4, 1, C('wood.3'));
        d.rect(x + 2, y + 2, w - 4, h - 4, C('wood.1'));
        d.rect(x + 3, y + 3, w - 6, h - 6, C('wood.0'));
        d.rect(x + 4, y + 4, w - 8, h - 8, C('paper.3'));
        d.rect(x + 4, y + 4, w - 8, 1, C('paper.2'));
        d.rect(x + 4, y + 5, 1, h - 9, C('paper.2'));
        const s3 = C('straw.3'), s1 = C('straw.1');
        const corner = (cx: number, cy: number) => { d.rect(cx, cy, 2, 2, s3); };
        corner(x + 1, y + 1); corner(x + w - 3, y + 1); corner(x + 1, y + h - 3); corner(x + w - 3, y + h - 3);
        d.rect(x + 2, y + 2, 1, 1, s1); d.rect(x + w - 3, y + 2, 1, 1, s1);
        d.rect(x + 2, y + h - 2, 1, 1, s1); d.rect(x + w - 3, y + h - 2, 1, 1, s1);
      }
    }
  }

  // ------------------------------------------------------------------ small parts

  /** Inner content inset for a style (where children should start). */
  pad(style: string): number {
    const id = this.spriteFor(style);
    const c = id ? this.meta(id)?.content : undefined;
    if (typeof c === 'number') return c;
    if (Array.isArray(c)) return Math.max(...(c as number[]));
    if (style === 'panel' || style === 'dialogue') return this.spriteFor(style) ? 7 : 6;
    if (style === 'wood' || style === 'paper' || style === 'dark') return 4;
    return 3;
  }

  /** Bar: frame + fill (style 'energy' | 'health' | other). */
  bar(d: UiDraw, x: number, y: number, w: number, h: number, frac: number, style = 'fill'): void {
    frac = Number.isFinite(frac) ? Math.max(0, Math.min(1, frac)) : 0;
    this.panel(d, x, y, w, h, 'bar.frame');
    const fw = Math.round((w - 2) * frac);
    if (fw <= 0) return;
    const fillId = this.hasSprite(`ui.bar.${style}`) ? `ui.bar.${style}` : this.hasSprite('ui.bar.fill') && style === 'fill' ? 'ui.bar.fill' : null;
    if (fillId) { d.nine(fillId, x + 1, y + 1, fw, h - 2); return; }
    const ramp = style === 'energy' ? ['tea.2', 'tea.4', 'tea.5'] : style === 'health' ? ['vermilion.1', 'vermilion.3', 'vermilion.4'] : ['amber.1', 'amber.2', 'amber.4'];
    d.rect(x + 1, y + 1, fw, h - 2, this.c(ramp[1]));
    d.rect(x + 1, y + 1, fw, 1, this.c(ramp[2]));
    if (h > 4) d.rect(x + 1, y + h - 2, fw, 1, this.c(ramp[0]));
  }

  /** Checkbox box 12x12. */
  check(d: UiDraw, x: number, y: number, on: boolean, hot: boolean): void {
    const id = on ? 'ui.check.on' : 'ui.check';
    if (this.hasSprite(id)) { d.sprite(id, x, y); return; }
    this.round(d, x, y, 12, 12, this.c(hot ? 'amber.1' : 'wood.1'));
    d.rect(x + 1, y + 1, 10, 10, this.c('paper.4'));
    d.rect(x + 1, y + 1, 10, 1, this.c('paper.2'));
    if (on) {
      const k = this.c('vermilion.2');
      // tick
      d.rect(x + 3, y + 6, 1, 2, k); d.rect(x + 4, y + 7, 1, 2, k); d.rect(x + 5, y + 7, 1, 2, k);
      d.rect(x + 6, y + 5, 1, 2, k); d.rect(x + 7, y + 4, 1, 2, k); d.rect(x + 8, y + 3, 1, 2, k);
    }
  }

  /** Slider knob 8x12 centred on (cx, cy). */
  knob(d: UiDraw, cx: number, cy: number, hot: boolean): void {
    if (this.hasSprite('ui.slider.knob')) {
      const c = this.meta('ui.slider.knob')?.center as [number, number] | undefined;
      d.sprite('ui.slider.knob', Math.round(cx - (c?.[0] ?? 4)), Math.round(cy - (c?.[1] ?? 6)), hot ? { flash: 0.12 } : undefined);
      return;
    }
    const x = Math.round(cx - 4), y = Math.round(cy - 6);
    this.round(d, x, y, 8, 12, this.c('wood.0'));
    d.rect(x + 1, y + 1, 6, 10, this.c(hot ? 'amber.2' : 'wood.3'));
    d.rect(x + 1, y + 1, 6, 1, this.c(hot ? 'amber.4' : 'wood.4'));
    d.rect(x + 3, y + 4, 2, 4, this.c(hot ? 'amber.1' : 'wood.2'));
  }

  /** Quality pip at (x, y) (top-left of a 6x6 cell). */
  quality(d: UiDraw, x: number, y: number, q: number, alpha = 1): void {
    if (q < 1 || q > 3) return;
    const id = `ui.quality.${q}`;
    if (this.hasSprite(id)) { d.sprite(id, x, y, alpha === 1 ? undefined : { alpha }); return; }
    const ramp = q === 1 ? ['stone.2', 'stone.4', 'stone.5'] : q === 2 ? ['straw.1', 'straw.3', 'straw.4'] : ['spirit.0', 'spirit.2', 'spirit.3'];
    const o = this.ca('ink.0', alpha), m = this.ca(ramp[1], alpha), hi = this.ca(ramp[2], alpha);
    // 5x5 diamond with outline
    d.rect(x + 2, y, 1, 1, o); d.rect(x + 1, y + 1, 3, 1, o); d.rect(x, y + 2, 5, 1, o); d.rect(x + 1, y + 3, 3, 1, o); d.rect(x + 2, y + 4, 1, 1, o);
    d.rect(x + 2, y + 1, 1, 1, hi); d.rect(x + 1, y + 2, 3, 1, m); d.rect(x + 2, y + 3, 1, 1, m); d.rect(x + 2, y + 2, 1, 1, hi);
  }

  /** "Next page" arrow (bobbing handled by the caller). */
  nextArrow(d: UiDraw, x: number, y: number): void {
    if (this.hasSprite('ui.arrow.next')) { d.sprite('ui.arrow.next', x, y); return; }
    const k = this.c('vermilion.2'), o = this.c('vermilion.0');
    d.rect(x, y, 7, 1, o); d.rect(x + 1, y + 1, 5, 1, k); d.rect(x + 2, y + 2, 3, 1, k); d.rect(x + 3, y + 3, 1, 1, k);
    d.rect(x + 1, y + 2, 1, 1, o); d.rect(x + 5, y + 2, 1, 1, o); d.rect(x + 2, y + 3, 1, 1, o); d.rect(x + 4, y + 3, 1, 1, o); d.rect(x + 3, y + 4, 1, 1, o);
  }

  /** Selected-choice marker: a right-pointing arrow vertically centred on cy, nudging with time t. */
  choiceMarker(d: UiDraw, x: number, cy: number, t: number): void {
    const nudge = Math.round(Math.max(0, Math.sin(t * 6)));
    if (this.hasSprite('ui.arrow.right')) {
      const h = 11;
      d.sprite('ui.arrow.right', x + nudge, Math.round(cy - h / 2));
      return;
    }
    const k = this.c('vermilion.2'), o = this.c('vermilion.0');
    const x0 = x + nudge, y0 = Math.round(cy) - 3;
    for (let i = 0; i < 4; i++) d.rect(x0 + i, y0 + i, 1, 7 - i * 2, i === 0 ? o : k);
  }

  /** Close button glyph 9x9 (x mark) when ui.close is missing. */
  close(d: UiDraw, x: number, y: number, hot: boolean): void {
    if (this.hasSprite('ui.close')) { d.sprite('ui.close', x, y); return; }
    this.round(d, x, y, 11, 11, this.c('wood.0'));
    d.rect(x + 1, y + 1, 9, 9, this.c(hot ? 'vermilion.3' : 'vermilion.2'));
    const k = this.c('paper.4');
    for (let i = 0; i < 5; i++) { d.rect(x + 3 + i, y + 3 + i, 1, 1, k); d.rect(x + 7 - i, y + 3 + i, 1, 1, k); }
  }
}
