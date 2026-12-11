/**
 * Mix pass report: loudness table for every sfx + ambience bed, a 12-sound stress render, and audition WAVs +
 * waveform/spectrogram PNGs for a human.
 *
 *   MSYS_NO_PATHCONV=1 npm run shot -- --page dev/audio/index.html --script dev/audio/mix-report.ts --size 1100x620 --timeout 300000
 *   MIX=table        only the table + stress (fast)        MIX=wavs   only audition WAVs/PNGs
 *   MIX_IDS=a,b      audition only these ids               MIX_OUT=.scratch/sfx (default)
 *
 * Writes <out>/loudness.md (+ report.json), <out>/stress*.wav, <out>/wav/<id>.wav, <out>/png/<id>.png.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { ShotCtx } from '../../tools/shot';

/** 40 representative sounds (one or two per domain) for the human audition. */
export const AUDITION = [
  'ui.click', 'ui.pick', 'ui.drop', 'ui.error', 'coin.large', 'shop.buy', 'item.get.rare', 'quest.start', 'mail.arrive', 'level.up',
  'voice.child', 'voice.gruff', 'voice.mysterious',
  'step.grass', 'step.snow', 'step.bridge', 'tool.hoe', 'tool.water', 'tool.axe', 'tree.fall', 'tool.pick', 'tool.pick.ore', 'harvest.pop.5',
  'door.slide', 'lantern.ignite', 'forge.hammer', 'kettle.boil', 'machine.done.clay', 'bell.shrine', 'chimes.tobin',
  'animal.hen', 'animal.cow', 'animal.goat', 'bird.owl',
  'fish.bite', 'fish.catch.legendary',
  'weapon.blade', 'hit.shell', 'monster.ember.windup', 'boss.intro',
  'rite.relight', 'warden.moon', 'festival.clap',
];

interface Item {
  kind: string; id: string; duration?: number; peakDb?: number; rmsDb?: number; centroid?: number; clipped?: number;
  hf?: number; dc?: number; startJump?: number; abrupt?: number; tags?: string[]; problems: string[];
}

/** README mixing targets by class: [peak lo, peak hi, rms lo, rms hi] in dBFS. */
const TARGET: Record<string, [number, number, number, number]> = {
  ui: [-22, -10, -40, -24], step: [-26, -14, -44, -30], tool: [-12, -4, -34, -20], stinger: [-15, -6, -30, -18],
  world: [-18, -5, -38, -20], voice: [-26, -12, -40, -26], amb: [-30, -6, -46, -24],
};
function cls(i: Item): string {
  if (i.kind === 'ambience') return 'amb';
  const t = i.tags ?? [];
  const p = i.id.split('.')[0];
  if (t.includes('step') || p === 'step') return 'step';
  if (t.includes('voice') || p === 'voice') return 'voice';
  if (t.includes('stinger')) return 'stinger';
  if (t.includes('ui') || p === 'ui') return 'ui';
  if (t.includes('tool') || t.includes('combat')) return 'tool';
  return 'world';
}

