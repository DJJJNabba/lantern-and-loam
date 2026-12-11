/**
 * In-page offline renderer for the trailer soundtrack (loaded by render-audio.ts in a headless browser).
 * Every sound goes through the game's REAL audio engine: mixer graph (with its reverb), sequencer + instruments
 * (music), sfx player (game sound + design), ambience player (beds + Poisson events).
 *
 * Speed: the work is split into short WINDOWS (a score segment + its ring-out, one cut's game sounds + tails, one
 * ambience run, one design cue), each rendered in its own OfflineAudioContext with its own graph. The Node driver
 * opens several pages (separate renderer processes) and each renders its share of windows one at a time; Node sums
 * them in window order, so the result is deterministic. A window that reaches a hard cut is silenced there.
 *   window.__renderPart(plan, part, parts) -> { windows, total, results }   (channels POSTed to /__trailer_audio)
 */
import type { AmbienceDef, SfxDef } from '@/core/schema/audio';
import { AmbiencePlayer } from '@/engine/audio/ambience';
import { mulberry32 } from '@/engine/audio/dsp';
import { defaultThrottle, positional, stackGain, STACK_WINDOW } from '@/engine/audio/engine';
import { buildGraph, type Graph } from '@/engine/audio/graph';
import { sfxDuration } from '@/engine/audio/recipe';
import { SongPlayer } from '@/engine/audio/sequencer';
import { playSfx } from '@/engine/audio/sfx';
import type { Plan, PlanBed, StemResult } from './plan';

type Def = { id: string };
function collect<T extends Def>(mods: Record<string, unknown>): Map<string, T> {
  const out = new Map<string, T>();
  for (const m of Object.values(mods)) {
    const d = (m as { default?: T | T[] }).default;
    for (const x of Array.isArray(d) ? d : d ? [d] : []) out.set(x.id, x);
  }
  return out;
}
const SFX = collect<SfxDef>(import.meta.glob(['/src/content/sfx/**/*.ts', '!**/_*'], { eager: true }));
const AMB = collect<AmbienceDef>(import.meta.glob(['/src/content/ambience/**/*.ts', '!**/_*'], { eager: true }));
const status = document.getElementById('status')!;

const dbToGain = (db: number): number => (db <= -79 ? 0 : Math.pow(10, db / 20));

/** Automate a gain param through [t, dB] points (linear in dB, sub-divided ramps), with an optional hard cut. */
function automate(p: AudioParam, points: [number, number][], cutAt?: number): void {
  const pts = points.filter(([t]) => cutAt === undefined || t < cutAt).sort((a, b) => a[0] - b[0]);
  if (!pts.length) pts.push([0, 0]);
  p.setValueAtTime(dbToGain(pts[0][1]), 0);
  if (pts[0][0] > 0) p.setValueAtTime(dbToGain(pts[0][1]), pts[0][0]);
  const dbAt = (t: number): number => {
    if (t <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const [t0, d0] = pts[i - 1], [t1, d1] = pts[i]; return d0 + ((d1 - d0) * (t - t0)) / Math.max(1e-9, t1 - t0); }
    return pts[pts.length - 1][1];
  };
  for (let i = 1; i < pts.length; i++) {
    const [t0, d0] = pts[i - 1], [t1, d1] = pts[i];
    const n = d0 === d1 ? 1 : 12;
    for (let k = 1; k <= n; k++) p.linearRampToValueAtTime(dbToGain(d0 + ((d1 - d0) * k) / n), t0 + ((t1 - t0) * k) / n);
  }
  if (cutAt !== undefined) {
    p.setValueAtTime(dbToGain(dbAt(cutAt)), cutAt);
    p.linearRampToValueAtTime(0, cutAt + 0.004);
  }
}

// =============================================================================================== windows

interface Win {
  /** Absolute window (seconds). Everything inside build() uses times RELATIVE to `start`. */
  start: number;
  end: number;
  /** Hard cut (absolute), dB automation (absolute times). */
  cutAt?: number;
  auto?: [number, number][];
  seed: number;
  label?: string;
  build(g: Graph): void;
}

