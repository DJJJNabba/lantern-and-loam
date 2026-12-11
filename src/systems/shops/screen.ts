/**
 * The shop screen (`ui` screen id `shop`): keeper portrait + greeting tag, Buy list, Sell grid with buy-back shelf,
 * service tabs, detail card, quantity stepper and the ticking wallet plaque. Layout matches
 * .scratch/art-ui/proof-shop@3x.png inside the 400×216 safe box. Reads stores, calls actions, never mutates.
 */
import type { Game } from '@/core/game';
import type { ShopDef } from '@/core/schema/craft';
import type { Rect } from '@/core/types';
import type { UiFrame, UiScreen } from '@/core/ui';
import { CONFIRM_VALUE, type ShopsCore } from './core';
import type { CounterRef } from './hours';
import { fmtMoney } from './pricing';
import type { ServiceRegistry, ShopScreenCtx, ShopServiceTab } from './services';
import { drawBuy, drawSell, type ShopTrade } from './screen-trade';

export interface ShopScreenArgs { shop: string; at?: CounterRef; /** Initial tab label or service id ('Sell', 'upgrade'). */ tab?: string; /** Preselect an item id (buy row / bag slot). */ select?: string }

interface Flight { item: string; x: number; y: number; t: number }

/** Mutable per-open UI state (local only; never gameplay state). */
export interface ShopUi {
  shop: string;
  at?: CounterRef;
  tab: number;
  selItem: string | null;
  sellSlot: number;
  qty: number;
  speech: string;
  speechAt: number;
  msg: { text: string; kind: 'good' | 'bad'; at: number } | null;
  busy: boolean;
  flights: Flight[];
  wallet: number;
  bagPop: number;
  hold: { id: string; t: number; next: number } | null;
  confirm: { key: string; until: number } | null;
  tabState: Record<string, Record<string, unknown>>;
  closingSaid: boolean;
  wantTab: string | null;
}

const THANKS = ['Thank you kindly.', 'A good choice.', 'That will serve you well.', 'Mind how you carry it.', 'Come again soon.'];
const SOLD_LINES = ['I can use that.', 'Fair trade.', 'That will sell.', 'Good, honest goods.'];

export const W = 400, H = 216;

