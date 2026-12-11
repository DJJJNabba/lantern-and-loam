/** Built-in service tabs: forge tool upgrades, stone-egg cracking, and the inn/teahouse hooks. */
import type { ItemStack } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import { fmtMoney } from './pricing';
import { noticeTab, type ServiceRegistry, type ShopScreenCtx, type ShopServiceTab } from './services';
import { GEODE_COST, isGeode, type ForgeJob } from './upgrades';

function daysText(n: number): string { return n <= 0 ? 'ready now' : n === 1 ? 'ready tomorrow morning' : `ready in ${n} days`; }

function bagSlots(ctx: ShopScreenCtx, pred: (s: ItemStack) => boolean): number[] {
  const inv = ctx.game.player.inventory;
  const out: number[] = [];
  for (let i = 0; i < inv.size; i++) { const s = inv.get(i); if (s && pred(s)) out.push(i); }
  return out;
}

// ------------------------------------------------------------------------------------------------ upgrades

export const upgradeTab: ShopServiceTab = {
  id: 'upgrade', label: 'Tools', order: 10,
  draw(f, ctx) {
    const { game, core, layout: L, state } = ctx;
    const job = core.pstore.local.value.forge as ForgeJob | null;
    const list = L.list;
    const today = game.clock.dayIndex;
    let y = list.y;
    if (job) {
      const to = core.item(job.to);
      const left = job.ready - today;
      f.panel({ x: list.x, y, w: list.w - 8, h: 42 }, left <= 0 ? 'choice.selected' : 'paper');
      f.item({ id: job.to, qty: 1 }, list.x + 6, y + 13, { qty: false, alpha: left <= 0 ? 1 : 0.6 });
      f.text(left <= 0 ? `Your {b}${to?.name ?? job.to}{/b} is ready!` : `Your {b}${to?.name ?? job.to}{/b} is on the anvil.`, list.x + 28, y + 8, { color: 'ink.0', wrap: list.w - 40 });
      f.text(left <= 0 ? '{c:leaf.2}Ready! Collect it below.{/c}' : `{c:vermilion.1}${daysText(left)}{/c}`, list.x + 28, y + 26, { font: 'small', color: 'ink.1' });
      y += 48;
      if (left <= 0 && f.button('collect', L.action, `Collect ${to?.name ?? ''}`)) {
        void ctx.call<{ item: string }>('shops.collect', { shop: ctx.shop.id }).then((r) => {
          if (!r) return;
          ctx.fly(r.item, L.detail.x + 10, L.detail.y + 10);
          ctx.say('There. Sharp as the day it was born. Look after it.');
          ctx.flash(`Got the ${core.item(r.item)?.name ?? r.item}!`, 'good');
          try { game.audio.sfx('forge.quench', { local: true }); game.audio.sting?.('forge.upgrade'); } catch { /* optional */ }
        });
      }
    }
    const slots = bagSlots(ctx, (s) => !!core.upgradeQuote(s));
    if (!slots.length && !job) f.text('Bring me a tool from your bag and the bars to improve it.', list.x + 6, y + 6, { color: 'ink.1', wrap: list.w - 16 });
    if (typeof state.slot !== 'number' || !slots.includes(state.slot as number)) state.slot = slots[0] ?? -1;
    const rowH = f.touch ? 24 : 22;
    for (const s of slots) {
      const q = core.upgradeQuote(game.player.inventory.get(s))!;
      if (y + rowH > list.y + list.h) break;
      if (ctx.row(f, `u${s}`, { x: list.x, y, w: list.w - 8, h: rowH }, { item: q.from.id, label: q.from.name, sub: `→ ${q.to.name}`, right: fmtMoney(q.chimes), rightColor: game.wallet.money < q.chimes ? 'vermilion.1' : 'ink.0', selected: s === state.slot, dim: !!job })) state.slot = s;
      y += rowH + 2;
    }

    // detail
    const d = L.detail;
    f.panel(d, 'paper');
    const sel = typeof state.slot === 'number' && state.slot >= 0 ? game.player.inventory.get(state.slot) : null;
    const q = core.upgradeQuote(sel);
    if (!q) { f.text(job ? 'One tool at a time.\nCome back when it is done.' : 'Nothing to improve.', d.x + 8, d.y + 10, { color: 'ink.1', wrap: d.w - 16 }); return; }
    f.item({ id: q.from.id, qty: 1 }, d.x + 8, d.y + 6, { qty: false });
    f.text('→', d.x + 30, d.y + 9, { color: 'ink.1' });
    const bob = Math.round(Math.sin(ctx.age * 4) * 1);
    f.item({ id: q.to.id, qty: 1 }, d.x + 44, d.y + 6 + bob, { qty: false });
    const th = f.measure(`{b}${q.to.name}{/b}`, { wrap: d.w - 68 }).h;
    f.text(`{b}${q.to.name}{/b}`, d.x + 64, th > 10 ? d.y + 5 : d.y + 10, { color: 'ink.0', wrap: d.w - 68, lineHeight: 9 });
    let yy = d.y + Math.max(27, th + 9);
    for (const l of core.improvement(q.from, q.to)) {
      f.text(`${l.label}`, d.x + 8, yy, { font: 'small', color: 'ink.1' });
      f.text(`${l.from} → {c:${l.better ? 'leaf.2' : 'ink.0'}}${l.to}{/c}`, d.x + 46, yy, { font: 'small', color: 'ink.0' });
      yy += 8;
    }
    yy = Math.max(yy + 2, d.y + 58);
    let ok = true;
    let bx = d.x + 6;
    for (const b of q.bars) {
      const have = game.player.inventory.count(b.id);
      if (have < b.qty) ok = false;
      f.item({ id: b.id, qty: 1 }, bx, yy, { qty: false });
      f.text(`${Math.min(have, 99)}/${b.qty}`, bx + 17, yy + 5, { font: 'small', color: have < b.qty ? 'vermilion.1' : 'leaf.2' });
      bx += 40;
    }
    f.text(`${q.days} days`, d.x + d.w - 6, yy + 5, { font: 'small', color: 'ink.1', align: 'right' });
    const money = game.wallet.money;
    if (money < q.chimes) ok = false;
    if (!job || job.ready > today) {
      const label = job ? 'Busy with your other tool' : !ok ? (money < q.chimes ? 'Not enough chimes' : 'Missing bars') : `Hand it over  {i:ui.icon.coin}${fmtMoney(q.chimes)}`;
      if (f.button('upgrade', L.action, label, { disabled: !ok || !!job })) {
        void ctx.call<ForgeJob>('shops.upgrade', { shop: ctx.shop.id, slot: state.slot }).then((r) => {
          if (!r) return;
          try { game.audio.sfx('forge.bellows', { local: true }); } catch { /* optional */ }
          ctx.say(`Leave it with me. ${r.ready - r.started} days, no sooner.`);
          ctx.flash(`Hale took your ${q.from.name}.`, 'good');
        });
      }
    }
  },
};