/** A graph whose master feeds `out` (not the destination) so the whole window, reverb included, can be automated. */
function windowGraph(ctx: BaseAudioContext, w: Win): Graph {
  const out = ctx.createGain();
  out.connect(ctx.destination);
  automate(out.gain, (w.auto ?? [[0, 0]]).map(([t, d]) => [t - w.start, d] as [number, number]), w.cutAt === undefined ? undefined : w.cutAt - w.start);
  const g = buildGraph(ctx, { limiter: false });
  g.master.disconnect();
  g.master.connect(out);
  return g;
}

async function renderWindows(plan: Plan, wins: Win[], pool = 1): Promise<{ off: number; b: AudioBuffer }[]> {
  const sr = plan.sampleRate;
  const results: { off: number; b: AudioBuffer }[] = new Array(wins.length);
  const order = wins.map((w, i) => ({ i, len: w.end - w.start })).sort((a, b) => b.len - a.len || a.i - b.i).map((x) => x.i);
  let next = 0;
  const worker = async () => {
    for (let j = next++; j < order.length; j = next++) {
      const i = order[j], w = wins[i];
      const end = Math.min(plan.seconds, w.cutAt !== undefined ? Math.min(w.end, w.cutAt + 0.01) : w.end);
      const off = Math.round(w.start * sr);
      const len = Math.max(64, Math.round(end * sr) - off);
      const ctx = new OfflineAudioContext(2, len, sr);
      // the instruments use Math.random for noise offsets: seed per window so every render is identical
      Math.random = mulberry32(w.seed);
      w.build(windowGraph(ctx, w));
      results[i] = { off, b: await ctx.startRendering() };
    }
  };
  // longest windows first keeps the pool busy to the end; results stay in window order (deterministic sums)
  await Promise.all(Array.from({ length: Math.min(pool, wins.length) }, worker));
  return results;
}

const nextCut = (plan: Plan, t: number): number | undefined => plan.hardCuts.filter((c) => c > t + 1e-6).sort((a, b) => a - b)[0];

function bedWindow(plan: Plan, b: PlanBed, seed: number, missing: Set<string>, tail = 3): Win | null {
  const def = b.def ?? AMB.get(b.id);
  if (!def) { missing.add(`ambience:${b.id}`); return null; }
  const cut = nextCut(plan, b.start);
  return {
    label: `amb ${b.id}@${b.start.toFixed(1)}`, start: b.start, end: b.end + tail, cutAt: cut !== undefined && cut <= b.end + tail ? cut : undefined, seed,
    build(g) {
      const p = new AmbiencePlayer(g, def, (id) => SFX.get(id), 0, g.ambience, mulberry32(seed + 1));
      const gp = p.out.gain;
      gp.cancelScheduledValues(0);
      gp.setValueAtTime(b.points[0]?.[1] ?? 0, 0);
      for (const [t, v] of b.points) gp.linearRampToValueAtTime(v, Math.max(0, t - b.start));
      p.scheduleUntil(b.end - b.start);
      for (const s of (p as unknown as { srcs: AudioScheduledSourceNode[] }).srcs) { try { s.stop(b.end - b.start + 0.1); } catch { /* fine */ } }
    },
  };
}

// =============================================================================================== stems

const MUSIC_TAIL = 8, GAME_TAIL = 5, DESIGN_TAIL = 3;

function musicWindows(plan: Plan, seed: number): Win[] {
  return plan.segments.map((s, i) => ({
    label: `music ${s.name}`, start: s.start, end: (plan.segments[i + 1]?.start ?? plan.seconds) + MUSIC_TAIL, cutAt: s.cutAt, auto: s.auto, seed: seed + i * 104729,
    build(g: Graph) {
      const song = new SongPlayer(g, s.def, 0, {});
      if (s.cutAt !== undefined) song.endBeat = ((s.cutAt - s.start) * s.def.bpm) / 60;
      song.scheduleUntil(plan.seconds - s.start + 0.01);
    },
  }));
}

/**
 * Game sound: the live engine's rules decided over the WHOLE timeline first (unknown id -> skip, per-id throttle,
 * positional gain / pan / distance muffling, pile-up gain, per-id and global voice caps with stealing), then rendered
 * in one window per cut.
 */
