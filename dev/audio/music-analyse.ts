/**
 * Symbolic analysis of every MusicDef (no audio): bars, key, tempo, per-voice density / range / longest rest,
 * melody-vs-bass parallel octaves, minor-second clashes against the melody, out-of-scale notes, theme quotes,
 * loop-seam gap, plus a piano-roll PNG per track.
 *
 *   npx vite-node dev/audio/music-analyse.ts                 # all tracks
 *   MUSIC_IDS=title,night npx vite-node dev/audio/music-analyse.ts
 *
 * Writes .scratch/music/roll-<id>.png and .scratch/music/analysis.txt.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { MusicDef } from '@/core/schema/audio';
import { compileSong, songEvents, type SongEvent } from '@/engine/audio/schedule';
import { validateMusic } from '@/engine/audio/recipe';
import { writePng } from '../../tools/png';

const mods = import.meta.glob(['/src/content/music/**/*.ts', '!**/_*'], { eager: true }) as Record<string, { default?: MusicDef | MusicDef[] }>;
const defs: MusicDef[] = [];
for (const m of Object.values(mods)) { const d = m.default; if (Array.isArray(d)) defs.push(...d); else if (d) defs.push(d); }
const want = (process.env.MUSIC_IDS ?? '').split(',').filter(Boolean);
const OUT = resolve('.scratch/music');
mkdirSync(OUT, { recursive: true });

const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const nn = (m: number) => `${NAMES[m % 12]}${Math.floor(m / 12) - 1}`;
const DEG = ['1', 'b2', '2', 'b3', '3', '4', '#4', '5', 'b6', '6', 'b7', '7'];

// ------------------------------------------------------------------------------------------- tiny 3x5 font
const FONT: Record<string, string> = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
  F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
  K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
  P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
  Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
  4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111',
  9: '111101111001110', '.': '000000000000010', '-': '000000111000000', _: '000000000000111', ':': '000010000010000',
  '#': '101111101111101', '/': '001001010100100', ' ': '000000000000000', '=': '000111000111000',
};

class Canvas {
  readonly px: Uint8Array;
  constructor(readonly w: number, readonly h: number, bg: [number, number, number]) {
    this.px = new Uint8Array(w * h * 4);
    for (let i = 0; i < w * h; i++) { this.px[i * 4] = bg[0]; this.px[i * 4 + 1] = bg[1]; this.px[i * 4 + 2] = bg[2]; this.px[i * 4 + 3] = 255; }
  }
  set(x: number, y: number, c: [number, number, number], a = 1): void {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const o = (y * this.w + x) * 4;
    for (let k = 0; k < 3; k++) this.px[o + k] = Math.round(this.px[o + k] * (1 - a) + c[k] * a);
  }
  rect(x: number, y: number, w: number, h: number, c: [number, number, number], a = 1): void {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c, a);
  }
  text(x: number, y: number, s: string, c: [number, number, number]): void {
    for (const ch of s.toUpperCase()) {
      const g = FONT[ch] ?? FONT[' '];
      for (let r = 0; r < 5; r++) for (let q = 0; q < 3; q++) if (g[r * 3 + q] === '1') this.set(x + q, y + r, c);
      x += 4;
    }
  }
}

const COLORS: [number, number, number][] = [
  [240, 170, 80], [120, 200, 240], [240, 110, 130], [150, 220, 120], [200, 150, 250], [250, 230, 120],
  [110, 230, 200], [250, 150, 200], [180, 180, 180], [255, 120, 60],
];

// ------------------------------------------------------------------------------------------- analysis

interface Ev extends SongEvent { sec: number; end: number }

