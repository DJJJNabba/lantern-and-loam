/**
 * Client UI of the Hollow Stair: the floor plaque (biome icon + floor) while below, the floor title card, the
 * lantern-glow defeat fade, the revive-hold ring, and the "Descend to…" picker (a stair of lantern landings).
 * Everything here is local; choices go through the `depths.enter` / `depths.revive` actions.
 */
import type { Game } from '@/core/game';
import type { RGBA } from '@/core/types';
import { TILE } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import { biomeIndex, biomeOf, BOSSES, floorOf, floorTitle, isWaypointFloor, sealedFrom, sealFlag, startFloors } from '@/content/maps/_lib/depths';
import { WAYPOINT_RULES } from '@/content/biomes/_loot';
import { local, type DepthsStores } from './state';
import { bossAlive } from './stairs';

/** Biome tints for the plaque icon and the picker (fallback drawing when no `ui.icon.depths.<biome>` sprite exists). */
export const BIOME_TINT: Record<string, RGBA> = {
  root_cellars: [0.72, 0.5, 0.3, 1], drip_galleries: [0.4, 0.78, 0.72, 1], lantern_vaults: [0.45, 0.5, 0.85, 1],
  mistglass_seams: [0.82, 0.88, 0.98, 1], ember_roots: [0.98, 0.5, 0.25, 1], sleeping_deep: [0.72, 0.62, 0.98, 1],
};

function icon(game: Game, f: UiFrame, biome: string, x: number, y: number, size = 10): void {
  const id = `ui.icon.depths.${biome}`;
  if (game.sprites?.has?.(id)) { f.sprite(id, x, y); return; }
  // a small lantern-diamond in the biome's colour
  const c = BIOME_TINT[biome] ?? [0.8, 0.8, 0.8, 1];
  const h = Math.floor(size / 2);
  for (let k = 0; k < h; k++) f.draw.rect(x + h - k - 1, y + k, (k + 1) * 2, 1, c);
  for (let k = 0; k < h; k++) f.draw.rect(x + k, y + h + k, (h - k) * 2, 1, [c[0] * 0.7, c[1] * 0.7, c[2] * 0.7, 1]);
  f.draw.rect(x + h - 1, y + h - 1, 2, 2, [1, 0.95, 0.75, 1]);
}

/** A soft oval of light drawn as 2 px row strips (no rectangle edges). */
function glowOval(f: UiFrame, cx: number, cy: number, rx: number, ry: number, c: RGBA): void {
  for (let dy = -ry; dy < ry; dy += 2) {
    const k = 1 - (dy / ry) * (dy / ry);
    if (k <= 0) continue;
    const w = rx * Math.sqrt(k);
    f.draw.rect(Math.round(cx - w), Math.round(cy + dy), Math.round(w * 2), 2, c);
  }
}

