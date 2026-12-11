/**
 * UiFrameImpl: the widgets of the UiFrame contract (button, slot, checkbox, slider, tabs, textInput) on top of
 * FrameCore. Every widget works with mouse, touch, keyboard and gamepad; none needs hover.
 */
import type { ItemStack, Rect } from '@/core/types';
import type { SlotResult, UiFrame } from '@/core/ui';
import { clamp, CLOSE_TOUCH, splitH, touchTarget } from './geom';
import { FrameCore } from './frame';
import { HIT_FOCUS, HIT_SFX, HIT_SLOT } from './runtime';

const RING = 16;
const STATE_STYLES = new Map<string, [string, string, string, string]>();
function styled(style: string): [string, string, string, string] {
  let s = STATE_STYLES.get(style);
  if (!s) { s = [style, style + '.hover', style + '.down', style + '.disabled']; STATE_STYLES.set(style, s); }
  return s;
}

/** What f.drag reports while an item is being dragged. */
export interface DragInfo { readonly from: string; readonly stack: ItemStack | null }

export class UiFrameImpl extends FrameCore implements UiFrame {
  private readonly slotRing: SlotResult[] = Array.from({ length: RING }, () => ({ hovered: false, clicked: false, altClicked: false, dragStart: false, dropped: false, focused: false }));
  private slotRingI = 0;
  private readonly dragInfo: { from: string; stack: ItemStack | null } = { from: '', stack: null };
  private readonly tmp: Rect = { x: 0, y: 0, w: 0, h: 0 };

  /** The item drag in progress (any screen), or null. On the drop frame it still reports the source. */
  get drag(): DragInfo | null {
    const d = this.rt.drag;
    if (!d.active || !d.sourceId) return null;
    this.dragInfo.from = d.sourceId; this.dragInfo.stack = d.stack;
    return this.dragInfo;
  }

  // ------------------------------------------------------------------ button

  button(id: string, r: Rect, label: string, opts?: { icon?: string; disabled?: boolean; style?: string; tip?: string }): boolean {
    const dis = !!opts?.disabled;
    const ix = this.interact(id, r.x, r.y, r.w, r.h, dis ? HIT_FOCUS : HIT_FOCUS | HIT_SFX);
    const clicked = !dis && ix.clicked;
    const st = styled(opts?.style ?? 'button');
    const hot = !dis && (ix.hovered || ix.focused);
    const down = !dis && (ix.down || (ix.focused && this.rt.inp.confirm));
    const dip = Math.round(this.anim(this.L.subId(id, 1), down ? 1 : 0, 30));
    const style = dis ? st[3] : down || dip > 0 ? st[2] : hot ? st[1] : st[0];
    const x = Math.round(r.x), y = Math.round(r.y);
    this.rt.skin.panel(this.draw, x, y + dip, r.w, r.h - dip, style);
    // keyboard/pad focus ring (qa-ui): the `.hover` art alone was indistinguishable from idle, so focus was invisible
    // (review, fix-engine: steady under reduceMotion; a focused DISABLED button gets a grey ring, not the amber "go")
    if (ix.focused) {
      const sk = this.rt.skin, pulse = this.rt.reduceMotion ? 1 : 0.75 + 0.25 * Math.sin(this.L.age * 6);
      sk.frame(this.draw, x - 1, y + dip - 1, r.w + 2, r.h - dip + 2, sk.ca(dis ? 'stone.2' : 'amber.2', pulse), true);
      if (!dis) sk.frame(this.draw, x - 2, y + dip - 2, r.w + 4, r.h - dip + 4, sk.ca('amber.4', 0.45 * pulse), true);
    }
    const lift = dip > 0 ? 0 : -1;
    // content: light lettering on the lacquer plaque art, ink on the flat paper fallback
    const art = st[0] === 'button' && this.rt.skin.isArt('button');
    const color = dis ? 'stone.2' : art ? 'paper.4' : 'ink.0';
    const icon = opts?.icon && this.rt.hasSprite(opts.icon) ? opts.icon : undefined;
    const iw = icon ? 12 : 0;
    const gap = icon && label ? 3 : 0;
    // long labels (item names) end in an ellipsis instead of spilling out of the button
    if (label) label = this.fit(label, r.w - 6 - iw - gap);
    const lw = label ? this.measure(label).w : 0;
    const total = lw + iw + gap;
    let cx = x + Math.floor((r.w - total) / 2);
    const midY = y + dip + Math.floor((r.h - dip) / 2) + lift + (dip > 0 ? 0 : 1);
    if (icon) { this.sprite(icon, cx, midY - 6, { alpha: dis ? 0.45 : 1 }); cx += iw + gap; }
    if (label) this.text(label, cx, midY - 5, { color, shadow: art && !dis ? 'vermilion.0' : undefined });
    if (opts?.tip && (ix.hovered || ix.focused)) this.rt.setTooltip(this.L, opts.tip);
    if (clicked) this.rt.sfx('ui.click');
    return clicked;
  }

