/**
 * Site placement mode (local, every client): after choosing a building at Ilka's, the player is taken to the farm,
 * the camera pans freely and a ghost of the footprint snaps to tiles (green = fine, red = why not, door front marked,
 * `plot.*` zones glowing amber). Works with
 *   touch  - left thumb stick or one-finger drag pans, tap re-centres on that spot, big Confirm / Cancel buttons;
 *   mouse  - drag pans, click re-centres, buttons;   keys/pad - arrows / stick pan, E / A confirms, Esc / B cancels.
 * Confirm calls `building.order` (or `building.move`); the authority re-validates everything.
 * The screen is non-modal (so the touch stick stays) and the local player is locked while it is open.
 */
import type { Game } from '@/core/game';
import type { BuildingDef } from '@/core/schema/farm';
import type { Dir } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import type { IRenderer } from '@/core/render';
import type { Rect } from '@/core/types';
import type { IMap } from '@/core/world';
import type { BuildingCore } from './core';
import { buildingDef, objectIdOf } from './data';
import { checkSite, firstFit, isFarmMap, plotsFor, type SiteCheck } from './site';
import { Rects, whiteTexel } from './site-draw';
import { inputHint } from '@/systems/menu/item-grid';

export const PLACE_SCREEN = 'building.place';
const TILE = 16;
const LOCK = 'building.place';

export interface PlaceArgs { key: string; bid?: string }

interface PlaceState {
  key: string;
  bid?: string;
  def: BuildingDef;
  map: string;
  cx: number;
  cy: number;
  tx: number;
  ty: number;
  check: SiteCheck | null;
  checkAt: number;
  origin: { map: string; x: number; y: number; facing: Dir } | null;
  drag: { x: number; y: number; cx: number; cy: number; moved: number } | null;
  busy: boolean;
  done: boolean;
  msg: { text: string; bad: boolean; at: number } | null;
  age: number;
}

const states = new WeakMap<Game, PlaceState>();
export const placing = (game: Game): PlaceState | undefined => states.get(game);

const OK: [number, number, number] = [0.45, 1, 0.5];
const NO: [number, number, number] = [1, 0.32, 0.3];
const PLOT: [number, number, number] = [1, 0.78, 0.35];

function snap(st: PlaceState): void {
  const [w, h] = st.def.size;
  st.tx = Math.round(st.cx / TILE - w / 2);
  st.ty = Math.round(st.cy / TILE - h / 2);
}

/** Enter placement mode for a catalogue key (new building) or an existing building (move). */
export async function startPlacement(game: Game, core: BuildingCore, args: PlaceArgs): Promise<void> {
  if (states.get(game)) return;
  const home = args.bid ? core.home(args.bid) : undefined;
  const def = home?.def ?? buildingDef(game, args.key);
  if (!def) return;
  const p = game.player, e = p.entity;
  const origin = e ? { map: e.mapId, x: e.x, y: e.y, facing: p.facing } : null;
  try { if (game.ui.isOpen('shop')) game.ui.close('shop'); if (game.ui.isOpen('building.catalogue')) game.ui.close('building.catalogue'); } catch { /* ok */ }
  let mapId = home?.map ?? (e && isFarmMap(game.world.map(e.mapId)) ? e.mapId : game.world.hasMap('farm') ? 'farm' : e?.mapId ?? 'farm');
  if (!game.world.hasMap(mapId)) mapId = e?.mapId ?? 'farm';
  if (e && e.mapId !== mapId) await game.world.travel(mapId, { spot: 'start' }, { transition: 'fade' });
  const map = game.world.map(mapId);
  let cx = e?.x ?? map.width * 8, cy = e?.y ?? map.height * 8;
  if (home) { cx = (home.tx + def.size[0] / 2) * TILE; cy = (home.ty + def.size[1] / 2) * TILE; }
  else {
    for (const z of plotsFor(map, def).slice(0, 3)) {
      const fit = firstFit(game, map, def, z);
      if (fit) { cx = (fit.tx + def.size[0] / 2) * TILE; cy = (fit.ty + def.size[1] / 2) * TILE; break; }
    }
  }
  const st: PlaceState = { key: args.key, bid: args.bid, def, map: mapId, cx, cy, tx: 0, ty: 0, check: null, checkAt: -1, origin, drag: null, busy: false, done: false, msg: null, age: 0 };
  snap(st);
  states.set(game, st);
  try { game.player.lock(LOCK); } catch { /* fallback players */ }
  void game.ui.open(PLACE_SCREEN, args);
}

async function finish(game: Game, st: PlaceState, after = 0): Promise<void> {
  if (st.done) return;
  st.done = true;
  if (after > 0) await new Promise<void>((r) => setTimeout(r, after * 1000));
  try { game.ui.close(PLACE_SCREEN); } catch { /* closed */ }
  try { game.player.unlock(LOCK); } catch { /* ok */ }
  states.delete(game);
  const o = st.origin;
  const e = game.player.entity;
  try { game.camera.follow(null, { snap: true }); } catch { /* no camera */ }
  if (o && e && o.map !== e.mapId) {
    await game.world.travel(o.map, { tx: Math.floor(o.x / TILE), ty: Math.floor((o.y - 1) / TILE), facing: o.facing }, { transition: 'fade' });
  }
}

