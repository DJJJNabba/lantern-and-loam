// Close buttons on touch: hit size per screen, and a thumb tap 3 px off the drawn art still closes the screen.
//   DEV=se TAG=after npx tsx tools/shot.ts --url http://127.0.0.1:5420 --wait 0 --timeout 150000 --script tests/qa/mobile/close-check.ts
import type { ShotCtx } from '../../../tools/shot';
import { CLEAN, DEVICES, deviceContext, sleep, Touch } from './lib';

const VIEWS = (process.env.VIEWS ?? 'mail,board,catalogue,rod,craft-workbench,machine-picker,bag,chest').split(',');

export default async (ctx: ShotCtx): Promise<void> => {
  for (const id of (process.env.DEV ?? 'se').split(',')) {
    const c = await deviceContext(ctx.browser, DEVICES[id]);
    const page = await c.newPage();
    await page.goto(ctx.url('scenario=qa-ui-atlas&seed=1&view=hud&touch=1&settle=1'));
    await page.waitForFunction('window.__scenarioDone === true', undefined, { timeout: 150000 });
    const t = await Touch.on(page);
    const g = await t.geo();
    for (const v of VIEWS) {
      await t.ev(`window.__qaui.show(${JSON.stringify(v)})`);
      await sleep(1200);
      const top = await t.ev<string | null>('window.__game.ui.top');
      const h = await t.find('#close');
      if (!h) { console.log(`[${id}] ${v}: no #close (top=${top})`); continue; }
      await page.evaluate(CLEAN);
      await ctx.shot(`.scratch/qa-mobile/C-${id}-${v}-${process.env.TAG ?? 'x'}.png`, page);
      // thumb lands at the lower-left of the hit rect, 2 px inside
      await t.tapUi(h.x + 2, h.y + h.h - 2);
      await sleep(600);
      const after = await t.ev<string | null>('window.__game.ui.top');
      console.log(`[${id}] ${v}: close hit ${Math.round(h.w)}x${Math.round(h.h)} ui = ${Math.round(h.w * g.k)}x${Math.round(h.h * g.k)} css; corner tap closed: ${top} -> ${after} ${after !== top ? 'OK' : 'MISSED'}`);
    }
    await c.close();
  }
};
