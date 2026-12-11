/**
 * The crafting screen (one screen, themed per station) and the bag picker for machines. Immediate-mode: all UI state
 * lives in `CraftView` (local, cosmetic); every change goes through the `crafting.craft` / `crafting.load` actions.
 * `CraftView.draw(f, area)` is shared by the modal screen and the menu's "Craft" tab.
 */
import type { Game } from '@/core/game';
import type { RecipeDef } from '@/core/schema/craft';
import type { ItemDef } from '@/core/schema/item';
import type { UiFrame } from '@/core/ui';
import type { ItemStack, Quality, Rect, RGBA } from '@/core/types';
import type { WorldObject } from '@/core/world';
import { ingredientLabel, itemName } from './logic';
import { maxCraftable, planCraft, takeSources, type CraftPlan, type Source } from './plan';
import { findStation, gatherSources, stationAccepts, unlockHint, type CraftArgs, type CraftResult } from './recipes';
import { captionFont, inputHint } from '@/systems/menu/item-grid';

interface Theme {
  title: string; sub: string; frame: string; inner: string; head: string; accent: string; accent2: string;
  icon: string; sfx: { id: string; pitch: number; at: number }[]; verb: string;
}
export const THEMES: Record<string, Theme> = {
  workbench: { title: 'Workbench', sub: 'Saw, vise and a tin of nails', frame: 'wood', inner: 'paper', head: 'paper.4', accent: 'wood.3', accent2: 'straw.3', icon: 'ui.icon.hammer', verb: 'Craft',
    sfx: [{ id: 'tool.pick', pitch: 1.5, at: 0 }, { id: 'tool.pick', pitch: 1.7, at: 0.12 }, { id: 'tool.pick', pitch: 1.6, at: 0.24 }] },
  kitchen: { title: 'Kitchen', sub: 'Two fire mouths and a heavy pot', frame: 'panel', inner: 'paper', head: 'ink.0', accent: 'vermilion.3', accent2: 'amber.3', icon: 'ui.icon.health', verb: 'Cook',
    sfx: [{ id: 'water.bubbles', pitch: 1.6, at: 0 }, { id: 'water.bubbles', pitch: 1.9, at: 0.18 }] },
  tea_table: { title: 'Tea Table', sub: 'Clay pot, three cups, a quiet minute', frame: 'paper', inner: 'paper', head: 'ink.0', accent: 'tea.3', accent2: 'tea.5', icon: 'ui.icon.leaf', verb: 'Brew',
    sfx: [{ id: 'tool.water', pitch: 1.3, at: 0 }, { id: 'tool.water', pitch: 1.1, at: 0.3 }] },
  campfire: { title: 'Campfire', sub: 'Smoke in your eyes, supper on a stick', frame: 'dark', inner: 'paper', head: 'paper.4', accent: 'ember.3', accent2: 'amber.4', icon: 'ui.icon.lantern', verb: 'Cook',
    sfx: [{ id: 'water.bubbles', pitch: 1.2, at: 0 }, { id: 'tool.axe', pitch: 1.8, at: 0.2 }] },
  hand: { title: 'Handcraft', sub: 'Whatever you can make with two hands', frame: 'panel', inner: 'paper', head: 'ink.0', accent: 'amber.3', accent2: 'straw.3', icon: 'ui.icon.craft', verb: 'Craft',
    sfx: [{ id: 'ui.confirm', pitch: 1, at: 0 }] },
};
/** The menu's ItemGrid widget, when that module exists (optional: never a hard import of another system). */
interface ItemGridMod {
  itemGrid(f: UiFrame, o: { id: string; items: readonly (ItemStack | null)[]; x: number; y: number; cols: number; pitch?: number; selected?: number | null;
    tip?(s: ItemStack, i: number): string | null; decorate?(f: UiFrame, r: Rect, i: number, s: ItemStack | null): void }): { clicked: number; hovered: number; focused: number };
  slotPitch(f: Pick<UiFrame, 'touch'>): number;
}
const ITEM_GRID: ItemGridMod | null = (Object.values(import.meta.glob('../menu/item-grid.ts', { eager: true }))[0] as ItemGridMod | undefined) ?? null;

const themeOf = (station: string): Theme => THEMES[station] ?? { ...THEMES.hand, title: station.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) };

