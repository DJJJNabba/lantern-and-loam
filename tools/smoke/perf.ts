/**
 * Phone performance probe for a BUILT game (owner: fix-perf). Emulates a phone profile (viewport, DPR, touch, UA)
 * and slows it with CDP CPU throttling and network conditions.
 *
 *   npx tsx tools/smoke/perf.ts --dist dist [--part load,scenes] [--dev ip14,se] [--rates 1,4,6] [--net fast3g]
 *                               [--scenes kettlewick,farm,rain,depths] [--quality auto] [--json out.json] [--shots dir]
 *                               [--profile]  (CPU self-time by function per scene; best against a dev server --url)
 *                               [--repeat n] (median of n runs) [--gpu swiftshader] (software GL: a weak-GPU stand-in)
 *                               [--gputime] (per-pass GPU ms via renderer.gpuTiming; adds overhead) [--budget]
 *
 *   load    cold load (cache disabled): requests / bytes / JS bytes before the title is interactive (`__ready`),
 *           boot-screen, atlas and ready times; `--net fast3g` adds a Fast 3G run (562 ms RTT, 1.44 Mbit/s)
 *   scenes  frame interval percentiles (rAF) over 5 s at each throttle rate on the chosen quality, after a 4 s
 *           warm-up at that rate (auto quality decides within it); renderer stats + quality level
 * Exit 0 always unless the harness fails (2); `--budget` makes a missed budget exit 1 (see BUDGET below).
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { Browser, BrowserContext, CDPSession, Page } from 'playwright-core';
import { startHost } from '../../server/host.ts';
import { chromium } from 'playwright-core';
import { LAUNCH_FLAGS, launchBrowser, sleep } from './browser.ts';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const opt = (n: string): string | undefined => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : undefined; };
const flag = (n: string): boolean => argv.includes(`--${n}`);

interface Device { w: number; h: number; dpr: number; ua: string }
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
export const DEVICES: Record<string, Device> = {
  ip14: { w: 844, h: 390, dpr: 3, ua: IOS },
  se: { w: 667, h: 375, dpr: 2, ua: IOS },
  android: { w: 915, h: 412, dpr: 2.625, ua: 'Mozilla/5.0 (Linux; Android 14; Pixel 8 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36' },
};

/** Budgets guarded by `--budget` (iPhone 14 profile). */
export const BUDGET = { requests: 25, jsKbGz: 700, ready4xMs: 4000, ready3gMs: 15000, fps4x: 50 };

export const SCENES: Record<string, { params: string; cmd?: string }> = {
  kettlewick: { params: 'map=kettlewick&time=1945&freeze=1&weather=clear&season=autumn&seed=1&touch=1' },
  farm: { params: 'map=farm&spot=start&time=1200&freeze=1&weather=clear&seed=1&touch=1' },
  rain: { params: 'map=farm&spot=start&time=2200&freeze=1&weather=rain&seed=1&touch=1' },
  depths: { params: 'map=depths:5&freeze=1&seed=1&touch=1', cmd: 'monster stone_crab 10 awake' },
  title: { params: 'titletime=dusk&titlefreeze=1' },
};

function context(browser: Browser, d: Device): Promise<BrowserContext> {
  return browser.newContext({ viewport: { width: d.w, height: d.h }, deviceScaleFactor: d.dpr, isMobile: true, hasTouch: true, userAgent: d.ua });
}

const kind = (url: string, type?: string): string => /\.m?js(\?|$)/.test(url) || type === 'Script' ? 'js'
  : /\/atlas\//.test(url) ? 'atlas' : /\.css(\?|$)/.test(url) ? 'css' : /\.html(\?|$)|\/(\?|$)/.test(url) ? 'html' : 'other';

export interface LoadResult {
  device: string; rate: number; net: string; readyMs: number | null; bootScreenMs: number | null; atlasMs: number | null;
  atlas: string | null; requests: number; kB: number; jsRequests: number; jsKB: number; byKind: Record<string, { n: number; kB: number }>;
  after: { requests: number; kB: number }; files: string[]; marks?: string[]; error?: string;
}

