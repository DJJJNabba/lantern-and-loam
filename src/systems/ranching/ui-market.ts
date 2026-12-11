/**
 * Bram's livestock: the `Animals` tab on the `pasture` shop screen (shops.registerService) and the standalone
 * `ranch.market` screen used at his counter when the shops system is missing. Choose a species (product icon,
 * price, where it lives), name it (or roll a name), pick a home with room, buy (`ranch.buy`).
 */
import type { Game } from '@/core/game';
import type { AnimalDef } from '@/core/schema/farm';
import type { Rect } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import { NOT_SOLD, type RanchCore } from './core';
import { randomName } from './model';

export interface MarketPane {
  list: Rect; detail: Rect; action: Rect; state: Record<string, unknown>;
  call<R>(action: string, args: unknown): Promise<R | null>;
  say(line: string): void;
  flash(text: string, kind?: 'good' | 'bad'): void;
  fly?(itemId: string, x: number, y: number): void;
}

const fmt = (n: number): string => n.toLocaleString('en-US');
const homeWord = (k: string): string => (k === 'pond' ? 'koi pond' : k);

const BRAM: Record<string, string> = {
  hen: "Hens. Good layers, bad singers. She'll give you an egg a day if you treat her kindly.",
  duck: 'Paddy ducks clear the snails out of the rice. Let them out and they earn their keep twice.',
  angora_rabbit: "Keep the shears sharp and your voice low. They spook, then they forgive you.",
  goat: "She'll climb your roof by the end of the week. Milk's worth it.",
  shaggy_cow: 'Steady as a hill. Brush her fringe out of her eyes now and then.',
  koi: 'Feed them pellets and they come up to your shadow. Old ones leave pearls, sometimes.',
  silk_moth: 'Mulberry leaves and quiet. That is all a moth tray asks.',
};

export function drawMarket(f: UiFrame, game: Game, core: RanchCore, p: MarketPane, age: number): void {
  const st = p.state;
  const defs = (game.content.animals.all() as AnimalDef[]).filter((d) => !NOT_SOLD.has(d.id)).sort((a, b) => a.price - b.price);
  if (typeof st.sel !== 'string' || !defs.some((d) => d.id === st.sel)) st.sel = defs[0]?.id ?? null;
  const L = p.list;
  const rowH = f.touch ? 26 : 23;
  const off = f.scrollBegin('mk.list', L, defs.length * (rowH + 2));
  defs.forEach((d, i) => {
    const r = { x: L.x, y: L.y + off + i * (rowH + 2), w: L.w - 6, h: rowH };
    const room = core.homesFor(d.id).reduce((n, h) => n + core.free(h), 0);
    const have = core.homes().some((h) => h.kind === d.home);
    const sel = st.sel === d.id;
    f.panel(r, sel ? 'choice.selected' : 'paper');
    const hit = f.hit(`mk.${d.id}`, r, { focusable: true });
    const sheet = `animal.${d.id}`;
    if (game.sprites.has(sheet)) {
      const anim = game.sprites.anim(sheet, 'idle.right') ? 'idle.right' : game.sprites.anim(sheet, 'idle') ? 'idle' : null;
      const fr = anim ? game.sprites.animFrame(sheet, anim, age + i * 0.37) : game.sprites.frame(sheet, 0);
      const sc = fr.h <= rowH - 2 && fr.w <= 20 ? 1 : 0.5;
      f.sprite(fr as never, Math.round(r.x + 2 + (20 - fr.w * sc) / 2), Math.round(r.y + rowH - 2 - fr.h * sc), { scale: sc });
    } else f.item({ id: d.product, qty: 1 }, r.x + 3, r.y + Math.round((rowH - 16) / 2), { qty: false });
    f.text(d.name, r.x + 23, r.y + 3, { color: have ? 'ink.0' : 'ink.2' });
    f.text(have ? (room ? `${room} space${room === 1 ? '' : 's'} free` : `${homeWord(d.home)} full`) : `needs a ${homeWord(d.home)}`, r.x + 23, r.y + rowH - 10, { font: 'small', color: have && room ? 'ink.1' : 'vermilion.1' });
    f.text(fmt(d.price), r.x + r.w - 6, r.y + Math.round(rowH / 2) - 4, { align: 'right', color: game.wallet.money >= d.price ? 'ink.0' : 'vermilion.1' });
    if (hit.clicked && st.sel !== d.id) { st.sel = d.id; st.name = ''; st.home = null; p.say(BRAM[d.id] ?? 'A fine animal.'); }
  });
  f.scrollEnd();

  const d = defs.find((x) => x.id === st.sel);
  const D = p.detail;
  f.panel(D, 'paper');
  if (!d) return;
  f.text(`{b}${d.name}{/b}`, D.x + 6, D.y + 5, { color: 'ink.0' });
  const every = d.productDays === 1 ? 'daily' : `every ${d.productDays} days`;
  const prod = game.content.items.find(d.product)?.name ?? d.product;
  f.text(`${prod} ${every}, eats ${game.content.items.find(d.feed)?.name.toLowerCase() ?? d.feed}${d.grazes ? ' or grass' : ''}`, D.x + 6, D.y + 18, { font: 'small', color: 'ink.1', wrap: D.w - 12 });
  // name
  const nameY = D.y + 38;
  if (typeof st.name !== 'string' || !st.name) st.name = randomName(Math.random, core.animals().map((a) => a.name));
  st.name = f.textInput('mk.name', { x: D.x + 6, y: nameY, w: D.w - 40, h: 16 }, st.name as string, { max: 14, placeholder: 'Name' });
  if (f.button('mk.roll', { x: D.x + D.w - 31, y: nameY, w: 25, h: 16 }, '?', { tip: 'Another name' })) st.name = randomName(Math.random, [st.name as string, ...core.animals().map((a) => a.name)]);
  // home picker
  const homes = core.homesFor(d.id);
  if (typeof st.home !== 'string' || !homes.some((h) => h.bid === st.home)) st.home = homes[0]?.bid ?? null;
  const h = homes.find((x) => x.bid === st.home);
  const hy = nameY + 20;
  if (h) {
    const label = `${h.name}, ${core.free(h)} free`;
    if (homes.length > 1) {
      if (f.button('mk.home', { x: D.x + 6, y: hy, w: D.w - 12, h: 16 }, `Home: ${label}`, { tip: 'Choose another home' })) {
        const i = homes.indexOf(h);
        st.home = homes[(i + 1) % homes.length]!.bid;
      }
    } else f.text(`Home: ${label}`, D.x + 6, hy + 3, { font: 'small', color: 'ink.0' });
  } else {
    const any = core.homes().some((x) => x.kind === d.home);
    f.text(any ? `Your ${homeWord(d.home)} is full.` : `You need a ${homeWord(d.home)} first. Ask Ilka at the carpentry.`, D.x + 6, hy, { font: 'small', color: 'vermilion.1', wrap: D.w - 12 });
  }
  const can = !!h && game.wallet.money >= d.price && !st.busy;
  if (f.button('mk.buy', p.action, `Buy for ${fmt(d.price)}`, { icon: 'ui.icon.coin', disabled: !can })) {
    st.busy = true;
    void p.call<{ id: string; name: string }>('ranch.buy', { species: d.id, name: st.name, home: h!.bid }).then((r) => {
      st.busy = false;
      if (!r) return;
      p.say(`${r.name}. Good name. Treat ${d.id === 'koi' || d.id === 'silk_moth' ? 'them' : 'her'} gently and ${d.id === 'koi' ? 'they' : 'she'}'ll treat you the same.`);
      p.flash(`${r.name} is on the way to your farm!`, 'good');
      p.fly?.(d.product, D.x + 10, D.y + 10);
      st.name = '';
      try { if (d.sound) game.audio.sfx(d.sound, { local: true }); } catch { /* no audio */ }
    });
  }
}