function recheck(game: Game, core: BuildingCore, st: PlaceState): SiteCheck {
  const map = game.world.map(st.map);
  const ver = (map.version ?? 0) * 100000 + st.ty * 1000 + st.tx;
  if (!st.check || st.checkAt !== ver) {
    st.check = checkSite(game, map, st.def, st.tx, st.ty, st.bid ? core.home(st.bid)?.uid : undefined);
    st.checkAt = ver;
  }
  return st.check;
}

async function confirm(game: Game, core: BuildingCore, st: PlaceState): Promise<void> {
  if (st.busy || st.done) return;
  const chk = recheck(game, core, st);
  if (!chk.ok) { st.msg = { text: chk.reason ?? "It won't fit there.", bad: true, at: st.age }; sfx(game, 'ui.error'); return; }
  st.busy = true;
  try {
    if (st.bid) await game.net.call('building.move', { bid: st.bid, tx: st.tx, ty: st.ty });
    else await game.net.call('building.order', { key: st.key, map: st.map, tx: st.tx, ty: st.ty });
    sfx(game, 'build.hammer');
    st.msg = { text: st.bid ? 'Moved! Ilka barely broke a sweat.' : 'Ilka will raise the frame tomorrow morning.', bad: false, at: st.age };
    void finish(game, st, 1.6);
  } catch (e) {
    st.msg = { text: (e as Error).message || 'Ilka shakes her head.', bad: true, at: st.age };
    sfx(game, 'ui.error');
    st.busy = false;
  }
}

function sfx(game: Game, id: string): void { try { game.audio.sfx(id, { local: true }); } catch { /* no audio */ } }

/** World px per UI px (for drag panning). */
function worldPerUi(game: Game): number {
  try {
    const a = game.renderer.worldToUi(0, 0), b = game.renderer.worldToUi(64, 0);
    const d = b.x - a.x;
    return d > 0 ? 64 / d : 1;
  } catch { return 1; }
}

export function placeScreen(game: Game, core: BuildingCore) {
  return {
    id: PLACE_SCREEN, modal: false, dim: false,
    onOpen() { const st = states.get(game); if (st) st.age = 0; },
    onClose() { const st = states.get(game); if (st && !st.done) void finish(game, st); },
    onBack() { const st = states.get(game); if (st) void finish(game, st); return true; },
    update(dt: number) {
      const st = states.get(game);
      if (!st) return;
      st.age += dt;
      if (st.done) return;
      const map = game.world.map(st.map);
      const inp = game.input;
      const mv = inp.move();
      const speed = 150;
      st.cx += mv.x * speed * dt;
      st.cy += mv.y * speed * dt;
      const ptr = inp.pointer;
      const k = worldPerUi(game);
      if (ptr.pressed) st.drag = { x: ptr.ui.x, y: ptr.ui.y, cx: st.cx, cy: st.cy, moved: 0 };
      if (st.drag && ptr.down) {
        const dx = ptr.ui.x - st.drag.x, dy = ptr.ui.y - st.drag.y;
        st.drag.moved = Math.max(st.drag.moved, Math.hypot(dx, dy));
        if (st.drag.moved > 4) { st.cx = st.drag.cx - dx * k; st.cy = st.drag.cy - dy * k; }
      }
      if (st.drag && ptr.released) {
        if (st.drag.moved <= 4) { st.cx = ptr.world.x; st.cy = ptr.world.y; }
        st.drag = null;
      }
      if (!ptr.down && !ptr.released) st.drag = null;
      st.cx = Math.max(0, Math.min(map.width * TILE, st.cx));
      st.cy = Math.max(0, Math.min(map.height * TILE, st.cy));
      const ptx = st.tx, pty = st.ty;
      snap(st);
      if (ptx !== st.tx || pty !== st.ty) sfx(game, 'ui.hover');
      try {
        const vb = game.camera.bounds;
        const hw = Math.min(vb.w / 2, map.width * 8), hh = Math.min(vb.h / 2, map.height * 8);
        const camX = Math.max(hw, Math.min(map.width * TILE - hw, st.cx)), camY = Math.max(hh, Math.min(map.height * TILE - hh, st.cy));
        void game.camera.panTo(camX, camY, 0);
      } catch { /* no camera */ }
      if (inp.pressed('interact')) void confirm(game, core, st);
    },
    draw(f: UiFrame) {
      const st = states.get(game);
      if (!st) { f.close(); return; }
      const chk = recheck(game, core, st);
      const s = f.safe;
      const h = f.touch ? 44 : 38;
      const r: Rect = { x: s.x + 6, y: s.y + 4, w: s.w - 12, h };
      f.panel(r, 'wood');
      const bw = f.touch ? 70 : 62, bh = f.touch ? 22 : 18;
      const by = r.y + Math.round((h - bh) / 2);
      const conf = { x: r.x + r.w - bw - 6, y: by, w: bw, h: bh };
      const canc = { x: conf.x - bw - 4, y: by, w: bw, h: bh };
      f.focus('place.ok'); // keys/pad start on the confirming action (F-17)
      if (f.button('place.cancel', canc, 'Cancel', { style: 'button.secondary', icon: 'ui.icon.cross', tip: 'Back to the carpenter (Esc / B)' })) void finish(game, st);
      if (f.button('place.ok', conf, st.bid ? 'Move here' : 'Build here', { icon: 'ui.icon.hammer', disabled: !chk.ok || st.busy, tip: 'Confirm the site (E / A)' })) void confirm(game, core, st);
      const tw = canc.x - r.x - 12;
      f.text(`{b}${st.def.name}{/b}`, r.x + 8, r.y + 5, { color: 'paper.4', outline: 'ink.0' });
      const line = st.msg && st.age - st.msg.at < 3 ? st.msg : null;
      const txt = line ? line.text : chk.ok ? (st.bid ? 'A good spot.' : `A good spot. ${st.def.days} days of work.`) : chk.reason ?? '';
      const bad = line ? line.bad : !chk.ok;
      const sw = Math.min(tw, f.measure(txt, { font: 'small' }).w + 8);
      f.panel({ x: r.x + 5, y: r.y + 17, w: sw, h: 12 }, 'paper');
      f.text(txt, r.x + 9, r.y + 19, { font: 'small', color: bad ? 'vermilion.1' : 'leaf.1', wrap: tw - 8 });
      const hint = inputHint(game, f, { kbm: 'Arrows / drag to move the site • click to jump there', touch: 'Drag or use the stick to look around • tap to move the site here', pad: 'D-pad or stick moves the site • A builds, B cancels' });
      const hw = f.measure(hint, { font: 'small' }).w + 10;
      f.panel({ x: s.x + Math.round((s.w - hw) / 2), y: r.y + h + 3, w: hw, h: 12 }, 'dark');
      f.text(hint, s.x + s.w / 2, r.y + h + 5, { font: 'small', color: 'paper.3', align: 'center' });
    },
  };
}