/** Cold load to the interactive title (`window.__ready`). Requests/bytes are split at the ready moment. */
export async function coldLoad(browser: Browser, origin: string, dev: string, rate: number, net: string): Promise<LoadResult> {
  const c = await context(browser, DEVICES[dev]);
  const page = await c.newPage();
  const cdp = await c.newCDPSession(page);
  const reqs = new Map<string, { url: string; type?: string; t: number; bytes: number; done: boolean }>();
  let readyWall = Infinity;
  await cdp.send('Network.enable');
  cdp.on('Network.requestWillBeSent', (e: { requestId: string; request: { url: string }; type?: string; wallTime: number }) => {
    if (!e.request.url.startsWith('data:')) reqs.set(e.requestId, { url: e.request.url, type: e.type, t: e.wallTime * 1000, bytes: 0, done: false });
  });
  cdp.on('Network.loadingFinished', (e: { requestId: string; encodedDataLength: number }) => {
    const r = reqs.get(e.requestId); if (r) { r.bytes = e.encodedDataLength; r.done = true; }
  });
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  if (net === 'fast3g') await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 562.5, downloadThroughput: (1.6 * 1024 * 1024) / 8 * 0.9, uploadThroughput: (750 * 1024) / 8 * 0.9 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate });
  await page.addInitScript(`(() => { const t = {}; window.__pfLoad = t; const p = () => { const n = performance.now();
    if (!t.boot && window.__bootScreen) t.boot = n; if (!t.ready && window.__ready === true) t.ready = n;
    if (!t.atlas && window.__atlasSource) { t.atlas = n; t.src = window.__atlasSource; }
    if (!t.ready) setTimeout(p, 10); }; p(); })()`);
  const out: LoadResult = { device: dev, rate, net, readyMs: null, bootScreenMs: null, atlasMs: null, atlas: null, requests: 0, kB: 0, jsRequests: 0, jsKB: 0, byKind: {}, after: { requests: 0, kB: 0 }, files: [] };
  try {
    await page.goto(`${origin}/`, { waitUntil: 'commit' });
    await page.waitForFunction('window.__ready === true', undefined, { timeout: net === 'fast3g' ? 240000 : 120000, polling: 50 });
    const t = await page.evaluate(`({ ...window.__pfLoad, origin: performance.timeOrigin, marks: performance.getEntriesByType('mark').filter((m) => m.name.startsWith('boot:')).map((m) => m.name.slice(5) + ' ' + m.startTime.toFixed(1)) })`) as { boot?: number; ready?: number; atlas?: number; src?: string; origin: number; marks: string[] };
    // split at the exact moment boot set __ready (mark 'boot:ready'); the poller above can lag by ~10 ms
    const mr = t.marks.find((x) => x.startsWith('ready '));
    readyWall = t.origin + (mr ? Number(mr.slice(6)) : (t.ready ?? 0));
    out.marks = t.marks;
    out.readyMs = Math.round(t.ready ?? NaN); out.bootScreenMs = t.boot ? Math.round(t.boot) : null;
    out.atlasMs = t.atlas ? Math.round(t.atlas) : null; out.atlas = t.src ?? null;
    await sleep(net === 'fast3g' ? 3000 : 1500); // let late (post-title) loads finish so they are counted as "after"
  } catch (e) { out.error = (e as Error).message.split('\n')[0]; }
  for (const r of reqs.values()) {
    const before = r.t < readyWall;
    const kB = r.bytes / 1024;
    if (!before) { out.after.requests++; out.after.kB += kB; continue; }
    out.requests++; out.kB += kB; out.files.push(`${kB.toFixed(1)} ${r.url.replace(origin, '')}`);
    const k = kind(r.url, r.type);
    const b = out.byKind[k] ?? (out.byKind[k] = { n: 0, kB: 0 });
    b.n++; b.kB += kB;
    if (k === 'js') { out.jsRequests++; out.jsKB += kB; }
  }
  out.kB = Math.round(out.kB); out.jsKB = Math.round(out.jsKB); out.after.kB = Math.round(out.after.kB);
  for (const b of Object.values(out.byKind)) b.kB = Math.round(b.kB);
  await c.close();
  return out;
}

const SAMPLER = `(() => { if (window.__pfSample) return; window.__pfSample = (ms) => new Promise((res) => {
  const d = []; let last = performance.now(); const t0 = last; let cpu = 0, n = 0;
  const f = (now) => { d.push(now - last); last = now; try { const s = window.__game.renderer.stats; cpu += s.cpuMs || 0; n++; } catch {}
    if (now - t0 < ms) requestAnimationFrame(f); else { d.shift(); d.sort((a, b) => a - b); const q = (p) => d[Math.min(d.length - 1, Math.floor(p * d.length))];
      let st = {}; try { const s = window.__game.renderer.stats; st = { sprites: s.sprites, lights: s.lights, draws: s.drawCalls, q: s.qualityLevel, res: s.res, gpu: Object.fromEntries(Object.entries(s.gpu || {}).map(([k, v]) => [k, +v.toFixed(2)])) }; } catch {}
      res({ frames: d.length, fps: Math.round(1000 * d.length / ms), p50: +q(0.5).toFixed(1), p95: +q(0.95).toFixed(1), fps50: Math.round(1000 / q(0.5)), cpuMs: n ? +(cpu / n).toFixed(2) : null, ...st }); } };
  requestAnimationFrame(f); }); })()`;

