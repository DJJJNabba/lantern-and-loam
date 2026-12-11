/** Per-runtime caches: text layouts (by font/wrap/align/text), item icons + tooltip strings, sprite sizes. */
import type { Game } from '@/core/game';
import type { ItemStack } from '@/core/types';
import type { TextOpts } from '@/core/ui';
import { QUALITY_NAMES } from '@/core/types';
import { layoutText, type TextLayout, type TokenResolver } from '@/engine/ui/font';

export class UiCache {
  private readonly layoutCache = new Map<string, Map<number, Map<string, TextLayout>>>();
  private layoutCount = 0;
  private readonly iconCache = new Map<string, string>();
  private readonly tipCache = new Map<string, string[]>();
  private readonly sizeCache = new Map<string, { w: number; h: number }>();

  constructor(private readonly game: Partial<Game>, private readonly resolve: TokenResolver) {}

  clearSprites(): void { this.sizeCache.clear(); }

  layout(text: string, opts: TextOpts | undefined): TextLayout {
    if (opts?.reveal !== undefined) return layoutText(text, { font: opts.font, wrap: opts.wrap, align: opts.align, lineHeight: opts.lineHeight, reveal: opts.reveal, resolve: this.resolve });
    const font = opts?.font ?? 'body';
    const k = (opts?.wrap ?? 0) * 256 + (opts?.align === 'center' ? 1 : opts?.align === 'right' ? 2 : 0) * 64 + (opts?.lineHeight ?? 0);
    let byFont = this.layoutCache.get(font);
    if (!byFont) { byFont = new Map(); this.layoutCache.set(font, byFont); }
    let byKey = byFont.get(k);
    if (!byKey) { byKey = new Map(); byFont.set(k, byKey); }
    let lay = byKey.get(text);
    if (!lay) {
      if (this.layoutCount > 3000) { this.layoutCache.clear(); this.layoutCount = 0; byKey = new Map(); this.layoutCache.set(font, new Map([[k, byKey]])); }
      lay = layoutText(text, { font, wrap: opts?.wrap, align: opts?.align, lineHeight: opts?.lineHeight, resolve: this.resolve });
      byKey.set(text, lay);
      this.layoutCount++;
    }
    return lay;
  }

  itemIcon(id: string): string {
    let s = this.iconCache.get(id);
    if (s === undefined) {
      let def: { sprite?: string } | undefined;
      try { def = this.game.content?.items?.find(id); } catch { def = undefined; }
      s = def?.sprite ?? `item.${id}`;
      this.iconCache.set(id, s);
    }
    return s;
  }

  itemTip(stack: ItemStack): string {
    const q = stack.quality ?? 0;
    let arr = this.tipCache.get(stack.id);
    if (!arr) { arr = []; this.tipCache.set(stack.id, arr); }
    let s = arr[q];
    if (s === undefined) {
      let def: { name?: string; description?: string } | undefined;
      try { def = this.game.content?.items?.find(stack.id); } catch { def = undefined; }
      const name = def?.name ?? stack.id.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
      const qual = q > 0 ? ` {c:amber.1}${QUALITY_NAMES[q] ?? ''}{/c}` : '';
      s = `{b}${name}{/b}${qual}${def?.description ? `\n{c:wood.1}${def.description}{/c}` : ''}`;
      arr[q] = s;
    }
    return s;
  }

  spriteSize(id: string): { w: number; h: number } {
    let s = this.sizeCache.get(id);
    if (!s) {
      s = { w: 16, h: 16 };
      try { if (this.game.sprites?.has(id)) { const f = this.game.sprites.frame(id, 0); s = { w: f.w, h: f.h }; } } catch { /* default */ }
      this.sizeCache.set(id, s);
    }
    return s;
  }
}
