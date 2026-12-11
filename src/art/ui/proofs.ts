/**
 * UI skin proofs (Node tool, not loaded by the game):
 *   npx vite-node src/art/ui/proofs.ts            -> .scratch/art-ui/proof-*.png (1x and 3x)
 * Composes the skin with the real fonts over the reference scenes: HUD day/night, inventory, dialogue, shop, touch
 * controls (506x234), title logo on dusk, and a nine-slice stress sheet. Uses a software UiDraw (SoftCanvas) whose
 * `nine` tiles edges/centre exactly like the WebGL renderer.
 */
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { readPng, writePng } from '../../../tools/png';
import type { BakedSprite, SpriteSource } from '@/core/art';
import type { RGBA } from '@/core/types';
import { palette } from '@/art/palette';
import { SoftCanvas } from '@/engine/ui/font/soft-blit';
import { FontRegistry } from '@/engine/ui/font/registry';
import { drawRichText } from '@/engine/ui/font/draw';
import { measureText } from '@/engine/ui/font/layout';
import { setColorResolver } from '@/engine/ui/font/colors';
import type { DrawTextOptions, LayoutOptions } from '@/engine/ui/font/types';

const ROOT = resolve(import.meta.dirname ?? '.', '../../..');
const OUT = '.scratch/art-ui';

// ------------------------------------------------------------------------------------------- sprites (lazy)
const sources = new Map<string, SpriteSource>();
function findArt(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(dir)) { const p = join(dir, e); if (statSync(p).isDirectory()) findArt(p, out); else if (e.endsWith('.art.ts')) out.push(p); }
  return out;
}
for (const f of findArt(join(ROOT, 'src', 'art')).sort()) {
  try {
    const mod = await import(/* @vite-ignore */ '/' + relative(ROOT, f).replace(/\\/g, '/'));
    for (const s of mod.default as SpriteSource[]) if (s?.id && !sources.has(s.id)) sources.set(s.id, s);
  } catch (e) { console.warn('proofs: skip', relative(ROOT, f), (e as Error).message); }
}
const baked = new Map<string, BakedSprite>();
const spriteMap = new Proxy(baked, {
  get(target, prop) {
    if (prop === 'get') return (id: string) => {
      if (!target.has(id) && sources.has(id)) { try { target.set(id, sources.get(id)!.bake()); } catch (e) { console.warn('bake', id, (e as Error).message); sources.delete(id); } }
      return target.get(id);
    };
    const v = Reflect.get(target, prop);
    return typeof v === 'function' ? v.bind(target) : v;
  },
});
const get = (id: string): BakedSprite | undefined => spriteMap.get(id);
const has = (id: string): boolean => sources.has(id);
const pick = (...ids: string[]): string => ids.find(has) ?? ids[ids.length - 1];

const fontReg = new FontRegistry([]);
for (const id of ['font.body', 'font.small', 'font.title']) { const b = get(id); if (b) fontReg.register(b); }

const palFn = (i: number): RGBA => [palette.rgba[i * 4] / 255, palette.rgba[i * 4 + 1] / 255, palette.rgba[i * 4 + 2] / 255, 1];
const C = (name: string): RGBA => { const i = palette.names[name]; return i === undefined ? [1, 0, 1, 1] : palFn(i); };
setColorResolver((n) => (palette.names[n] === undefined ? undefined : C(n)));