  // ------------------------------------------------------------------ close button

  closeButton(r?: Rect): boolean {
    const s = this.safe;
    const sz = this.touch ? 18 : 13;
    const x = Math.round(r?.x ?? s.x + s.w - sz - 6), y = Math.round(r?.y ?? s.y + 6);
    const w = r?.w ?? sz, h = r?.h ?? sz;
    // thumbs (qa-mobile): screens pass 11-16 px close rects; on touch the HIT area grows to >= 22 px around the same
    // centre, the art stays where the screen put it
    const g = this.touch && (w < CLOSE_TOUCH || h < CLOSE_TOUCH) ? touchTarget(x, y, w, h, CLOSE_TOUCH, this.w, this.h) : null;
    const ix = g ? this.interact('#close', g.x, g.y, g.w, g.h, HIT_SFX) : this.interact('#close', x, y, w, h, HIT_SFX);
    const hot = ix.hovered || ix.down;
    const sk = this.rt.skin;
    const pop = Math.round(this.anim('#close.p', ix.down ? 1 : 0, 30));
    if (sk.hasSprite('ui.close')) {
      const sz2 = this.rt.spriteSize('ui.close');
      this.draw.sprite('ui.close', x + Math.floor((w - sz2.w) / 2), y + Math.floor((h - sz2.h) / 2) + pop, hot ? { flash: 0.15 } : undefined);
    } else sk.close(this.draw, x + Math.floor((w - 11) / 2), y + Math.floor((h - 11) / 2) + pop, hot);
    if (ix.clicked) { this.rt.sfx('ui.click'); this.close(); return true; }
    return false;
  }

  // ------------------------------------------------------------------ slot

  slot(id: string, r: Rect, stack: ItemStack | null, opts?: { selected?: boolean; disabled?: boolean; ghost?: string; tip?: boolean }): SlotResult {
    const rt = this.rt, inp = rt.inp, drag = rt.drag;
    const dis = !!opts?.disabled;
    const ix = this.interact(id, r.x, r.y, r.w, r.h, HIT_FOCUS | HIT_SFX | HIT_SLOT);
    const res = this.slotRing[this.slotRingI++ % RING];
    if (ix.pressed && stack && !dis) drag.press(ix.key, id, stack, inp.px, inp.py, { touch: inp.touch, inScroll: this.currentScroll() !== null });
    const isSource = drag.active && drag.source === ix.key;
    res.hovered = ix.hovered;
    res.focused = ix.focused;
    res.clicked = !dis && ix.clicked;
    res.altClicked = !dis && ix.altClicked;
    res.dragStart = isSource && drag.startedFrame === rt.frameNo;
    const dropTarget = drag.active && !isSource && rt.hotKey === ix.key && !dis && this.L.active;
    res.dropped = dropTarget && inp.released;
    if (res.clicked || res.dropped) rt.sfx(res.dropped ? 'ui.drop' : 'ui.click', res.dropped ? 0.8 : 0.6);

    // draw
    const x = Math.round(r.x), y = Math.round(r.y);
    const sk = rt.skin, d = this.draw;
    sk.panel(d, x, y, r.w, r.h, opts?.selected ? 'slot.selected' : 'slot');
    const hot = ix.hovered || ix.focused || dropTarget;
    const glow = this.anim(this.L.subId(id, 1), hot && !dis ? 1 : 0, 22);
    if (glow > 0.02) {
      const pulse = 0.75 + 0.25 * Math.sin(this.L.age * 6);
      sk.frame(d, x, y, r.w, r.h, sk.ca(dropTarget ? 'spirit.2' : 'amber.2', glow * pulse), true);
      sk.frame(d, x + 1, y + 1, r.w - 2, r.h - 2, sk.ca('amber.4', glow * 0.5 * pulse));
    }
    const ix0 = x + Math.floor((r.w - 16) / 2), iy0 = y + Math.floor((r.h - 16) / 2);
    if (stack) {
      const lift = Math.round(this.anim(this.L.subId(id, 2), hot && !isSource ? -1 : 0, 26));
      this.item(stack, ix0, iy0 + lift, { alpha: isSource ? 0.3 : dis ? 0.5 : 1 });
    } else if (opts?.ghost) this.sprite(opts.ghost, ix0, iy0, { alpha: 0.28 });
    if (dis) d.rect(x + 1, y + 1, r.w - 2, r.h - 2, sk.ca('stone.4', 0.45));
    if (stack && opts?.tip !== false && !drag.active && (ix.hovered || ix.focused)) rt.setTooltip(this.L, rt.itemTip(stack));
    return res;
  }

