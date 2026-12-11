/**
 * Audio audition page + automated self-test.
 *   /dev/audio/index.html                      buttons for every sfx / track / ambience, volumes, layers, pan test
 *   ?selftest=1                                renders everything offline -> window.__audioReport
 *   ?render=<id>[&kind=sfx|music|ambience][&seconds=N]   -> window.__audioRender = { id, kind, seconds, wav (base64) }
 *   ?stress=1[&ids=a,b,..][&n=12][&gap=0.02]   n sfx overlapping through the real mixer -> window.__audioStress
 * window.__ready is set when the page (or the test / render) is done.
 */
import type { AmbienceDef, MusicDef, SfxDef } from '@/core/schema/audio';
import {
  analyse, AudioEngine, edges, encodeWav, highShare, renderOffline, toBase64, validateAmbience, validateMusic, validateSfx,
  type AudioStats, type DefSource, type RenderKind,
} from '@/engine/audio';
import { buildGraph } from '@/engine/audio/graph';
import { playSfx } from '@/engine/audio/sfx';
import { mulberry32 } from '@/engine/audio/dsp';
import { fft } from '@/engine/audio/analysis';

type Def = { id: string };
function collect<T extends Def>(mods: Record<string, unknown>): T[] {
  const out: T[] = [];
  for (const m of Object.values(mods)) {
    const d = (m as { default?: T | T[] }).default;
    if (Array.isArray(d)) out.push(...d); else if (d) out.push(d);
  }
  return out;
}
const sfxDefs = collect<SfxDef>(import.meta.glob(['/src/content/sfx/**/*.ts', '!**/_*'], { eager: true }));
const musicDefs = collect<MusicDef>(import.meta.glob(['/src/content/music/**/*.ts', '!**/_*'], { eager: true }));
const ambDefs = collect<AmbienceDef>(import.meta.glob(['/src/content/ambience/**/*.ts', '!**/_*'], { eager: true }));

function source<T extends Def>(defs: T[]): DefSource<T> {
  const m = new Map(defs.map((d) => [d.id, d]));
  return { find: (id) => (id == null ? undefined : m.get(id)), all: () => defs };
}
const sfxSrc = source(sfxDefs), musicSrc = source(musicDefs), ambSrc = source(ambDefs);
(window as unknown as Record<string, unknown>).__ambienceIds = ambDefs.map((d) => d.id);
(window as unknown as Record<string, unknown>).__sfxIds = sfxDefs.map((d) => d.id);

const params = new URLSearchParams(location.search);
const w = window as unknown as Record<string, unknown>;
const status = document.getElementById('status')!;
const app = document.getElementById('app')!;

// ------------------------------------------------------------------------------------------- self-test

interface ReportItem extends Partial<AudioStats> {
  kind: RenderKind; id: string; seconds: number; ok: boolean; problems: string[];
  /** share of energy above 6 kHz, DC offset, start-click ratio, abrupt cut count (sfx only) */
  hf?: number; dc?: number; startJump?: number; abrupt?: number; tags?: string[];
}

function round(s: AudioStats) {
  const r = (x: number, n = 3) => (Number.isFinite(x) ? Math.round(x * 10 ** n) / 10 ** n : -999);
  return { duration: r(s.duration), peak: r(s.peak), peakDb: r(s.peakDb, 1), rms: r(s.rms, 4), rmsDb: r(s.rmsDb, 1), centroid: Math.round(s.centroid), clipped: s.clipped };
}

