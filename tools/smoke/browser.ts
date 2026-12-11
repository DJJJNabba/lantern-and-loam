/**
 * Smoke-test browser helpers (owner: release). Headless Edge/Chrome through playwright-core, with every console
 * message, page error and failed request recorded per page, plus a few typed accessors for the game's window hooks
 * (`__ready`, `__errors`, `__game`, `__kernel`). Used by tools/smoke/run.ts; safe to import from other tools.
 */
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright-core';

export const LAUNCH_FLAGS = ['--ignore-gpu-blocklist', '--enable-webgl', '--enable-unsafe-swiftshader',
  '--autoplay-policy=no-user-gesture-required', '--mute-audio'];

/** Launch headless Edge, then Chrome. Throws a readable error when neither is installed. */
export async function launchBrowser(): Promise<Browser> {
  const errors: string[] = [];
  for (const channel of ['msedge', 'chrome'] as const) {
    try { return await chromium.launch({ channel, headless: true, args: LAUNCH_FLAGS }); }
    catch (e) { errors.push(`${channel}: ${(e as Error).message.split('\n')[0]}`); }
  }
  throw new Error('Could not launch Edge or Chrome headless: ' + errors.join(' / '));
}

export interface ConsoleEntry { type: string; text: string; at: number }

/** A page plus everything it said. */
export interface WatchedPage {
  page: Page;
  tag: string;
  console: ConsoleEntry[];
  pageErrors: string[];
  failedRequests: string[];
  /** Non-same-origin requests the page attempted (privacy check). */
  external: string[];
  /** Bytes received per kind (js, atlas, css, html, other), from finished requests. */
  bytes: Record<string, { n: number; bytes: number }>;
}

export function kindOf(url: string): string {
  return /\.m?js(\?|$)/.test(url) ? 'js' : /\/atlas\//.test(url) ? 'atlas' : /\.css(\?|$)/.test(url) ? 'css'
    : /\.html(\?|$)|\/(\?|$)/.test(url) ? 'html' : 'other';
}

export async function openPage(context: BrowserContext, tag: string, origin: string): Promise<WatchedPage> {
  const page = await context.newPage();
  const w: WatchedPage = { page, tag, console: [], pageErrors: [], failedRequests: [], external: [], bytes: {} };
  const t0 = Date.now();
  page.on('console', (m) => { w.console.push({ type: m.type(), text: m.text().slice(0, 600), at: Date.now() - t0 }); });
  page.on('pageerror', (e) => { w.pageErrors.push(String(e?.message ?? e).slice(0, 600)); });
  page.on('requestfailed', (r) => { w.failedRequests.push(`${r.url()} (${r.failure()?.errorText ?? 'failed'})`); });
  page.on('requestfinished', (r) => {
    void r.sizes().then((s) => {
      const k = kindOf(r.url());
      const b = w.bytes[k] ?? (w.bytes[k] = { n: 0, bytes: 0 });
      b.n++; b.bytes += s.responseBodySize;
    }).catch(() => {});
  });
  page.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith(origin) && !u.startsWith('data:') && !u.startsWith('blob:') && !u.startsWith(origin.replace('http', 'ws'))) w.external.push(u);
  });
  return w;
}

/** Console warnings/errors that matter (filters known-harmless browser chatter in headless mode). */
export function concerning(w: WatchedPage): ConsoleEntry[] {
  const harmless = [
    /GPU stall due to ReadPixels/i, /WebGL.*performance warning/i, /swiftshader/i, /Automatic fallback to software WebGL/i,
    /AudioContext was not allowed to start/i, /The AudioContext was not allowed/i, /favicon/i,
    /\[\.WebGL-[0-9a-fx]+\]/i,
  ];
  return w.console.filter((c) => (c.type === 'error' || c.type === 'warning') && !harmless.some((r) => r.test(c.text)));
}

export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Poll `fn` in the page until it returns a truthy value or `ms` elapses. Returns the value or null. */
export async function waitForValue<A, R>(page: Page, fn: (arg: A) => R | null | undefined | false, arg: A, ms = 10000, every = 150): Promise<R | null> {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      const r = (await page.evaluate(fn as (a: unknown) => unknown, arg as unknown)) as R | null;
      if (r) return r;
    } catch { /* navigation in progress: retry */ }
    await sleep(every);
  }
  return null;
}

/** Run a promise with a hard timeout (rejects with `label timed out`). */
export function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const t = new Promise<never>((_, rej) => { timer = setTimeout(() => rej(new Error(`${label} timed out after ${ms} ms`)), ms); });
  return Promise.race([p, t]).finally(() => clearTimeout(timer));
}
