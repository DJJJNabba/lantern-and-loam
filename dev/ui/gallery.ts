/**
 * The UI gallery screen (every widget), a mock inventory with drag & drop, a scrolling shop list, dialogue / toast /
 * prompt demos, and a mock HUD (clock, energy, hotbar) that respects `ui.touchLayout`. Dev only.
 */
import type { Game } from '@/core/game';
import type { ItemStack, Quality, Rect } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import { gridCell } from '@/engine/ui';

type Frame = UiFrame & { drag?: { from: string; stack: ItemStack | null } | null; closeButton?(r?: Rect): boolean };

const FALLBACK_ITEMS = ['turnip', 'tea_leaf', 'copper_ore', 'clay_jar', 'mulberry', 'plum', 'honey', 'persimmon', 'iron_bar', 'geode', 'feed', 'milk_pail'];

export function installGallery(game: Game, params: Record<string, string>): void {
  const ui = game.ui;
  // ---- item pool: real items that have icons first
  const ids: string[] = [];
  try {
    for (const d of game.content.items.all()) if (game.sprites?.has(d.sprite ?? `item.${d.id}`)) ids.push(d.id);
  } catch { /* no content */ }
  for (const f of FALLBACK_ITEMS) if (ids.length < 12 && !ids.includes(f)) ids.push(f);
  const pick = (i: number) => ids[i % ids.length];
  const portrait = (() => { try { for (const k of game.sprites.atlas.sprites.keys()) if (k.startsWith('portrait.')) return k; } catch { /* none */ } return 'portrait.mira'; })();

  // ---- state (dev page: plain module state is fine here)
  const st = {
    tab: Math.max(0, Math.min(3, Number(params.tab ?? 0) || 0)),
    music: 0.7, sound: 0.45, autosort: true, rumble: false, farm: 'Willowmere',
    bag: Array.from({ length: 36 }, (_, i): ItemStack | null => (i < 17 && i % 5 !== 4 ? { id: pick(i), qty: (i * 7) % 23 + 1, quality: (i % 4) as Quality } : null)),
    chest: Array.from({ length: 12 }, (_, i): ItemStack | null => (i % 3 === 0 ? { id: pick(i + 5), qty: 5 + i } : null)),
    held: null as { list: 'bag' | 'chest'; i: number } | null,
    hotbar: 0, money: 1240, shopSel: 0, prompt: false, last: '',
  };
  const lists = { bag: st.bag, chest: st.chest };
  const shop = Array.from({ length: 20 }, (_, i) => ({ id: pick(i), price: 15 + ((i * 37) % 180) }));

  const nameOf = (id: string) => game.content.items.find(id)?.name ?? id.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

  function moveStack(from: { list: 'bag' | 'chest'; i: number }, to: { list: 'bag' | 'chest'; i: number }): void {
    const a = lists[from.list], b = lists[to.list];
    const sa = a[from.i], sb = b[to.i];
    if (sa && sb && sa.id === sb.id && (sa.quality ?? 0) === (sb.quality ?? 0)) { b[to.i] = { ...sb, qty: sb.qty + sa.qty }; a[from.i] = null; }
    else { a[from.i] = sb; b[to.i] = sa; }
  }
  const parse = (id: string): { list: 'bag' | 'chest'; i: number } | null => {
    const m = /^(bag|chest)(\d+)$/.exec(id);
    return m ? { list: m[1] as 'bag' | 'chest', i: Number(m[2]) } : null;
  };

  function slotGrid(f: Frame, list: 'bag' | 'chest', x: number, y: number, cols: number, pitch: number): void {
    const arr = lists[list];
    const r = { x: 0, y: 0, w: 0, h: 0 };
    for (let i = 0; i < arr.length; i++) {
      gridCell(x, y, i, cols, pitch - 1, pitch - 1, 1, r);
      const id = `${list}${i}`;
      const sel = st.held?.list === list && st.held.i === i;
      const res = f.slot(id, r, arr[i], { selected: sel, ghost: list === 'bag' && i < 12 && !arr[i] ? undefined : undefined });
      if (res.dropped && f.drag) { const from = parse(f.drag.from); if (from) moveStack(from, { list, i }); st.held = null; }
      else if (res.altClicked && arr[i] && arr[i]!.qty > 1) {
        const s = arr[i]!; const half = Math.floor(s.qty / 2);
        const empty = arr.findIndex((v) => !v);
        if (empty >= 0) { arr[i] = { ...s, qty: s.qty - half }; arr[empty] = { ...s, qty: half }; ui.toast(`Split ${half} ${nameOf(s.id)}`, { icon: s.id, kind: 'item' }); }
      } else if (res.clicked) {
        if (!st.held) { if (arr[i]) st.held = { list, i }; }
        else { if (st.held.list !== list || st.held.i !== i) moveStack(st.held, { list, i }); st.held = null; }
      }
    }
  }

  function header(f: Frame, r: Rect, title: string): void {
    f.text(title, r.x + 10, r.y + 6, { font: 'title', color: 'wood.0' });
    if (f.closeButton) f.closeButton({ x: r.x + r.w - 20, y: r.y + 7, w: 13, h: 13 });
  }

  function label(f: Frame, text: string, x: number, y: number): void { f.text(text, x, y, { font: 'small', color: 'wood.1' }); }

  // ------------------------------------------------------------------ tab: widgets
  function widgetsTab(f: Frame, c: Rect): void {
    const half = Math.floor((c.w - 12) / 2);
    const lx = c.x + 6, rx = c.x + 6 + half + 6;
    let y = c.y + 5;
    const bh = f.touch ? 20 : 17;
    label(f, 'BUTTONS', lx, y); y += 9;
    if (f.button('plant', { x: lx, y, w: 52, h: bh }, 'Plant', { tip: 'A plain button' })) ui.toast('Planted!', { kind: 'good' });
    if (f.button('forage', { x: lx + 56, y, w: 66, h: bh }, 'Forage', { icon: 'ui.icon.leaf', tip: 'Button with an icon' })) ui.toast('Foraging...', { icon: 'ui.icon.leaf' });
    f.button('locked', { x: lx + 126, y, w: Math.max(40, half - 126), h: bh }, 'Locked', { disabled: true, tip: 'Disabled buttons still explain themselves' });
    y += bh + 6;
    label(f, 'TOGGLES', lx, y); y += 9;
    st.autosort = f.checkbox('autosort', { x: lx, y, w: 80, h: 14 }, 'Auto-sort', st.autosort);
    st.rumble = f.checkbox('rumble', { x: lx + 86, y, w: 70, h: 14 }, 'Rumble', st.rumble);
    y += 19;
    label(f, 'SLIDERS', lx, y); y += 9;
    f.text('Music', lx, y + 2, { color: 'ink.0' });
    st.music = f.slider('music', { x: lx + 38, y, w: half - 66, h: 14 }, st.music, 0, 1, 0.05);
    f.text(`${Math.round(st.music * 100)}%`, lx + half - 4, y + 2, { color: 'wood.1', align: 'right' });
    y += 17;
    f.text('Sound', lx, y + 2, { color: 'ink.0' });
    st.sound = f.slider('sound', { x: lx + 38, y, w: half - 66, h: 14 }, st.sound, 0, 1, 0.05);
    f.text(`${Math.round(st.sound * 100)}%`, lx + half - 4, y + 2, { color: 'wood.1', align: 'right' });
    y += 19;
    label(f, 'TEXT INPUT', lx, y); y += 9;
    st.farm = f.textInput('farm', { x: lx, y, w: half - 4, h: f.touch ? 20 : 16 }, st.farm, { placeholder: 'Name your farm', max: 18 });

    // right column
    y = c.y + 5;
    label(f, 'PANELS', rx, y); y += 9;
    const styles = ['panel', 'paper', 'wood', 'dark', 'tooltip'];
    const pw = Math.floor((half - 4 * 4) / 5);
    styles.forEach((s, i) => {
      f.panel({ x: rx + i * (pw + 4), y, w: pw, h: 22 }, s);
      f.text(s, rx + i * (pw + 4) + Math.floor(pw / 2), y + 24, { font: 'small', color: 'wood.1', align: 'center' });
    });
    y += 34;
    label(f, 'BARS', rx, y); y += 9;
    const t = f.age;
    f.bar({ x: rx, y, w: half - 40, h: 7 }, f.anim('e', 0.55 + 0.35 * Math.sin(t * 0.8), 6), 'energy');
    f.text('{i:ui.icon.energy}', rx + half - 36, y - 3, {});
    f.bar({ x: rx, y: y + 10, w: half - 40, h: 7 }, 0.42, 'health');
    f.text('{i:ui.icon.health}', rx + half - 36, y + 7, {});
    y += 22;
    label(f, 'TEXT', rx, y); y += 9;
    f.text('Plain {b}bold{/b} {c:vermilion.2}red{/c} {c:leaf.2}green{/c} {c:amber.1}amber{/c}, wraps nicely across lines, {i:ui.icon.coin} 120.', rx, y, { wrap: half - 4, color: 'ink.0' });
    y += 24;
    f.panel({ x: rx, y, w: half - 4, h: 18 }, 'dark');
    f.text('Over the world', rx + 6, y + 4, { color: 'paper.4', shadow: true });
    f.text('Outline', rx + half - 10, y + 4, { color: 'amber.3', outline: true, align: 'right' });
    y += 22;
    label(f, 'ITEMS', rx, y); y += 8;
    for (let i = 0; i < 5; i++) f.item({ id: pick(i), qty: [1, 5, 24, 999, 3][i], quality: (i % 4) as Quality }, rx + i * 22, y);
  }

  // ------------------------------------------------------------------ tab: inventory
  function inventoryTab(f: Frame, c: Rect): void {
    const pitch = f.touch ? 20 : 19;
    const gx = c.x + 8, gy = c.y + 14;
    label(f, 'BACKPACK', gx, c.y + 5);
    slotGrid(f, 'bag', gx, gy, 12, pitch);
    const cx = gx + 12 * pitch + 10;
    if (cx + 3 * pitch <= c.x + c.w) {
      label(f, 'CHEST', cx, c.y + 5);
      slotGrid(f, 'chest', cx, gy, Math.min(4, Math.floor((c.x + c.w - cx - 4) / pitch)), pitch);
    }
    const hy = gy + 3 * pitch + 6;
    f.text(f.touch
      ? 'Drag to move. Tap one slot then another to swap. Long-press to split a stack and read its tag.'
      : 'Drag to move, or click one slot then another. Right-click splits a stack. Arrows + E work too.', gx, hy, { wrap: c.w - 20, color: 'wood.1' });
    const sel = st.held ? lists[st.held.list][st.held.i] : null;
    if (sel) f.text(`Holding: {b}${nameOf(sel.id)}{/b} ×${sel.qty}`, gx, hy + 22, { color: 'vermilion.1' });
  }

  // ------------------------------------------------------------------ tab: shop
  function shopTab(f: Frame, c: Rect): void {
    const rowH = f.touch ? 22 : 20;
    const lw = Math.min(250, c.w - 130);
    const list = { x: c.x + 4, y: c.y + 4, w: lw, h: c.h - 8 };
    f.panel(list, 'inset');
    const inner = { x: list.x + 1, y: list.y + 1, w: list.w - 2, h: list.h - 2 };
    const off = f.scrollBegin('shop', inner, shop.length * rowH + 2);
    for (let i = 0; i < shop.length; i++) {
      const it = shop[i];
      const y = inner.y + 1 + off + i * rowH;
      if (y + rowH < inner.y || y > inner.y + inner.h) continue;
      const row = { x: inner.x + 1, y, w: inner.w - 8, h: rowH - 1 };
      const h = f.hit(`row${i}`, row);
      if (h.clicked) st.shopSel = i;
      if (st.shopSel === i) f.panel(row, 'choice.selected');
      else if (h.hovered || h.focused) f.panel(row, 'choice.selected');
      f.item({ id: it.id, qty: 1 }, row.x + 3, row.y + Math.floor((rowH - 17) / 2));
      f.text(nameOf(it.id), row.x + 23, row.y + Math.floor((rowH - 10) / 2) + 1, { color: 'ink.0' });
      f.text(`${it.price}g`, row.x + row.w - 4, row.y + Math.floor((rowH - 10) / 2) + 1, { color: 'wood.1', align: 'right' });
    }
    f.scrollEnd();
    // detail
    const dx = list.x + list.w + 6, dw = c.x + c.w - dx - 4;
    const it = shop[st.shopSel];
    f.panel({ x: dx, y: c.y + 4, w: dw, h: c.h - 8 }, 'paper');
    f.item({ id: it.id, qty: 1 }, dx + 6, c.y + 10, { scale: 2 });
    f.text(`{b}${nameOf(it.id)}{/b}`, dx + 44, c.y + 12, { wrap: dw - 50, color: 'ink.0' });
    f.text(game.content.items.find(it.id)?.description ?? 'A fine thing from the valley.', dx + 6, c.y + 46, { wrap: dw - 12, color: 'wood.1' });
    f.text(`Purse: {c:amber.1}${st.money}g{/c}`, dx + 6, c.y + c.h - 44, { color: 'ink.0' });
    const can = st.money >= it.price;
    if (f.button('buy', { x: dx + 6, y: c.y + c.h - 30, w: dw - 12, h: f.touch ? 20 : 18 }, `Buy  ${it.price}g`, { disabled: !can, tip: can ? undefined : 'Not enough chimes' })) {
      st.money -= it.price;
      ui.toast(`Bought ${nameOf(it.id)}`, { icon: it.id, kind: 'item' });
    }
  }

  // ------------------------------------------------------------------ tab: dialogue
  function dialogueTab(f: Frame, c: Rect): void {
    const bw = Math.min(130, Math.floor((c.w - 24) / 2)), bh = f.touch ? 20 : 18;
    let y = c.y + 8;
    const x0 = c.x + 8, x1 = c.x + 16 + bw;
    if (f.button('say', { x: x0, y, w: bw, h: bh }, 'Say (portrait)')) {
      void ui.say({ speaker: 'Mira', portrait, voice: 'ui.voice', text: [
        'Morning, {player}! The mist came down off the ridge early today... {e:happy}perfect weather for tea.',
        'If you head to the lower terraces, mind the stepping stones. {e:surprised}They wobble! This page is long on purpose, so it spills over into a second box of text for you to tap through.',
        'So, what will it be?',
      ], choices: ['Green tea, please', 'Something stronger', 'Just passing by'] }).then((n) => ui.toast(n >= 0 ? `Chose option ${n + 1}` : 'Walked away', { kind: n >= 0 ? 'good' : 'info' }));
    }
    if (f.button('ask', { x: x1, y, w: bw, h: bh }, 'Ask a question')) {
      void ui.ask('Sleep for the night? The lanterns of {farm} will keep watch.', ['Sleep', 'Not yet']).then((n) => ui.toast(n === 0 ? 'Good night' : 'Stayed up', { icon: n === 0 ? 'ui.icon.moon' : 'ui.icon.sun' }));
    }
    y += bh + 6;
    if (f.button('toasts', { x: x0, y, w: bw, h: bh }, 'Toasts')) {
      ui.toast('Found a turnip', { icon: pick(0), kind: 'item' });
      ui.toast('Found a turnip', { icon: pick(0), kind: 'item' });
      ui.toast('Quest updated: The Lost Lantern', { icon: 'ui.icon.quest', kind: 'info' });
      ui.toast('Game saved', { icon: 'ui.icon.save', kind: 'good' });
      ui.toast('Too tired to swing', { icon: 'ui.icon.energy', kind: 'bad' });
    }
    if (f.button('nested', { x: x1, y, w: bw, h: bh }, 'Nested screen')) {
      void ui.open<boolean>('ui-confirm', 'Sell 5 turnips for 60g?').then((ok) => ui.toast(ok ? 'Sold!' : 'Kept them', { kind: ok ? 'good' : 'info' }));
    }
    y += bh + 6;
    if (f.button('prompt', { x: x0, y, w: bw, h: bh }, st.prompt ? 'Hide prompt' : 'Show prompt')) {
      st.prompt = !st.prompt;
      if (!st.prompt) ui.prompt(null);
      if (st.prompt) ui.close('ui-gallery');
    }
    y += bh + 8;
    f.text('Dialogue: tap or press E / A / Space to finish the line, again to continue. Arrows + E or a tap pick a choice; Esc backs out. "Show prompt" closes the gallery to show the world bubble.', x0, y, { wrap: c.w - 20, color: 'wood.1' });
  }

  // ------------------------------------------------------------------ screens
  ui.register({
    id: 'ui-gallery',
    pause: true,
    draw(f: Frame) {
      const s = f.safe;
      const W = Math.min(s.w - 8, 464), H = Math.min(s.h - 8, 252);
      const r = { x: s.x + Math.floor((s.w - W) / 2), y: s.y + Math.floor((s.h - H) / 2), w: W, h: H };
      f.panel(r, 'panel');
      header(f, r, 'UI Gallery');
      const tabs = ['Widgets', 'Inventory', 'Shop', 'Dialogue'];
      const tr = { x: r.x + 96, y: r.y + 8, w: r.w - 96 - 28, h: 16 };
      st.tab = f.tabs('tabs', tr, tabs, st.tab);
      const c = { x: r.x + 8, y: r.y + 26, w: r.w - 16, h: r.h - 34 };
      f.panel(c, 'paper');
      if (st.tab === 0) widgetsTab(f, c);
      else if (st.tab === 1) inventoryTab(f, c);
      else if (st.tab === 2) shopTab(f, c);
      else dialogueTab(f, c);
    },
  });

  ui.register({
    id: 'ui-confirm',
    draw(f: Frame) {
      const w = 180, h = 70;
      const r = { x: f.safe.x + Math.floor((f.safe.w - w) / 2), y: f.safe.y + Math.floor((f.safe.h - h) / 2), w, h };
      f.panel(r, 'panel');
      f.text(confirmText, r.x + w / 2, r.y + 14, { align: 'center', color: 'ink.0' });
      const bh = f.touch ? 20 : 18;
      f.focus('yes');
      if (f.button('yes', { x: r.x + 14, y: r.y + h - bh - 12, w: 70, h: bh }, 'Sell')) f.close(true);
      if (f.button('no', { x: r.x + w - 84, y: r.y + h - bh - 12, w: 70, h: bh }, 'Keep')) f.close(false);
    },
    onOpen(text: unknown) { confirmText = typeof text === 'string' ? text : 'Are you sure?'; },
  });
  let confirmText = '';

  // ------------------------------------------------------------------ mock HUD
  ui.hud.add({
    id: 'clock', order: 10,
    draw(f) {
      const w = 74, x = f.w - w - 4, y = 4;
      f.panel({ x, y, w, h: 30 }, 'wood');
      f.text('Spring 3  Wed', x + w / 2, y + 5, { font: 'small', color: 'paper.4', align: 'center', shadow: 'wood.0' });
      f.text(game.clock?.format?.() ?? '9:40 am', x + w / 2, y + 15, { color: 'paper.4', align: 'center', shadow: true });
      f.bar({ x: x + 4, y: y + 34, w: w - 8, h: 6 }, 0.72, 'energy');
    },
  });
  ui.hud.add({
    id: 'hotbar', order: 20,
    draw(f) {
      const pitch = 20, n = 12;
      const w = n * pitch + 6;
      const x = Math.round(f.w / 2 - w / 2), y = f.h - pitch - 7;
      f.panel({ x, y, w, h: pitch + 5 }, 'wood');
      for (let i = 0; i < n; i++) {
        const res = f.slot(`hb${i}`, { x: x + 3 + i * pitch, y: y + 3, w: pitch - 1, h: pitch - 1 }, st.bag[i], { selected: i === st.hotbar });
        if (res.clicked) st.hotbar = i;
      }
      const pk = game.input.hotbarPick();
      if (pk >= 0) st.hotbar = pk;
    },
  });
  ui.hud.add({
    id: 'reopen', order: 30,
    draw(f) {
      if (ui.isOpen('ui-gallery')) return;
      if (f.button('open', { x: 4, y: 4, w: 64, h: f.touch ? 20 : 18 }, 'Gallery', { icon: 'ui.icon.bag' })) { ui.prompt(null); st.prompt = false; void ui.open('ui-gallery'); }
      if (st.prompt) ui.prompt('Talk', 0, -8);
    },
  });

  if (params.open !== '0') void ui.open('ui-gallery');
  if (params.dlg === '1') {
    void ui.say({ speaker: 'Mira', portrait, text: ['Morning, {player}! The mist came down off the ridge early today... {e:happy}perfect weather for tea.'], choices: ['Green tea, please', 'Something stronger'] });
  }
}
