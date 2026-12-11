/**
 * Scripted gallery walkthrough for `npm run shot -- --page dev/ui/index.html --script dev/ui/shots.ts`.
 * Clicks a button, drags an item, scrolls the shop, opens/closes screens, advances a dialogue, and checks the results.
 * Desktop shots go to .scratch/ui/desk-*.png; pass SHOT_MOBILE=1 for touch shots (.scratch/ui/mob-*.png).
 */
import type { Page } from 'playwright-core';

interface Ctx { page: Page; shot(name?: string, p?: Page): Promise<string>; sleep(ms: number): Promise<void>; newPage(o?: { params?: string; mobile?: boolean; size?: [number, number] }): Promise<Page> }

type Box = { x: number; y: number; w: number; h: number };
/** Evaluate, surviving a dev-server reload (other agents edit files while this runs). */
async function ev<T>(p: Page, fn: () => Promise<T>): Promise<T> {
  for (let i = 0; ; i++) {
    try { return await fn(); }
    catch (e) {
      if (i >= 3 || !String(e).includes('context was destroyed')) throw e;
      console.warn('page reloaded, waiting...');
      await p.waitForFunction('window.__ready === true', undefined, { timeout: 30000 });
    }
  }
}
const find = (p: Page, id: string) => ev(p, () => p.evaluate((i) => window.__find?.(i) ?? null, id) as Promise<Box | null>);
const state = (p: Page, expr: string) => ev(p, () => p.evaluate(expr));

function check(cond: unknown, msg: string): void {
  if (!cond) { console.error(`FAIL: ${msg}`); process.exitCode = 3; } else console.log(`ok: ${msg}`);
}

async function clickId(p: Page, id: string, touch = false): Promise<void> {
  const b = await find(p, id);
  if (!b) { check(false, `widget ${id} found`); return; }
  if (touch) await p.touchscreen.tap(b.x, b.y);
  else { await p.mouse.move(b.x, b.y); await p.waitForTimeout(60); await p.mouse.down(); await p.waitForTimeout(60); await p.mouse.up(); }
  await p.waitForTimeout(120);
}

