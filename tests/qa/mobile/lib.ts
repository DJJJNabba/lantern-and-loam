/**
 * qa-mobile helpers for `npm run shot -- --url <server> --script tests/qa/mobile/<flow>.ts`.
 * Device profiles, touch-only input through CDP (`Input.dispatchTouchEvent`, real multi-touch), UI hit lookup
 * (widgets by id from the UI runtime's hit list), metrics (UI scale, CSS px per UI px, tap-target audit).
 */
import type { Browser, BrowserContext, CDPSession, Page } from 'playwright-core';

export interface Device { id: string; w: number; h: number; dpr: number; touch: boolean; ua: 'ios' | 'android' | 'desktop'; insets?: { left: number; right: number; top: number; bottom: number } }

const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const IPAD = 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36';

export const DEVICES: Record<string, Device> = {
  se: { id: 'se', w: 667, h: 375, dpr: 2, touch: true, ua: 'ios' },
  ip14: { id: 'ip14', w: 844, h: 390, dpr: 3, touch: true, ua: 'ios', insets: { left: 47, right: 47, top: 0, bottom: 21 } },
  android: { id: 'android', w: 915, h: 412, dpr: 2.625, touch: true, ua: 'android', insets: { left: 32, right: 0, top: 0, bottom: 0 } },
  ipad: { id: 'ipad', w: 1180, h: 820, dpr: 2, touch: true, ua: 'ios', insets: { left: 0, right: 0, top: 24, bottom: 20 } },
  tabp: { id: 'tabp', w: 600, h: 960, dpr: 2, touch: true, ua: 'android' },
  laptop: { id: 'laptop', w: 1366, h: 768, dpr: 1, touch: true, ua: 'desktop' },
};

export async function deviceContext(browser: Browser, d: Device): Promise<BrowserContext> {
  return browser.newContext({
    viewport: { width: d.w, height: d.h }, deviceScaleFactor: d.dpr, isMobile: d.ua !== 'desktop', hasTouch: d.touch,
    ...(d.ua === 'desktop' ? {} : { userAgent: d.ua === 'android' ? ANDROID : d.w > 1000 ? IPAD : IOS }),
  });
}

export const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

export interface Geo { uw: number; uh: number; vw: number; vh: number; k: number; uiScale: number; worldScale: number; dpr: number }
export interface Hit { key: string; id: string; x: number; y: number; w: number; h: number }

/** Remove dev overlays that would cover screenshots. */
export const CLEAN = `(()=>{document.querySelectorAll('vite-error-overlay').forEach(e=>e.remove());})()`;

export class Touch {
  private nextId = 100;
  constructor(readonly page: Page, readonly cdp: CDPSession) {}
  static async on(page: Page): Promise<Touch> { return new Touch(page, await page.context().newCDPSession(page)); }

  async geo(): Promise<Geo> {
    return await this.page.evaluate(`(() => { const g = window.__game; const r = g.renderer; return { uw: g.ui.w, uh: g.ui.h, vw: innerWidth, vh: innerHeight,
      k: innerWidth / g.ui.w, uiScale: r.uiView.scale, worldScale: r.view.scale, dpr: devicePixelRatio }; })()`) as Geo;
  }
  async ev<T>(js: string): Promise<T> { return await this.page.evaluate(js) as T; }

  async hits(): Promise<Hit[]> {
    return await this.page.evaluate(`(() => { const u = window.__game.ui; const out = []; const n = u.prevHitCount ?? 0;
      for (let i = 0; i < n; i++) { const h = u.prevHits[i]; out.push({ key: h.key, id: h.id, x: h.x, y: h.y, w: h.w, h: h.h }); } return out; })()`) as Hit[];
  }
  /** Find the last-drawn widget whose key or id matches (string = substring, RegExp = test). */
  async find(m: string | RegExp): Promise<Hit | null> {
    const hs = await this.hits();
    for (let i = hs.length - 1; i >= 0; i--) {
      const h = hs[i];
      if (typeof m === 'string' ? (h.key.includes(m) || h.id === m) : (m.test(h.key) || m.test(h.id))) return h;
    }
    return null;
  }

