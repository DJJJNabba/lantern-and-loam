/**
 * Screen-space combat UI (HUD elements, every client): boss bar + name banner, intro letterbox, boss-room dimming,
 * blind tunnel vision, low-health heartbeat vignette, hurt edge flash, and the touch dodge button.
 * The player health bar itself belongs to the menu system.
 */
import type { Game } from '@/core/game';
import type { UiDraw } from '@/core/render';
import type { RGBA } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import type { Entity } from '@/core/world';
import { requestDodge } from './local';
import type { Runtime } from './runtime';

function activeBoss(game: Game): Entity | null {
  const map = game.world?.current;
  if (!map) return null;
  let le: Entity | undefined;
  try { le = game.player.entity; } catch { return null; }
  for (const e of map.entities) {
    if (e.kind !== 'monster' || !e.data.boss) continue;
    const st = String(e.data.st);
    if (st === 'dormant') continue;
    if (le && Math.hypot(le.x - e.x, le.y - e.y) > 420) continue;
    return e;
  }
  return null;
}

export function installHud(rt: Runtime): void {
  const game = rt.game;
  const ui = (game as Partial<Game>).ui;
  if (!ui?.hud) return;
  const c = rt.client;

  // ---- full-screen overlays drawn first (under other HUD)
  let last = 0;
  ui.hud.add({
    id: 'combat.overlays', order: -20, hideInMenus: false,
    draw(f) {
      const d = f.draw;
      const dt = Math.max(0, Math.min(0.1, c.realNow - last));
      last = c.realNow;
      // boss-room dim
      const wantDim = c.realNow < c.dimUntil ? 1 : 0;
      c.dim += (wantDim - c.dim) * Math.min(1, dt * 3);
      if (c.dim > 0.01) d.rect(0, 0, f.w, f.h, [0.02, 0.02, 0.06, 0.38 * c.dim]);
      // blind: a soft tunnel around the local player
      let status = null;
      try { status = rt.status.local.value; } catch { status = null; }
      if (status?.blind) drawTunnel(game, f);
      // low health heartbeat
      if (c.heartbeat > 0 && !reduceMotion(game)) {
        const beat = (c.heartbeat % 1.1);
        const pulse = Math.max(Math.exp(-beat * 9), 0.7 * Math.exp(-Math.max(0, beat - 0.22) * 9) * (beat > 0.22 ? 1 : 0));
        vignette(d, f.w, f.h, [0.75, 0.08, 0.1], 0.18 + 0.32 * pulse);
      } else if (c.heartbeat > 0) vignette(d, f.w, f.h, [0.75, 0.08, 0.1], 0.25);
      if (c.hurtFlash > 0) vignette(d, f.w, f.h, [1, 0.15, 0.1], c.hurtFlash * 1.6);
      // intro letterbox
      const wantBox = c.realNow < c.letterboxUntil ? 1 : 0;
      c.letterbox += (wantBox - c.letterbox) * Math.min(1, dt * 6);
      if (c.letterbox > 0.01) {
        const h = Math.round(24 * c.letterbox);
        d.rect(0, 0, f.w, h, [0.02, 0.02, 0.03, 1]);
        d.rect(0, f.h - h, f.w, h, [0.02, 0.02, 0.03, 1]);
      }
    },
  });

  // ---- boss bar + banner
  let lastB = 0;
  const dtReal = () => { const d = Math.max(0, Math.min(0.1, c.realNow - lastB)); lastB = c.realNow; return d; };
  ui.hud.add({
    id: 'combat.boss', order: 40, hideInMenus: true,
    draw(f) {
      const boss = activeBoss(game);
      const s = f.safe;
      if (boss && c.letterbox < 0.5) {
        const w = Math.min(200, s.w - 140);
        const x = Math.round(f.w / 2 - w / 2), y = 6;
        const name = game.content.monsters.find(String(boss.data.m))?.name ?? 'Guardian';
        const hp = Math.max(0, Number(boss.data.hp)), mhp = Math.max(1, Number(boss.data.mhp));
        const shown = f.anim('combat.bosshp', hp / mhp, 6);
        f.text(name + (boss.data.echo ? ' (echo)' : ''), f.w / 2, y, { align: 'center', font: 'small', color: 'paper.4', shadow: true });
        const by = y + 11;
        f.draw.rect(x - 2, by - 2, w + 4, 10, [0.08, 0.06, 0.08, 0.85]);
        f.draw.rect(x, by, w, 6, [0.25, 0.12, 0.12, 1]);
        f.draw.rect(x, by, Math.round(w * shown), 6, [0.92, 0.72, 0.38, 1]);
        f.draw.rect(x, by, Math.round(w * (hp / mhp)), 6, [0.86, 0.32, 0.26, 1]);
        f.draw.rect(x, by, Math.round(w * (hp / mhp)), 1, [1, 0.6, 0.5, 1]);
        const sc = Number(boss.data.ph ?? 1) >= 2 ? 0 : 0.5;
        if (sc) f.draw.rect(x + Math.round(w * sc), by - 1, 1, 8, [1, 0.95, 0.85, 0.9]);
      }
      const b = c.banner;
      if (b) {
        b.t = Math.min(b.life, b.t + dtReal());
        if (b.t >= b.life) { c.banner = null; return; }
        const a = Math.min(1, b.t * 3, (b.life - b.t) * 2.5);
        const y = Math.round(f.h * 0.3);
        f.text(b.title, f.w / 2, y, { align: 'center', font: 'title', color: 'paper.4', shadow: true, alpha: a });
        f.text(b.sub, f.w / 2, y + 18, { align: 'center', font: 'small', color: 'amber.3', shadow: true, alpha: a * 0.9 });
      }
    },
  });

  // ---- touch dodge button (beside the touch Use button)
  let wasDown = false;
  ui.hud.add({
    id: 'combat.dodge', order: 70, hideInMenus: true,
    visible: () => !!ui.touch && showDodge(game),
    draw(f) {
      const L = ui.touchLayout;
      const use = L?.use;
      const size = 26;
      const x = use ? Math.round(use.x - size - 8) : f.w - 96;
      const y = use ? Math.round(use.y + use.h - size - 2) : f.h - 70;
      const r = { x, y, w: size, h: size };
      const hit = f.hit('combat.dodge.btn', r, { tip: 'Dodge-step' });
      const cd = rt.client.dodgeCd > 0;
      if (game.sprites?.has('ui.touch.btn')) f.sprite('ui.touch.btn', x, y, { alpha: cd ? 0.45 : hit.down ? 1 : 0.8, scale: size / Math.max(1, game.sprites.frame('ui.touch.btn').w) });
      else f.panel(r, 'dark');
      f.sprite('ui.combat.dodge', x + 5, y + 5, { alpha: cd ? 0.5 : 1 });
      if (hit.down && !wasDown) requestDodge(rt);
      wasDown = hit.down;
    },
  });
}

