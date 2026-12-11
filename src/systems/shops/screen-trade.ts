/** Buy and Sell tabs of the shop screen. */
import type { Game } from '@/core/game';
import type { ItemDef } from '@/core/schema/item';
import type { ShopDef } from '@/core/schema/craft';
import { QUALITY_NAMES, type ItemStack, type Rect, type RGBA } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import type { Offer, ShopsCore } from './core';
import { affordable, fmtMoney } from './pricing';
import type { ShopScreenCtx, ShopScreenLayout } from './services';
import type { ShopUi } from './screen';

export interface ShopTrade {
  ui: ShopUi;
  age(): number;
  layout(): ShopScreenLayout;
  makeCtx(def: ShopDef, tabId: string): ShopScreenCtx;
  listRow(f: UiFrame, id: string, r: Rect, o: { item?: string; label: string; right?: string; rightColor?: string; sub?: string; selected?: boolean; dim?: boolean }): boolean;
  stepper(f: UiFrame, x: number, y: number, w: number, max: number): number;
  say(line: string): void;
  flash(text: string, kind?: 'good' | 'bad'): void;
  call<R>(action: string, args: unknown): Promise<R | null>;
  sfx(id: string, o?: { volume?: number; pitch?: number; throttle?: number }): void;
  fly(item: string, x: number, y: number): void;
  thanks(): void;
  soldLine(): void;
  confirmed(key: string): boolean;
  wantsConfirm(key: string): boolean;
  CONFIRM_VALUE: number;
  color(name: string): RGBA;
}

const SEASON_NAMES: Record<string, string> = { spring: 'Mistbloom', summer: 'Highsun', autumn: 'Lanternfall', winter: 'Stillsnow' };

/** One-line facts for the detail card. */
export function itemFacts(game: Game, def: ItemDef | undefined): string {
  if (!def) return '';
  const out: string[] = [];
  if (def.plants) {
    const crop = game.content.crops.find(def.plants);
    if (crop) {
      const days = crop.stages.reduce((a, b) => a + b, 0);
      out.push(`${days} days${crop.regrowDays ? `, regrows ${crop.regrowDays}` : ''}`);
      if (crop.seasons.length && crop.seasons.length < 4) out.push(crop.seasons.map((s) => SEASON_NAMES[s] ?? s).join('/'));
    }
  }
  if (def.edible) out.push(`{c:leaf.2}+${def.edible.energy} energy{/c}`);
  if (def.tool?.power) out.push(`power ${def.tool.power}`);
  if (def.weapon) out.push(`dmg ${def.weapon.damage[0]}–${def.weapon.damage[1]}`);
  if (def.gear?.defense) out.push(`def ${def.gear.defense}`);
  return out.join(', ');
}

function detailCard(f: UiFrame, r: Rect, item: ItemStack | null, def: ItemDef | undefined, title: string, lines: string[], bottom = 24): { iconX: number; iconY: number } {
  f.panel(r, 'paper');
  const ix = r.x + 6, iy = r.y + 5;
  f.panel({ x: ix - 1, y: iy - 1, w: 18, h: 18 }, 'slot');
  if (item) f.item(item, ix, iy, { qty: false });
  const tw = r.w - 30;
  const th = f.measure(`{b}${title}{/b}`, { wrap: tw }).h;
  f.text(`{b}${title}{/b}`, ix + 21, th > 10 ? iy - 1 : iy + 4, { color: 'ink.0', wrap: tw, lineHeight: 9 });
  let y = iy + Math.max(20, th + 2);
  const facts = lines.filter(Boolean);
  const room = r.y + r.h - bottom - y - facts.length * 8 - 1;
  if (def?.description && room >= 7) {
    const h = Math.min(room, 21);
    f.draw.pushClip(r.x + 4, y, r.w - 8, h);
    f.text(def.description, r.x + 6, y, { font: 'small', color: 'ink.1', wrap: r.w - 12, lineHeight: 7 });
    f.draw.popClip();
    y += h + 1;
  }
  for (const l of facts) { f.text(l, r.x + 6, y, { font: 'small', color: 'ink.0', wrap: r.w - 12 }); y += 8; }
  return { iconX: ix, iconY: iy };
}

// ------------------------------------------------------------------------------------------------ BUY

