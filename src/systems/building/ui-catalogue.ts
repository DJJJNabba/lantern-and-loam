/**
 * Ilka's catalogue: the `Build` tab on the `carpentry` shop screen (shops.registerService) and, when the shops system
 * is missing, the standalone "Carpenter's ledger" screen `building.catalogue` opened at her counter.
 * Left panel: list (Build / Yours) + a preview of the selected building; right card: description, days, costs
 * (have/need from the bag + farm chests), lock reason; action button: Choose a site / Order / Move / Demolish.
 */
import type { Game } from '@/core/game';
import type { Ingredient } from '@/core/schema/common';
import type { Rect } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import type { BuildingCore, HomeInfo } from './core';
import { countMaterial } from './materials';
import { startPlacement } from './place-ui';
import type { Offer } from './types';
import { inputHint } from '@/systems/menu/item-grid';

export interface Pane {
  list: Rect;
  detail: Rect;
  action: Rect;
  state: Record<string, unknown>;
  call<R>(action: string, args: unknown): Promise<R | null>;
  say(line: string): void;
  flash(text: string, kind?: 'good' | 'bad'): void;
}

const fmt = (n: number): string => n.toLocaleString('en-US');

function itemName(game: Game, id?: string): string {
  return (id && game.content.items.find(id)?.name) || id || '?';
}

/** Preview: the building sprite scaled to fit `r` (bottom-centred), a stone texture for terrace walls. */
function preview(f: UiFrame, game: Game, o: Offer | null, home: HomeInfo | null, r: Rect, age: number): void {
  f.panel(r, 'inset');
  const id = o?.sprite ?? (home ? `build.${home.id}` : null);
  if (!id) return;
  if (o?.kind === 'terrace') {
    for (let y = 0; y < 3; y++) for (let x = 0; x < 5; x++) f.sprite('terrain.terrace_wall', r.x + 10 + x * 16, r.y + 12 + y * 16, { frame: y === 0 ? 1 : 17 });
    f.text('stone & timber', r.x + r.w / 2, r.y + r.h - 12, { font: 'small', color: 'ink.1', align: 'center' });
    return;
  }
  if (!game.sprites.has(id)) { f.text(o?.name ?? '', r.x + r.w / 2, r.y + r.h / 2 - 4, { color: 'ink.1', align: 'center' }); return; }
  const fr = game.sprites.frame(id);
  const fit = Math.min((r.w - 8) / fr.w, (r.h - 8) / fr.h);
  const sc = fit >= 1 ? 1 : fit >= 0.75 ? 0.75 : 0.5;
  const w = fr.w * sc, h = fr.h * sc;
  const bob = Math.round(Math.sin(age * 2) * 0.6);
  f.sprite(id, Math.round(r.x + (r.w - w) / 2), Math.round(r.y + r.h - 4 - h) + bob, { scale: sc });
}

function costLines(f: UiFrame, game: Game, items: readonly Ingredient[], money: number, x: number, y: number, w: number): { y: number; ok: boolean } {
  let ok = game.wallet.money >= money;
  f.sprite('ui.icon.coin', x, y);
  f.text(fmt(money), x + 14, y + 2, { font: 'small', color: game.wallet.money >= money ? 'ink.0' : 'vermilion.1' });
  let cx = x + 14 + f.measure(fmt(money), { font: 'small' }).w + 8;
  let cy = y;
  for (const ing of items) {
    const have = countMaterial(game, game.player, ing).total;
    const enough = have >= ing.qty;
    if (!enough) ok = false;
    const label = `${Math.min(have, 9999)}/${ing.qty}`;
    const lw = 16 + f.measure(label, { font: 'small' }).w + 6;
    if (cx + lw > x + w) { cx = x; cy += 14; }
    if (ing.id) f.item({ id: ing.id, qty: 1 }, cx, cy - 2, { qty: false, scale: 0.75 });
    f.text(label, cx + 14, cy + 2, { font: 'small', color: enough ? 'leaf.1' : 'vermilion.1' });
    cx += lw;
  }
  return { y: cy + 14, ok };
}

function row(f: UiFrame, id: string, r: Rect, label: string, sub: string, selected: boolean, dim: boolean): boolean {
  f.panel(r, selected ? 'choice.selected' : 'paper');
  const h = f.hit(id, r, { focusable: true });
  f.text(label, r.x + 5, r.y + 3, { color: dim ? 'ink.2' : 'ink.0' });
  f.text(sub, r.x + 5, r.y + r.h - 10, { font: 'small', color: dim ? 'ink.2' : 'ink.1' });
  return h.clicked;
}

