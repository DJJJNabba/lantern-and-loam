// Performance on slow phones: cold load (CPU throttle, optional Fast 3G), frame-time percentiles per scene, memory,
// auto quality fall-back + recovery, idle work on title/menus.
//   LOAD_URL=http://127.0.0.1:5893 (production build: vite preview of dist) and the shot --url (dev, for scenes/scenarios)
//   DEV=ip14,se RATES=1,4,6 npx tsx tools/shot.ts --url http://127.0.0.1:5420 --wait 0 --timeout 200000 --script tests/qa/mobile/perf.ts
//   PART=load|scenes|quality|idle|net (comma list; default all)
import { writeFileSync } from 'node:fs';
import type { CDPSession, Page } from 'playwright-core';
import type { ShotCtx } from '../../../tools/shot';
import { DEVICES, deviceContext, sleep } from './lib';

const SAMPLER = `(() => { if (window.__qmSample) return; window.__qmSample = (ms) => new Promise((res) => {
  const d = []; let last = performance.now(); const t0 = last; let cpu = 0, n = 0;
  const f = (now) => { d.push(now - last); last = now; try { const s = window.__game.renderer.stats; cpu += s.cpuMs || 0; n++; } catch {}
    if (now - t0 < ms) requestAnimationFrame(f); else { d.shift(); d.sort((a, b) => a - b); const q = (p) => d[Math.min(d.length - 1, Math.floor(p * d.length))];
      let st = {}; try { const s = window.__game.renderer.stats; st = { sprites: s.sprites, lights: s.lights, draws: s.drawCalls, q: s.qualityLevel }; } catch {}
      let mem = null; try { const m = window.__game.renderer.memory(); mem = Math.round(m.total / 1048576); } catch {}
      const heap = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null;
      res({ frames: d.length, fps: Math.round(1000 * d.length / ms), p50: +q(0.5).toFixed(1), p95: +q(0.95).toFixed(1), p99: +q(0.99).toFixed(1), max: +d[d.length - 1].toFixed(1), cpuMs: n ? +(cpu / n).toFixed(2) : null, heapMB: heap, gpuMB: mem, ...st }); } };
  requestAnimationFrame(f); }); })()`;

const SCENES: [string, string, string?][] = [
  ['title diorama', 'titletime=dusk&titlefreeze=1'],
  ['farm noon', 'map=farm&spot=start&time=1200&freeze=1&weather=clear&seed=1&touch=1'],
  ['kettlewick dusk', 'map=kettlewick&time=1945&freeze=1&weather=clear&season=autumn&seed=1&touch=1'],
  ['farm rainy night', 'map=farm&spot=start&time=2200&freeze=1&weather=rain&seed=1&touch=1'],
  ['depths + 10 monsters', 'scenario=depths-floor&floor=5&seed=1&touch=1', 'monster stone_crab 10 awake'],
  ['day summary', 'scenario=day-summary&seed=1&touch=1'],
  ['menu open (bag)', 'map=farm&spot=start&time=1200&freeze=1&seed=1&touch=1', 'menu bag'],
];

interface Out { [k: string]: unknown }
const results: Out[] = [];

