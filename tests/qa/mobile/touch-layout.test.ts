import { describe, expect, it } from 'vitest';
import { computeTouchLayout } from '@/engine/ui/touch';
import type { Rect } from '@/core/types';

// iPhone 14 landscape: UI 506x234 at scale 5 (k = 1.668 CSS px per UI px); notch 47 CSS px each side, home bar 21.
const W = 506, H = 234;
const INS = { top: 0, right: 29, bottom: 13, left: 29 };
const inside = (r: Rect) => r.x >= INS.left && r.x + r.w <= W - INS.right && r.y + r.h <= H - INS.bottom;

describe('touch layout respects safe-area insets (qa-mobile)', () => {
  it('keeps stick, buttons and hotbar strip out of the notch and the home-indicator band', () => {
    for (const side of ['left', 'right'] as const) {
      const L = computeTouchLayout(W, H, undefined, side, INS);
      for (const r of [L.stick, L.use, L.interact, L.menu, L.hotbar]) expect(inside(r), `${side} ${JSON.stringify(r)}`).toBe(true);
      for (const r of L.extras ?? []) expect(inside(r)).toBe(true);
    }
  });
  it('the stick zone still reaches the screen edge', () => {
    expect(computeTouchLayout(W, H, undefined, 'left', INS).stickZone.x).toBe(0);
    const R = computeTouchLayout(W, H, undefined, 'right', INS).stickZone;
    expect(R.x + R.w).toBe(W);
  });
  it('without insets the layout is unchanged', () => {
    const a = computeTouchLayout(W, H, undefined, 'left');
    const b = computeTouchLayout(W, H, undefined, 'left', { top: 0, right: 0, bottom: 0, left: 0 });
    expect(b).toEqual(a);
    expect(a.use.x + a.use.w).toBe(W - 10);
    expect(a.hotbar.y).toBe(H - 26);
  });
});
