/**
 * HUD elements of the guide (every client, local only):
 *  - `guide.hint`   the paper tag of the current hint, hung near the player / the thing / a screen edge;
 *                   tap or click it to put it away.
 *  - `guide.marker` the where-next lantern: over the target when it is on screen, at the screen edge pointing the
 *                   way otherwise (towards the exit that leads there), with the villager's portrait chip.
 */
import type { Game } from '@/core/game';
import type { Rect, RGBA } from '@/core/types';
import type { HudElement, UiFrame } from '@/core/ui';
import { hudRect } from '@/systems/menu/hud-slots';
import { drawLayout, hintText, layoutHint, type Layout } from './glyphs';
import type { GuideRuntime } from './runtime';

const TAG_MAX_W = 172;
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

function toUi(game: Game, x: number, y: number): { x: number; y: number } | null {
  try {
    const r = game.renderer as unknown as { worldToUi?(x: number, y: number): { x: number; y: number } };
    const p = r.worldToUi?.(x, y);
    return p && Number.isFinite(p.x) && Number.isFinite(p.y) ? p : null;
  } catch { return null; }
}

function rgba(game: Game, name: string, a = 1): RGBA {
  const c = game.ui.color(name);
  return [c[0], c[1], c[2], (c[3] ?? 1) * a];
}

/** Bottom-centre strip the hotbar occupies (touch layout, else the desktop tray). */
function hotbarRect(game: Game, f: UiFrame): Rect {
  const t = game.ui.touchLayout;
  if (f.touch && t) return t.hotbar;
  const w = 12 * 20 + 6;
  return { x: Math.round(f.w / 2 - w / 2), y: f.h - 30, w, h: 26 };
}

export function hintHud(rt: GuideRuntime): HudElement {
  const game = rt.game;
  let vis = 0;
  let cache: { key: string; lay: Layout } | null = null;
  let lastX = NaN, lastY = NaN;

  return {
    id: 'guide.hint', order: 45,
    visible: () => !!rt.engine.active,
    draw(f) {
      const a = rt.engine.active;
      if (!a) { vis = 0; lastX = NaN; return; }
      const target = a.ending || rt.blocked() ? 0 : 1;
      vis += (target - vis) * Math.min(1, f.dt * (target ? 10 : 14));
      if (vis < 0.04) return;
      const mode = rt.mode();
      const text = hintText(a.def.text, mode);
      const key = `${a.def.id}|${mode}|${f.w}`;
      if (!cache || cache.key !== key) cache = { key, lay: layoutHint(f, game, text, mode, TAG_MAX_W) };
      const lay = cache.lay;
      const w = lay.w + 16, h = lay.h + 9;
      const pos = place(rt, f, a.def.anchor ?? 'player', w, h);
      // glide instead of jumping when the anchor moves
      if (!Number.isFinite(lastX)) { lastX = pos.x; lastY = pos.y; }
      lastX += (pos.x - lastX) * Math.min(1, f.dt * 12); lastY += (pos.y - lastY) * Math.min(1, f.dt * 12);
      const x = Math.round(lastX), y = Math.round(lastY + (1 - vis) * 4);
      const d = f.draw as unknown as { alpha?: number };
      const a0 = d.alpha ?? 1;
      if (d.alpha !== undefined) d.alpha = a0 * Math.min(1, vis);
      f.panel({ x, y, w, h }, 'tooltip');
      // tail towards the anchor
      if (pos.tail) {
        const tx = clamp(Math.round(pos.tail.x), x + 6, x + w - 6);
        const down = pos.tail.y > y + h / 2;
        const ty = down ? y + h - 1 : y;
        for (let i = 0; i < 3; i++) {
          const yy = down ? ty + i : ty - i;
          f.draw.rect(tx - (2 - i), yy, (2 - i) * 2 + 1, 1, rgba(game, i === 2 ? 'ink.0' : 'paper.3'));
          f.draw.rect(tx - (3 - i), yy, 1, 1, rgba(game, 'ink.0')); f.draw.rect(tx + (3 - i), yy, 1, 1, rgba(game, 'ink.0'));
        }
      }
      drawLayout(f, game, lay, x + 10, y + 4, 'ink.0', Math.min(1, vis));
      // a thin ttl thread along the bottom: how long it stays
      const ttl = a.def.ttl ?? rt.engine.opts.ttl;
      const left = 1 - Math.min(1, a.age / ttl);
      f.draw.rect(x + 10, y + h - 3, Math.round((w - 16) * left), 1, rgba(game, 'amber.2', 0.55 * vis));
      if (d.alpha !== undefined) d.alpha = a0;
      if (f.hit('guide.hint.tag', { x, y, w, h }).clicked) rt.dismiss();
    },
  };
}