function analyse(def: MusicDef): string {
  const song = compileSong(def);
  const meter = song.plan.meter;
  const spb = 60 / def.bpm;
  const loops = song.plan.loopIndex >= 0;
  const passBeats = song.plan.totalBeats;
  const loopBeats = loops ? passBeats - song.plan.loopStartBeat : 0;
  const span = Math.min(passBeats + loopBeats, 240 * meter);
  const evs: Ev[] = songEvents(song, 0, span).map((e) => ({ ...e, sec: e.beat * spb, end: e.beat + e.beats }));
  const lines: string[] = [];
  const scalePcs = new Set(song.scale.map((s) => (s + song.tonicPc) % 12));
  const problems = validateMusic(def);
  const head = `${def.id}${def.title ? ` "${def.title}"` : ''}  key ${def.key} ${typeof def.scale === 'string' ? def.scale : JSON.stringify(def.scale)}  ${def.bpm} bpm ${meter}/x`
    + `  first pass ${passBeats / meter} bars = ${(passBeats * spb).toFixed(0)} s`
    + (loops ? `  loop -> ${song.plan.sections[song.plan.loopIndex].name} (${loopBeats / meter} bars, ${(loopBeats * spb).toFixed(0)} s)` : '  (no loop)');
  lines.push(head);
  if (problems.length) lines.push(`  VALIDATION: ${problems.join('; ')}`);
  lines.push(`  arrangement: ${def.arrangement.join(' ')}`);
  // pattern lengths must tile their sections exactly (catches miscounted bars)
  for (const [sn, s] of Object.entries(def.sections)) {
    for (const [tid, play] of Object.entries(s.play)) {
      const names = typeof play === 'string' ? [play] : Array.isArray(play) ? play : play.pick;
      const t = song.tracks.get(tid);
      if (!t) continue;
      const lens = names.map((n) => t.patterns.get(n)?.beats ?? 0);
      const cyc = Array.isArray(play) ? lens.reduce((a, b) => a + b, 0) : 0;
      const bad = Array.isArray(play)
        ? (Math.abs((s.bars * meter) % cyc) > 1e-6 && Math.abs(cyc % (s.bars * meter)) > 1e-6)
        : lens.some((l) => Math.abs((s.bars * meter) % l) > 1e-6);
      if (bad) lines.push(`  LENGTH: section ${sn} (${s.bars * meter} beats) vs ${tid}.${names.join('+')} (${lens.join('+')} beats)`);
    }
  }

  // per track
  const byTrack = new Map<string, Ev[]>();
  for (const e of evs) { const a = byTrack.get(e.track) ?? []; a.push(e); byTrack.set(e.track, a); }
  const trackIds = [...song.tracks.keys()];
  const meanPitch = new Map<string, number>();
  for (const tid of trackIds) {
    const t = song.tracks.get(tid)!;
    const es = byTrack.get(tid) ?? [];
    const pitched = es.filter((e) => e.midi.length);
    const all = pitched.flatMap((e) => e.midi);
    const n = es.length;
    const barsActive = new Set(es.map((e) => Math.floor(e.beat / meter))).size;
    const perBar = new Map<number, number>();
    for (const e of es) perBar.set(Math.floor(e.beat / meter), (perBar.get(Math.floor(e.beat / meter)) ?? 0) + 1);
    const maxBar = Math.max(0, ...perBar.values());
    let longest = 0, lastEnd = 0;
    for (const e of es) { longest = Math.max(longest, e.beat - lastEnd); lastEnd = Math.max(lastEnd, e.end); }
    longest = Math.max(longest, span - lastEnd);
    const oos = new Map<string, number>();
    for (const m of all) if (!scalePcs.has(m % 12)) { const d = DEG[(m - song.tonicPc + 120) % 12]; oos.set(d, (oos.get(d) ?? 0) + 1); }
    if (all.length) meanPitch.set(tid, all.reduce((s, x) => s + x, 0) / all.length);
    const tags = [t.def.layer ? `layer:${t.def.layer}` : '', t.def.unless ? `unless:${t.def.unless}` : ''].filter(Boolean).join(' ');
    lines.push(`  ${tid.padEnd(9)} ${t.patch.type.padEnd(6)} notes ${String(n).padStart(4)}  ${(barsActive ? n / barsActive : 0).toFixed(1).padStart(4)}/bar (max ${maxBar})`
      + `  range ${all.length ? `${nn(Math.min(...all))}-${nn(Math.max(...all))}` : 'perc'.padEnd(7)}`
      + `  longest rest ${(longest * spb).toFixed(1)} s` + (oos.size ? `  out-of-scale ${[...oos].map(([d, c]) => `${d}x${c}`).join(',')}` : '') + (tags ? `  [${tags}]` : ''));
  }

  // melody = skyline of non-pad/bass/perc tracks; bass = lowest notes of bass tracks (or the lowest-pitched track)
  const melodic = trackIds.filter((id) => { const p = song.tracks.get(id)!.patch.type; return p !== 'pad' && p !== 'bass' && p !== 'perc' && !song.tracks.get(id)!.def.layer; });
  const bassIds = trackIds.filter((id) => song.tracks.get(id)!.patch.type === 'bass');
  const onsetMap = (ids: string[], pick: (a: number, b: number) => number) => {
    const m = new Map<number, number>();
    for (const e of evs) if (ids.includes(e.track) && e.midi.length) {
      const k = Math.round(e.beat * 4) / 4;
      const v = e.midi.reduce(pick);
      m.set(k, m.has(k) ? pick(m.get(k)!, v) : v);
    }
    return m;
  };
  const mel = onsetMap(melodic, Math.max);
  const bas = onsetMap(bassIds, Math.min);
  const sounding = (ids: string[], beat: number) => evs.filter((e) => ids.includes(e.track) && e.beat <= beat + 1e-6 && e.end > beat + 1e-6).flatMap((e) => e.midi);
  let par = 0, prev: [number, number] | null = null;
  const common = [...mel.keys()].filter((k) => bas.has(k)).sort((a, b) => a - b);
  for (const k of common) {
    const cur: [number, number] = [mel.get(k)!, bas.get(k)!];
    if (prev && (cur[0] - cur[1]) % 12 === 0 && (prev[0] - prev[1]) % 12 === 0 && cur[0] !== prev[0] && Math.sign(cur[0] - prev[0]) === Math.sign(cur[1] - prev[1])) par++;
    prev = cur;
  }
  // minor-second / minor-ninth clashes between a melody note and a sounding bass/pad note, on beats
  const support = trackIds.filter((id) => ['pad', 'bass'].includes(song.tracks.get(id)!.patch.type));
  let clashes = 0;
  const clashAt: string[] = [];
  for (const [k, m] of mel) {
    if (Math.abs(k - Math.round(k)) > 1e-6) continue;
    for (const s of sounding(support, k)) {
      const iv = Math.abs(m - s) % 12; // m2 / m9 (a major 7th is allowed)
      if (iv === 1) { clashes++; if (clashAt.length < 6) clashAt.push(`bar ${Math.floor(k / meter) + 1}.${(k % meter) + 1} ${nn(m)}/${nn(s)}`); }
    }
  }
  // theme quotes: diatonic step pattern of HEAD (3 5 6 1' 6) = +2 +1 +2 -2 and its inversion; lantern turn (x, #4, 5)
  const stepIdx = (m: number) => {
    const rel = (m - song.tonicPc + 1200) % 12;
    const o = Math.floor((m - song.tonicPc) / 12);
    let i = 0;
    for (let k = 0; k < song.scale.length; k++) if (song.scale[k] <= rel) i = k;
    return o * song.scale.length + i;
  };
  const headPat = song.scale.length === 7 ? [2, 1, 2, -2] : null;
  let heads = 0, invs = 0, turns = 0;
  for (const tid of trackIds) {
    const es = (byTrack.get(tid) ?? []).filter((e) => e.midi.length === 1);
    const ix = es.map((e) => stepIdx(e.midi[0]));
    for (let i = 0; i + 4 < ix.length + 0; i++) {
      const st = [ix[i + 1] - ix[i], ix[i + 2] - ix[i + 1], ix[i + 3] - ix[i + 2], ix[i + 4] - ix[i + 3]];
      if (headPat && st.every((v, k) => v === headPat[k])) heads++;
      if (headPat && st.every((v, k) => v === -headPat[k])) invs++;
    }
    for (let i = 0; i + 1 < es.length; i++) {
      const a = es[i].midi[0], b = es[i + 1].midi[0];
      if (b - a === 1 && (a - song.tonicPc + 120) % 12 === 6) turns++;
    }
  }
  // loop seam
  let seam = '';
  if (loops) {
    const before = evs.filter((e) => e.beat < passBeats);
    const lastEnd = Math.max(...before.map((e) => e.end));
    const after = evs.filter((e) => e.beat >= passBeats - 1e-6);
    const firstOn = after.length ? Math.min(...after.map((e) => e.beat)) : passBeats;
    seam = `  loop seam: last note ends ${((passBeats - lastEnd) * spb).toFixed(2)} s before the seam, next onset +${((firstOn - passBeats) * spb).toFixed(2)} s`;
  }
  // overall longest silence (by notated durations)
  let gap = 0, gapAt = 0, end = 0;
  for (const e of [...evs].sort((a, b) => a.beat - b.beat)) { if (e.beat - end > gap) { gap = e.beat - end; gapAt = end; } end = Math.max(end, e.end); }
  lines.push(`  melody=[${melodic.join(',')}] bass=[${bassIds.join(',')}]  parallel 8ves ${par}  m2 clashes on beats ${clashes}${clashAt.length ? ` (${clashAt.join('; ')})` : ''}`);
  lines.push(`  theme head quotes ${heads}  inverted ${invs}  lantern turns (#4->5) ${turns}  longest silence ${(gap * spb).toFixed(1)} s at bar ${Math.floor(gapAt / meter) + 1}`);
  if (seam) lines.push(seam);

  roll(def, song.plan, evs, trackIds, span, meter);
  return lines.join('\n');
}

