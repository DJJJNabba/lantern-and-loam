// F3a - GLIMPSE: Sill the Grey Heron stands over Mirror Tarn in the dawn mist beside the relit Lantern of Stream.
// The real awakening scene of `stream` on its own map, picked up once Sill has appeared; one slow push in.
// Also exports the glimpse staging shared by f3_fox / f3_moth / f3_owl.
import type { CutsceneStep } from '@/core/apis';
import { TILE } from '@/core/types';
import { defineShot, ease, lerp, type Ctx, type Look } from '../shot';
import { advanceUntil, neutralisePans, overrideAwakening, softenHush, step } from './f1_relight';

/** Warden sprite widths (src/art/wardens/README.md). */
const WARDEN_W: Record<string, number> = { stream: 56, grove: 96, craft: 96, moon: 96 };

export interface Glimpse {
  /** Lantern anchor, Warden feet, world px. */
  lx: number; ly: number; dy: number; wx: number; wy: number;
}

/**
 * Play the real awakening of `rite` at the first great lantern of the current map and return once the Warden has
 * arrived (`afterCatch` seconds after the lantern's heart catches). The farmer watches from `stand` (world px).
 */
export async function stageGlimpse(t: Ctx, rite: string, afterCatch: number, opts: { stand?: [number, number]; bloom?: number; look?: string; edit?: (s: CutsceneStep[]) => void } = {}): Promise<Glimpse> {
  const game = t.game;
  await t.until(() => game.systems.has('rites') && !!game.world.current);
  const map = game.world.current!;
  const o = map.objectsOf('rite_lantern')[0];
  const od = game.world.objectDef(o.type);
  const [fw, fh] = od.size ?? [1, 1];
  const lx = (o.tx + fw / 2) * TILE, ly = (o.ty + fh) * TILE, dy = od.light?.dy ?? -24;
  const e = game.player.entity;
  if (opts.stand) game.world.teleport(e, map.id, opts.stand[0], opts.stand[1], 'up');
  e.facing = 'down';
  t.cam.hold(lx, ly - 20);
  neutralisePans(t);
  overrideAwakening(t, rite, (steps) => {
    softenHush(steps, opts.bloom ?? 0.3);
    if (opts.look) setLook(steps, opts.look);
    opts.edit?.(steps);
    return steps;
  });
  await step(t, 0.3);
  const side = e.x <= lx ? 1 : -1;
  const wx = lx + side * (22 + (WARDEN_W[rite] ?? 80) / 2), wy = ly + 12;
  t.cmd(`rite ${rite} play`);
  const rites = game.systems.get('rites');
  await advanceUntil(t, () => rites.theatre(rite) === true, 40);
  await step(t, afterCatch);
  return { lx, ly, dy, wx, wy };
}

/** Swap the awakening's `hush` atmosphere preset for another cutscene preset (dawn / dusk / night ...). */
function setLook(steps: CutsceneStep[], preset: string): void {
  const visit = (list: unknown[]): void => {
    for (const s of list) {
      if (Array.isArray(s)) { visit(s); continue; }
      const st = s as { do?: string; preset?: string; steps?: unknown[] };
      if (st.do === 'atmosphere' && st.preset === 'hush') st.preset = preset;
      if (st.steps) visit(st.steps);
    }
  };
  visit(steps);
}

/** Screen position (frame fractions) of a world point under the post zoom (crop about cx, cy). */
export function onScreen(t: Ctx, x: number, y: number, zoom: number, vw: number, vh: number, cx = 0.5, cy = 0.5): [number, number] {
  return [cx + ((x - t.cam.x) / vw + 0.5 - cx) * zoom, cy + ((y - t.cam.y) / vh + 0.5 - cy) * zoom];
}

export default defineShot({
  id: 'f3_heron',
  params: 'map=mirror_tarn&spot=lantern_stream&time=0610&season=summer&weather=mist&freeze=1&hud=0&marker=0',
  seconds: 1.2,
  worldScale: 10,
  ambience: { lake: 0.55, 'birds.summer': 0.15, 'night.hush': 0.35 },
  async setup(t) {
    const g = await stageGlimpse(t, 'stream', 7.9, { bloom: 0.3, look: 'dawn' });
    t.s.g = g;
    t.s.x0 = (g.lx + g.wx) / 2 + 2;
  },
  preroll: 0,
  frame(t, i) {
    const g = t.s.g as Glimpse;
    if (i === 0) t.mark('sill');
    t.cam.x = (t.s.x0 as number) + i * 0.05;
    t.cam.y = g.ly - 22 - i * 0.04;
  },
  look(t, i): Partial<Look> {
    const g = t.s.g as Glimpse;
    const zoom = lerp(1.12, 1.24, ease.smooth(i / 72));
    const [rx, ry] = onScreen(t, g.wx, g.wy - 70, zoom, 384, 216);
    return {
      zoom, drift: 1, rays: 0.4, raysX: rx, raysY: ry, bloom: 0.22, bloomThreshold: 0.82, streak: 0.1,
      exposure: 1.0, vignette: 0.45, saturation: 1.18, contrast: 1.08,
      highlights: [1.08, 0.98, 0.96], shadows: [0.94, 0.98, 1.08], tint: [1.04, 0.98, 1.0], tilt: 0.25,
    };
  },
});
