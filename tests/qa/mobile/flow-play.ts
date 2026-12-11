// THUMBS TEST part B — the farm with touch only: stick, tap-to-walk, Use button, tap-on-tile, charge, hotbar tap,
// hotbar drag onto the world, swipe paging, pinch zoom (+ resize after pinch), two thumbs, left-handed layout,
// mailbox tap, Menu button → bag drag / long-press / tabs / close, rotate mid-game, app switch.
//   DEV=ip14,se npx tsx tools/shot.ts --url http://127.0.0.1:5420 --wait 0 --timeout 150000 --script tests/qa/mobile/flow-play.ts
import type { Page } from 'playwright-core';
import type { ShotCtx } from '../../../tools/shot';
import { CLEAN, DEVICES, deviceContext, ERRORS, sleep, Touch } from './lib';

const PROBE = `(() => { const g = window.__game; const p = g.player; const e = p.entity; const L = g.ui.touchControls.labels;
  return { x: Math.round(e.x), y: Math.round(e.y), tx: Math.floor(e.x/16), ty: Math.floor((e.y-1)/16), facing: e.facing, map: e.mapId,
    held: p.held && p.held.id, hot: p.hotbarIndex ?? null, energy: Math.round(p.energy), use: L.use, ok: L.useOk, act: L.interact,
    ws: g.renderer.view.scale, us: g.renderer.uiView.scale, uw: g.ui.w, uh: g.ui.h, top: g.ui.top, clock: g.clock.format ? g.clock.format() : null }; })()`;

export default async (ctx: ShotCtx): Promise<void> => {
  for (const id of (process.env.DEV ?? 'ip14').split(',')) {
    const d = DEVICES[id];
    const c = await deviceContext(ctx.browser, d);
    const page = await c.newPage();
    page.on('pageerror', (e) => console.log(`[${id}] PAGEERR ${e.message}`));
    try { await run(ctx, page, id); } catch (e) { console.log(`[${id}] FLOW FAILED: ${(e as Error).message}`); }
    await c.close();
  }
};