function offerRow(f: UiFrame, t: ShopTrade, id: string, r: Rect, o: Offer, money: number, sub: string | undefined, selected: boolean): boolean {
  const dim = o.left === 0 || !!o.known;
  const clicked = t.listRow(f, id, r, { item: o.def?.id ?? o.item, label: o.name, right: fmtMoney(o.price), rightColor: o.price > money ? 'vermilion.1' : 'ink.0', sub, selected, dim });
  let mx = r.x + 26 + f.measure(o.name).w;
  const my = sub ? r.y + 2 : r.y + Math.floor((r.h - 10) / 2);
  if (o.isNew) {
    f.draw.rect(mx, my + 1, 17, 8, t.color('vermilion.2'));
    f.text('NEW', mx + 2, my + 2, { font: 'small', color: 'paper.4' });
    mx += 19;
  }
  if (o.seasonal) { f.sprite('ui.icon.leaf', mx, my - 1, { alpha: dim ? 0.5 : 1 }); mx += 13; }
  if (o.rotating) f.sprite('ui.icon.star', mx, my - 1, { alpha: dim ? 0.5 : 1 });
  return clicked;
}

export function drawBuy(f: UiFrame, def: ShopDef, t: ShopTrade): void {
  const ctx = t.makeCtx(def, 'buy');
  const { game, core } = ctx;
  const L = t.layout();
  const ui = t.ui;
  const offers = core.offers(def);
  const money = game.wallet?.money ?? 0;
  if (!offers.find((o) => o.item === ui.selItem)) ui.selItem = offers[0]?.item ?? null;

  const rowH = f.touch ? 24 : 22, gap = 2;
  const list = L.list;
  if (!offers.length) f.text('The shelves are bare today.\nCome back tomorrow.', list.x + list.w / 2, list.y + 50, { color: 'ink.1', align: 'center' });
  const off = f.scrollBegin('buylist', list, offers.length * (rowH + gap));
  offers.forEach((o, i) => {
    const y = list.y + off + i * (rowH + gap);
    if (y + rowH < list.y - 2 || y > list.y + list.h + 2) return;
    const out = o.left === 0;
    const sub = out ? 'Sold out today' : o.known ? 'Already known' : o.left !== null ? `${o.left} left today` : o.recipe ? 'Recipe' : undefined;
    const r = { x: list.x, y, w: list.w - 8, h: rowH };
    if (offerRow(f, t, `b${o.index}`, r, o, money, sub, o.item === ui.selItem)) { ui.selItem = o.item; ui.qty = 1; ui.confirm = null; t.sfx('ui.click', { volume: 0.5 }); }
  });
  f.scrollEnd();

  const o = offers.find((x) => x.item === ui.selItem);
  if (!o) return;
  const own = o.recipe ? 0 : game.player.inventory.count(o.item);
  const facts = itemFacts(game, o.def);
  const lines = [facts, o.recipe ? (o.known ? 'You already know this recipe.' : 'Teaches a recipe.') : `You own {c:vermilion.1}${own}{/c}`];
  const card = detailCard(f, L.detail, { id: o.def?.id ?? o.item, qty: 1 }, o.def, o.name, lines);

  // quantity
  const room = o.recipe ? 1 : game.player.inventory.room({ id: o.item, qty: 999 });
  const cap = o.recipe ? 1 : Math.max(0, Math.min(o.left ?? 999, room, affordable(money, o.price, 999)));
  const qty = o.recipe ? 1 : t.stepper(f, L.detail.x + 4, L.detail.y + L.detail.h - 22, L.detail.w - 6, Math.max(1, cap));
  const total = o.price * qty;
  const reason = o.left === 0 ? 'Sold out' : o.known ? 'Known' : room <= 0 ? 'Bag is full' : money < o.price ? 'Not enough chimes' : '';
  const eat = !!core.ex(def.id)?.eatHere && !!o.def?.edible && !o.recipe;
  const A = L.action;
  const bw = eat ? Math.floor(A.w * 0.58) : A.w;
  const label = reason || `${o.recipe ? 'Learn' : 'Buy'}${qty > 1 ? ` ×${qty}` : ''}  {i:ui.icon.coin}${fmtMoney(total)}`;
  if (f.button('buy', { x: A.x, y: A.y, w: bw, h: A.h }, label, { disabled: !!reason || cap < 1 || ui.busy })) {
    void t.call<{ qty: number; cost: number }>('shops.buy', { shop: def.id, item: o.item, qty }).then((res) => {
      if (!res) return;
      t.sfx('shop.buy', { volume: 0.8 });
      for (let k = 0; k < Math.min(res.qty, 4); k++) setTimeout(() => t.fly(o.def?.id ?? o.item, card.iconX, card.iconY), k * 70);
      t.thanks();
      t.flash(`Bought ${res.qty} ${o.name} for ${fmtMoney(res.cost)}`, 'good');
      ui.qty = 1;
    });
  }
  if (eat && f.button('eat', { x: A.x + bw + 2, y: A.y, w: A.w - bw - 2, h: A.h }, 'Eat here', { disabled: money < o.price || o.left === 0 || ui.busy, tip: `Sit down and eat (${o.price})` })) {
    void t.call('shops.eat', { shop: def.id, item: o.item }).then((res) => { if (res) { t.sfx('ui.coin'); t.say('Enjoy it while it is hot!'); t.flash(`+${o.def!.edible!.energy} energy`, 'good'); } });
  }
}