const GROUP_FALLBACK: Record<string, string> = { craft: 'misc', cook: 'dishes', brew: 'teas' };
export const groupOf = (r: RecipeDef): string => r.group ?? GROUP_FALLBACK[r.kind] ?? 'misc';
const label = (g: string) => g.replace(/[._]/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

interface FlyAnim { t: number; item: string; qty: number; quality: Quality; froms: { x: number; y: number; id: string }[]; to: { x: number; y: number }; station: string; sfxDone: number[]; popped: boolean }

export interface CraftDeps {
  game: Game;
  craft(a: CraftArgs): Promise<CraftResult>;
  knows(recipe: string): boolean;
  /** Times the local player made a recipe. */
  made?(recipe: string): number;
}

export class CraftView {
  station = 'hand';
  uid: number | undefined;
  tab = 0;
  canMake = false;
  sel: string | null = null;
  qty = 1;
  picks: Record<string, Record<number, string>> = {};
  anim: FlyAnim | null = null;
  busy = false;
  msg: { text: string; t: number; bad: boolean } | null = null;
  private cache: { key: string; list: RecipeDef[] } | null = null;
  private sparks: { x: number; y: number; vx: number; vy: number; t: number }[] = [];

  constructor(private readonly d: CraftDeps) {}

  open(station: string, uid?: number): void {
    this.station = station; this.uid = uid; this.qty = 1; this.anim = null; this.msg = null; this.busy = false;
    const list = this.recipes();
    if (!this.sel || !list.some((r) => r.id === this.sel)) this.sel = list.find((r) => this.d.knows(r.id))?.id ?? list[0]?.id ?? null;
    this.tab = 0;
  }

  /** Recipes made at this station (content order, grouped). */
  recipes(): RecipeDef[] {
    const all = this.d.game.content.recipes.all();
    const key = `${this.station}:${all.length}`;
    if (this.cache?.key !== key) {
      const list = all.filter((r) => stationAccepts(this.station, r));
      const groups: string[] = [];
      for (const r of list) if (!groups.includes(groupOf(r))) groups.push(groupOf(r));
      list.sort((a, b) => groups.indexOf(groupOf(a)) - groups.indexOf(groupOf(b)));
      this.cache = { key, list };
    }
    return this.cache.list;
  }

  private stationObj(): WorldObject | null {
    const g = this.d.game;
    if (this.station === 'hand' || !g.world) return null;
    try { return findStation(g, g.player, this.station, this.uid); } catch { return null; }
  }

  // ------------------------------------------------------------------------------------------------ draw
  draw(f: UiFrame, A: Rect, modal = true): void {
    const g = this.d.game;
    const th = themeOf(this.station);
    const st = this.stationObj();
    const { sources } = gatherSources(g, g.player, st);
    const list = this.recipes();
    const groups: string[] = [];
    for (const r of list) if (!groups.includes(groupOf(r))) groups.push(groupOf(r));
    const tabs = ['All', ...groups.map(label)];
    if (this.tab >= tabs.length) this.tab = 0;

    // Frame + header
    if (modal) f.panel(A, th.frame);
    this.drawHeaderDeco(f, A, th);
    const pad = 6;
    const hy = A.y + 5;
    const dark = th.frame === 'wood' || th.frame === 'dark';
    // screen title in the `title` font like every other screen (F-19); on wood/dark a shadow, on paper plain ink
    f.sprite(th.icon, A.x + pad + 2, hy + 2);
    f.text(th.title, A.x + pad + 18, hy, { font: 'title', color: th.head, shadow: dark ? 'ink.0' : undefined });
    const tw = f.measure(th.title, { font: 'title' }).w;
    const cap = captionFont(g, f);
    // "Can make" filter: a full-height row target on touch (M-12: was 74x14)
    const cbW = f.touch ? 84 : 74, cbH = f.touch ? 18 : 14;
    const cbX = A.x + A.w - cbW - (modal ? (f.touch ? 28 : 24) : 6);
    if (A.w > 360 && A.x + pad + 24 + tw + f.measure(th.sub, { font: 'small' }).w < cbX - 6) f.text(th.sub, A.x + pad + 24 + tw, hy + 6, { font: 'small', color: dark ? 'paper.2' : 'ink.2' });
    this.canMake = f.checkbox('canmake', { x: cbX, y: hy - (f.touch ? 2 : 1), w: cbW, h: cbH }, '', this.canMake);
    f.text('Can make', cbX + 16, hy + (cap === 'body' ? 1 : 2) + (f.touch ? 1 : 0), { font: cap, color: th.head });
    if (modal) f.closeButton?.({ x: A.x + A.w - 20, y: A.y + 3, w: 16, h: 16 });

    const top = A.y + (f.touch ? 24 : 22);
    const leftW = Math.floor((A.w - pad * 3) * 0.5);
    const L: Rect = { x: A.x + pad, y: top, w: leftW, h: A.y + A.h - pad - top };
    const R: Rect = { x: L.x + L.w + pad, y: top, w: A.x + A.w - pad - (L.x + L.w + pad), h: L.h };

    // Left: category chips + recipe grid
    f.panel(L, 'inset');
    const chipsH = this.drawChips(f, { x: L.x + 3, y: L.y + 3, w: L.w - 6, h: 30 }, tabs, th);
    const listR: Rect = { x: L.x + 2, y: L.y + chipsH + 5, w: L.w - 4, h: L.h - chipsH - 7 };
    const visible = list.filter((r) => (this.tab === 0 || groupOf(r) === groups[this.tab - 1])
      && (!this.canMake || this.canMakeNow(r, sources)));
    this.drawGrid(f, listR, visible, sources, th);

    // Right: detail
    f.panel(R, th.inner);
    const sel = list.find((r) => r.id === this.sel) ?? null;
    if (sel) this.drawDetail(f, R, sel, sources, th, st);
    else f.text('Nothing to make here yet.', R.x + R.w / 2, R.y + R.h / 2 - 4, { align: 'center', color: 'ink.2' });

    this.drawAnim(f, th);
  }

  private drawHeaderDeco(f: UiFrame, A: Rect, th: Theme): void {
    const d = f.draw;
    const C = (n: string, a = 1): RGBA => { const c = this.d.game.ui.color(n); return [c[0], c[1], c[2], a]; };
    const y = A.y + (f.touch ? 21 : 20);
    // A thin accent rule under the header, themed per station.
    d.rect(A.x + 6, y, A.w - 12, 1, C(th.accent, 0.9));
    if (this.station === 'workbench') {
      for (let x = A.x + 10; x < A.x + A.w - 10; x += 24) d.rect(x, y - 1, 2, 2, C('stone.4'));
    } else if (this.station === 'kitchen' || this.station === 'campfire') {
      const t = this.d.game.now;
      for (let i = 0; i < 7; i++) {
        const ph = (t * 0.6 + i * 0.37) % 1;
        const x = A.x + A.w * 0.35 + i * 9 + Math.sin(t * 2 + i) * 2;
        d.rect(Math.round(x), Math.round(y - 2 - ph * 14), 1, 1, C(i % 2 ? th.accent2 : th.accent, 1 - ph));
      }
    } else if (this.station === 'tea_table') {
      const t = this.d.game.now;
      for (let i = 0; i < 3; i++) {
        const ph = (t * 0.25 + i / 3) % 1;
        d.rect(Math.round(A.x + A.w * 0.42 + i * 6 + Math.sin(t + i * 2) * 3), Math.round(y - 3 - ph * 12), 2, 1, C('mist.4', (1 - ph) * 0.8));
      }
    }
  }

  private chipOff = 0;
  /** One row of category chips; scrolls sideways with arrow buttons when there are more than fit. */
  private drawChips(f: UiFrame, r: Rect, tabs: string[], th: Theme): number {
    // touch: chips and arrows reach the 18 px target (M-12: chips were 16 tall, arrows 11x16)
    const h = f.touch ? 18 : 13;
    const cf = captionFont(this.d.game, f);
    const widths = tabs.map((t) => Math.max(f.touch ? 20 : 0, f.measure(t, { font: cf }).w + (f.touch ? 12 : 10)));
    const total = widths.reduce((a, b) => a + b + 2, 0);
    const scroll = total > r.w;
    const aw = scroll ? (f.touch ? 19 : 12) : 0;
    const inner = { x: r.x + aw, w: r.w - aw * 2 };
    // Keep the selected chip in view.
    if (this.tab < this.chipOff) this.chipOff = this.tab;
    const fits = (from: number, to: number) => widths.slice(from, to + 1).reduce((a, b) => a + b + 2, 0) <= inner.w;
    while (this.chipOff < this.tab && !fits(this.chipOff, this.tab)) this.chipOff++;
    if (!scroll) this.chipOff = 0;
    let x = inner.x;
    let last = this.chipOff;
    for (let i = this.chipOff; i < tabs.length; i++) {
      const w = widths[i];
      if (x + w > inner.x + inner.w) break;
      last = i;
      const on = this.tab === i;
      const hit = f.hit(`chip${i}`, { x, y: r.y, w, h }, { focusable: true });
      const C = this.d.game.ui.color(on ? th.accent : hit.hovered || hit.focused ? 'paper.2' : 'paper.3');
      f.draw.rect(x, r.y, w, h, [C[0], C[1], C[2], 1]);
      if (on) f.draw.rect(x, r.y + h - 2, w, 2, [0, 0, 0, 0.18]);
      f.text(tabs[i], x + w / 2, r.y + Math.floor((h - (cf === 'body' ? 9 : 6)) / 2), { font: cf, align: 'center', color: on ? 'paper.4' : 'ink.1' });
      if (hit.clicked && !on) { this.tab = i; this.d.game.audio?.sfx('ui.tab', { local: true }); }
      x += w + 2;
    }
    if (scroll) {
      const prev = f.hit('chipPrev', { x: r.x, y: r.y, w: aw - 1, h }, { tip: 'Previous' });
      const next = f.hit('chipNext', { x: r.x + r.w - aw + 1, y: r.y, w: aw - 1, h }, { tip: 'Next' });
      f.sprite('ui.arrow.left', r.x + Math.floor((aw - 1 - 8) / 2), r.y + Math.floor((h - 8) / 2), { alpha: this.tab > 0 ? 1 : 0.35 });
      f.sprite('ui.arrow.right', r.x + r.w - aw + 1 + Math.floor((aw - 1 - 8) / 2), r.y + Math.floor((h - 8) / 2), { alpha: this.tab < tabs.length - 1 ? 1 : 0.35 });
      if (prev.clicked && this.tab > 0) { this.tab--; this.d.game.audio?.sfx('ui.tab', { local: true }); }
      if (next.clicked && this.tab < tabs.length - 1) { this.tab++; this.d.game.audio?.sfx('ui.tab', { local: true }); if (this.tab > last) this.chipOff++; }
    }
    return h;
  }

  /** "Can make one now?" per recipe, cached until any source's slots change. */
  private canCache = new Map<string, boolean>();
  private canKey: readonly unknown[] = [];
  canMakeNow(rc: RecipeDef, sources: readonly Source[]): boolean {
    const refs = sources.map((s) => s.slots);
    if (refs.length !== this.canKey.length || refs.some((r, i) => r !== this.canKey[i])) { this.canCache.clear(); this.canKey = refs; }
    const k = `${rc.id}|${JSON.stringify(this.picks[rc.id] ?? {})}`;
    let v = this.canCache.get(k);
    if (v === undefined) { v = this.d.knows(rc.id) && planCraft(rc, 1, sources, this.d.game.content.items, this.picks[rc.id] ?? {}).ok; this.canCache.set(k, v); }
    return v;
  }

  private drawGrid(f: UiFrame, r: Rect, list: RecipeDef[], sources: readonly Source[], th: Theme): void {
    const g = this.d.game;
    const ig = ITEM_GRID && g.systems.has('menu') ? ITEM_GRID : null;
    const pitch = ig ? ig.slotPitch(f) + 1 : f.touch ? 21 : 20, size = pitch - 1;
    const cols = Math.max(1, Math.floor((r.w - 8) / pitch));
    // Group sections only on the "All" tab.
    const rows: ({ kind: 'head'; text: string } | { kind: 'row'; items: RecipeDef[] })[] = [];
    let cur = '';
    let row: RecipeDef[] = [];
    for (const rc of list) {
      const gname = groupOf(rc);
      if (this.tab === 0 && gname !== cur) { if (row.length) rows.push({ kind: 'row', items: row }); row = []; rows.push({ kind: 'head', text: label(gname) }); cur = gname; }
      row.push(rc);
      if (row.length === cols) { rows.push({ kind: 'row', items: row }); row = []; }
    }
    if (row.length) rows.push({ kind: 'row', items: row });
    const cf = captionFont(g, f);
    const hh = cf === 'body' ? 12 : 10;
    const contentH = rows.reduce((n, e) => n + (e.kind === 'head' ? hh : pitch), 0) + 2;
    const off = f.scrollBegin('grid', r, contentH);
    let y = r.y + off + 1;
    const its = g.content.items;
    const decorate = (rc: RecipeDef, x: number, yy: number) => {
      if (!this.d.knows(rc.id)) {
        const def = its.find(rc.output.id);
        f.draw.sprite(def?.sprite ?? `item.${rc.output.id}`, x + Math.floor((size - 16) / 2), yy + Math.floor((size - 16) / 2), { tint: [0.12, 0.1, 0.16], alpha: 0.55 });
        const c = g.ui.color('ink.1');
        f.draw.rect(x + size - 6, yy + size - 5, 4, 3, [c[0], c[1], c[2], 0.9]);
        f.draw.rect(x + size - 5, yy + size - 7, 2, 2, [c[0], c[1], c[2], 0.9]);
      } else if (!this.canMakeNow(rc, sources)) {
        f.draw.rect(x + 1, yy + 1, size - 2, size - 2, [0.95, 0.92, 0.85, 0.42]);
      } else {
        const c = g.ui.color(th.accent);
        f.draw.rect(x + 2, yy + 2, 3, 3, [c[0], c[1], c[2], 1]);
      }
    };
    const tip = (rc: RecipeDef) => (this.d.knows(rc.id) ? `{b}${itemName(its, { id: rc.output.id })}{/b}` : `{c:ink.2}???{/c}
${unlockHint(g, rc)}`);
    const pick = (rc: RecipeDef) => { if (this.sel !== rc.id) { this.sel = rc.id; this.qty = 1; g.audio?.sfx('ui.hover', { local: true }); } };
    let rowN = 0;
    for (const e of rows) {
      if (e.kind === 'head') { f.text(e.text, r.x + 4, y + 2, { font: cf, color: 'ink.2' }); y += hh; continue; }
      rowN++;
      if (y + size < r.y || y > r.y + r.h) { y += pitch; continue; }
      const stacks = e.items.map((rc) => (this.d.knows(rc.id) ? { id: rc.output.id, qty: rc.output.qty ?? 1 } : null));
      if (ig) {
        const res = ig.itemGrid(f, {
          id: `rg${rowN}`, items: stacks, x: r.x + 3, y, cols, pitch,
          selected: Math.max(-1, e.items.findIndex((rc) => rc.id === this.sel)),
          tip: (_s, i) => tip(e.items[i]),
          decorate: (_f, sr, i) => decorate(e.items[i], sr.x, sr.y),
        });
        const hit = res.clicked >= 0 ? res.clicked : res.focused;
        if (hit >= 0 && e.items[hit]) pick(e.items[hit]);
        // Unknown recipes are empty slots to the grid: long-press / hover still explains how to learn them.
        if (res.hovered >= 0 && !stacks[res.hovered]) f.tooltip(tip(e.items[res.hovered]));
      } else {
        e.items.forEach((rc, i) => {
          const x = r.x + 3 + i * pitch;
          const res = f.slot(`r:${rc.id}`, { x, y, w: size, h: size }, stacks[i], { selected: this.sel === rc.id, tip: false });
          decorate(rc, x, y);
          if (res.clicked || res.focused) pick(rc);
          if (res.hovered || res.focused) f.tooltip(tip(rc));
        });
      }
      y += pitch;
    }
    if (!list.length) f.text(this.canMake ? 'Nothing you can make right now.' : 'No recipes here yet.', r.x + r.w / 2, r.y + 20, { align: 'center', font: cf, color: 'ink.2', wrap: r.w - 8 });
    f.scrollEnd();
  }

  private drawDetail(f: UiFrame, R: Rect, rc: RecipeDef, sources: readonly Source[], th: Theme, st: WorldObject | null): void {
    const g = this.d.game;
    const its = g.content.items;
    const def = its.find(rc.output.id);
    const cf = captionFont(g, f);
    const known = this.d.knows(rc.id);
    const x = R.x + 6;
    let y = R.y + 6;
    // Output preview
    const boxX = x, boxY = y;
    f.panel({ x: boxX, y: boxY, w: 36, h: 36 }, 'slot');
    const pop = f.anim('craft:pop', this.anim && this.anim.popped ? 1 : 0, 18);
    const sc = 2;
    if (known) {
      const bump = this.anim && this.anim.popped ? 1 + Math.max(0, 1 - this.anim.t * 1.6) * 0.35 * pop : 1;
      const s = Math.max(1, Math.round(sc * bump));
      f.item({ id: rc.output.id, qty: 1 }, boxX + 18 - 8 * s, boxY + 18 - 8 * s, { scale: s, qty: false });
    } else {
      f.draw.sprite(def?.sprite ?? `item.${rc.output.id}`, boxX + 2, boxY + 2, { scale: 2, tint: [0.12, 0.1, 0.16], alpha: 0.6 });
    }
    const plan = planCraft(rc, this.qty, sources, its, this.picks[rc.id] ?? {});
    const nameW = R.w - 54;
    f.text(known ? `{b}${def?.name ?? rc.output.id}{/b}${(rc.output.qty ?? 1) > 1 ? ` ×${rc.output.qty}` : ''}` : '{b}???{/b}', x + 42, y + 2, { color: 'ink.0', wrap: nameW });
    const sub = `${label(groupOf(rc))}${def && def.price > 0 ? `  -  sells for ${def.price.toLocaleString('en-US')} chimes` : ''}`;
    f.text(sub, x + 42, y + 14, { font: 'small', color: 'ink.2' });
    if (known && (rc.kind === 'cook' || rc.kind === 'brew') && plan.ok && plan.quality > 0) f.sprite(`ui.quality.${plan.quality}`, x + 42, y + 22);
    y += 40;
    if (!known) {
      f.text(`{c:ink.2}Not yet learned.{/c}\n${unlockHint(g, rc)}`, x, y, { font: 'small', wrap: R.w - 12, color: 'ink.1', lineHeight: 9 });
      return;
    }
    // Description + food stats
    if (def?.description) {
      const lay = f.text(def.description, x, y, { font: 'small', wrap: R.w - 12, color: 'ink.1', lineHeight: 8 });
      y += Math.min(lay.h, 24) + 2;
    }
    const food = foodLine(def);
    if (food) { f.text(food, x, y, { font: 'small', color: 'tea.1', wrap: R.w - 12 }); y += 9; }

    // Ingredients
    const bottomH = 22;
    const ingR: Rect = { x: R.x + 2, y, w: R.w - 4, h: R.y + R.h - bottomH - 2 - y };
    const rowH = (p: (typeof plan.parts)[number]) => (p.ing.tag && p.options.length > 1 ? 30 : 19);
    const contentH = plan.parts.reduce((n, p) => n + rowH(p), 0);
    const off = f.scrollBegin('ings', ingR, contentH);
    let iy = ingR.y + off;
    const froms: { x: number; y: number; id: string }[] = [];
    plan.parts.forEach((p, i) => {
      const id = p.takes[0]?.id ?? p.ing.id ?? p.options[0]?.id;
      const enough = p.have >= p.need;
      const icon: ItemStack | null = id ? { id, qty: 1 } : null;
      if (icon) f.item(icon, x - 2, iy + 1, { qty: false });
      else f.sprite('ui.icon.info', x + 1, iy + 3);
      froms.push({ x: x + 6, y: iy + 9, id: id ?? '' });
      const nm = p.ing.id ? itemName(its, { id: p.ing.id }) : ingredientLabel(its, { ...p.ing, qty: 0 }).replace(/^0 /, '');
      f.text(nm, x + 17, iy + 1, { font: 'body', color: 'ink.0', wrap: R.w - 64 });
      f.text(`×${p.need}`, R.x + R.w - 8, iy + 1, { align: 'right', color: 'ink.0' });
      f.text(`have ${Math.min(p.have, 9999)}`, R.x + R.w - 8, iy + 10, { align: 'right', font: cf, color: enough ? 'tea.1' : 'vermilion.2' });
      const srcs = takeSources(p, sources).filter((s) => s.label !== 'bag');
      if (srcs.length) f.text(`${srcs.reduce((n, s) => n + s.qty, 0)} from chest${srcs.length > 1 ? 's' : ''}`, x + 17, iy + 10, { font: 'small', color: 'indigo.3' });
      else if (p.ing.tag && p.options.length === 1) f.text(itemName(its, { id: p.options[0].id }), x + 17, iy + 10, { font: 'small', color: 'ink.2' });
      // Tag ingredient with several candidates: tap to choose which item gets used.
      if (p.ing.tag && p.options.length > 1) {
        const chosen = this.picks[rc.id]?.[i] ?? p.takes[0]?.id;
        p.options.slice(0, Math.floor((R.w - 30) / 17)).forEach((o, k) => {
          const ox = x + 17 + k * 17, oy = iy + 11;
          const res = f.slot(`pick:${i}:${o.id}`, { x: ox, y: oy, w: 16, h: 16 }, { id: o.id, qty: o.qty }, { selected: chosen === o.id });
          if (res.clicked) { (this.picks[rc.id] ??= {})[i] = o.id; g.audio?.sfx('ui.click', { local: true }); }
        });
      }
      iy += rowH(p);
    });
    f.scrollEnd();
    if (!plan.parts.length) f.text('Needs nothing at all.', x, y + 2, { font: 'small', color: 'ink.2' });

    // Bottom bar: stepper, max, craft
    const by = R.y + R.h - bottomH;
    const max = maxCraftable(rc, sources, its, this.picks[rc.id] ?? {});
    const bh = f.touch ? 20 : 18;
    if (f.button('minus', { x, y: by, w: 18, h: bh }, '', { icon: 'ui.icon.minus', tip: 'Fewer', disabled: this.qty <= 1 })) this.qty = Math.max(1, this.qty - 1);
    f.text(`${this.qty}`, x + 31, by + Math.floor((bh - 8) / 2), { align: 'center', color: 'ink.0' });
    if (f.button('plus', { x: x + 44, y: by, w: 18, h: bh }, '', { icon: 'ui.icon.plus', tip: 'More', disabled: this.qty >= Math.max(1, max) })) this.qty = Math.min(99, this.qty + 1);
    if (f.button('max', { x: x + 64, y: by, w: 26, h: bh }, 'Max', { tip: `Make as many as you can (${max})`, disabled: max <= 1 })) this.qty = Math.max(1, max);
    if (this.qty > Math.max(1, max) && !this.busy && !this.anim) this.qty = Math.max(1, max);
    const cw = Math.max(48, R.x + R.w - 6 - (x + 94));
    const can = plan.ok && !this.busy;
    if (f.button('craft', { x: R.x + R.w - 6 - cw, y: by, w: cw, h: bh }, th.verb, { disabled: !can, tip: can ? `${th.verb} ${this.qty}` : 'Missing ingredients' })) {
      void this.doCraft(rc, plan, froms, { x: boxX + 18, y: boxY + 18 }, st);
    }
    if (this.msg && this.d.game.now - this.msg.t < 2.2) {
      f.text(this.msg.text, R.x + R.w / 2, by - (cf === 'body' ? 11 : 9), { align: 'center', font: cf, color: this.msg.bad ? 'vermilion.2' : 'tea.1' });
    } else {
      const chests = sources.length - 1;
      const made = this.d.made?.(rc.id) ?? 0;
      const parts = [chests > 0 ? `Bag + ${chests} chest${chests > 1 ? 's' : ''} nearby` : 'From your bag'];
      if (made) parts.push(`made ${made}×`);
      if ((rc.kind === 'cook' || rc.kind === 'brew') && plan.ok) parts.push(['plain', 'fine', 'superb', 'radiant'][plan.quality] + ' quality');
      f.text(parts.join('  -  '), R.x + R.w / 2, by - (cf === 'body' ? 11 : 9), { align: 'center', font: cf, color: 'ink.2' });
    }
  }

  private async doCraft(rc: RecipeDef, plan: CraftPlan, froms: { x: number; y: number; id: string }[], to: { x: number; y: number }, st: WorldObject | null): Promise<void> {
    const g = this.d.game;
    this.busy = true;
    const times = plan.times;
    try {
      const res = await this.d.craft({ recipe: rc.id, station: this.station, uid: st?.uid, times, picks: this.picks[rc.id] ?? {} });
      this.anim = { t: 0, item: res.item, qty: res.qty, quality: res.quality, froms: froms.filter((p) => p.id), to, station: this.station, sfxDone: [], popped: false };
      this.msg = { text: res.fromChests ? `${res.qty} made  -  ${res.fromChests} taken from chests` : `${res.qty} made`, t: g.now, bad: false };
    } catch (e) {
      this.msg = { text: (e as Error).message || 'Could not make that.', t: g.now, bad: true };
      g.audio?.sfx('ui.error', { local: true });
    } finally {
      this.busy = false;
    }
  }

  /** Ingredients fly into the output box, the product pops with sparkles; station sfx along the way. */
  private drawAnim(f: UiFrame, th: Theme): void {
    const a = this.anim;
    if (!a) return;
    const g = this.d.game;
    a.t += f.dt;
    const FLY = a.station === 'tea_table' ? 0.55 : 0.32;
    th.sfx.forEach((s, i) => { if (a.t >= s.at && !a.sfxDone.includes(i)) { a.sfxDone.push(i); g.audio?.sfx(s.id, { local: true, pitch: s.pitch, vary: 0.05, volume: 0.8 }); } });
    if (a.t < FLY) {
      const k = Math.min(1, a.t / FLY);
      const e = k * k * (3 - 2 * k);
      for (const p of a.froms) {
        const x = p.x + (a.to.x - p.x) * e, y = p.y + (a.to.y - p.y) * e - Math.sin(e * Math.PI) * 14;
        f.item({ id: p.id, qty: 1 }, Math.round(x - 8), Math.round(y - 8), { alpha: 1 - e * 0.4, qty: false });
      }
      if (a.station === 'tea_table') {
        // A short pour: an amber stream from above into the cup box.
        const tea = g.ui.color('amber.3'), clay = g.ui.color('clay.1'), clayLt = g.ui.color('clay.2');
        const px = a.to.x + 6, py = a.to.y - 25;              // pot body (tilted toward the cup)
        f.draw.rect(px, py, 12, 7, [clay[0], clay[1], clay[2], 1]);
        f.draw.rect(px + 1, py - 2, 10, 2, [clayLt[0], clayLt[1], clayLt[2], 1]);
        f.draw.rect(px + 4, py - 4, 3, 2, [clay[0], clay[1], clay[2], 1]);
        f.draw.rect(px - 4, py + 2, 4, 2, [clay[0], clay[1], clay[2], 1]); // spout
        const len = Math.min(14, Math.max(0, k * 34 - 2));
        if (len > 0) f.draw.rect(a.to.x + 1, py + 3, 2, len, [tea[0], tea[1], tea[2], 0.95]);
        if (len >= 14) for (let i = 0; i < 3; i++) {
          const ph = (a.t * 5 + i / 3) % 1;
          f.draw.rect(Math.round(a.to.x + 2 + (i - 1) * 4 * ph), Math.round(py + 16 - ph * 4), 1, 1, [tea[0], tea[1], tea[2], 1 - ph]);
        }
      }
    } else if (!a.popped) {
      a.popped = true;
      g.audio?.sfx('harvest.pop', { local: true, pitch: 1.15 });
      for (let i = 0; i < 14; i++) {
        const ang = (i / 14) * Math.PI * 2 + Math.random() * 0.4;
        const sp = 30 + Math.random() * 40;
        this.sparks.push({ x: a.to.x, y: a.to.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 20, t: 0 });
      }
    }
    const sparkleFrames = g.sprites?.frames?.('fx.sparkle')?.length ?? 0;
    for (const s of this.sparks) {
      s.t += f.dt; s.x += s.vx * f.dt; s.y += s.vy * f.dt; s.vy += 80 * f.dt; s.vx *= 0.96;
      const al = Math.max(0, 1 - s.t / 0.7);
      if (al <= 0) continue;
      if (sparkleFrames > 1) {
        f.sprite('fx.sparkle', Math.round(s.x) - 4, Math.round(s.y) - 4, { frame: Math.min(sparkleFrames - 1, Math.floor((s.t / 0.7) * sparkleFrames)), alpha: al });
      } else {
        const C = g.ui.color(s.t < 0.2 ? 'paper.4' : th.accent2);
        f.draw.rect(Math.round(s.x), Math.round(s.y), 2, 2, [C[0], C[1], C[2], al]);
      }
    }
    // A soft ring that expands from the product box on the pop.
    if (a.popped) {
      const k = Math.min(1, (a.t - FLY) / 0.35);
      if (k < 1) {
        const C = g.ui.color(th.accent);
        const rr = 18 + k * 16, al = (1 - k) * 0.8;
        const x0 = Math.round(a.to.x - rr), y0 = Math.round(a.to.y - rr), d = Math.round(rr * 2);
        f.draw.rect(x0, y0, d, 1, [C[0], C[1], C[2], al]); f.draw.rect(x0, y0 + d - 1, d, 1, [C[0], C[1], C[2], al]);
        f.draw.rect(x0, y0, 1, d, [C[0], C[1], C[2], al]); f.draw.rect(x0 + d - 1, y0, 1, d, [C[0], C[1], C[2], al]);
      }
    }
    this.sparks = this.sparks.filter((s) => s.t < 0.7);
    if (a.popped && a.t > FLY + 0.9) this.anim = null;
  }
}

/** "+45 energy · +18 health · Speed +1 (8h)" for edible outputs. */
export function foodLine(def: ItemDef | undefined): string | null {
  const e = def?.edible;
  if (!e) return null;
  const parts = [`{i:ui.icon.energy} +${e.energy}`];
  if (e.health) parts.push(`{i:ui.icon.health} +${e.health}`);
  for (const b of e.buffs ?? []) parts.push(`${b.stat.replace(/^\w/, (c) => c.toUpperCase())} ${b.amount > 0 ? '+' : ''}${b.amount} (${b.minutes >= 60 ? `${Math.round(b.minutes / 60)}h` : `${b.minutes}m`})`);
  return parts.join('  ');
}

// ------------------------------------------------------------------------------------------------ machine picker

export interface PickerArgs { map: string; uid: number; title: string; options: { slot: number; stack: ItemStack }[] }

/** Small modal: "Put what in the Withering Rack?" with one slot per option. */
export function pickerScreen(game: Game, load: (a: { map: string; uid: number; slot: number }) => Promise<unknown>) {
  let args: PickerArgs | null = null;
  return {
    id: 'crafting.picker',
    pause: false,
    onOpen(a: PickerArgs) { args = a; },
    draw(f: UiFrame) {
      if (!args) { f.close(); return; }
      const n = args.options.length;
      const pitch = f.touch ? 24 : 22;
      const cols = Math.min(8, n);
      const w = Math.min(f.safe.w - 8, Math.max(170, cols * pitch + 20, f.measure(`{b}${args.title}{/b}`).w + 44));
      const h = 46 + Math.ceil(n / 8) * pitch;
      const r = { x: Math.round(f.safe.x + (f.safe.w - w) / 2), y: Math.round(f.safe.y + (f.safe.h - h) / 2), w, h };
      f.panel(r, 'panel');
      f.text(`{b}${args.title}{/b}`, r.x + w / 2, r.y + 8, { align: 'center', color: 'ink.0' });
      f.closeButton?.({ x: r.x + w - 19, y: r.y + 3, w: 16, h: 16 });
      args.options.forEach((o, i) => {
        const x = r.x + Math.round((w - cols * pitch) / 2) + (i % 8) * pitch, y = r.y + 26 + Math.floor(i / 8) * pitch;
        const res = f.slot(`opt${i}`, { x, y, w: pitch - 2, h: pitch - 2 }, o.stack);
        if (i === 0 && f.age < 0.05) f.focus(`opt${i}`);
        if (res.clicked) {
          const a = args!;
          void load({ map: a.map, uid: a.uid, slot: o.slot }).catch((e) => game.ui.toast((e as Error).message, { kind: 'bad' }));
          f.close(o.slot);
        }
      });
      f.text(inputHint(game, f, { kbm: 'Click what to put in', touch: 'Tap what to put in', pad: 'Press A on what to put in' }), r.x + w / 2, r.y + h - 11, { align: 'center', font: 'small', color: 'ink.2' });
    },
  };
}