function roll(def: MusicDef, plan: ReturnType<typeof compileSong>['plan'], evs: Ev[], trackIds: string[], span: number, meter: number): void {
  const pitched = evs.flatMap((e) => e.midi);
  const lo = Math.min(36, ...pitched) - 1, hi = Math.max(84, ...pitched) + 1;
  const ppb = Math.max(4, Math.min(10, Math.floor(2400 / span)));
  const sh = 4, left = 26, top = 14;
  const hasPerc = evs.some((e) => e.perc.length);
  const percH = hasPerc ? 7 * 4 + 4 : 0;
  const w = left + Math.ceil(span * ppb) + 4;
  const legendH = 10;
  const h = top + (hi - lo + 1) * sh + percH + legendH + 4;
  const c = new Canvas(w, h, [22, 20, 28]);
  const yOf = (m: number) => top + (hi - m) * sh;
  for (let m = lo; m <= hi; m++) if (m % 12 === 0) { c.rect(left, yOf(m) + sh - 1, w - left, 1, [70, 70, 90]); c.text(2, yOf(m) - 1, `C${m / 12 - 1}`, [150, 150, 170]); }
  for (let b = 0; b <= span; b += meter) c.rect(left + b * ppb, top, 1, (hi - lo + 1) * sh + percH, [45, 45, 58]);
  // sections
  const loopLen = plan.loopIndex >= 0 ? plan.totalBeats - plan.loopStartBeat : 0;
  const secs = [...plan.sections.map((s) => ({ ...s }))];
  if (loopLen) for (const s of plan.sections.slice(plan.loopIndex)) secs.push({ ...s, startBeat: s.startBeat - plan.loopStartBeat + plan.totalBeats });
  for (const s of secs) {
    if (s.startBeat >= span) continue;
    c.rect(left + s.startBeat * ppb, 0, 1, h - legendH, s.startBeat === plan.totalBeats ? [255, 80, 80] : [120, 110, 150]);
    c.text(left + s.startBeat * ppb + 2, 3, s.name, [220, 210, 240]);
  }
  const percRow: Record<string, number> = { dum: 0, tok: 1, tek: 2, clk: 3, rim: 4, sh: 5, tam: 6 };
  for (const e of evs) {
    const ti = trackIds.indexOf(e.track);
    const col = COLORS[ti % COLORS.length];
    const x = left + e.beat * ppb;
    const len = Math.max(1, e.beats * ppb - 1);
    for (const m of e.midi) c.rect(x, yOf(m), len, sh - 1, col, 0.35 + 0.65 * e.vel);
    for (const p of e.perc) c.rect(x, top + (hi - lo + 1) * sh + 2 + (percRow[p] ?? 6) * 4, Math.max(2, ppb / 2), 3, col, 0.4 + 0.6 * e.vel);
  }
  let lx = 2;
  trackIds.forEach((t, i) => { c.rect(lx, h - legendH + 2, 6, 5, COLORS[i % COLORS.length]); c.text(lx + 8, h - legendH + 2, t, [220, 220, 220]); lx += 8 + t.length * 4 + 8; });
  writePng(resolve(OUT, `roll-${def.id}.png`), w, h, c.px);
}

const out: string[] = [];
for (const d of defs.sort((a, b) => a.id.localeCompare(b.id))) {
  if (want.length && !want.includes(d.id)) continue;
  out.push(analyse(d));
}
const text = out.join('\n\n');
console.log(text);
console.log(`\n${out.length} tracks analysed`);
if (!want.length) writeFileSync(resolve(OUT, 'analysis.txt'), text + '\n');