async function selftest(): Promise<void> {
  status.textContent = 'Self-test running...';
  const t0 = performance.now();
  const items: ReportItem[] = [];
  const validation = [...sfxDefs.flatMap(validateSfx), ...musicDefs.flatMap(validateMusic), ...ambDefs.flatMap(validateAmbience)];
  const kinds = (params.get('kinds') ?? 'sfx,music,ambience').split(',');
  const jobs0: [RenderKind, Def, number | undefined][] = [
    ...sfxDefs.map((d) => ['sfx', d, undefined] as [RenderKind, Def, undefined]),
    ...musicDefs.map((d) => ['music', d, Number(params.get('seconds') ?? 20)] as [RenderKind, Def, number]),
    ...ambDefs.map((d) => ['ambience', d, 6] as [RenderKind, Def, number]),
  ];
  const jobs = jobs0.filter(([k]) => kinds.includes(k));
  let done = 0;
  for (const [kind, def, seconds] of jobs) {
    if (++done % 20 === 0) { status.textContent = `Self-test ${done}/${jobs.length}...`; await new Promise((r) => setTimeout(r, 0)); }
    const problems: string[] = [];
    try {
      const buf = await renderOffline(kind, def as SfxDef, { seconds, limiter: false, lookupSfx: (id) => sfxSrc.find(id) });
      const chans = [buf.getChannelData(0), buf.getChannelData(1)];
      const s = analyse(chans, buf.sampleRate);
      if (s.peak < 0.01) problems.push('silent');
      if (s.clipped > 0) problems.push(`clipped ${s.clipped} samples`);
      if (s.peak > 0.98 && !s.clipped) problems.push('peak too hot (> -0.2 dBFS)');
      const mono = new Float32Array(chans[0].length);
      for (let i = 0; i < mono.length; i++) mono[i] = (chans[0][i] + chans[1][i]) / 2;
      const hf = Math.round(highShare(mono, buf.sampleRate) * 1000) / 1000;
      const e = edges(mono, buf.sampleRate);
      const extra = { hf, dc: Math.round(e.dc * 1e5) / 1e5, startJump: Math.round(e.startJump * 100) / 100, abrupt: e.abrupt, tags: (def as SfxDef).tags };
      if (Math.abs(e.dc) > 0.01) problems.push(`DC offset ${e.dc.toFixed(3)}`);
      if (kind === 'sfx' && e.abrupt > 0) problems.push(`${e.abrupt} abrupt cut(s)`);
      items.push({ kind, id: def.id, seconds: buf.duration, ...round(s), ...extra, ok: problems.length === 0, problems });
    } catch (e) {
      items.push({ kind, id: def.id, seconds: 0, ok: false, problems: [`render failed: ${(e as Error).message}`] });
    }
  }
  const failed = items.filter((i) => !i.ok);
  const report = {
    ok: failed.length === 0 && validation.length === 0,
    counts: { sfx: sfxDefs.length, music: musicDefs.length, ambience: ambDefs.length },
    failed: failed.map((f) => `${f.kind}:${f.id}: ${f.problems.join(', ')}`),
    validation,
    ms: Math.round(performance.now() - t0),
    items,
  };
  w.__audioReport = report;
  status.innerHTML = `Self-test <b class="${report.ok ? 'ok' : 'bad'}">${report.ok ? 'PASSED' : 'FAILED'}</b> - ${items.length} items in ${report.ms} ms`;
  const rows = items.map((i) => `<tr class="${i.ok ? '' : 'fail'}"><td>${i.kind}:${i.id}</td><td>${i.duration ?? ''}</td><td>${i.peakDb ?? ''}</td><td>${i.rmsDb ?? ''}</td><td>${i.centroid ?? ''}</td><td>${i.clipped ?? ''}</td><td style="text-align:left">${i.problems.join(', ')}</td></tr>`).join('');
  app.innerHTML = `${validation.length ? `<pre class="bad">${validation.join('\n')}</pre>` : ''}<table><tr><th>item</th><th>dur s</th><th>peak dB</th><th>rms dB</th><th>centroid Hz</th><th>clip</th><th></th></tr>${rows}</table>`;
}

// ------------------------------------------------------------------------------------------- stress render

/** Fire `n` sounds a few ms apart through the real mixer graph WITHOUT the limiter and report the summed peak. */
async function stress(): Promise<void> {
  const want = (params.get('ids') ?? '').split(',').filter(Boolean);
  const n = Number(params.get('n') ?? 12), gap = Number(params.get('gap') ?? 0.02);
  const pool = want.length ? want : ['tool.axe', 'tool.pick', 'tool.hoe', 'harvest.pop.5', 'item.pickup', 'ui.coin', 'step.stone', 'tool.water',
    'combat.hit', 'machine.done', 'coin.large', 'level.up'];
  const ids = Array.from({ length: n }, (_, i) => pool[i % pool.length]).filter((id) => sfxSrc.find(id));
  const sr = 44100, seconds = 4;
  const ctx = new OfflineAudioContext(2, sr * seconds, sr);
  const g = buildGraph(ctx, { limiter: params.get('limiter') === '1' });
  const rand = mulberry32(7);
  ids.forEach((id, i) => playSfx(g, sfxSrc.find(id)!, 0.02 + i * gap, { pitch: 1, gain: 1, pan: (i % 3 - 1) * 0.3, rand }));
  const buf = await ctx.startRendering();
  const chans = [buf.getChannelData(0), buf.getChannelData(1)];
  const stats = round(analyse(chans, sr));
  w.__audioStress = { ids, gap, stats, wav: toBase64(encodeWav(chans, sr)) };
  status.textContent = `stress ${ids.length} sfx, gap ${gap}s: peak ${stats.peakDb} dB, clipped ${stats.clipped}`;
  drawWave(chans[0], sr);
}

