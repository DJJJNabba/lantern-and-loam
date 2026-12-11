/**
 * Piano roll of the whole score (all segments on one time axis): theme-carrying lines in gold, bass in rust, pads as
 * dim bands, bells in pale blue, percussion as ticks along the bottom. Bar lines, bar numbers and section letters.
 */
import { compileSong, songEvents } from '../../../src/engine/audio/schedule.ts';
import { Canvas, type RGB } from './dsp.ts';
import type { Segment } from './score.ts';

export interface RollStats { notes: number; themeNotes: number; perSegment: Record<string, { notes: number; theme: number; lo: string; hi: string }> }

const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const nn = (m: number): string => `${NAMES[((m % 12) + 12) % 12]}${Math.floor(m / 12) - 1}`;

export function pianoRoll(path: string, score: Segment[], totalBeats: number): RollStats {
  const PX = 8, LO = 26, HI = 100, NH = 6, top = 26, percH = 40;
  const W = Math.ceil(totalBeats * PX) + 40, H = top + (HI - LO + 1) * NH + percH + 20;
  const c = new Canvas(W, H, [16, 15, 20]);
  const X = (beat: number) => 36 + beat * PX;
  const Y = (m: number) => top + (HI - m) * NH;
  // octave guides (C)
  for (let m = LO; m <= HI; m++) if (m % 12 === 0) { for (let x = 36; x < W; x += 2) c.set(x, Y(m) + NH - 1, [255, 255, 255], 0.12); c.text(2, Y(m), nn(m), [150, 150, 160]); }
  const stats: RollStats = { notes: 0, themeNotes: 0, perSegment: {} };
  const draw: { x0: number; x1: number; y: number; col: RGB; a: number; perc: boolean }[] = [];
  for (const s of score) {
    const song = compileSong(s.def);
    const off = (s.bar - 1) * 4;
    let lo = 999, hi = -1, notes = 0, theme = 0;
    for (const e of songEvents(song, 0, s.bars * 4)) {
      const t = song.tracks.get(e.track)!;
      const type = t.patch.type;
      const isTheme = s.themeTracks.includes(e.track);
      const col: RGB = isTheme ? [255, 200, 70] : type === 'bass' ? [200, 90, 50] : type === 'pad' ? [90, 110, 190] : type === 'bell' ? [170, 220, 255] : type === 'perc' ? [200, 200, 200] : [90, 200, 170];
      if (type === 'perc') { draw.push({ x0: X(off + e.beat), x1: X(off + e.beat) + 1, y: 0, col, a: 0.4 + 0.6 * e.vel, perc: true }); continue; }
      for (const m of e.midi) {
        draw.push({ x0: X(off + e.beat), x1: X(off + e.beat + e.beats), y: Y(m), col, a: (type === 'pad' ? 0.35 : 0.55) + 0.45 * e.vel, perc: false });
        lo = Math.min(lo, m); hi = Math.max(hi, m); notes++; if (isTheme) theme++;
      }
    }
    stats.notes += notes; stats.themeNotes += theme;
    stats.perSegment[s.name] = { notes, theme, lo: nn(lo), hi: nn(hi) };
    // section marker
    const sx = X(off);
    for (let y = 0; y < H; y++) c.set(sx, y, [240, 200, 120], 0.5);
    c.text(sx + 3, 3, `${s.name} ${s.def.key}${s.def.scale === 'minor' ? ' MIN' : ''}`, [240, 200, 120], 2);
  }
  for (let b = 0; b * 4 <= totalBeats; b++) {
    const x = X(b * 4);
    for (let y = top; y < H - 16; y += 2) c.set(x, y, [255, 255, 255], 0.13);
    if (b % 2 === 0) c.text(x + 2, H - 12, String(b + 1), [170, 170, 170]);
  }
  // pads first (underneath), then the rest, theme last (on top)
  const order = (d: (typeof draw)[number]) => (d.col[0] === 90 && d.col[2] === 190 ? 0 : d.col[0] === 255 ? 2 : 1);
  for (const d of draw.sort((a, b) => order(a) - order(b))) {
    if (d.perc) { const py = H - 18 - percH + 4; c.rect(Math.round(d.x0), py + Math.round((1 - d.a) * (percH - 10)), 2, 6, d.col, 0.8); continue; }
    c.rect(Math.round(d.x0), d.y, Math.max(2, Math.round(d.x1 - d.x0) - 1), NH - 1, d.col, Math.min(1, d.a));
  }
  c.save(path);
  return stats;
}
