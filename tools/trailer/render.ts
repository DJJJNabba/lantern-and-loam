/**
 * Trailer render driver.
 *
 *   npx tsx tools/trailer/render.ts --shot <id>[,<id>...]            preview takes  -> <work>/preview/<id>/take.mp4 + sheet.png + cues.json
 *   npx tsx tools/trailer/render.ts --shot <id> --stills 0,90,180    full-res PNG stills of those frames -> <work>/preview/<id>/f<nnnn>.png
 *   npx tsx tools/trailer/render.ts --final --shot <id>[,...]        film the edit's cuts of those shots (titles + transitions), lossless
 *   npx tsx tools/trailer/render.ts --final --all                    film every cut of the edit                -> <work>/cuts/<nn>_<shot>.mkv
 *
 * Options: --frames <n> (override length), --jobs <n> (parallel pages, default 2), --work <dir> (default: $TRAILER_DIR, else .trailer/ in the repo)
 *
 * Each take: private Vite server (no HMR) -> headless browser at 1920x1080 @2x (the game renders 3840x2160) with a
 * virtual clock -> tools/trailer/runtime.ts films 1/60 s per frame -> raw RGBA frames over a local WebSocket -> ffmpeg.
 */
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser, type BrowserContext } from 'playwright-core';
import { createServer, type ViteDevServer } from 'vite';
import { WebSocketServer, type WebSocket } from 'ws';
import { writePng } from '../png.ts';
import { CUTS, TOTAL_FRAMES, type Cut } from './timeline.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const W = 1920, H = 1080, FPS = 60;

function args(): Record<string, string | true> {
  const out: Record<string, string | true> = {};
  const a = process.argv.slice(2);
  for (let i = 0; i < a.length; i++) {
    if (!a[i].startsWith('--')) continue;
    const k = a[i].slice(2), v = a[i + 1];
    if (v === undefined || v.startsWith('--')) out[k] = true; else { out[k] = v; i++; }
  }
  return out;
}

interface Job { key: string; shot: string; frames: number; g0: number; cut?: Cut; mode: 'preview' | 'final' | 'stills'; stills?: number[]; dir: string; file: string }

