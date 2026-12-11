// Orientation + lifecycle on a phone: rotate (portrait and back) mid-menu, mid-dialogue, mid-fishing, mid-cutscene,
// mid-day-summary; DPR change; standalone display-mode (home-screen launch) shows the title; safe-area insets
// (iPhone 14 notch) with the touch controls; left-handed layout.
//   DEV=ip14 npx tsx tools/shot.ts --url http://127.0.0.1:5420 --wait 0 --timeout 200000 --script tests/qa/mobile/lifecycle.ts
import type { Page } from 'playwright-core';
import type { ShotCtx } from '../../../tools/shot';
import { CLEAN, DEVICES, deviceContext, ERRORS, setSafeArea, sleep, Touch } from './lib';

const STATE = `(()=>{ const g = window.__game; let fish = null; try { const f = g.systems.has('fishing') ? g.systems.get('fishing') : null; fish = f && (f.phase ?? f.state ?? (f.active ? 'active' : null)); } catch {}
  let scene = null; try { const c = g.systems.has('cutscenes') ? g.systems.get('cutscenes') : null; scene = c ? !!c.playing : null; } catch {}
  return { top: g.ui.top, dlg: !!(g.ui.dialogue && g.ui.dialogue.active), uw: g.ui.w, uh: g.ui.h, us: g.renderer.uiView.scale, ws: g.renderer.view.scale, portrait: g.ui.touchControls.portrait, fish, scene, clock: g.clock.format(), errors: (window.__errors||[]).length }; })()`;

