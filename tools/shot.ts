/**
 * Headless screenshot / automation harness for the real game (or any dev page).
 *
 *   npm run shot -- --out .scratch/<you>/farm.png [options]
 *
 * Options
 *   --out <file.png>        Output path (required unless --script saves its own shots).
 *   --page <path>           Page to open, WITHOUT a leading slash in Git Bash: e.g. "dev/render/index.html". Default index.html.
 *   --params "<a=b&c=d>"    Query string appended to the page URL (debug/scenario params).
 *   --size <WxH>            Viewport in CSS px. Default 1920x1080.
 *   --dpr <n>               Device pixel ratio. Default 1.
 *   --mobile                Emulate a phone in landscape (844x390 @3x, touch, mobile UA).
 *   --wait <ms>             Extra wait after the page reports ready. Default 800.
 *   --eval "<js>"           Expression evaluated in the page before the screenshot; result is printed as JSON.
 *   --script <file.ts>      Module with `export default async (ctx) => {}` for multi-step flows
 *                           (ctx: { page, context, browser, baseUrl, url(params), shot(name), newPage(opts), sleep(ms) }).
 *   --ready "<js>"          Readiness expression. Default "window.__ready === true".
 *   --timeout <ms>          Ready timeout. Default 45000.
 *   --url <http://...>      Use an already-running server instead of starting a private Vite server.
 *   --clip <x,y,w,h>        Clip rectangle in CSS px.
 *
 * Console errors and page errors are printed to stderr; exit code 2 if the page never became ready.
 * Each run starts its own private Vite dev server on a random port, so concurrent runs are safe.
 */
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright-core';
import { createServer, type ViteDevServer } from 'vite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

function args(): Record<string, string | true> {
  const out: Record<string, string | true> = {};
  const a = process.argv.slice(2);
  for (let i = 0; i < a.length; i++) {
    if (!a[i].startsWith('--')) continue;
    const k = a[i].slice(2);
    const v = a[i + 1];
    if (v === undefined || v.startsWith('--')) out[k] = true;
    else { out[k] = v; i++; }
  }
  return out;
}

export interface ShotCtx {
  page: Page;
  context: BrowserContext;
  browser: Browser;
  baseUrl: string;
  /** Build a page URL with query params, e.g. url('map=farm&time=1830') or url('', '/dev/x.html'). */
  url(params?: string, page?: string): string;
  /** Save a screenshot of `page` (or the given page). Returns the absolute path. */
  shot(name?: string, page?: Page): Promise<string>;
  /** Open another page (e.g. a second player). Waits for readiness unless wait=false. */
  newPage(opts?: { params?: string; page?: string; mobile?: boolean; size?: [number, number]; wait?: boolean }): Promise<Page>;
  sleep(ms: number): Promise<void>;
  waitReady(page?: Page): Promise<void>;
}

