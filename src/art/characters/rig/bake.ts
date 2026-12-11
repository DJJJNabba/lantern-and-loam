/**
 * bakeCharacter(look, id): the paper-doll generator. Resolves the look, builds every frame of every animation in
 * ARCHITECTURE §9 (layers -> mirror/rotate -> shade -> outline) and returns a 24x32 BakedSprite, anchor bottom-centre.
 */
import type { BakedSprite, SpriteSource } from '@/core/art';
import type { CharacterLook } from '@/core/schema/npc';
import { Mask, PixelCanvas, checkId } from '@/art/kit';
import { pal } from '@/art/palette';
import { FrameOps, FW, FH, render, type Pt } from './frame';
import { drawArms, drawCape, drawLegs, drawSkirt, drawTorso, paints } from './figure';
import { drawHead, headGeo } from './head';
import { drawAccessories, drawHat } from './gear';
import { hairMat, matOf, skinMat, type Mat } from './materials';
import { resolveLook, type ResolvedLook } from './options';
import { FACINGS, animLayout, skeleton, viewOf, type Facing } from './pose';

const POLES: ReadonlySet<string> = new Set(['staff_bell', 'crook', 'broom', 'umbrella', 'bug_net', 'lantern_pole', 'branch_stick', 'cane', 'pick_cane']);

/** Compose one frame. `facing` null = the undirected anims (sleep, hurt, cheer face the camera). */
export function composeFrame(look: ResolvedLook, anim: string, f: number, facing: Facing | null): PixelCanvas {
  const lie = anim === 'sleep';
  const lk: ResolvedLook = lie ? { ...look, height: look.height - 3, hat: { id: 'none', colors: [] }, acc: [] } : look;
  const view = facing ? viewOf(facing) : 'front';
  const k = skeleton(lk, anim, f, view);
  if (lie && f === 1 && !k.b.child) k.mouth = 'open';
  // a staff/pole is carried in front of the body in profile (never across the face); the hand stops swinging
  if (view === 'side' && !k.busy && !k.sit && lk.acc.some((a) => POLES.has(a.id))) {
    const s = k.shoulder[0];
    k.hand[0] = [Math.min(s[0] - 3.5, k.hx - k.rx - 0.5), s[1] + k.armLen - 3];
  }
  const fo = new FrameOps(FW, FH);
  const skin = skinMat(lk.skin);
  const p = paints(lk, skin);
  const g = headGeo(k);
  drawLegs(fo, k, lk, p);
  drawSkirt(fo, k, lk, p);
  drawTorso(fo, k, lk, p);
  drawArms(fo, k, lk, p);
  drawCape(fo, k, lk, p);
  const cover = drawHat(fo, g, lk.hat, skin, hairMat(lk.hair.color));
  drawHead(fo, g, lk, skin, cover);
  drawAccessories(fo, k, g, lk);
  if (facing === 'right') fo.flip();
  if (lie) tuckIn(fo, k, g.T + g.HR - 1, f, skin);
  return render(fo);
}

/**
 * Lying in bed, seen from above (¾ top-down = the front view laid flat): head on the pillow at the top of the lower
 * 24 rows, a quilt from the collar to the foot, 14 px wide so the sleeper stays inside a 1-tile bed (16 px with the
 * outline) instead of overhanging walls. Indigo + paper turn-down to match `furn.bed`. Frame 1 = breath (chest rises).
 */
function tuckIn(fo: FrameOps, k: ReturnType<typeof skeleton>, chin: number, f: number, skin: Mat): void {
  let top = FH;
  for (const op of fo.ops) {
    if (op.kind === 'mask') { const b = op.m.bounds(); if (b) top = Math.min(top, b.y); }
    else for (const [, y] of op.pts) top = Math.min(top, y);
  }
  const dy = 10 - top;
  fo.shiftAll(0, dy);
  const qy = Math.min(chin + dy + 3, 23) - (f === 1 ? 1 : 0); // quilt top (sheet turn-down)
  // keep head, hair and collar; everything below the turn-down is under the covers
  const keep = Mask.rect(FW, FH, 0, 0, FW, qy + 1);
  for (const op of fo.ops) {
    if (op.kind === 'mask') op.m = op.m.intersect(keep);
    else op.pts = op.pts.filter(([, y]) => y <= qy);
  }
  const x0 = 5, x1 = 18, by = 30;
  // quilt body: a soft ridge down the middle where the body lies, feet make two bumps at the bottom
  const quilt = Mask.rect(FW, FH, x0, qy + 2, x1 - x0 + 1, by - qy - 1);
  quilt.set(x0 + 4, by + 1); quilt.set(x0 + 5, by + 1); quilt.set(x1 - 5, by + 1); quilt.set(x1 - 4, by + 1);
  fo.add(quilt, matOf('indigo.0', 'indigo.1', 'indigo.2', 'indigo.3'), 90, { style: 'edge', frac: 0.25 });
  const ridge: Pt[] = [];
  for (let y = qy + 4; y < by - 2; y += 1) if ((y - qy) % 5 !== 0) ridge.push([x0 + 5, y]);
  const fold: Pt[] = [[x0 + 2, qy + 6], [x0 + 3, qy + 7], [x1 - 3, qy + 8], [x1 - 2, qy + 9], [x0 + 3, by - 4], [x1 - 3, by - 3]];
  fo.px(ridge, pal('indigo.3'), 91);
  fo.px(fold, pal('indigo.1'), 91);
  // three-dot motif like the bed quilt
  const motif: Pt[] = [[x0 + 9, qy + 6], [x0 + 10, qy + 7], [x0 + 8, qy + 7], [x0 + 3, qy + 12], [x0 + 4, qy + 13], [x0 + 2, qy + 13]];
  fo.px(motif.filter(([, y]) => y < by - 1), pal('straw.2'), 92);
  // sheet turn-down over the chest, hands resting on it
  const sheet = Mask.rect(FW, FH, x0, qy, x1 - x0 + 1, 2);
  fo.add(sheet, matOf('paper.1', 'paper.2', 'paper.3', 'paper.4'), 93, { style: 'edge', frac: 0.2 });
  const hx = k.cx;
  fo.px([[hx - 4, qy + 1], [hx - 3, qy + 1], [hx + 2, qy + 1], [hx + 3, qy + 1]], skin.m, 94);
  fo.px([[hx - 3, qy + 2], [hx + 3, qy + 2]], skin.s, 94);
}

/** Bake the full character sheet for a look. Throws only on an invalid id. */
export function bakeCharacter(look: CharacterLook, id: string): BakedSprite {
  checkId(id);
  const { look: r } = resolveLook(look);
  const layout = animLayout(r.gait);
  const frames = layout.index.map((e) => composeFrame(r, e.anim, e.f, e.facing).toImage());
  return {
    id, w: FW, h: FH, anchor: [FW / 2, FH], frames, anims: layout.anims,
    meta: { shadow: 'blob', character: true, facings: [...FACINGS], hand: { down: [17, 26], up: [6, 26], left: [10, 25], right: [13, 25] } },
  };
}

/** A lazily baked SpriteSource for art modules. */
export function characterSource(id: string, look: CharacterLook): SpriteSource {
  checkId(id);
  return { id, bake: () => bakeCharacter(look, id) };
}

/** Frame index of `anim.facing` frame f in a baked character sheet (for previews and tools). */
export function frameIndex(anim: string, facing: Facing | null, f = 0): number {
  const a = animLayout('normal').anims[facing ? `${anim}.${facing}` : anim];
  return a ? a.frames[Math.min(f, a.frames.length - 1)] : 0;
}