interface Placed { x: number; y: number; tail?: { x: number; y: number } }

function place(rt: GuideRuntime, f: UiFrame, anchor: string, w: number, h: number): Placed {
  const game = rt.game;
  const minY = (hudRect(game, 'quests.tracker')?.y ?? 0) + (hudRect(game, 'quests.tracker')?.h ?? 0) + 4;
  const fit = (x: number, y: number, tail?: { x: number; y: number }): Placed => ({ x: clamp(Math.round(x), 4, f.w - w - 4), y: clamp(Math.round(y), 4, f.h - h - 34), tail });
  if (anchor === 'edge') return fit(6, Math.max(minY, 44));
  if (anchor === 'clock') return fit(f.w - w - 6, 66);
  if (anchor === 'energy') {
    const t = game.ui.touchLayout;
    if (f.touch && t) return fit(f.w - w - 6, Math.max(70, t.use.y - h - 50));
    return fit(f.w - w - 8, f.h - 46 - h);
  }
  if (anchor === 'hotbar') {
    const hb = hotbarRect(game, f);
    return { x: clamp(Math.round(hb.x + hb.w / 2 - w / 2), 4, f.w - w - 4), y: hb.y - h - 6, tail: { x: hb.x + hb.w / 2, y: hb.y } };
  }
  const me = (() => { try { const e = game.player.entity; return toUi(game, e.x, e.y); } catch { return null; } })();
  if (!me) return fit(6, Math.max(minY, 44));
  if (anchor === 'target') {
    const pt = rt.targetPoint();
    const p = pt ? toUi(game, pt.x, pt.y) : null;
    if (p) {
      // above the thing, clear of its prompt bubble; below the feet when there is no room above
      const above = p.y - 26 - h;
      if (above > minY + 2) return fit(p.x - w / 2, above, { x: p.x, y: p.y - 18 });
      return fit(p.x - w / 2, me.y + 10, { x: p.x, y: me.y });
    }
  }
  // beside the player's head, on the side with room
  const headY = me.y - 30;
  const right = me.x + 14 + w < f.w - 4;
  return fit(right ? me.x + 14 : me.x - 14 - w, headY - h / 2, { x: me.x + (right ? 6 : -6), y: headY + h });
}

// ---------------------------------------------------------------------------------------------- where-next marker