function gameWindows(plan: Plan, seed: number, missing: Set<string>, count: { played: number; skipped: number }): Win[] {
  interface V { t: number; id: string; def: SfxDef; gain: number; pan: number; pitch: number; lowpass?: number; end: number; stolenAt?: number; win: number }
  const lastPlay = new Map<string, number>();
  const live: V[] = [];
  const voices: V[] = [];
  const winOf = (t: number) => plan.cutStarts.filter((s) => s <= t + 1e-6).length - 1;
  for (const c of [...plan.game].sort((a, b) => a.t - b.t)) {
    const def = SFX.get(c.id);
    if (!def) { missing.add(c.id); count.skipped++; continue; }
    const now = c.t;
    const last = lastPlay.get(c.id);
    if (last !== undefined && now - last < defaultThrottle(def) / 1000) { count.skipped++; continue; }
    let gain = c.volume ?? 1, pan = 0;
    let lowpass: number | undefined;
    if (c.dx !== undefined && c.dy !== undefined) {
      const p = positional(c.dx, c.dy);
      if (p.gain < 0.02) { count.skipped++; continue; }
      gain *= p.gain; pan = p.pan;
      if (p.lowpass < 14000) lowpass = p.lowpass;
    }
    if (gain <= 0.001) { count.skipped++; continue; }
    lastPlay.set(c.id, now);
    for (let i = live.length - 1; i >= 0; i--) if (live[i].end + 0.1 < now) live.splice(i, 1);
    const same = live.filter((v) => v.id === c.id);
    gain *= stackGain(same.filter((v) => now - v.t < STACK_WINDOW).length);
    const steal = (v: V) => { v.stolenAt = now; live.splice(live.indexOf(v), 1); };
    if (same.length >= (def.maxVoices ?? 4)) steal(same[0]);
    const prio = def.priority ?? 1;
    if (live.length >= 28) {
      let victim: V | null = null;
      for (const v of live) { const vp = v.def.priority ?? 1; if (vp <= prio && (!victim || vp < (victim.def.priority ?? 1) || (vp === (victim.def.priority ?? 1) && v.t < victim.t))) victim = v; }
      if (!victim) { count.skipped++; continue; }
      steal(victim);
    }
    const v: V = { t: now, id: c.id, def, gain, pan, pitch: c.pitch ?? 1, lowpass, end: now + sfxDuration(def) + (def.echo ? def.echo.time * 4 : 0), win: Math.max(0, winOf(now)) };
    live.push(v); voices.push(v);
    count.played++;
  }
  const wins: Win[] = [];
  const byWin = new Map<number, V[]>();
  for (const v of voices) byWin.set(v.win, [...(byWin.get(v.win) ?? []), v]);
  for (const [w, vs] of [...byWin.entries()].sort((a, b) => a[0] - b[0])) {
    const start = plan.cutStarts[w], end = Math.max(...vs.map((v) => Math.min(v.stolenAt ?? Infinity, v.end))) + GAME_TAIL;
    const cut = nextCut(plan, start);
    wins.push({
      start, end, cutAt: cut !== undefined && cut <= end ? cut : undefined, seed: seed + w * 7907,
      build(g) {
        const rand = mulberry32(seed + w * 7907 + 1);
        for (const v of vs) {
          const voice = playSfx(g, v.def, v.t - start + 0.004, { pitch: v.pitch, gain: v.gain, pan: v.pan, lowpass: v.lowpass, rand });
          if (v.stolenAt !== undefined) {
            const t = v.stolenAt - start;
            voice.node.gain.setTargetAtTime(0, t, 0.008);
            for (const s of voice.sources) { try { s.stop(t + 0.05); } catch { /* fine */ } }
          }
        }
      },
    });
  }
  return wins;
}