async function launch(): Promise<Browser> {
  const flags = ['--ignore-gpu-blocklist', '--enable-webgl', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--mute-audio'];
  const errors: string[] = [];
  for (const channel of ['msedge', 'chrome'] as const) {
    try { return await chromium.launch({ channel, headless: true, args: flags }); }
    catch (e) { errors.push(`${channel}: ${(e as Error).message.split('\n')[0]}`); }
  }
  throw new Error('Could not launch Edge or Chrome headless:\n' + errors.join('\n'));
}

async function main() {
  const a = args();
  const size = String(a.size ?? '1920x1080').split('x').map(Number) as [number, number];
  const dpr = Number(a.dpr ?? 1);
  const wait = Number(a.wait ?? 800);
  const timeout = Number(a.timeout ?? 45000);
  const ready = String(a.ready ?? 'window.__ready === true');
  // Accept "dev/x/index.html" as well as "/dev/x/index.html" (Git Bash rewrites leading-slash args into Windows paths).
  let pagePath = String(a.page ?? '/index.html').replace(/\\/g, '/');
  const drive = pagePath.match(/^[A-Za-z]:\/.*?\/((?:dev|src)\/.*|index\.html.*)$/);
  if (drive) pagePath = drive[1];
  if (!pagePath.startsWith('/')) pagePath = '/' + pagePath;
  const out = a.out ? resolve(String(a.out)) : undefined;
  if (!out && !a.script) { console.error('shot: --out <file.png> is required (see header of tools/shot.ts)'); process.exit(1); }

  let server: ViteDevServer | undefined;
  let baseUrl = typeof a.url === 'string' ? a.url.replace(/\/$/, '') : '';
  if (!baseUrl) {
    const port = 20000 + Math.floor(Math.random() * 20000);
    server = await createServer({ logLevel: 'error', clearScreen: false, server: { port, strictPort: false, host: '127.0.0.1', open: false } });
    await server.listen();
    const addr = server.httpServer?.address();
    baseUrl = `http://127.0.0.1:${typeof addr === 'object' && addr ? addr.port : port}`;
  }

  const browser = await launch();
  const mobileOpts = { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' };
  const makeContext = (mobile: boolean, sz?: [number, number]) => browser.newContext(mobile
    ? { ...mobileOpts, ...(sz ? { viewport: { width: sz[0], height: sz[1] } } : {}) }
    : { viewport: { width: (sz ?? size)[0], height: (sz ?? size)[1] }, deviceScaleFactor: dpr });
  const context = await makeContext(!!a.mobile, a.size ? size : undefined);

  let failed = false;
  const wire = (p: Page, tag = '') => {
    p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.error(`[page${tag} ${m.type()}] ${m.text()}`); });
    p.on('pageerror', (e) => console.error(`[page${tag} exception] ${e.message}`));
  };
  const url = (params = '', pg = pagePath) => `${baseUrl}${pg}${params ? (pg.includes('?') ? '&' : '?') + params.replace(/^\?/, '') : ''}`;
  const waitReady = async (p: Page) => {
    try { await p.waitForFunction(ready, undefined, { timeout }); }
    catch { failed = true; console.error(`shot: page did not become ready within ${timeout}ms (${ready})`); }
  };
  const page = await context.newPage();
  wire(page);
  let n = 0;
  const shot = async (name?: string, p: Page = page) => {
    const file = name ? resolve(name.endsWith('.png') ? name : `${name}.png`) : out ?? resolve(`.scratch/shot-${n++}.png`);
    mkdirSync(dirname(file), { recursive: true });
    const clip = typeof a.clip === 'string' ? a.clip.split(',').map(Number) : undefined;
    await p.screenshot({ path: file, ...(clip ? { clip: { x: clip[0], y: clip[1], width: clip[2], height: clip[3] } } : {}) });
    console.log(`shot: saved ${file}`);
    return file;
  };
  const ctx: ShotCtx = {
    page, context, browser, baseUrl, url, shot, waitReady: (p = page) => waitReady(p),
    sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
    newPage: async (o = {}) => {
      const c = o.mobile || o.size ? await makeContext(!!o.mobile, o.size) : context;
      const p = await c.newPage(); wire(p, `#${c.pages().length}`);
      await p.goto(url(o.params ?? '', o.page ?? pagePath));
      if (o.wait !== false) await waitReady(p);
      return p;
    },
  };

  try {
    await page.goto(url(typeof a.params === 'string' ? a.params : ''));
    await waitReady(page);
    if (wait > 0) await ctx.sleep(wait);
    if (typeof a.eval === 'string') {
      const r = await page.evaluate(a.eval);
      console.log('eval:', JSON.stringify(r));
    }
    if (typeof a.script === 'string') {
      const mod = await import(pathToFileURL(resolve(a.script)).href);
      await mod.default(ctx);
    }
    if (out) await shot();
  } finally {
    await browser.close();
    await server?.close();
  }
  process.exit(failed ? 2 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