function showDodge(game: Game): boolean {
  try {
    const p = game.player;
    const map = game.world.current;
    if (!map || !p?.entity) return false;
    const held = p.held ? game.content.items.find(p.held.id) : undefined;
    if (held?.weapon) return true;
    return map.entities.some((e) => e.kind === 'monster' && Math.hypot(e.x - p.entity.x, e.y - p.entity.y) < 200);
  } catch { return false; }
}

function reduceMotion(game: Game): boolean { try { return !!game.settings.get('reduceMotion', false); } catch { return false; } }

function vignette(d: UiDraw, w: number, h: number, rgb: [number, number, number], a: number): void {
  const bands = 6;
  for (let i = 0; i < bands; i++) {
    const t = Math.round((i + 1) * Math.min(w, h) * 0.035);
    const alpha = a * (1 - i / bands) * 0.45;
    const col: RGBA = [rgb[0], rgb[1], rgb[2], alpha];
    const inset = Math.round(i * Math.min(w, h) * 0.035);
    d.rect(inset, inset, w - inset * 2, t - inset, col);
    d.rect(inset, h - t, w - inset * 2, t - inset, col);
    d.rect(inset, t, t - inset, h - t * 2, col);
    d.rect(w - t, t, t - inset, h - t * 2, col);
  }
}

function drawTunnel(game: Game, f: UiFrame): void {
  let e: Entity;
  try { e = game.player.entity; } catch { return; }
  const rr = game.renderer;
  if (!rr?.worldToUi) return;
  const c = rr.worldToUi(e.x, e.y - 8);
  const ws = rr.view?.scale ?? 3, us = rr.uiView?.scale ?? 4;
  const R = Math.max(10, Math.round((40 * ws) / us));
  const d = f.draw;
  const col: RGBA = [0.03, 0.03, 0.05, 0.9];
  const top = Math.round(c.y - R), bot = Math.round(c.y + R);
  d.rect(0, 0, f.w, Math.max(0, top), col);
  d.rect(0, bot, f.w, Math.max(0, f.h - bot), col);
  for (let y = top; y < bot; y += 2) {
    const dy = (y + 1 - c.y) / R;
    const half = Math.round(R * Math.sqrt(Math.max(0, 1 - dy * dy)));
    d.rect(0, y, Math.max(0, Math.round(c.x - half)), 2, col);
    d.rect(Math.round(c.x + half), y, Math.max(0, f.w - Math.round(c.x + half)), 2, col);
  }
}
