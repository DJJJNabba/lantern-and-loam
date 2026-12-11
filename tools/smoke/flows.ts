/**
 * Smoke flows against a BUILT game (owner: release). Each flow takes an origin (the production host server or
 * `vite preview`) and returns a `FlowResult` of named checks; nothing throws past the flow boundary.
 *
 *   boot   title screen reaches window.__ready with no concerning console output; boot time + transfer sizes
 *   play   New Game (kernel session API, as the title's New button) -> farm -> walk (real key presses) -> menu (Tab)
 *          -> save -> quit to title -> Continue the slot
 *   maps   one throwaway session (`?seed=1&hud=0`), travels to every shipped map (+ `depths:1`) and records thrown
 *          errors (window.__errors) and missing sprite / audio ids per map
 *   coop   host page (`?net=host`) + guest page (`?net=join&room=CODE&seed=1`: a debug join, not the invite screen) through the same server's /relay; the host
 *          places an object, the guest must see it
 */
import type { Browser, Page } from 'playwright-core';
import { concerning, openPage, sleep, waitForValue, withTimeout, type WatchedPage } from './browser';

export interface Check { name: string; ok: boolean; detail?: string; warn?: boolean }

/**
 * Cold-load budget of the title phase (fix-perf, wave 6: was ~440 requests / ~1.7 MB JS; now 16 / ~465 KB gz).
 * Requests include the page itself and the prebaked atlas (manifest + pages). See tools/smoke/perf.ts for timings.
 */
export const LOAD_BUDGET = { requests: 25, jsKB: 700 };
export interface FlowResult {
  flow: string;
  ok: boolean;
  ms: number;
  checks: Check[];
  metrics: Record<string, unknown>;
  console: { errors: string[]; warnings: string[]; pageErrors: string[]; gameErrors: string[]; external: string[] };
  shots: string[];
}

/* Loose window shape for code evaluated in the page (types only: erased before the function is serialised). */
/* eslint-disable @typescript-eslint/no-explicit-any */
interface PageWin {
  __ready?: boolean; __errors?: { source: string; message: string }[]; __atlasSource?: string;
  __game?: Record<string, any>; __kernel?: Record<string, any>;
}

function newResult(flow: string): FlowResult {
  return { flow, ok: true, ms: 0, checks: [], metrics: {}, console: { errors: [], warnings: [], pageErrors: [], gameErrors: [], external: [] }, shots: [] };
}

function add(r: FlowResult, name: string, ok: boolean, detail?: string, warn = false): boolean {
  r.checks.push({ name, ok, detail, warn });
  if (!ok && !warn) r.ok = false;
  return ok;
}

async function gameErrors(p: Page): Promise<string[]> {
  try {
    return await p.evaluate(() => ((globalThis as unknown as PageWin).__errors ?? []).map((e) => `${e.source}: ${String(e.message).slice(0, 300)}`));
  } catch { return ['(could not read (globalThis as unknown as PageWin).__errors)']; }
}

async function collect(r: FlowResult, w: WatchedPage, prefix = ''): Promise<void> {
  const c = concerning(w);
  r.console.errors.push(...c.filter((x) => x.type === 'error').map((x) => prefix + x.text));
  r.console.warnings.push(...c.filter((x) => x.type === 'warning').map((x) => prefix + x.text));
  r.console.pageErrors.push(...w.pageErrors.map((x) => prefix + x));
  r.console.gameErrors.push(...(await gameErrors(w.page)).map((x) => prefix + x));
  r.console.external.push(...w.external.map((x) => prefix + x));
}

async function shot(r: FlowResult, p: Page, file: string | undefined): Promise<void> {
  if (!file) return;
  try { await p.screenshot({ path: file }); r.shots.push(file); } catch { /* ignore */ }
}

async function waitReady(p: Page, ms: number): Promise<number | null> {
  try {
    await p.waitForFunction(() => (globalThis as unknown as PageWin).__ready === true, undefined, { timeout: ms, polling: 50 });
    return await p.evaluate(() => Math.round(performance.now()));
  } catch { return null; }
}

/* ------------------------------------------------------------------ boot */