export function createShopScreen(game: Game, core: ShopsCore, services: ServiceRegistry): UiScreen<ShopScreenArgs> {
  const ui: ShopUi = {
    shop: '', tab: 0, selItem: null, sellSlot: -1, qty: 1, speech: '', speechAt: 0, msg: null, busy: false, flights: [],
    wallet: 0, bagPop: 0, hold: null, confirm: null, tabState: {}, closingSaid: false, wantTab: null,
  };
  let age = 0;

  const say = (line: string) => { ui.speech = line; ui.speechAt = age; };
  const flash = (text: string, kind: 'good' | 'bad' = 'bad') => { ui.msg = { text, kind, at: age }; if (kind === 'bad') sfx('ui.error'); };
  const sfx = (id: string, o: { volume?: number; pitch?: number; throttle?: number } = {}) => { try { game.audio?.sfx(id, { local: true, ...o }); } catch { /* audio optional */ } };

  async function call<R>(action: string, args: unknown): Promise<R | null> {
    if (ui.busy) return null;
    ui.busy = true;
    try { return await game.net.call<R>(action, args); }
    catch (e) { flash((e as Error).message || 'That did not work.'); return null; }
    finally { ui.busy = false; }
  }

  let layout = { list: { x: 0, y: 0, w: 0, h: 0 }, detail: { x: 0, y: 0, w: 0, h: 0 }, action: { x: 0, y: 0, w: 0, h: 0 } };
  let bagAt = { x: 0, y: 0 };

  function makeCtx(def: ShopDef, tabId: string): ShopScreenCtx {
    const state = (ui.tabState[tabId] ??= {});
    return {
      game, core, shop: def, at: ui.at, keeper: core.keeperName(def), layout, state, age,
      say, flash, call,
      fly: (item, x, y) => { ui.flights.push({ item, x, y, t: 0 }); },
      row: (f, id, r, o) => listRow(f, id, r, o),
    };
  }

  // ------------------------------------------------------------------ small widgets

  // `f.panel` registers a blocking hit rect: widgets built from panels must call `f.hit` AFTER their panels, or the
  // panel on top swallows every mouse/touch click (only keys worked). Their hover look uses last frame's state.
  const hotIds = new Set<string>();
  const wasHot = (id: string) => hotIds.has(id);
  const markHot = (id: string, on: boolean) => { if (on) hotIds.add(id); else hotIds.delete(id); };

  function listRow(f: UiFrame, id: string, r: Rect, o: { item?: string; label: string; right?: string; rightColor?: string; sub?: string; selected?: boolean; dim?: boolean }): boolean {
    const hot = wasHot(id);
    const lift = Math.round(f.anim(`${id}.lift`, hot && !o.selected ? -1 : 0, 24));
    const y = r.y + lift;
    f.panel({ x: r.x, y, w: r.w, h: r.h }, o.selected ? 'choice.selected' : 'paper');
    const a = o.dim ? 0.45 : 1;
    f.panel({ x: r.x + 2, y: y + Math.floor((r.h - 18) / 2), w: 18, h: 18 }, 'slot');
    if (o.item) f.item({ id: o.item, qty: 1 }, r.x + 3, y + Math.floor((r.h - 18) / 2) + 1, { alpha: a, qty: false });
    const ty = o.sub ? y + 2 : y + Math.floor((r.h - 10) / 2);
    f.text(o.label, r.x + 24, ty, { color: 'ink.0', alpha: a });
    if (o.sub) f.text(o.sub, r.x + 24, ty + 10, { font: 'small', color: 'ink.1', alpha: a });
    if (o.right) {
      const tw = f.measure(o.right).w;
      f.text(o.right, r.x + r.w - 5 - tw, y + Math.floor((r.h - 10) / 2), { color: o.rightColor ?? 'ink.0', alpha: a });
      f.sprite('ui.icon.coin', r.x + r.w - 19 - tw, y + Math.floor((r.h - 12) / 2), { alpha: a });
    }
    const h = f.hit(id, r);
    markHot(id, h.hovered || h.focused);
    return h.clicked;
  }

  /** −/qty/+ with hold-to-accelerate, then ×5 ×10 Max quick buttons. Returns the clamped quantity. */
  function stepper(f: UiFrame, x: number, y: number, w: number, max: number): number {
    const cap = Math.max(1, max);
    ui.qty = Math.max(1, Math.min(cap, ui.qty));
    const bh = 18;
    const step = (id: string, r: Rect, dir: number, icon: string) => {
      const dis = dir < 0 ? ui.qty <= 1 : ui.qty >= cap;
      const was = wasHot(id);
      f.panel(r, was && !dis ? 'slot.selected' : 'slot');
      f.sprite(icon, r.x + Math.floor((r.w - 12) / 2), r.y + Math.floor((r.h - 12) / 2) + (was ? 1 : 0), { alpha: dis ? 0.35 : 1 });
      const h = f.hit(id, r, { tip: dir < 0 ? 'Fewer (hold)' : 'More (hold)' });
      markHot(id, h.down);
      if (h.down) {
        if (!ui.hold || ui.hold.id !== id) { ui.hold = { id, t: 0, next: 0.38 }; bump(dir); }
        else {
          ui.hold.t += f.dt;
          if (ui.hold.t >= ui.hold.next) { bump(dir * (ui.hold.t > 1.6 ? 5 : 1)); ui.hold.next += Math.max(0.04, 0.14 - ui.hold.t * 0.05); }
        }
      } else if (ui.hold?.id === id) ui.hold = null;
      else if (h.clicked) bump(dir); // keyboard / pad activation
    };
    const bump = (d: number) => {
      const before = ui.qty;
      ui.qty = Math.max(1, Math.min(cap, ui.qty + d));
      if (ui.qty !== before) sfx('ui.click', { volume: 0.5, pitch: 1 + Math.min(0.6, ui.qty / 60), throttle: 40 });
    };
    step('q-', { x, y, w: bh, h: bh }, -1, 'ui.icon.minus');
    const fw = 28;
    f.panel({ x: x + bh + 2, y: y + 2, w: fw, h: 14 }, 'input');
    const pop = f.anim('qty.pop', ui.qty, 30);
    f.text(String(Math.round(pop)), x + bh + 2 + fw / 2, y + 4, { color: 'ink.0', align: 'center' });
    step('q+', { x: x + bh + 4 + fw, y, w: bh, h: bh }, 1, 'ui.icon.plus');
    const qx = x + bh * 2 + fw + 8;
    const quick: [string, number][] = [['×5', 5], ['×10', 10], ['Max', cap]];
    // widths follow the labels ("Max" was clipped to "M.." in equal thirds, qa-ui), spare px shared out
    const need = quick.map(([lab]) => f.measure(lab).w + 6);
    const spare = Math.max(0, Math.floor((x + w - qx - 4 - 4 - need.reduce((a, n) => a + n, 0)) / 3));
    let qxi = qx;
    quick.forEach(([lab, n], i) => {
      const qw = need[i]! + spare, bx = qxi;
      qxi += qw + 2;
      if (f.button(`qq${i}`, { x: bx, y, w: qw, h: bh }, lab, { disabled: cap <= 1, style: 'paper', tip: lab === 'Max' ? `As many as you can (${cap})` : `Set to ${n}` })) { ui.qty = Math.max(1, Math.min(cap, n)); sfx('ui.click'); }
    });
    return ui.qty;
  }

  const T: ShopTrade = {
    ui, age: () => age, layout: () => layout, makeCtx, listRow, stepper, say, flash, call, sfx,
    fly: (item, x, y) => { ui.flights.push({ item, x, y, t: 0 }); },
    thanks: () => say(THANKS[Math.floor(Math.random() * THANKS.length)]!),
    soldLine: () => say(SOLD_LINES[Math.floor(Math.random() * SOLD_LINES.length)]!),
    confirmed: (key) => { if (ui.confirm && ui.confirm.key === key && age < ui.confirm.until) { ui.confirm = null; return true; } ui.confirm = { key, until: age + 3 }; return false; },
    wantsConfirm: (key) => !!ui.confirm && ui.confirm.key === key && age < ui.confirm.until,
    CONFIRM_VALUE,
    color: (n) => game.ui.color(n),
  };

  // ------------------------------------------------------------------ chrome

  function drawPortrait(f: UiFrame, def: ShopDef, x: number, y: number): void {
    f.panel({ x, y, w: 54, h: 54 }, 'dialogue.portrait');
    const npc = def.keeper ? game.content.npcs.find(def.keeper) : undefined;
    const id = npc?.portrait ?? (def.keeper ? `portrait.${def.keeper}` : '');
    const sp = game.sprites;
    if (id && sp?.has(id)) {
      const happy = age - ui.speechAt < 1.2 && ui.speechAt > 0.1;
      const anim = sp.anim(id, happy ? 'happy' : 'neutral') ? (happy ? 'happy' : 'neutral') : null;
      f.draw.sprite(anim ? sp.animFrame(id, anim, age) : sp.frame(id, 0), x + 3, y + 3);
    } else {
      f.draw.rect(x + 3, y + 3, 48, 48, game.ui.color('paper.2'));
      f.draw.rect(x + 3, y + 33, 48, 18, game.ui.color('paper.1'));
      f.text((npc?.name ?? def.name).charAt(0), x + 27, y + 15, { font: 'title', color: 'wood.1', align: 'center' });
    }
  }

  /** Speech that fits the tag (long greetings used to run out of the bottom edge): cut at a word with an ellipsis. */
  const fitCache = { src: '', w: 0, out: '' };
  function fitSpeech(f: UiFrame, text: string, w: number, h: number): string {
    if (fitCache.src === text && fitCache.w === w) return fitCache.out;
    const opts = { font: 'small' as const, wrap: w, lineHeight: 8 };
    let out = text;
    if (f.measure(out, opts).h > h) {
      const words = text.split(' ');
      while (words.length > 1 && f.measure(`${words.join(' ')}…`, opts).h > h) words.pop();
      out = `${words.join(' ').replace(/[,;:]$/, '')}…`;
    }
    fitCache.src = text; fitCache.w = w; fitCache.out = out;
    return out;
  }

  function drawSpeech(f: UiFrame, r: Rect): void {
    f.panel(r, 'tooltip');
    const t = Math.max(0, age - ui.speechAt);
    const line = fitSpeech(f, ui.speech, r.w - 14, r.h - 10);
    f.text(line, r.x + 10, r.y + 6, { font: 'small', color: 'ink.0', wrap: r.w - 14, reveal: Math.floor(t * 60), lineHeight: 8 });
  }

  function drawWallet(f: UiFrame, x: number, y: number, w: number): void {
    const money = game.wallet?.money ?? 0;
    const prev = Math.round(ui.wallet);
    if (Math.abs(money - ui.wallet) < 0.5) ui.wallet = money;
    else ui.wallet += (money - ui.wallet) * Math.min(1, f.dt * 9) + Math.sign(money - ui.wallet) * 0.5;
    if (Math.round(ui.wallet) !== prev) sfx('ui.coin', { volume: 0.18, pitch: money > ui.wallet ? 1.5 : 1.25, throttle: 75 });
    f.panel({ x, y, w, h: 16 }, 'coin.plaque');
    const s = fmtMoney(Math.round(ui.wallet));
    f.text(s, x + w - 5, y + 4, { color: money < ui.wallet - 0.5 ? 'vermilion.1' : 'ink.0', align: 'right' });
  }

  function drawFlights(f: UiFrame): void {
    for (let i = ui.flights.length - 1; i >= 0; i--) {
      const fl = ui.flights[i]!;
      fl.t += f.dt / 0.5;
      if (fl.t >= 1) { ui.flights.splice(i, 1); ui.bagPop = 1; sfx('item.pickup', { volume: 0.5 }); continue; }
      const k = fl.t, e = k * k * (3 - 2 * k);
      const x = fl.x + (bagAt.x - fl.x) * e;
      const y = fl.y + (bagAt.y - fl.y) * e - Math.sin(k * Math.PI) * 26;
      f.item({ id: fl.item, qty: 1 }, Math.round(x), Math.round(y), { qty: false, alpha: 1 - Math.max(0, k - 0.85) * 4 });
    }
  }

  let openMap = '';
  return {
    id: 'shop',
    pause: true,
    onOpen(args) {
      age = 0;
      Object.assign(ui, { shop: args?.shop ?? '', at: args?.at, tab: 0, selItem: null, sellSlot: -1, qty: 1, msg: null, busy: false, flights: [], hold: null, confirm: null, tabState: {}, closingSaid: false, bagPop: 0, wantTab: args?.tab ?? null });
      if (args?.select) { ui.selItem = args.select; ui.sellSlot = game.player.inventory.slots.findIndex((x) => x?.id === args.select); }
      ui.wallet = game.wallet?.money ?? 0;
      openMap = game.player?.entity?.mapId ?? '';
      const def = core.def(ui.shop);
      const greet = def ? core.greetings(def) : [];
      say(greet.length ? greet[Math.floor(Math.random() * greet.length)]! : 'Welcome. Have a look around.');
      ui.speechAt = 0;
      const open = def ? core.ex(def.id)?.openSfx : undefined;
      sfx(open ?? 'shop.bell', { volume: 0.7 });
    },
    onClose() { ui.flights = []; },
    draw(f) {
      age = f.age;
      const def = core.def(ui.shop);
      if (!def) { f.close(); return; }
      // the counter stays where it is: leaving the map (a warp, a cutscene, co-op travel) closes the shop
      if (openMap && game.player?.entity?.mapId && game.player.entity.mapId !== openMap) { f.close(); return; }
      const s = f.safe;
      const X = Math.round(s.x + (s.w - W) / 2), Y = Math.round(s.y + (s.h - H) / 2);
      f.panel({ x: X, y: Y, w: W, h: H }, 'wood');

      // title board + close
      const title = def.name;
      const tw = Math.max(130, f.measure(title, { font: 'title' }).w + 34);
      f.panel({ x: X + Math.round((W - tw) / 2), y: Y + 1, w: tw, h: 22 }, 'summary.header');
      f.text(title, X + W / 2, Y + 4, { font: 'title', color: 'paper.4', outline: 'ink.0', align: 'center' });
      if (f.closeButton) f.closeButton({ x: X + W - 15, y: Y + 4, w: 11, h: 11 });
      else if (f.button('close', { x: X + W - 20, y: Y + 3, w: 16, h: 14 }, 'x')) f.close();

      // tabs
      const extra: ShopServiceTab[] = services.tabs(def.id).filter((t) => { try { return t.available ? t.available(makeCtx(def, t.id)) : true; } catch { return false; } });
      const labels = ['Buy', ...(def.buys ? ['Sell'] : []), ...extra.map((t) => t.label)];
      const tabsW = Math.min(labels.length * 34, Math.round((W - tw) / 2) - 14);
      if (ui.wantTab) {
        const want = ui.wantTab.toLowerCase();
        const i = labels.findIndex((l, k) => l.toLowerCase() === want || extra[k - labels.length + extra.length]?.id === ui.wantTab);
        if (i >= 0) ui.tab = i;
        ui.wantTab = null;
      }
      const nt = f.tabs('tabs', { x: X + 10, y: Y + 8, w: tabsW, h: 16 }, labels, Math.min(ui.tab, labels.length - 1));
      if (nt !== ui.tab) { ui.tab = nt; ui.qty = 1; ui.msg = null; ui.confirm = null; }

      // columns
      const L = { x: X + 8, y: Y + 22, w: 232, h: H - 30 };
      f.panel(L, 'panel');
      const RX = X + 246, RW = W - 254;
      layout = {
        list: { x: L.x + 6, y: L.y + 6, w: L.w - 12, h: L.h - 12 },
        detail: { x: RX, y: Y + 82, w: RW, h: 94 },
        action: { x: RX, y: Y + 178, w: RW, h: 18 },
      };
      bagAt = { x: RX + 4, y: Y + 197 };

      // keeper
      drawPortrait(f, def, RX, Y + 25);
      drawSpeech(f, { x: RX + 57, y: Y + 26, w: RW - 57, h: 52 });

      // closing time
      const st = core.status(def.id, ui.at);
      const open = st.open || core.openWithGrace(def.id, ui.at);
      if (!st.open && open && !ui.closingSaid) { ui.closingSaid = true; say("We're closing up — take your time."); }

      const label = labels[ui.tab] ?? 'Buy';
      const tab = extra.find((t) => t.label === label);
      const t = T;
      if (!open) {
        f.text(`{b}${def.name} has closed.{/b}\nCome back tomorrow!`, layout.list.x + layout.list.w / 2, layout.list.y + 60, { color: 'ink.0', align: 'center' });
        if (f.button('leave', layout.action, 'Leave')) f.close();
      } else if (label === 'Buy') drawBuy(f, def, t);
      else if (label === 'Sell') drawSell(f, def, t);
      else if (tab) { try { tab.draw(f, makeCtx(def, tab.id)); } catch (e) { game.debug.log('shops', `service ${tab.id} threw`, e); } }

      // status line + wallet + bag
      if (ui.msg && age - ui.msg.at < 3.5) {
        const a = Math.min(1, (3.5 - (age - ui.msg.at)) * 2);
        f.text(ui.msg.text, layout.detail.x + layout.detail.w / 2, layout.detail.y + layout.detail.h - 10, { font: 'small', color: ui.msg.kind === 'bad' ? 'vermilion.1' : 'leaf.2', align: 'center', alpha: a });
      }
      ui.bagPop = Math.max(0, ui.bagPop - f.dt * 4);
      const bs = 1 + Math.round(ui.bagPop);
      f.sprite('ui.icon.bag', bagAt.x - (bs - 1) * 6, Y + 199 - (bs - 1) * 6, { scale: bs });
      drawWallet(f, RX + 22, Y + 197, RW - 22);
      drawFlights(f);
    },
  };
}

