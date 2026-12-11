// THUMBS TEST part C — screens driven by touch only: shop (stepper + buy), workbench (stepper + craft), day summary
// (tap to dismiss), dialogue (tap to advance, tap a choice), fishing (hold right half to reel), depths (dodge button).
//   DEV=se,ip14 npx tsx tools/shot.ts --url http://127.0.0.1:5420 --wait 0 --timeout 200000 --script tests/qa/mobile/flow-screens.ts
import type { Page } from 'playwright-core';
import type { ShotCtx } from '../../../tools/shot';
import { CLEAN, DEVICES, deviceContext, ERRORS, sleep, Touch } from './lib';

export default async (ctx: ShotCtx): Promise<void> => {
  for (const id of (process.env.DEV ?? 'se').split(',')) {
    const d = DEVICES[id];
    const open = async (params: string, ready = 'window.__scenarioDone === true'): Promise<{ page: Page; t: Touch; close(): Promise<void> }> => {
      const c = await deviceContext(ctx.browser, d);
      const page = await c.newPage();
      page.on('pageerror', (e) => console.log(`[${id}] PAGEERR ${e.message}`));
      await page.goto(ctx.url(params));
      await page.waitForFunction(ready, undefined, { timeout: 200000 });
      await sleep(900);
      return { page, t: await Touch.on(page), close: () => c.close() };
    };
    const shot = async (page: Page, n: string) => { await page.evaluate(CLEAN); await ctx.shot(`.scratch/qa-mobile/D-${id}-${n}.png`, page); };
    const log = (...a: unknown[]) => console.log(`[${id}]`, ...a);

    // shop: stepper + buy
    { const { page, t, close } = await open('scenario=shop-buy&seed=1&touch=1');
      const money = () => t.ev<number>('window.__game.wallet.money');
      const m0 = await money();
      const plus = await t.tap(/\/plus$/); await sleep(250); await t.tap(/\/plus$/); await sleep(250);
      await shot(page, 'shop-stepper');
      const buy = await t.tap(/\/buy$/); await sleep(900);
      log(`shop: plus ${plus ? `${plus.w}x${plus.h}` : 'missing'}, buy ${buy ? `${buy.w}x${buy.h}` : 'missing'}; chimes ${m0} -> ${await money()}`);
      // long-press an item row for details
      const row = (await t.hits()).find((h) => /goods|row|item/.test(h.id) && h.w > 60);
      if (row) { await t.tapUi(row.x + row.w / 2, row.y + row.h / 2, 750); await sleep(200); await shot(page, 'shop-longpress'); }
      await close(); }

    // workbench: craft by touch
    { const { page, t, close } = await open('scenario=qa-ui-atlas&seed=1&view=craft-workbench&touch=1&settle=1');
      const w0 = await t.ev<number>(`window.__game.player.inventory.count('wood')`);
      await t.tap(/\/plus$/); await sleep(250);
      const cr = await t.tap(/\/craft$/); await sleep(1200);
      await shot(page, 'craft');
      log(`workbench: craft ${cr ? `${cr.w}x${cr.h}` : 'missing'}; wood ${w0} -> ${await t.ev(`window.__game.player.inventory.count('wood')`)}`);
      await close(); }

    // dialogue: tap to finish the line, tap a choice
    { const { page, t, close } = await open('scenario=qa-ui-atlas&seed=1&view=dialogue&touch=1&settle=1');
      const g = await t.geo();
      await t.tapUi(g.uw / 2, g.uh - 30); await sleep(500);
      await shot(page, 'dialogue-choices');
      const hs = (await t.hits()).filter((h) => /^dlg\//.test(h.key) && !/#panel/.test(h.key));
      log(`dialogue: choice widgets ${hs.map((h) => `${h.id} ${Math.round(h.w)}x${Math.round(h.h)} (${Math.round(h.h * g.k)} css tall)`).join(' | ')}`);
      if (hs[1]) { await t.tapUi(hs[1].x + hs[1].w / 2, hs[1].y + hs[1].h / 2); await sleep(500); }
      log(`dialogue: active after choice tap = ${await t.ev(`!!(window.__game.ui.dialogue && window.__game.ui.dialogue.active)`)}`);
      await close(); }

    // day summary: tap to dismiss
    { const { page, t, close } = await open('scenario=day-summary&seed=1&touch=1');
      await sleep(1500);
      await shot(page, 'day-summary');
      const top0 = await t.ev('window.__game.ui.top');
      const g = await t.geo();
      for (let i = 0; i < 3 && await t.ev('window.__game.ui.top') === top0; i++) { await t.tapUi(g.uw / 2, g.uh / 2); await sleep(900); }
      const nb = await t.find(/\/next$/);
      log(`day summary: next button ${nb ? `${Math.round(nb.w)}x${Math.round(nb.h)} ui` : 'missing'}`);
      for (let i = 0; i < 4 && await t.ev('window.__game.ui.top') === top0; i++) { await t.tap(/\/next$/); await sleep(1500); }
      log(`day summary: ${top0} -> ${await t.ev('window.__game.ui.top')} after taps`);
      await close(); }

    // fishing: hold the right half during the fight
    { const { page, t, close } = await open('scenario=fish-phase&seed=1&at=fight&touch=1');
      const g = await t.geo();
      await shot(page, 'fish-fight');
      const tension = `(()=>{ try { const f = window.__game.systems.get('fishing'); const s = f.fight || f.state || f.session || null; return s ? JSON.stringify(Object.fromEntries(Object.entries(s).filter(([k, v]) => typeof v === 'number').slice(0, 6))) : Object.keys(f).join(','); } catch (e) { return 'n/a ' + e.message; } })()`;
      log(`fishing before hold: ${await t.ev(tension)}`);
      await t.tapUi(g.uw * 0.75, g.uh * 0.5, 1500);
      log(`fishing after 1.5 s hold on the right half: ${await t.ev(tension)}`);
      await shot(page, 'fish-after-hold');
      await close(); }

    // depths: the touch Dodge button exists and is reachable
    { const { page, t, close } = await open('scenario=depths-floor&floor=3&seed=1&touch=1');
      const lay = await t.ev(`(()=>{ const tc = window.__game.ui.touchControls; const L = window.__game.ui.touchLayout; return { extras: (tc.extras||[]).map(b => b.id), slots: (L.extras||[]).map(r => ({...r})), use: { ...L.use } }; })()`);
      log(`depths touch extras: ${JSON.stringify(lay)}`);
      await shot(page, 'depths');
      log('errors', JSON.stringify(await t.ev(ERRORS)));
      await close(); }
  }
};