// ------------------------------------------------------------------------------------------- render one

async function renderOne(id: string): Promise<void> {
  const kindParam = params.get('kind') as RenderKind | null;
  const kind: RenderKind | null = kindParam ?? (musicSrc.find(id) ? 'music' : ambSrc.find(id) ? 'ambience' : sfxSrc.find(id) ? 'sfx' : null);
  const def = kind === 'music' ? musicSrc.find(id) : kind === 'ambience' ? ambSrc.find(id) : kind === 'sfx' ? sfxSrc.find(id) : undefined;
  if (!kind || !def) { w.__audioRender = { id, error: 'unknown id' }; status.textContent = `unknown id ${id}`; return; }
  const seconds = params.get('seconds') ? Number(params.get('seconds')) : kind === 'music' ? 30 : kind === 'ambience' ? 10 : undefined;
  const layers: Record<string, number> = {};
  for (const l of (params.get('layers') ?? '').split(',').filter(Boolean)) layers[l] = 1;
  const buf = await renderOffline(kind, def as SfxDef, { seconds, layers, lookupSfx: (s) => sfxSrc.find(s) });
  const chans = [buf.getChannelData(0), buf.getChannelData(1)];
  const stats = round(analyse(chans, buf.sampleRate));
  w.__audioRender = { id, kind, seconds: buf.duration, stats, wav: toBase64(encodeWav(chans, buf.sampleRate)) };
  status.textContent = `${kind}:${id} ${buf.duration.toFixed(2)} s  peak ${stats.peakDb} dB  rms ${stats.rmsDb} dB  centroid ${stats.centroid} Hz`;
  drawWave(chans[0], buf.sampleRate);
}

function drawWave(x: Float32Array, sr: number): void {
  const c = document.createElement('canvas');
  c.width = 1000; c.height = 220;
  app.appendChild(c);
  const g = c.getContext('2d')!;
  const h2 = 110;
  g.strokeStyle = '#e7a54b';
  const per = Math.max(1, Math.floor(x.length / c.width));
  for (let px = 0; px < c.width; px++) {
    let lo = 0, hi = 0;
    for (let i = px * per; i < Math.min(x.length, (px + 1) * per); i++) { lo = Math.min(lo, x[i]); hi = Math.max(hi, x[i]); }
    g.beginPath(); g.moveTo(px + 0.5, h2 - hi * h2); g.lineTo(px + 0.5, h2 - lo * h2); g.stroke();
  }
  g.fillStyle = '#a8987f';
  g.font = '11px monospace';
  for (let s = 0; s < x.length / sr; s += x.length / sr > 8 ? 2 : 0.25) g.fillText(`${s}s`, (s * sr) / per + 2, 214);
  drawSpectrogram(x, sr);
}