export interface SceneResult { device: string; scene: string; rate: number; quality: string; fps50: number; p50: number; p95: number; fps: number; cpuMs: number | null; q?: number; sprites?: number; lights?: number; res?: unknown; gpu?: Record<string, number>; profile?: string[] }

export async function scene(page: Page, cdp: CDPSession, origin: string, dev: string, name: string, rate: number, quality: string, shots?: string, profile = false, gpuTime = false): Promise<SceneResult> {
  const s = SCENES[name];
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const qp = quality === 'auto' ? '' : `&quality=${quality}`;
  await page.goto(`${origin}/?${s.params}${qp}`);
  await page.waitForFunction('window.__ready === true', undefined, { timeout: 120000 });
  if (gpuTime) await page.evaluate('(() => { try { window.__game.renderer.gpuTiming = true; } catch {} })()');
  if (s.cmd) await page.evaluate(`(() => { try { window.__game.debug.run(${JSON.stringify(s.cmd)}); } catch (e) { console.log('cmd failed', e.message); } })()`);
  await sleep(1500);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate });
  await sleep(4000);
  let prof: string[] | undefined;
  if (profile) prof = await cpuProfile(cdp, 3000);
  await page.evaluate(SAMPLER);
  const r = await page.evaluate('window.__pfSample(5000)') as SceneResult;
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  if (shots) { mkdirSync(shots, { recursive: true }); await page.screenshot({ path: `${shots}/${dev}-${name}-x${rate}-${quality}.png` }).catch(() => {}); }
  return { ...r, device: dev, scene: name, rate, quality, profile: prof };
}

interface PNode { id: number; callFrame: { functionName: string; url: string; lineNumber: number } }
async function cpuProfile(cdp: CDPSession, ms: number): Promise<string[]> {
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
  await cdp.send('Profiler.start');
  await sleep(ms);
  const { profile } = await cdp.send('Profiler.stop') as unknown as { profile: { nodes: PNode[]; samples: number[]; timeDeltas: number[] } };
  const byId = new Map(profile.nodes.map((n) => [n.id, n]));
  const fn = new Map<string, number>();
  let total = 0;
  profile.samples.forEach((s, i) => {
    const n = byId.get(s)!; const us = profile.timeDeltas[i] ?? 0; total += us;
    const url = n.callFrame.url.replace(/^https?:\/\/[^/]+/, '').replace(/\?.*$/, '') || '(native)';
    const key = `${n.callFrame.functionName || '(anon)'} ${url}:${n.callFrame.lineNumber + 1}`;
    fn.set(key, (fn.get(key) ?? 0) + us);
  });
  return [...fn].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => `${(100 * v / total).toFixed(1).padStart(5)}% ${k}`);
}

/** `--repeat n` (default 1): run n times and keep the median run by `key` (the machine may be shared and noisy). */
async function repeat<T>(run: () => Promise<T>, key: (t: T) => number): Promise<T> {
  const n = Math.max(1, Number(opt('repeat') ?? 1));
  const all: T[] = [];
  for (let i = 0; i < n; i++) all.push(await run());
  all.sort((a, b) => key(a) - key(b));
  return all[Math.floor((all.length - 1) / 2)];
}