// ------------------------------------------------------------------------------------------------ stone eggs

interface CrackState { slot?: number; phase?: 'idle' | 'hammer' | 'reveal'; t0?: number; result?: { item: string; qty: number } | null; err?: boolean; hits?: number }

export const geodeTab: ShopServiceTab = {
  id: 'geodes', label: 'Eggs', order: 20,
  draw(f: UiFrame, ctx) {
    const { game, core, layout: L } = ctx;
    const st = ctx.state as CrackState;
    const list = L.list;
    const slots = bagSlots(ctx, (s) => isGeode(core.item(s.id)));
    if (st.slot === undefined || !slots.includes(st.slot)) st.slot = slots[0] ?? -1;
    const rowH = f.touch ? 24 : 22;
    let y = list.y;
    if (!slots.length) f.text('Bring stone eggs up from the Hollow Stair and I will crack them for you.', list.x + 6, y + 6, { color: 'ink.1', wrap: list.w - 16 });
    for (const s of slots) {
      const stack = game.player.inventory.get(s)!;
      if (ctx.row(f, `g${s}`, { x: list.x, y, w: list.w - 8, h: rowH }, { item: stack.id, label: `${core.item(stack.id)?.name ?? stack.id}`, sub: `×${stack.qty} in your bag`, right: String(GEODE_COST), selected: s === st.slot })) { st.slot = s; if (st.phase === 'reveal') st.phase = 'idle'; }
      y += rowH + 2;
    }

    // the anvil
    const d = L.detail;
    f.panel(d, 'paper');
    const cx = d.x + d.w / 2, cy = d.y + 30;
    f.draw.rect(cx - 22, cy + 18, 44, 6, game.ui.color('stone.2'));
    f.draw.rect(cx - 16, cy + 24, 32, 8, game.ui.color('stone.1'));
    const t = st.t0 !== undefined ? ctx.age - st.t0 : 0;
    const eggId = st.slot !== undefined && st.slot >= 0 ? game.player.inventory.get(st.slot)?.id : undefined;
    if (st.phase === 'hammer') {
      const hit = Math.floor(t / 0.28);
      if (hit !== st.hits && hit < 3) { st.hits = hit; try { game.audio.sfx('tool.pick', { local: true, pitch: 1 + hit * 0.12 }); } catch { /* */ } }
      const swing = Math.max(0, Math.sin(((t % 0.28) / 0.28) * Math.PI));
      const shake = Math.round(Math.sin(t * 60) * (1 - (t % 0.28) / 0.28) * 2);
      f.item({ id: eggId ?? 'stone_egg', qty: 1 }, cx - 16 + shake, cy - 14, { qty: false, scale: 2 });
      f.draw.sprite('ui.icon.hammer', cx + 10, cy - 28 + swing * 6, { scale: 2, rot: -0.9 + swing * 1.1 });
      if (t > 0.9 && st.result) {
        st.phase = 'reveal'; st.t0 = ctx.age;
        try { game.audio.sfx('harvest.pop', { local: true }); } catch { /* */ }
        const rare = /^relic_|warden_eye|veil_opal|dreamstone|cave_pearl/.test(st.result.item);
        ctx.say(rare ? `Would you look at that… ${core.item(st.result.item)?.name ?? st.result.item}!` : `Ha! ${core.item(st.result.item)?.name ?? st.result.item}. Not bad at all.`);
      }
      if (t > 0.9 && st.err) st.phase = 'idle';
    } else if (st.phase === 'reveal' && st.result) {
      const k = Math.min(1, t / 0.25);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + ctx.age * 0.8, r = 14 + k * 8;
        f.draw.rect(Math.round(cx + Math.cos(a) * r), Math.round(cy - 6 + Math.sin(a) * r), 2, 2, game.ui.color('amber.3'));
      }
      f.item({ id: st.result.item, qty: 1 }, cx - 16, cy - 14 - Math.round((1 - k) * 8), { qty: false, scale: 2 });
      const name = core.item(st.result.item)?.name ?? st.result.item;
      f.text(`{b}${name}{/b}${st.result.qty > 1 ? ` ×${st.result.qty}` : ''}`, cx, d.y + d.h - 16, { color: 'ink.0', align: 'center' });
    } else if (eggId) {
      f.item({ id: eggId, qty: 1 }, cx - 16, cy - 14, { qty: false, scale: 2 });
      f.text('What could be inside?', cx, d.y + d.h - 14, { font: 'small', color: 'ink.1', align: 'center' });
    }
    const busy = st.phase === 'hammer';
    const can = !!eggId && game.wallet.money >= GEODE_COST && !busy;
    if (f.button('crack', L.action, busy ? 'Tap, tap…' : eggId ? `Crack one  {i:ui.icon.coin}${GEODE_COST}` : 'No stone eggs', { disabled: !can })) {
      st.phase = 'hammer'; st.t0 = ctx.age; st.result = null; st.err = false; st.hits = -1;
      void ctx.call<{ item: string; qty: number }>('shops.geode', { shop: ctx.shop.id, slot: st.slot }).then((r) => {
        if (r) st.result = r; else st.err = true;
      });
    }
  },
};

export function registerBuiltins(reg: ServiceRegistry): void {
  reg.register(['forge', 'dev_forge'], upgradeTab);
  reg.register(['forge', 'lodge', 'dev_forge'], geodeTab);
  reg.register('inn', noticeTab('bath', 'Bath', (c) => (c.game.flags.has('lantern.hearth')
    ? 'The bathhouse is being scrubbed and filled. Berto will rent it out very soon.'
    : 'The springs have run cold. Berto still sweeps the dry bath terrace every morning, just in case.')));
  reg.register('teahouse', noticeTab('tasting', 'Taste', () => 'Madam Ysolde is not grading tea today. Bring her your finest when the tasting table opens.'));
}
