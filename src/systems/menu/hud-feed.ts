/**
 * Left-side HUD: badge chips for menu tabs with something new (mail, quests …; tap opens that tab) and the item-get
 * feed ("+3 Turnip" slips with icons that slide in, merge repeats and fade).
 */
import { hudInsets, hudRect } from './hud-slots';
import type { ItemStack } from '@/core/types';
import type { HudElement } from '@/core/ui';
import type { MenuCtx } from './ctx';
import { badge } from './draw-util';

interface FeedEntry { id: string; quality: number; qty: number; age: number; bump: number; key: number }

const LIFE = 3.6;
const MAX = 5;

export interface Feed { push(stack: ItemStack): void; readonly entries: readonly FeedEntry[] }

export function feedHud(c: MenuCtx): { el: HudElement; feed: Feed } {
  const entries: FeedEntry[] = [];
  let seq = 0;
  const feed: Feed = {
    entries,
    push(stack) {
      if (!stack || stack.qty <= 0) return;
      const q = stack.quality ?? 0;
      const hit = entries.find((e) => e.id === stack.id && e.quality === q && e.age < LIFE - 0.4);
      if (hit) { hit.qty += stack.qty; hit.age = Math.min(hit.age, 0.25); hit.bump = 1; return; }
      entries.unshift({ id: stack.id, quality: q, qty: stack.qty, age: 0, bump: 0, key: seq++ });
      if (entries.length > MAX) entries.length = MAX;
    },
  };
  const el: HudElement = {
    id: 'menu.feed', order: 40,
    visible: () => c.active,
    draw(f) {
      // badge chips (tabs reporting something new), right-to-left beside the clock plaque; tap opens that tab
      let bx = c.layout.badgeRight - 2;
      for (const tab of c.tabs.list()) {
        const n = c.tabs.badge(tab);
        if (n <= 0) continue;
        bx -= 22;
        const r = { x: bx, y: 14, w: 20, h: 18 };
        f.panel(r, 'slim');
        f.sprite(tab.icon, bx + 4, r.y + 3);
        badge(f, c, bx + 12, r.y - 3, n, Math.sin(f.age * 3) * 0.5 + 0.5);
        if (f.hit(`badge.${tab.id}`, r, { focusable: false, tip: `{b}${tab.title}{/b} • ${n} new` }).clicked) c.openMenu(tab.id);
      }
      // the feed: desktop bottom-left stacking upwards; touch top-left under the quest tracker (the stick owns the
      // bottom-left). Drawn without hit areas so it never blocks a thumb.
      for (let i = entries.length - 1; i >= 0; i--) {
        entries[i].age += f.dt;
        entries[i].bump = Math.max(0, entries[i].bump - f.dt * 5);
        if (entries[i].age > LIFE) entries.splice(i, 1);
      }
      const x0 = 4 + (f.touch ? hudInsets(c.game).left : 0);
      const down = f.touch;
      const trk = down ? hudRect(c.game, 'quests.tracker') : null;
      let y = down ? (trk ? trk.y + trk.h + 4 : 6) : f.h - 26 - 3 - 6 - 18;
      const toast = c.game.sprites?.has('ui.toast') ?? false;
      // touch: never draw a slip over the stick or any touch control (fix-polish): stop above the first reserved rect
      // under the feed column (the oldest slips simply wait off-screen until they expire)
      let floor = Infinity;
      if (down) {
        const L = c.game.ui.touchLayout;
        for (const r of [...(L?.reserved ?? []), ...(L ? [L.stick] : [])]) if (r.x < x0 + 170 && r.x + r.w > x0 && r.y > y) floor = Math.min(floor, r.y - 2);
      }
      for (const e of entries) {
        if (down && y + 19 > floor) break;
        const name = c.name({ id: e.id, qty: 1 });
        const label = `{c:moss.1}+${e.qty}{/c} ${name}`;
        const w = Math.min(170, f.measure(label).w + 32);
        const inK = Math.min(1, e.age / 0.22);
        const ease = 1 - Math.pow(1 - inK, 3);
        const out = e.age > LIFE - 0.45 ? (e.age - (LIFE - 0.45)) / 0.45 : 0;
        const slide = c.reduceMotion() ? 0 : Math.round((1 - ease) * -(w + 8) - out * 12);
        const alpha = Math.max(0, Math.min(1, inK * 1.4) * (1 - out));
        const x = x0 + slide;
        const pop = c.reduceMotion() ? 0 : Math.round(e.bump * 2);
        if (alpha > 0.05) {
          f.draw.rect(x + 2, y + 18, w - 4, 1, c.color('ink.0', 0.25 * alpha));
          if (toast) f.draw.nine('ui.toast', x, y - pop, w, 18, { alpha });
          else f.draw.rect(x, y - pop, w, 18, c.color('paper.3', alpha * 0.9));
          f.item({ id: e.id, qty: 1, ...(e.quality ? { quality: e.quality as 1 | 2 | 3 } : {}) }, x + 7, y + 1 - pop, { alpha, qty: false });
          f.text(label, x + 26, y + 5 - pop, { color: 'ink.0', alpha });
        }
        y += down ? 20 : -20;
      }
    },
  };
  return { el, feed };
}
