/**
 * Built-in tab 'bag' (Backpack): 36-slot inventory with the hotbar row marked, drag & drop / tap-tap moves, split
 * (right-click / long-press), sort, trash (confirm), drop, favourite lock; equipment slots (hat, boots, 2 charms);
 * a detail card for the selection (describeItem + Eat / Equip / Split / Lock), or a character card when nothing is
 * selected. Every change goes through an action.
 */
import type { MenuTab } from '@/core/apis';
import type { ItemStack, Rect } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import type { MenuCtx } from './ctx';
import { formatNumber, statLabel } from './describe';
import { lockPip } from './draw-util';
import { bounceSlot, captionFont, captionLine, inputHint, itemGrid, slotPitch, type GridDrop } from './item-grid';
import { mapLabel } from './hud-top';
import { GEAR_GHOST, GEAR_LABEL, GEAR_SLOTS, HOTBAR, gearKeysFor, readGear, type GearKey } from './state';

export function bagTab(c: MenuCtx): MenuTab {
  const game = c.game;
  let sel: number | null = null;
  let selGear: GearKey | null = null;
  let lifted = false;

  const inv = () => game.player.inventory;
  const gear = () => readGear(game, c.stores, game.player.id);
  const isLocked = (i: number) => c.locked().has(i);
  const gridOf = (i: number) => (i < HOTBAR ? 'hb' : 'bag');

  const moveTo = async (from: number, to: number): Promise<void> => {
    if (from === to) return;
    const ok = await c.run(c.actions.move({ from, to }));
    if (ok === false) return;
    bounceSlot(gridOf(to), to);
    c.sfx('item.drop', { volume: 0.35 });
  };

  const trash = async (slot: number): Promise<void> => {
    const st = inv().get(slot);
    if (!st) return;
    if (isLocked(slot)) { game.ui.toast('That slot is locked.', { kind: 'bad' }); c.sfx('ui.error'); return; }
    const def = c.find(st.id);
    if (def && (def.category === 'tool' || def.category === 'key')) { game.ui.toast("You can't throw that away.", { kind: 'bad' }); c.sfx('ui.error'); return; }
    const choice = await game.ui.ask(`Throw away ${st.qty > 1 ? `${st.qty} × ` : ''}{b}${c.name(st)}{/b}? It will be gone for good.`, ['Throw it away', 'Keep it']);
    if (choice !== 0) return;
    const done = await c.run(game.net.call('player.trash', { slot }));
    if (done !== false) { c.sfx('ui.trash', { volume: 0.5 }); if (sel === slot) sel = null; }
  };

  const drop = async (slot: number): Promise<void> => {
    if (isLocked(slot)) { game.ui.toast('That slot is locked.', { kind: 'bad' }); c.sfx('ui.error'); return; }
    await c.run(game.net.call('player.drop', { slot }));
  };

  const onDrop = (d: GridDrop, target: 'hb' | 'bag' | 'gear'): void => {
    const from = d.from;
    if (!from) return;
    if (from.grid === 'hb' || from.grid === 'bag') {
      if (target === 'gear') {
        const key = GEAR_SLOTS[d.index];
        void c.run(c.actions.equip({ slot: from.index, gear: key })).then((r) => { if (r) { bounceSlot('gear', d.index, 4); selGear = key; sel = null; } });
      } else { void moveTo(from.index, d.index); if (sel === from.index) sel = d.index; }
    } else if (from.grid === 'gear' && target !== 'gear') {
      void c.run(c.actions.unequip({ gear: GEAR_SLOTS[from.index], to: d.index })).then((r) => { if (r) bounceSlot(gridOf(d.index), d.index, 4); });
    }
    lifted = false;
  };

  const onSlotClick = (i: number): void => {
    const st = inv().get(i);
    if (lifted && sel !== null && sel !== i) {
      const from = sel;
      sel = i; lifted = false;
      void moveTo(from, i);
      return;
    }
    if (sel === i && !selGear) {
      if (st) { lifted = !lifted; c.sfx(lifted ? 'ui.tab' : 'ui.click', { volume: 0.4 }); if (lifted) bounceSlot(gridOf(i), i, 4); }
      return;
    }
    sel = i; selGear = null; lifted = false;
  };

  const onSlotAlt = (i: number): void => {
    const st = inv().get(i);
    if (!st) return;
    if (st.qty > 1) void c.run(c.actions.split({ slot: i })).then((r) => { if (r) { bounceSlot(gridOf(r.to), r.to, 4); c.sfx('ui.split'); } });
    else { sel = i; selGear = null; }
  };

  function grids(f: UiFrame, x: number, y: number, P: number): { w: number; bottom: number } {
    const items = inv();
    const tip = f.touch ? undefined : (s: ItemStack) => c.describe(s);
    const deco = (ff: UiFrame, r: Rect, i: number) => { if (isLocked(i)) lockPip(ff, c, r.x + r.w - 6, r.y + 2); };
    const common = { items, cols: 12, selected: selGear ? null : sel, marked: lifted ? sel : null, tip, decorate: deco };
    // hotbar row, marked with an amber rail and key hints
    f.draw.rect(x - 2, y - 2, 12 * P + 3, P + 3, c.color('amber.3', 0.16));
    const hb = itemGrid(f, { ...common, id: 'hb', x, y, start: 0, count: HOTBAR });
    f.draw.rect(x, y + P, 12 * P - 1, 1, c.color('amber.2', 0.8));
    const by = y + P + 4;
    const bag = itemGrid(f, { ...common, id: 'bag', x, y: by, start: HOTBAR, count: 24 });
    for (const g of [hb, bag]) {
      if (g.clicked >= 0) onSlotClick(g.clicked);
      if (g.altClicked >= 0) onSlotAlt(g.altClicked);
      if (g.drop) onDrop(g.drop, g === hb ? 'hb' : 'bag');
      if (g.dragStart >= 0) { sel = g.dragStart; selGear = null; lifted = false; }
    }
    return { w: 12 * P - 1, bottom: by + 2 * P };
  }

  function equipment(f: UiFrame, x: number, y: number, P: number, gridW: number): number {
    const worn = gear();
    const arr = GEAR_SLOTS.map((k) => worn[k] ?? null);
    f.text('{c:ink.1}Worn{/c}', x, y, { font: 'small' });
    const g = itemGrid(f, {
      id: 'gear', items: arr, x, y: y + 8, cols: 4, selected: selGear ? GEAR_SLOTS.indexOf(selGear) : null,
      ghost: (i) => GEAR_GHOST[GEAR_SLOTS[i]], tip: f.touch ? undefined : (s) => c.describe(s),
      filter: (_s, i) => {
        const d = f.drag;
        if (!d?.stack) return true;
        return gearKeysFor(c.find(d.stack.id)).includes(GEAR_SLOTS[i]) || d.from.startsWith('gear:');
      },
    });
    const hv = g.hovered >= 0 ? g.hovered : g.focused;
    if (hv >= 0 && !arr[hv] && !f.drag) f.tooltip(`{b}${GEAR_LABEL[GEAR_SLOTS[hv]]}{/b}\n{c:ink.1}Drag ${GEAR_SLOTS[hv] === 'hat' ? 'a hat' : GEAR_SLOTS[hv] === 'boots' ? 'boots' : 'a charm'} here to wear it{/c}`);
    if (g.clicked >= 0 && !(lifted && sel !== null)) { selGear = GEAR_SLOTS[g.clicked]; sel = null; lifted = false; }
    if (g.altClicked >= 0 && arr[g.altClicked]) void c.run(c.actions.unequip({ gear: GEAR_SLOTS[g.altClicked] }));
    if (g.drop) onDrop(g.drop, 'gear');
    if (lifted && sel !== null && g.clicked >= 0) {
      const key = GEAR_SLOTS[g.clicked];
      void c.run(c.actions.equip({ slot: sel, gear: key })).then((r) => { if (r) bounceSlot('gear', g.clicked, 4); });
      lifted = false;
    }
    // stat summary between the gear and the trash can
    const sx = x + 4 * P + 6;
    const def = game.player.stat('defense'), luck = game.player.stat('luck'), speed = game.player.stat('speed');
    const bits = [`Def ${def}`];
    if (luck) bits.push(`Luck ${luck > 0 ? '+' : ''}${luck}`);
    if (speed) bits.push(`Spd ${speed > 0 ? '+' : ''}${speed}`);
    f.text(`{c:ink.1}${bits.join(' • ')}{/c}`, sx, y + 8 + Math.floor((P - 1) / 2) - 3, { font: 'small' });
    // trash can (drop target + button for the selection)
    const S = P - 1;
    const tr = { x: x + gridW - S, y: y + 8, w: S, h: S };
    const t = f.slot('trash', tr, null, { ghost: 'ui.icon.trash', tip: false });
    if (t.hovered || t.focused) f.tooltip(sel !== null && inv().get(sel) ? `Throw away the selected ${c.name(inv().get(sel)!)}` : '{b}Trash{/b}\nDrop an item here to throw it away');
    if (t.dropped && f.drag) {
      const from = f.drag.from;
      const m = /^(hb|bag):(\d+)$/.exec(from);
      if (m) void trash(Number(m[2]));
    } else if (t.clicked && sel !== null) void trash(sel);
    f.sprite('ui.icon.trash', tr.x + Math.floor((S - 12) / 2), tr.y + Math.floor((S - 12) / 2), { alpha: 0.9 });
    return y + 8 + S;
  }

  function buttons(f: UiFrame, x: number, y: number, w: number): void {
    const h = f.touch ? 20 : 18;
    const st = sel !== null ? inv().get(sel) : null;
    const bw = Math.floor((w - 8) / 3);
    if (f.button('sort', { x, y, w: bw, h }, 'Sort', { icon: 'ui.icon.sort', tip: 'Sort the backpack (locked slots and the hotbar stay put)' })) {
      void c.run(c.actions.sort({})).then(() => { for (let i = HOTBAR; i < 36; i += 3) bounceSlot('bag', i, 2); c.sfx('ui.sort', { volume: 0.6 }); });
    }
    const dropDis = !st || sel === null || isLocked(sel) || c.find(st.id)?.category === 'key';
    if (f.button('drop', { x: x + bw + 4, y, w: bw, h }, 'Drop', { disabled: dropDis, tip: 'Drop the selected stack at your feet' }) && sel !== null) void drop(sel);
    const lk = sel !== null && isLocked(sel);
    if (f.button('lock', { x: x + 2 * (bw + 4), y, w: bw, h }, lk ? 'Unlock' : 'Lock', { icon: 'ui.icon.lock', disabled: sel === null, tip: 'Favourite: a locked slot is never sorted, dropped, trashed or stored' }) && sel !== null) {
      void c.run(c.actions.lock({ slot: sel })).then(() => bounceSlot(gridOf(sel ?? 0), sel ?? 0, 2));
    }
  }

  function detail(f: UiFrame, r: Rect): void {
    f.panel(r, 'paper');
    const st: ItemStack | null = selGear ? gear()[selGear] ?? null : sel !== null ? inv().get(sel) : null;
    if (!st) { character(f, r); return; }
    const def = c.find(st.id);
    const pad = 6;
    const big = f.touch ? 1 : 2;
    const iconSz = 16 * big;
    f.item(st, r.x + pad, r.y + pad, { scale: big, qty: false });
    const lines = c.describe(st).split('\n');
    const head = lines.slice(0, 2).join('\n');
    const body = lines.slice(2).join('\n');
    const tx = r.x + pad + iconSz + 5;
    f.text(head, tx, r.y + pad + (big === 2 ? 4 : 0), { wrap: r.x + r.w - pad - tx, color: 'ink.0' });
    const btnH = f.touch ? 20 : 18;
    const nButtons = 2;
    const textTop = r.y + pad + iconSz + 6;
    const textBottom = r.y + r.h - pad - nButtons * (btnH + 3);
    const wrap = r.w - pad * 2 - 4;
    const bodyH = f.measure(body, { wrap }).h + (st.qty > 1 ? 10 : 0);
    const off = f.scrollBegin('detail', { x: r.x + pad, y: textTop, w: r.w - pad * 2, h: Math.max(10, textBottom - textTop) }, bodyH);
    f.text(body, r.x + pad, textTop + off, { wrap, color: 'ink.0' });
    if (st.qty > 1) f.text(`{c:ink.1}In stack: ${formatNumber(st.qty)}{/c}`, r.x + pad, textTop + off + bodyH - 9, { font: 'small' });
    f.scrollEnd();
    // actions for the selection
    const bx = r.x + pad - 1, bw = r.w - pad * 2 + 2;
    let by = r.y + r.h - pad - nButtons * (btnH + 3) + 3;
    if (selGear) {
      if (f.button('unequip', { x: bx, y: by, w: bw, h: btnH }, 'Take off')) void c.run(c.actions.unequip({ gear: selGear })).then((res) => { if (res && res.to >= 0) { sel = res.to; selGear = null; bounceSlot(gridOf(res.to), res.to, 4); } });
      return;
    }
    const slot = sel ?? 0;
    if (def?.edible) {
      if (f.button('eat', { x: bx, y: by, w: bw, h: btnH }, def.edible.drink ? 'Drink' : 'Eat', { icon: 'ui.icon.energy' })) {
        void c.run(c.actions.eat({ slot })).then((res) => { if (res) { c.sfx('ui.confirm', { volume: 0.5 }); bounceSlot(gridOf(slot), slot, 3); } });
      }
    } else if (def?.gear) {
      if (f.button('equip', { x: bx, y: by, w: bw, h: btnH }, 'Wear', { icon: 'ui.icon.check' })) {
        void c.run(c.actions.equip({ slot })).then((res) => { if (res) { selGear = res.gear; sel = null; bounceSlot('gear', GEAR_SLOTS.indexOf(res.gear), 4); } });
      }
    } else if (slot >= HOTBAR || slot !== game.player.hotbar) {
      if (slot < HOTBAR) { if (f.button('hold', { x: bx, y: by, w: bw, h: btnH }, 'Hold')) void c.run(game.net.call('player.hotbar', { slot })); }
      else if (f.button('lift', { x: bx, y: by, w: bw, h: btnH }, lifted ? 'Cancel move' : 'Move…', { tip: 'Pick it up, then tap where it should go' })) lifted = !lifted;
    }
    by += btnH + 3;
    const half = Math.floor((bw - 3) / 2);
    if (f.button('split', { x: bx, y: by, w: half, h: btnH }, 'Split', { disabled: st.qty < 2, tip: 'Split the stack in half' })) onSlotAlt(slot);
    const lk = isLocked(slot);
    if (f.button('lock2', { x: bx + half + 3, y: by, w: bw - half - 3, h: btnH }, lk ? 'Unlock' : 'Lock')) void c.run(c.actions.lock({ slot }));
  }

  function character(f: UiFrame, r: Rect): void {
    const p = game.player;
    const sprite = ['char.player', 'ref.char.player'].find((s) => game.sprites?.has(s));
    const big = f.touch ? 1 : 2;
    if (sprite) f.draw.sprite(sprite, r.x + 8, r.y + 8, { frame: 0, scale: big, topLeft: true });
    const tx = r.x + 8 + 24 * big + 6;
    f.text(p.name, tx, r.y + 6, { font: 'title', color: 'ink.0' });
    let farm = '';
    try { farm = game.state.shared<{ farm?: string }>('session', () => ({})).value.farm ?? ''; } catch { farm = ''; }
    f.text(farm || mapLabel(game, p.mapId), tx, r.y + 24, { color: 'ink.1', wrap: r.x + r.w - tx - 4 });
    let y = r.y + 40;
    f.text(`{i:ui.icon.coin} ${formatNumber(game.wallet?.money ?? 0)}`, tx, y, { color: 'ink.0' }); y += 12;
    f.text(`{i:ui.icon.energy} ${Math.round(p.energy)} / ${Math.round(p.maxEnergy)}`, tx, y, { color: 'ink.0' }); y += 12;
    f.text(`{i:ui.icon.health} ${Math.round(p.health)} / ${Math.round(p.maxHealth)}`, tx, y, { color: 'ink.0' }); y += 14;
    y = Math.max(y, r.y + 8 + 32 * big + 6);
    const worn = gear();
    const stats = new Map<string, number>();
    for (const k of GEAR_SLOTS) {
      const g = worn[k] ? c.find(worn[k]!.id)?.gear : undefined;
      if (!g) continue;
      if (g.defense) stats.set('defense', (stats.get('defense') ?? 0) + g.defense);
      for (const [s, v] of Object.entries(g.stats ?? {})) stats.set(s, (stats.get(s) ?? 0) + v);
    }
    const text = stats.size
      ? [...stats].map(([s, v]) => `${statLabel(s)} ${v >= 0 ? '+' : ''}${s === 'crit' ? `${Math.round(v * 100)}%` : v}`).join('\n')
      : 'Nothing worn yet.';
    f.text(`{c:ink.1}From gear{/c}\n${text}`, r.x + 8, y, { color: 'ink.0', wrap: r.w - 16 });
    f.text(`{c:ink.1}${inputHint(c.game, f, { kbm: 'Click an item for details.', touch: 'Tap an item for details.', pad: 'Move onto an item for details.' })}{/c}`, r.x + 8, r.y + r.h - 14, { font: 'small', wrap: r.w - 16 });
  }

  return {
    id: 'bag', title: 'Backpack', icon: 'ui.icon.bag', order: 0,
    onOpen() { lifted = false; },
    draw(f, area) {
      const P = slotPitch(f);
      const x = area.x, y = area.y + 2;
      if (lifted && (sel === null || !inv().get(sel))) lifted = false;
      const g = grids(f, x, y, P);
      // keys/pad: the first arrow press lands on the held slot of the grid, not the tab strip (F-17)
      f.focus(sel !== null && sel >= HOTBAR ? `bag:${sel}` : `hb:${Math.max(0, sel ?? 0)}`);
      const eqBottom = equipment(f, x, g.bottom + 4, P, g.w);
      buttons(f, x, eqBottom + 6, g.w);
      const hint = inputHint(c.game, f, { kbm: 'Drag or click twice to move • right-click splits', touch: 'Tap twice to pick up • hold to split • drag to move', pad: 'A twice to move • hold A to split' });
      const hy = eqBottom + 6 + (f.touch ? 20 : 18) + 5;
      const cf = captionFont(c.game, f);
      if (hy + captionLine(cf) <= area.y + area.h) f.text(`{c:ink.1}${lifted ? inputHint(c.game, f, { kbm: 'Now click where it should go.', touch: 'Now tap where it should go.', pad: 'Now press A where it should go.' }) : hint}{/c}`, x, hy, { font: cf, wrap: g.w });
      const cx = x + g.w + 8;
      detail(f, { x: cx, y: area.y, w: area.x + area.w - cx, h: area.h });
    },
  };
}