function shotInfo(id: string): { params: string; seconds: number } {
  const file = join(HERE, 'shots', `${id}.ts`);
  if (!existsSync(file)) throw new Error(`no shot module ${file}`);
  const src = readFileSync(file, 'utf8');
  const p = src.match(/params:\s*(['"`])((?:\\.|(?!\1).)*)\1/);
  const s = src.match(/seconds:\s*([0-9.]+)/);
  if (!p) throw new Error(`${id}: \`params: '...'\` must be a plain string literal`);
  return { params: p[2], seconds: s ? Number(s[1]) : 2.4 };
}

async function main(): Promise<void> {
  const a = args();
  const work = resolve(String(a.work ?? process.env.TRAILER_DIR ?? '.trailer'));
  mkdirSync(join(work, 'tmp'), { recursive: true });
  process.env.TEMP = process.env.TMP = join(work, 'tmp'); // C: is full: keep browser profiles and temp files on the work disk
  const final = !!a.final;
  const ids = typeof a.shot === 'string' ? a.shot.split(',').map((s) => s.trim()).filter(Boolean) : [];
  const stills = typeof a.stills === 'string' ? a.stills.split(',').map(Number) : undefined;

  // ---- build the job list
  const jobs: Job[] = [];
  if (final) {
    let at = 0;
    for (const c of CUTS) { if (c.at !== at) throw new Error(`edit is not contiguous at ${c.shot}: starts ${c.at}, expected ${at}`); at += c.frames; }
    if (at !== TOTAL_FRAMES) throw new Error(`edit is ${at} frames, expected ${TOTAL_FRAMES}`);
    CUTS.forEach((c, n) => {
      if (!a.all && !ids.includes(c.shot)) return;
      const dir = join(work, 'cuts');
      jobs.push({ key: `${String(n).padStart(2, '0')}_${c.shot}`, shot: c.shot, frames: c.frames, g0: c.at, cut: c, mode: 'final', dir, file: join(dir, `${String(n).padStart(2, '0')}_${c.shot}.mkv`) });
    });
  } else {
    for (const id of ids) {
      const info = shotInfo(id);
      const frames = typeof a.frames === 'string' ? Number(a.frames) : Math.round(info.seconds * FPS);
      const dir = join(work, 'preview', id);
      jobs.push({ key: id, shot: id, frames, g0: -1, mode: stills ? 'stills' : 'preview', stills, dir, file: join(dir, 'take.mp4') });
    }
  }
  if (!jobs.length) { console.error('nothing to render: pass --shot <id> (or --final --all)'); process.exit(1); }

  // ---- servers
  const port = 21000 + Math.floor(Math.random() * 20000);
  const vite: ViteDevServer = await createServer({ root: ROOT, logLevel: 'error', clearScreen: false, server: { port, strictPort: false, host: '127.0.0.1', hmr: false, watch: null } });
  await vite.listen();
  const addr = vite.httpServer?.address();
  const base = `http://127.0.0.1:${typeof addr === 'object' && addr ? addr.port : port}`;
  const wss = new WebSocketServer({ port: 0, host: '127.0.0.1', maxPayload: W * H * 4 + 1024 });
  await new Promise<void>((r) => wss.once('listening', () => r()));
  const wsPort = (wss.address() as { port: number }).port;
  const handlers = new Map<string, (ws: WebSocket) => void>();
  wss.on('connection', (ws, req) => { const k = new URL(req.url ?? '/', 'ws://x').searchParams.get('job') ?? ''; handlers.get(k)?.(ws); });

  let browser: Browser | undefined;
  for (const channel of ['msedge', 'chrome'] as const) {
    try {
      browser = await chromium.launch({ channel, headless: true, args: ['--ignore-gpu-blocklist', '--enable-webgl', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--force-color-profile=srgb'] });
      break;
    } catch { /* try the next channel */ }
  }
  if (!browser) throw new Error('could not launch Edge or Chrome');
  const context: BrowserContext = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
  await context.addInitScript({ path: join(HERE, 'vclock.js') });

  let failed = 0;
  const runJob = async (job: Job): Promise<void> => {
    const t0 = Date.now();
    mkdirSync(job.dir, { recursive: true });
    const info = shotInfo(job.shot);
    let ff: ChildProcess | null = null;
    if (job.mode === 'preview') ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-vf', 'scale=960:540:flags=lanczos', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', job.file], { stdio: ['pipe', 'inherit', 'inherit'] });
    if (job.mode === 'final') ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-c:v', 'libx264rgb', '-preset', 'ultrafast', '-qp', '0', job.file], { stdio: ['pipe', 'inherit', 'inherit'] });
    const ffDone = ff ? new Promise<number>((r) => ff!.on('exit', (c) => r(c ?? 1))) : Promise.resolve(0);

    let doneMsg: Record<string, unknown> | null = null;
    let got = 0;
    const transport = new Promise<void>((res, rej) => {
      const timer = setTimeout(() => rej(new Error('page never connected to the frame server')), 180000);
      handlers.set(job.key, (ws) => {
        clearTimeout(timer);
        let idx = 0;
        ws.on('message', (data, isBinary) => {
          if (!isBinary) {
            const m = JSON.parse(String(data)) as Record<string, unknown>;
            if (m.type === 'frame') idx = Number(m.i);
            else if (m.type === 'done') doneMsg = m;
            return;
          }
          const buf = data as Buffer;
          got++;
          if (job.mode === 'stills') { writePng(join(job.dir, `f${String(idx).padStart(4, '0')}.png`), W, H, new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength)); ws.send('k'); }
          else ff!.stdin!.write(buf, () => ws.send('k'));
        });
        ws.on('close', () => res());
        ws.on('error', rej);
      });
    });

    const page = await context.newPage();
    const errs: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error' && errs.length < 12) errs.push(m.text().slice(0, 300)); });
    page.on('pageerror', (e) => { if (errs.length < 12) errs.push('exception: ' + e.message.slice(0, 300)); });
    try {
      await page.goto(`${base}/index.html?${info.params}${info.params ? '&' : ''}quality=high`);
      await page.waitForFunction(() => {
        const w = window as unknown as { __ready?: boolean; __game?: { player?: unknown; world?: { current?: unknown } }; __scenarioDone?: boolean; __scenarioError?: string };
        if (!w.__ready || !w.__game) return false;
        if (/[?&]ready=boot/.test(location.search)) return true;   // title-screen shots: no session
        let ok = false;
        try { ok = !!w.__game.player && !!w.__game.world?.current; } catch { ok = false; }
        if (!ok) return false;
        return !/[?&]scenario=/.test(location.search) || !!w.__scenarioDone || !!w.__scenarioError;
      }, undefined, { timeout: 120000 });
      await page.evaluate((m) => import(/* @vite-ignore */ m), '/tools/trailer/runtime.ts');
      const run = page.evaluate((o) => (window as unknown as { __trailer: { run(o: unknown): Promise<unknown> } }).__trailer.run(o),
        { shot: job.shot, frames: job.frames, g0: job.g0, cut: job.cut, ws: `ws://127.0.0.1:${wsPort}/?job=${encodeURIComponent(job.key)}`, stills: job.stills });
      await Promise.all([run, transport]);
    } catch (e) {
      failed++;
      console.error(`[${job.key}] FAILED: ${(e as Error).message.split('\n')[0]}`);
    } finally {
      handlers.delete(job.key);
      await page.close().catch(() => undefined);
      ff?.stdin?.end();
      await ffDone;
    }
    const d = doneMsg as { cues?: unknown[]; marks?: unknown[]; ms?: number; errors?: number; ambience?: unknown } | null;
    writeFileSync(join(job.dir, job.mode === 'final' ? `${job.key}.json` : 'cues.json'), JSON.stringify({ shot: job.shot, frames: job.frames, g0: job.g0, ambience: d?.ambience ?? null, cues: d?.cues ?? [], marks: d?.marks ?? [] }));
    if (job.mode === 'preview' && got > 0) {
      const every = Math.max(1, Math.ceil(job.frames / 12));
      spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', job.file, '-vf', `select='not(mod(n\\,${every}))',scale=480:270,tile=4x3`, '-frames:v', '1', '-update', '1', join(job.dir, 'sheet.png')], { stdio: 'inherit' });
    }
    const secs = ((Date.now() - t0) / 1000).toFixed(1);
    console.log(`[${job.key}] ${got}/${job.stills ? job.stills.length : job.frames} frames in ${secs}s · sounds ${d?.cues?.length ?? 0} · marks ${JSON.stringify(d?.marks ?? [])} · game errors ${d?.errors ?? '?'}${errs.length ? `\n  page errors:\n   - ${errs.join('\n   - ')}` : ''}\n  -> ${job.mode === 'stills' ? job.dir : job.file}${job.mode === 'preview' ? `\n  -> ${join(job.dir, 'sheet.png')}` : ''}`);
    if (!d || got === 0) failed++;
  };

  const n = Math.max(1, Number(a.jobs ?? 2));
  const queue = [...jobs];
  await Promise.all(Array.from({ length: Math.min(n, queue.length) }, async () => { for (let j = queue.shift(); j; j = queue.shift()) await runJob(j); }));

  await browser.close();
  wss.close();
  await vite.close();
  process.exit(failed ? 2 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