/** Draw the catalogue into a pane (shared by the shop tab and the standalone screen). */
export function drawCatalogue(f: UiFrame, game: Game, core: BuildingCore, p: Pane, age: number): void {
  const st = p.state;
  const mode = (st.mode as string) ?? 'build';
  const offers = core.offers(game.player);
  const homes = core.homes().filter((h) => h.map === 'farm' || h.map.startsWith('dev.'));
  const L = p.list;
  const listW = Math.round(L.w * 0.5) - 2;
  const nt = f.tabs('cat.mode', { x: L.x, y: L.y, w: listW, h: 14 }, ['Build', 'Yours'], mode === 'build' ? 0 : 1);
  if ((nt === 0 ? 'build' : 'yours') !== mode) { st.mode = nt === 0 ? 'build' : 'yours'; st.sel = null; st.confirm = null; }
  const rowH = f.touch ? 26 : 24;
  const listR = { x: L.x, y: L.y + 16, w: listW, h: L.h - 16 };
  let sel: Offer | null = null, selHome: HomeInfo | null = null;
  if (mode === 'build') {
    if (typeof st.sel !== 'string' || !offers.some((o) => o.key === st.sel)) st.sel = offers[0]?.key ?? null;
    const off = f.scrollBegin('cat.list', listR, offers.length * (rowH + 2));
    offers.forEach((o, i) => {
      const r = { x: listR.x, y: listR.y + off + i * (rowH + 2), w: listR.w - 6, h: rowH };
      const sub = o.kind === 'terrace' ? `${fmt(o.money)} chimes, wall` : o.kind === 'upgrade' ? `${fmt(o.money)} chimes, upgrade` : `${fmt(o.money)} chimes, ${o.days === 1 ? '1 day' : `${o.days} days`}`;
      if (row(f, `cat.o.${o.key}`, r, o.name, sub, st.sel === o.key, !!o.locked)) {
        if (st.sel !== o.key) { st.confirm = null; p.say(o.locked ? o.locked : o.kind === 'terrace' ? 'That wall has been sulking for years. I can make it stand up straight.' : `A ${o.name.toLowerCase()}? Good choice. Show me where.`); }
        st.sel = o.key;
      }
    });
    f.scrollEnd();
    sel = offers.find((o) => o.key === st.sel) ?? null;
  } else {
    if (typeof st.sel !== 'string' || !homes.some((h) => h.bid === st.sel)) st.sel = homes[0]?.bid ?? null;
    if (!homes.length) f.text('Nothing built yet.', listR.x + 4, listR.y + 6, { color: 'ink.1', wrap: listR.w - 8 });
    const off = f.scrollBegin('cat.homes', listR, homes.length * (rowH + 2));
    homes.forEach((h, i) => {
      const r = { x: listR.x, y: listR.y + off + i * (rowH + 2), w: listR.w - 6, h: rowH };
      const occ = core.occupied(h.bid);
      if (row(f, `cat.h.${h.bid}`, r, h.name, occ ? 'in use' : 'empty', st.sel === h.bid, false)) { st.sel = h.bid; st.confirm = null; }
    });
    f.scrollEnd();
    selHome = homes.find((h) => h.bid === st.sel) ?? null;
  }
  preview(f, game, sel, selHome, { x: L.x + listW + 4, y: L.y, w: L.w - listW - 4, h: Math.min(110, L.h) }, age);
  if (sel?.description || selHome) {
    const dy = L.y + Math.min(110, L.h) + 4;
    const text = sel?.description ?? selHome!.def.description;
    f.text(text, L.x + listW + 6, dy, { font: 'small', color: 'ink.1', wrap: L.w - listW - 10 });
  }

  // detail card
  const d = p.detail;
  f.panel(d, 'paper');
  if (mode === 'build') {
    if (!sel) { f.text('Ilka has nothing to offer right now.', d.x + 8, d.y + 8, { color: 'ink.1', wrap: d.w - 16 }); return; }
    f.text(`{b}${sel.name}{/b}`, d.x + 6, d.y + 5, { color: 'ink.0', wrap: d.w - 12 });
    const cap = sel.def?.capacity ? (['coop', 'barn', 'pond', 'silkhouse', 'hive'].includes(sel.def.kind) ? `houses ${sel.def.capacity}` : `${sel.def.capacity} slots`) : '';
    const facts = [sel.days === 1 ? '1 day' : `${sel.days} days`, sel.def ? `${sel.def.size[0]}×${sel.def.size[1]}` : '', cap].filter(Boolean).join(', ');
    f.text(facts, d.x + 6, d.y + 19, { font: 'small', color: 'ink.1' });
    const c = costLines(f, game, sel.items, sel.money, d.x + 6, d.y + 32, d.w - 12);
    if (sel.locked) f.text(sel.locked, d.x + 6, c.y + 2, { font: 'small', color: 'vermilion.1', wrap: d.w - 12 });
    const label = sel.kind === 'build' ? 'Choose a site' : st.confirm === sel.key ? inputHint(game, f, { kbm: 'Click again to order', touch: 'Tap again to order', pad: 'Press A again to order' }) : sel.kind === 'upgrade' ? 'Order upgrade' : 'Order the repair';
    if (f.button('cat.go', p.action, label, { icon: 'ui.icon.hammer', disabled: !!sel.locked || !c.ok })) {
      if (sel.kind === 'build') void startPlacement(game, core, { key: sel.key });
      else if (st.confirm !== sel.key) st.confirm = sel.key;
      else {
        st.confirm = null;
        void p.call<{ ready: number }>('building.order', { key: sel.key }).then((r) => {
          if (!r) return;
          p.say(sel!.kind === 'terrace' ? "I'll bring the stone sled tomorrow. Keep the stairs clear." : "Right. I'll be at your place at first light.");
          p.flash(`Ordered! Ready in ${sel!.days} day${sel!.days === 1 ? '' : 's'}.`, 'good');
          try { game.audio.sfx('build.hammer', { local: true }); } catch { /* no audio */ }
        });
      }
    }
  } else {
    if (!selHome) return;
    f.text(`{b}${selHome.name}{/b}`, d.x + 6, d.y + 5, { color: 'ink.0' });
    const occ = core.occupied(selHome.bid);
    f.text(occ ?? 'Empty - Ilka can move it or take it down (half the materials come back).', d.x + 6, d.y + 20, { font: 'small', color: occ ? 'vermilion.1' : 'ink.1', wrap: d.w - 12 });
    const half = { x: p.action.x, y: p.action.y, w: Math.floor(p.action.w / 2) - 2, h: p.action.h };
    const half2 = { ...half, x: half.x + half.w + 4 };
    const busy = core.s.job?.bid === selHome.bid;
    if (f.button('cat.move', half, 'Move', { disabled: !!occ || busy })) void startPlacement(game, core, { key: selHome.id, bid: selHome.bid });
    const dl = st.confirm === `del.${selHome.bid}` ? 'Sure?' : 'Demolish';
    if (f.button('cat.del', half2, dl, { disabled: !!occ || busy, style: 'danger' })) {
      if (st.confirm !== `del.${selHome.bid}`) st.confirm = `del.${selHome.bid}`;
      else {
        st.confirm = null;
        const bid = selHome.bid;
        void p.call('building.demolish', { bid }).then((r) => { if (r) { p.say('Down it comes. Shame, it was good timber.'); p.flash('Demolished.', 'good'); } });
      }
    }
  }
}