// ------------------------------------------------------------------------------------------- canvas with true nine-slice
class Proof extends SoftCanvas {
  constructor(w: number, h: number) { super(w, h, spriteMap as unknown as Map<string, BakedSprite>, palFn); }
  px(x: number, y: number, idx: number, a: number): void {
    if (!idx || x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const c = palFn(idx);
    this.rect(x, y, 1, 1, [c[0], c[1], c[2], a]);
  }
  override nine(id: string, x: number, y: number, w: number, h: number): void {
    const s = get(id);
    if (!s) { this.missing.add(id); this.rect(x, y, w, h, [1, 0, 1, 0.6]); return; }
    const f = s.frames[0], sl = s.meta?.slice;
    if (!sl) { this.sprite(id, x, y, { scaleX: w / s.w, scaleY: h / s.h }); return; }
    let [l, t, r, b] = sl;
    if (l + r > w) { const k = w / (l + r); l = Math.floor(l * k); r = Math.floor(r * k); }
    if (t + b > h) { const k = h / (t + b); t = Math.floor(t * k); b = Math.floor(b * k); }
    const mw = f.w - sl[0] - sl[2], mh = f.h - sl[1] - sl[3];
    const mapX = (v: number): number => v < l ? v : v >= w - r ? f.w - (w - v) : sl[0] + ((v - l) % Math.max(1, mw));
    const mapY = (v: number): number => v < t ? v : v >= h - b ? f.h - (h - v) : sl[1] + ((v - t) % Math.max(1, mh));
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const sx = mapX(i), sy = mapY(j), p = sy * f.w + sx;
      this.px(x + i, y + j, f.idx[p], f.alpha ? f.alpha[p] / 255 : 1);
    }
  }
  text(s: string, x: number, y: number, o: LayoutOptions & DrawTextOptions = {}): { w: number; h: number } {
    return drawRichText(this, s, x, y, o, fontReg);
  }
  measure(s: string, o: LayoutOptions = {}): number { return measureText(s, o, fontReg).w; }
  /** World background from a reference mock (drawn at 3x), downsampled to 1x and cropped. */
  world(file: string, ox: number, oy: number): void {
    const p = join(ROOT, 'src/art/reference/preview', file);
    if (!existsSync(p)) { this.fill(C('grass.3')); return; }
    const img = readPng(p);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const sx = (x + ox) * 3 + 1, sy = (y + oy) * 3 + 1;
      if (sx >= img.w || sy >= img.h) continue;
      const k = (sy * img.w + sx) * 4, d = (y * this.w + x) * 4;
      this.rgba[d] = img.rgba[k]; this.rgba[d + 1] = img.rgba[k + 1]; this.rgba[d + 2] = img.rgba[k + 2]; this.rgba[d + 3] = 255;
    }
  }
  dim(a = 0.45): void { this.rect(0, 0, this.w, this.h, [C('indigo.0')[0], C('indigo.0')[1], C('indigo.0')[2], a]); }
  save(name: string, scale = 3): void { writePng(`${OUT}/${name}.png`, this.w, this.h, this.rgba, 1); writePng(`${OUT}/${name}@${scale}x.png`, this.w, this.h, this.rgba, scale); }
}

// ------------------------------------------------------------------------------------------- widgets used by the mocks
const ITEMS = [
  pick('item.hoe', 'item.tool_hoe', 'ref.item.wooden_hoe'), pick('item.watering_can', 'ref.item.clay_jar'),
  pick('item.black_tea', 'ref.item.tea_leaf'), pick('item.copper_ore', 'ref.item.copper_ore'), pick('item.turnip', 'ref.item.turnip'),
  pick('item.butter', 'ref.item.bun'), pick('item.cheese', 'ref.item.bun'), pick('item.cave_pearl', 'ref.item.gem'),
  pick('item.copper_bar', 'ref.item.copper_ore'), pick('item.comb_honey', 'ref.item.clay_jar'),
];
const qty = (c: Proof, n: number, x: number, y: number, size = 18): void => {
  const s = String(n), w = c.measure(s, { font: 'small' });
  c.text(s, x + size - 1 - w, y + size - 7, { font: 'small', color: 'paper.4', outline: 'ink.0' });
};
function slotItem(c: Proof, style: string, x: number, y: number, item: string | null, n = 0, size = 18, q = 0): void {
  c.nine(style, x, y, size, size);
  if (item) c.sprite(item, x + (size - 16) / 2, y + (size - 16) / 2);
  if (q) c.sprite(`ui.quality.${q}`, x + 1, y + size - 8);
  if (n > 1) qty(c, n, x, y, size);
}
function button(c: Proof, x: number, y: number, w: number, h: number, label: string, state = ''): void {
  c.nine(`ui.button${state ? '.' + state : ''}`, x, y, w, h);
  const tw = c.measure(label), dy = state === 'down' ? 1 : 0;
  c.text(label, x + Math.round((w - tw) / 2), y + Math.round((h - 2 - 7) / 2) - 1 + dy,
    { color: state === 'disabled' ? 'stone.2' : 'paper.4', shadow: state === 'disabled' ? undefined : 'vermilion.0' });
}
function bar(c: Proof, x: number, y: number, w: number, frac: number, fill: string, icon: string): void {
  c.sprite(icon, x, y - 1);
  c.nine('ui.bar.frame', x + 13, y, w, 10);
  const fw = Math.max(6, Math.round((w - 4) * frac));
  c.nine(fill, x + 15, y + 2, fw, 6);
}
function clock(c: Proof, x: number, y: number, face: number, sunAngle: number, day: string, time: string, weather: string): void {
  // plaque tucked behind the dial
  c.nine('ui.panel.slim', x - 50, y + 8, 60, 28);
  c.text(day, x - 45, y + 12, { font: 'body', color: 'ink.0' });
  c.text(time, x - 45, y + 23, { font: 'body', color: 'vermilion.1' });
  c.sprite('ui.clock.dial', x, y, { frame: face });
  const a = (sunAngle * Math.PI) / 180, tok = face === 2 ? 'ui.clock.moon' : 'ui.clock.sun';
  c.sprite(tok, Math.round(x + 22 + 12 * Math.cos(a) - 4.5), Math.round(y + 24 - 12 * Math.sin(a) - 4.5));
  c.sprite(`ui.icon.${weather}`, x + 16, y + 26);
}
function coins(c: Proof, x: number, y: number, n: string): void {
  c.nine('ui.coin.plaque', x, y, 60, 16);
  const w = c.measure(n);
  c.text(n, x + 60 - 5 - w, y + 4, { color: 'ink.0' });
}
function hotbar(c: Proof, cx: number, y: number, sel: number, pitch = 20): void {
  const n = 10, w = n * pitch + 6;
  const x0 = Math.round(cx - w / 2);
  c.nine('ui.hotbar.frame', x0, y, w, pitch + 6);
  const counts = [0, 0, 24, 7, 12, 3, 2, 1, 5, 4];
  for (let i = 0; i < n; i++) slotItem(c, i === sel ? 'ui.slot.selected' : 'ui.slot.hotbar', x0 + 3 + i * pitch, y + 3, ITEMS[i], counts[i], pitch, i === 4 ? 2 : i === 7 ? 3 : 0);
}

