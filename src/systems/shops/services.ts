/**
 * Service tabs on the shop screen (`shops.registerService(shopId, tab)`). A tab draws into the same frame as Buy/Sell:
 * the left panel (`ctx.layout.list`), the right detail card (`ctx.layout.detail`) and the primary button slot
 * (`ctx.layout.action`). It never mutates state - it calls actions through `ctx.call`.
 */
import type { Game } from '@/core/game';
import type { ShopDef } from '@/core/schema/craft';
import type { Rect } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import type { ShopsCore } from './core';
import type { CounterRef } from './hours';

export interface ShopScreenLayout {
  /** Left panel inner area. */
  list: Rect;
  /** Right detail card. */
  detail: Rect;
  /** Primary action button rect (under the card). */
  action: Rect;
}

export interface ShopScreenCtx {
  readonly game: Game;
  readonly core: ShopsCore;
  readonly shop: ShopDef;
  readonly at?: CounterRef;
  /** Keeper display name. */
  readonly keeper: string;
  readonly layout: ShopScreenLayout;
  /** Scratch state for this tab, reset each time the shop opens. */
  readonly state: Record<string, unknown>;
  /** Seconds since the screen opened. */
  readonly age: number;
  /** Put a line in the keeper's speech tag. */
  say(line: string): void;
  /** Short status line under the card (errors in vermilion). */
  flash(text: string, kind?: 'good' | 'bad'): void;
  /** Invoke an action; errors are flashed and resolve to null. */
  call<R>(action: string, args: unknown): Promise<R | null>;
  /** Make an item icon hop from (x, y) into the bag. */
  fly(itemId: string, x: number, y: number): void;
  /** A themed list row (paper / selected) with an item slot, returns true when tapped. */
  row(f: UiFrame, id: string, r: Rect, opts: { item?: string; label: string; right?: string; rightColor?: string; sub?: string; selected?: boolean; dim?: boolean }): boolean;
}

export interface ShopServiceTab {
  /** Unique id, also the action-side service id ('upgrade', 'geodes', 'bath', 'tasting', 'build', 'livestock' ...). */
  id: string;
  /** Short tab label (≤ 6 letters fits). */
  label: string;
  order?: number;
  /** Hide the tab unless this holds. */
  available?(ctx: ShopScreenCtx): boolean;
  draw(f: UiFrame, ctx: ShopScreenCtx): void;
}

export class ServiceRegistry {
  private readonly byShop = new Map<string, ShopServiceTab[]>();
  register(shops: string | string[], tab: ShopServiceTab): void {
    for (const s of Array.isArray(shops) ? shops : [shops]) {
      const list = this.byShop.get(s) ?? [];
      const i = list.findIndex((t) => t.id === tab.id);
      if (i >= 0) list[i] = tab; else list.push(tab);
      list.sort((a, b) => (a.order ?? 50) - (b.order ?? 50));
      this.byShop.set(s, list);
    }
  }
  tabs(shop: string): ShopServiceTab[] { return [...(this.byShop.get(shop) ?? []), ...(this.byShop.get('*') ?? [])]; }
  has(shop: string, id: string): boolean { return this.tabs(shop).some((t) => t.id === id); }
}

/** A plain "coming later" tab body (bath, tasting) - keeps the extension point visible and honest. */
export function noticeTab(id: string, label: string, text: (ctx: ShopScreenCtx) => string, order = 80): ShopServiceTab {
  return {
    id, label, order,
    draw(f, ctx) {
      const r = ctx.layout.list;
      f.text(text(ctx), r.x + 8, r.y + 10, { color: 'ink.1', wrap: r.w - 16 });
      const d = ctx.layout.detail;
      f.panel(d, 'paper');
      f.text(`{b}${label}{/b}`, d.x + 8, d.y + 8, { color: 'ink.0' });
      f.text('Not available yet.', d.x + 8, d.y + 22, { color: 'ink.1', font: 'small', wrap: d.w - 16 });
    },
  };
}
