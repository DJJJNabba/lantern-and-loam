/**
 * World-space drawing of every visible angler (all clients): rod, the line as a pixel curve, the bobber (flight arc,
 * idle bob, nibble dips, the bite), fish shadows as a tell, ripples, the fight (bobber darting, splashes, leaps), the
 * catch arcing into the angler's hands and held overhead, the "!" bite emote and the cast-distance preview.
 * Pure function of replicated state + the local timeline (cosmetic randomness only).
 */
import type { Game } from '@/core/game';
import type { IRenderer } from '@/core/render';
import type { Frame } from '@/core/art';
import type { Dir } from '@/core/types';
import { TILE } from '@/core/types';
import type { Entity } from '@/core/world';
import type { LineState } from './state';
import type { FightView } from './tension';
import type { LocalFight, Timeline } from './local';
import { withAnchor } from '@/engine/players';

export const FLIGHT_S = 0.45;
/** 1×1 pixel frames of `fx.fishing.px`. */
export const PX = { line: 0, lineTaut: 1, rodLight: 2, rodDark: 3, rodMetal: 4, red: 5, foam: 6, ripple: 7, lineShade: 8 } as const;

const HAND: Record<Dir, [number, number]> = { down: [5, -10], up: [-5, -13], left: [-4, -11], right: [4, -11] };

export interface AnglerDraw {
  e: Entity;
  L: Readonly<LineState>;
  tl: Timeline;
  /** The live local fight (only for the local angler). */
  fight: LocalFight | null;
  now: number;
}

const has = (g: Game, id: string) => { try { return !!g.sprites?.has(id); } catch { return false; } };

/** An item icon re-anchored at its centre (icons are top-left anchored). */
function centred(g: Game, itemId: string): string | Frame {
  const id = g.content.items.find(itemId)?.sprite ?? `item.${itemId}`;
  try {
    if (!g.sprites?.has(id)) return id;
    const f = g.sprites.frame(id, 0);
    return withAnchor(f, f.w / 2, f.h / 2);
  } catch { return id; }
}

/** Pixel plot with dedupe of consecutive identical pixels. */
function plotLine(r: IRenderer, pts: { x: number; y: number }[], frame: number, sortY: number, alpha = 1): void {
  let lx = NaN, ly = NaN;
  for (const p of pts) {
    const x = Math.round(p.x), y = Math.round(p.y);
    if (x === lx && y === ly) continue;
    lx = x; ly = y;
    r.sprite({ sprite: 'fx.fishing.px', frame, x, y, layer: 'sorted', sortY, alpha, lit: true });
  }
}

function bezier(ax: number, ay: number, cx: number, cy: number, bx: number, by: number, n: number): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push({ x: u * u * ax + 2 * u * t * cx + t * t * bx, y: u * u * ay + 2 * u * t * cy + t * t * by });
  }
  return out;
}

/** Remote anglers do not run the fight: a plausible rhythm from the timeline keeps their line alive. */
function fakeView(tl: Timeline, now: number): { tension: number; phase: string; phaseT: number } {
  const t = now - tl.since + tl.wob;
  const cyc = t % 3.2;
  if (cyc < 1.8) return { tension: 0.45 + Math.sin(t * 4) * 0.05, phase: 'rest', phaseT: cyc / 1.8 };
  if (cyc < 2.2) return { tension: 0.5, phase: 'tell', phaseT: (cyc - 1.8) / 0.4 };
  return { tension: 0.65 + Math.sin(t * 13) * 0.1, phase: 'surge', phaseT: (cyc - 2.2) / 1 };
}

/** Where the fish/bobber sits during the fight (darting with surges). */
function fightOffset(L: Readonly<LineState>, v: { phase: string; phaseT: number; tension: number }, t: number, pattern: string): { x: number; y: number } {
  const side = L.dir === 'left' || L.dir === 'right' ? 'y' : 'x';
  let ox = 0, oy = 0;
  const swing = Math.sin(t * 1.7) * 3;
  if (v.phase === 'surge') {
    const k = Math.sin(v.phaseT * Math.PI);
    const amp = pattern === 'darter' ? 7 : pattern === 'bulldog' ? 4 : pattern === 'diver' ? 3 : 5;
    const dart = pattern === 'darter' ? Math.sign(Math.sin(t * 2.3)) : Math.sin(t * 0.9);
    if (side === 'x') ox = dart * amp * k; else oy = dart * amp * k * 0.6;
    // pulled away from the angler
    const away = 3 * k;
    if (L.dir === 'down') oy += away; else if (L.dir === 'up') oy -= away; else if (L.dir === 'left') ox -= away; else ox += away;
    ox += Math.sin(t * 31) * 0.8; oy += Math.cos(t * 27) * 0.5;
  } else if (v.phase === 'tell') {
    ox = Math.sin(t * 40) * 0.9;
  } else {
    if (side === 'x') ox = swing; else oy = swing * 0.5;
  }
  return { x: ox, y: oy };
}