export function markerHud(rt: GuideRuntime): HudElement {
  const game = rt.game;
  let vis = 0;
  let px = NaN, py = NaN;
  return {
    id: 'guide.marker', order: 6,
    visible: () => rt.markerOn(),
    draw(f) {
      const goal = rt.blocked() ? null : rt.goalCached();
      const me = (() => { try { const e = game.player.entity; return { x: e.x, y: e.y }; } catch { return null; } })();
      const near = !!goal && !!me && Math.hypot(goal.x - me.x, goal.y - me.y) < (goal.via ? 28 : 40);
      const want = goal && me && !near ? 1 : 0;
      vis += (want - vis) * Math.min(1, f.dt * 6);
      rt.session.markerOffscreen = false;
      if (!goal || vis < 0.05) return;
      const p = toUi(game, goal.x, goal.y);
      if (!p) return;
      const m = { l: 10, r: f.w - 22, t: Math.max(44, (hudRect(game, 'quests.tracker')?.y ?? 0) + (hudRect(game, 'quests.tracker')?.h ?? 0) + 6), b: f.h - 44 };
      // the area title card owns the top-centre while it shows: the lantern keeps below it (fix-polish)
      const card = hudRect(game, 'wb.title');
      if (card) m.t = Math.max(m.t, card.y + card.h + 6);
      const inside = p.x >= m.l && p.x <= m.r && p.y >= m.t && p.y <= m.b + 20;
      const t = game.now;
      const bob = Math.round(Math.sin(t * 3) * 2);
      const alpha = Math.min(1, vis);
      if (inside) {
        if (goal.via === null) {
          // the thing itself: a soft glow and a bobbing arrow above it
          f.sprite('guide.glow', Math.round(p.x - 16), Math.round(p.y + 2), { alpha: alpha * (0.6 + 0.25 * Math.sin(t * 2.5)) });
          f.sprite('guide.marker.arrow', Math.round(p.x - 4), Math.round(p.y - 14 + bob), { alpha });
        } else {
          f.sprite('guide.marker.lantern', Math.round(p.x - 5), Math.round(p.y - 22 + bob), { alpha, frame: Math.floor(t * 5) % 3 === 0 ? 1 : 0 });
          const name = rt.placeName(goal.via);
          if (name) f.text(name, Math.round(p.x), Math.round(p.y - 32 + bob), { font: 'small', color: 'paper.4', outline: 'ink.0', align: 'center', alpha });
        }
        px = NaN;
        return;
      }
      rt.session.markerOffscreen = true;
      // project onto the inset screen rect along the ray from the screen centre
      const cx = f.w / 2, cy = f.h / 2;
      const dx = p.x - cx, dy = p.y - cy;
      const sx = dx > 0 ? (m.r - cx) / dx : dx < 0 ? (m.l - cx) / dx : Infinity;
      const sy = dy > 0 ? (m.b - cy) / dy : dy < 0 ? (m.t - cy) / dy : Infinity;
      const s = Math.min(sx, sy);
      const tx = cx + dx * s, ty = cy + dy * s;
      if (!Number.isFinite(px)) { px = tx; py = ty; }
      px += (tx - px) * Math.min(1, f.dt * 8); py += (ty - py) * Math.min(1, f.dt * 8);
      const x = Math.round(px), y = Math.round(py);
      // pointer: small amber chevrons in the direction of travel
      const ang = Math.atan2(dy, dx);
      for (let i = 0; i < 3; i++) {
        const r = 11 + i * 2 + ((t * 6) % 2 > 1 && i === 2 ? 1 : 0);
        f.draw.rect(Math.round(x + Math.cos(ang) * r) - 1 + 5, Math.round(y + Math.sin(ang) * r) - 1 + 7, 2, 2, rgba(game, i === 2 ? 'amber.4' : 'amber.2', alpha * (0.5 + i * 0.25)));
      }
      f.sprite('guide.marker.lantern', x, y, { alpha, frame: Math.floor(t * 5) % 3 === 0 ? 1 : 0 });
      if (goal.npc && game.sprites?.has(`portrait.${goal.npc}`)) {
        const chipX = x + (dx > 0 ? -22 : 14), chipY = y - 2;
        f.draw.rect(chipX - 1, chipY - 1, 20, 20, rgba(game, 'ink.0', alpha));
        f.draw.rect(chipX, chipY, 18, 18, rgba(game, 'paper.3', alpha));
        f.draw.pushClip(chipX, chipY, 18, 18);
        f.sprite(`portrait.${goal.npc}`, chipX - 15, chipY - 7, { alpha });
        f.draw.popClip();
      }
    },
  };
}
