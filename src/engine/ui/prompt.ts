/**
 * World-anchored interaction prompt ("[E] Talk") for the local player's current target. Shows the glyph for the
 * current input mode: key name (keyboard), pad button (gamepad), tap icon (touch). Pops in/out with a spring.
 */
import type { IInput } from '@/core/services';
import { springStep, type Spring } from './anim';
import type { UiRuntime } from './runtime';
import type { UiFrameImpl } from './widgets';

const KEY_NAMES: Record<string, string> = {
  Space: 'Space', Enter: 'Enter', Tab: 'Tab', Escape: 'Esc', ShiftLeft: 'Shift', ShiftRight: 'Shift',
  ControlLeft: 'Ctrl', ControlRight: 'Ctrl', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
  Mouse0: 'LMB', Mouse2: 'RMB', Backquote: '`',
};
const PAD_NAMES: Record<string, [string, string]> = {
  Pad0: ['A', 'leaf.3'], Pad1: ['B', 'vermilion.2'], Pad2: ['X', 'sky.0'], Pad3: ['Y', 'straw.3'],
  Pad4: ['LB', 'stone.3'], Pad5: ['RB', 'stone.3'], Pad6: ['LT', 'stone.3'], Pad7: ['RT', 'stone.3'], Pad9: ['≡', 'stone.3'],
};

/** Human label for a binding code ('KeyE' -> 'E', 'Digit1' -> '1'). */
export function keyLabel(code: string): string {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  return KEY_NAMES[code] ?? code;
}

/** The glyph to show for an action in an input mode. */
export function glyphFor(input: Pick<IInput, 'bindings'> | undefined, action: string, mode: IInput['mode']): { kind: 'key' | 'pad' | 'tap'; label: string; color: string } {
  if (mode === 'touch') return { kind: 'tap', label: '', color: 'paper.4' };
  let codes: string[] = [];
  try { codes = (input?.bindings() as Record<string, string[]> | undefined)?.[action] ?? []; } catch { codes = []; }
  if (mode === 'gamepad') {
    for (const c of codes) { const p = PAD_NAMES[c]; if (p) return { kind: 'pad', label: p[0], color: p[1] }; }
    return { kind: 'pad', label: 'A', color: 'leaf.3' };
  }
  const key = codes.find((c) => c.startsWith('Key')) ?? codes.find((c) => !c.startsWith('Pad') && !c.startsWith('Stick') && !c.startsWith('Mouse')) ?? codes[0];
  return { kind: 'key', label: key ? keyLabel(key) : 'E', color: 'paper.4' };
}

export class PromptBubble {
  text: string | null = null;
  wx = 0;
  wy = 0;
  private shown: string | null = null;
  private readonly vis: Spring = { x: 0, v: 0 };
  private glyph: ReturnType<typeof glyphFor> | null = null;
  private glyphMode = '';
  private glyphAge = 0;

  constructor(private readonly rt: UiRuntime) {}

  set(text: string | null, wx?: number, wy?: number): void {
    this.text = text ? String(text) : null;
    if (wx !== undefined && Number.isFinite(wx)) this.wx = wx;
    if (wy !== undefined && Number.isFinite(wy)) this.wy = wy;
    if (this.text) this.shown = this.text;
  }

  draw(f: UiFrameImpl, input: IInput | undefined, worldToUi: ((x: number, y: number) => { x: number; y: number }) | null, hidden: boolean): void {
    const target = this.text && !hidden ? 1 : 0;
    const v = springStep(this.vis, target, 18, f.dt);
    if (v < 0.03 || !this.shown || !worldToUi) return;
    const mode = this.rt.inp.mode;
    this.glyphAge++;
    if (!this.glyph || this.glyphMode !== mode || this.glyphAge > 60) { this.glyph = glyphFor(input, 'interact', mode); this.glyphMode = mode; this.glyphAge = 0; }
    let p: { x: number; y: number };
    try { p = worldToUi(this.wx, this.wy); } catch { return; }
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return;
    const g = this.glyph;
    const sk = this.rt.skin, d = f.draw;
    const tw = f.measure(this.shown).w;
    const gw = g.kind === 'tap' ? 11 : g.kind === 'pad' ? (g.label.length > 1 ? 15 : 11) : Math.max(11, f.measure(g.label, { font: 'small' }).w + 6);
    const art = sk.isArt('prompt');
    const tail = art ? (sk.meta('ui.prompt')?.tail as [number, number] | undefined) : undefined;
    const content = art ? sk.meta('ui.prompt')?.content : undefined;
    const ct = Array.isArray(content) ? (content as number[]) : [4, 3, 4, typeof content === 'number' ? content : 3];
    const w = gw + tw + 12, h = art ? 13 + ct[1] + ct[3] - 2 : 15;
    const lift = Math.round((1 - v) * 5);
    const x = Math.round(tail ? p.x - Math.min(tail[0], w / 2) : p.x - w / 2);
    const y = Math.round(p.y - (tail ? tail[1] + 1 : h + 3) - 3 + lift);
    const td = d as unknown as { alpha: number };
    const a0 = td.alpha;
    td.alpha = a0 * Math.min(1, v);
    sk.panel(d, x, y, w, h, 'prompt');
    if (!tail) {
      const tc = sk.ca('ink.1', 0.9);
      d.rect(Math.round(p.x) - 2, y + h, 5, 1, tc); d.rect(Math.round(p.x) - 1, y + h + 1, 3, 1, tc); d.rect(Math.round(p.x), y + h + 2, 1, 1, tc);
    }
    const gx = x + 3, gy = y + (art ? ct[1] : 2);
    if (g.kind === 'key') {
      if (sk.hasSprite('ui.key')) d.nine('ui.key', gx, gy - 1, gw, 13);
      else { sk.round(d, gx, gy, gw, 11, sk.c('paper.4')); d.rect(gx, gy + 10, gw, 1, sk.c('paper.1')); }
      f.text(g.label, gx + Math.floor(gw / 2), gy + 3, { font: 'small', color: 'ink.0', align: 'center' });
    } else if (g.kind === 'pad') {
      sk.round(d, gx, gy, gw, 11, sk.c('ink.0'));
      sk.round(d, gx + 1, gy + 1, gw - 2, 9, sk.c(g.color));
      f.text(g.label, gx + Math.floor(gw / 2), gy + 3, { font: 'small', color: 'paper.4', align: 'center' });
    } else if (sk.hasSprite('ui.icon.tap')) d.sprite('ui.icon.tap', gx, gy);
    else {
      // finger tap: ring + dot
      const c = sk.c('paper.4');
      d.rect(gx + 3, gy, 5, 1, c); d.rect(gx + 3, gy + 10, 5, 1, c); d.rect(gx, gy + 3, 1, 5, c); d.rect(gx + 10, gy + 3, 1, 5, c);
      d.rect(gx + 1, gy + 1, 2, 2, c); d.rect(gx + 8, gy + 1, 2, 2, c); d.rect(gx + 1, gy + 8, 2, 2, c); d.rect(gx + 8, gy + 8, 2, 2, c);
      d.rect(gx + 4, gy + 4, 3, 3, sk.c('amber.3'));
    }
    f.text(this.shown, gx + gw + 4, gy + 1, { color: art ? 'ink.0' : 'paper.4' });
    td.alpha = a0;
  }
}