/** Standalone pasture screen (no shops system). */
export function marketScreen(game: Game, core: RanchCore) {
  const state: Record<string, unknown> = {};
  let line = 'Bram leans on the gate, chewing a stem of clover.';
  let msg: { text: string; bad: boolean; at: number } | null = null;
  let age = 0;
  return {
    id: 'ranch.market', pause: true,
    onOpen() { age = 0; msg = null; for (const k of Object.keys(state)) delete state[k]; },
    draw(f: UiFrame) {
      age = f.age;
      const s = f.safe, W = 400, H = 216;
      const X = Math.round(s.x + (s.w - W) / 2), Y = Math.round(s.y + (s.h - H) / 2);
      f.panel({ x: X, y: Y, w: W, h: H }, 'wood');
      f.text('High Pasture Livestock', X + W / 2, Y + 5, { font: 'title', color: 'paper.4', outline: 'ink.0', align: 'center' });
      f.closeButton?.({ x: X + W - 15, y: Y + 4, w: 11, h: 11 });
      const L = { x: X + 8, y: Y + 22, w: 232, h: H - 30 };
      f.panel(L, 'panel');
      const RX = X + 246, RW = W - 254;
      f.panel({ x: RX, y: Y + 24, w: RW, h: 54 }, 'paper');
      f.text(`{b}Bram{/b}\n${line}`, RX + 6, Y + 28, { font: 'small', color: 'ink.0', wrap: RW - 12 });
      drawMarket(f, game, core, {
        list: { x: L.x + 6, y: L.y + 6, w: L.w - 12, h: L.h - 12 }, detail: { x: RX, y: Y + 82, w: RW, h: 94 }, action: { x: RX, y: Y + 178, w: RW, h: 18 }, state,
        call: async <R>(a: string, args: unknown) => { try { return await game.net.call<R>(a, args); } catch (e) { msg = { text: (e as Error).message, bad: true, at: age }; return null; } },
        say: (l) => { line = l; }, flash: (t, k) => { msg = { text: t, bad: k === 'bad', at: age }; },
      }, age);
      if (msg && age - msg.at < 3.5) f.text(msg.text, RX + RW / 2, Y + 166, { font: 'small', color: msg.bad ? 'vermilion.1' : 'leaf.2', align: 'center' });
      f.sprite('ui.icon.coin', RX + 4, Y + 199);
      f.text(fmt(game.wallet.money), RX + 20, Y + 201, { color: 'paper.4', outline: 'ink.0' });
    },
  };
}

export function marketTab(game: Game, core: RanchCore) {
  return {
    id: 'livestock', label: 'Animals', order: 5,
    draw(f: UiFrame, ctx: { layout: { list: Rect; detail: Rect; action: Rect }; state: Record<string, unknown>; age: number; call<R>(a: string, args: unknown): Promise<R | null>; say(l: string): void; flash(t: string, k?: 'good' | 'bad'): void; fly(i: string, x: number, y: number): void }) {
      drawMarket(f, game, core, { ...ctx.layout, state: ctx.state, call: (a, b) => ctx.call(a, b), say: (l) => ctx.say(l), flash: (t, k) => ctx.flash(t, k), fly: (i, x, y) => ctx.fly(i, x, y) }, ctx.age);
    },
  };
}
