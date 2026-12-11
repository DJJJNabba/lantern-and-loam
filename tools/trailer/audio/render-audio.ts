/**
 * The trailer soundtrack: renders the score, the recorded game sound, the shots' ambience and the trailer's sound
 * design OFFLINE through the game's real audio engine (headless browser, OfflineAudioContext, 48 kHz stereo), then
 * mixes, normalises to -14 LUFS / -1 dBTP and verifies.
 *
 *   npx tsx tools/trailer/audio/render-audio.ts            final cue files (cuts/*.json), preview cues where not filmed
 *   npx tsx tools/trailer/audio/render-audio.ts --preview  preview cue files only (preview/<shot>/cues.json)
 *   options: --synthetic (add stand-in game cues where a shot has none, for testing)  --remix (re-use the last stems,
 *            mix only)  --work <dir> (default: $TRAILER_DIR, else .trailer/ in the repo)  --no-pics (skip spectrograms / roll)
 *
 * Outputs (<work>/audio/): trailer.wav, music.wav, game.wav, ambience.wav, design.wav (24-bit
 * PCM, 48 kHz, exactly 7,200,000 samples), mix-report.md, spectrogram PNGs, score-roll.png.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser } from 'playwright-core';
import { createServer, type ViteDevServer } from 'vite';
import { BAR, BEAT, CUTS, FPS, SECTIONS, TITLES, TOTAL_FRAMES, bar } from '../timeline.ts';
import { buildDesign, type Design } from './design.ts';
import {
  applyDbCurve, dbOf, gainOf, limit, loudness, onsets, peakDb, r1, rmsCurve, rmsDb, smoothCurve, spectrogram, truePeakDb, writeWav24, type Stereo,
} from './dsp.ts';
import type { Plan, PlanBed, PlanGameCue, StemResult } from './plan.ts';
import { pianoRoll } from './roll.ts';
import { checkScore, HITS, MUSIC_AUTO, SCORE } from './score.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../../..');
const SR = 48000;
const SECONDS = TOTAL_FRAMES / FPS;            // 150.000
const N = Math.round(SECONDS * SR);            // 7,200,000
const STEMS = ['music', 'game', 'ambience', 'design'] as const;
type StemName = (typeof STEMS)[number];

// ============================================================================================= levels (see README)

/** Bus trims (dB) applied to each rendered stem before the master. */
export const BUS_DB: Record<StemName, number> = { music: 0, game: -1, ambience: -2, design: -4 };
/** Music ducking under dense game sound: starts when the game bus RMS (300 ms) passes DUCK_THR, 0.5 dB per dB, max. */
const DUCK_THR = -33, DUCK_MAX = 3;
/** Music dip under the cold-open / bar 47 captions. */
const CAPTION_DUCK = -2.5;
/** Ambience steps back under the music: from AMB_DUCK_THR music RMS, 0.4 dB per dB, at most AMB_DUCK_MAX. */
const AMB_DUCK_THR = -34, AMB_DUCK_MAX = 6;
/** Loudness target and true-peak ceiling (the limiter aims a little under the -1.0 dBTP limit). */
const TARGET_LUFS = -14, CEILING_DBTP = -1.3;
/** Game and design bus limiters sit this many dB under the master ceiling. */
const BUS_LIMIT = 2.5;
/** Fade to digital silence: [from, to] frames; everything from `to` on is exactly zero. */
const END_FADE: [number, number] = [8940, 8985];

// ============================================================================================= args

function args(): Record<string, string | true> {
  const out: Record<string, string | true> = {};
  const a = process.argv.slice(2);
  for (let i = 0; i < a.length; i++) {
    if (!a[i].startsWith('--')) continue;
    const k = a[i].slice(2), v = a[i + 1];
    if (v === undefined || v.startsWith('--')) out[k] = true; else { out[k] = v; i++; }
  }
  return out;
}

// ============================================================================================= game cues + ambience

interface CueFile { shot: string; frames: number; g0: number; ambience: Record<string, number> | null; cues: { f: number; id: string; volume?: number; pitch?: number; x?: number; y?: number; lx: number; ly: number }[]; marks: { f: number; name: string }[] }
interface CutSource { shot: string; at: number; frames: number; src: 'final' | 'preview' | 'synthetic' | 'none'; file?: string; cues: number; ambience: Record<string, number> | null; note?: string }

/** Ambience ids some shots ask for that the catalogue does not have: the nearest real bed (reported). */
const AMB_ALIAS: Record<string, string> = { 'cave.cellars': 'cave.earthy', 'cave.vaults': 'cave.stone', 'cave.seams': 'cave.crystal', 'cave.embers': 'cave.ember', 'cave.drip': 'cave.drips' };
function aliasAmbience(a: Record<string, number> | null, notes: string[]): Record<string, number> | null {
  if (!a) return a;
  const o: Record<string, number> = {};
  for (const [k, v] of Object.entries(a)) { const k2 = AMB_ALIAS[k] ?? k; if (k2 !== k) notes.push(`ambience ${k} -> ${k2}`); o[k2] = Math.max(o[k2] ?? 0, v); }
  return o;
}

