/**
 * Small wildlife.
 *   wild.frog         16x16  paddy frog: idle (front, 2 f throat pulse) 0-1 · hop.right 2-5 · hop.left 6-9 ·
 *                             idle.right 10-11 · idle.left 12-13. Anims idle, idle.<dir>, hop.<right|left> (no loop), hop.
 *   wild.squirrel     16x16  red squirrel: idle.right 0-1 (nibble) · scamper.right 2-5 · idle.left 6-7 · scamper.left 8-11.
 *   wild.fish_shadow  32x16  centre anchor, top-down dark silhouettes under water, swimming right; frames small 0-3,
 *                             medium 4-7, large 8-11. Anims small, medium (= idle), large. Flip X in the renderer for left.
 */
import { outline, sheet } from '@/art/kit';
import type { AnimDef, SpriteSource } from '@/core/art';
import { Rig, fluff } from '../animals/_lib';

// ---------------------------------------------------------------------------------------------- frog

function frog(r: Rig, mode: 'front' | 'side', f: number, hop: boolean): void {
  const G = 15;
  if (mode === 'front') {
    const pulse = f === 1;
    r.blob(r.ell(4.5, 13.5, 2, 1.6), 'moss', { from: 2, to: 4 }); // haunches
    r.blob(r.ell(11.5, 13.5, 2, 1.6), 'moss', { from: 2, to: 4 });
    r.blob(r.ell(8, 11.5, 4.4, 3.4), 'moss', { from: 2, to: 5 });
    if (pulse) r.blob(r.ell(8, 13.4, 2.2, 1.4), 'paper', { from: 2, to: 4 });
    else r.blob(r.ell(8, 13.6, 1.8, 1), 'paper', { from: 2, to: 3 });
    for (const x of [5, 11]) { r.blob(r.ell(x - 0.5 + (x > 8 ? 1 : 0), 8.6, 1.6, 1.5), 'moss', { from: 3, to: 5 }); r.dot(x - (x > 8 ? 0 : 1), 8, 'ink.0'); r.dot(x - (x > 8 ? 0 : 1) + (x > 8 ? -1 : 1), 8, 'straw.3'); }
    r.dots([[6, 11], [9, 10], [10, 12]], 'moss.1'); // spots
    r.dots([[5, 15], [6, 15], [10, 15], [11, 15]], 'moss.3'); // toes
    return;
  }
  const ph = hop ? f : -1;
  r.oy = hop ? [0, -3, -4, -1][ph] : 0;
  const stretch = hop && (ph === 1 || ph === 2);
  if (stretch) {
    // legs trailing
    r.blob(r.poly([[3, 12], [0.5, 14.5], [1.5, 15], [5, 13]]), 'moss', { from: 2, to: 4 });
    r.blob(r.ell(8, 11, 4.4, 2.4), 'moss', { from: 2, to: 5 });
  } else {
    r.blob(r.ell(5, 13.4, 2.6, 1.8), 'moss', { from: 2, to: 4 }); // folded haunch
    r.blob(r.poly([[4.5, 9], [12, 9.6], [12.5, 13], [5, 14]]).intersect(r.ell(8.4, 11.6, 4.8, 3)), 'moss', { from: 2, to: 5 });
    r.dots([[10, 15], [11, 15]], 'moss.3');
  }
  r.blob(r.ell(10.4, 9 + (stretch ? 0.4 : 0), 1.6, 1.5), 'moss', { from: 3, to: 5 });
  r.dot(11, 9, 'ink.0'); r.dot(10, 9, 'straw.3');
  r.hl(11, 13, stretch ? 11 : 12, 'moss.1'); // mouth line
  r.dots([[6, 10], [8, 11]], 'moss.1');
  if (!stretch && f === 1 && !hop) r.blob(r.ell(11.5, 12.8, 1.2, 1), 'paper', { from: 3, to: 4 });
  void G;
}

function frogSheet(): SpriteSource {
  const anims: Record<string, AnimDef> = {
    idle: { frames: [0, 0, 0, 1], fps: 3 }, 'idle.down': { frames: [0, 0, 0, 1], fps: 3 },
    'hop.right': { frames: [2, 3, 4, 5], fps: 10, loop: false }, 'hop.left': { frames: [6, 7, 8, 9], fps: 10, loop: false },
    'idle.right': { frames: [10, 10, 10, 11], fps: 3 }, 'idle.left': { frames: [12, 12, 12, 13], fps: 3 },
  };
  anims.hop = anims['hop.right'];
  return sheet({
    id: 'wild.frog', w: 16, h: 16, frames: 14, anims, meta: { shadow: 'blob' },
    draw: (c, f) => {
      const left = (f >= 6 && f <= 9) || f >= 12;
      const r = new Rig(c, left);
      if (f < 2) frog(r, 'front', f, false);
      else if (f < 10) frog(r, 'side', (f - 2) % 4, true);
      else frog(r, 'side', (f - 10) % 2, false);
      outline(c, {});
    },
  });
}