export function drawAngler(g: Game, r: IRenderer, a: AnglerDraw): void {
  const { e, L, tl, fight, now } = a;
  const dir = L.dir;
  const [hx, hy] = HAND[dir];
  const handX = e.x + hx, handY = e.y + hy;
  const dvx = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
  const dvy = dir === 'up' ? -1 : dir === 'down' ? 1 : 0;
  const sortBase = e.y + (dir === 'up' ? -1 : 1);
  const age = now - tl.castAt;
  const phaseAge = now - tl.since;

  // ---- tension (0..1) for rod bend + line sag
  let tension = 0.25;
  let fv: { phase: string; phaseT: number; tension: number } | null = null;
  if (L.phase === 'fight') {
    fv = fight && fight.seq === L.seq ? fight.view as FightView : fakeView(tl, now);
    tension = fv.tension;
  } else if (L.phase === 'bite') tension = 0.55;
  else if (L.phase === 'wait') tension = 0.15;

  // ---- bobber / fish point
  let bx = L.bx, by = L.by;
  let inFlight = false;
  if ((L.phase === 'wait' || L.phase === 'bite') && age < FLIGHT_S) {
    inFlight = true;
    const k = age / FLIGHT_S;
    bx = handX + (L.bx - handX) * k;
    by = handY - 12 + (L.by - handY + 12) * k - Math.sin(k * Math.PI) * (14 + Math.hypot(L.bx - handX, L.by - handY) * 0.25);
  }
  if (L.phase === 'fight' && fv) {
    const off = fightOffset(L, fv, now - tl.since + tl.wob, L.fight?.pattern ?? 'steady');
    bx += off.x; by += off.y;
  }
  let reelK = 0;
  if (L.phase === 'reel') {
    reelK = Math.min(1, phaseAge / 0.45);
    bx = L.bx + (handX - L.bx) * reelK;
    by = L.by + (handY - 8 - L.by) * reelK - Math.sin(reelK * Math.PI) * 10;
  }

  // ---- rod: hand -> tip (bends toward the bobber under tension)
  const TIP: Record<Dir, [number, number]> = { down: [4, 3], up: [3, -24], left: [-15, -10], right: [15, -10] };
  let tipX = handX + TIP[dir][0];
  let tipY = handY + TIP[dir][1];
  const pull = Math.min(1, tension) * (L.phase === 'fight' ? 1 : 0.4);
  const tdx = bx - tipX, tdy = by - tipY;
  const td = Math.max(1, Math.hypot(tdx, tdy));
  tipX += (tdx / td) * pull * 5; tipY += (tdy / td) * pull * 6;
  const rodMid = { x: (handX + tipX) / 2 - (tipY - handY) * 0.08 * pull, y: (handY + tipY) / 2 + (tipX - handX) * 0.08 * pull };
  const rodPts = bezier(handX, handY, rodMid.x, rodMid.y, tipX, tipY, 14);
  const rodSort = dir === 'up' ? e.y + 0.4 : sortBase + 0.4;
  rodPts.forEach((p, i) => {
    const f = i === 2 ? PX.rodMetal : i < 6 ? PX.rodDark : PX.rodLight;
    r.sprite({ sprite: 'fx.fishing.px', frame: f, x: Math.round(p.x), y: Math.round(p.y), layer: 'sorted', sortY: rodSort, lit: true });
  });

  // ---- line
  const snapped = L.phase === 'reel' && tl.result?.outcome === 'snap';
  if (L.phase !== 'landed' && !snapped) {
    const dist = Math.hypot(bx - tipX, by - tipY);
    const sag = Math.max(0, (1 - Math.min(1, tension * 1.4))) * Math.min(22, dist * 0.35 + 3) * (inFlight ? 0.3 : 1);
    const mx = (tipX + bx) / 2, my = (tipY + by) / 2 + sag;
    const pts = bezier(tipX, tipY, mx, my, bx, by - 1, Math.max(8, Math.ceil((dist + sag) * 1.6)));
    const strainHot = L.phase === 'fight' && fight?.view && fight.view.tension > fight.view.hi;
    const frame = strainHot && Math.floor(now * 14) % 2 === 0 ? PX.red : tension > 0.6 ? PX.lineTaut : PX.line;
    plotLine(r, pts, frame, sortBase + 0.3, 0.95);
  } else if (snapped && reelK < 1) {
    // two loose halves fluttering
    const a2 = 1 - reelK;
    plotLine(r, bezier(tipX, tipY, tipX + dvx * 6, tipY + 10, tipX + dvx * 3 + Math.sin(now * 9) * 3, tipY + 16, 12), PX.line, sortBase + 0.3, a2);
  }

  // ---- ripples, shadows (water), bobber
  const water = !inFlight && (L.phase === 'wait' || L.phase === 'bite' || L.phase === 'fight');
  if (water) {
    const ripT = ((now - tl.castAt) % 1.7) / 1.7;
    if (has(g, 'fx.fishing.ripple')) r.sprite({ sprite: 'fx.fishing.ripple', frame: Math.min(4, Math.floor(ripT * 5)), x: bx, y: by + 2, layer: 'sorted', sortY: by - 24, alpha: 0.75 * (1 - ripT * 0.6), lit: true });
    if (L.phase === 'wait' && L.shadow > 0) drawShadow(g, r, L, tl, now);
  }
  if (L.phase === 'wait' || L.phase === 'bite') {
    let frame = 0;
    let dy = Math.sin(now * 3.1 + tl.wob) * 0.7;
    const sinceNib = now - tl.nibAt;
    if (!inFlight && sinceNib < 0.28) { frame = 1; dy += 1; }
    if (L.phase === 'bite') { frame = phaseAge < 0.12 ? 1 : 2; dy = 1.5; }
    if (inFlight) frame = 0;
    r.sprite({ sprite: 'fx.fishing.bobber', frame, x: bx, y: by + dy, layer: 'sorted', sortY: by, lit: true });
  } else if (L.phase === 'fight' && fv) {
    const surge = fv.phase === 'surge';
    const faint = fight?.seq === L.seq ? (L.fight?.mods.faint ?? 0) : 0;
    r.sprite({ sprite: 'fx.fishing.bobber', frame: surge ? 2 : 1, x: bx, y: by + 1, layer: 'sorted', sortY: by, lit: true, alpha: 1 - faint * 0.6 });
    // leap: the fish is in the air
    if (fv.phase === 'leap' && L.catchId) {
      const k = fv.phaseT;
      r.sprite({ sprite: centred(g, L.catchId), x: bx, y: by - 2, z: Math.sin(k * Math.PI) * 16, layer: 'sorted', sortY: by + 0.5, rot: (k - 0.5) * 1.6 * (dvx || 1), scaleX: 0.8, scaleY: 0.8, lit: true, shadow: 'blob' });
    }
  } else if (L.phase === 'reel' && reelK < 1 && !snapped) {
    r.sprite({ sprite: 'fx.fishing.bobber', frame: 0, x: bx, y: by, layer: 'sorted', sortY: sortBase + 0.5, lit: true });
  }

  // ---- the catch: arcs out of the water into the angler's hands, then held overhead
  if (L.phase === 'landed' && tl.result?.item) {
    const id = centred(g, tl.result.item);
    const k = Math.min(1, phaseAge / 0.5);
    const headX = e.x, headY = e.y - 36;
    const x = L.bx + (headX - L.bx) * k;
    const y = L.by + (headY - L.by) * k - Math.sin(k * Math.PI) * 18;
    const bob = k >= 1 ? Math.sin(phaseAge * 5) * 0.8 : 0;
    const pop = k >= 1 ? 1 + Math.max(0, 0.25 - (phaseAge - 0.5)) * 1.2 : 0.8;
    r.sprite({ sprite: id, x, y: y + bob, layer: 'sorted', sortY: e.y + 2, scaleX: pop, scaleY: pop, rot: k < 1 ? (1 - k) * 2.5 : 0, lit: true });
  }

  // ---- the bite: "!" over the angler's head
  if (L.phase === 'bite' && has(g, 'fx.fishing.alert')) {
    const pop = phaseAge < 0.15 ? 0.8 + phaseAge * 6 : 1.5 + Math.sin(phaseAge * 18) * 0.08;
    r.sprite({ sprite: 'fx.fishing.alert', frame: Math.floor(phaseAge * 6) % 2, x: e.x + 9, y: e.y - 34, layer: 'overhead', scaleX: pop, scaleY: pop, lit: false });
  }
}

