/**
 * qa-feel instrumentation probe + frame-strip helpers (owner: qa-feel). Not a test file: imported by the *.shot.ts
 * scripts in this folder, which run through tools/shot.ts against the private no-HMR server:
 *
 *   npx tsx tests/qa/feel/serve.ts 5447 &
 *   npx tsx tools/shot.ts --url http://127.0.0.1:5447 --size 960x540 --script tests/qa/feel/movement.shot.ts
 *
 * In-page (`window.__feel`):
 *  - a per-frame log (rAF after the game loop): t, dt, player x/y/vx/vy/facing/anim/animTime, camera x/y + frameState,
 *    view size, hitstop left, swing phase (`local.swing`), fx live particles.
 *  - an event tap: every game.audio.sfx / game.fx.{emit,text,itemFly,pop,hitstop,shake,flash} / ui.toast call with
 *    its frame time, so latencies (key down -> impact sfx) and "did X happen" are numbers, not impressions.
 */
import type { Page } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { readPng, writePng } from '../../../tools/png';

export interface Frame {
  t: number; dt: number; x: number; y: number; vx: number; vy: number; facing: string; anim: string; at: number;
  cx: number; cy: number; fx: number; fy: number; vw: number; vh: number; hs: number; swing: string; parts: number; moving: boolean;
}
export interface Tap { t: number; k: string; id: string; a?: unknown }

export const INSTALL = `(()=>{
  const g = window.__game; if (!g) return 'no game';
  if (window.__feel) { window.__feel.frames.length = 0; window.__feel.taps.length = 0; return 'reset'; }
  const F = window.__feel = { frames: [], taps: [], rec: false, t0: performance.now(), keyAt: {} };
  const now = () => performance.now() - F.t0;
  const tap = (k, id, a) => { F.taps.push({ t: now(), k, id: String(id), a }); if (F.taps.length > 5000) F.taps.shift(); };
  const wrap = (obj, name, k, pick) => { if (!obj || typeof obj[name] !== 'function' || obj[name].__feel) return;
    const orig = obj[name].bind(obj); const w = (...args) => { try { tap(k, pick ? pick(args) : args[0], args.slice(1).map(x => typeof x === 'object' ? JSON.stringify(x)?.slice(0,120) : x)); } catch {} return orig(...args); };
    w.__feel = true; obj[name] = w; };
  wrap(g.audio, 'sfx', 'sfx'); wrap(g.audio, 'music', 'music');
  for (const n of ['emit','text','itemFly','pop','hitstop','shake','flash']) wrap(g.fx, n, n);
  if (g.camera) wrap(g.camera, 'shake', 'camshake');
  if (g.ui) { wrap(g.ui, 'toast', 'toast'); wrap(g.ui, 'banner', 'banner'); wrap(g.ui, 'say', 'say'); }
  window.addEventListener('keydown', (e) => { if (!e.repeat) tap('keydown', e.code); }, true);
  window.addEventListener('keyup', (e) => tap('keyup', e.code), true);
  let last = performance.now();
  const loop = () => {
    const n = performance.now(); const dt = n - last; last = n;
    if (F.rec) { try {
      const e = g.player?.entity; const L = e?.local || {}; const cam = g.camera; const st = cam?.cameraState?.() || cam; const fsx = cam?.frameState?.();
      const v = g.renderer?.view || {};
      F.frames.push({ t: now(), dt, x: e?.x, y: e?.y, vx: e?.vx, vy: e?.vy, facing: e?.facing, anim: L.resolved?.anim || L.anim || '', at: e?.animTime,
        cx: st?.x, cy: st?.y, fx: fsx?.x, fy: fsx?.y, vw: v.w || v.width || 0, vh: v.h || v.height || 0,
        hs: window.__kernel?.loop?.hitstopRemaining ?? 0, swing: L.swing ? (L.swing.charging ? 'charge' : (L.swing.t < L.swing.impact ? 'wind' : 'rec')) + ':' + (L.swing.t||0).toFixed(3) : '',
        parts: g.fx?.stats?.live ?? (window.__fxStats?.live ?? 0), moving: !!L.moving });
    } catch (err) { F.err = String(err); } }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  return 'installed';
})()`;