export default async (ctx: ShotCtx): Promise<void> => {
  const parts = (process.env.PART ?? 'load,scenes,quality,idle').split(',');
  const rates = (process.env.RATES ?? '1,4,6').split(',').map(Number);
  const loadUrl = process.env.LOAD_URL ?? ctx.baseUrl;
  for (const id of (process.env.DEV ?? 'ip14,se').split(',')) {
    const d = DEVICES[id];
    if (parts.includes('load')) for (const rate of rates) {
      for (const net of parts.includes('net') ? [false, true] : [false]) {
        const c = await deviceContext(ctx.browser, d);
        const page = await c.newPage();
        const cdp = await c.newCDPSession(page);
        const r = await coldLoad(page, cdp, `${loadUrl}/`, rate, net);
        console.log(`[${id}] load x${rate}${net ? ' fast3g' : ''}: ${JSON.stringify(r)}`);
        results.push({ device: id, part: 'load', rate, net, ...r });
        await c.close();
      }
    }
    if (parts.includes('scenes') || parts.includes('quality') || parts.includes('idle')) {
      const c = await deviceContext(ctx.browser, d);
      const page = await c.newPage();
      page.on('pageerror', (e) => console.log(`[${id}] PAGEERR ${e.message}`));
      const cdp = await c.newCDPSession(page);
      if (parts.includes('scenes')) for (const rate of rates) for (const [name, params, cmd] of SCENES) {
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
        await page.goto(ctx.url(params));
        await page.waitForFunction(params.includes('scenario') ? 'window.__scenarioDone === true' : 'window.__ready === true', undefined, { timeout: 200000 });
        if (cmd) { await page.evaluate(`(()=>{ try { const g = window.__game; ${cmd.startsWith('menu') ? `g.systems.get('menu').open('${cmd.split(' ')[1]}')` : `g.debug.run(${JSON.stringify(cmd)})`}; } catch (e) { console.log('cmd failed', e.message); } })()`); }
        await page.evaluate(`(()=>{ try { const r = window.__game.renderer; r.setQualityMode && r.setQualityMode('high'); } catch {} })()`);
        await sleep(2500);
        await cdp.send('Emulation.setCPUThrottlingRate', { rate });
        await sleep(800);
        await page.evaluate(SAMPLER);
        const s = await page.evaluate('window.__qmSample(5000)') as Out;
        const foes = await page.evaluate(`(()=>{ try { const g = window.__game; return g.world.current.entities ? [...g.world.current.entities()].filter(e => e.kind === 'monster').length : null; } catch { return null; } })()`);
        console.log(`[${id}] x${rate} ${name}: ${JSON.stringify(s)}${foes !== null ? ' monsters=' + foes : ''}`);
        results.push({ device: id, part: 'scene', rate, scene: name, ...s, monsters: foes });
      }
      if (parts.includes('quality')) {
        // auto quality: kettlewick dusk at 6x for 14 s, then unthrottled for 16 s
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
        await page.goto(ctx.url('map=kettlewick&time=1945&freeze=1&weather=mist&season=autumn&seed=1&touch=1'));
        await page.waitForFunction('window.__ready === true', undefined, { timeout: 200000 });
        await page.evaluate(`(()=>{ try { window.__game.renderer.setQualityMode('auto'); } catch {} })()`);
        await sleep(2000);
        const trace: string[] = [];
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
        for (let i = 0; i < 14; i++) { await sleep(1000); trace.push(await page.evaluate(`(()=>{ const s = window.__game.renderer.stats; return 'L' + s.qualityLevel + '@' + Math.round(s.frameMs); })()`) as string); }
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
        for (let i = 0; i < 16; i++) { await sleep(1000); trace.push(await page.evaluate(`(()=>{ const s = window.__game.renderer.stats; return 'L' + s.qualityLevel + '@' + Math.round(s.frameMs); })()`) as string); }
        console.log(`[${id}] auto quality 6x→1x per second: ${trace.join(' ')}`);
        results.push({ device: id, part: 'quality', trace });
      }
      if (parts.includes('idle')) {
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
        for (const [name, params, cmd] of [['title idle', 'titletime=dusk&titlefreeze=1'], ['menu open idle', 'map=farm&spot=start&time=1200&freeze=1&seed=1&touch=1', 'menu bag'], ['farm idle (no input)', 'map=farm&spot=start&time=1200&freeze=1&seed=1&touch=1']] as const) {
          await page.goto(ctx.url(params));
          await page.waitForFunction('window.__ready === true', undefined, { timeout: 200000 });
          if (cmd) await page.evaluate(`window.__game.systems.get('menu').open('bag')`);
          await sleep(3000);
          await page.evaluate(SAMPLER);
          const s = await page.evaluate('window.__qmSample(4000)') as Out;
          // main-thread busy time while idle (Performance domain)
          await cdp.send('Performance.enable');
          const m0 = await cdp.send('Performance.getMetrics');
          await sleep(3000);
          const m1 = await cdp.send('Performance.getMetrics');
          const get = (m: { metrics: { name: string; value: number }[] }, k: string) => m.metrics.find((x) => x.name === k)?.value ?? 0;
          const busy = (get(m1, 'TaskDuration') - get(m0, 'TaskDuration')) / 3;
          console.log(`[${id}] ${name}: ${JSON.stringify(s)} main-thread busy ${(busy * 100).toFixed(0)}%`);
          results.push({ device: id, part: 'idle', scene: name, busyPct: Math.round(busy * 100), ...s });
        }
      }
      await c.close();
    }
  }
  writeFileSync(`.scratch/qa-mobile/perf-${process.env.TAG ?? 'run'}.json`, JSON.stringify(results, null, 1));
};

async function coldLoad(page: Page, cdp: CDPSession, url: string, rate: number, fast3g: boolean): Promise<Out> {
  let bytes = 0, requests = 0;
  await cdp.send('Network.enable');
  cdp.on('Network.loadingFinished', (e: { encodedDataLength: number }) => { bytes += e.encodedDataLength; requests++; });
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  if (fast3g) await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 562.5, downloadThroughput: (1.6 * 1024 * 1024) / 8 * 0.9, uploadThroughput: (750 * 1024) / 8 * 0.9 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate });
  await page.addInitScript(`(() => { const t = { }; window.__qmLoad = t; const p = () => { const n = performance.now();
    if (!t.boot && window.__bootScreen) t.boot = n; if (!t.ready && window.__ready === true) t.ready = n;
    if (!t.atlas && window.__atlasSource) { t.atlas = n; t.src = window.__atlasSource; }
    if (!t.ready) setTimeout(p, 10); }; p(); })()`);
  const t0 = Date.now();
  await page.goto(url, { waitUntil: 'commit' });
  try { await page.waitForFunction('window.__ready === true', undefined, { timeout: fast3g ? 300000 : 120000, polling: 50 }); } catch { return { error: 'never ready', wallMs: Date.now() - t0, bytes, requests }; }
  const t = await page.evaluate(`(()=>{ const n = performance.getEntriesByType('navigation')[0]; const p = performance.getEntriesByType('paint').find(e => e.name === 'first-contentful-paint');
    const m = performance.getEntriesByType('measure').filter(e => e.name.startsWith('sprites:')).map(e => e.name + '=' + Math.round(e.duration));
    return { ...window.__qmLoad, fcp: p ? Math.round(p.startTime) : null, dcl: n ? Math.round(n.domContentLoadedEventEnd) : null, measures: m }; })()`) as Out;
  await sleep(300);
  return { bootMs: Math.round(Number(t.boot ?? NaN)), fcpMs: t.fcp, atlasMs: Math.round(Number(t.atlas ?? NaN)), atlasSrc: t.src, readyMs: Math.round(Number(t.ready)), measures: t.measures, kB: Math.round(bytes / 1024), requests };
}