// ------------------------------------------------------------------------------------------- 1. HUD day / night
function hud(night: boolean): void {
  const c = new Proof(480, 270);
  c.world(night ? 'mock-night.png' : 'mock-day.png', 16, 8);
  clock(c, 480 - 48, 4, night ? 2 : 0, night ? 120 : 62, 'Mon. 12', night ? '9:40 pm' : '10:20 am', night ? 'weather.clear' : 'weather.cloudy');
  coins(c, 480 - 66, 52, '12,480');
  hotbar(c, 240, 270 - 30, 2);
  bar(c, 480 - 98, 270 - 46, 82, 0.72, 'ui.bar.energy', 'ui.icon.energy');
  bar(c, 480 - 98, 270 - 60, 82, 0.4, 'ui.bar.health', 'ui.icon.health');
  // toast (top-left) and world prompt
  c.nine('ui.toast', 6, 6, 132, 18);
  c.sprite(ITEMS[2], 12, 7);
  c.text('Picked up {c:tea.2}Tea Leaf{/c} ×3', 30, 10, { color: 'ink.0' });
  c.nine('ui.toast', 6, 27, 92, 18);
  c.sprite('ui.icon.quest', 13, 30);
  c.text('Quest updated', 28, 31, { color: 'ink.0' });
  // prompt bubble over the stone lantern (world x ~252-16, y ~ 70-8)
  const px = 226, py = 58;
  c.nine('ui.prompt', px, py, 58, 18);
  c.nine('ui.key', px + 4, py + 2, 11, 12);
  c.text('E', px + 8, py + 3, { color: 'ink.0' });
  c.text('Light', px + 19, py + 3, { color: 'ink.0' });
  // emote over the player
  c.sprite('ui.emote.music', 214 - 16 - 7, 166 - 8 - 32 - 15);
  c.save(night ? 'proof-hud-night' : 'proof-hud-day');
}