// ------------------------------------------------------------------------------------------------ SELL

export function drawSell(f: UiFrame, def: ShopDef, t: ShopTrade): void {
  const ctx = t.makeCtx(def, 'sell');
  const { game, core } = ctx;
  const L = t.layout();
  const ui = t.ui;
  const inv = game.player.inventory;
  const list = L.list;
  const cols = 9, px = 24, py = 27, ss = 20;
  const gx = list.x + Math.floor((list.w - cols * px) / 2) + 2, gy = list.y;
  if (ui.sellSlot >= 0 && !inv.get(ui.sellSlot)) ui.sellSlot = -1;
  for (let i = 0; i < Math.min(36, inv.size); i++) {
    const st = inv.get(i);
    const unit = st ? core.sellUnit(def, st, game.net.localId) : null;
    const x = gx + (i % cols) * px, y = gy + Math.floor(i / cols) * py;
    const res = f.slot(`s${i}`, { x, y, w: ss, h: ss }, st, { selected: i === ui.sellSlot, disabled: !!st && unit === null });
    if (st && unit !== null) f.text(fmtMoney(unit), x + ss / 2, y + ss + 1, { font: 'small', color: 'wood.1', align: 'center' });
    if (res.clicked && st) { ui.sellSlot = i; ui.qty = 1; ui.confirm = null; }
  }
  // buy-back shelf
  const v = core.pstore.local.value.visit;
  const bb = v && v.shop === def.id ? v.buyback : [];
  const by = gy + 4 * py + 4;
  f.draw.rect(list.x + 2, by, list.w - 4, 1, game.ui.color('paper.1'));
  f.text(bb.length ? 'Buy back (this visit)' : 'Things you sell can be bought back until you leave.', list.x + 4, by + 3, { font: 'small', color: 'ink.1' });
  bb.forEach((b, i) => {
    const x = list.x + 4 + i * (px + 2), y = by + 12;
    const r = f.slot(`bb${i}`, { x, y, w: ss, h: ss }, b.stack, { tip: true });
    f.text(fmtMoney(b.price * b.stack.qty), x + ss / 2, y + ss + 1, { font: 'small', color: 'vermilion.1', align: 'center' });
    if (r.clicked) {
      void t.call<{ qty: number; cost: number }>('shops.buyback', { shop: def.id, index: i }).then((res) => { if (res) { t.sfx('ui.coin'); t.fly(b.stack.id, x, y); t.flash(`Bought back for ${fmtMoney(res.cost)}`, 'good'); } });
    }
  });

  const st = ui.sellSlot >= 0 ? inv.get(ui.sellSlot) : null;
  const d = L.detail;
  if (!st) {
    f.panel(d, 'paper');
    const buys = def.buys ? `${core.keeperName(def)} buys the bright things in your bag.` : 'This shop buys nothing.';
    f.text(`${buys}\nTap one to see the offer.`, d.x + 8, d.y + 10, { color: 'ink.1', wrap: d.w - 16 });
    return;
  }
  const idef = core.item(st.id);
  const unit = core.sellUnit(def, st, game.net.localId) ?? 0;
  const q = st.quality ? `${QUALITY_NAMES[st.quality]} ` : '';
  detailCard(f, d, st, idef, `${q}${idef?.name ?? st.id}`, [`Offer: {c:vermilion.1}${fmtMoney(unit)}{/c} each, you have ${st.qty}`]);
  const qty = t.stepper(f, d.x + 4, d.y + d.h - 22, d.w - 6, st.qty);
  const total = unit * qty;
  const key = `${ui.sellSlot}:${st.id}:${qty}`;
  const ask = total >= t.CONFIRM_VALUE || (st.quality ?? 0) >= 2;
  const confirming = t.wantsConfirm(key);
  const label = confirming ? `Sure? Sell for ${fmtMoney(total)}` : `Sell${qty > 1 ? ` ×${qty}` : ''}  {i:ui.icon.coin}${fmtMoney(total)}`;
  if (f.button('sell', L.action, label, { disabled: ui.busy, style: confirming ? 'button.hover' : undefined })) {
    if (ask && !t.confirmed(key)) { t.sfx('ui.click'); return; }
    const slot = ui.sellSlot;
    void t.call<{ qty: number; value: number }>('shops.sell', { shop: def.id, slot, qty }).then((res) => {
      if (!res) return;
      t.sfx('shop.sell', { volume: 0.8 });
      t.soldLine();
      t.flash(`+${fmtMoney(res.value)} chimes`, 'good');
      ui.qty = 1;
    });
  }
}

export type { Offer, ShopsCore };
