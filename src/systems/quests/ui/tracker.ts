/** Compact HUD tracker (top-left): tracked quest title + up to two open objectives with animated progress ticks. */
import type { Rect } from '@/core/types';
import type { HudElement, UiFrame } from '@/core/ui';
import type { QuestsRuntime } from '../index';
import { objectiveLabel } from '../objectives';
import { col, disc, kindIcon } from './common';
import { ellipsize } from './journal';
import { publishHudRect } from '@/systems/menu/hud-slots';

const overlaps = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

export function trackerHud(rt: QuestsRuntime, open: (quest: string) => void): HudElement {
  /** Cosmetic only: last seen values and pulse timers per objective. */
  const last = new Map<string, number>();
  const pulse = new Map<string, number>();
  return {
    id: 'quests.tracker',
    order: 30,
    visible: () => !!rt.game.player && rt.game.ui?.hud.visible !== false,
    draw(f: UiFrame) {
      const { engine, game } = rt;
      const id = rt.tracked();
      if (!id) return;
      const def = engine.def(id);
      if (!def) return;
      const prog = engine.progress(id);
      const openIdx: number[] = [];
      def.objectives.forEach((_o, i) => { if (prog[i]!.value < prog[i]!.total) openIdx.push(i); });
      const shown = openIdx.slice(0, 2);

      // detect advances -> pulse
      prog.forEach((p, i) => {
        const k = `${id}.${i}`;
        const prev = last.get(k);
        if (prev !== undefined && p.value > prev) { pulse.set(k, 0.9); game.audio?.sfx?.('ui.coin', { volume: 0.35, pitch: 1.4, local: true }); }
        last.set(k, p.value);
      });
      for (const [k, t] of pulse) { const n = t - f.dt; if (n <= 0) pulse.delete(k); else pulse.set(k, n); }

      const w = f.touch ? 150 : 136;
      const lineH = f.touch ? 11 : 10;
      // the current goal is the most important line on the HUD: wrap it onto a second line instead of cutting it
      // ("Look inside the stone toad by…"); only a third line is ellipsized (qa-ui text-fit)
      const rows = shown.map((i) => {
        const p = prog[i]!;
        const count = p.total > 1 ? `${p.value}/${p.total}` : '';
        const cw = count ? f.measure(count, { font: 'small' }).w : 0;
        const avail = w - 22 - cw - 6;
        let label = objectiveLabel(def.objectives[i]!, game.content);
        let th = f.measure(label, { font: 'small', wrap: avail }).h;
        if (th > 14) { label = ellipsize(f, label, avail * 2 - 14, 'small'); th = Math.min(14, f.measure(label, { font: 'small', wrap: avail }).h); }
        return { i, count, cw, avail, label, rh: th > 7 ? th + 4 : lineH };
      });
      const h = 15 + rows.reduce((a, r) => a + r.rh, 0) + (shown.length ? 3 : 0);
      let x = 4, y = 4;
      for (const r of game.ui?.touchLayout?.reserved ?? []) {
        if (f.touch && overlaps({ x, y, w, h }, r)) y = r.y + r.h + 2;
      }
      const slide = f.anim(`trk.in.${id}`, 1, 8);
      x = Math.round(x - (1 - slide) * (w + 8));
      const rect: Rect = { x, y, w, h };
      publishHudRect(game, 'quests.tracker', { x: 4, y, w, h });
      const hit = f.hit('quests.tracker', rect, { tip: 'Open the journal' });
      if (hit.clicked) open(id);
      f.panel(rect, 'dark');
      if (hit.hovered) f.draw.rect(x + 2, y + 2, w - 4, h - 4, col(game, 'paper.4', 0.08));
      const iy = y + 2;
      if (def.kind === 'main') disc(f, x + 9, iy + 6, 6, col(game, 'straw.3', 0.3 + 0.2 * Math.sin(game.now * 3)));
      f.sprite(kindIcon(def.kind), x + 3, iy);
      f.text(ellipsize(f, def.title, w - 22), x + 18, y + 4, { color: 'paper.4', shadow: 'ink.0' });
      let ly = y + 15;
      for (const row of rows) {
        const { i, count, cw } = row;
        const p = prog[i]!;
        const k = `${id}.${i}`;
        const pt = pulse.get(k) ?? 0;
        // tick box
        f.draw.rect(x + 6, ly + 2, 5, 5, col(game, 'paper.3', 0.9));
        f.draw.rect(x + 7, ly + 3, 3, 3, col(game, 'indigo.1', 1));
        f.text(row.label, x + 14, ly + 1, { font: 'small', color: 'paper.3', wrap: row.avail });
        if (count) {
          const bump = pt > 0 ? Math.round(Math.sin((0.9 - pt) * 12) * 2 * (pt / 0.9)) : 0;
          if (pt > 0) f.draw.rect(x + w - 6 - cw - 2, ly - 1 + bump, cw + 4, 9, col(game, 'straw.3', 0.35 * (pt / 0.9)));
          f.text(count, x + w - 6, ly + 1 + bump, { font: 'small', color: pt > 0 ? 'straw.4' : 'paper.4', align: 'right' });
          // hairline progress under the row
          const frac = f.anim(`trk.bar.${k}`, p.value / p.total, 8);
          f.draw.rect(x + 14, ly + row.rh - 2, Math.round((w - 20) * frac), 1, col(game, pt > 0 ? 'straw.3' : 'tea.4', 0.8));
        }
        ly += row.rh;
      }
    },
  };
}
