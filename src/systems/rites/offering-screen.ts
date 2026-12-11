/**
 * The offering screen (`rites.offer`, args `{ rite }`): the lantern's name and its Warden's silhouette, every offering
 * set as a row of slots (ghost icons for what is wanted, quality pips, "any <tag>", N-of-M), your bag below.
 * Tap a bag item to offer it where it fits, drag it onto a slot, or tap an empty slot to offer a matching item from
 * the bag. Fills glow and chime up a ladder; finishing a set rings louder. Reads the shared store, calls actions.
 */
import type { RitesApi } from '@/core/apis';
import type { Game } from '@/core/game';
import type { Store } from '@/core/net';
import type { ItemStack, Rect } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import { fullCount, matches, needOf, setDone, slotFull, slotLabel, slotOpen, type RitesState, type SlotReq } from './logic';

const SCREEN = 'rites.offer';

interface Flash { t: number; big: boolean }

export function registerOfferingScreen(game: Game, api: RitesApi, store: Store<RitesState>): void {
  const g = game as Partial<Game>;
  let rite = '';
  let age = 0;
  const flashes = new Map<string, Flash>();
  let msg: { text: string; t: number; bad: boolean } | null = null;
  let prevFill: Record<string, number> = {};
  let ladder = 0;

  const fillsOf = (): Record<string, number> => {
    const out: Record<string, number> = {};
    const p = store.value.rites[rite];
    if (!p) return out;
    for (const [sid, sp] of Object.entries(p.sets)) for (const [i, f] of Object.entries(sp.slots)) out[`${sid}:${i}`] = f.qty;
    return out;
  };
  const sfx = (ids: string[], opts: { pitch?: number; volume?: number } = {}) => {
    const reg = game.content.sfx;
    const id = reg.all().length ? ids.find((i) => reg.has(i)) : ids[0];
    if (id) { try { g.audio?.sfx(id, { ...opts, local: true }); } catch { /* optional */ } }
  };

  let lastSets: RitesState['rites'][string]['sets'] = {};
  store.onChange(() => {
    const sets = store.value.rites[rite]?.sets ?? {};
    if (g.ui?.isOpen(SCREEN)) {
      const now = fillsOf();
      for (const [k, q] of Object.entries(now)) {
        if ((prevFill[k] ?? 0) >= q) continue;
        flashes.set(k, { t: 0, big: false });
        ladder++;
        sfx(['rite.offer', 'ui.confirm'], { pitch: 1 + Math.min(12, ladder) * 0.06, volume: 0.8 });
      }
      for (const o of api.def(rite)?.offerings ?? []) {
        if (setDone(o, sets[o.id]) && !setDone(o, lastSets[o.id])) {
          flashes.set(`set:${o.id}`, { t: 0, big: true });
          sfx(['rite.set', 'quest.done'], { volume: 0.9 });
        }
      }
      prevFill = now;
    }
    lastSets = sets;
  });

  const say = (text: string, bad = false) => { msg = { text, t: 0, bad }; if (bad) sfx(['ui.error']); };
  const offer = (slot: number, offering?: string, index?: number) => {
    api.offer({ rite, slot, offering, index }).catch((e: Error) => say(e?.message || 'Not wanted here.', true));
  };

  /** A bag slot whose stack fits this requirement (best quality first is wasteful: prefer the lowest that fits). */
  const bagFor = (req: SlotReq): number => {
    const inv = g.player?.inventory;
    if (!inv) return -1;
    let best = -1, bq = 99;
    inv.slots.forEach((s, i) => {
      if (!s) return;
      if (matches(req, s, game.content.items.find(s.id)) && (s.quality ?? 0) < bq) { best = i; bq = s.quality ?? 0; }
    });
    return best;
  };
  const sampleOfTag = (tag: string): string | null => {
    const it = game.content.items.all().find((d) => d.tags?.includes(tag) || d.category === tag);
    return it ? (it.sprite ?? `item.${it.id}`) : null;
  };
  const itemName = (id: string) => game.content.items.find(id)?.name ?? id;

  g.ui!.register({
    id: SCREEN, pause: true,
    onOpen(args: { rite: string }) {
      rite = String(args?.rite ?? ''); age = 0; flashes.clear(); msg = null; ladder = 0;
      prevFill = fillsOf(); lastSets = store.value.rites[rite]?.sets ?? {};
      sfx(['rite.open', 'ui.open']);
    },
    update(dt) {
      age += dt;
      for (const [k, f] of flashes) { f.t += dt; if (f.t > (f.big ? 1.6 : 1)) flashes.delete(k); }
      if (msg) { msg.t += dt; if (msg.t > 2.6) msg = null; }
    },
    draw(f) { draw(f); },
  });

  function draw(f: UiFrame): void {
    const r = api.def(rite);
    const s = f.safe;
    const P: Rect = { x: s.x + 4, y: s.y + 4, w: s.w - 8, h: s.h - 8 };
    f.panel(P, 'panel');
    f.closeButton?.();
    if (!r) { f.text('This lantern asks nothing yet.', P.x + P.w / 2, P.y + P.h / 2, { align: 'center' }); return; }
    const w = api.warden(rite);
    const st = store.value.rites[rite];
    const lit = !!st?.lit;
    const complete = api.complete(rite);

    // ---------------------------------------------------------- left: lantern + Warden silhouette
    const L: Rect = { x: P.x + 6, y: P.y + 6, w: 108, h: P.h - 12 };
    f.panel(L, 'dark');
    f.text(`{b}${r.name}{/b}`, L.x + 4, L.y + 5, { align: 'center', wrap: L.w - 8, color: 'paper.4', shadow: 'ink.0' });
    if (w && g.sprites?.has(w.sheet)) {
      const fr = g.sprites.frame(w.sheet, 0);
      const sc = Math.min(1, (L.w - 10) / fr.w, 70 / fr.h);
      const glow = complete || lit;
      const pulse = 0.5 + 0.5 * Math.sin(age * 1.7);
      const x = Math.round(L.x + (L.w - fr.w * sc) / 2), y = Math.round(L.y + 26 + (70 - fr.h * sc) / 2);
      const k = Math.min(1, age / 0.8);
      f.draw.sprite(w.sheet, x, y, glow
        ? { alpha: (0.75 + 0.25 * pulse) * k, scale: sc }
        : { alpha: 0.85 * k, scale: sc, tint: [0.09 + 0.03 * pulse, 0.17 + 0.04 * pulse, 0.22 + 0.05 * pulse] });
    }
    const pr = api.progress(rite);
    const ly = L.y + 100;
    if (w) f.text(`${w.name}, ${w.animal}`, L.x + 4, ly, { align: 'center', font: 'small', wrap: L.w - 8, color: 'spirit.2' });
    // nine-dot progress for this rite's sets
    const dots = Math.max(1, pr.total);
    const dw = dots * 6;
    for (let i = 0; i < dots; i++) {
      const on = i < pr.done;
      f.draw.rect(Math.round(L.x + (L.w - dw) / 2 + i * 6 + 1), ly + 22, 4, 4, on ? [0.55, 1, 0.92, 1] : [0.35, 0.38, 0.45, 1]);
    }
    f.text(lit ? 'The lantern burns.' : `${pr.done} of ${pr.total} offerings`, L.x + L.w / 2, ly + 30, { align: 'center', font: 'small', color: 'paper.3' });
    if (complete && !lit) {
      const bh = f.touch ? 22 : 18;
      if (f.button('light', { x: L.x + 8, y: L.y + L.h - bh - 6, w: L.w - 16, h: bh }, 'Light it', { icon: 'ui.icon.lantern' })) {
        api.light(rite).then(() => f.close('light')).catch((e: Error) => say(e?.message ?? 'Not yet.', true));
        f.close('light');
      }
    } else if (!lit) {
      f.text(r.description, L.x + 6, ly + 42, { font: 'small', wrap: L.w - 12, color: 'paper.2', lineHeight: 8 });
    }

    // ---------------------------------------------------------- right: offering sets
    const R: Rect = { x: L.x + L.w + 6, y: P.y + 6, w: P.x + P.w - 6 - (L.x + L.w + 6), h: P.h - 12 };
    const pitch = f.touch ? 20 : 18;
    const bagRows = 3, bagH = bagRows * pitch + 12;
    const listR: Rect = { x: R.x, y: R.y + 12, w: R.w, h: R.h - bagH - 16 };
    f.text(lit ? 'Offerings given' : 'Offerings', R.x + 2, R.y + 1, { font: 'small', color: 'ink.1' });
    const rowH = pitch + 13;
    const off = f.scrollBegin('sets', listR, r.offerings.length * rowH + 2);
    r.offerings.forEach((o, oi) => {
      const y = listR.y + off + oi * rowH;
      const sp = st?.sets[o.id];
      const done = setDone(o, sp);
      const need = needOf(o);
      const big = flashes.get(`set:${o.id}`);
      if (big) {
        const k = big.t / 1.6;
        f.draw.rect(listR.x, y, listR.w - 6, rowH - 2, [0.5, 1, 0.92, 0.35 * (1 - k)]);
      }
      const label = `${o.name}${need < o.items.length ? `  {c:ink.2}(any ${need} of ${o.items.length}){/c}` : ''}`;
      f.text(label, listR.x + 2, y + 2, { font: 'small', color: done ? 'moss.2' : 'ink.1' });
      if (done) f.sprite('ui.icon.check', listR.x + listR.w - 20, y, {});
      o.items.forEach((req, i) => {
        const key = `${o.id}:${i}`;
        const fill = sp?.slots[String(i)];
        const full = slotFull(req, sp, i);
        const open = slotOpen(o, sp, i) && !lit;
        const rr: Rect = { x: listR.x + 2 + i * (pitch + 2), y: y + 11, w: pitch, h: pitch };
        const stack: ItemStack | null = full && fill ? { id: fill.id.startsWith('tag:') ? (sampleItem(req) ?? fill.id) : fill.id, qty: Math.max(1, req.qty) > 1 ? fill.qty : 1, quality: (fill.quality || undefined) as ItemStack['quality'] } : null;
        const ghost = req.id ? (game.content.items.find(req.id)?.sprite ?? `item.${req.id}`) : sampleOfTag(String(req.tag));
        const res = f.slot(`want:${key}`, rr, stack, { ghost: ghost ?? undefined, disabled: !open && !full, tip: false });
        // partial fills / quantities / quality / any-tag marks
        if (!full) {
          const have = fill?.qty ?? 0;
          if (req.qty > 1) f.text(have ? `${have}/${req.qty}` : `×${req.qty}`, rr.x + rr.w - 1, rr.y + rr.h - 8, { font: 'small', align: 'right', color: 'paper.4', outline: 'ink.0' });
          if (req.tag) f.text('any', rr.x + 2, rr.y + 1, { font: 'small', color: 'paper.4', outline: 'ink.0' });
        }
        if (req.quality) f.sprite(`ui.quality.${req.quality}`, rr.x + 1, rr.y + rr.h - 7, { alpha: full ? 1 : 0.8 });
        const fl = flashes.get(key);
        if (fl) {
          const k = fl.t;
          const a = Math.max(0, 1 - k);
          const grow = Math.round(k * 6);
          f.draw.rect(rr.x - grow, rr.y - grow, rr.w + grow * 2, 1, [0.6, 1, 0.94, a]);
          f.draw.rect(rr.x - grow, rr.y + rr.h + grow - 1, rr.w + grow * 2, 1, [0.6, 1, 0.94, a]);
          f.draw.rect(rr.x - grow, rr.y - grow, 1, rr.h + grow * 2, [0.6, 1, 0.94, a]);
          f.draw.rect(rr.x + rr.w + grow - 1, rr.y - grow, 1, rr.h + grow * 2, [0.6, 1, 0.94, a]);
          f.draw.rect(rr.x + 1, rr.y + 1, rr.w - 2, rr.h - 2, [0.5, 1, 0.9, 0.35 * a]);
          for (let m = 0; m < 3; m++) f.draw.rect(rr.x + 4 + m * 5, rr.y + 4 - Math.round(k * (10 + m * 4)), 1, 1, [0.8, 1, 0.95, a]);
        } else if (full) {
          f.draw.rect(rr.x + 1, rr.y + 1, rr.w - 2, rr.h - 2, [0.5, 1, 0.9, 0.08 + 0.04 * Math.sin(age * 2 + i)]);
        }
        if (res.hovered || res.focused) f.tooltip(`${slotLabel(req, itemName)}${full && fill ? `\n{c:moss.3}Given${fill.by === g.player?.id ? ' by you' : ''}{/c}` : open ? '' : '\n{c:ink.2}No longer needed{/c}'}`);
        if (!open) return;
        if (res.dropped && f.drag?.from?.startsWith('bag:')) offer(Number(f.drag.from.slice(4)), o.id, i);
        else if (res.clicked) {
          const b = bagFor(req);
          if (b >= 0) offer(b, o.id, i); else say(`You have no ${slotLabel({ ...req, qty: 1 }, itemName).replace(/^any /, '')} to give.`);
        }
      });
      if (o.reward && !done) {
        const rw = o.reward;
        const icon = rw.type === 'money' ? 'ui.icon.coin' : rw.type === 'item' ? (game.content.items.find(rw.id)?.sprite ?? `item.${rw.id}`) : 'ui.icon.gift';
        const rx = listR.x + listR.w - 24, ry = y + 11 + (pitch - 16) / 2;
        f.sprite(icon, rx, ry, { alpha: 0.85 });
        const h = f.hit(`rw:${o.id}`, { x: rx, y: ry, w: 16, h: 16 }, { tip: rewardText(game, rw) });
        void h;
      }
      void fullCount;
    });
    f.scrollEnd();

    // ---------------------------------------------------------- bag
    const by = R.y + R.h - bagH;
    f.text('Your bag', R.x + 2, by, { font: 'small', color: 'ink.1' });
    const inv = g.player?.inventory;
    const cols = 12;
    const bw = cols * pitch;
    const bx = Math.round(R.x + 2);
    for (let i = 0; i < 36; i++) {
      const c = i % cols, rr = Math.floor(i / cols);
      const stack = inv?.get(i) ?? null;
      const wanted = !!stack && !lit && wantsStack(stack);
      const res = f.slot(`bag:${i}`, { x: bx + c * pitch, y: by + 9 + rr * pitch, w: pitch, h: pitch }, stack, { disabled: !!stack && !wanted });
      if (res.clicked && stack && wanted) offer(i);
    }
    if (msg) {
      const a = Math.min(1, (2.6 - msg.t) / 0.4);
      f.text(msg.text, R.x + R.w / 2, by - 1, { align: 'center', font: 'small', color: msg.bad ? 'vermilion.2' : 'moss.2', alpha: a });
    }
  }

  function wantsStack(stack: ItemStack): boolean {
    const r = api.def(rite);
    if (!r) return false;
    const p = store.value.rites[rite];
    const idef = game.content.items.find(stack.id);
    return r.offerings.some((o) => o.items.some((req, i) => slotOpen(o, p?.sets[o.id], i) && matches(req, stack, idef)));
  }
  function sampleItem(req: SlotReq): string | null {
    if (req.id) return req.id;
    const it = game.content.items.all().find((d) => d.tags?.includes(String(req.tag)));
    return it?.id ?? null;
  }
}

function rewardText(game: Game, r: NonNullable<import('@/core/schema/story').OfferingDef['reward']>): string {
  switch (r.type) {
    case 'money': return `Reward: ${r.amount} chimes`;
    case 'item': return `Reward: ${game.content.items.find(r.id)?.name ?? r.id}${(r.qty ?? 1) > 1 ? ` ×${r.qty}` : ''}`;
    case 'recipe': return `Reward: a recipe`;
    case 'friendship': return 'Reward: goodwill';
    default: return 'Reward';
  }
}
