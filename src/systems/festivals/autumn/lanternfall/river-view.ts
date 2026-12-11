/**
 * Lanternfall — the river of light, client side. On the bell every client builds the flow field from the venue's
 * water, launches the village's lanterns from the downstream side of Lantern Bridge (a great lantern for each great
 * lantern burning, every player's own painted lantern), and draws them: soft bobbing bodies, glow halos, long
 * shimmering reflections on the water, light pools capped well under the renderer's budget. The camera follows the
 * local player's lantern round the bend for a few seconds. Purely cosmetic and local (ARCHITECTURE §3 rule 6/8).
 */
import type { Game } from '@/core/game';
import type { Json, RGB } from '@/core/types';
import type { IMap } from '@/core/world';
import { prng } from '../kit';
import { local, localMap, resetLocal, sfx } from '../stage';
import { INK_COLORS, MOTIF_H, MOTIF_W, PAPERS, PAPER_LIGHT, getBit, sanitizeDesign, type LanternDesign } from './design';
import { bob, buildFlowField, createFlotilla, launch, stepFlotilla, type Flotilla } from './river';

export const VENUE = 'kettlewick';
const CAPACITY = 320;
const WAVE = 150;            // lanterns in the first wave
const WAVE_SECONDS = 75;
const TRICKLE = 1.6;         // seconds between late floaters afterwards
const LIGHT_CAP = 24;        // of the renderer's 64
const FOLLOW_SECONDS = 9;

export interface FloatData { seed: number; lit: number; designs: Record<string, LanternDesign>; released: Record<string, number> }

interface Spawn { at: number; x: number; y: number; kind: number; paper: number; owner: string | null }
interface RiverLocal {
  fl: Flotilla | null;
  t: number;
  queue: Spawn[];
  next: number;
  trickleAt: number;
  launchCol: { x: number; ys: number[] };
  center: { x: number; y: number };
  rnd: () => number;
  designs: Map<string, LanternDesign>;
  released: Set<string>;
  follow: { slot: number; until: number; started: boolean } | null;
  ring: { x: number; y: number; lit: boolean }[];
  ringAt: number;
  bridge: (tx: number, ty: number) => boolean;
  inkRgb: Map<string, RGB>;
}

const key = (game: Game) => `lf.river.${game.clock.dayIndex}`;

function waterGrid(m: IMap) {
  const bridge = (x: number, y: number) => m.inBounds(x, y) && m.terrainAt(x, y).startsWith('bridge');
  return { w: m.width, h: m.height, water: (x: number, y: number) => m.isWater(x, y) || bridge(x, y), bridge };
}

/** Bridge rect from the `festival.lanternfall` zone (zone = bridge grown by 8 tiles E/W and 2 N/S). */
function bridgeRect(m: IMap): { x: number; y: number; w: number; h: number } {
  const z = m.zone?.('festival.lanternfall') ?? m.zones.find((zz) => zz.id === 'festival.lanternfall');
  if (z) return { x: z.area.x + 8, y: z.area.y + 2, w: Math.max(1, z.area.w - 16), h: Math.max(1, z.area.h - 4) };
  const s = m.spot('bridge.middle');
  return s ? { x: s.tx - 1, y: s.ty - 3, w: 3, h: 7 } : { x: 55, y: 52, w: 3, h: 7 };
}