  // ------------------------------------------------------------------ checkbox

  checkbox(id: string, r: Rect, label: string, value: boolean): boolean {
    const ix = this.interact(id, r.x, r.y, r.w, r.h, HIT_FOCUS | HIT_SFX);
    let v = value;
    if (ix.clicked) { v = !value; this.rt.sfx(v ? 'ui.toggle.on' : 'ui.toggle.off'); }
    const x = Math.round(r.x), y = Math.round(r.y);
    const hot = ix.hovered || ix.focused;
    if (hot) this.rt.skin.round(this.draw, x - 2, y, r.w + 4, r.h, this.rt.skin.ca('amber.4', 0.35));
    const by = y + Math.floor((r.h - 12) / 2);
    this.rt.skin.check(this.draw, x, by, v, hot);
    if (label) this.text(label, x + 16, by + 1, { color: 'ink.0' });
    return v;
  }

  // ------------------------------------------------------------------ slider

  slider(id: string, r: Rect, value: number, min: number, max: number, step?: number): number {
    const rt = this.rt, inp = rt.inp;
    const ix = this.interact(id, r.x, r.y, r.w, r.h, HIT_FOCUS | HIT_SFX, true);
    const range = max - min;
    let v = Number.isFinite(value) ? clamp(value, Math.min(min, max), Math.max(min, max)) : min;
    if (!(range > 0)) return min;
    const tx = Math.round(r.x) + 5, tw = Math.max(1, Math.round(r.w) - 10);
    const cy = Math.round(r.y + r.h / 2);
    if (rt.activeKey === ix.key && inp.down) {
      const f = clamp((inp.px - this.td.ox - tx) / tw, 0, 1);
      v = min + f * range;
      if (Math.abs(v - value) > range / 30) rt.sfx('ui.slider', 0.3);
    }
    if (ix.focused && (inp.nav === 'left' || inp.nav === 'right')) {
      const s = step && step > 0 ? step : range / 20;
      v = clamp(v + (inp.nav === 'right' ? s : -s), min, max);
      rt.sfx('ui.slider', 0.4);
    }
    if (step && step > 0) v = clamp(min + Math.round((v - min) / step) * step, min, max);
    // draw
    const sk = rt.skin, d = this.draw;
    const hot = ix.hovered || ix.focused || rt.activeKey === ix.key;
    sk.panel(d, tx - 2, cy - 3, tw + 4, 6, 'slider.track');
    const f = (v - min) / range;
    const kx = this.anim(this.L.subId(id, 1), tx + f * tw, 40);
    const fw = Math.round(kx - tx);
    if (fw > 0) { d.rect(tx - 1, cy - 2, fw + 1, 4, sk.c(hot ? 'amber.3' : 'amber.2')); d.rect(tx - 1, cy - 2, fw + 1, 1, sk.c('amber.4')); }
    sk.knob(d, Math.round(kx), cy, hot);
    return v;
  }

  // ------------------------------------------------------------------ tabs