  private pt(x: number, y: number, id: number) { return { x, y, id, radiusX: 6, radiusY: 6, force: 1 }; }
  async down(x: number, y: number, id = this.nextId++): Promise<number> { await this.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [this.pt(x, y, id)] }); return id; }
  async move(pts: { x: number; y: number; id: number }[]): Promise<void> { await this.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pts.map((p) => this.pt(p.x, p.y, p.id)) }); }
  async up(remaining: { x: number; y: number; id: number }[] = []): Promise<void> { await this.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: remaining.map((p) => this.pt(p.x, p.y, p.id)) }); }

  /** Tap at CSS px. */
  async tapCss(x: number, y: number, holdMs = 70): Promise<void> { await this.down(x, y); await sleep(holdMs); await this.up(); await sleep(60); }
  /** Tap at UI virtual px. */
  async tapUi(x: number, y: number, holdMs = 70): Promise<void> { const g = await this.geo(); await this.tapCss(x * g.k, y * g.k, holdMs); }
  /** Tap the centre of a widget found by key/id. Returns the hit or null when not on screen. */
  async tap(m: string | RegExp, holdMs = 70): Promise<Hit | null> {
    const h = await this.find(m);
    if (!h) { console.log(`  tap: no widget ${String(m)}`); return null; }
    await this.tapUi(h.x + h.w / 2, h.y + h.h / 2, holdMs);
    return h;
  }
  /** Long-press (alt) a widget; leaves the finger down for `holdMs` then lifts. */
  async longPress(m: string | RegExp, holdMs = 700): Promise<Hit | null> { return this.tap(m, holdMs); }
  /** Drag in UI px with n steps. Keeps the finger down at the end when keep=true (returns the id). */
  async dragUi(x0: number, y0: number, x1: number, y1: number, steps = 12, stepMs = 25, keep = false): Promise<number> {
    const g = await this.geo();
    const id = await this.down(x0 * g.k, y0 * g.k);
    await sleep(80);
    for (let i = 1; i <= steps; i++) {
      await this.move([{ x: (x0 + (x1 - x0) * i / steps) * g.k, y: (y0 + (y1 - y0) * i / steps) * g.k, id }]);
      await sleep(stepMs);
    }
    if (!keep) { await sleep(60); await this.up(); }
    return id;
  }
  async pinch(cx: number, cy: number, d0: number, d1: number, steps = 10, stepMs = 30): Promise<void> {
    const a = 200, b = 201;
    await this.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [this.pt(cx - d0, cy, a), this.pt(cx + d0, cy, b)] });
    for (let i = 1; i <= steps; i++) {
      const d = d0 + (d1 - d0) * i / steps;
      await this.move([{ x: cx - d, y: cy, id: a }, { x: cx + d, y: cy, id: b }]);
      await sleep(stepMs);
    }
    await this.up();
  }
}

/** Tap-target audit of the current frame's widgets: the ones smaller than `minUi` in either dimension. */
export async function smallTargets(t: Touch, minUi = 18, filter?: RegExp): Promise<{ count: number; small: string[] }> {
  const hs = await t.hits();
  const small: string[] = [];
  const seen = new Set<string>();
  for (const h of hs) {
    if (filter && !filter.test(h.key)) continue;
    if (h.w <= 0 || h.h <= 0) continue;
    if (h.w >= 120 && h.h >= 60) continue; // panels / scroll areas
    if ((h.w < minUi || h.h < minUi) && !seen.has(h.key)) { seen.add(h.key); small.push(`${h.key} ${Math.round(h.w)}x${Math.round(h.h)}`); }
  }
  return { count: hs.length, small };
}

/** Read window errors (last n). */
export const ERRORS = `(window.__errors||[]).map(e => (e.where||e.path||e.source||'?') + ': ' + e.message).slice(-8)`;

/** Optional CDP safe-area override (Chrome 136+). Returns false when the protocol does not support it. */
export async function setSafeArea(cdp: CDPSession, ins: { left: number; right: number; top: number; bottom: number }): Promise<boolean> {
  try {
    await cdp.send('Emulation.setSafeAreaInsetsOverride' as never, { insets: { top: ins.top, left: ins.left, bottom: ins.bottom, right: ins.right } } as never);
    return true;
  } catch { return false; }
}
