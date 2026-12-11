// THUMBS TEST part A — title → New Game → creator (name typed through the native input) → letter → farm, touch only.
//   DEV=ip14 npx tsx tools/shot.ts --url http://127.0.0.1:5420 --wait 0 --timeout 120000 --script tests/qa/mobile/flow-title.ts
import type { Page } from 'playwright-core';
import type { ShotCtx } from '../../../tools/shot';
import { CLEAN, DEVICES, deviceContext, ERRORS, sleep, smallTargets, Touch } from './lib';

export default async (ctx: ShotCtx): Promise<void> => {
  for (const id of (process.env.DEV ?? 'ip14').split(',')) {
    const d = DEVICES[id];
    const c = await deviceContext(ctx.browser, d);
    const page = await c.newPage();
    page.on('pageerror', (e) => console.log(`[${id}] PAGEERR ${e.message}`));
    await run(ctx, page, id);
    await c.close();
  }
};

async function run(ctx: ShotCtx, page: Page, id: string): Promise<void> {
  const shot = async (n: string) => { await page.evaluate(CLEAN); await ctx.shot(`.scratch/qa-mobile/A-${id}-${n}.png`, page); };
  const log = (...a: unknown[]) => console.log(`[${id}]`, ...a);
  await page.goto(ctx.url('titletime=dusk&titlefreeze=1'));
  await page.waitForFunction('window.__ready === true', undefined, { timeout: 120000 });
  const t = await Touch.on(page);
  // fresh device: no saves
  await t.ev(`(async()=>{const g=window.__game;for(const m of await g.save.list()) await g.save.delete(m.slot); if (window.__title) await window.__title.ctx.refreshSaves();})()`);
  await sleep(4000);
  const audit = async (n: string) => { const a = await smallTargets(t); log(`${n}: top=${await t.ev('window.__game.ui.top')} small=${a.small.length} ${a.small.slice(0, 20).join(' | ')}`); };
  await shot('01-title'); await audit('title');
  // New Game
  if (!await t.tap('m.new')) return;
  await sleep(1500);
  await shot('02-create'); await audit('create');
  // name: tap the field, the native <input> opens; type with the (emulated) on-screen keyboard
  await t.tap('c.name');
  await sleep(400);
  const native = await t.ev<{ focused: boolean; rect: unknown }>(`(()=>{const el=document.activeElement; return { focused: !!el && el.tagName==='INPUT', rect: el && el.getBoundingClientRect ? el.getBoundingClientRect().toJSON() : null }; })()`);
  log('native input after tap:', JSON.stringify(native));
  if (native.focused) {
    await page.keyboard.press('Control+A').catch(() => {});
    await page.keyboard.type('Wren', { delay: 40 });
    await sleep(300);
    await shot('03-typing');
    await page.keyboard.press('Enter');
  }
  await sleep(400);
  log('name now', await t.ev(`window.__title ? window.__title.ctx.loadProfile().name : '?'`));
  // pronoun + a preset + randomise, then each tab
  await t.tap('c.pro.she'); await sleep(200);
  await t.tap('pre.2'); await sleep(200);
  await t.longPress('pre.3'); await sleep(200); await shot('04-preset-longpress');
  for (let i = 1; i < 4; i++) {
    const tab = await t.find(/c\.tabs/);
    if (tab) log('tabs rect', JSON.stringify(tab));
    const hs = (await t.hits()).filter((h) => /c\.tabs/.test(h.key));
    if (hs[i]) { await t.tapUi(hs[i].x + hs[i].w / 2, hs[i].y + hs[i].h / 2); await sleep(500); await shot(`05-create-tab${i}`); await audit(`create tab ${i}`); }
  }
  await t.tap('c.begin');
  await sleep(2500);
  await shot('06-letter'); await audit('letter');
  // read the letter by tapping the paper / next
  for (let i = 0; i < 14; i++) {
    if (await t.ev('window.__game.ui.top') !== 'title.letter') break;
    await t.tap('l.next'); await sleep(500);
  }
  await sleep(7000);
  log('session', await t.ev('window.__kernel && window.__kernel.session.state'), 'map', await t.ev('window.__game.world.current && window.__game.world.current.id'));
  await shot('07-farm'); await audit('farm HUD');
  log('errors', JSON.stringify(await t.ev(ERRORS)));
}