export default async (ctx: ShotCtx): Promise<void> => {
  const out = resolve(process.env.MIX_OUT ?? '.scratch/sfx');
  const mode = process.env.MIX ?? 'all';
  mkdirSync(resolve(out, 'wav'), { recursive: true });
  mkdirSync(resolve(out, 'png'), { recursive: true });

  if (mode !== 'wavs') {
    await ctx.page.goto(ctx.url('selftest=1&kinds=sfx,ambience'));
    await ctx.waitReady();
    const rep = (await ctx.page.evaluate('window.__audioReport')) as { ok: boolean; counts: Record<string, number>; failed: string[]; validation: string[]; items: Item[] };
    writeFileSync(resolve(out, 'report.json'), JSON.stringify(rep, null, 1));
    const rows: string[] = [];
    let flagged = 0;
    for (const i of rep.items.filter((x) => x.kind !== 'music')) {
      const c = cls(i);
      const [plo, phi, rlo, rhi] = TARGET[c];
      const flags: string[] = [...i.problems];
      const pk = i.peakDb ?? -999, rm = i.rmsDb ?? -999;
      if (pk > phi + 1) flags.push('hot');
      if (pk < plo - 3) flags.push('quiet');
      if (rm > rhi + 2) flags.push('dense');
      if (rm < rlo - 4) flags.push('thin');
      if ((i.hf ?? 0) > 0.12) flags.push(`hf ${Math.round((i.hf ?? 0) * 100)}%`);
      if ((i.startJump ?? 0) > 0.8 && c !== 'amb') flags.push('hard start');
      if (flags.length) flagged++;
      rows.push(`| ${i.kind === 'ambience' ? 'amb' : 'sfx'} | ${i.id} | ${c} | ${i.duration ?? ''} | ${i.peakDb ?? ''} | ${i.rmsDb ?? ''} | ${i.centroid ?? ''} | ${Math.round((i.hf ?? 0) * 1000) / 10} | ${i.startJump ?? ''} | ${i.dc ?? ''} | ${flags.join(', ')} |`);
    }
    // stress renders: 12 common sounds 20 ms apart, and a dense burst 5 ms apart
    const stress: string[] = [];
    for (const [name, q] of [['stress12', 'stress=1&n=12&gap=0.02'], ['stress12_tight', 'stress=1&n=12&gap=0.005'], ['stress12_limited', 'stress=1&n=12&gap=0.005&limiter=1']] as const) {
      await ctx.page.goto(ctx.url(q));
      await ctx.waitReady();
      const r = (await ctx.page.evaluate('window.__audioStress')) as { ids: string[]; stats: { peakDb: number; rmsDb: number; clipped: number }; wav: string };
      writeFileSync(resolve(out, `${name}.wav`), Buffer.from(r.wav, 'base64'));
      await ctx.shot(resolve(out, 'png', `${name}.png`));
      stress.push(`- \`${name}\` (${q}): peak ${r.stats.peakDb} dBFS, RMS ${r.stats.rmsDb} dBFS, clipped samples ${r.stats.clipped} — ${r.ids.join(', ')}`);
    }
    const md = [
      '# Loudness table (offline render, volume 1, no limiter)',
      '',
      `Self-test ok: ${rep.ok} · counts ${JSON.stringify(rep.counts)} · ${flagged} rows flagged · failed: ${rep.failed.length} · validation: ${rep.validation.length}`,
      '',
      'Targets (peak / RMS dBFS): ' + Object.entries(TARGET).map(([k, v]) => `${k} ${v[0]}..${v[1]} / ${v[2]}..${v[3]}`).join(' · '),
      'hf = % of energy above 6 kHz · start = peak in first 1.5 ms / overall peak · dc = mean offset',
      '',
      '## Stress',
      ...stress,
      '',
      '| kind | id | class | dur s | peak dB | RMS dB | centroid Hz | hf % | start | dc | flags |',
      '|---|---|---|---|---|---|---|---|---|---|---|',
      ...rows,
      '',
    ].join('\n');
    writeFileSync(resolve(out, 'loudness.md'), md);
    console.log(`loudness table: ${resolve(out, 'loudness.md')} (${rows.length} rows, ${flagged} flagged)`);
    for (const s of stress) console.log(s);
  }

  if (mode !== 'table') {
    const ids = (process.env.MIX_IDS ?? '').split(',').filter(Boolean);
    const list = ids.length ? ids : AUDITION;
    // plus every ambience bed (rendered 10 s)
    await ctx.page.goto(ctx.url('list=1'));
    await ctx.waitReady();
    const beds = ids.length ? [] : ((await ctx.page.evaluate('window.__ambienceIds')) as string[] | undefined) ?? [];
    for (const [id, kind] of [...list.map((i) => [i, 'sfx']), ...beds.map((i) => [i, 'ambience'])]) {
      await ctx.page.goto(ctx.url(`render=${encodeURIComponent(id)}&kind=${kind}`));
      await ctx.waitReady();
      const r = (await ctx.page.evaluate('window.__audioRender')) as { wav?: string; error?: string; stats?: unknown; kind?: string };
      if (!r?.wav) { console.log(`render ${id}: ${r?.error ?? 'failed'}`); continue; }
      const name = r.kind === 'ambience' ? `amb.${id}` : id;
      writeFileSync(resolve(out, 'wav', `${name}.wav`), Buffer.from(r.wav, 'base64'));
      await ctx.shot(resolve(out, 'png', `${name}.png`));
      console.log(`saved ${name} ${JSON.stringify(r.stats)}`);
    }
  }
};