/** Standalone "Carpenter's ledger" (used when there is no shops system). */
export function catalogueScreen(game: Game, core: BuildingCore) {
  const state: Record<string, unknown> = {};
  let line = 'The ledger lies open on the counter. Ilka taps it with a pencil stub.';
  let msg: { text: string; bad: boolean; at: number } | null = null;
  let age = 0;
  return {
    id: 'building.catalogue', pause: true,
    onOpen() { age = 0; msg = null; for (const k of Object.keys(state)) delete state[k]; },
    draw(f: UiFrame) {
      age = f.age;
      const s = f.safe, W = 400, H = 216;
      const X = Math.round(s.x + (s.w - W) / 2), Y = Math.round(s.y + (s.h - H) / 2);
      f.panel({ x: X, y: Y, w: W, h: H }, 'wood');
      f.text("Carpenter's Ledger", X + W / 2, Y + 5, { font: 'title', color: 'paper.4', outline: 'ink.0', align: 'center' });
      f.closeButton?.({ x: X + W - 15, y: Y + 4, w: 11, h: 11 });
      const L = { x: X + 8, y: Y + 22, w: 232, h: H - 30 };
      f.panel(L, 'panel');
      const RX = X + 246, RW = W - 254;
      f.panel({ x: RX, y: Y + 24, w: RW, h: 54 }, 'paper');
      f.text(`{b}Ilka{/b}\n${line}`, RX + 6, Y + 28, { font: 'small', color: 'ink.0', wrap: RW - 12 });
      const pane: Pane = {
        list: { x: L.x + 6, y: L.y + 6, w: L.w - 12, h: L.h - 12 },
        detail: { x: RX, y: Y + 82, w: RW, h: 94 },
        action: { x: RX, y: Y + 178, w: RW, h: 18 },
        state,
        call: async <R>(action: string, args: unknown) => {
          try { return await game.net.call<R>(action, args); } catch (e) { msg = { text: (e as Error).message, bad: true, at: age }; return null; }
        },
        say: (l) => { line = l; },
        flash: (text, kind) => { msg = { text, bad: kind === 'bad', at: age }; },
      };
      drawCatalogue(f, game, core, pane, age);
      if (msg && age - msg.at < 3.5) f.text(msg.text, RX + RW / 2, Y + 166, { font: 'small', color: msg.bad ? 'vermilion.1' : 'leaf.2', align: 'center' });
      f.sprite('ui.icon.coin', RX + 4, Y + 199);
      f.text(fmt(game.wallet.money), RX + 20, Y + 201, { color: 'paper.4', outline: 'ink.0' });
    },
  };
}

/** The carpentry shop tab. */
export function catalogueTab(game: Game, core: BuildingCore) {
  return {
    id: 'build', label: 'Build', order: 5,
    draw(f: UiFrame, ctx: { layout: { list: Rect; detail: Rect; action: Rect }; state: Record<string, unknown>; age: number; call<R>(a: string, args: unknown): Promise<R | null>; say(l: string): void; flash(t: string, k?: 'good' | 'bad'): void }) {
      drawCatalogue(f, game, core, { ...ctx.layout, state: ctx.state, call: (a, b) => ctx.call(a, b), say: (l) => ctx.say(l), flash: (t, k) => ctx.flash(t, k) }, ctx.age);
    },
  };
}

export { itemName };