export async function bootFlow(browser: Browser, origin: string, opts: { shotDir?: string; readyMs?: number } = {}): Promise<FlowResult> {
  const r = newResult('boot'); const t0 = Date.now();
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  try {
    const w = await openPage(context, 'boot', origin);
    await w.page.goto(origin + '/', { waitUntil: 'load', timeout: 30000 });
    const bootMs = await waitReady(w.page, opts.readyMs ?? 45000);
    add(r, 'title reaches window.__ready', bootMs !== null, bootMs !== null ? `${bootMs} ms after navigation start` : 'never ready');
    r.metrics.bootMs = bootMs;
    if (bootMs !== null) {
      await sleep(1500);
      const s = await w.page.evaluate(() => {
        const k = (globalThis as unknown as PageWin).__kernel; const g = (globalThis as unknown as PageWin).__game;
        const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
        return {
          session: k?.session?.state as string | undefined, top: g?.ui?.top as string | null | undefined,
          atlas: (globalThis as unknown as PageWin).__atlasSource ?? null, domContentLoaded: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
          measures: performance.getEntriesByType('measure').map((m) => `${m.name} ${Math.round(m.duration)}`).slice(0, 12),
          systems: (k?.systems?.ids?.() as string[] | undefined)?.length ?? 0,
          missingSprites: (g?.sprites?.missing?.() as string[] | undefined) ?? [],
        };
      });
      r.metrics = { ...r.metrics, ...s };
      add(r, 'session is on the title', s.session === 'title', `session=${s.session} top=${s.top}`);
      // Load budget (fix-perf): what the page fetched before the title was interactive (mark 'boot:ready').
      const t = await w.page.evaluate(() => {
        const ready = performance.getEntriesByName('boot:ready')[0]?.startTime ?? performance.now();
        const res = (performance.getEntriesByType('resource') as PerformanceResourceTiming[]).filter((e) => e.startTime < ready && !e.name.startsWith('data:'));
        const js = res.filter((e) => /\.m?js(\?|$)/.test(e.name));
        return { requests: res.length + 1, jsRequests: js.length, jsKB: Math.round(js.reduce((s, e) => s + (e.encodedBodySize || e.transferSize || 0), 0) / 1024) };
      });
      r.metrics.titlePhase = t;
      add(r, `title phase <= ${LOAD_BUDGET.requests} requests`, t.requests <= LOAD_BUDGET.requests, `${t.requests} requests (${t.jsRequests} JS)`);
      add(r, `title phase JS <= ${LOAD_BUDGET.jsKB} KB (compressed)`, t.jsKB <= LOAD_BUDGET.jsKB, `${t.jsKB} KB`);
      add(r, 'atlas came prebaked', s.atlas === 'prebaked', `__atlasSource=${s.atlas}`, true);
      add(r, 'no missing sprites on the title', s.missingSprites.length === 0, s.missingSprites.slice(0, 12).join(', '));
    }
    r.metrics.transfer = w.bytes;
    await shot(r, w.page, opts.shotDir && `${opts.shotDir}/boot-title.png`);
    await collect(r, w);
    add(r, 'no page exceptions', r.console.pageErrors.length === 0, r.console.pageErrors.slice(0, 3).join(' | '));
    add(r, 'no window.__errors', r.console.gameErrors.length === 0, r.console.gameErrors.slice(0, 3).join(' | '));
    add(r, 'no console errors', r.console.errors.length === 0, r.console.errors.slice(0, 3).join(' | '));
    add(r, 'no console warnings of concern', r.console.warnings.length === 0, r.console.warnings.slice(0, 3).join(' | '), true);
    add(r, 'no external requests', r.console.external.length === 0, r.console.external.slice(0, 3).join(' | '));
  } catch (e) {
    add(r, 'flow completed', false, (e as Error).message);
  } finally { await context.close().catch(() => {}); }
  r.ms = Date.now() - t0;
  return r;
}

/* ------------------------------------------------------------------ play */

/**
 * Let arrival theatre finish so input reaches the player: skips cutscenes (cutscenes.skip(), which still commits),
 * advances dialogue (E) and closes screens (Escape) until the scene has been clear for ~1 s. Returns what it cleared.
 */
