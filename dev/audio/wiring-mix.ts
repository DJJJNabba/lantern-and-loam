/**
 * Mix in context (offline): renders every scene timeline of dev/audio/wiring-page.ts through the real engine, twice
 * (full mix + song stem), writes WAVs for a human and a report with peak/RMS, ducking depth under stingers and
 * dialogue blips, and whether the silence between passes really is silent.
 *
 *   MSYS_NO_PATHCONV=1 npm run shot -- --page dev/audio/wiring.html --script dev/audio/wiring-mix.ts --timeout 900000
 *   WIRING_TL=dusk,shop ...   (only these timelines)
 * -> .scratch/audio-wiring/<id>.wav, <id>.stem.wav, wave-<id>.png, mix-report.md, mix-report.json
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { ShotCtx } from '../../tools/shot';

interface Result { id: string; stem: boolean; seconds: number; stats: { peakDb: number; rmsDb: number; clipped: number }; windows: number[]; marks: Record<string, number>; wav: string; error?: string }

const avg = (w: number[], from: number, to: number) => {
  const xs = w.slice(Math.max(0, Math.floor(from * 2)), Math.max(0, Math.floor(to * 2)));
  if (!xs.length) return NaN;
  // average in power, report dB
  const p = xs.reduce((s, db) => s + Math.pow(10, db / 10), 0) / xs.length;
  return Math.round(10 * Math.log10(p) * 10) / 10;
};

export default async (ctx: ShotCtx): Promise<void> => {
  const dir = resolve('.scratch/audio-wiring');
  mkdirSync(dir, { recursive: true });
  await ctx.page.goto(ctx.url('tl=none', '/dev/audio/wiring.html'));
  await ctx.waitReady();
  const all = (await ctx.page.evaluate('window.__wiringIds')) as string[];
  const want = (process.env.WIRING_TL ?? '').split(',').filter(Boolean);
  const rows: string[] = ['| scene | peak dBFS | RMS dBFS | clipped | checks |', '|---|---|---|---|---|'];
  const json: Record<string, unknown> = {};
  for (const id of want.length ? want : all) {
    const res: Partial<Record<'mix' | 'stem', Result>> = {};
    for (const stem of [false, true]) {
      await ctx.page.goto(ctx.url(`tl=${id}&stem=${stem ? 1 : 0}`, '/dev/audio/wiring.html'));
      await ctx.waitReady();
      const r = (await ctx.page.evaluate('window.__wiring')) as Result;
      if (!r || r.error) { console.log(`${id}: ${r?.error ?? 'failed'}`); continue; }
      writeFileSync(resolve(dir, `${id}${stem ? '.stem' : ''}.wav`), Buffer.from(r.wav, 'base64'));
      if (!stem) await ctx.shot(resolve(dir, `wave-${id}.png`));
      res[stem ? 'stem' : 'mix'] = r;
    }
    const mix = res.mix, stem = res.stem;
    if (!mix || !stem) continue;
    const checks: string[] = [];
    const m = mix.marks, w = stem.windows;
    // ducking: the song stem under a stinger vs. the 2 s before it
    if (m.sting !== undefined) checks.push(`sting duck ${(avg(w, m.sting + 0.5, m.sting + 3.5) - avg(w, m.sting - 2.5, m.sting - 0.5)).toFixed(1)} dB`);
    if (m.victory !== undefined) checks.push(`victory duck ${(avg(w, m.victory + 0.5, m.victory + 4) - avg(w, m.victory - 3, m.victory - 0.5)).toFixed(1)} dB`);
    for (const k of ['say', 'talk', 'child', 'elder']) if (m[k] !== undefined) checks.push(`${k}: songs ${(avg(w, m[k] + 0.6, m[k] + 3) - avg(w, m[k] - 2.5, m[k] - 0.2)).toFixed(1)} dB under blips`);
    if (m.rest !== undefined) checks.push(`rest: songs ${avg(w, m.rest + 1, m.rest + 9)} dBFS (silence), back after: ${avg(w, (m.again ?? m.rest + 13) + 1, (m.again ?? m.rest + 13) + 6)} dBFS`);
    if (m.boss !== undefined) checks.push(`boss push: songs ${avg(w, m.boss - 4, m.boss - 0.5)} -> ${avg(w, m.boss + 3, m.boss + 8)} dBFS`);
    rows.push(`| ${id} | ${mix.stats.peakDb} | ${mix.stats.rmsDb} | ${mix.stats.clipped} | ${checks.join('; ')} |`);
    json[id] = { mix: mix.stats, stem: stem.stats, marks: m, checks, mixWindows: mix.windows, stemWindows: w };
    console.log(`${id}: peak ${mix.stats.peakDb} dBFS, RMS ${mix.stats.rmsDb} dBFS; ${checks.join('; ')}`);
  }
  writeFileSync(resolve(dir, 'mix-report.md'), ['# Mix in context (offline, real engine, default volume sliders)', '', ...rows, ''].join('\n'));
  writeFileSync(resolve(dir, 'mix-report.json'), JSON.stringify(json, null, 1));
  console.log(`saved ${resolve(dir, 'mix-report.md')}`);
};
