/**
 * Mix in context (live): plays real scenes in the browser game with the soundscape audio tap on and reports which
 * ids fire and how often (per-id rate table, spam check, music direction timeline).
 *
 *   MSYS_NO_PATHCONV=1 npm run shot -- --script dev/audio/wiring-play.ts --timeout 1500000
 *   PLAY=depths | week | all (default all)
 * Parts: `depths` = Hollow Stair descent (floors 1, 11 and a boss floor, monsters awake, godmode);
 *        `week`   = the first-week playthrough (tests/integration/playthrough.shot.ts) with the tap polled alongside.
 * -> .scratch/audio-wiring/play-<part>.md / .json
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { ShotCtx } from '../../tools/shot';

interface Ev { t: number; kind: string; id: string; vol?: number; pos?: boolean }

function report(part: string, evs: Ev[], extra: string[] = []): void {
  const dir = resolve('.scratch/audio-wiring');
  mkdirSync(dir, { recursive: true });
  const sfx = evs.filter((e) => e.kind === 'sfx');
  const span = Math.max(1, (evs.at(-1)?.t ?? 0) - (evs[0]?.t ?? 0));
  const by = new Map<string, number[]>();
  for (const e of sfx) (by.get(e.id) ?? by.set(e.id, []).get(e.id)!).push(e.t);
  const rows = [...by].map(([id, ts]) => {
    let minGap = Infinity, burst = 0;
    for (let i = 1; i < ts.length; i++) minGap = Math.min(minGap, ts[i] - ts[i - 1]);
    for (let i = 0, j = 0; i < ts.length; i++) { while (ts[i] - ts[j] > 1) j++; burst = Math.max(burst, i - j + 1); }
    return { id, n: ts.length, perMin: +(ts.length / span * 60).toFixed(1), minGap: Number.isFinite(minGap) ? +minGap.toFixed(3) : null, maxPerSec: burst };
  }).sort((a, b) => b.n - a.n);
  const spam = rows.filter((r) => r.maxPerSec > 10 && !/^(step\.|ui\.coin|day\.tick|fish\.reel|ui\.(drag|hover|scroll|slider|type)|voice\.)/.test(r.id));
  const music = evs.filter((e) => e.kind !== 'sfx').map((e) => `${e.t.toFixed(1)}s ${e.kind} ${e.id}`);
  const md = [
    `# Audio tap: ${part}`, '',
    `${evs.length} calls over ${span.toFixed(0)} s game-clock time; ${by.size} distinct sfx ids.`, '',
    ...extra, '',
    `Spam (more than 10/s of one id, excluding steps/ticks/blips): ${spam.length ? spam.map((r) => `${r.id} (${r.maxPerSec}/s)`).join(', ') : 'none'}`, '',
    '| id | n | per min | min gap s | max in 1 s |', '|---|---|---|---|---|',
    ...rows.map((r) => `| ${r.id} | ${r.n} | ${r.perMin} | ${r.minGap ?? '-'} | ${r.maxPerSec} |`), '',
    '## Music / stingers / ambience calls', '', ...music.slice(0, 200).map((s) => `- ${s}`), '',
  ].join('\n');
  writeFileSync(resolve(dir, `play-${part}.md`), md);
  writeFileSync(resolve(dir, `play-${part}.json`), JSON.stringify({ rows, music, spam }, null, 1));
  console.log(`saved play-${part}.md: ${by.size} ids, ${sfx.length} sfx calls; spam: ${spam.map((r) => r.id).join(', ') || 'none'}`);
}

/** Poll the in-page tap and accumulate events across reloads. */
function poller(ctx: ShotCtx) {
  const all: Ev[] = [];
  let seen = 0, offset = 0, lastT = 0, stop = false;
  const tick = async () => {
    try {
      const r = (await ctx.page.evaluate(`(()=>{const g=window.__game;if(!g||!g.systems||!g.systems.has('soundscape'))return null;const s=g.systems.get('soundscape');if(!s.tapper)s.tap(true);return s.tapper.events.length;})()`)) as number | null;
      if (r === null) return;
      if (r < seen) { seen = 0; offset = lastT; } // new page / new tap
      if (r > seen) {
        const evs = (await ctx.page.evaluate(`window.__game.systems.get('soundscape').tapper.events.slice(${seen})`)) as Ev[];
        for (const e of evs) { all.push({ ...e, t: e.t + offset }); lastT = e.t + offset; }
        seen = r;
      }
    } catch { /* page navigating */ }
  };
  const loop = (async () => { while (!stop) { await tick(); await new Promise((r) => setTimeout(r, 1000)); } })();
  return { all, async end() { stop = true; await loop; await tick(); return all; } };
}

async function depths(ctx: ShotCtx): Promise<void> {
  const p = ctx.page;
  await p.goto(ctx.url('map=hollow_stair&seed=3&time=1000&audiotap=1'));
  await ctx.waitReady();
  await p.mouse.click(5, 5);
  const poll = poller(ctx);
  const ev = (js: string) => p.evaluate(js);
  const cmd = (c: string) => ev(`window.__game.debug.run(${JSON.stringify(c)})`).catch((e) => console.log('cmd failed', c, String(e).slice(0, 120)));
  const wait = (s: number) => ctx.sleep(s * 1000);
  const notes: string[] = [];
  const music = async (label: string) => { const m = await ev(`(()=>{const a=window.__game&&window.__game.audio;return a?{music:a.currentMusic,stack:a.musicStack,resting:a.resting}:'(no audio: page reloading?)'})()`).catch((e) => String(e).slice(0, 80)); notes.push(`- ${label}: ${JSON.stringify(m)}`); };
  await wait(6); await music('hollow_stair 10:00');
  await cmd('godmode on');
  await cmd('depths 1'); await wait(8); await music('floor 1');
  await cmd('monster mossling 2 awake'); await cmd('monster drip_bat 1 awake'); await wait(18);
  await cmd('depths 12'); await wait(8); await music('floor 12');
  await cmd('monster drip_eft 3 awake'); await wait(18);
  await cmd('killall'); await wait(4);
  await cmd('depths 10'); await wait(6); await music('floor 10 (boss floor)');
  await cmd('boss brine_crock fresh'); await wait(16); await music('boss fight');
  await cmd('killall'); await wait(10); await music('after the boss');
  await cmd('depths 44'); await wait(10); await music('floor 44');
  const evs = await poll.end();
  report('depths', evs, ['Music direction snapshots:', ...notes]);
  await ctx.shot(resolve('.scratch/audio-wiring/play-depths.png'));
}

async function week(ctx: ShotCtx): Promise<void> {
  const poll = poller(ctx);
  const mod = (await import('../../tests/integration/playthrough.shot')) as { default: (c: ShotCtx) => Promise<void> };
  try { await mod.default(ctx); } catch (e) { console.log('playthrough stopped:', String(e).slice(0, 300)); }
  const evs = await poll.end();
  report('week', evs);
}

export default async (ctx: ShotCtx): Promise<void> => {
  const part = process.env.PLAY ?? 'all';
  if (part === 'all' || part === 'depths') await depths(ctx);
  if (part === 'all' || part === 'week') await week(ctx);
};