async function settle(p: Page, ms = 12000): Promise<string[]> {
  const seen: string[] = [];
  const end = Date.now() + ms;
  let clear = 0;
  while (Date.now() < end && clear < 4) {
    const s = await p.evaluate(() => {
      const g = (globalThis as unknown as PageWin).__game!;
      const cs = g.systems?.has?.('cutscenes') ? g.systems.get('cutscenes') : null;
      if (cs?.playing) { const id = String(cs.current?.id ?? cs.current ?? 'scene'); cs.skip(); return { what: `cutscene:${id}` }; }
      if (g.ui?.dialogue?.active) return { what: 'dialogue', key: 'KeyE' };
      if (g.ui?.top) return { what: `screen:${g.ui.top as string}`, key: 'Escape' };
      return { what: '' };
    }).catch(() => ({ what: '' as string, key: undefined as string | undefined }));
    if (!s.what) { clear++; await sleep(250); continue; }
    clear = 0;
    if (!seen.includes(s.what)) seen.push(s.what);
    if ('key' in s && s.key) await p.keyboard.press(s.key);
    await sleep(300);
  }
  return seen;
}

export async function playFlow(browser: Browser, origin: string, opts: { shotDir?: string } = {}): Promise<FlowResult> {
  const r = newResult('play'); const t0 = Date.now();
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  try {
    const w = await openPage(context, 'play', origin);
    const p = w.page;
    await p.goto(origin + '/', { waitUntil: 'load', timeout: 30000 });
    if (!add(r, 'title ready', (await waitReady(p, 45000)) !== null)) throw new Error('title never became ready');
    await p.mouse.move(5, 5); await p.keyboard.press('Shift'); // a gesture: unlocks audio, harmless on the title

    // New Game. The title's New button ends in kernel session.startNew; drive that directly (the creator UI is
    // canvas-only and covered by src/systems/title's own flow scripts).
    const started = await p.evaluate(async () => {
      const k = (globalThis as unknown as PageWin).__kernel!;
      try {
        await k.session.startNew({ name: 'Smoke', farm: 'Smoke Test', seed: 4242 });
        return { ok: true, map: (globalThis as unknown as PageWin).__game!.world?.current?.id as string, slot: k.session.slot as string | null };
      } catch (e) { return { ok: false, err: String((e as Error)?.message ?? e) }; }
    });
    add(r, 'New Game starts a session', started.ok, JSON.stringify(started));
    const onFarm = await waitForValue(p, () => {
      const g = (globalThis as unknown as PageWin).__game!; const k = (globalThis as unknown as PageWin).__kernel!;
      const id = g.world?.current?.id as string | undefined;
      return k.session.state === 'playing' && id ? id : null;
    }, null, 15000);
    add(r, 'reaches the farm', !!onFarm && /farm/.test(onFarm), `map=${onFarm}`);
    r.metrics.arrival = await settle(p);
    await shot(r, p, opts.shotDir && `${opts.shotDir}/play-farm.png`);

    // Walk: real key presses through the DOM input path.
    const pos = () => p.evaluate(() => { const e = (globalThis as unknown as PageWin).__game!.player?.entity; return e ? { x: e.x as number, y: e.y as number } : null; });
    const before = await pos();
    let moved = 0; let tried = '';
    for (const key of ['KeyD', 'KeyS', 'KeyA', 'KeyW']) {
      const a = await pos();
      await p.keyboard.down(key); await sleep(700); await p.keyboard.up(key); await sleep(150);
      const b = await pos();
      tried += key + ' ';
      if (a && b) moved = Math.max(moved, Math.hypot(b.x - a.x, b.y - a.y));
      if (moved > 8) break;
    }
    add(r, 'player walks with the keyboard', moved > 8, `moved ${moved.toFixed(1)} px (${tried.trim()}) from ${JSON.stringify(before)}`);

    // Menu (settle first: a cutscene or letter may have started while walking).
    const beforeMenu = await settle(p, 6000);
    if (beforeMenu.length) r.metrics.beforeMenu = beforeMenu;
    await p.keyboard.press('Tab');
    const menuTop = await waitForValue(p, () => ((globalThis as unknown as PageWin).__game!.ui?.top as string | null) ?? null, null, 3000);
    add(r, 'menu opens (Tab)', !!menuTop && /menu/.test(menuTop), `ui.top=${menuTop}`);
    await shot(r, p, opts.shotDir && `${opts.shotDir}/play-menu.png`);
    await p.keyboard.press('Escape'); await sleep(400);
    const closed = await p.evaluate(() => ((globalThis as unknown as PageWin).__game!.ui?.top as string | null) ?? null);
    add(r, 'menu closes (Escape)', !closed || !/menu/.test(closed), `ui.top=${closed}`, true);
    if (closed) { await p.keyboard.press('Escape'); await sleep(300); }

    // Save, quit to title, continue.
    const saved = await p.evaluate(async () => {
      const k = (globalThis as unknown as PageWin).__kernel!;
      try {
        await k.save.save();
        const list = (await k.save.list()) as { slot: string; name: string; damaged?: boolean }[];
        return { ok: true, slot: k.session.slot as string | null, list: list.map((m) => `${m.slot}:${m.name}${m.damaged ? ':damaged' : ''}`) };
      } catch (e) { return { ok: false, err: String((e as Error)?.message ?? e) }; }
    });
    add(r, 'saves', saved.ok && !!saved.slot, JSON.stringify(saved));
    const quit = await p.evaluate(async () => {
      const k = (globalThis as unknown as PageWin).__kernel!;
      try { await k.session.quitToTitle({ save: true }); return { ok: true, state: k.session.state as string }; }
      catch (e) { return { ok: false, err: String((e as Error)?.message ?? e) }; }
    });
    const titleTop = await waitForValue(p, () => ((globalThis as unknown as PageWin).__kernel!.session.state === 'title' ? ((globalThis as unknown as PageWin).__game!.ui?.top as string | null) ?? 'title' : null), null, 8000);
    add(r, 'quits to title', quit.ok && !!titleTop, `${JSON.stringify(quit)} top=${titleTop}`);
    await sleep(800);
    await shot(r, p, opts.shotDir && `${opts.shotDir}/play-title-again.png`);
    const cont = await p.evaluate(async (slot) => {
      const k = (globalThis as unknown as PageWin).__kernel!;
      try {
        const list = (await k.save.list()) as { slot: string }[];
        const s = slot && list.some((m) => m.slot === slot) ? slot : list[0]?.slot;
        if (!s) return { ok: false, err: 'no save slots listed' };
        await k.session.continue(s);
        return { ok: true, slot: s, state: k.session.state as string, map: (globalThis as unknown as PageWin).__game!.world?.current?.id as string, name: (globalThis as unknown as PageWin).__game!.player?.name as string };
      } catch (e) { return { ok: false, err: String((e as Error)?.message ?? e) }; }
    }, saved.ok ? (saved as { slot: string | null }).slot : null);
    add(r, 'Continue loads the save', cont.ok && cont.state === 'playing', JSON.stringify(cont));
    await sleep(1000);
    await shot(r, p, opts.shotDir && `${opts.shotDir}/play-continued.png`);
    const missing = await p.evaluate(() => ({
      sprites: ((globalThis as unknown as PageWin).__game!.sprites?.missing?.() as string[] | undefined) ?? [],
      audio: ((globalThis as unknown as PageWin).__game!.audio?.missing?.() as string[] | undefined) ?? [],
    }));
    r.metrics.missing = missing;
    add(r, 'no missing sprites in play', missing.sprites.length === 0, missing.sprites.slice(0, 12).join(', '));
    add(r, 'no missing audio ids in play', missing.audio.length === 0, missing.audio.slice(0, 12).join(', '));
    await collect(r, w);
    add(r, 'no page exceptions', r.console.pageErrors.length === 0, r.console.pageErrors.slice(0, 3).join(' | '));
    add(r, 'no window.__errors', r.console.gameErrors.length === 0, r.console.gameErrors.slice(0, 3).join(' | '));
    add(r, 'no console errors', r.console.errors.length === 0, r.console.errors.slice(0, 3).join(' | '));
  } catch (e) {
    add(r, 'flow completed', false, (e as Error).message);
  } finally { await context.close().catch(() => {}); }
  r.ms = Date.now() - t0;
  return r;
}