// ------------------------------------------------------------------------------------------- 2. inventory
function inventory(): void {
  const c = new Proof(480, 270);
  c.world('mock-day.png', 16, 8);
  c.dim(0.5);
  const X = 40, Y = 36, W = 400, H = 198;
  // tabs sit on the frame
  const tabs = ['bag', 'skills', 'social', 'map', 'craft', 'almanac', 'settings'];
  tabs.forEach((t, i) => {
    const active = i === 0;
    c.nine(active ? 'ui.tab.active' : 'ui.tab', X + 10 + i * 26, Y - (active ? 16 : 14), 24, active ? 19 : 17);
    c.sprite(`ui.icon.${t}`, X + 16 + i * 26, Y - (active ? 10 : 8));
  });
  c.nine('ui.panel', X, Y, W, H);
  c.text('Backpack', X + 12, Y + 9, { font: 'title', color: 'ink.0' });
  c.nine('ui.divider', X + 10, Y + 26, 180, 5);
  // 12 x 3 grid
  const gx = X + 12, gy = Y + 34;
  for (let j = 0; j < 3; j++) for (let i = 0; i < 12; i++) {
    const k = j * 12 + i, it = k < 10 ? ITEMS[k] : k % 4 === 0 ? ITEMS[(k * 3) % 10] : null;
    slotItem(c, k === 14 ? 'ui.slot.selected' : 'ui.slot', gx + i * 19, gy + j * 19, it, it ? (k * 7) % 30 : 0, 18, k === 3 ? 1 : k === 16 ? 3 : 0);
  }
  // character card (right) on a paper sheet
  c.nine('ui.panel.paper', X + 248, Y + 34, 140, 112);
  c.sprite(pick('ref.char.player'), X + 262, Y + 48, { scale: 2 });
  c.text('Ash', X + 320, Y + 44, { font: 'title', color: 'ink.0' });
  c.text('Ninth Step Farm', X + 320, Y + 62, { color: 'ink.1' });
  c.sprite('ui.icon.coin', X + 320, Y + 76); c.text('12,480', X + 336, Y + 77, { color: 'ink.0' });
  c.sprite('ui.icon.energy', X + 320, Y + 90); c.text('142 / 200', X + 336, Y + 91, { color: 'ink.0' });
  for (let i = 0; i < 5; i++) c.sprite(i < 3 ? 'ui.bond.full' : i === 3 ? 'ui.bond.half' : 'ui.bond.empty', X + 320 + i * 13, Y + 104);
  c.text('Wren', X + 320, Y + 120, { font: 'small', color: 'ink.1' });
  // buttons and controls
  button(c, X + 248, Y + 152, 64, 18, 'Sort');
  button(c, X + 316, Y + 152, 72, 18, 'Organise', 'hover');
  c.nine('ui.slot', X + 12, Y + 98 + 12, 18, 18); c.sprite('ui.icon.trash', X + 15, Y + 113);
  c.nine('ui.panel.dark', X + 36, Y + 110, 196, 20);
  c.sprite('ui.check.on', X + 41, Y + 114);
  c.text('Auto-stack into chests', X + 56, Y + 115, { color: 'paper.4' });
  c.nine('ui.slider.track', X + 36, Y + 142, 120, 6);
  c.sprite('ui.slider.knob', X + 36 + 70, Y + 139);
  c.text('Volume', X + 164, Y + 140, { color: 'ink.0' });
  c.nine('ui.input', X + 36, Y + 160, 120, 14);
  c.text('Ninth Step|', X + 40, Y + 162, { color: 'ink.0' });
  // tooltip tag for the selected slot
  const tx = gx + 2 * 19 + 12, ty = gy + 19 + 12;
  c.nine('ui.tooltip', tx, ty, 124, 52);
  c.text('{b}Black Tea{/b}', tx + 11, ty + 5, { color: 'ink.0' });
  c.sprite('ui.quality.3', tx + 100, ty + 6);
  c.text('Rolled, rested and fired.\nStrong and malty.', tx + 11, ty + 17, { color: 'ink.1', wrap: 108 });
  c.text('{i:ui.icon.coin} 180', tx + 11, ty + 40, { color: 'straw.0' });
  c.sprite('ui.close', X + W - 13, Y + 2);
  c.save('proof-inventory');
}

