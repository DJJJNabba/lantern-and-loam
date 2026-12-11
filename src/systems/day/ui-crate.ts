/**
 * The shipping crate screen ('day.crate'): your bag on the left (tap / click ships the stack, long-press or
 * right-click ships one, drag onto the crate works too), tonight's shared crate on the right with a running total,
 * and "Take back" for your own last stack (co-op: other players' stacks are greyed with the shipper's name). Every change goes through the day.ship / day.unship actions.
 * The bag is the menu's shared ItemGrid (`@/systems/menu/item-grid`: scrolling, drag, focus, bounce, touch pitch).
 */
import type { Game } from '@/core/game';
import type { ItemStack, Rect } from '@/core/types';
import { inputHint, itemGrid, parseSlotId } from '@/systems/menu/item-grid';
import type { DayCore } from './core';
import type { CrateFx } from './crate';
import { displayName, fmt } from './value';
import { totalShipment } from './ledger';
import { CATEGORIES, CATEGORY_LABEL, type SummaryLine } from './types';

export const CRATE_SCREEN = 'day.crate';
const COLS = 12, BAG = 36;

interface Floater { text: string; x: number; y: number; age: number }

export function registerCrateScreen(game: Game, core: DayCore, crateFx: CrateFx): void {
  let uid: number | undefined;
  let busy = false;
  let info: { slot: number; at: number } | null = null;
  const floats: Floater[] = [];
  const cache: { seq: number; lines: SummaryLine[] } = { seq: -1, lines: [] };
  const shipperName = (pid: string) => { try { return game.players?.get(pid)?.name || 'a friend'; } catch { return 'a friend'; } };
  const sfx = (id: string, volume = 0.6) => { try { game.audio?.sfx(id, { volume, local: true }); } catch { /* optional */ } };

  const shipSlot = (slot: number, qty: number | undefined, from: { x: number; y: number }) => {
    if (busy) return;
    const stack = game.player.inventory.get(slot);
    if (!stack) return;
    if (!core.canShip(stack)) { sfx('ui.error', 0.5); info = { slot, at: game.now }; return; }
    busy = true;
    core.actions.ship({ slot, qty, uid }).then((r) => {
      sfx('day.crate', 0.55); sfx('ui.coin', 0.45);
      floats.push({ text: `+${fmt(r.value)}`, x: from.x, y: from.y, age: 0 });
    }, (e: Error) => { sfx('ui.error', 0.5); try { game.ui.toast(e?.message || 'Could not ship that.', { kind: 'bad' }); } catch { /* */ } })
      .finally(() => { busy = false; });
  };

  game.ui.register({
    id: CRATE_SCREEN, modal: true, pause: true,
    onOpen(args: { uid?: number } | undefined) { uid = args?.uid; crateFx.openUid = uid ?? null; info = null; floats.length = 0; sfx('chest.open', 0.5); },
    onClose() { crateFx.openUid = null; },
    draw(f) {
      const s = f.safe;
      const ox = Math.floor(s.x + (s.w - 400) / 2), oy = Math.floor(s.y + (s.h - 216) / 2);
      const p = f.touch ? 20 : 18;
      const ease = 1 - Math.pow(1 - Math.min(1, f.age / 0.25), 3);
      const P: Rect = { x: ox + 4, y: oy + 4 + Math.round((1 - ease) * 10), w: 392, h: 208 };
      f.panel(P, 'wood');
      f.text('Shipping Crate', P.x + 12, P.y + 8, { font: 'title', color: 'paper.4', outline: 'ink.0' });
      f.closeButton?.({ x: P.x + P.w - 17, y: P.y + 5, w: 11, h: 11 });

      // ---- bag (menu ItemGrid; slot ids `bag:<i>`)
      const gx = P.x + 10, gy = P.y + 32;
      const inv = game.player.inventory;
      f.panel({ x: gx - 4, y: gy - 4, w: COLS * p + 8, h: 3 * p + 8 }, 'paper');
      const grid = itemGrid(f, {
        id: 'bag', items: inv, x: gx, y: gy, cols: COLS, rows: 3, start: 0, count: BAG, pitch: p,
        filter: (st) => !st || core.canShip(st),
        tip: (st) => displayName(st, core.find),
      });
      const hov = grid.hovered >= 0 ? grid.hovered : grid.focused;
      if (hov >= 0) info = { slot: hov, at: game.now };
      const at = (i: number) => { const r = grid.slotRect(i); return r ? { x: r.x + p / 2, y: r.y } : { x: gx, y: gy }; };
      if (grid.clicked >= 0) shipSlot(grid.clicked, undefined, at(grid.clicked));
      else if (grid.altClicked >= 0) shipSlot(grid.altClicked, 1, at(grid.altClicked));
      if (grid.drop && grid.drop.from?.grid === 'bag' && grid.drop.from.index !== grid.drop.index) {
        game.net.call('player.moveItem', { from: grid.drop.from.index, to: grid.drop.index }).catch(() => {});
      }
      if (f.age < 0.05) {
        // start on the first thing the buyers take (the tools in slots 0-4 never ship)
        let first = 0;
        for (let i = 0; i < BAG; i++) { const st = inv.get(i); if (st && core.canShip(st)) { first = i; break; } }
        f.focus(`bag:${first}`);
      }

      // ---- info line under the bag
      const iy = gy + 3 * p + 10;
      const sel = info ? inv.get(info.slot) : null;
      if (sel) {
        const name = displayName(sel, core.find);
        if (core.canShip(sel)) {
          const unit = core.unitFor(sel, game.net.localId);
          f.item(sel, gx, iy - 3, { qty: false });
          f.text(`{b}${name}{/b}`, gx + 20, iy, { color: 'paper.4', outline: 'ink.0' });
          f.text(`{i:ui.icon.coin} ${fmt(unit * sel.qty)}${sel.qty > 1 ? `  {c:paper.2}(${fmt(unit)} each){/c}` : ''}`, gx + 20, iy + 12, { color: 'straw.4', outline: 'ink.0' });
        } else {
          f.text(`{b}${name}{/b}`, gx, iy, { color: 'paper.4', outline: 'ink.0' });
          f.text('The buyers will not take this.', gx, iy + 12, { font: 'small', color: 'vermilion.4', outline: 'ink.0' });
        }
      } else {
        f.text(inputHint(game, f, { kbm: 'Click a stack to ship it. Right-click ships one.', touch: 'Tap a stack to ship it. Hold to ship one.', pad: 'A ships a stack. Hold A to ship one.' }), gx, iy + 4, { font: 'small', color: 'paper.3', outline: 'ink.0' });
      }

      // ---- tonight by category (under the bag)
      if (cache.seq !== core.shipment.value.seq) {
        cache.seq = core.shipment.value.seq;
        cache.lines = totalShipment(core.shipment.value.entries, (e) => core.valueFor(e.stack, e.by), core.categoryOf).lines;
      }
      const B: Rect = { x: gx - 4, y: iy + 26, w: COLS * p + 8, h: P.y + P.h - 8 - (iy + 26) };
      if (B.h >= 40) {
        f.panel(B, 'paper');
        f.text('IN THE CRATE TONIGHT', B.x + 7, B.y + 6, { font: 'small', color: 'ink.1' });
        const colW = Math.floor((B.w - 14) / 2);
        CATEGORIES.forEach((cat, i) => {
          const line = cache.lines.find((l) => l.cat === cat);
          const x = B.x + 7 + (i % 2) * (colW + 4), y = B.y + 16 + Math.floor(i / 2) * 11;
          f.text(CATEGORY_LABEL[cat], x, y, { color: line ? 'ink.0' : 'paper.1' });
          f.text(line ? fmt(line.total) : '-', x + colW - 6, y, { color: line ? 'straw.0' : 'paper.1', align: 'right' });
        });
      }

      // ---- crate (shared)
      const cx = gx + COLS * p + 14, cw = P.x + P.w - 10 - cx;
      const C: Rect = { x: cx, y: gy - 4, w: cw, h: 128 };
      f.panel(C, 'dark');
      f.text('TONIGHT', C.x + 5, C.y + 5, { font: 'small', color: 'paper.3' });
      const entries = core.shipment.value.entries;
      const cols = Math.max(1, Math.floor((cw - 10) / p));
      const list: Rect = { x: C.x + 4, y: C.y + 14, w: cw - 8, h: C.h - 18 };
      const rows = Math.ceil((entries.length + 1) / cols);
      const off = f.scrollBegin('crate', list, rows * p + 2);
      const me = game.net.localId;
      const mine = core.lastShippedBy(me);
      const coop = (game.players?.all().length ?? 1) > 1;
      for (let i = 0; i <= entries.length; i++) {
        const r = { x: list.x + 1 + (i % cols) * p, y: list.y + off + 1 + Math.floor(i / cols) * p, w: p, h: p };
        const e = i < entries.length ? entries[i] : null;
        const st: ItemStack | null = e ? e.stack : null;
        const res = f.slot(`crate.${i}`, r, st, { selected: i === mine, tip: true });
        // co-op: another player's stack is theirs to take back (QA-COOP-11): greyed, with the shipper's name
        if (e && coop && e.by && e.by !== me) {
          const g = game.ui.color('stone.4');
          f.draw.rect(r.x + 1, r.y + 1, r.w - 2, r.h - 2, [g[0], g[1], g[2], 0.45]);
          if (res.hovered || res.focused) f.tooltip(`${displayName(e.stack, core.find)}
Shipped by ${shipperName(e.by)}`);
        }
        const src = res.dropped && f.drag?.from ? parseSlotId(f.drag.from) : null;
        if (src?.grid === 'bag') shipSlot(src.index, undefined, { x: r.x, y: r.y });
      }
      f.scrollEnd();
      if (!entries.length) f.text('Empty. Buyers collect\nat dawn.', C.x + C.w / 2, C.y + 46, { font: 'small', color: 'paper.2', align: 'center' });

      // ---- total plaque + take back
      const total = core.crateTotal();
      const shown = Math.round(f.anim('crate.total', total, 10));
      const ty = C.y + C.h + 6;
      f.panel({ x: C.x, y: ty, w: cw, h: 16 }, 'coin.plaque');
      f.text(fmt(shown), C.x + cw - 5, ty + 4, { font: 'body', color: 'ink.0', align: 'right' });
      // only your own most recent stack comes back (others' stay: they shipped them)
      const lastAny = entries[entries.length - 1];
      const last = mine >= 0 ? entries[mine] : lastAny && !lastAny.by ? lastAny : undefined;
      const bh = f.touch ? 20 : 18;
      const why = last ? `Return your last stack (${displayName(last.stack, core.find)}) to your bag` : lastAny ? 'Nothing of yours is in the crate' : 'The crate is empty';
      if (f.button('takeback', { x: C.x, y: ty + 21, w: cw, h: bh }, 'Take back', { disabled: !last || busy, tip: why })) {
        busy = true;
        core.actions.unship({}).then(() => sfx('item.pickup', 0.5), (e: Error) => { sfx('ui.error', 0.5); game.ui.toast(e?.message || 'Could not take it back.', { kind: 'bad' }); })
          .finally(() => { busy = false; });
      }

      // ---- floaters
      for (let i = floats.length - 1; i >= 0; i--) {
        const fl = floats[i];
        fl.age += f.dt;
        if (fl.age > 0.9) { floats.splice(i, 1); continue; }
        const a = fl.age < 0.6 ? 1 : 1 - (fl.age - 0.6) / 0.3;
        f.text(`{i:ui.icon.coin}${fl.text}`, fl.x, fl.y - 6 - fl.age * 22, { color: 'straw.4', outline: 'ink.0', align: 'center', alpha: a });
      }
    },
  });
}
