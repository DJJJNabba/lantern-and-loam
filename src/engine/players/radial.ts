/**
 * Gamepad quick-select: hold RB (hotbar_next) for 0.3 s to open a radial of the 12 hotbar slots around the avatar,
 * point with either stick, release RB to pick. A quick RB tap still steps to the next slot. Drawn as a HUD element.
 */
import type { Game } from '@/core/game';
import type { UiFrame } from '@/core/ui';
import type { Vec2 } from '@/core/types';
import { HOTBAR_SIZE } from './stores';

export const RADIAL_HOLD = 0.3;

export class Radial {
  open = false;
  /** Seconds open (spring-in). */
  age = 0;
  /** Highlighted slot, or -1 (centre = keep). */
  pick = -1;

  /** Slot under a stick vector (12 sectors clockwise from the top), or -1 inside the dead zone. */
  static slotFor(v: Vec2, dead = 0.5): number {
    if (Math.hypot(v.x, v.y) < dead) return -1;
    const a = Math.atan2(v.x, -v.y); // 0 = up, clockwise
    const k = Math.round(((a + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2 / HOTBAR_SIZE)) % HOTBAR_SIZE;
    return k;
  }

  draw(f: UiFrame, game: Game, selected: number): void {
    if (!this.open) return;
    const p = game.player;
    let cx = f.w / 2, cy = f.h / 2;
    try {
      const e = p.entity;
      const u = game.renderer.worldToUi(e.x, e.y - 14);
      if (Number.isFinite(u.x) && Number.isFinite(u.y)) { cx = u.x; cy = u.y; }
    } catch { /* centre */ }
    const k = Math.min(1, this.age / 0.12);
    const rad = 46 * (0.6 + 0.4 * k);
    f.draw.rect(0, 0, f.w, f.h, [0, 0, 0, 0.18 * k]);
    for (let i = 0; i < HOTBAR_SIZE; i++) {
      const a = (i / HOTBAR_SIZE) * Math.PI * 2;
      const x = Math.round(cx + Math.sin(a) * rad - 10), y = Math.round(cy - Math.cos(a) * rad - 10);
      const st = p.inventory.get(i);
      const on = i === this.pick, cur = i === selected;
      f.panel({ x, y, w: 20, h: 20 }, on ? 'slot.selected' : 'slot');
      if (st) f.item(st, x + 2, y + 2, { alpha: k });
      if (cur && !on) f.draw.rect(x + 8, y + 21, 4, 1, game.ui.color('amber.3'));
    }
    const sel = this.pick >= 0 ? p.inventory.get(this.pick) : null;
    if (sel) {
      const name = game.content?.items?.find(sel.id)?.name ?? sel.id;
      f.text(name, Math.round(cx), Math.round(cy + rad + 14), { align: 'center', color: 'paper.4', outline: 'ink.0' });
    }
  }
}