export function installHud(game: Game, st: DepthsStores, revive: (target: string) => void): void {
  const ui = (game as Partial<Game>).ui;
  if (!ui) return;
  const L = local(game);
  ui.hud.add({
    id: 'depths.floor', order: 9,
    // hidden while a boss is up: combat's boss bar owns the top centre then
    visible: () => {
      const floor = game.player ? floorOf(game.player.mapId) : 0;
      if (!floor) return false;
      const boss = BOSSES[floor];
      return !boss || !bossAlive(game.world.current, boss);
    },
    draw(f) {
      const floor = floorOf(game.player.mapId);
      const b = biomeOf(floor);
      const num = String(floor);
      const m = f.measure(b.name, { font: 'small' }), mn = f.measure(num, { font: 'small' });
      const w = m.w + mn.w + 30, x = Math.round(f.w / 2 - w / 2), y = 3;
      f.panel({ x, y, w, h: 15 }, 'dark');
      icon(game, f, b.id, x + 5, y + 3);
      f.text(b.name, x + 18, y + 4, { font: 'small', color: 'paper.4', shadow: true });
      f.text(num, x + 24 + m.w, y + 4, { font: 'small', color: 'amber.2', shadow: true });
    },
  });
  // title card fallback (when world-basics is absent), defeat fade, revive ring
  ui.hud.add({
    id: 'depths.overlay', order: 95, hideInMenus: false,
    visible: () => !!L.card || !!L.fade || !!L.revive,
    draw(f) {
      if (L.fade) {
        const a = Math.min(1, L.fade.t / Math.max(0.2, L.fade.dur));
        f.draw.rect(0, 0, f.w, f.h, [0.03, 0.02, 0.02, 0.85 * a]);
        // the lantern glow: soft nested ovals (row strips) breathing in the middle of the dark
        const breathe = 1 + Math.sin(L.fade.t * 2.4) * 0.05;
        for (let k = 6; k >= 1; k--) glowOval(f, f.w / 2, f.h / 2 - 6, (12 + k * 11) * breathe, (8 + k * 7) * breathe, [1, 0.62, 0.25, 0.045 * a]);
        glowOval(f, f.w / 2, f.h / 2 - 6, 6, 5, [1, 0.85, 0.55, 0.5 * a]);
        if (L.fade.text) f.text(L.fade.text, f.w / 2, f.h / 2 + 34, { align: 'center', color: 'amber.2', shadow: true, alpha: a });
      }
      if (L.card) {
        const t = L.card.t, a = t < 0.4 ? t / 0.4 : t > 2.6 ? Math.max(0, (3.2 - t) / 0.6) : 1;
        const s = f.safe;
        f.text(L.card.title, s.x + s.w / 2, s.y + 30, { font: 'title', align: 'center', color: 'paper.4', shadow: true, alpha: a });
        f.text(L.card.sub, s.x + s.w / 2, s.y + 50, { align: 'center', color: 'amber.2', shadow: true, alpha: a });
      }
      if (L.revive) {
        const tgt = game.players.get(L.revive.target);
        if (tgt) {
          const p = game.renderer.worldToUi(tgt.entity.x, tgt.entity.y - 26);
          const frac = Math.min(1, L.revive.t / 3);
          f.draw.rect(p.x - 16, p.y, 32, 4, [0, 0, 0, 0.6]);
          f.draw.rect(p.x - 15, p.y + 1, 30 * frac, 2, [1, 0.78, 0.4, 1]);
        }
      }
    },
  });
  void revive;
}

/** (local) Per-frame client bits: title card / fade timers and the hold-to-revive gesture. */
export function updateClient(game: Game, st: DepthsStores, dt: number, revive: (target: string) => void): void {
  const L = local(game);
  if (L.card) { L.card.t += dt; if (L.card.t > 3.2) L.card = null; }
  if (L.fade) L.fade.t += dt;
  // hold Interact next to a downed partner for 3 s
  const me = game.player;
  if (!me || !floorOf(me.mapId)) { L.revive = null; return; }
  const downed = st.shared.value.downed ?? [];
  let target: string | null = null;
  for (const id of downed) {
    if (id === me.id) continue;
    const q = game.players.get(id);
    if (q && q.mapId === me.mapId && Math.hypot(q.entity.x - me.entity.x, q.entity.y - me.entity.y) <= 24) { target = id; break; }
  }
  let holding = false;
  try { holding = !!target && game.input.down('interact'); } catch { holding = false; }
  if (!holding || !target) { L.revive = null; return; }
  if (!L.revive || L.revive.target !== target) L.revive = { target, t: 0 };
  L.revive.t += dt;
  if (L.revive.t >= 3) { L.revive = null; revive(target); }
}

/** Show the floor card (world-basics' area card when present). */
export function showFloorCard(game: Game, floor: number): void {
  const { title, sub } = floorTitle(floor);
  if (game.systems.has('world-basics')) { try { game.systems.get('world-basics').showTitle(title, sub); return; } catch { /* fall through */ } }
  local(game).card = { title, sub, t: 0 };
}

// ------------------------------------------------------------------------------------------------ picker

/** The landings of the stair diagram: floor 1 then every waypoint floor. */
const LANDINGS = [1, ...WAYPOINT_RULES.floors];