function setupRiver(game: Game, data: FloatData): RiverLocal | null {
  const w = game.world; if (!w || !w.hasMap(VENUE)) return null;
  const m = w.map(VENUE);
  const g = waterGrid(m);
  const br = bridgeRect(m);
  const midY = br.y + Math.floor(br.h / 2);
  const field = buildFlowField(g, [br.x + Math.floor(br.w / 2), midY], [-1, 1]);
  if (!field) return null;
  // downstream side of the bridge: lower distance to the mouth
  const d = (x: number, y: number) => (m.inBounds(x, y) ? field.dist[y * field.w + x]! : -1);
  const west = d(br.x - 1, midY), east = d(br.x + br.w, midY);
  const col = west >= 0 && (east < 0 || west <= east) ? br.x - 1 : br.x + br.w;
  const ys: number[] = [];
  for (let y = br.y; y < br.y + br.h; y++) if (m.isWater(col, y)) ys.push(y);
  if (!ys.length) ys.push(midY);
  const rnd = prng(data.seed);
  const fl = createFlotilla(field, CAPACITY, data.seed);
  const queue: Spawn[] = [];
  for (let k = 0; k < WAVE; k++) {
    const at = 1.2 + Math.pow(rnd(), 1.15) * WAVE_SECONDS;
    const y = ys[Math.floor(rnd() * ys.length)]! * 16 + 4 + rnd() * 8;
    const x = col * 16 + 8 + (col < br.x ? -1 : 1) * rnd() * 44;
    const r = rnd();
    const paper = r < 0.42 ? 0 : 1 + Math.floor(rnd() * (PAPERS.length - 1));
    queue.push({ at, x, y, kind: 0, paper, owner: null });
  }
  // one great lantern for each great lantern lit (they go out together, a breath after the bell)
  for (let k = 0; k < Math.min(9, data.lit); k++) {
    queue.push({ at: 3 + k * 2.2, x: col * 16 + 8 + (col < br.x ? -1 : 1) * 10, y: ys[k % ys.length]! * 16 + 8, kind: 2, paper: 0, owner: `great${k}` });
  }
  queue.sort((a, b) => a.at - b.at);
  // the Ninefold Ring's witness lanterns
  const ring = m.objectsOf('rite_witness').map((o) => {
    const rite = String((o.state as Record<string, Json>)?.rite ?? (game.content.objects.find(o.type)?.props as Record<string, Json> | undefined)?.rite ?? '');
    return { x: o.tx * 16 + 8, y: o.ty * 16 + 4, lit: rite ? game.flags.has(`rite.${rite}`) || game.flags.has(`lantern.${rite}`) : false };
  });
  const inkRgb = new Map<string, RGB>();
  for (const [ink, name] of Object.entries(INK_COLORS)) { try { const c = game.ui.color(name); inkRgb.set(ink, [c[0], c[1], c[2]]); } catch { inkRgb.set(ink, [0.15, 0.1, 0.2]); } }
  return {
    fl, t: 0, queue, next: 0, trickleAt: WAVE_SECONDS + 2, launchCol: { x: col, ys }, center: { x: col * 16 + 8, y: midY * 16 + 8 },
    rnd, designs: new Map(), released: new Set(), follow: null, ring, ringAt: 0.6, bridge: g.bridge, inkRgb,
  };
}

/** Per frame on every client on the venue. */
export function riverUpdate(game: Game, dt: number, raw: Json | undefined): void {
  if (!raw || localMap(game) !== VENUE) return;
  const data = raw as unknown as FloatData;
  const R = local<RiverLocal | null>(game, key(game), () => setupRiver(game, data));
  if (!R || !R.fl) return;
  R.t += dt;
  // released players' lanterns (at the bell everyone with a design; late releases later)
  for (const [pid] of Object.entries(data.released ?? {})) {
    if (R.released.has(pid)) continue;
    R.released.add(pid);
    const des = sanitizeDesign(data.designs?.[pid] ?? null);
    R.designs.set(pid, des);
    const y = R.launchCol.ys[Math.floor(R.launchCol.ys.length / 2)]! * 16 + 8 + (R.released.size % 3 - 1) * 4;
    const slot = launch(R.fl, R.launchCol.x * 16 + 8, y, 1, Math.max(0, PAPERS.indexOf(des.paper)), pid);
    sfx(game, 'lantern.float', { x: R.launchCol.x * 16, y, mapId: VENUE });
    if (pid === game.player.id && slot >= 0) R.follow = { slot, until: R.t + FOLLOW_SECONDS, started: false };
  }
  while (R.next < R.queue.length && R.queue[R.next]!.at <= R.t) {
    const s = R.queue[R.next++]!;
    launch(R.fl, s.x, s.y, s.kind, s.paper, s.owner);
  }
  if (R.t > R.trickleAt) {
    R.trickleAt = R.t + TRICKLE * (0.6 + R.rnd() * 0.8);
    const y = R.launchCol.ys[Math.floor(R.rnd() * R.launchCol.ys.length)]! * 16 + 4 + R.rnd() * 8;
    launch(R.fl, R.launchCol.x * 16 + 8, y, 0, R.rnd() < 0.4 ? 0 : 1 + Math.floor(R.rnd() * (PAPERS.length - 1)));
  }
  stepFlotilla(R.fl, Math.min(dt, 0.05));
  // the camera follows your lantern round the bend
  const cam = game.camera;
  if (R.follow && cam) {
    const i = R.follow.slot; const fl = R.fl;
    if (R.t < R.follow.until && fl.alive[i] && fl.owner[i] === game.player.id) {
      if (!R.follow.started) { R.follow.started = true; try { game.player.lock('festb.float'); } catch { /* */ } void cam.panTo(fl.x[i]!, fl.y[i]! - 8, 1.1); }
      else if (R.t > R.follow.until - FOLLOW_SECONDS + 1.2) void cam.panTo(fl.x[i]!, fl.y[i]! - 8, 0);
    } else {
      R.follow = null;
      const e = game.player.entity;
      void cam.panTo(e.x, e.y - 8, 1.2).then(() => { cam.follow(null); try { game.player.unlock('festb.float'); } catch { /* */ } });
    }
  }
}

