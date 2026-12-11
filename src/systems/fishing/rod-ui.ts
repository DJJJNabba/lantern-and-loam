/**
 * Rod gear: authority attach/detach of bait and tackle (actions `fishing.attach` / `fishing.detach`) and the small
 * `fishing.rod` screen (opened by pressing interact with a rod in hand on empty ground). Touch-friendly: big slots,
 * tap to attach, tap the button to take off. Fits the 400×216 safe box.
 */
import type { Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import type { ItemStack, Json } from '@/core/types';
import { ActionError } from '@/core/net';
import { isBait, isRod, isTackle, readGear, rodSlotOf, rodSlots, TACKLE_USES, withGear } from './gear';
import { inputHint } from '@/systems/menu/item-grid';

export interface GearActions {
  attach(a: { from: number }): Promise<{ ok: boolean }>;
  detach(a: { what: 'bait' | 'tackle'; index?: number }): Promise<{ ok: boolean }>;
}

/** (authority) Put the stack at `from` onto the player's rod. Returns false (with a notice) if it cannot. */
export function attachFrom(game: Game, p: IPlayer, from: number): boolean {
  const items = game.content.items;
  const rodIdx = rodSlotOf(p, items);
  if (rodIdx < 0) { p.notify('You need a fishing rod for that.', { kind: 'info' }); return false; }
  const src = p.inventory.get(from);
  const def = items.find(src?.id);
  if (!src || !def) return false;
  const rod = p.inventory.get(rodIdx)!;
  const rodDef = items.find(rod.id);
  const gear = readGear(rod);
  if (isBait(def)) {
    let back: ItemStack | null = null;
    if (gear.bait && gear.bait.id === src.id) gear.bait = { id: src.id, qty: gear.bait.qty + src.qty };
    else { if (gear.bait) back = { id: gear.bait.id, qty: gear.bait.qty }; gear.bait = { id: src.id, qty: src.qty }; }
    p.inventory.set(from, back);
    p.inventory.set(rodIdx, withGear(rod, gear));
    p.notify(`${def.name} on the hook.`, { kind: 'good', icon: src.id });
    return true;
  }
  if (isTackle(def)) {
    const slots = rodSlots(rodDef);
    if (slots <= 0) { p.notify('This rod has nowhere to tie tackle. A copper rod or better does.', { kind: 'info' }); return false; }
    const uses = typeof src.meta?.uses === 'number' ? src.meta.uses : TACKLE_USES;
    let back: ItemStack | null = null;
    if (gear.tackle.length >= slots) {
      const old = gear.tackle.shift()!;
      back = { id: old.id, qty: 1, ...(old.uses < TACKLE_USES ? { meta: { uses: old.uses } as Record<string, Json> } : {}) };
    }
    gear.tackle.push({ id: src.id, uses });
    p.inventory.set(from, src.qty > 1 ? { ...src, qty: src.qty - 1 } : back);
    if (src.qty > 1 && back) p.give(back.id, 1, back.meta ? { meta: back.meta } : {});
    p.inventory.set(rodIdx, withGear(rod, gear));
    p.notify(`${def.name} tied on.`, { kind: 'good', icon: src.id });
    return true;
  }
  return false;
}

export function installGear(game: Game): GearActions {
  const attach = game.net.action<{ from: number }, { ok: boolean }>('fishing.attach', (ctx, a) => {
    const from = Math.floor(Number(a?.from));
    if (!Number.isFinite(from) || from < 0 || from >= ctx.player.inventory.size) throw new ActionError('Bad slot.', 'bad_args');
    return { ok: attachFrom(game, ctx.player, from) };
  });
  const detach = game.net.action<{ what: 'bait' | 'tackle'; index?: number }, { ok: boolean }>('fishing.detach', (ctx, a) => {
    const p = ctx.player;
    const rodIdx = rodSlotOf(p, game.content.items);
    if (rodIdx < 0) return { ok: false };
    const rod = p.inventory.get(rodIdx)!;
    const gear = readGear(rod);
    if (a?.what === 'bait' && gear.bait) {
      const b = gear.bait; gear.bait = null;
      p.inventory.set(rodIdx, withGear(rod, gear));
      p.give(b.id, b.qty, { source: 'fishing.detach' });
      return { ok: true };
    }
    if (a?.what === 'tackle') {
      const i = Math.floor(Number(a.index ?? 0));
      const t = gear.tackle[i];
      if (!t) return { ok: false };
      gear.tackle.splice(i, 1);
      p.inventory.set(rodIdx, withGear(rod, gear));
      p.give(t.id, 1, { source: 'fishing.detach', ...(t.uses < TACKLE_USES ? { meta: { uses: t.uses } } : {}) });
      return { ok: true };
    }
    return { ok: false };
  });
  return { attach, detach };
}

/** The `fishing.rod` screen. */
export function registerRodScreen(game: Game, acts: GearActions): void {
  const ui = (game as Partial<Game>).ui;
  if (!ui) return;
  ui.register({
    id: 'fishing.rod',
    draw(f) {
      const p = game.player;
      const items = game.content.items;
      const s = f.safe;
      const W = Math.min(300, s.w - 20), H = Math.min(176, s.h - 16);
      const r = { x: Math.round(s.x + (s.w - W) / 2), y: Math.round(s.y + (s.h - H) / 2), w: W, h: H };
      f.panel(r, 'panel');
      f.closeButton?.({ x: r.x + r.w - 20, y: r.y + 4, w: 16, h: 16 });
      const rodIdx = rodSlotOf(p, items);
      const rod = rodIdx >= 0 ? p.inventory.get(rodIdx) : null;
      const rodDef = items.find(rod?.id);
      if (!rod || !isRod(rodDef)) { f.text('No rod in your pack.', r.x + 12, r.y + 12); return; }
      f.item(rod, r.x + 10, r.y + 8);
      f.text(`{b}${rodDef!.name}{/b}`, r.x + 32, r.y + 12, { color: 'ink.1' });
      const gear = readGear(rod);
      const pitch = f.touch ? 24 : 22;
      // bait slot
      f.text('Bait', r.x + 12, r.y + 36, { font: 'small', color: 'ink.1' });
      const baitStack: ItemStack | null = gear.bait ? { id: gear.bait.id, qty: gear.bait.qty } : null;
      const bs = f.slot('bait', { x: r.x + 12, y: r.y + 46, w: pitch, h: pitch }, baitStack, { tip: true });
      if (bs.clicked && gear.bait) void acts.detach({ what: 'bait' }).catch(() => {});
      // tackle slots
      const slots = rodSlots(rodDef);
      f.text(slots ? 'Tackle' : 'Tackle (copper rod or better)', r.x + 60, r.y + 36, { font: 'small', color: 'ink.1' });
      for (let i = 0; i < Math.max(1, slots); i++) {
        const t = gear.tackle[i];
        const st: ItemStack | null = t ? { id: t.id, qty: 1 } : null;
        const res = f.slot(`tk${i}`, { x: r.x + 60 + i * (pitch + 4), y: r.y + 46, w: pitch, h: pitch }, st, { tip: true, disabled: !slots });
        if (res.clicked && t) void acts.detach({ what: 'tackle', index: i }).catch(() => {});
        if (t) f.text(`${Math.ceil(t.uses)}`, r.x + 60 + i * (pitch + 4) + pitch - 2, r.y + 46 + pitch + 1, { font: 'small', color: 'ink.1', align: 'right' });
      }
      f.text(`{c:ink.2}${inputHint(game, f, { kbm: 'Click a slot to take it off. Click bait or tackle below to put it on.', touch: 'Tap a slot to take it off. Tap bait or tackle below to put it on.', pad: 'A on a slot takes it off. A on bait or tackle below puts it on.' })}{/c}`, r.x + 12, r.y + 80, { font: 'small', wrap: W - 24 });
      // pack: bait + tackle
      const list: { slot: number; stack: ItemStack }[] = [];
      for (let i = 0; i < p.inventory.size; i++) {
        const st = p.inventory.get(i);
        const d = items.find(st?.id);
        if (st && (isBait(d) || isTackle(d))) list.push({ slot: i, stack: st });
      }
      const cols = Math.floor((W - 24) / (pitch + 2));
      list.slice(0, cols * 2).forEach((it, i) => {
        const x = r.x + 12 + (i % cols) * (pitch + 2), y = r.y + 104 + Math.floor(i / cols) * (pitch + 2);
        const res = f.slot(`pk${it.slot}`, { x, y, w: pitch, h: pitch }, it.stack, { tip: true });
        if (res.clicked) void acts.attach({ from: it.slot }).catch(() => {});
      });
      if (!list.length) f.text('{c:ink.2}No bait or tackle in your pack.{/c}', r.x + 12, r.y + 110, { font: 'small' });
    },
  });
}