  tabs(id: string, r: Rect, labels: (string | { icon: string; tip?: string })[], selected: number): number {
    const n = labels.length;
    if (n === 0) return selected;
    const L = this.L, rt = this.rt, inp = rt.inp;
    let sel = clamp(Math.round(Number.isFinite(selected) ? selected : 0), 0, n - 1);
    if (L.active && L.focusLayer && !L.tabsHandled && (inp.tabNext || inp.tabPrev)) {
      sel = (sel + (inp.tabNext ? 1 : n - 1)) % n;
      L.tabsHandled = true;
      rt.sfx('ui.tab', 0.6);
    }
    const cell = this.tmp;
    for (let i = 0; i < n; i++) {
      splitH(r, n, i, 1, cell);
      const sub = L.subId(id, i);
      const ix = this.interact(sub, cell.x, cell.y, cell.w, cell.h, HIT_FOCUS | HIT_SFX);
      if (ix.clicked && sel !== i) { sel = i; rt.sfx('ui.tab', 0.7); }
      const act = i === sel;
      const hot = ix.hovered || ix.focused;
      const raise = act ? 0 : 2;
      const cx = Math.round(cell.x), cy = Math.round(cell.y) + raise, ch = Math.round(cell.h) - raise;
      rt.skin.panel(this.draw, cx, cy, Math.round(cell.w), ch, act ? 'tab.active' : hot ? 'tab.hover' : 'tab');
      const lab = labels[i];
      const mid = cy + Math.floor(ch / 2);
      if (typeof lab === 'string') this.text(this.fit(lab, Math.round(cell.w) - 4), cx + Math.floor(cell.w / 2), mid - 4, { color: act ? 'ink.0' : 'wood.1', align: 'center' });
      else {
        this.sprite(lab.icon, cx + Math.floor((cell.w - 12) / 2), mid - 6, { alpha: act ? 1 : 0.75 });
        if (lab.tip && hot) rt.setTooltip(L, lab.tip);
      }
    }
    return sel;
  }

  // ------------------------------------------------------------------ text input

  textInput(id: string, r: Rect, value: string, opts?: { placeholder?: string; max?: number }): string {
    const rt = this.rt;
    const ix = this.interact(id, r.x, r.y, r.w, r.h, HIT_FOCUS | HIT_SFX);
    let editing = rt.editKey === ix.key;
    // touch: arm while the finger is on the field so its own lift focuses the native input (iOS keyboard)
    if (!editing && ix.down && rt.editArm) rt.editArm(ix.key, value ?? '', { x: r.x + this.td.ox, y: r.y + this.td.oy, w: r.w, h: r.h }, opts?.max ?? 64);
    if (!editing && ix.clicked) {
      rt.editBegin(ix.key, value ?? '', { x: r.x + this.td.ox, y: r.y + this.td.oy, w: r.w, h: r.h }, opts?.max ?? 64);
      editing = true;
      rt.sfx('ui.click', 0.6);
    }
    const out = editing ? rt.editValue() : value ?? '';
    if (editing && out !== (value ?? '')) rt.sfx('ui.type', 0.4);
    const x = Math.round(r.x), y = Math.round(r.y);
    const sk = rt.skin;
    sk.panel(this.draw, x, y, r.w, r.h, 'input');
    if (editing || ix.hovered || ix.focused) sk.frame(this.draw, x, y, r.w, r.h, sk.c(editing ? 'amber.1' : 'amber.2'), true);
    const ty = y + Math.floor((r.h - 10) / 2) + 1;
    this.pushClip(x + 2, y + 1, r.w - 4, r.h - 2);
    if (!out && !editing) {
      if (opts?.placeholder) this.text(opts.placeholder, x + 4, ty, { color: 'paper.0' });
    } else {
      const tw = out ? this.measure(out).w : 0;
      const room = r.w - 9;
      const shift = editing && tw > room ? tw - room : 0;
      if (out) this.text(out, x + 4 - shift, ty, { color: 'ink.0' });
      if (editing && Math.floor(this.L.age * 2.2) % 2 === 0) this.draw.rect(x + 5 + tw - shift, ty, 1, 9, sk.c('vermilion.2'));
    }
    this.popClip();
    return out;
  }
}
