/**
 * Bottom HUD: the 12-slot hotbar (tap to select, key hints on desktop, swipe 6+6 paging on narrow screens, sliding
 * selection ring, held-item name flash) and the tea-leaf energy gauge (+ health when hurt or in the Depths, buff
 * icons with time left). On touch the gauge moves top-left, clear of the stick and buttons.
 */
import type { Game } from '@/core/game';
import type { Rect } from '@/core/types';
import type { HudElement, UiFrame } from '@/core/ui';
import type { MenuCtx } from './ctx';
import { formatMinutes, statLabel } from './describe';
import { lockPip } from './draw-util';
import { hudInsets } from './hud-slots';
import { HOTBAR } from './state';

const KEY_HINTS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='];
const PITCH = 20;

const overlaps = (a: Rect, b: Rect): boolean => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

export function hotbarHud(c: MenuCtx): HudElement {
  const game = c.game;
  let lastSel = -1;
  let lastHeld: string | null | undefined;
  let nameT = 9;
  let nameText = '';
  let viewPage = -1;
  let pageIdle = 0;
  let pageSlide = 0;
  let swipeX: number | null = null;
  let swiped = false;
  // qa-feel: a slot whose stack grows (harvest, pickup) hops once so the count "ticks" visibly
  const lastKey: string[] = [];
  const gainT: number[] = [];
  const GAIN_TIME = 0.28;
  const gainHop = (i: number, id: string | undefined, qty: number, dt: number): number => {
    const prev = lastKey[i];
    const key = id ? `${id}:${qty}` : '';
    if (prev !== undefined && key && prev !== key) {
      const [pid, pq] = prev.split(':');
      if (!pid || (pid === id && qty > Number(pq))) gainT[i] = GAIN_TIME;
    }
    lastKey[i] = key;
    const t = gainT[i] ?? 0;
    if (t <= 0) return 0;
    gainT[i] = t - dt;
    return c.reduceMotion() ? 0 : -Math.round(Math.sin((1 - t / GAIN_TIME) * Math.PI) * 3);
  };
  return {
    id: 'menu.hotbar', order: 30,
    visible: () => c.active,
    draw(f) {
      const p = game.player;
      const sel = p.hotbar;
      const inv = p.inventory;
      const held = p.held;
      // held-item name flash on change (selection or what's in the hand)
      if (sel !== lastSel || (held?.id ?? null) !== lastHeld) {
        if (lastSel >= 0 && held) { nameText = c.name(held); nameT = 0; }
        else if (lastSel >= 0 && !held) nameT = 9;
        if (lastSel >= 0 && sel !== lastSel) pageIdle = 0;
        lastSel = sel; lastHeld = held?.id ?? null;
      }
      nameT += f.dt;
      // geometry: full 12 or paged 6+6
      const L = f.touch ? game.ui.touchLayout : undefined;
      const fullW = HOTBAR * PITCH + 6;
      const avail = L && L.hotbar.w > 0 ? L.hotbar.w : f.w - 16;
      const paged = avail < fullW;
      const n = paged ? 6 : HOTBAR;
      const w = n * PITCH + 6, h = PITCH + 6;
      const cx = L && L.hotbar.w > 0 ? L.hotbar.x + L.hotbar.w / 2 : f.w / 2;
      const x0 = Math.round(cx - w / 2);
      const y0 = L && L.hotbar.w > 0 ? Math.round(L.hotbar.y + (L.hotbar.h - h)) : f.h - h - 3;
      const box = { x: x0, y: y0, w, h };
      let page = 0;
      if (paged) {
        const selPage = sel >= 6 ? 1 : 0;
        pageIdle += f.dt;
        if (viewPage < 0 || pageIdle > 3) viewPage = selPage;
        page = viewPage;
        // swipe to flip pages
        const ptr = game.input.pointer;
        if (ptr.pressed && ptr.ui.x >= box.x && ptr.ui.x < box.x + box.w && ptr.ui.y >= box.y && ptr.ui.y < box.y + box.h) { swipeX = ptr.ui.x; swiped = false; }
        if (swipeX !== null && ptr.down && !swiped && Math.abs(ptr.ui.x - swipeX) > 18) {
          const dir = ptr.ui.x < swipeX ? 1 : -1;
          const np = Math.max(0, Math.min(1, page + dir));
          if (np !== page) { viewPage = page = np; pageSlide = dir; pageIdle = 0; c.sfx('ui.page', { volume: 0.45 }); }
          swiped = true;
        }
        if (!ptr.down && !ptr.pressed) swipeX = null;
      }
      pageSlide = c.reduceMotion() ? 0 : pageSlide * Math.max(0, 1 - f.dt * 12);
      f.panel(box, 'hotbar.frame');
      const first = page * 6;
      const slideX = Math.round(pageSlide * 14);
      // sliding selection ring
      const selLocal = sel - first;
      const ringTarget = x0 + 3 + Math.max(-1, Math.min(n, selLocal)) * PITCH;
      const ringX = f.anim('ring', ringTarget, 26);
      for (let k = 0; k < n; k++) {
        const i = first + k;
        const r = { x: x0 + 3 + k * PITCH + slideX, y: y0 + 3, w: PITCH, h: PITCH };
        f.panel(r, 'slot.hotbar');
        const st = inv.get(i);
        const hit = f.hit(`hb${i}`, r, { focusable: false, tip: st ? c.describe(st) : undefined });
        const bump = Math.round(f.anim(`bump${i}`, hit.down ? 1 : 0, 40)) + gainHop(i, st?.id, st?.qty ?? 0, f.dt);
        if (st) f.item(st, r.x + 2, r.y + 2 + bump);
        if (!f.touch && game.input.mode !== 'gamepad') f.text(KEY_HINTS[i], r.x + 3, r.y + 2, { font: 'small', color: 'ink.1', alpha: st ? 0.45 : 0.6 });
        if (c.locked().has(i)) lockPip(f, c, r.x + PITCH - 7, r.y + 2);
        if (hit.clicked && !swiped && i !== sel) {
          c.sfx('ui.click', { volume: 0.5 });
          void c.run(game.net.call('player.hotbar', { slot: i }));
        }
      }
      if (selLocal >= 0 && selLocal < n) {
        const rx = Math.round(ringX) + slideX;
        f.panel({ x: rx - 1, y: y0 + 2, w: PITCH + 2, h: PITCH + 2 }, 'slot.selected');
        const st = inv.get(sel);
        const hop = gainT[sel] && gainT[sel] > 0 && !c.reduceMotion() ? -Math.round(Math.sin((1 - gainT[sel] / GAIN_TIME) * Math.PI) * 3) : 0;
        if (st) f.item(st, rx + 2, y0 + 5 + hop);
        // the ring's panel registers a blocking hit over the selected slot; put the slot's own hit back on top so a
        // finger on the HELD item can still drag it onto the world (players controller reads `hb<n>` as the active
        // widget) and long-press it for details (qa-mobile)
        f.hit(`hb${sel}`, { x: x0 + 3 + selLocal * PITCH + slideX, y: y0 + 3, w: PITCH, h: PITCH }, { focusable: false, tip: st ? c.describe(st) : undefined });
      }
      if (paged) {
        // page pips + tappable arrows
        for (let k = 0; k < 2; k++) f.draw.rect(Math.round(cx) - 4 + k * 6, y0 - 4, 3, 2, c.color(k === page ? 'amber.3' : 'paper.1', k === page ? 1 : 0.6));
        // touch: 18x20 targets (M-12/M-15: were 12x18), the arrow art centred in them
        const aw = f.touch ? 18 : 12, ah = f.touch ? 20 : 18;
        const arrowL = { x: x0 - aw - 1, y: y0 + h - ah - 1, w: aw, h: ah }, arrowR = { x: x0 + w + 1, y: y0 + h - ah - 1, w: aw, h: ah };
        if (page > 0) { f.sprite('ui.arrow.left', arrowL.x + Math.floor((aw - 8) / 2), arrowL.y + Math.floor((ah - 11) / 2)); if (f.hit('pgL', arrowL, { focusable: false }).clicked) { viewPage = 0; pageIdle = 0; pageSlide = -1; c.sfx('ui.page', { volume: 0.45 }); } }
        if (page < 1) { f.sprite('ui.arrow.right', arrowR.x + Math.floor((aw - 8) / 2), arrowR.y + Math.floor((ah - 11) / 2)); if (f.hit('pgR', arrowR, { focusable: false }).clicked) { viewPage = 1; pageIdle = 0; pageSlide = 1; c.sfx('ui.page', { volume: 0.45 }); } }
      }
      // held item name
      if (nameT < 1.8 && nameText) {
        const a = nameT < 1.3 ? 1 : 1 - (nameT - 1.3) / 0.5;
        const pop = c.reduceMotion() ? 0 : Math.round(Math.max(0, 1 - nameT * 6) * 3);
        f.text(nameText, Math.round(cx), y0 - 13 - pop, { color: 'paper.4', outline: 'ink.0', align: 'center', alpha: a });
      }
    },
  };
}

