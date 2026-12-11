/**
 * Render every MusicDef (or a chosen few) to WAV for a human to hear, and print loudness stats.
 *
 *   MSYS_NO_PATHCONV=1 npm run shot -- --page /dev/audio/index.html --script dev/audio/music-wavs.ts --timeout 900000
 *   MUSIC_IDS="title,night" MUSIC_SECONDS=90 MUSIC_LAYERS="night:lanterns_lit;spring.day:rain" MUSIC_NOWAV=1 ...
 *
 * Writes .scratch/music/<id>.wav (with "+layer" in the name when layers are on) and .scratch/music/loudness.json.
 * Stingers (ids starting with "sting." or ending ".victory") render for 8 s; songs for MUSIC_SECONDS (default 40).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { ShotCtx } from '../../tools/shot';

export default async (ctx: ShotCtx): Promise<void> => {
  const dir = resolve('.scratch/music');
  mkdirSync(dir, { recursive: true });
  await ctx.page.goto(ctx.url('render=__none__'));
  await ctx.waitReady();
  let ids = (process.env.MUSIC_IDS ?? '').split(',').filter(Boolean);
  if (!ids.length) {
    await ctx.page.goto(ctx.url('selftest=1&seconds=1'));
    await ctx.waitReady();
    ids = (await ctx.page.evaluate("window.__audioReport.items.filter(i => i.kind === 'music').map(i => i.id)")) as string[];
  }
  const seconds = Number(process.env.MUSIC_SECONDS ?? 40);
  const layers = Object.fromEntries((process.env.MUSIC_LAYERS ?? '').split(';').filter(Boolean).map((s) => s.split(':') as [string, string]));
  const rows: Record<string, unknown>[] = [];
  for (const id of ids) {
    const short = id.startsWith('sting.') || id.endsWith('.victory');
    const extra = (layers[id] ? `&layers=${layers[id]}` : '') + `&kind=music&seconds=${short ? 8 : seconds}`;
    await ctx.page.goto(ctx.url(`render=${encodeURIComponent(id)}${extra}`));
    await ctx.waitReady();
    const r = (await ctx.page.evaluate('window.__audioRender')) as { wav?: string; error?: string; stats?: Record<string, number>; seconds?: number };
    if (!r?.wav) { console.log(`render ${id}: ${r?.error ?? 'failed'}`); continue; }
    const name = `${id}${layers[id] ? '+' + layers[id].replace(/,/g, '+') : ''}`;
    if (!process.env.MUSIC_NOWAV) writeFileSync(resolve(dir, `${name}.wav`), Buffer.from(r.wav, 'base64'));
    rows.push({ id: name, ...r.stats });
    const s = r.stats ?? {};
    console.log(`${name.padEnd(28)} ${String(r.seconds?.toFixed(0)).padStart(3)} s  peak ${String(s.peakDb).padStart(6)} dB  rms ${String(s.rmsDb).padStart(6)} dB  centroid ${s.centroid} Hz  clipped ${s.clipped}`);
  }
  writeFileSync(resolve(dir, 'loudness.json'), JSON.stringify(rows, null, 1));
};