/** The shot module's `ambience: { ... }` literal (used when a cue file has none). */
function shotAmbience(shot: string): Record<string, number> | null {
  const f = join(ROOT, 'tools/trailer/shots', `${shot}.ts`);
  if (!existsSync(f)) return null;
  const m = readFileSync(f, 'utf8').match(/ambience:\s*\{([^}]*)\}/);
  if (!m) return null;
  const o: Record<string, number> = {};
  for (const p of m[1].matchAll(/['"]?([\w.]+)['"]?\s*:\s*([0-9.]+)/g)) o[p[1]] = Number(p[2]);
  return Object.keys(o).length ? o : null;
}

/** Stand-in cues for shots that have none yet (--synthetic): the sounds the brief says each moment has. */
function syntheticCues(shot: string, frames: number): CueFile['cues'] {
  const c = (f: number, id: string, volume = 0.7, x?: number): CueFile['cues'][number] => ({ f, id, volume, x, y: x === undefined ? undefined : 0, lx: 0, ly: 0 });
  const out: CueFile['cues'] = [];
  if (shot === 'b4_till') for (let f = 18; f < frames; f += 36) out.push(c(f, 'tool.hoe', 0.7, 20));
  if (shot === 'b5_water') for (let f = 10; f < frames; f += 36) out.push(c(f, 'tool.water', 0.7, 10));
  if (shot === 'b7_harvest') for (let k = 0, f = 18; f < frames; f += 18, k++) out.push(c(f, `harvest.pop.${Math.min(7, k)}`, 0.8, 0));
  if (shot === 'c7_chop') for (let f = 0; f < frames; f += 36) out.push(c(f, 'tool.axe', 0.8, 0));
  if (shot === 'c8_fish') { out.push(c(20, 'fish.cast', 0.7)); out.push(c(108, 'fish.bite', 0.8)); out.push(c(252, 'fish.catch', 0.8)); }
  if (shot === 'e2_combat') for (let f = 0; f < frames; f += 36) out.push(c(f, 'weapon.blade', 0.8, 0));
  if (shot === 'e5_boss') { out.push(c(72, 'combat.slam', 1, 0)); out.push(c(216, 'combat.slam', 1, 0)); }
  if (shot === 'f1_relight') out.push(c(72, 'rite.relight', 0.8));
  return out;
}

function gather(work: string, preview: boolean, synthetic: boolean): { game: (PlanGameCue & { g: number })[]; sources: CutSource[] } {
  const game: (PlanGameCue & { g: number })[] = [];
  const sources: CutSource[] = [];
  CUTS.forEach((cut, n) => {
    const nn = String(n).padStart(2, '0');
    const fin = join(work, 'cuts', `${nn}_${cut.shot}.json`), pre = join(work, 'preview', cut.shot, 'cues.json');
    let data: CueFile | null = null, src: CutSource['src'] = 'none', file: string | undefined, note: string | undefined;
    try {
      if (!preview && existsSync(fin)) { data = JSON.parse(readFileSync(fin, 'utf8')); src = 'final'; file = fin; }
      else if (existsSync(pre)) { data = JSON.parse(readFileSync(pre, 'utf8')); src = 'preview'; file = pre; }
    } catch (e) { note = `unreadable cue file: ${(e as Error).message}`; data = null; src = 'none'; }
    let cues = data?.cues ?? [];
    if (synthetic && !cues.length) { const s = syntheticCues(cut.shot, cut.frames); if (s.length) { cues = s; src = 'synthetic'; } }
    const base = src === 'final' && data && data.g0 >= 0 ? data.g0 : cut.at;
    if (src === 'final' && data && data.g0 !== cut.at) note = `g0 ${data.g0} != cut.at ${cut.at} (edit moved since filming?)`;
    let used = 0;
    const dropped: string[] = [];
    for (const q of cues) {
      if (!(q.f >= 0 && q.f < cut.frames)) continue;
      // stray UI toasts recorded while filming (the picture hides the HUD, so the sound must go too)
      if (/^toast\./.test(q.id)) { dropped.push(`${q.id}@${q.f}`); continue; }
      const pos = q.x !== undefined && q.y !== undefined;
      game.push({ g: base + q.f, t: (base + q.f) / FPS, id: q.id, volume: q.volume, pitch: q.pitch, dx: pos ? q.x! - q.lx : undefined, dy: pos ? q.y! - q.ly : undefined });
      used++;
    }
    const notes: string[] = note ? [note] : [];
    if (dropped.length) notes.push(`dropped UI cues ${dropped.join(' ')}`);
    const ambience = aliasAmbience(data?.ambience ?? shotAmbience(cut.shot), notes);
    sources.push({ shot: cut.shot, at: cut.at, frames: cut.frames, src, file, cues: used, ambience, note: notes.join('; ') || undefined });
  });
  return { game, sources };
}

/** Per-bed gain automation: the shot's level per cut, fades from/to black, 12-frame cross-fades, hard cuts. */
function ambiencePlan(sources: CutSource[], hardCuts: number[]): PlanBed[] {
  const ids = [...new Set(sources.flatMap((s) => Object.keys(s.ambience ?? {})))];
  const beds: PlanBed[] = [];
  const bounds = [0, ...hardCuts.filter((h) => h > 0 && h < TOTAL_FRAMES).sort((a, b) => a - b), TOTAL_FRAMES];
  for (const id of ids) {
    const v = new Float32Array(TOTAL_FRAMES + 1);
    CUTS.forEach((cut, i) => {
      const g = sources[i].ambience?.[id] ?? 0;
      for (let f = cut.at; f < cut.at + cut.frames; f++) {
        let e = g;
        if (cut.in?.type === 'fade') e *= Math.min(1, (f - cut.at) / (cut.in.frames ?? 12));
        if (cut.out?.type === 'fade') e *= Math.min(1, (cut.at + cut.frames - f) / (cut.out.frames ?? 12));
        v[f] = e;
      }
    });
    v[TOTAL_FRAMES] = 0;
    // 12-frame cross-fades across every soft cut
    const x = Float32Array.from(v);
    for (const cut of CUTS.slice(1)) {
      const F = cut.at;
      if (hardCuts.includes(F)) continue;
      const a = v[F - 6], b = v[F + 6];
      for (let f = F - 6; f <= F + 6; f++) x[f] = a + ((b - a) * (f - (F - 6))) / 12;
    }
    for (const h of hardCuts) for (let f = h; f < h + 12 && f < TOTAL_FRAMES; f++) x[f] *= (f - h) / 12;
    for (let k = 0; k + 1 < bounds.length; k++) {
      const A = bounds[k], B = bounds[k + 1];
      // runs of non-silence inside [A, B), split wherever the bed is silent for more than a second
      const runs: [number, number][] = [];
      for (let f = A; f < B; f++) {
        if (x[f] <= 1e-4) continue;
        const r = runs[runs.length - 1];
        if (r && f - r[1] <= FPS) r[1] = f; else runs.push([f, f]);
      }
      for (const [first, last] of runs) {
        const start = Math.max(A, first - 6), end = Math.min(B, last + 30);
        const pts: [number, number][] = [];
        for (let f = start; f <= end; f++) {
          const val = f >= B ? 0 : x[f];
          const prev = pts[pts.length - 1], prev2 = pts[pts.length - 2];
          if (prev && prev2 && Math.abs((val - prev[1]) - (prev[1] - prev2[1])) < 1e-6) prev[0] = f / FPS, prev[1] = val; // collinear
          else pts.push([f / FPS, val]);
        }
        beds.push({ id, start: start / FPS, end: end / FPS, points: pts });
      }
    }
  }
  return beds;
}

// ============================================================================================= browser render

/** Pages (separate browser contexts = separate renderer processes) rendering windows side by side. */
const PARTS = 8;

async function renderStems(plan: Plan, work: string, twice = false): Promise<{ stems: Record<StemName, Stereo>; results: StemResult[]; repeatDiff?: Record<string, number>; windows: number; slowest: string }> {
  const received = new Map<string, Buffer>();
  const vite: ViteDevServer = await createServer({
    root: ROOT, logLevel: 'error', clearScreen: false,
    server: { port: 0, host: '127.0.0.1', hmr: false, watch: null },
    plugins: [{
      name: 'trailer-audio-sink',
      configureServer(s) {
        s.middlewares.use('/__trailer_audio', (req, res) => {
          const name = new URL(req.url ?? '/', 'http://x').searchParams.get('name') ?? 'x';
          const chunks: Buffer[] = [];
          req.on('data', (c: Buffer) => chunks.push(c));
          req.on('end', () => { received.set(name, Buffer.concat(chunks)); res.statusCode = 200; res.end('ok'); });
        });
      },
    }],
  });
  await vite.listen();
  const addr = vite.httpServer?.address();
  const base = `http://127.0.0.1:${typeof addr === 'object' && addr ? addr.port : 0}`;
  let browser: Browser | undefined;
  for (const channel of ['msedge', 'chrome'] as const) {
    try { browser = await chromium.launch({ channel, headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] }); break; } catch { /* next */ }
  }
  if (!browser) throw new Error('could not launch Edge or Chrome');
  const errs: string[] = [];
  type PartOut = { windows: { i: number; stem: StemName; off: number; len: number; ms: number; label: string }[]; total: number; results: StemResult[] };
  const runAll = async (): Promise<PartOut[]> => Promise.all(Array.from({ length: PARTS }, async (_, part) => {
    const ctx = await browser!.newContext();
    try {
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errs.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text()); });
      await page.goto(`${base}/tools/trailer/audio/mix.html`);
      await page.waitForFunction(() => (window as unknown as { __ready?: boolean }).__ready === true, undefined, { timeout: 180000 }).catch(() => { throw new Error(`page did not load: ${errs.join(' | ')}`); });
      return (await page.evaluate(([p, k, n]) => (window as unknown as { __renderPart(p: unknown, k: number, n: number): Promise<unknown> }).__renderPart(p, k, n), [plan, part, PARTS] as const)) as PartOut;
    } finally { await ctx.close(); }
  }));
  /** Sum every window into its stem, in window order (fixed order = deterministic float sums). */
  const assemble = (parts: PartOut[]): Record<StemName, Stereo> => {
    const wins = parts.flatMap((p) => p.windows).sort((x, y) => x.i - y.i);
    if (wins.length !== parts[0].total) throw new Error(`rendered ${wins.length} of ${parts[0].total} windows`);
    const stems = {} as Record<StemName, Stereo>;
    for (const s of plan.stems) stems[s] = [new Float32Array(N), new Float32Array(N)];
    for (const w of wins) {
      for (let c = 0; c < 2; c++) {
        const b = received.get(`w${w.i}.${c}`);
        if (!b || b.byteLength !== w.len * 4) throw new Error(`window ${w.i}.${c}: got ${b?.byteLength ?? 0} bytes, expected ${w.len * 4}`);
        const src = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), dst = stems[w.stem][c];
        const n = Math.min(src.length, N - w.off);
        for (let k = Math.max(0, -w.off); k < n; k++) dst[w.off + k] += src[k];
      }
    }
    return stems;
  };
  try {
    const parts = await runAll();
    if (errs.length) console.warn(`page errors:\n  ${errs.slice(0, 8).join('\n  ')}`);
    const stems = assemble(parts);
    const all = parts.flatMap((p) => p.windows);
    const slowest = all.sort((x, y) => y.ms - x.ms).slice(0, 3).map((w) => `${w.label} ${(w.ms / 1000).toFixed(1)} s`).join(', ');
    const busy = parts.map((p) => p.windows.reduce((t, w) => t + w.ms, 0));
    const results = parts[0].results.map((r) => ({ ...r, ms: Math.max(...busy) }));
    let repeatDiff: Record<string, number> | undefined;
    if (twice) {
      received.clear();
      const again = assemble(await runAll());
      repeatDiff = {};
      for (const s of plan.stems) for (let c = 0; c < 2; c++) {
        const a0 = stems[s][c], a1 = again[s][c];
        let d = 0, pk = 1e-12;
        for (let i = 0; i < N; i++) { d = Math.max(d, Math.abs(a0[i] - a1[i])); pk = Math.max(pk, Math.abs(a0[i])); }
        repeatDiff[`${s}.${c}`] = d === 0 ? -Infinity : 20 * Math.log10(d / pk);
      }
    }
    mkdirSync(join(work, 'stems'), { recursive: true });
    for (const s of plan.stems) for (let c = 0; c < 2; c++) writeFileSync(join(work, 'stems', `${s}.${c}.f32`), Buffer.from(stems[s][c].buffer));
    return { stems, results, repeatDiff, windows: parts[0].total, slowest };
  } finally {
    await browser.close();
    await vite.close();
  }
}