export async function install(p: Page): Promise<void> { await p.evaluate(INSTALL); }
export async function rec(p: Page, on: boolean): Promise<void> { await p.evaluate(`window.__feel.rec = ${on}; if (${on}) { window.__feel.frames.length = 0; window.__feel.taps.length = 0; }`); }
export async function frames(p: Page): Promise<Frame[]> { return (await p.evaluate('window.__feel.frames')) as Frame[]; }
export async function taps(p: Page): Promise<Tap[]> { return (await p.evaluate('window.__feel.taps')) as Tap[]; }

/** Burst-capture `n` consecutive frames through CDP screencast (as fast as the compositor delivers them). */
export async function burst(p: Page, n: number, outDir: string, opts: { during?: () => Promise<void>; maxW?: number } = {}): Promise<string[]> {
  mkdirSync(outDir, { recursive: true });
  const cdp = await p.context().newCDPSession(p);
  const files: string[] = [];
  const { writeFileSync } = await import('node:fs');
  let resolveDone: () => void = () => {};
  const done = new Promise<void>((r) => { resolveDone = r; });
  cdp.on('Page.screencastFrame', async (f: { data: string; sessionId: number; metadata: { timestamp?: number } }) => {
    if (files.length < n) {
      const file = `${outDir}/f${String(files.length).padStart(3, '0')}.png`;
      writeFileSync(file, Buffer.from(f.data, 'base64'));
      files.push(file);
    }
    try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch { /* closed */ }
    if (files.length >= n) resolveDone();
  });
  await cdp.send('Page.startScreencast', { format: 'png', everyNthFrame: 1, ...(opts.maxW ? { maxWidth: opts.maxW } : {}) });
  const act = opts.during ? opts.during() : Promise.resolve();
  await Promise.race([Promise.all([done, act]), new Promise((r) => setTimeout(r, 8000))]);
  await cdp.send('Page.stopScreencast').catch(() => {});
  await cdp.detach().catch(() => {});
  return files;
}

/** Assemble PNG frames into a contact strip (crop rect in source px, `cols` per row, 1 px gaps). */
export function strip(files: string[], out: string, crop: { x: number; y: number; w: number; h: number }, cols = 8, scale = 1): void {
  if (!files.length) return;
  const rows = Math.ceil(files.length / cols);
  const W = cols * (crop.w + 2), H = rows * (crop.h + 2);
  const dst = new Uint8Array(W * H * 4).fill(40);
  for (let i = 0; i < files.length; i++) {
    const src = readPng(files[i]);
    const ox = (i % cols) * (crop.w + 2) + 1, oy = Math.floor(i / cols) * (crop.h + 2) + 1;
    for (let y = 0; y < crop.h; y++) for (let x = 0; x < crop.w; x++) {
      const sx = crop.x + x, sy = crop.y + y;
      if (sx < 0 || sy < 0 || sx >= src.w || sy >= src.h) continue;
      const s = (sy * src.w + sx) * 4, d = ((oy + y) * W + ox + x) * 4;
      dst[d] = src.rgba[s]; dst[d + 1] = src.rgba[s + 1]; dst[d + 2] = src.rgba[s + 2]; dst[d + 3] = 255;
    }
  }
  mkdirSync(dirname(out), { recursive: true });
  writePng(out, W, H, dst, scale);
}

/** Time (ms) from a speed series to first reach `frac` of `target`. */
export function timeTo(fr: Frame[], t0: number, pred: (f: Frame) => boolean): number | null {
  for (const f of fr) if (f.t >= t0 && pred(f)) return Math.round(f.t - t0);
  return null;
}
export const speed = (f: Frame) => Math.hypot(f.vx || 0, f.vy || 0);