export default async (ctx: ShotCtx): Promise<void> => {
  const id = process.env.DEV ?? 'ip14';
  const d = DEVICES[id];
  const cases: [string, string, string, string?][] = [
    ['menu', 'scenario=qa-ui-atlas&seed=1&view=bag&touch=1&settle=1', 'window.__scenarioDone === true'],
    ['dialogue', 'scenario=qa-ui-atlas&seed=1&view=dialogue&touch=1&settle=1', 'window.__scenarioDone === true'],
    ['fishing', 'scenario=fish-phase&seed=1&at=fight&touch=1', 'window.__scenarioDone === true'],
    ['cutscene', 'scenario=rite-scene&seed=1&scene=dev.walk&at=3&touch=1', 'window.__scenarioDone === true'],
    ['day-summary', 'scenario=day-summary&seed=1&touch=1', 'window.__scenarioDone === true'],
  ];
  for (const [name, params, ready] of process.env.SKIP_ROT === '1' ? [] : cases) {
    const c = await deviceContext(ctx.browser, d);
    const page = await c.newPage();
    page.on('pageerror', (e) => console.log(`[${id}] ${name} PAGEERR ${e.message}`));
    await page.goto(ctx.url(params));
    try { await page.waitForFunction(ready, undefined, { timeout: 200000 }); } catch { console.log(`[${id}] ${name}: never ready`); await c.close(); continue; }
    await sleep(800);
    const t = await Touch.on(page);
    const s0 = await t.ev(STATE);
    await rotate(page, d.h, d.w); await sleep(900);
    const s1 = await t.ev(STATE);
    await page.evaluate(CLEAN); await ctx.shot(`.scratch/qa-mobile/L-${id}-${name}-portrait.png`, page);
    await rotate(page, d.w, d.h); await sleep(900);
    const s2 = await t.ev(STATE);
    await page.evaluate(CLEAN); await ctx.shot(`.scratch/qa-mobile/L-${id}-${name}-back.png`, page);
    console.log(`[${id}] rotate mid-${name}:\n   before ${JSON.stringify(s0)}\n   portrait ${JSON.stringify(s1)}\n   after ${JSON.stringify(s2)}\n   errors ${JSON.stringify(await t.ev(ERRORS))}`);
    await c.close();
  }

  // DPR change (e.g. moving a window between screens / browser zoom) on the farm
  {
    const c = await deviceContext(ctx.browser, d);
    const page = await c.newPage();
    await page.goto(ctx.url('map=farm&spot=start&time=1000&touch=1&seed=1'));
    await page.waitForFunction('window.__ready === true', undefined, { timeout: 200000 });
    await sleep(1000);
    const t = await Touch.on(page);
    const a = await t.ev(STATE);
    await t.cdp.send('Emulation.setDeviceMetricsOverride', { width: d.w, height: d.h, deviceScaleFactor: 2, mobile: true });
    await sleep(900);
    const b = await t.ev(STATE);
    await page.evaluate(CLEAN); await ctx.shot(`.scratch/qa-mobile/L-${id}-dpr2.png`, page);
    console.log(`[${id}] DPR ${d.dpr} -> 2: ${JSON.stringify(a)} -> ${JSON.stringify(b)}`);
    // safe-area insets (notch left + home indicator) with the touch controls, then left-handed
    await t.cdp.send('Emulation.setDeviceMetricsOverride', { width: d.w, height: d.h, deviceScaleFactor: d.dpr, mobile: true });
    await sleep(600);
    await page.evaluate(CLEAN); await ctx.shot(`.scratch/qa-mobile/L-${id}-noinsets.png`, page);
    const ok = await setSafeArea(t.cdp, d.insets ?? { left: 47, right: 47, top: 0, bottom: 21 });
    await sleep(1200);
    const lay = await t.ev(`(()=>{ const u = window.__game.ui; return { insets: u.insets, safe: { ...u.safe }, use: { ...u.touchLayout.use }, menu: { ...u.touchLayout.menu }, stick: { ...u.touchLayout.stick }, hotbar: { ...u.touchLayout.hotbar }, w: u.w, h: u.h }; })()`);
    console.log(`[${id}] safe-area override ${ok}: ${JSON.stringify(lay)}`);
    await page.evaluate(CLEAN); await ctx.shot(`.scratch/qa-mobile/L-${id}-insets.png`, page);
    await t.ev(`window.__game.systems.get('menu').open('bag')`); await sleep(900);
    await page.evaluate(CLEAN); await ctx.shot(`.scratch/qa-mobile/L-${id}-insets-bag.png`, page);
    await t.ev(`window.__game.ui.close()`); await sleep(400);
    await t.ev(`window.__game.settings.set('touch.stickSide','right')`); await sleep(600);
    const lh = await t.ev(`(()=>{ const L = window.__game.ui.touchLayout; return { stickZone: { ...L.stickZone }, use: { ...L.use }, menu: { ...L.menu } }; })()`);
    console.log(`[${id}] left-handed layout: ${JSON.stringify(lh)}`);
    await page.evaluate(CLEAN); await ctx.shot(`.scratch/qa-mobile/L-${id}-lefthanded.png`, page);
    // a thumb on the right half now drives the stick
    const L = lh as { stickZone: { x: number; y: number; w: number; h: number } };
    const g = await t.geo();
    const p0 = await t.ev<{ x: number }>(`({ x: window.__game.player.entity.x })`);
    const sx = (L.stickZone.x + L.stickZone.w * 0.5) * g.k, sy = (L.stickZone.y + L.stickZone.h * 0.5) * g.k;
    const fid = await t.down(sx, sy);
    for (let i = 1; i <= 5; i++) { await t.move([{ x: sx - i * 8, y: sy, id: fid }]); await sleep(20); }
    await sleep(800); await t.up();
    const p1 = await t.ev<{ x: number }>(`({ x: window.__game.player.entity.x })`);
    console.log(`[${id}] left-handed stick (right thumb drags left) moved x by ${Math.round(p1.x - p0.x)}`);
    await t.ev(`window.__game.settings.set('touch.stickSide','left')`);
    await c.close();
  }

  // home-screen launch: display-mode standalone → the title shows (no debug params)
  {
    const c = await deviceContext(ctx.browser, d);
    const page = await c.newPage();
    const cdp = await c.newCDPSession(page);
    await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'display-mode', value: 'standalone' }] });
    await page.goto(ctx.url(''));
    await page.waitForFunction('window.__ready === true', undefined, { timeout: 200000 });
    await sleep(3500);
    const st = await page.evaluate(`({ standalone: matchMedia('(display-mode: standalone)').matches, top: window.__game.ui.top })`);
    console.log(`[${id}] standalone launch: ${JSON.stringify(st)}`);
    await page.evaluate(CLEAN); await ctx.shot(`.scratch/qa-mobile/L-${id}-standalone-title.png`, page);
    await c.close();
  }
};

async function rotate(page: Page, w: number, h: number): Promise<void> {
  await page.setViewportSize({ width: w, height: h });
  await page.evaluate(`window.dispatchEvent(new Event('orientationchange'))`);
}