/** Log-frequency spectrogram 50 Hz .. 10 kHz (dB colour), with C-note guide lines - for eyeballing melodies. */
function drawSpectrogram(x: Float32Array, sr: number): void {
  const c = document.createElement('canvas');
  c.width = 1000; c.height = 300;
  c.style.height = '300px';
  app.appendChild(c);
  const g = c.getContext('2d')!;
  const img = g.createImageData(c.width, c.height);
  const N = 4096, re = new Float64Array(N), im = new Float64Array(N);
  const lo = Math.log2(50), hi = Math.log2(10000);
  for (let px = 0; px < c.width; px++) {
    const start = Math.floor((px / c.width) * Math.max(0, x.length - N));
    for (let i = 0; i < N; i++) { re[i] = (x[start + i] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1))); im[i] = 0; }
    fft(re, im);
    for (let py = 0; py < c.height; py++) {
      const f = Math.pow(2, hi - (py / c.height) * (hi - lo));
      const k = Math.min(N / 2 - 1, Math.round((f * N) / sr));
      const db = 20 * Math.log10(Math.hypot(re[k], im[k]) / (N / 4) + 1e-9);
      const v = Math.max(0, Math.min(1, (db + 80) / 70));
      const o = (py * c.width + px) * 4;
      img.data[o] = 255 * Math.min(1, v * 1.6); img.data[o + 1] = 255 * Math.max(0, v * 1.4 - 0.4); img.data[o + 2] = 90 * (1 - v) + 40 * v; img.data[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  g.fillStyle = 'rgba(255,255,255,0.5)';
  g.font = '10px monospace';
  for (let oct = 2; oct <= 8; oct++) {
    const f = 440 * Math.pow(2, (12 * (oct + 1) - 69) / 12);
    const y = ((hi - Math.log2(f)) / (hi - lo)) * c.height;
    g.fillRect(0, y, c.width, 0.5);
    g.fillText(`C${oct}`, 2, y - 2);
  }
}

// ------------------------------------------------------------------------------------------- audition UI

function audition(): void {
  const engine = new AudioEngine({ sfx: sfxSrc, music: musicSrc, ambience: ambSrc, log: (...a) => console.info('[audio]', ...a) });
  w.__audio = engine;
  const el = (html: string) => { const d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild as HTMLElement; };
  const section = (title: string) => { app.appendChild(el(`<h2>${title}</h2>`)); const r = el('<div class="row"></div>'); app.appendChild(r); return r; };
  const btn = (row: HTMLElement, label: string, fn: (b: HTMLButtonElement) => void) => {
    const b = document.createElement('button'); b.textContent = label; b.onclick = () => { engine.unlock(); fn(b); }; row.appendChild(b); return b;
  };

  const vols = section('Volume');
  for (const bus of ['master', 'music', 'sfx', 'ambience'] as const) {
    const l = el(`<label>${bus} <input type="range" min="0" max="1" step="0.01" value="${engine.volume(bus)}"></label>`);
    l.querySelector('input')!.oninput = (e) => engine.volume(bus, Number((e.target as HTMLInputElement).value));
    vols.appendChild(l);
  }
  const pan = el('<label>sfx position x <input type="range" min="-400" max="400" step="1" value="0"></label>');
  vols.appendChild(pan);
  engine.listener(0, 0, 'test');

  const groups = new Map<string, SfxDef[]>();
  for (const d of sfxDefs) { const k = d.tags?.[0] ?? d.id.split('.')[0]; groups.set(k, [...(groups.get(k) ?? []), d]); }
  for (const [k, defs] of groups) {
    const row = section(`SFX: ${k}`);
    for (const d of defs) btn(row, d.id, () => {
      const x = Number((pan.querySelector('input') as HTMLInputElement).value);
      engine.sfx(d.id, x ? { x, y: 0, mapId: 'test' } : {});
    });
  }
  const mus = section('Music');
  btn(mus, 'stop', () => engine.music(null));
  for (const d of musicDefs) btn(mus, d.title ? `${d.id} (${d.title})` : d.id, () => engine.music(d.id));
  const layerNames = [...new Set(musicDefs.flatMap((d) => Object.keys(d.layers ?? {})))];
  const lay = section('Music layers');
  for (const l of layerNames) btn(lay, l, (b) => { b.classList.toggle('on'); engine.layers({ [l]: b.classList.contains('on') ? 1 : 0 }); });
  const amb = section('Ambience (toggle; mixes)');
  const on = new Set<string>();
  for (const d of ambDefs) btn(amb, d.id, (b) => {
    if (on.has(d.id)) on.delete(d.id); else on.add(d.id);
    b.classList.toggle('on', on.has(d.id));
    engine.ambience(Object.fromEntries([...on].map((i) => [i, 1])));
  });
  setInterval(() => { status.textContent = `${engine.unlocked ? 'unlocked' : 'locked - tap to unlock'} | music: ${engine.currentMusic ?? '-'} | voices: ${engine.voices}${engine.missing().length ? ' | missing: ' + engine.missing().join(', ') : ''}`; }, 250);
}

// ------------------------------------------------------------------------------------------- boot

(async () => {
  try {
    if (params.get('selftest')) await selftest();
    else if (params.get('stress')) await stress();
    else if (params.get('render')) await renderOne(params.get('render')!);
    else audition();
  } catch (e) {
    w.__audioError = String((e as Error).stack ?? e);
    status.textContent = `error: ${(e as Error).message}`;
  }
  w.__ready = true;
})();
