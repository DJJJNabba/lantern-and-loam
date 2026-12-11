/**
 * Save rendered audio as WAV files for a human to listen to, plus the self-test report.
 *
 *   MSYS_NO_PATHCONV=1 npm run shot -- --page /dev/audio/index.html --script dev/audio/save-wavs.ts
 *   AUDIO_IDS="tool.axe,night" ... (optional: only these ids)   AUDIO_LAYERS="night:lanterns_lit" (optional)
 *
 * Writes .scratch/audio/<id>.wav and .scratch/audio/report.json.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { ShotCtx } from '../../tools/shot';

const DEFAULT_IDS = [
  'spring.day', 'night', 'title',
  'ui.click', 'ui.coin', 'tool.hoe', 'tool.axe', 'tool.axe.final', 'tool.pick', 'tool.water', 'harvest.pop.4', 'level.up', 'quest.done',
  'chime.gust', 'weather.thunder', 'birds', 'fire',
];

export default async (ctx: ShotCtx): Promise<void> => {
  const dir = resolve('.scratch/audio');
  mkdirSync(dir, { recursive: true });
  const ids = (process.env.AUDIO_IDS ?? '').split(',').filter(Boolean);
  const layers = Object.fromEntries((process.env.AUDIO_LAYERS ?? '').split(';').filter(Boolean).map((s) => s.split(':') as [string, string]));
  for (const id of ids.length ? ids : DEFAULT_IDS) {
    const extra = layers[id] ? `&layers=${layers[id]}` : '';
    await ctx.page.goto(ctx.url(`render=${encodeURIComponent(id)}${extra}`));
    await ctx.waitReady();
    const r = (await ctx.page.evaluate('window.__audioRender')) as { wav?: string; error?: string; stats?: unknown; seconds?: number };
    if (!r?.wav) { console.log(`render ${id}: ${r?.error ?? 'failed'}`); continue; }
    const file = resolve(dir, `${id}${layers[id] ? '+' + layers[id].replace(/,/g, '+') : ''}.wav`);
    writeFileSync(file, Buffer.from(r.wav, 'base64'));
    console.log(`saved ${file} (${r.seconds?.toFixed(1)} s) ${JSON.stringify(r.stats)}`);
    await ctx.shot(resolve(dir, `wave-${id}.png`));
  }
  if (!ids.length) {
    await ctx.page.goto(ctx.url('selftest=1'));
    await ctx.waitReady();
    const rep = await ctx.page.evaluate('window.__audioReport');
    writeFileSync(resolve(dir, 'report.json'), JSON.stringify(rep, null, 1));
    console.log(`saved ${resolve(dir, 'report.json')}`);
  }
};
