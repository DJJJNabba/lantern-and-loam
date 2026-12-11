/** Extra-pose layout helpers for wildlife sheets (not an art module). Extras are appended after the 38 standard frames. */
import type { AnimDef } from '@/core/art';
import { STD_POSES, stdAnims, type AnimTiming, type Dir, type Pose } from '../animals/_lib';

export interface Extra { act: string; dirs: Dir[]; frames: number; fps: number; loop?: boolean }

export function withExtras(extras: Extra[], t: AnimTiming = {}): { poses: Pose[]; anims: Record<string, AnimDef> } {
  const poses = [...STD_POSES];
  const anims = stdAnims(t);
  for (const e of extras) {
    for (const d of e.dirs) {
      const start = poses.length;
      for (let f = 0; f < e.frames; f++) poses.push({ dir: d, act: e.act, f });
      const a: AnimDef = { frames: Array.from({ length: e.frames }, (_, i) => start + i), fps: e.fps };
      if (e.loop === false) a.loop = false;
      anims[`${e.act}.${d}`] = a;
      if (!anims[e.act]) anims[e.act] = a;
    }
  }
  return { poses, anims };
}

/** Add alias anims (e.g. trot.<dir> = walk.<dir> at another fps). */
export function alias(anims: Record<string, AnimDef>, name: string, from: string, fps?: number): void {
  for (const d of ['down', 'up', 'right', 'left', '']) {
    const src = anims[d ? `${from}.${d}` : from];
    if (src) anims[d ? `${name}.${d}` : name] = { ...src, fps: fps ?? src.fps };
  }
}