// ---------------------------------------------------------------------------------------------- squirrel

function squirrel(r: Rig, act: 'idle' | 'scamper', f: number): void {
  const C = 'hair_chestnut';
  if (act === 'idle') {
    // sitting up, tail curled over the back, nibbling (paws to mouth on f1)
    fluff(r.c, r.poly([[5, 14], [2.5, 10], [3, 5], [6, 3.5], [7.5, 6], [5.5, 9], [7, 13]]), C, { seed: 4, density: 0.9 });
    r.blob(r.ell(8.6, 11.4, 2.6, 3.4), C, { from: 0, to: 2 });
    r.blob(r.ell(9.4, 12, 1.4, 2.2), 'paper', { from: 2, to: 3 });
    r.blob(r.ell(10, 7.4, 2.1, 1.9), C, { from: 0, to: 2 });
    r.dots([[9, 5], [9, 4]], `${C}.1`); r.dot(10, 5, `${C}.2`); // ear tuft
    r.dot(11, 7, 'ink.0'); r.dot(12, 8, 'ink.1');
    r.dots(f ? [[11, 9], [11, 10]] : [[10, 11], [11, 11]], `${C}.1`); // paws
    if (f) r.dot(12, 9, 'wood.4'); // a nut
    r.dots([[8, 15], [9, 15], [10, 15]], `${C}.1`);
    return;
  }
  const y = [0, -2, -2, 0][f];
  const stretch = f === 1 || f === 2;
  r.oy = y;
  // tail streams behind, rising
  fluff(r.c, r.poly([[5, 11], [1.5, 9 - (stretch ? 1 : 0)], [1, 5 + (stretch ? 2 : 0)], [3.5, 5 + (stretch ? 2 : 0)], [6, 10]]), C, { seed: 6, density: 0.9 });
  r.blob(stretch ? r.ell(8.6, 11.5, 4, 1.8) : r.ell(8.2, 11.6, 3, 2.4), C, { from: 0, to: 2 });
  r.blob(r.ell(12, 10.4, 1.9, 1.7), C, { from: 0, to: 2 });
  r.dot(12, 8, `${C}.1`);
  r.dot(12, 10, 'ink.0');
  const legs = stretch ? [[5, 13], [13, 13]] : [[7, 14], [9, 14], [7, 15], [9, 15]];
  r.dots(legs as Array<[number, number]>, `${C}.1`);
}

function squirrelSheet(): SpriteSource {
  const anims: Record<string, AnimDef> = {
    'idle.right': { frames: [0, 0, 1, 0, 1], fps: 4 }, 'scamper.right': { frames: [2, 3, 4, 5], fps: 12 },
    'idle.left': { frames: [6, 6, 7, 6, 7], fps: 4 }, 'scamper.left': { frames: [8, 9, 10, 11], fps: 12 },
  };
  anims.idle = anims['idle.right']; anims.scamper = anims['scamper.right'];
  anims['walk.right'] = anims['scamper.right']; anims['walk.left'] = anims['scamper.left'];
  return sheet({
    id: 'wild.squirrel', w: 16, h: 16, frames: 12, anims, meta: { shadow: 'blob' },
    draw: (c, i) => {
      const left = i >= 6, k = i % 6;
      squirrel(new Rig(c, left), k < 2 ? 'idle' : 'scamper', k < 2 ? k : k - 2);
      outline(c, {});
    },
  });
}

// ---------------------------------------------------------------------------------------------- fish shadow

function fishShadow(): SpriteSource {
  const anims: Record<string, AnimDef> = {
    small: { frames: [0, 1, 2, 3], fps: 6 }, medium: { frames: [4, 5, 6, 7], fps: 5 }, large: { frames: [8, 9, 10, 11], fps: 4 },
  };
  anims.idle = anims.medium;
  return sheet({
    id: 'wild.fish_shadow', w: 32, h: 16, frames: 12, anchor: 'c', anims, meta: { shadow: 'none', layer: 'water' },
    draw: (c, i) => {
      const size = [0.5, 0.8, 1.25][Math.floor(i / 4)], ph = (i % 4) * (Math.PI / 2);
      const L = 20 * size, x0 = 16 - L / 2;
      for (let s = 0; s <= L; s++) {
        const u = s / L;
        const cy = 8 + Math.sin(ph - u * 3) * (1 - u) * 1.4 * size;
        const hw = u < 0.15 ? 0.6 + (0.15 - u) * 8 * size : (0.8 + 2.2 * Math.sin(Math.min(1, u) * Math.PI * 0.85)) * size;
        for (let y = Math.floor(cy - hw); y <= Math.ceil(cy + hw); y++) {
          const d = Math.abs(y + 0.5 - cy) / hw;
          if (d > 1) continue;
          c.set(Math.round(x0 + s), y, d < 0.5 && u > 0.25 ? 'deep.0' : 'deep.1');
        }
      }
    },
  });
}

export default [frogSheet(), squirrelSheet(), fishShadow()];