/** Fish shadows drifting near the bobber (darker/larger for rarer fish); they close in on nibbles. */
function drawShadow(g: Game, r: IRenderer, L: Readonly<LineState>, tl: Timeline, now: number): void {
  if (!has(g, 'fx.fishing.shadow')) return;
  const frame = Math.max(0, Math.min(3, L.shadow - 1));
  const t = now - tl.castAt + tl.wob;
  const approach = Math.min(1, (now - tl.castAt) / 6);
  const nib = Math.max(0, 1 - (now - tl.nibAt) / 0.5);
  const rad = (16 - approach * 6) * (1 - nib * 0.7);
  const ang = t * 0.7;
  const x = L.bx + Math.cos(ang) * rad;
  const y = L.by + 3 + Math.sin(ang) * rad * 0.45;
  const alpha = [0.32, 0.42, 0.55, 0.7][frame] * Math.min(1, (now - tl.castAt) / 1.5);
  r.sprite({ sprite: 'fx.fishing.shadow', frame, x, y, layer: 'sorted', sortY: L.by - 30, alpha, flipX: Math.sin(ang) > 0, lit: true });
}

/** Preview of where the bobber would land at the current charge (local, while charging the cast). */
export function drawCastTarget(g: Game, r: IRenderer, x: number, y: number, ok: boolean, now: number): void {
  if (!has(g, 'fx.fishing.target')) return;
  r.sprite({ sprite: 'fx.fishing.target', frame: ok ? 0 : 1, x, y: y + 3, layer: 'sorted', sortY: y - 24, alpha: 0.65 + Math.sin(now * 8) * 0.25, lit: false });
}

export const tileCentre = (t: number) => t * TILE + TILE / 2;
