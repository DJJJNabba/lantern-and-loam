// Quick per-device probe: title screen + one in-game frame, geometry, tap-target audit.
//   npx tsx tools/shot.ts --url http://127.0.0.1:5420 --wait 0 --script tests/qa/mobile/probe.ts   (DEV=se,ip14 to filter)
import type { ShotCtx } from '../../../tools/shot';
import { CLEAN, DEVICES, deviceContext, ERRORS, sleep, smallTargets, Touch } from './lib';

export default async (ctx: ShotCtx): Promise<void> => {
  const want = (process.env.DEV ?? 'se,ip14,android,ipad,laptop').split(',');
  const params = process.env.PARAMS ?? '';
  const tag = process.env.TAG ?? 'probe';
  for (const id of want) {
    const d = DEVICES[id];
    const c = await deviceContext(ctx.browser, d);
    const page = await c.newPage();
    page.on('pageerror', (e) => console.log(`[${id}] PAGEERR ${e.message}`));
    await page.goto(ctx.url(params + (d.ua === 'desktop' && !params.includes('touch=1') ? (params ? '&' : '') + 'touch=1' : '')));
    await page.waitForFunction('window.__ready === true', undefined, { timeout: 120000 });
    await sleep(Number(process.env.WAIT ?? 3500));
    const t = await Touch.on(page);
    const g = await t.geo();
    const a = await smallTargets(t);
    console.log(`[${id}] geo ${JSON.stringify(g)} top=${await t.ev<string>('window.__game.ui.top')} mode=${await t.ev<string>('window.__game.input.mode')}`);
    console.log(`[${id}] hits=${a.count} small(<18)=${a.small.length}: ${a.small.slice(0, 30).join(' | ')}`);
    console.log(`[${id}] errors ${JSON.stringify(await t.ev(ERRORS))}`);
    await page.evaluate(CLEAN);
    await ctx.shot(`.scratch/qa-mobile/${tag}-${id}.png`, page);
    await c.close();
  }
};