async function main(): Promise<number> {
  const parts = (opt('part') ?? 'load,scenes').split(',');
  const devs = (opt('dev') ?? 'ip14').split(',');
  const rates = (opt('rates') ?? '1,4').split(',').map(Number);
  const nets = (opt('net') ?? '').split(',').filter(Boolean);
  const sceneIds = (opt('scenes') ?? 'kettlewick,farm,rain,depths').split(',');
  const quality = opt('quality') ?? 'auto';
  const shots = opt('shots') ? resolve(opt('shots')!) : undefined;
  let origin = opt('url')?.replace(/\/$/, '') ?? '';
  let close: (() => Promise<void>) | undefined;
  if (!origin) {
    const dist = resolve(opt('dist') ?? 'dist');
    if (!existsSync(resolve(dist, 'index.html'))) { console.error(`perf: ${dist}/index.html not found`); return 2; }
    const h = await startHost({ dist, port: 0, host: '127.0.0.1' });
    origin = `http://127.0.0.1:${h.port}`; close = h.close;
  }
  // --gpu swiftshader: software GL, a stand-in for a weak phone GPU (fill-rate bound passes show up in frame time)
  const browser = opt('gpu') === 'swiftshader'
    ? await chromium.launch({ channel: 'msedge', headless: true, args: [...LAUNCH_FLAGS, '--use-angle=swiftshader'] }).catch(() => chromium.launch({ channel: 'chrome', headless: true, args: [...LAUNCH_FLAGS, '--use-angle=swiftshader'] }))
    : await launchBrowser();
  const loads: LoadResult[] = []; const scenes: SceneResult[] = [];
  try {
    for (const dev of devs) {
      if (parts.includes('load')) {
        for (const rate of rates) {
          const r = await repeat(() => coldLoad(browser, origin, dev, rate, 'local'), (x) => x.readyMs ?? 1e9); loads.push(r);
          console.log(`load ${dev} x${rate} local: ready ${r.readyMs} ms (boot screen ${r.bootScreenMs}, atlas ${r.atlasMs} ${r.atlas}) · ${r.requests} req ${r.kB} kB · JS ${r.jsRequests} req ${r.jsKB} kB · after title ${r.after.requests} req ${r.after.kB} kB${r.error ? ' ERROR ' + r.error : ''}
    marks: ${(r.marks ?? []).join(', ')}`);
        }
        for (const net of nets) {
          const r = await repeat(() => coldLoad(browser, origin, dev, rates.includes(4) ? 4 : rates[0], net), (x) => x.readyMs ?? 1e9); loads.push(r);
          console.log(`load ${dev} x${r.rate} ${net}: ready ${r.readyMs} ms (boot screen ${r.bootScreenMs}, atlas ${r.atlasMs}) · ${r.requests} req ${r.kB} kB · JS ${r.jsKB} kB${r.error ? ' ERROR ' + r.error : ''}`);
        }
      }
      if (parts.includes('scenes')) {
        const c = await context(browser, DEVICES[dev]);
        const page = await c.newPage();
        page.on('pageerror', (e) => console.log(`[${dev}] PAGEERR ${e.message}`));
        const cdp = await c.newCDPSession(page);
        for (const name of sceneIds) for (const rate of rates) {
          const r = await repeat(() => scene(page, cdp, origin, dev, name, rate, quality, shots, flag('profile'), flag('gputime')), (x) => x.p50);
          scenes.push(r);
          console.log(`scene ${dev} ${name} x${rate} ${quality}: p50 ${r.p50} ms (${r.fps50} fps) p95 ${r.p95} · cpu ${r.cpuMs} ms · q${r.q} · ${r.sprites} sprites ${r.lights} lights ${r.res ? JSON.stringify(r.res) : ''}${r.gpu && Object.keys(r.gpu).length ? ' gpu ' + JSON.stringify(r.gpu) : ''}`);
          if (r.profile) for (const l of r.profile) console.log('    ' + l);
        }
        await c.close();
      }
    }
  } finally {
    await browser.close().catch(() => {});
    await close?.().catch(() => {});
  }
  const json = opt('json');
  if (json) { const p = resolve(json); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, JSON.stringify({ origin, loads, scenes }, null, 1)); }
  if (flag('budget')) {
    const miss: string[] = [];
    for (const l of loads.filter((x) => x.device === 'ip14')) {
      if (l.requests > BUDGET.requests) miss.push(`requests ${l.requests} > ${BUDGET.requests}`);
      if (l.jsKB > BUDGET.jsKbGz) miss.push(`JS ${l.jsKB} kB > ${BUDGET.jsKbGz}`);
      if (l.net === 'local' && l.rate === 4 && (l.readyMs ?? 1e9) > BUDGET.ready4xMs) miss.push(`ready x4 ${l.readyMs} ms > ${BUDGET.ready4xMs}`);
      if (l.net === 'fast3g' && (l.readyMs ?? 1e9) > BUDGET.ready3gMs) miss.push(`ready fast3g ${l.readyMs} ms > ${BUDGET.ready3gMs}`);
    }
    for (const s of scenes.filter((x) => x.device === 'ip14' && x.rate === 4)) if (s.fps50 < BUDGET.fps4x) miss.push(`${s.scene} x4 ${s.fps50} fps < ${BUDGET.fps4x}`);
    console.log(miss.length ? `BUDGET MISSED: ${miss.join('; ')}` : 'budget ok');
    return miss.length ? 1 : 0;
  }
  return 0;
}

main().then((c) => process.exit(c)).catch((e) => { console.error(e); process.exit(2); });
