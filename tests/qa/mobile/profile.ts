// Main-thread CPU profile of one scene (self time by function, and by module), to name the hot spots.
//   SCENE="map=kettlewick&time=1945&freeze=1&season=autumn&touch=1" npx tsx tools/shot.ts --url http://127.0.0.1:5420 --wait 0 --timeout 200000 --script tests/qa/mobile/profile.ts
import type { ShotCtx } from '../../../tools/shot';
import { DEVICES, deviceContext, sleep } from './lib';

interface Node { id: number; callFrame: { functionName: string; url: string; lineNumber: number }; hitCount?: number; children?: number[] }

export default async (ctx: ShotCtx): Promise<void> => {
  const c = await deviceContext(ctx.browser, DEVICES[process.env.DEV ?? 'ip14']);
  const page = await c.newPage();
  const cdp = await c.newCDPSession(page);
  const scene = process.env.SCENE ?? 'map=kettlewick&time=1945&freeze=1&season=autumn&weather=clear&seed=1&touch=1';
  await page.goto(ctx.url(scene));
  await page.waitForFunction(scene.includes('scenario') ? 'window.__scenarioDone === true' : 'window.__ready === true', undefined, { timeout: 200000 });
  if (process.env.CMD) await page.evaluate(`window.__game.debug.run(${JSON.stringify(process.env.CMD)})`);
  await sleep(2500);
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
  await cdp.send('Profiler.start');
  await sleep(Number(process.env.MS ?? 4000));
  const { profile } = await cdp.send('Profiler.stop') as unknown as { profile: { nodes: Node[]; samples: number[]; timeDeltas: number[] } };
  const byId = new Map(profile.nodes.map((n) => [n.id, n]));
  const self = new Map<number, number>();
  profile.samples.forEach((s, i) => self.set(s, (self.get(s) ?? 0) + (profile.timeDeltas[i] ?? 0)));
  const total = [...self.values()].reduce((a, b) => a + b, 0);
  const fn = new Map<string, number>(), mod = new Map<string, number>();
  for (const [id, us] of self) {
    const n = byId.get(id)!;
    const url = n.callFrame.url.replace(/^https?:\/\/[^/]+/, '').replace(/\?.*$/, '') || '(native)';
    const key = `${n.callFrame.functionName || '(anon)'} ${url}:${n.callFrame.lineNumber + 1}`;
    fn.set(key, (fn.get(key) ?? 0) + us);
    const m = url.split('/').slice(0, 4).join('/');
    mod.set(m, (mod.get(m) ?? 0) + us);
  }
  const pct = (v: number) => `${(100 * v / total).toFixed(1)}%`;
  console.log(`profile ${scene}: ${(total / 1000).toFixed(0)} ms sampled`);
  console.log('by area:'); [...mod].sort((a, b) => b[1] - a[1]).slice(0, 14).forEach(([k, v]) => console.log(`  ${pct(v).padStart(6)} ${k}`));
  console.log('by function (self):'); [...fn].sort((a, b) => b[1] - a[1]).slice(0, 28).forEach(([k, v]) => console.log(`  ${pct(v).padStart(6)} ${k}`));
  await c.close();
};