const WHITE: RGB = [1, 1, 1];
const tmpTint: [number, number, number] = [1, 1, 1];

/** World-space drawing (every frame, on the venue). */
export function riverDraw(game: Game): void {
  const r = game.renderer;
  const R = local<RiverLocal | null>(game, key(game), () => null);
  if (!r || !R || !R.fl) return;
  const fl = R.fl;
  const b = game.camera?.bounds; const margin = 24;
  const cx = b ? b.x + b.w / 2 : R.center.x, cy = b ? b.y + b.h / 2 : R.center.y;
  const t = r.time;
  // light pools: nearest to the view centre (own lantern and great lanterns first)
  const picks: number[] = [];
  for (let i = 0; i < fl.x.length; i++) {
    if (!fl.alive[i]) continue;
    const x = fl.x[i]!, y = fl.y[i]!;
    if (b && (x < b.x - margin || x > b.x + b.w + margin || y < b.y - margin || y > b.y + b.h + margin)) continue;
    const tx = Math.floor(x / 16), ty = Math.floor(y / 16);
    if (R.bridge(tx, ty)) continue;     // under the bridge
    const kind = fl.kind[i]!;
    const col = kind === 1 ? PAPER_LIGHT[R.designs.get(fl.owner[i] ?? '')?.paper ?? 'amber'] : kind === 2 ? PAPER_LIGHT.amber : PAPER_LIGHT[PAPERS[fl.paper[i]!] ?? 'amber'];
    const age = fl.age[i]!;
    const fade = Math.min(1, age / 1.2);
    const { dy, rot } = bob(fl, i);
    const shimmer = 0.75 + 0.25 * Math.sin(t * 5.3 + fl.phase[i]! * 7);
    // long reflection streak + flipped body on the water
    r.sprite({ sprite: 'fx.shape.ball', x, y: y + 7, layer: 'glow', scaleX: kind === 2 ? 0.8 : 0.5, scaleY: kind === 2 ? 2.6 : 1.8, alpha: 0.13 * fade * shimmer, tint: col, lit: false });
    const sprite = kind === 2 ? 'fx.festb.lantern.great' : kind === 1 ? 'fx.festb.lantern.own' : 'fx.festb.lantern';
    const frame = kind === 1 ? Math.max(0, ['round', 'square', 'tall'].indexOf(R.designs.get(fl.owner[i] ?? '')?.frame ?? 'round')) : kind === 0 ? (i % 3) : 0;
    tmpTint[0] = 0.55 + col[0] * 0.45; tmpTint[1] = 0.55 + col[1] * 0.45; tmpTint[2] = 0.55 + col[2] * 0.45;
    r.sprite({ sprite, frame, x, y: y + 1, layer: 'detail', scaleY: -0.75, alpha: 0.28 * fade * shimmer, tint: [tmpTint[0], tmpTint[1], tmpTint[2]], lit: false });
    // the lantern itself, lowered onto the water as it fades in
    const z = (1 - fade) * 10;
    r.sprite({ sprite, frame, x, y: y + dy - z, layer: 'detail', rot, alpha: fade, tint: [col[0] * 0.92, col[1] * 0.88, col[2] * 0.85], lit: false });
    if (kind === 1) drawMotif(game, R, i, x, y + dy - z, fade);
    // halo
    r.sprite({ sprite: 'fx.shape.ball', x, y: y + dy - z - (kind === 2 ? 7 : 4), layer: 'glow', scaleX: kind === 2 ? 2.6 : kind === 1 ? 1.8 : 1.0, scaleY: kind === 2 ? 2.6 : kind === 1 ? 1.8 : 1.0, alpha: (kind === 0 ? 0.12 : kind === 1 ? 0.22 : 0.16) * fade * (0.85 + 0.15 * shimmer), tint: col, lit: false });
    picks.push(i);
  }
  // light budget: own + great lanterns always, then nearest to the view centre
  picks.sort((a, c) => {
    const pa = fl.kind[a]! > 0 ? -1e9 : 0, pc = fl.kind[c]! > 0 ? -1e9 : 0;
    return pa + Math.hypot(fl.x[a]! - cx, fl.y[a]! - cy) - (pc + Math.hypot(fl.x[c]! - cx, fl.y[c]! - cy));
  });
  for (let k = 0; k < Math.min(LIGHT_CAP, picks.length); k++) {
    const i = picks[k]!;
    const kind = fl.kind[i]!;
    const col = kind === 1 ? PAPER_LIGHT[R.designs.get(fl.owner[i] ?? '')?.paper ?? 'amber'] : PAPER_LIGHT[PAPERS[fl.paper[i]!] ?? 'amber'];
    r.light({ x: fl.x[i]!, y: fl.y[i]! - 4, radius: kind === 2 ? 52 : kind === 1 ? 40 : 26, color: col, intensity: kind === 0 ? 0.45 : 0.7, flicker: 0.35 });
  }
  // the Ninefold Ring answers the bell
  if (R.t > R.ringAt && R.t < R.ringAt + 14) {
    const k = Math.min(1, (R.t - R.ringAt) / 1.5) * Math.min(1, (R.ringAt + 14 - R.t) / 3);
    for (const w of R.ring) {
      if (!w.lit) continue;
      r.sprite({ sprite: 'fx.shape.ball', x: w.x, y: w.y - 6, layer: 'glow', scaleX: 3.2, scaleY: 3.2, alpha: 0.6 * k, tint: [1, 0.8, 0.45], lit: false });
      r.light({ x: w.x, y: w.y - 6, radius: 60, color: [1, 0.75, 0.4], intensity: k, flicker: 0.2 });
    }
  }
  void WHITE;
}

function drawMotif(game: Game, R: RiverLocal, i: number, x: number, y: number, alpha: number): void {
  const r = game.renderer; const d = R.designs.get(R.fl!.owner[i] ?? ''); if (!d) return;
  const ink = R.inkRgb.get(d.ink) ?? [0.15, 0.1, 0.2];
  // own-lantern sprite: 14x15 anchored bottom-centre; paper body from (1,1); motif 10x8 at (2,2)
  const ox = Math.round(x) - 7 + 2, oy = Math.round(y) - 15 + 2;
  for (let my = 0; my < MOTIF_H; my++) for (let mx = 0; mx < MOTIF_W; mx++) {
    if (!getBit(d.bits, mx, my)) continue;
    r.sprite({ sprite: 'fx.px', x: ox + mx, y: oy + my, layer: 'detail', alpha, tint: ink, lit: false, sortY: y + 1 });
  }
}

/** Forget the local river (festival over / map left). */
export function riverReset(game: Game): void { resetLocal(game, 'lf.river.'); }