function designWindows(plan: Plan, seed: number, missing: Set<string>, count: { played: number; skipped: number }): Win[] {
  const wins: Win[] = [];
  plan.design.forEach((c, i) => {
    const def = c.recipe ?? (c.id ? SFX.get(c.id) : undefined);
    if (!def) { missing.add(c.id ?? '?'); count.skipped++; return; }
    const start = Math.max(0, c.t), end = start + sfxDuration(def as SfxDef) + (def.echo ? def.echo.time * 4 : 0) + DESIGN_TAIL;
    const cut = nextCut(plan, start);
    wins.push({
      start, end, cutAt: cut !== undefined && cut <= end ? cut : undefined, seed: seed + i * 6151,
      build(g) { playSfx(g, def, 0.0001, { pitch: c.pitch, gain: c.gain, pan: c.pan, rand: mulberry32(seed + i * 6151 + 1) }); },
    });
    count.played++;
  });
  plan.designBeds.forEach((b, i) => { const w = bedWindow(plan, b, seed + 900000 + i * 31, missing); if (w) { wins.push(w); count.played++; } else count.skipped++; });
  return wins;
}

function stemWindows(plan: Plan, stem: Plan['stems'][number], index: number): { wins: Win[]; res: StemResult } {
  const seed = plan.seed * 31 + index * 7919;
  const missing = new Set<string>();
  const count = { played: 0, skipped: 0 };
  let wins: Win[];
  if (stem === 'music') { wins = musicWindows(plan, seed); count.played = wins.length; }
  else if (stem === 'game') wins = gameWindows(plan, seed, missing, count);
  else if (stem === 'ambience') {
    wins = [];
    plan.ambience.forEach((b, i) => { const w = bedWindow(plan, b, seed + i * 31, missing); if (w) { wins.push(w); count.played++; } else count.skipped++; });
  } else wins = designWindows(plan, seed, missing, count);
  return { wins, res: { name: stem, ms: 0, missing: [...missing], played: count.played, skipped: count.skipped } };
}

/**
 * Deterministic share-out of all windows over `parts` pages: longest first onto the least-loaded part (ties -> lower
 * index). Every page computes the same assignment.
 */
function assign(wins: Win[], parts: number): number[] {
  const load = new Array(parts).fill(0);
  const out = new Array(wins.length).fill(0);
  const order = wins.map((w, i) => ({ i, len: w.end - w.start })).sort((a, b) => b.len - a.len || a.i - b.i);
  for (const { i, len } of order) {
    let k = 0;
    for (let j = 1; j < parts; j++) if (load[j] < load[k] - 1e-9) k = j;
    out[i] = k; load[k] += len;
  }
  return out;
}

export interface PartWindow { i: number; stem: string; off: number; len: number; ms: number; label: string }

/**
 * Render this page's share of the windows ONE AT A TIME (sequential rendering is bit-identical run to run; many
 * contexts rendering at once in one page are not), POSTing each window's channels as `w<i>.<ch>`.
 */
(window as unknown as { __renderPart: unknown }).__renderPart = async (plan: Plan, part: number, parts: number) => {
  const stems = plan.stems.map((s, i) => stemWindows(plan, s, i));
  const all = stems.flatMap((s) => s.wins.map((w) => ({ w, stem: s.res.name })));
  const owner = assign(all.map((x) => x.w), parts);
  const done: PartWindow[] = [];
  for (let i = 0; i < all.length; i++) {
    if (owner[i] !== part) continue;
    status.textContent = `part ${part}: window ${i}`;
    const t0 = performance.now();
    const [r] = await renderWindows(plan, [all[i].w], 1);
    await post(`w${i}.0`, r.b.getChannelData(0));
    await post(`w${i}.1`, r.b.getChannelData(1));
    done.push({ i, stem: all[i].stem, off: r.off, len: r.b.length, ms: Math.round(performance.now() - t0), label: all[i].w.label ?? '' });
  }
  status.textContent = 'done';
  return { windows: done, total: all.length, results: stems.map((s) => s.res) };
};

async function post(name: string, data: Float32Array): Promise<void> {
  const r = await fetch(`/__trailer_audio?name=${encodeURIComponent(name)}`, { method: 'POST', body: data as unknown as BodyInit });
  if (!r.ok) throw new Error(`upload ${name} failed: ${r.status}`);
}

(window as unknown as { __ready: boolean }).__ready = true;
status.textContent = 'ready';
