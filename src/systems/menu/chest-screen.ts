/**
 * Screen 'chest': a container's slots above the backpack. Tap a stack to send it across (long-press / right-click:
 * just one), drag & drop anywhere, Quick stack / Store all / Take all / sort either side. Reads the object's
 * replicated `state.items` every frame, so two players can use the same chest at once; closes itself if the chest
 * disappears. Opening/closing reports to `menu.chest` (lid animation for everyone).
 */
import type { ItemStack } from '@/core/types';
import type { UiFrame, UiScreen } from '@/core/ui';
import type { WorldObject } from '@/core/world';
import type { MenuCtx } from './ctx';
import { containerSize } from './chest';
import { lockPip } from './draw-util';
import { bounceSlot, gridSize, inputHint, itemGrid, slotPitch, type GridDrop } from './item-grid';

export interface ChestArgs { uid: number; map?: string; title?: string }

export function chestScreen(c: MenuCtx): UiScreen<ChestArgs> {
  const game = c.game;
  let uid = -1;
  let mapId = '';
  let title = 'Chest';
  let busy = 0;

  const object = (): WorldObject | undefined => {
    try { return game.world.map(mapId || game.player.mapId).object(uid); } catch { return undefined; }
  };
  const chestSlots = (obj: WorldObject): (ItemStack | null)[] => {
    const n = containerSize(game, obj);
    const raw = Array.isArray(obj.state.items) ? (obj.state.items as (ItemStack | null)[]) : [];
    const out: (ItemStack | null)[] = new Array(n).fill(null);
    for (let i = 0; i < n && i < raw.length; i++) out[i] = raw[i] && raw[i]!.qty > 0 ? raw[i] : null;
    return out;
  };
  const track = <T>(p: Promise<T | false>): Promise<T | false> => { busy++; return p.finally(() => { busy--; }); };

  const send = (fromChest: boolean, slot: number, qty?: number): void => {
    void track(c.run(c.actions.transfer({ from: fromChest ? uid : 'self', slot, to: fromChest ? 'self' : uid, ...(qty ? { qty } : {}) }))).then((r) => {
      if (r && r.moved > 0) { c.sfx(fromChest ? 'item.pickup' : 'item.drop', { volume: 0.45 }); }
    });
  };

  const onDrop = (d: GridDrop, targetChest: boolean): void => {
    const from = d.from;
    if (!from) return;
    const srcChest = from.grid === 'chest';
    if (!srcChest && from.grid !== 'cbag') return;
    void track(c.run(c.actions.move({ from: from.index, to: d.index, source: srcChest ? uid : 'self', target: targetChest ? uid : 'self' }))).then((r) => {
      if (r !== false) { bounceSlot(targetChest ? 'chest' : 'cbag', d.index, 3); c.sfx('item.drop', { volume: 0.35 }); }
    });
  };

  return {
    id: 'chest', pause: true,
    onOpen(a) {
      uid = a?.uid ?? -1;
      mapId = a?.map ?? '';
      const obj = object();
      let defName = 'Chest';
      try { if (obj) defName = game.world.objectDef(obj.type).name ?? 'Chest'; } catch { defName = 'Chest'; }
      title = a?.title ?? defName;
      void c.run(c.actions.chest({ uid, open: true }));
    },
    onClose() { void c.run(c.actions.chest({ uid, open: false })); },
    draw(f: UiFrame) {
      const obj = object();
      if (!obj) { game.ui.toast('The chest is gone.', { kind: 'bad' }); f.close(); return; }
      const s = f.safe;
      const P = slotPitch(f);
      const items = chestSlots(obj);
      const rows = Math.ceil(items.length / 12);
      const vis = Math.min(3, rows);
      const k = f.age / 0.4;
      const bounce = c.reduceMotion() || k >= 1 ? 0 : -Math.round(3 * Math.sin(k * Math.PI) * (1 - k));
      const ph = Math.min(s.h, 30 + vis * P + 11 + 3 * P + 4 + 26);
      const px = s.x, pw = s.w, py = s.y + Math.floor((s.h - ph) / 2) + bounce;
      f.panel({ x: px, y: py, w: pw, h: ph }, 'wood');
      // header plate
      f.panel({ x: px + 8, y: py + 6, w: pw - 16, h: ph - 12 }, 'panel');
      const gx = px + 16;
      f.text(title, gx, py + 11, { font: 'title', color: 'ink.0' });
      const used = items.filter(Boolean).length;
      f.text(`{c:ink.1}${used} / ${items.length}{/c}`, gx + f.measure(title, { font: 'title' }).w + 8, py + 17, { font: 'small' });
      f.closeButton?.({ x: px + pw - (f.touch ? 29 : 24), y: py + 10, w: f.touch ? 18 : 13, h: f.touch ? 18 : 13 });
      const tip = f.touch ? undefined : (st: ItemStack) => c.describe(st);
      // chest grid
      const cy = py + 30;
      const cg = itemGrid(f, { id: 'chest', items, x: gx, y: cy, cols: 12, rows: vis, tip });
      if (cg.clicked >= 0 && items[cg.clicked]) send(true, cg.clicked);
      if (cg.altClicked >= 0 && items[cg.altClicked]) send(true, cg.altClicked, 1);
      if (cg.drop) onDrop(cg.drop, true);
      // divider with arrows
      const gw = gridSize(12, 1, P).w;
      const dy = cy + vis * P + 2;
      f.panel({ x: gx, y: dy, w: gw, h: 5 }, 'divider');
      // backpack
      const by = dy + 9;
      const inv = game.player.inventory;
      const locked = c.locked();
      const deco = (ff: UiFrame, r: { x: number; y: number; w: number; h: number }, i: number) => { if (locked.has(i)) lockPip(ff, c, r.x + r.w - 6, r.y + 2); };
      f.draw.rect(gx - 2, by - 2, 12 * P + 3, P + 3, c.color('amber.3', 0.14));
      const bg = itemGrid(f, { id: 'cbag', items: inv, x: gx, y: by, cols: 12, tip, decorate: deco });
      if (bg.clicked >= 0 && inv.get(bg.clicked)) {
        if (locked.has(bg.clicked)) { game.ui.toast('That slot is locked.', { kind: 'bad' }); c.sfx('ui.error'); } else send(false, bg.clicked);
      }
      if (bg.altClicked >= 0 && inv.get(bg.altClicked) && !locked.has(bg.altClicked)) send(false, bg.altClicked, 1);
      if (bg.drop) onDrop(bg.drop, false);
      f.draw.rect(gx, by + P, 12 * P - 1, 1, c.color('amber.2', 0.7));
      // side buttons
      const bx = gx + gw + 10, bw = px + pw - 16 - bx;
      const bh = f.touch ? 20 : 18, gap = f.touch ? 4 : 3;
      let yy = cy;
      const btn = (id: string, label: string, icon: string, tipText: string, fn: () => void, disabled = false) => {
        if (f.button(id, { x: bx, y: yy, w: bw, h: bh }, label, { icon, tip: tipText, disabled: disabled || busy > 0 })) fn();
        yy += bh + gap;
      };
      btn('take', 'Take all', 'ui.icon.bag', 'Move everything from the chest into your backpack', () => {
        void track(c.run(c.actions.moveAll({ from: uid, to: 'self' }))).then((r) => { if (r && r.moved) c.sfx('item.pickup', { volume: 0.6 }); });
      }, used === 0);
      btn('sortc', 'Sort', 'ui.icon.sort', 'Sort the chest', () => { void track(c.run(c.actions.sort({ source: uid }))).then(() => c.sfx('ui.sort', { volume: 0.5 })); }, used === 0);
      yy = by;
      btn('stack', 'Quick stack', 'ui.icon.plus', 'Put away everything the chest already holds (not the hotbar or locked slots)', () => {
        void track(c.run(c.actions.quickStack({ chest: uid }))).then((r) => {
          if (r && r.moved) { c.sfx('item.drop', { volume: 0.6 }); game.ui.toast(`Stored ${r.moved} item${r.moved === 1 ? '' : 's'}.`, { kind: 'good', icon: 'ui.icon.check' }); }
          else if (r) game.ui.toast('Nothing here matches what the chest holds.', { kind: 'info' });
        });
      });
      btn('store', 'Store all', 'ui.icon.save', 'Move your whole backpack except the hotbar and locked slots', () => {
        void track(c.run(c.actions.moveAll({ from: 'self', to: uid }))).then((r) => { if (r && r.moved) c.sfx('item.drop', { volume: 0.6 }); });
      });
      btn('sortb', 'Sort bag', 'ui.icon.sort', 'Sort your backpack (slots 13–36, locked slots stay)', () => { void track(c.run(c.actions.sort({}))).then(() => c.sfx('ui.page', { volume: 0.5 })); });
      // help line
      const hint = inputHint(c.game, f, { kbm: 'Click: move stack • right-click: one • drag to place', touch: 'Tap: move stack • hold: move one • drag to place', pad: 'A: move stack • hold A: move one' });
      f.text(`{c:ink.1}${hint}{/c}`, gx, by + 3 * P + 4, { font: 'small' });
    },
  };
}