function loadStems(work: string): Record<StemName, Stereo> {
  const stems = {} as Record<StemName, Stereo>;
  for (const s of STEMS) {
    stems[s] = [0, 1].map((c) => { const b = readFileSync(join(work, 'stems', `${s}.${c}.f32`)); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }) as Stereo;
  }
  return stems;
}

// ============================================================================================= mix

const scale = (ch: Stereo, db: number): Stereo => { const g = gainOf(db); return [ch[0].map((v) => v * g), ch[1].map((v) => v * g)]; };
const frameS = (f: number): number => Math.round((f / FPS) * SR);

/** Linear-in-dB interpolation of [frame, dB] points at time t (seconds). */
function dbAt(points: [number, number][], t: number): number {
  const f = t * FPS;
  if (f <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) if (f <= points[i][0]) { const [f0, d0] = points[i - 1], [f1, d1] = points[i]; return d0 + ((d1 - d0) * (f - f0)) / Math.max(1e-9, f1 - f0); }
  return points[points.length - 1][1];
}

interface MixOut { master: Stereo; stems: Record<StemName, Stereo>; gainDb: number; limiter: { minGainDb: number; limitedMs: number }; busLimit: Record<string, number>; duck: Float64Array; ambDuck: Float64Array }

function mix(raw: Record<StemName, Stereo>, design: Design): MixOut {
  const HOP = 0.01;
  const st = {} as Record<StemName, Stereo>;
  for (const s of STEMS) st[s] = scale(raw[s], BUS_DB[s]);
  // global music automation
  const autoCurve = Float64Array.from({ length: Math.ceil(SECONDS / HOP) + 1 }, (_, k) => dbAt(MUSIC_AUTO, k * HOP));
  applyDbCurve(st.music, SR, autoCurve, HOP);
  // music ducks under dense game sound and under the captions
  const gameRms = rmsCurve(st.game, SR, 0.3, HOP);
  const caps = TITLES.filter((t) => t.kind === 'caption');
  const duck0 = new Float64Array(gameRms.length);
  for (let k = 0; k < duck0.length; k++) {
    const t = k * HOP;
    let d = -Math.min(DUCK_MAX, Math.max(0, (gameRms[k] - DUCK_THR) * 0.5));
    for (const c of caps) if (t >= c.from / FPS && t <= c.to / FPS) d = Math.min(d, CAPTION_DUCK);
    duck0[k] = d;
  }
  const duck = smoothCurve(duck0, 6, 45);
  applyDbCurve(st.music, SR, duck, HOP);
  // ambience steps back under the music, plus the design's ambience automation
  const musRms = rmsCurve(st.music, SR, 0.4, HOP);
  const amb0 = new Float64Array(musRms.length);
  for (let k = 0; k < amb0.length; k++) amb0[k] = -Math.min(AMB_DUCK_MAX, Math.max(0, (musRms[k] - AMB_DUCK_THR) * 0.4)) + dbAt(design.ambAuto, k * HOP);
  const ambDuck = smoothCurve(amb0, 20, 60);
  applyDbCurve(st.ambience, SR, ambDuck, HOP);
  // sum
  const sumOf = (): Stereo => {
    const sum: Stereo = [new Float32Array(N), new Float32Array(N)];
    for (const s of STEMS) for (let c = 0; c < 2; c++) { const a = sum[c], b = st[s][c]; for (let i = 0; i < N; i++) a[i] += b[i]; }
    return sum;
  };
  // bus limiters: game and design transients are caught on their own bus (BUS_LIMIT dB under the master ceiling, at
  // the expected master gain) so a loud hit does not pull the music down through the master limiter
  const g0 = TARGET_LUFS - loudness(sumOf(), SR).integrated;
  const busLimit: Record<string, number> = {};
  for (const s of ['game', 'design'] as const) {
    const r = limit(st[s], SR, CEILING_DBTP - BUS_LIMIT - g0, 0.003, 0.08);
    st[s] = r.out;
    busLimit[s] = r.minGainDb;
  }
  const sum = sumOf();
  // fade to digital silence
  const endFade = (ch: Stereo) => {
    const a = frameS(END_FADE[0]), b = frameS(END_FADE[1]);
    for (let i = a; i < N; i++) { const g = i >= b ? 0 : 0.5 + 0.5 * Math.cos((Math.PI * (i - a)) / (b - a)); ch[0][i] *= g; ch[1][i] *= g; }
  };
  endFade(sum);
  for (const s of STEMS) endFade(st[s]);
  // loudness: static gain, then the true-peak limiter; iterate so the LIMITED master lands on the target
  let g = TARGET_LUFS - loudness(sum, SR).integrated;
  let out = limit(scale(sum, g), SR, CEILING_DBTP);
  for (let it = 0; it < 6; it++) {
    const L = loudness(out.out, SR).integrated;
    if (Math.abs(L - TARGET_LUFS) < 0.03) break;
    g += TARGET_LUFS - L;
    out = limit(scale(sum, g), SR, CEILING_DBTP);
  }
  const stems = {} as Record<StemName, Stereo>;
  for (const s of STEMS) stems[s] = scale(st[s], g);
  return { master: out.out, stems, gainDb: g, limiter: { minGainDb: out.minGainDb, limitedMs: out.limitedMs }, busLimit, duck, ambDuck };
}