const BUFF_ICON: Record<string, string> = {
  speed: 'ui.icon.boot', luck: 'ui.icon.star', farming: 'ui.icon.sprout', foraging: 'ui.icon.mushroom', fishing: 'ui.icon.fish',
  mining: 'ui.icon.hammer', delving: 'ui.icon.hammer', combat: 'ui.icon.sword', attack: 'ui.icon.sword', defense: 'ui.icon.shield',
  maxEnergy: 'ui.icon.energy', maxHealth: 'ui.icon.health', magnet: 'ui.icon.coin', warmth: 'ui.icon.sun', teacraft: 'ui.icon.craft',
};

export function energyHud(c: MenuCtx): HudElement {
  const game = c.game;
  let lowT = 0;
  return {
    id: 'menu.energy', order: 12,
    // hidden while a dialogue box is up (F-20: the bar peeked out beside the speech box)
    visible: () => c.active && !(game.ui.blocking && !game.ui.top),
    draw(f) {
      const p = game.player;
      const e = Math.max(0, p.energy), me = Math.max(1, p.maxEnergy);
      const hp = Math.max(0, p.health), mh = Math.max(1, p.maxHealth);
      const showHp = hp < mh || /^depths/.test(p.mapId ?? '');
      const barW = f.touch ? 70 : 82;
      const rowH = 14;
      const low = e / me <= 0.2;
      lowT = low ? lowT + f.dt : 0;
      // anchor: desktop bottom-right beside the hotbar; touch: right column under the chimes (the stick and the
      // buttons own the bottom corners, the quest tracker the top-left)
      const rows = showHp ? 2 : 1;
      const x = f.w - hudInsets(game).right - barW - 13 - 6;
      const y = f.touch ? c.layout.rightTop + 4 : f.h - 8 - rows * rowH;
      const wob = low && !c.reduceMotion() && (lowT % 2.2) < 0.45 ? Math.round(Math.sin(lowT * 40) * 1.2) : 0;
      const bars: { kind: 'health' | 'energy'; v: number; max: number }[] = showHp
        ? [{ kind: 'health', v: hp, max: mh }, { kind: 'energy', v: e, max: me }]
        : [{ kind: 'energy', v: e, max: me }];
      bars.forEach((b, k) => {
        const by = y + k * rowH;
        const bx = x + (b.kind === 'energy' ? wob : 0);
        const frac = f.anim(`${b.kind}.v`, b.v / b.max, 10);
        f.sprite(b.kind === 'energy' ? 'ui.icon.energy' : 'ui.icon.health', bx, by - 1);
        f.panel({ x: bx + 13, y: by, w: barW, h: 10 }, 'bar.frame');
        const fw = Math.max(0, Math.round((barW - 4) * Math.max(0, Math.min(1, frac))));
        if (fw > 0) f.panel({ x: bx + 15, y: by + 2, w: Math.max(7, fw), h: 6 }, b.kind === 'energy' ? 'bar.energy' : 'bar.health');
        if (b.kind === 'energy' && low) {
          const a = 0.25 + 0.25 * Math.sin(lowT * 6);
          f.draw.rect(bx + 15, by + 2, barW - 4, 6, c.color('vermilion.2', a));
        }
        const label = b.kind === 'energy' ? 'Energy' : 'Health';
        f.hit(`bar.${b.kind}`, { x: bx, y: by - 2, w: barW + 14, h: 13 }, { focusable: false, tip: `{b}${label}{/b} ${Math.round(b.v)} / ${Math.round(b.max)}${b.kind === 'energy' && low ? '\n{c:vermilion.1}You are flagging — eat something or rest.{/c}' : ''}` });
      });
      // buffs: a row of icons with minutes left
      const buffs = p.buffs ?? [];
      if (buffs.length) {
        const by = f.touch ? y + bars.length * rowH + 2 : y - 22;
        let bx = x + barW + 13 - Math.min(6, buffs.length) * 17 + 3;
        for (const b of buffs.slice(0, 6)) {
          const r = { x: bx, y: by, w: 16, h: 20 };
          f.panel({ x: bx, y: by, w: 16, h: 14 }, 'dark');
          f.sprite(BUFF_ICON[b.stat] ?? 'ui.icon.info', bx + 2, by + 1);
          const left = formatMinutes(b.left);
          const blink = b.left <= 30 && Math.sin(f.age * 6) < 0;
          f.text(left.split(' ')[0], bx + 8, by + 14, { font: 'small', color: 'paper.4', outline: 'ink.0', align: 'center', alpha: blink ? 0.45 : 1 });
          const src = sourceName(game, b.source);
          f.hit(`buff.${b.source}.${b.stat}`, r, { focusable: false, tip: `{b}${statLabel(b.stat)} ${b.amount >= 0 ? '+' : ''}${b.amount}{/b}\n${formatMinutes(b.left)} left${src ? `\n{c:ink.1}from ${src}{/c}` : ''}` });
          bx += 17;
        }
        if (f.touch) c.layout.rightTop = Math.max(c.layout.rightTop, by + 22);
      }
      if (f.touch) c.layout.rightTop = Math.max(c.layout.rightTop, y + bars.length * rowH);
    },
  };
}

function sourceName(game: Game, source: string): string {
  const m = /^(?:food|drink|item):(.+)$/.exec(source);
  if (m) return game.content?.items?.find(m[1])?.name ?? m[1];
  return source.replace(/[_.:]/g, ' ');
}

/** True if a rect collides with the touch controls (used by elements that might sit near them). */
export function hitsTouchControls(f: UiFrame, game: Game, r: Rect): boolean {
  if (!f.touch) return false;
  return (game.ui.touchLayout?.reserved ?? []).some((q) => overlaps(q, r));
}