/* ------------------------------------------------------------------ maps */

export interface MapVisit { map: string; ok: boolean; ms: number; errors: string[]; sprites: string[]; audio: string[]; note?: string }

export async function mapsFlow(browser: Browser, origin: string, opts: { shotDir?: string; only?: string[]; perMapMs?: number } = {}): Promise<FlowResult> {
  const r = newResult('maps'); const t0 = Date.now();
  const context = await browser.newContext({ viewport: { width: 960, height: 540 } });
  const visits: MapVisit[] = [];
  try {
    const w = await openPage(context, 'maps', origin);
    const p = w.page;
    await p.goto(origin + '/?seed=1&hud=0', { waitUntil: 'load', timeout: 30000 });
    if (!add(r, 'debug session ready (?seed=1)', (await waitReady(p, 45000)) !== null)) throw new Error('never ready');
    await p.keyboard.press('Shift');
    const ids = await p.evaluate(() => {
      const all = ((globalThis as unknown as PageWin).__game!.content.maps.all() as { id: string }[]).map((m) => m.id);
      return all.filter((id) => !id.startsWith('dev.') && id !== 'depths').sort();
    });
    const list = opts.only?.length ? opts.only : [...ids, 'depths:1'];
    r.metrics.mapCount = list.length;
    for (const id of list) {
      const v0 = Date.now();
      const visit: MapVisit = { map: id, ok: true, ms: 0, errors: [], sprites: [], audio: [] };
      try {
        const res = await withTimeout(p.evaluate(async (mapId) => {
          const g = (globalThis as unknown as PageWin).__game!;
          const e0 = ((globalThis as unknown as PageWin).__errors ?? []).length;
          const s0 = new Set((g.sprites?.missing?.() as string[] | undefined) ?? []);
          const a0 = new Set((g.audio?.missing?.() as string[] | undefined) ?? []);
          let note = '';
          try { await g.world.travel(mapId, {}, { transition: 'none' }); }
          catch (err) { note = `travel threw: ${String((err as Error)?.message ?? err)}`; }
          await new Promise((res) => setTimeout(res, 700)); // let several frames draw + music/ambience settle
          const here = g.world.current?.id as string;
          return {
            here, note,
            errors: ((globalThis as unknown as PageWin).__errors ?? []).slice(e0).map((x) => `${x.source}: ${String(x.message).slice(0, 240)}`),
            sprites: ((g.sprites?.missing?.() as string[] | undefined) ?? []).filter((x) => !s0.has(x)),
            audio: ((g.audio?.missing?.() as string[] | undefined) ?? []).filter((x) => !a0.has(x)),
          };
        }, id), opts.perMapMs ?? 20000, `map ${id}`);
        visit.errors = res.errors; visit.sprites = res.sprites; visit.audio = res.audio;
        if (res.note) visit.note = res.note;
        const arrived = res.here === id || (id.startsWith('depths') && res.here?.startsWith('depths'));
        if (!arrived) visit.note = `${visit.note ? visit.note + '; ' : ''}landed on ${res.here}`;
        visit.ok = arrived && !res.note && res.errors.length === 0 && res.sprites.length === 0 && res.audio.length === 0;
      } catch (e) {
        visit.ok = false; visit.note = (e as Error).message;
      }
      visit.ms = Date.now() - v0;
      visits.push(visit);
      if (opts.shotDir && !visit.ok) await shot(r, p, `${opts.shotDir}/map-${id.replace(/[^a-z0-9_.-]/gi, '_')}.png`);
    }
    r.metrics.visits = visits;
    const bad = visits.filter((v) => !v.ok);
    add(r, `every map loads cleanly (${visits.length - bad.length}/${visits.length})`, bad.length === 0,
      bad.slice(0, 8).map((v) => `${v.map}: ${[v.note, ...v.errors.slice(0, 1), v.sprites.length ? `sprites ${v.sprites.slice(0, 4).join(',')}` : '', v.audio.length ? `audio ${v.audio.slice(0, 4).join(',')}` : ''].filter(Boolean).join('; ')}`).join(' | '));
    await collect(r, w);
    add(r, 'no page exceptions', r.console.pageErrors.length === 0, r.console.pageErrors.slice(0, 3).join(' | '));
  } catch (e) {
    add(r, 'flow completed', false, (e as Error).message);
  } finally { await context.close().catch(() => {}); }
  r.ms = Date.now() - t0;
  return r;
}