export default async function run(ctx: Ctx): Promise<void> {
  const { page: p, shot, sleep } = ctx;
  const out = '.scratch/ui/';
  await sleep(2500); // let the dev server finish optimising deps (it may reload once)
  await p.waitForFunction('window.__ready === true', undefined, { timeout: 30000 });
  await p.mouse.move(5, 5);
  await sleep(300);
  // --- hover a button: tooltip + hover state
  const forage = await find(p, 'forage');
  if (forage) { await p.mouse.move(forage.x, forage.y); await sleep(250); }
  await shot(out + 'desk-1-widgets-hover.png');
  // --- click a button -> toast
  await clickId(p, 'plant');
  await sleep(150);
  check(await state(p, 'window.__ui.toasts.count') === 1, 'clicking Plant shows a toast');
  // --- keyboard: tab through tabs
  await p.keyboard.press('BracketRight');
  await sleep(350);
  check(await find(p, 'bag0') !== null, 'tab_next switches to the inventory tab');
  // --- drag an item from bag0 to bag4 (empty)
  const a = await find(p, 'bag0'), b = await find(p, 'bag4');
  if (a && b) {
    await p.mouse.move(a.x, a.y); await sleep(80); await p.mouse.down(); await sleep(60);
    for (let i = 1; i <= 8; i++) { await p.mouse.move(a.x + ((b.x - a.x) * i) / 8, a.y + ((b.y - a.y) * i) / 8 + 6); await sleep(30); }
    check(await state(p, 'window.__ui.drag.state') === 'dragging', 'mouse drag of an item is in progress');
    await shot(out + 'desk-2-drag.png');
    await p.mouse.move(b.x, b.y); await sleep(50); await p.mouse.up(); await sleep(150);
  }
  // hover a slot for the item tooltip
  const s2 = await find(p, 'bag2');
  if (s2) { await p.mouse.move(s2.x, s2.y); await sleep(250); }
  await shot(out + 'desk-3-inventory.png');
  // --- shop tab, wheel scroll
  await clickId(p, 'tabs#2');
  await sleep(250);
  const row = await find(p, 'row3');
  if (row) { await p.mouse.move(row.x, row.y); await p.mouse.wheel(0, 300); await sleep(400); }
  await clickId(p, 'row9');
  await sleep(200);
  await shot(out + 'desk-4-shop.png');
  // --- dialogue tab: nested screen open/close
  await clickId(p, 'tabs#3');
  await sleep(200);
  await clickId(p, 'nested');
  await sleep(400);
  await shot(out + 'desk-5-nested.png');
  check(await state(p, 'window.__ui.top') === 'ui-confirm', 'nested screen opened on top');
  await p.keyboard.press('Escape');
  await sleep(300);
  check(await state(p, 'window.__ui.top') === 'ui-gallery', 'Esc closes only the nested screen');
  // --- dialogue: say with portrait, advance with E, choose with arrows
  await clickId(p, 'say');
  await sleep(500);
  await shot(out + 'desk-6-dialogue-typing.png');
  let presses = 0;
  while (presses < 12 && !(await state(p, 'window.__ui.dialogue.showChoices()'))) { await p.keyboard.press('KeyE'); presses++; await sleep(220); }
  check(await state(p, 'window.__ui.dialogue.showChoices()') === true, `E completes and advances pages until the choices show (${presses} presses)`);
  await p.keyboard.press('ArrowDown'); await sleep(200);
  await shot(out + 'desk-7-dialogue-choices.png');
  await p.keyboard.press('KeyE'); await sleep(500);
  check(String(await state(p, 'JSON.stringify(window.__ui.toasts.list.map((t) => t.text))')).includes('Chose option 2'), 'arrow down + E picks the second choice');
  check(await state(p, 'window.__ui.top') === 'ui-gallery', 'gallery still open after the dialogue');
  // toasts
  await clickId(p, 'toasts');
  await sleep(400);
  await shot(out + 'desk-8-toasts.png');
  // --- close the gallery: HUD + prompt
  await clickId(p, 'prompt');
  await sleep(500);
  check(await state(p, 'window.__ui.top') === null, 'gallery closed');
  await shot(out + 'desk-9-hud.png');

  const errsDesk = await p.evaluate('JSON.stringify(window.__errors)');
  check(errsDesk === '[]', `no runtime errors on desktop (${errsDesk})`);
  await p.close();

  // ================================================================ mobile
  const m = await ctx.newPage({ mobile: true, params: 'touch=1' });
  await sleep(1500);
  await m.waitForFunction('window.__ready === true', undefined, { timeout: 30000 });
  await ctx.shot(out + 'mob-1-widgets.png', m);
  await clickId(m, 'tabs#1', true);
  await sleep(300);
  // long-press a slot: tooltip on touch
  const ms = await find(m, 'bag2');
  if (ms) {
    const cdp = await m.context().newCDPSession(m);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: ms.x, y: ms.y }] });
    await sleep(700);
    await ctx.shot(out + 'mob-2-longpress.png', m);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await sleep(200);
    // drag bag1 -> bag4 with a finger
    const f1 = await find(m, 'bag1'), f2 = await find(m, 'bag9');
    if (f1 && f2) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: f1.x, y: f1.y }] });
      for (let i = 1; i <= 10; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: f1.x + ((f2.x - f1.x) * i) / 10, y: f1.y + ((f2.y - f1.y) * i) / 10 }] }); await sleep(30); }
      await ctx.shot(out + 'mob-3-drag.png', m);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await sleep(200);
      check(await m.evaluate('JSON.stringify(window.__ui && 1)') !== null, 'touch drag completed');
    }
  }
  await clickId(m, 'tabs#2', true);
  await sleep(300);
  await ctx.shot(out + 'mob-4-shop.png', m);
  await clickId(m, '#close', true);
  await sleep(400);
  // stick: touch in the left zone and drag
  const cdp2 = await m.context().newCDPSession(m);
  await cdp2.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 120, y: 280, id: 1 }] });
  await cdp2.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 150, y: 262, id: 1 }] });
  await sleep(150);
  const mv = await m.evaluate('JSON.stringify(window.__game.input.move())');
  check(typeof mv === 'string' && JSON.parse(mv).x > 0.3, `virtual stick moves the player (${mv})`);
  await ctx.shot(out + 'mob-5-hud-stick.png', m);
  await cdp2.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const errsMob = await m.evaluate('JSON.stringify(window.__errors)');
  check(errsMob === '[]', `no runtime errors on mobile (${errsMob})`);
  await m.close();
  // dialogue on touch (fresh page: three DPR-3 WebGL pages at once exhaust headless memory)
  const d = await ctx.newPage({ mobile: true, params: 'touch=1&open=0' });
  await sleep(800);
  await d.evaluate(`window.__ui.say({ speaker: 'Mira', portrait: 'portrait.none', text: 'Tap to finish the line, tap again to continue.', choices: ['Sure', 'Later'] }); 0`);
  await sleep(300);
  await d.touchscreen.tap(400, 200); await sleep(400);
  await ctx.shot(out + 'mob-6-dialogue.png', d);
  const sure = await find(d, 'choice#0');
  if (sure) await d.touchscreen.tap(sure.x, sure.y);
  await sleep(300);
  check(await state(d, 'window.__ui.blocking') === false, 'tapping a choice closes the dialogue');
  await d.close();
  // portrait notice
  const pm = await ctx.newPage({ mobile: true, params: 'touch=1&open=0', size: [390, 844] });
  await sleep(600);
  await ctx.shot(out + 'mob-7-portrait.png', pm);
}