// ============================================================================================= verification

function ffmpegR128(path: string): { I: number; LRA: number; TP: number; raw: string } {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1 << 26 });
  const txt = r.stderr ?? '';
  const sum = txt.slice(txt.lastIndexOf('Summary:'));
  const num = (re: RegExp) => { const m = sum.match(re); return m ? Number(m[1]) : NaN; };
  return { I: num(/I:\s*(-?[\d.]+) LUFS/), LRA: num(/LRA:\s*(-?[\d.]+) LU/), TP: num(/True peak:\s*Peak:\s*(-?[\d.]+|-inf) dBFS/), raw: sum.trim() };
}

function wavSamples(path: string): number {
  const b = readFileSync(path);
  let p = 12;
  while (p < b.length && b.toString('ascii', p, p + 4) !== 'data') p += 8 + b.readUInt32LE(p + 4);
  return b.readUInt32LE(p + 4) / (b.readUInt16LE(32));
}

const median = (xs: number[]): number => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : NaN; };
const pctl = (xs: number[], p: number): number => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : NaN; };

// ============================================================================================= main

async function main(): Promise<void> {
  const a = args();
  const work = resolve(String(a.work ?? process.env.TRAILER_DIR ?? '.trailer'));
  const outDir = join(work, 'audio');
  const scratch = join(work, 'work', 'trailer-audio');
  mkdirSync(join(work, 'tmp'), { recursive: true });
  mkdirSync(outDir, { recursive: true });
  mkdirSync(scratch, { recursive: true });
  process.env.TEMP = process.env.TMP = join(work, 'tmp'); // C: is full
  const t0 = Date.now();
  const log = (s: string) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s] ${s}`);

  const problems = checkScore();
  if (problems.length) { console.error(`score problems:\n  ${problems.join('\n  ')}`); process.exit(1); }
  let at = 0;
  for (const c of CUTS) { if (c.at !== at) throw new Error(`edit not contiguous at ${c.shot}`); at += c.frames; }
  if (at !== TOTAL_FRAMES) throw new Error(`edit is ${at} frames, expected ${TOTAL_FRAMES}`);

  const { game, sources } = gather(work, !!a.preview, !!a.synthetic);
  const design = buildDesign(CUTS, TITLES, game.map((g) => ({ f: g.g, id: g.id })));
  const plan: Plan = {
    sampleRate: SR, seconds: SECONDS, seed: 20261211, stems: typeof a.stems === 'string' ? (a.stems.split(',') as StemName[]) : [...STEMS], hardCuts: design.hardCuts.map((f) => f / FPS), cutStarts: CUTS.map((c) => c.at / FPS),
    segments: SCORE.map((s) => ({ name: s.name, start: ((s.bar - 1) * BAR) / FPS, def: s.def, auto: (s.auto ?? [[0, 0]]).map(([f, d]) => [f / FPS, d] as [number, number]), cutAt: s.cutAt === undefined ? undefined : s.cutAt / FPS })),
    game: game.map(({ g: _g, ...c }) => c),
    ambience: ambiencePlan(sources, design.hardCuts),
    design: design.cues.map((c) => ({ t: c.start / FPS, id: c.id, recipe: c.recipe, gain: c.gain ?? 1, pan: c.pan ?? 0, pitch: c.pitch ?? 1 })),
    designBeds: design.beds.map((b) => {
      const pts: [number, number][] = [[b.from / FPS, 0], [(b.from + b.fadeIn) / FPS, b.gain], [(b.to - b.fadeOut) / FPS, b.gain], [b.to / FPS, 0]];
      return { id: b.def.id, def: b.def, start: b.from / FPS, end: b.to / FPS, points: pts };
    }),
  };
  log(`plan: ${plan.segments.length} score segments, ${plan.game.length} game cues (${sources.filter((s) => s.src !== 'none').length}/${sources.length} cuts have cues), ${plan.ambience.length} ambience runs, ${plan.design.length} design cues`);

  let raw: Record<StemName, Stereo>;
  let results: StemResult[] = [];
  let renderNote = 're-used the stems of the previous render (--remix)';
  if (a.remix && existsSync(join(work, 'stems', 'music.0.f32'))) { raw = loadStems(work); log('re-using the last rendered stems (--remix)'); }
  else {
    const r = await renderStems(plan, work, !!a.determinism);
    log(`${r.windows} windows over ${PARTS} pages; slowest: ${r.slowest}`);
    if (r.repeatDiff) log(`determinism (same plan rendered twice, max difference re stem peak): ${Object.entries(r.repeatDiff).map(([k, v]) => `${k} ${Number.isFinite(v) ? `${v.toFixed(0)} dB` : 'bit-identical'}`).join(', ')}`);
    raw = r.stems; results = r.results;
    renderNote = `${r.windows} render windows over ${PARTS} pages (each page renders its windows one at a time; Node sums them in window order); slowest windows: ${r.slowest}.`
      + (r.repeatDiff ? ` Determinism check (--determinism, the same plan rendered twice): max difference re stem peak ${Object.entries(r.repeatDiff).map(([k, v]) => `${k} ${Number.isFinite(v) ? `${v.toFixed(0)} dB` : 'identical'}`).join(', ')}.` : '');
    log(`rendered stems: ${results.map((x) => `${x.name} ${x.ms} ms (played ${x.played}, skipped ${x.skipped}${x.missing.length ? `, MISSING ${x.missing.join(' ')}` : ''})`).join('; ')}`);
    writeFileSync(join(work, 'stems', 'results.json'), JSON.stringify(results));
  }
  if (!results.length && existsSync(join(work, 'stems', 'results.json'))) results = JSON.parse(readFileSync(join(work, 'stems', 'results.json'), 'utf8'));

  const m = mix(raw, design);
  log(`mixed: master gain ${r1(m.gainDb)} dB, limiter max reduction ${r1(m.limiter.minGainDb)} dB over ${Math.round(m.limiter.limitedMs)} ms`);

  const paths = { trailer: join(outDir, 'trailer.wav'), music: join(outDir, 'music.wav'), game: join(outDir, 'game.wav'), ambience: join(outDir, 'ambience.wav'), design: join(outDir, 'design.wav') };
  writeWav24(paths.trailer, m.master, SR);
  for (const s of STEMS) writeWav24(paths[s], m.stems[s], SR);
  log('wrote WAVs');

  // ---------------------------------------------------------------------------------------- verification
  const ff = ffmpegR128(paths.trailer);
  const mine = loudness(m.master, SR);
  const tp = truePeakDb(m.master);
  const samples = Object.fromEntries(Object.entries(paths).map(([k, p]) => [k, wavSamples(p)]));
  const lastZero = (() => { const a0 = frameS(TOTAL_FRAMES - 15); for (let c = 0; c < 2; c++) for (let i = a0; i < N; i++) if (Math.round(m.master[c][i] * 8388607) !== 0) return false; return true; })();
  const dc = [0, 1].map((c) => m.master[c].reduce((s, v) => s + v, 0) / N);
  log(`verified: ffmpeg I ${ff.I} LUFS, LRA ${ff.LRA} LU, TP ${ff.TP} dBTP; own I ${r1(mine.integrated)} TP ${r1(tp)}`);

  // per-bar RMS
  const barRows: string[] = [];
  const barStats: { bar: number; music: number; master: number }[] = [];
  for (let b = 1; b <= 63; b++) {
    const f0 = bar(b), f1 = Math.min(TOTAL_FRAMES, bar(b + 1));
    if (f0 >= TOTAL_FRAMES) break;
    const mu = rmsDb(m.stems.music, frameS(f0), frameS(f1)), ma = rmsDb(m.master, frameS(f0), frameS(f1));
    barStats.push({ bar: b, music: mu, master: ma });
  }
  const sectionOf = (f: number) => SECTIONS.find((s) => f >= s.from && f < s.to)?.id ?? '';
  const bars = (x: number) => '#'.repeat(Math.max(0, Math.round((x + 60) / 2)));
  for (const s of barStats) barRows.push(`| ${s.bar} | ${sectionOf(bar(s.bar))} | ${bar(s.bar)} | ${r1(s.music)} | ${r1(s.master)} | \`${bars(s.master)}\` |`);

  // onsets in the music stem vs the grid, and the listed hits
  const on = onsets(m.stems.music, SR);
  const grid16 = (60 / 100) / 4;
  const d16 = on.map((t) => Math.abs(t - Math.round(t / grid16) * grid16) * 1000);
  const dBeat = on.map((t) => Math.abs(t - Math.round(t / 0.6) * 0.6) * 1000);
  const onBeat = on.filter((_, i) => dBeat[i] < 40).map((t) => Math.abs(t - Math.round(t / 0.6) * 0.6) * 1000);
  const hitRows = HITS.map((h) => {
    const t = h.f / FPS;
    let best = Infinity;
    for (const o of on) if (Math.abs(o - t) < Math.abs(best)) best = o - t;
    const ok = Math.abs(best) <= 1 / FPS;
    return { ...h, dMs: best * 1000, ok };
  });

  // bar 47
  const b47 = [frameS(bar(47)), frameS(bar(48))];
  const nonMusic: Stereo = [new Float32Array(b47[1] - b47[0]), new Float32Array(b47[1] - b47[0])];
  for (const s of ['game', 'ambience', 'design'] as const) for (let c = 0; c < 2; c++) for (let i = b47[0]; i < b47[1]; i++) nonMusic[c][i - b47[0]] += m.stems[s][c][i];
  const b47all = rmsDb(m.master, b47[0], b47[1]);
  const b47pre = rmsDb(m.master, b47[0], frameS(6660) - 48);
  const b47non = rmsDb(nonMusic, 0, nonMusic[0].length);
  const b47late = rmsDb(m.master, frameS(6660 + 60), frameS(bar(48) - 6));

  // pictures
  if (!a['no-pics']) {
    spectrogram(join(outDir, 'spec-master.png'), m.master, SR, 0, SECONDS, {
      width: 2400, height: 420, barSec: 2.4, title: 'MASTER 0-150S',
      marks: SECTIONS.map((s) => ({ t: s.from / FPS, label: s.id, bright: true })),
    });
    for (const s of SECTIONS) {
      const t0s = s.from / FPS, t1s = Math.min(SECONDS, s.to / FPS + (s.id === 'G' ? 0 : 0.6));
      spectrogram(join(outDir, `spec-${s.id}.png`), m.master, SR, t0s, t1s, {
        width: 1600, height: 380, barSec: 2.4, title: `SECTION ${s.id} ${s.name.toUpperCase()}`,
        marks: [...HITS.filter((h) => h.f >= s.from && h.f < s.to).map((h) => ({ t: h.f / FPS, label: '' })),
          ...design.cues.filter((c) => c.f >= s.from && c.f < s.to).map((c) => ({ t: c.f / FPS, label: '', bright: true }))],
      });
    }
    spectrogram(join(outDir, 'spec-music.png'), m.stems.music, SR, 0, SECONDS, { width: 2400, height: 300, barSec: 2.4, title: 'MUSIC STEM', marks: SECTIONS.map((s) => ({ t: s.from / FPS, label: s.id, bright: true })) });
  }
  const roll = pianoRoll(join(outDir, 'score-roll.png'), SCORE, (TOTAL_FRAMES / BEAT));
  log('analysis + pictures done');

  // ---------------------------------------------------------------------------------------- report
  const stemLevels = STEMS.map((s) => `| ${s} | ${BUS_DB[s]} | ${r1(loudness(m.stems[s], SR).integrated)} | ${r1(peakDb(m.stems[s]))} | ${samples[s]} |`);
  const srcRows = sources.map((s) => `| ${s.shot} | ${s.at} | ${s.frames} | ${s.src} | ${s.cues} | ${s.ambience ? Object.entries(s.ambience).map(([k, v]) => `${k} ${v}`).join(', ') : '-'} | ${s.note ?? ''} |`);
  const missing = [...new Set(results.flatMap((r) => r.missing))];
  const ok = (b: boolean) => (b ? 'PASS' : '**FAIL**');
  const hitsOk = hitRows.filter((h) => h.ok).length;
  const report = [
    '# Lantern & Loam trailer: soundtrack mix report',
    '',
    `Rendered ${new Date().toISOString()} by \`tools/trailer/audio/render-audio.ts\`${a.preview ? ' --preview' : ''}${a.synthetic ? ' --synthetic' : ''}${a.remix ? ' --remix' : ''} in ${((Date.now() - t0) / 1000).toFixed(0)} s.`,
    'Everything was synthesised offline by the game\'s own audio engine (graph, sequencer, instruments, sfx and ambience players) in OfflineAudioContexts at 48 kHz.',
    renderNote,
    '',
    '## Deliverable checks',
    '',
    '| check | value | target | |',
    '|---|---|---|---|',
    `| samples (trailer.wav) | ${samples.trailer.toLocaleString('en-US')} | 7,200,000 | ${ok(samples.trailer === 7_200_000)} |`,
    `| stems samples | ${STEMS.map((s) => samples[s]).join(' / ')} | 7,200,000 each | ${ok(STEMS.every((s) => samples[s] === 7_200_000))} |`,
    `| integrated loudness (ffmpeg ebur128) | ${ff.I} LUFS | -14 LUFS | ${ok(Math.abs(ff.I + 14) <= 0.2)} |`,
    `| true peak (ffmpeg ebur128, 4x) | ${ff.TP} dBTP | <= -1.0 dBTP | ${ok(ff.TP <= -1.0)} |`,
    `| loudness range (ffmpeg) | ${ff.LRA} LU | (a trailer arc) | |`,
    `| integrated / true peak (own BS.1770 meter) | ${r1(mine.integrated)} LUFS / ${r1(tp)} dBTP | | |`,
    `| max short-term / momentary loudness | ${r1(mine.shortMax)} / ${r1(mine.momentaryMax)} LUFS | | |`,
    `| master gain / limiter | ${r1(m.gainDb)} dB / max ${r1(m.limiter.minGainDb)} dB reduction, active ${Math.round(m.limiter.limitedMs)} ms | gentle | |`,
    `| bus limiters (max reduction) | game ${r1(m.busLimit.game)} dB, design ${r1(m.busLimit.design)} dB | transients only | |`,
    `| DC offset L / R | ${dc.map((d) => d.toExponential(1)).join(' / ')} | ~0 | ${ok(dc.every((d) => Math.abs(d) < 1e-4))} |`,
    `| last 15 frames (8985-9000) digital silence | ${lastZero ? 'all samples 0' : 'NOT zero'} | 0 | ${ok(lastZero)} |`,
    `| bar 47 without the music (game + ambience + design) | ${r1(b47non)} dBFS RMS | <= -40 | ${ok(b47non <= -40)} |`,
    `| bar 47 master before the pluck (6624-6659) / after its ring (6720-6762) / whole bar | ${r1(b47pre)} / ${r1(b47late)} / ${r1(b47all)} dBFS RMS | quiet | |`,
    `| music onsets: distance to the 16th grid | median ${r1(median(d16))} ms, 90th pct ${r1(pctl(d16, 0.9))} ms (n = ${on.length}) | median <= 6 ms | ${ok(median(d16) <= 6)} |`,
    `| music onsets within 40 ms of a beat: distance to the beat | median ${r1(median(onBeat))} ms (n = ${onBeat.length}) | <= 6 ms | ${ok(median(onBeat) <= 6)} |`,
    `| listed hits with a music onset within +-1 frame | ${hitsOk} / ${hitRows.length} | all | ${ok(hitsOk === hitRows.length)} |`,
    '',
    '## Stems',
    '',
    'Each stem is written with its bus trim, ducking and the master gain applied (before the master limiter), so the four stems sum to the master to within the limiter\'s gain reduction.',
    '',
    '| stem | bus trim dB | integrated LUFS | peak dBFS | samples |',
    '|---|---|---|---|---|',
    ...stemLevels,
    '',
    `Ducking: music -${DUCK_MAX} dB max under dense game sound (from ${DUCK_THR} dBFS game RMS), ${CAPTION_DUCK} dB under the captions; deepest music duck ${r1(Math.min(...m.duck))} dB. Ambience under music: up to -${AMB_DUCK_MAX} dB (deepest ${r1(Math.min(...m.ambDuck))} dB incl. the bar 47 hold).`,
    '',
    '## Per-bar RMS (dBFS) - the arc',
    '',
    '| bar | section | frame | music | master | master |',
    '|---|---|---|---|---|---|',
    ...barRows,
    '',
    '## Hits (music stem onsets)',
    '',
    '| frame | what | nearest onset | |',
    '|---|---|---|---|',
    ...hitRows.map((h) => `| ${h.f} | ${h.what} | ${Number.isFinite(h.dMs) ? `${h.dMs >= 0 ? '+' : ''}${h.dMs.toFixed(1)} ms` : 'none'} | ${ok(h.ok)} |`),
    '',
    '## Score',
    '',
    `${roll.notes} pitched notes, ${roll.themeNotes} of them on theme-carrying lines (gold in \`score-roll.png\`).`,
    '',
    '| segment | bars | key | notes | theme notes | range |',
    '|---|---|---|---|---|---|',
    ...SCORE.map((s) => `| ${s.name} | ${s.bar}-${s.bar + s.bars - 1} | ${s.def.key} ${s.def.scale} | ${roll.perSegment[s.name].notes} | ${roll.perSegment[s.name].theme} | ${roll.perSegment[s.name].lo}-${roll.perSegment[s.name].hi} |`),
    '',
    '## Game sound sources (per cut)',
    '',
    '| shot | at | frames | cues from | cues used | ambience | note |',
    '|---|---|---|---|---|---|---|',
    ...srcRows,
    '',
    missing.length ? `Unknown ids (silent): ${missing.join(', ')}` : 'No unknown sound ids.',
    '',
    '## Sound design cues',
    '',
    '| anchor frame | start frame | what |',
    '|---|---|---|',
    ...design.cues.map((c) => `| ${c.f} | ${Math.round(c.start)} | ${c.what} |`),
    ...design.beds.map((b) => `| ${b.from} | ${b.from} | bed: ${b.what} (to ${b.to}) |`),
    '',
    '## ffmpeg ebur128 summary',
    '',
    '```',
    ff.raw,
    '```',
    '',
    '## Pictures',
    '',
    '`spec-master.png` (whole piece), `spec-A.png` .. `spec-G.png` (sections; white = listed hits, blue = design cues), `spec-music.png`, `score-roll.png`.',
    '',
  ].join('\n');
  writeFileSync(join(outDir, 'mix-report.md'), report);
  writeFileSync(join(scratch, 'last-run.json'), JSON.stringify({ ff, mine, tp, samples, hitRows, barStats, onsets: on.length, b47: { b47non, b47pre, b47late, b47all } }, null, 1));
  log(`done -> ${outDir}`);
  const fails = [samples.trailer === N, Math.abs(ff.I + 14) <= 0.2, ff.TP <= -1.0, lastZero].filter((x) => !x).length;
  process.exit(fails ? 2 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