// ------------------------------------------------------------------------------------------- 3. dialogue
function dialogue(): void {
  const c = new Proof(480, 270);
  c.world('mock-day.png', 16, 8);
  const X = 40, W = 400, H = 70, Y = 270 - H - 8;
  c.nine('ui.dialogue', X, Y, W, H);
  c.nine('ui.dialogue.portrait', X + 12, Y + 6, 54, 54);
  const portrait = ['portrait.wren', 'portrait.posy', 'portrait.zz_a'].find(has);
  c.pushClip(X + 15, Y + 9, 48, 48);
  if (portrait) c.sprite(portrait, X + 15, Y + 9);
  else c.sprite('ref.char.player', X + 15, Y + 9, { scale: 2 });
  c.popClip();
  c.nine('ui.nameplate', X + 14, Y - 9, 52, 14);
  c.text('Wren', X + 40 - Math.round(c.measure('Wren') / 2), Y - 7, { color: 'paper.4' });
  c.text('Morning! Madam Crane wants the {c:vermilion.2}first-flush{/c} leaves before the mist burns off. Could you bring me three {i:' + ITEMS[2] + '} {b}tea leaves{/b} by noon?',
    X + 74, Y + 9, { color: 'ink.0', wrap: W - 74 - 18 });
  c.sprite('ui.arrow.next', X + W - 22, Y + H - 16);
  // choices box above
  const cx = X + W - 150, cy = Y - 62;
  c.nine('ui.panel.slim', cx, cy, 140, 54);
  c.nine('ui.choice.selected', cx + 5, cy + 5, 130, 14);
  c.text('Of course!', cx + 16, cy + 7, { color: 'ink.0' });
  c.nine('ui.choice', cx + 5, cy + 20, 130, 14);
  c.text('What\'s first-flush?', cx + 16, cy + 22, { color: 'ink.1' });
  c.nine('ui.choice', cx + 5, cy + 35, 130, 14);
  c.text('Maybe later.', cx + 16, cy + 37, { color: 'ink.1' });
  c.sprite('ui.cursor.hand', cx + 98, cy + 12);
  // item-get banner (top) and emotes
  c.nine('ui.banner', 150, 18, 180, 20);
  c.text('First Flush Gathered!', 240 - Math.round(c.measure('First Flush Gathered!') / 2), 22, { color: 'paper.4', shadow: 'vermilion.0' });
  c.save('proof-dialogue');
}

// ------------------------------------------------------------------------------------------- 4. shop
function shop(): void {
  const c = new Proof(480, 270);
  c.world('mock-day.png', 16, 8);
  c.dim(0.5);
  const X = 40, Y = 27, W = 400, H = 216;
  c.nine('ui.panel.wood', X, Y, W, H);
  c.nine('ui.summary.header', X + 120, Y - 8, 160, 26);
  c.text('Quince Pantry', X + 200 - Math.round(c.measure('Quince Pantry', { font: 'title' }) / 2), Y + 1, { font: 'title', color: 'paper.4', outline: 'ink.0' });
  c.nine('ui.panel', X + 8, Y + 22, 262, 186);
  const rows = [['Tea Seedling', 60], ['Turnip Seeds', 20], ['Copper Ore', 75], ['Buckwheat Flour', 50], ['Comb Honey', 120], ['Cheese', 230], ['Cave Pearl', 900]] as const;
  rows.forEach(([name, price], i) => {
    const ry = Y + 30 + i * 24, sel = i === 1;
    c.nine(sel ? 'ui.choice.selected' : 'ui.panel.paper', X + 15, ry, 236, 22);
    slotItem(c, 'ui.slot', X + 18, ry + 2, ITEMS[(i + 2) % 10]);
    c.text(name, X + 42, ry + 7, { color: 'ink.0' });
    const ps = `${price}`;
    c.text(ps, X + 236 - c.measure(ps), ry + 7, { color: i === 6 ? 'vermilion.1' : 'ink.0' });
    c.sprite('ui.icon.coin', X + 222 - c.measure(ps), ry + 5);
  });
  c.nine('ui.scroll.track', X + 256, Y + 30, 6, 170);
  c.nine('ui.scroll.thumb', X + 256, Y + 40, 6, 60);
  // detail side
  c.nine('ui.panel.paper', X + 276, Y + 22, 116, 120);
  c.sprite(ITEMS[3], X + 326, Y + 32, { scale: 1 });
  c.text('{b}Turnip Seeds{/b}', X + 284, Y + 54, { color: 'ink.0' });
  c.text('Plant in spring.\nGrows in 4 days.', X + 284, Y + 68, { color: 'ink.1', wrap: 100 });
  c.nine('ui.slot', X + 284, Y + 110, 18, 18); c.sprite('ui.icon.minus', X + 287, Y + 113);
  c.nine('ui.input', X + 305, Y + 112, 40, 14); c.text('5', X + 322, Y + 114, { color: 'ink.0' });
  c.nine('ui.slot', X + 348, Y + 110, 18, 18); c.sprite('ui.icon.plus', X + 351, Y + 113);
  button(c, X + 276, Y + 148, 116, 20, 'Buy  100');
  button(c, X + 276, Y + 170, 56, 18, 'Sell', 'down');
  button(c, X + 336, Y + 170, 56, 18, 'Gift', 'disabled');
  coins(c, X + 300, Y + 192, '12,480');
  c.sprite('ui.close', X + W - 14, Y + 3);
  c.save('proof-shop');
}