async function run(ctx: ShotCtx, page: Page, id: string): Promise<void> {
  const log = (...a: unknown[]) => console.log(`[${id}]`, ...a);
  const shot = async (n: string) => { await page.evaluate(CLEAN); await ctx.shot(`.scratch/qa-mobile/B-${id}-${n}.png`, page); };
  const side = process.env.SIDE ?? 'left';
  await page.goto(ctx.url(`map=farm&spot=start&time=0900&season=spring&weather=clear&seed=3&touch=1&give=turnip_seeds:10,radish_seeds:10,wood:20,stone:20`));
  await page.waitForFunction('window.__ready === true && window.__game.player && window.__game.player.entity', undefined, { timeout: 120000 });
  await sleep(2500);
  const t = await Touch.on(page);
  const P = () => t.ev<Record<string, unknown>>(PROBE);
  if (side === 'right') { await t.ev(`window.__game.settings.set('touch.stickSide','right')`); await sleep(300); }
  // set-up only: stand on open grass south of the house path (the start spot is on paving)
  await t.ev(`(()=>{ const g = window.__game; const e = g.player.entity; g.world.teleport(e, e.mapId, e.x, e.y + 16 * 4, 'down'); })()`);
  await sleep(500);
  let g = await t.geo();
  const L = await t.ev<{ stick: R; use: R; interact: R; menu: R; hotbar: R; stickZone: R }>(`JSON.parse(JSON.stringify(window.__game.ui.touchLayout))`);
  log('geo', JSON.stringify(g), 'layout', JSON.stringify(L));
  log('start', JSON.stringify(await P()));
  await shot('00-start');

  // 1) stick: thumb lands in the zone and drags right for 1 s
  const s0 = { x: L.stickZone.x + L.stickZone.w * 0.35, y: L.stickZone.y + L.stickZone.h * 0.6 };
  const before = await P();
  const sid = await t.down(s0.x * g.k, s0.y * g.k);
  for (let i = 1; i <= 6; i++) { await t.move([{ x: (s0.x + i * 4) * g.k, y: s0.y * g.k, id: sid }]); await sleep(20); }
  await sleep(1000);
  await shot('01-stick');
  await t.up();
  await sleep(200);
  const afterStick = await P();
  log('stick 1s →', Number(afterStick.x) - Number(before.x), 'px');

  // 2) quick tap in the stick zone = tap-to-walk (not the stick)
  const tw = { x: L.stickZone.x + 30, y: L.stickZone.y + 10 };
  await t.tapUi(tw.x, tw.y);
  await sleep(2200);
  log('tap-to-walk in stick zone →', JSON.stringify(await P()));
  // and a tap on the right half of the world
  await t.tapUi(g.uw * 0.62, g.uh * 0.45);
  await sleep(2200);
  const afterTap = await P();
  log('tap-to-walk right half →', JSON.stringify(afterTap));
  await shot('02-tapwalk');

  // 3) Use button with the hoe (slot 0), facing down
  await t.ev(`window.__game.net.call('player.hotbar', { slot: 0 })`);
  await sleep(200);
  const sid2 = await t.down((s0.x) * g.k, s0.y * g.k);
  await t.move([{ x: s0.x * g.k, y: (s0.y + 14) * g.k, id: sid2 }]); await sleep(120);
  await t.move([{ x: s0.x * g.k, y: s0.y * g.k, id: sid2 }]); await sleep(60);
  await t.up(); await sleep(200);
  const pre = await P();
  log('before Use', JSON.stringify(pre));
  await t.tapUi(L.use.x + L.use.w / 2, L.use.y + L.use.h / 2, 90);
  await sleep(900);
  const soilAt = async (tx: number, ty: number) => t.ev<boolean>(`!!window.__game.world.map(window.__game.player.entity.mapId).getTile('soil', ${tx}, ${ty})`);
  log('Use → soil below?', await soilAt(Number(pre.tx), Number(pre.ty) + 1), JSON.stringify(await P()));
  await shot('03-use');

  // 4) tap-on-tile: the tile to the right of the player (within reach)
  const p4 = await P();
  const tgt = await t.ev<{ x: number; y: number }>(`window.__game.renderer.worldToUi(${(Number(p4.tx) + 1) * 16 + 8}, ${Number(p4.ty) * 16 + 8})`);
  await t.tapUi(tgt.x, tgt.y);
  await sleep(1000);
  log('tap-on-tile right → soil?', await soilAt(Number(p4.tx) + 1, Number(p4.ty)));
  await shot('04-taptile');

  // 5) charge: hold Use for 1.6 s
  const e0 = Number((await P()).energy);
  await t.tapUi(L.use.x + L.use.w / 2, L.use.y + L.use.h / 2, 1600);
  await sleep(1200);
  log('charge hold 1.6 s → energy', e0, '→', (await P()).energy);
  await shot('05-charge');

  // 6) hotbar: tap slot 2, slot 5
  for (const i of [2, 5]) {
    const h = await t.tap(`hb${i}`);
    await sleep(300);
    log(`tap hb${i}`, h ? `${Math.round(h.w)}x${Math.round(h.h)} ui = ${Math.round(h.w * g.k)}x${Math.round(h.h * g.k)} css` : 'missing', '→ held', (await P()).held);
  }
  // 6b) swipe the hotbar to page 2 (narrow screens) and back
  const hb = L.hotbar;
  await t.dragUi(hb.x + hb.w * 0.7, hb.y + hb.h / 2, hb.x + hb.w * 0.2, hb.y + hb.h / 2, 8, 25);
  await sleep(400);
  const page2 = await t.find('hb6');
  log('after swipe left: hb6 visible?', !!page2);
  await shot('06-hotbar-swipe');
  await t.dragUi(hb.x + hb.w * 0.2, hb.y + hb.h / 2, hb.x + hb.w * 0.7, hb.y + hb.h / 2, 8, 25);
  await sleep(400);

  // 7) drag seeds from the hotbar onto the tilled tile (slot of radish_seeds)
  const seedSlot = await t.ev<number>(`window.__game.player.inventory.slots.findIndex(s => s && s.id === 'radish_seeds')`);
  log("pos before drag", JSON.stringify(await P()));
  const seedsBefore = await t.ev<number>(`window.__game.player.inventory.count('radish_seeds')`);
  const hbHit = seedSlot >= 0 && seedSlot < 12 ? await t.find(`hb${seedSlot}`) : null;
  log('seed slot', seedSlot, 'hit', JSON.stringify(hbHit));
  if (hbHit) {
    const to = await t.ev<{ x: number; y: number }>(`window.__game.renderer.worldToUi(${Number(pre.tx) * 16 + 8}, ${(Number(pre.ty) + 1) * 16 + 8})`);
    const fid = await t.dragUi(hbHit.x + hbHit.w / 2, hbHit.y + hbHit.h / 2, to.x, to.y, 14, 30, true);
    await sleep(200);
    await shot('07-drag-ghost');
    void fid;
    await t.up();
    await sleep(1000);
    log('drag seeds → world: seeds', seedsBefore, '→', await t.ev(`window.__game.player.inventory.count('radish_seeds')`), 'held', (await P()).held);
  }
  // 7b) drag from the hotbar and release over the hotbar again (cancel)
  if (hbHit) {
    await t.dragUi(hbHit.x + hbHit.w / 2, hbHit.y + hbHit.h / 2, hbHit.x + hbHit.w / 2, hbHit.y - 30, 8, 25, true);
    await sleep(100);
    await t.move([{ x: (hbHit.x + hbHit.w / 2) * g.k, y: (hbHit.y + hbHit.h / 2) * g.k, id: 0 }]).catch(() => {});
    await t.up();
    await sleep(500);
    log('drag cancelled back on hotbar: seeds', await t.ev(`window.__game.player.inventory.count('radish_seeds')`), 'errors', JSON.stringify(await t.ev(ERRORS)));
  }

  // 8) pinch zoom in and out; then resize the viewport (does zoom / UI scale reset?)
  log('before pinch', JSON.stringify(await P()));
  const pc = { x: g.vw * 0.66, y: g.vh * 0.4 }; // right of the stick zone
  for (const [label, ms] of [['slow 40ms/step', 40], ['normal 16ms/step', 16], ['fast 6ms/step', 6]] as const) {
    const pos0 = await P();
    await t.pinch(pc.x, pc.y, 40, 130, 12, ms);
    await sleep(400);
    const p1 = await P();
    log(`pinch spread (${label}): ws ${pos0.ws} → ${p1.ws}; player moved ${Number(p1.x) - Number(pos0.x)},${Number(p1.y) - Number(pos0.y)}`);
    if (p1.ws !== pos0.ws) { await shot('08-pinch-in'); await t.pinch(pc.x, pc.y, 130, 40, 12, ms); await sleep(400); log(`  pinch close: ws → ${(await P()).ws}`); }
  }
  // a pinch whose left finger lands in the stick zone
  const pz = await P();
  await t.pinch(g.vw * 0.36, g.vh * 0.5, 40, 130, 12, 16);
  await sleep(400);
  const pz1 = await P();
  log(`pinch with a finger in the stick zone: ws ${pz.ws} → ${pz1.ws}, player moved ${Number(pz1.x) - Number(pz.x)},${Number(pz1.y) - Number(pz.y)}`);
  await shot('08-pinch-out');
  await page.setViewportSize({ width: Math.round(g.vw * 0.8), height: g.vh });
  await sleep(700);
  log('after resize to 80% width', JSON.stringify(await P()));
  await page.setViewportSize({ width: g.vw, height: g.vh });
  await sleep(700);
  log('back to full size', JSON.stringify(await P()));

  // 9) two thumbs: stick + hold Use at the same time
  g = await t.geo();
  await t.ev(`window.__game.net.call('player.hotbar', { slot: 0 })`);
  const a = { x: s0.x * g.k, y: s0.y * g.k, id: 301 }, u = { x: (L.use.x + L.use.w / 2) * g.k, y: (L.use.y + L.use.h / 2) * g.k, id: 302 };
  await t.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...a, radiusX: 6, radiusY: 6, force: 1 }] });
  await sleep(40);
  await t.move([{ x: a.x + 50, y: a.y, id: a.id }]);
  await t.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: a.x + 50, y: a.y, id: a.id, radiusX: 6, radiusY: 6, force: 1 }, { ...u, radiusX: 6, radiusY: 6, force: 1 }] });
  await sleep(900);
  await shot('09-two-thumbs');
  log('two thumbs', JSON.stringify(await P()));
  await t.up(); await sleep(300);

  // 10) mailbox: tap it (walk adjacent + interact)
  const mb = await t.ev<{ ux: number; uy: number } | null>(`(()=>{ const g = window.__game; const m = g.world.map(g.player.entity.mapId); const o = m.objectsOf ? m.objectsOf('mailbox')[0] : null; if (!o) return null; const u = g.renderer.worldToUi(o.tx*16+8, o.ty*16+8); return { ux: u.x, uy: u.y }; })()`);
  if (mb) { await t.tapUi(mb.ux, mb.uy); await sleep(3000); log('tap mailbox →', JSON.stringify(await P())); await shot('10-mailbox'); await t.ev(`(()=>{ const ui = window.__game.ui; while (ui.top) ui.close(); })()`); await sleep(400); }

  // 11) Menu button → bag; long-press a slot; drag a slot to another; tabs; scroll; close button
  await t.tapUi(L.menu.x + L.menu.w / 2, L.menu.y + L.menu.h / 2);
  await sleep(900);
  log('menu button →', await t.ev('window.__game.ui.top'));
  await shot('11-menu');
  const slots = (await t.hits()).filter((h) => /bag:\d+$/.test(h.key) || /:\d+$/.test(h.id));
  log('menu slot hits', slots.length, slots.slice(0, 3).map((h) => `${h.key} ${Math.round(h.w)}x${Math.round(h.h)}`).join(' | '));
  const s1 = slots.find((h) => /:0$/.test(h.id)), s2 = slots.find((h) => /:20$/.test(h.id));
  if (s1) { await t.longPress(s1.key, 750); await sleep(100); await shot('11b-longpress'); }
  if (s1 && s2) {
    const id0 = await t.ev<string>(`(window.__game.player.inventory.slots[0]||{}).id`);
    await t.dragUi(s1.x + s1.w / 2, s1.y + s1.h / 2, s2.x + s2.w / 2, s2.y + s2.h / 2, 12, 30);
    await sleep(600);
    log('drag slot0→20:', id0, '→ slot20 now', await t.ev(`(window.__game.player.inventory.slots[20]||{}).id`));
    await shot('11c-dragged');
    await t.dragUi(s2.x + s2.w / 2, s2.y + s2.h / 2, s1.x + s1.w / 2, s1.y + s1.h / 2, 12, 30);
    await sleep(400);
  }
  const tabs = (await t.hits()).filter((h) => /tabs#\d+$/.test(h.key) || /^tab\./.test(h.id));
  log('menu tabs', tabs.length, tabs.map((h) => `${h.id} ${Math.round(h.w)}x${Math.round(h.h)}`).join(' | '));
  for (let i = 0; i < tabs.length; i++) {
    const tb = (await t.hits()).filter((h) => /tabs#\d+$/.test(h.key) || /^tab\./.test(h.id))[i];
    if (!tb) continue;
    await t.tapUi(tb.x + tb.w / 2, tb.y + tb.h / 2);
    await sleep(700);
    await shot(`12-tab${i}`);
  }
  const close = await t.find(/close/);
  log('close button', JSON.stringify(close));
  if (close) { await t.tapUi(close.x + close.w / 2, close.y + close.h / 2); await sleep(600); }
  log('after close', await t.ev('window.__game.ui.top'));

  // 12) app switch: hide the page for 5 s (clock must not jump; input not stuck)
  const c0 = await t.ev<string>(`window.__game.clock.format()`);
  const sid3 = await t.down(s0.x * g.k, s0.y * g.k);
  await t.move([{ x: (s0.x + 20) * g.k, y: s0.y * g.k, id: sid3 }]); await sleep(300);
  await t.cdp.send('Emulation.setFocusEmulationEnabled', { enabled: false }).catch(() => {});
  await page.evaluate(`(()=>{ Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('blur')); })()`);
  await sleep(5000);
  const audioHidden = await t.ev<string | null>(`(()=>{ try { const a = window.__game.audio; return a && a.ctx ? a.ctx.state : (a && a.context ? a.context.state : null); } catch { return null; } })()`);
  await page.evaluate(`(()=>{ Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('focus')); })()`);
  await sleep(600);
  const pA = await P();
  await sleep(600);
  const pB = await P();
  log('app switch: clock', c0, '→', await t.ev(`window.__game.clock.format()`), 'audio while hidden', audioHidden, 'moving after return?', pA.x !== pB.x, JSON.stringify(pB));
  await t.up();

  // 13) rotate to portrait mid-game and back
  await page.setViewportSize({ width: g.vh, height: g.vw });
  await sleep(900);
  await shot('13-portrait');
  log('portrait', JSON.stringify(await P()), 'rotate notice', await t.ev('window.__game.ui.touchControls.portrait'));
  await page.setViewportSize({ width: g.vw, height: g.vh });
  await sleep(900);
  log('landscape again', JSON.stringify(await P()));
  await shot('14-landscape-again');
  log('errors', JSON.stringify(await t.ev(ERRORS)));
}

interface R { x: number; y: number; w: number; h: number }