export function registerPicker(game: Game, st: DepthsStores, choose: (floor: number) => Promise<unknown>): void {
  const ui = (game as Partial<Game>).ui;
  if (!ui) return;
  let sel = 1;
  ui.register({
    id: 'depths.picker',
    onOpen() {
      const open = startFloors(st.shared.value.waypoints);
      sel = open[open.length - 1] ?? 1;
      if (sel >= sealedFrom && !game.flags.has(sealFlag)) sel = open.filter((f) => f < sealedFrom).pop() ?? 1;
    },
    draw(f) {
      const s = f.safe;
      const r = { x: s.x + 10, y: s.y + 8, w: s.w - 20, h: s.h - 16 };
      f.panel(r, 'dark');
      f.draw.rect(r.x + 4, r.y + 4, r.w - 8, r.h - 8, [0.05, 0.04, 0.07, 0.82]);
      f.text('Descend to...', r.x + 10, r.y + 7, { font: 'title', color: 'paper.4', shadow: true });
      f.closeButton?.({ x: r.x + r.w - 20, y: r.y + 4, w: 16, h: 16 });
      const open = new Set(startFloors(st.shared.value.waypoints));
      const sealed = (fl: number) => fl >= sealedFrom && !game.flags.has(sealFlag);
      // a stair running down from the top left: one landing per lantern
      const n = LANDINGS.length;
      const x0 = r.x + 14, y0 = r.y + 30, stepX = Math.floor((r.w - 40) / n), stepY = Math.floor((r.h - 82) / (n - 1));
      const bw = Math.max(20, Math.min(stepX - 2, 28)), bh = f.touch ? 22 : 20;
      LANDINGS.forEach((fl, i) => {
        const x = x0 + i * stepX, y = y0 + i * stepY;
        const b = biomeOf(fl);
        // the stone step under the landing
        f.draw.rect(x - 2, y + bh - 3, stepX + 2, 4, [0.24, 0.2, 0.22, 1]);
        f.draw.rect(x - 2, y + bh + 1, 2, stepY, [0.18, 0.15, 0.17, 1]);
        const lit = open.has(fl) && !sealed(fl);
        const h = f.hit(`land${fl}`, { x, y, w: bw, h: bh }, { focusable: lit, tip: lit ? `Floor ${fl} - ${b.name}` : sealed(fl) ? 'Sealed until the Stone lantern burns' : 'Light this waypoint first' });
        const tint = BIOME_TINT[b.id] ?? [1, 1, 1, 1];
        const glow = lit ? (fl === sel ? 1 : 0.55) : 0.12;
        f.draw.rect(x, y, bw, bh, [tint[0] * 0.25, tint[1] * 0.25, tint[2] * 0.25, 0.9]);
        if (lit) f.draw.rect(x + 2, y + 2, bw - 4, bh - 4, [1, 0.72, 0.35, 0.18 * glow + (h.hovered ? 0.12 : 0)]);
        if (game.sprites?.has?.('ui.icon.lantern')) f.sprite('ui.icon.lantern', x + bw / 2 - 6, y + 2, { alpha: lit ? 1 : 0.35 });
        else { f.draw.rect(x + bw / 2 - 3, y + 4, 6, 8, lit ? [1, 0.78, 0.4, glow] : [0.4, 0.4, 0.45, 1]); f.draw.rect(x + bw / 2 - 4, y + 3, 8, 1, [0.3, 0.26, 0.24, 1]); }
        if (sealed(fl) && game.sprites?.has?.('ui.icon.lock')) f.sprite('ui.icon.lock', x + bw - 8, y - 4, { scale: 1 });
        f.text(String(fl), x + bw / 2, y + bh - 7, { font: 'small', align: 'center', color: lit ? 'paper.4' : [0.72, 0.7, 0.74, 0.85], shadow: true });
        if (fl === sel && lit) { f.draw.rect(x - 1, y - 1, bw + 2, 1, [1, 0.85, 0.5, 1]); f.draw.rect(x - 1, y + bh, bw + 2, 1, [1, 0.85, 0.5, 1]); }
        if (h.clicked && lit) { if (sel === fl) { void choose(fl); f.close(fl); } else sel = fl; }
      });
      const b = biomeOf(sel);
      const by = r.y + r.h - 28;
      f.text(`Floor ${sel} - ${b.name}`, r.x + 12, by + 2, { color: 'amber.2', shadow: true });
      f.text(sel === 1 ? 'The top of the Stair.' : `Lantern waypoint - ${biomeIndex(sel) > 3 ? 'the lower Stair' : 'the upper Stair'}${isWaypointFloor(sel) && sel % 10 === 0 ? ' - after the warden of this depth' : ''}`, r.x + 12, by + 14, { font: 'small', color: 'paper.3' });
      if (f.button('go', { x: r.x + r.w - 92, y: by - 2, w: 80, h: f.touch ? 22 : 20 }, 'Descend', { icon: 'ui.icon.lantern' })) { void choose(sel); f.close(sel); }
    },
  });
}

/** Floor the local player is viewing, for HUD conditions (0 outside). */
export const viewedFloor = (game: Game): number => floorOf(game.player?.mapId);
export const tileOf = (x: number): number => Math.floor(x / TILE);