/* ------------------------------------------------------------------ coop */

export async function coopFlow(browser: Browser, origin: string, opts: { shotDir?: string } = {}): Promise<FlowResult> {
  const r = newResult('coop'); const t0 = Date.now();
  const hc = await browser.newContext({ viewport: { width: 960, height: 540 } });
  const gc = await browser.newContext({ viewport: { width: 960, height: 540 } });
  try {
    const hw = await openPage(hc, 'host', origin);
    await hw.page.goto(origin + '/?net=host&seed=4242&name=Ana', { waitUntil: 'load', timeout: 30000 });
    if (!add(r, 'host page ready', (await waitReady(hw.page, 45000)) !== null)) throw new Error('host never ready');
    const room = await waitForValue(hw.page, () => {
      const t = (globalThis as unknown as PageWin).__game!.net?.getTransport?.();
      return (t?.room as string | undefined) ?? null;
    }, null, 15000);
    if (!add(r, 'host opened a room on /relay', !!room, `room=${room}`)) throw new Error('no room');

    const gw = await openPage(gc, 'guest', origin);
    // `seed` makes this a debug session, so boot joins straight away. A bare `?net=join&room=CODE` is a player's invite
    // link: it opens Play Together > Join with the code filled in and waits for the player to press Join.
    await gw.page.goto(`${origin}/?net=join&room=${room}&name=Bo&pid=smoke-guest&seed=1`, { waitUntil: 'load', timeout: 30000 });
    await waitReady(gw.page, 45000);
    const joined = await waitForValue(gw.page, () => ((globalThis as unknown as PageWin).__game!.net?.mode === 'guest' && (globalThis as unknown as PageWin).__kernel!.session.state === 'playing') || null, null, 20000);
    add(r, 'guest joined', !!joined);

    const placed = await hw.page.evaluate(() => {
      const g = (globalThis as unknown as PageWin).__game!;
      const m = g.world.current;
      const types = (g.content.objects.all() as { id: string; size?: number[] }[]).filter((d) => !d.size || (d.size[0] === 1 && d.size[1] === 1)).map((d) => d.id);
      const prefer = ['lantern.post', 'sign.wood', 'chest.wood', ...types];
      const cx = Math.floor(m.width / 2), cy = Math.floor(m.height / 2);
      for (const type of prefer) {
        for (let rr = 0; rr < 12; rr++) for (let dy = -rr; dy <= rr; dy++) for (let dx = -rr; dx <= rr; dx++) {
          const x = cx + dx, y = cy + dy;
          if (m.canPlace(type, x, y)) { const o = m.placeObject(type, x, y, { smoke: 'from-host' }); if (o) return { type, x, y, map: m.id as string }; }
        }
      }
      return null;
    });
    add(r, 'host placed an object', !!placed, JSON.stringify(placed));
    if (placed) {
      const seen = await waitForValue(gw.page, (pl) => {
        const g = (globalThis as unknown as PageWin).__game!;
        let o: { type: string; state: Record<string, unknown> } | undefined;
        try { o = g.world.map(pl.map).objectAt(pl.x, pl.y); } catch { return null; }
        return o && o.type === pl.type && o.state.smoke === 'from-host' ? { type: o.type } : null;
      }, placed, 12000);
      add(r, "guest sees the host's placed object", !!seen, JSON.stringify(seen));
    }
    await sleep(500);
    await shot(r, hw.page, opts.shotDir && `${opts.shotDir}/coop-host.png`);
    await shot(r, gw.page, opts.shotDir && `${opts.shotDir}/coop-guest.png`);
    await collect(r, hw, '[host] ');
    await collect(r, gw, '[guest] ');
    add(r, 'no page exceptions', r.console.pageErrors.length === 0, r.console.pageErrors.slice(0, 3).join(' | '));
    add(r, 'no window.__errors', r.console.gameErrors.length === 0, r.console.gameErrors.slice(0, 3).join(' | '));
  } catch (e) {
    add(r, 'flow completed', false, (e as Error).message);
  } finally {
    await hc.close().catch(() => {}); await gc.close().catch(() => {});
  }
  r.ms = Date.now() - t0;
  return r;
}
