/**
 * Real-browser co-op session (owner: qa-coop): host + 1-2 guests, each in its OWN browser context (own storage,
 * own device id), joining through the real title UI (Play Together → Host a new farm / Join + code keypad,
 * look presets through "Change look"), then a scripted co-op session with side-by-side screenshots.
 *
 *   npx tsx tools/shot.ts --script tests/qa/coop/browser/coop-session.shot.ts --size 1280x720
 *   GUESTS=2 ...                      three players
 *   LAG=300 ...                       guest 1's relay socket gets +300 ms each way and 2 % "retransmit" spikes (+400 ms)
 *   MOBILE=1 ...                      guest 1 is a phone (844x390 @3x, touch)
 *   URL=http://127.0.0.1:8080 ...     use a running production host (`npm run host`) instead of the private Vite server
 * Output: .scratch/qa-coop/b-*.png (side-by-side), .scratch/qa-coop/browser-<tag>.json (metrics + errors).
 * Mouse clicks hit the real buttons: rects come from the UI runtime's last-frame hit list (`ui.prevHits`).
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { BrowserContext, Page } from 'playwright-core';
import type { ShotCtx } from '../../../../tools/shot.ts';

const OUT = '.scratch/qa-coop';
const TAG = process.env.TAG ?? (process.env.LAG ? `lag${process.env.LAG}` : process.env.MOBILE ? 'mobile' : 'desk');
const GUESTS = Number(process.env.GUESTS ?? 1);
const LAG = Number(process.env.LAG ?? 0);
type W = Window & { __game: any; __title: any; __kernel: any; __errors?: { where?: string; message?: string }[]; __ready?: boolean };

export default async function coopSession(ctx: ShotCtx): Promise<void> {
  mkdirSync(OUT, { recursive: true });
  const base = process.env.URL ?? ctx.baseUrl;
  const notes: string[] = [];
  const note = (s: string) => { console.log(s); notes.push(s); };
  const metrics: Record<string, unknown> = { tag: TAG, guests: GUESTS, lag: LAG };

  // ---- one context per player; HMR silenced; the relay socket optionally lagged
  const ctxs: BrowserContext[] = [];
  const open = async (name: string, o: { mobile?: boolean; lag?: number } = {}): Promise<Page> => {
    const c = await ctx.browser.newContext(o.mobile
      ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Mobile Safari/537.36' }
      : { viewport: { width: 1280, height: 720 } });
    ctxs.push(c);
    await c.routeWebSocket(() => true, (ws) => {
      if (!ws.url().includes('/relay')) return; // HMR: swallowed
      const server = ws.connectToServer();
      if (!o.lag) return;
      // in-order delayed delivery (TCP never drops a frame; loss shows up as retransmit spikes)
      let tUp = 0, tDown = 0;
      const delay = (last: number) => { const spike = Math.random() < 0.02 ? 400 : 0; return Math.max(Date.now() + o.lag! + spike, last + 1); };
      ws.onMessage((m) => { tUp = delay(tUp); setTimeout(() => server.send(m), tUp - Date.now()); });
      server.onMessage((m) => { tDown = delay(tDown); setTimeout(() => ws.send(m), tDown - Date.now()); });
    });
    const p = await c.newPage();
    p.on('pageerror', (e) => note(`${name} PAGEERROR ${e.message}`));
    await p.goto(`${base}/index.html?titletime=dusk&titlefreeze=1`);
    await p.waitForFunction(() => (window as unknown as W).__ready === true, undefined, { timeout: 120000 });
    await ctx.sleep(1500);
    return p;
  };
  const ev = <T>(p: Page, fn: string): Promise<T> => p.evaluate(fn) as Promise<T>;
  const hit = (p: Page, id: string) => ev<{ x: number; y: number } | null>(p, `(()=>{const u=window.__game.ui;const h=u.prevHits.slice(0,u.prevHitCount).find(h=>h.id===${JSON.stringify(id)});if(!h)return null;const s=window.__game.renderer.uiView.scale/devicePixelRatio;return {x:(h.x+h.w/2)*s,y:(h.y+h.h/2)*s}})()`);
  const click = async (p: Page, id: string, touch = false) => {
    let r = null;
    for (let i = 0; i < 20 && !r; i++) { r = await hit(p, id); if (!r) await ctx.sleep(150); }
    if (!r) throw new Error(`no widget ${id} (top=${await ev(p, 'window.__game.ui.top')})`);
    if (touch) await p.touchscreen.tap(r.x, r.y);
    else { await p.mouse.move(r.x, r.y); await ctx.sleep(60); await p.mouse.down(); await ctx.sleep(60); await p.mouse.up(); }
    await ctx.sleep(350);
  };
  const shot = async (p: Page, name: string) => {
    await p.evaluate(() => { document.querySelectorAll('vite-error-overlay').forEach((e) => e.remove()); });
    const f = resolve(`${OUT}/${TAG}-${name}.png`);
    await p.screenshot({ path: f });
    return f;
  };
  const side = async (pages: Page[], name: string, caption: string) => {
    const files = [];
    for (const [i, p] of pages.entries()) files.push(await shot(p, `${name}-${i}`));
    const pg = await ctx.context.newPage();
    const img = (f: string) => `data:image/png;base64,${readFileSync(f).toString('base64')}`;
    const w = Math.floor(1900 / pages.length);
    await pg.setViewportSize({ width: 1936, height: Math.round(w * 0.5625) + 60 });
    await pg.setContent(`<body style="margin:0;background:#1b1622;color:#e8dcc0;font:14px sans-serif;padding:8px"><div>${caption}</div><div style="display:flex;gap:8px">${files.map((f, i) => `<figure style="margin:0"><figcaption>${i === 0 ? 'HOST' : `GUEST ${i}`}</figcaption><img src="${img(f)}" width="${w - 8}"></figure>`).join('')}</div></body>`);
    await pg.screenshot({ path: resolve(`${OUT}/b-${TAG}-${name}.png`) });
    await pg.close();
    note(`shot b-${TAG}-${name}.png: ${caption}`);
  };
  /** Finish any arrival cutscene / dialogue on a client (the first-day scenes lock input). */
  const calm = async (p: Page) => {
    for (let i = 0; i < 12; i++) {
      const busy = await ev<boolean>(p, `(()=>{const g=window.__game;const cs=g.systems.has('cutscenes')?g.systems.get('cutscenes'):null;if(cs&&cs.playing){cs.skip();return true;}if(g.ui.top==='dialogue'||g.ui.blocking){return true;}return false;})()`);
      if (!busy) return;
      // a phone has no keyboard: tap (pressing Enter switched the input mode to keyboard -> "WASD" hints, QA-COOP-13)
      if (await ev<boolean>(p, `window.__game.input.mode==='touch'`)) { const v = p.viewportSize(); await p.touchscreen.tap((v?.width ?? 800) / 2, (v?.height ?? 400) * 0.8); }
      else await p.keyboard.press('Enter');
      await ctx.sleep(400);
    }
  };
  const errors = async (p: Page) => ev<string[]>(p, `(window.__errors||[]).map(e=>(e.where||'')+': '+(e.message||'')).slice(-12)`);

  try {
    // ================= host: title -> Play Together -> Host a new farm -> creator -> letter -> farm
    const A = await open('host');
    await ev(A, `(async()=>{const g=window.__game;for(const m of await g.save.list()) await g.save.delete(m.slot); await window.__title?.ctx.refreshSaves();})()`);
    await click(A, 'm.together');
    await click(A, 'h.new');
    await click(A, 'c.name');
    await A.keyboard.press('Control+A'); await A.keyboard.type('Ana');
    await click(A, 'pre.2'); // QA-COOP: a mouse click on a preset does not apply it (title) - Randomise does
    await click(A, 'c.random');
    await click(A, 'c.begin');
    for (let i = 0; i < 40; i++) {
      const st = await ev<string>(A, `window.__kernel.session.state+'|'+window.__game.net.mode`);
      if (st === 'playing|host') break;
      await A.keyboard.press('Enter'); await ctx.sleep(500);
    }
    await ctx.sleep(1500);
    const room = await ev<string>(A, `window.__game.net.getTransport().room`);
    note(`host: session ${await ev(A, 'window.__kernel.session.state')} mode ${await ev(A, 'window.__game.net.mode')} room ${room}`);
    await ev(A, `window.__game.ui.isOpen('title.coop') && window.__game.ui.close('title.coop')`);

    // ================= guests: title -> Play Together -> Join -> Change look -> preset -> code -> Join
    const guests: Page[] = [];
    for (let gi = 0; gi < GUESTS; gi++) {
      const mobile = gi === 0 && !!process.env.MOBILE;
      const B = await open(`guest${gi + 1}`, { mobile, lag: gi === 0 ? LAG : 0 });
      const tap = mobile;
      await click(B, 'm.together', tap);
      await click(B, 't.tabs#1', tap);
      await click(B, 'j.look', tap);
      await click(B, `pre.${3 + gi}`, tap);
      for (let k = 0; k <= gi + 1; k++) await click(B, 'c.random', tap);
      await click(B, 'c.name', tap);
      await B.keyboard.press('Control+A'); await B.keyboard.type(gi ? 'Cy' : 'Bo');
      await click(B, 'c.begin', tap);
      await ctx.sleep(600);
      note(`guest${gi + 1}: after look -> ${await ev(B, 'window.__game.ui.top')}`);
      if (await ev(B, 'window.__game.ui.top') !== 'title.together') await ev(B, `window.__title?.ctx.go('title.together',{tab:1})`);
      await ctx.sleep(300);
      for (let k = 0; k < 4 && !(await hit(B, 't.join')); k++) { note(`guest${gi + 1}: "Done" in Your Look returned to the HOST tab - clicking Join again`); await click(B, 't.tabs#1', tap); await ctx.sleep(300); }
      if (tap) for (const ch of room) await click(B, `k.${ch}`, true);
      else await B.keyboard.type(room);
      await ctx.sleep(300);
      await shot(B, `join-${gi + 1}`);
      const t0 = Date.now();
      await click(B, 't.join', tap);
      await B.waitForFunction(() => (window as unknown as W).__game.net.mode === 'guest' && (window as unknown as W).__kernel.session.state === 'playing', undefined, { timeout: 30000 });
      note(`guest${gi + 1}: joined in ${Date.now() - t0} ms as ${await ev(B, 'window.__game.net.localId')}`);
      guests.push(B);
    }
    const all = [A, ...guests];
    const B = guests[0]!;
    await ctx.sleep(2500);
    for (const p of all) await ev(p, `window.__game.ui.isOpen('title.coop') && window.__game.ui.close('title.coop')`);

    // ---- 1. arrival: everyone sees everyone (names, looks)
    const view = async (p: Page) => ev<{ me: string; map: string; avatars: { owner: string; sprite: string; map: string; x: number }[]; peers: { id: string; name: string; ping: number }[] }>(p, `(()=>{const g=window.__game;const me=g.player;const out=[];for(const m of g.world.loaded())for(const e of m.entities)if(e.kind==='player')out.push({owner:e.data.owner,sprite:e.sprite,map:m.id,x:Math.round(e.x)});return {me:me.id,map:me.entity.mapId,avatars:out,peers:g.net.peers}})()`);
    await side(all, '0-arrival-scenes', 'Both clients play their own arrival scene at once (local theatre)');
    for (const p of all) await calm(p);
    await ctx.sleep(1500);
    for (const p of all) await calm(p);
    for (const p of all) note(`view ${JSON.stringify(await view(p))}`);
    for (const p of all) note(`looks ${await ev<string>(p, `(()=>{const g=window.__game;const st=g.state.perPlayer('avatar',()=>({}));return g.players.all().map(pl=>{const v=st.of(pl.id).value;const sid='char.player.'+pl.id;return pl.id+': name='+v.name+' look='+JSON.stringify(v.look||null).slice(0,80)+' baked='+g.sprites.has(sid)+' sprite='+pl.entity.sprite;}).join(' || ')})()`)}`);
    
    await side(all, '1-arrival', 'Arrival on the farm: avatars, names, looks');

    // ---- 2. guest walks with real keys toward the host, tills with the hoe (C), host watches
    const hostPos = await ev<{ x: number; y: number }>(A, `({x:window.__game.player.entity.x,y:window.__game.player.entity.y})`);
    await B.evaluate((h) => { const g = (window as unknown as W).__game; g.world.teleport(g.player.entity, 'farm', h.x + 40, h.y + 32, 'left'); }, hostPos);
    await ctx.sleep(500);
    if (!process.env.MOBILE) {
      await B.keyboard.down('ArrowDown'); await ctx.sleep(600); await B.keyboard.up('ArrowDown');
      await ev(B, `(()=>{const g=window.__game;const s=g.player.inventory.slots.findIndex(s=>s&&s.id==='hoe_worn');if(s>=0&&s<12)g.net.call('player.hotbar',{slot:s});})()`);
      await ctx.sleep(400);
      for (let i = 0; i < 3; i++) { await B.keyboard.press('KeyC'); await ctx.sleep(700); }
    }
    await ctx.sleep(400);
    await side(all, '2-guest-tills', 'Guest walks (keys) and swings the hoe; the host sees the walk + swing');

    for (const p of all) await calm(p);
    // ---- 3. emotes / quick chat both ways
    await ev(B, `window.__game.net.call('title.emote',{emote:'love'})`).catch(() => null);
    await ev(A, `window.__game.net.call('title.emote',{phrase:0})`).catch(() => null);
    await ctx.sleep(500);
    await side(all, '3-emotes', 'Emote from the guest, quick chat from the host');

    // ---- 4. motion smoothness: host walks right for 2 s, guest samples the host avatar every 50 ms
    const hostId = await ev<string>(A, 'window.__game.net.localId');
    await B.evaluate((hid) => { const w = window as unknown as W & { __samples: number[] }; w.__samples = []; const t = setInterval(() => { const g = w.__game; for (const m of g.world.loaded()) for (const e of m.entities) if (e.kind === 'player' && e.data.owner === hid) w.__samples.push(e.x); }, 50); setTimeout(() => clearInterval(t), 3200); }, hostId);
    await A.keyboard.down('ArrowRight'); await ctx.sleep(2000); await A.keyboard.up('ArrowRight');
    await ctx.sleep(1400);
    const samples = await ev<number[]>(B, 'window.__samples');
    let back = 0, still = 0, jumps = 0;
    for (let i = 1; i < samples.length; i++) { const d = samples[i]! - samples[i - 1]!; if (d < -0.5) back++; if (Math.abs(d) < 0.01) still++; if (d > 12) jumps++; }
    metrics.smoothness = { samples: samples.length, backwards: back, stalls: still, jumps };
    note(`remote motion of the host seen by guest1: ${samples.length} samples, ${back} backwards, ${jumps} jumps >12px/50ms, ${still} stalls`);

    // ---- 5. action round trips from guest 1 (latency)
    const rtts = await ev<number[]>(B, `(async()=>{const g=window.__game;const out=[];for(let i=0;i<6;i++){const t=performance.now();await g.net.call('player.hotbar',{slot:i%3});out.push(Math.round(performance.now()-t));}return out;})()`);
    metrics.actionRtt = rtts;
    note(`guest1 action round trips (ms): ${rtts.join(', ')}`);
    metrics.netStats = await Promise.all(all.map((p) => ev(p, 'window.__game.net.getTransport().stats()')));

    // ---- 6. guest goes to the village, host stays on the farm
    await ev(B, `window.__game.world.travel('kettlewick',{spot:'from.terrace_road'})`);
    await ctx.sleep(2500);
    await side(all, '4-split-maps', 'Guest in Kettlewick, host on the farm (players chip shows the map)');

    // ---- 7. shared chest: host places + fills one, both open it
    const chest = await ev<{ uid: number; tx: number; ty: number } | null>(A, `(()=>{const g=window.__game;const m=g.world.map('farm');const e=g.player.entity;const tx=Math.floor(e.x/16),ty=Math.floor((e.y-1)/16)+2;for(let dx=0;dx<6;dx++){if(m.canPlace('furn.chest',tx+dx,ty)){const o=m.placeObject('furn.chest',tx+dx,ty,{items:[{id:'turnip',qty:9},{id:'radish',qty:4}]});return {uid:o.uid,tx:o.tx,ty:o.ty};}}return null;})()`);
    if (chest) {
      await B.evaluate((c) => { const g = (window as unknown as W).__game; g.world.travel('farm', { tx: c.tx + 1, ty: c.ty, facing: 'left' }); }, chest);
      await ctx.sleep(2500);
      await A.evaluate((c) => { const g = (window as unknown as W).__game; g.world.teleport(g.player.entity, 'farm', (c.tx - 1) * 16 + 8, c.ty * 16 + 14, 'right'); }, chest);
      await ctx.sleep(400);
      for (const p of [A, B]) await p.evaluate((c) => (window as unknown as W).__game.net.call('player.interact', { tx: c.tx, ty: c.ty }), chest).catch((e) => note(`chest interact: ${String(e)}`));
      await ctx.sleep(1200);
      await side(all, '5-chest', 'Both players have the same chest open');
      await ev(B, `window.__game.net.call('menu.transfer',{from:${chest.uid},slot:0,to:'self'})`).catch((e) => note(`transfer: ${String(e)}`));
      await ctx.sleep(800);
      await side(all, '6-chest-taken', 'Guest took the turnips: the host chest view updates live');
      for (const p of all) await ev(p, `window.__game.ui.isOpen('chest') && window.__game.ui.close('chest')`);
    }

    // ---- 8. bedtime: guest sleeps first -> host sees "waiting"; then host sleeps -> summary on both -> morning
    await ev(A, `window.__game.debug.run('time 2200')`);
    await ctx.sleep(800);
    await ev(B, `window.__game.net.call('player.sleep',{})`).catch((e) => note(`sleep: ${String(e)}`));
    await ctx.sleep(1500);
    note(`host toasts so far: ${await ev(A, `JSON.stringify((window.__game.ui.toasts?.list ?? window.__game.ui.toasts?.items ?? []).map(t=>t.text))`).catch(() => '?')}`);
    await side(all, '7-guest-asleep', 'Guest asleep (pose), host still up: "ready for bed" toast + asleep line');
    for (const p of guests.slice(1)) await ev(p, `window.__game.net.call('player.sleep',{})`).catch(() => null);
    await ev(A, `window.__game.net.call('player.sleep',{})`).catch((e) => note(`host sleep: ${String(e)}`));
    await ctx.sleep(4500);
    await side(all, '8-summary', 'Day summary on every client (co-op chips)');
    for (let i = 0; i < 4; i++) { for (const p of all) { if (await ev<boolean>(p, `window.__game.input.mode==='touch'`)) await calm(p); else await p.keyboard.press('Enter'); } await ctx.sleep(900); }
    for (let i = 0; i < 20; i++) { if (await ev<number>(B, 'window.__game.clock.dayIndex') >= 1) break; await ctx.sleep(1000); }
    await ctx.sleep(3000);
    // QA-COOP-16: Enter in normal play never opens the emote wheel (only the emote binding / button does)
    for (const p of guests) if (!(await ev<boolean>(p, `window.__game.input.mode==='touch'`))) { await p.keyboard.press('Enter'); await ctx.sleep(300); }
    for (const [i, p] of all.entries()) note(`after Enter in play, client ${i}: top=${await ev(p, 'window.__game.ui.top')} input=${await ev(p, 'window.__game.input.mode')}`);
    await side(all, '9-morning', 'Next morning on every client');

    // ---- 9. equality: shared stores on host vs guests
    const hash = (p: Page) => ev<Record<string, string>>(p, `(()=>{const h=window.__kernel.hub.snapshot(window.__game.net.localId);const o={};for(const [k,v] of Object.entries(h.shared))o[k]=JSON.stringify(v.value).length+':'+JSON.stringify(v.value).slice(0,40);return o;})()`);
    const hh = await hash(A);
    for (const [i, p] of guests.entries()) {
      const gh = await hash(p);
      const bad = Object.keys(hh).filter((k) => !['npc', 'clock', 'menu.viewers'].includes(k) && hh[k] !== gh[k]);
      note(`guest${i + 1} shared-store mismatches (excluding moving npc/clock): ${bad.length ? bad.join(', ') : 'none'}`);
      metrics[`mismatch${i + 1}`] = bad;
    }

    // ---- 10. host quits -> guests back to title with a message
    await ev(A, `window.__kernel.session.quitToTitle({save:true})`);
    await ctx.sleep(3500);
    for (const [i, p] of guests.entries()) note(`guest${i + 1} after host quit: session ${await ev(p, 'window.__kernel.session.state')} top ${await ev(p, 'window.__game.ui.top')} notice ${await ev(p, 'JSON.stringify(window.__title?.api?.notice ?? null)')}`);
    await side(all, '10-host-quit', 'Host quit: guests return to the title with a message');

    for (const [i, p] of all.entries()) metrics[`errors${i}`] = await errors(p);
  } finally {
    writeFileSync(`${OUT}/browser-${TAG}.json`, JSON.stringify({ metrics, notes }, null, 1));
    for (const c of ctxs) await c.close().catch(() => {});
  }
}