// ------------------------------------------------------------------------------------------- 5. touch 506x234
function touch(): void {
  const c = new Proof(506, 234);
  c.world('mock-day.png', 2, 30);
  clock(c, 506 - 48, 4, 1, 150, 'Fri. 26', '7:10 pm', 'weather.mist');
  coins(c, 506 - 66, 52, '980');
  hotbar(c, 253, 4, 0, 20);
  bar(c, 8, 8, 70, 0.85, 'ui.bar.energy', 'ui.icon.energy');
  // left stick
  c.sprite('ui.touch.stick.base', 18, 234 - 48 - 18);
  c.sprite('ui.touch.stick.knob', 18 + 24 - 12 + 7, 234 - 48 - 18 + 24 - 12 - 6);
  // right cluster: use (big, 2x), interact, menu
  const bx = 506 - 74, by = 234 - 74;
  c.sprite('ui.touch.btn', bx + 12, by + 14, { scale: 2 }); c.sprite('ui.touch.btn.use', bx + 12, by + 14, { scale: 2 });
  c.sprite('ui.touch.btn', bx - 26, by + 34); c.sprite('ui.touch.btn.interact', bx - 26, by + 34);
  c.sprite('ui.touch.btn', bx + 20, by - 18); c.sprite('ui.touch.btn.menu', bx + 20, by - 18);
  c.sprite('ui.tap', 200, 140);
  c.save('proof-touch');
}

// ------------------------------------------------------------------------------------------- 6. title
function title(): void {
  const c = new Proof(480, 270);
  const dusk = join(ROOT, OUT, 'dusk-bg.png');
  if (existsSync(dusk)) {
    const img = readPng(dusk);
    for (let y = 0; y < 270; y++) for (let x = 0; x < 480; x++) {
      const k = (((y + 10) * 3 + 1) * img.w + (x + 16) * 3 + 1) * 4, d = (y * 480 + x) * 4;
      c.rgba[d] = img.rgba[k]; c.rgba[d + 1] = img.rgba[k + 1]; c.rgba[d + 2] = img.rgba[k + 2]; c.rgba[d + 3] = 255;
    }
  } else c.world('mock-night.png', 16, 8);
  c.rect(0, 0, 480, 90, [C('plum.0')[0], C('plum.0')[1], C('plum.0')[2], 0.35]);
  c.sprite('ui.logo', 140, 28);
  const labels = ['New Farm', 'Continue', 'Join a Friend', 'Settings'];
  labels.forEach((l, i) => button(c, 190, 120 + i * 24, 100, 20, l, i === 0 ? 'hover' : ''));
  c.sprite('ui.cursor', 262, 132);
  c.sprite('ui.logo.small', 4, 270 - 30);
  c.text('v0.1', 480 - 26, 270 - 12, { font: 'small', color: 'paper.4', shadow: 'ink.0' });
  c.save('proof-title');
}

// ------------------------------------------------------------------------------------------- 7. nine-slice stress
function stress(): void {
  const ids = ['ui.panel', 'ui.panel.slim', 'ui.panel.paper', 'ui.panel.wood', 'ui.panel.dark', 'ui.tooltip', 'ui.dialogue', 'ui.slot', 'ui.slot.hotbar', 'ui.button', 'ui.tab.active', 'ui.toast', 'ui.prompt', 'ui.input', 'ui.choice.selected', 'ui.bar.frame', 'ui.hotbar.frame', 'ui.nameplate', 'ui.banner', 'ui.summary.header'];
  const sizes: Array<[number, number]> = [[20, 18], [37, 23], [61, 40], [101, 57]];
  const c = new Proof(20 + 270, ids.length * 62 + 10);
  c.fill(C('stone.4'));
  ids.forEach((id, k) => {
    let x = 6;
    for (const [w, h0] of sizes) {
      const s = get(id), fixedH = id.match(/nameplate|banner|header|coin|choice/) ? s?.h ?? h0 : h0;
      c.nine(id, x, 6 + k * 62, w, Math.max(fixedH, id === 'ui.prompt' ? 18 : 6));
      x += w + 6;
    }
  });
  c.save('proof-nine-stress', 2);
}

hud(false); hud(true); inventory(); dialogue(); shop(); touch(); title(); stress();
console.log('proofs written to', OUT, 'missing:', [...new Set<string>()].join(','));