/** World draw hook: plots, footprint plate (per-tile green/red), door front, translucent building. */
export function placementGhost(game: Game) {
  return (map: IMap, r: IRenderer): void => {
    const st = states.get(game);
    if (!st || st.map !== map.id || st.done) return;
    const f = whiteTexel(game.sprites);
    if (!f) return;
    const R = new Rects(r, f);
    const pulse = 0.5 + 0.5 * Math.sin(game.now * 4);
    for (const z of plotsFor(map, null)) {
      const a = z.area, x = a.x * TILE, y = a.y * TILE, w = a.w * TILE, h = a.h * TILE;
      const o = { layer: 'detail' as const, lit: false };
      R.rect(x, y, w, h, PLOT, { ...o, alpha: 0.07 });
      R.rect(x, y, w, 1, PLOT, { ...o, alpha: 0.5 }); R.rect(x, y + h - 1, w, 1, PLOT, { ...o, alpha: 0.5 });
      R.rect(x, y, 1, h, PLOT, { ...o, alpha: 0.5 }); R.rect(x + w - 1, y, 1, h, PLOT, { ...o, alpha: 0.5 });
    }
    const chk = st.check;
    if (chk) {
      for (const t of chk.tiles) {
        const x = t.tx * TILE, y = t.ty * TILE;
        const tint = t.ok ? OK : NO;
        const o = { layer: 'detail' as const, lit: false };
        R.rect(x + 1, y + 1, 14, 14, tint, { ...o, alpha: (t.door ? 0.32 : 0.2) + 0.1 * pulse });
        if (!t.ok) R.rect(x + 2, y + 2, 12, 12, NO, { layer: 'overhead', lit: false, alpha: 0.32 + 0.12 * pulse, sortY: 1e9 });
        if (t.door) { R.rect(x + 6, y + 3, 4, 7, tint, { ...o, alpha: 0.8 }); R.rect(x + 4, y + 8, 8, 2, tint, { ...o, alpha: 0.8 }); }
      }
      const [w, h] = st.def.size;
      const x0 = st.tx * TILE, y0 = st.ty * TILE, W = w * TILE, H = h * TILE;
      const tint = chk.ok ? OK : NO;
      const o = { layer: 'detail' as const, lit: false, alpha: 0.85 };
      R.rect(x0, y0, W, 1, tint, o); R.rect(x0, y0 + H - 1, W, 1, tint, o); R.rect(x0, y0, 1, H, tint, o); R.rect(x0 + W - 1, y0, 1, H, tint, o);
      const spr = objectIdOf(st.def);
      if (game.sprites.has(spr)) r.sprite({ sprite: spr, x: x0 + W / 2, y: y0 + H, layer: 'sorted', sortY: y0 + H + 0.5, alpha: 0.7 + 0.1 * pulse, tint: chk.ok ? [0.75, 1, 0.75] : [1, 0.6, 0.55], lit: false, shadow: 'none' });
    }
  };
}
