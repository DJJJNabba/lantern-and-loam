// Screen atlas audit on touch devices: every screen/HUD state of qa-ui's `qa-ui-atlas` scenario, per device profile.
// For each view: screenshot + tap-target sizes (UI px and CSS px), widgets outside the viewport, widgets inside the
// emulated safe-area insets (notch / home indicator), HUD widgets under the touch controls.
//   DEV=se,ip14 VIEWS=bag,shop npx tsx tools/shot.ts --url http://127.0.0.1:5420 --wait 0 --timeout 120000 --script tests/qa/mobile/audit.ts
import { writeFileSync, mkdirSync } from 'node:fs';
import type { ShotCtx } from '../../../tools/shot';
import { CLEAN, DEVICES, deviceContext, ERRORS, sleep, Touch, type Hit } from './lib';

const ALL = 'hud,hud-low,hud-toasts,hud-prompt,bag,craft-tab,skills-tab,social-tab,journal-tab,mail-tab,almanac-tab,lanterns-tab,together-tab,settings-tab,chest,craft-workbench,craft-kitchen,craft-tea,machine-picker,dialogue,dialogue-long,ask,sign,journal,mail,board,lanterns,offering,almanac,donate,catalogue,rod,settings-full,emotes';

interface Row { device: string; view: string; top: string | null; hits: number; small: string[]; outside: string[]; inset: string[]; underControls: string[]; minCss: number; file: string }

export default async (ctx: ShotCtx): Promise<void> => {
  const rows: Row[] = [];
  const views = (process.env.VIEWS ?? ALL).split(',');
  for (const id of (process.env.DEV ?? 'se,ip14,android,ipad,laptop').split(',')) {
    const d = DEVICES[id];
    const c = await deviceContext(ctx.browser, d);
    const page = await c.newPage();
    page.on('pageerror', (e) => console.log(`[${id}] PAGEERR ${e.message}`));
    await page.goto(ctx.url(`scenario=qa-ui-atlas&seed=1&view=hud&touch=1&settle=1`));
    await page.waitForFunction('window.__scenarioDone === true', undefined, { timeout: 150000 });
    const t = await Touch.on(page);
    const g = await t.geo();
    // insets in UI px
    const ins = d.insets ?? { left: 0, right: 0, top: 0, bottom: 0 };
    const iu = { l: ins.left / g.k, r: ins.right / g.k, t: ins.top / g.k, b: ins.bottom / g.k };
    console.log(`[${id}] geo ${JSON.stringify(g)} insetsUi ${JSON.stringify(iu)}`);
    for (const view of views) {
      await t.ev(`(()=>{ const u = window.__game.ui; try { u.dialogue && u.dialogue.clear(); } catch {} })()`);
      await sleep(200);
      await t.ev(`window.__qaui.show(${JSON.stringify(view)})`);
      await sleep(1300);
      const hs = await t.hits();
      const top = await t.ev<string | null>('window.__game.ui.top');
      const reserved = await t.ev<{ x: number; y: number; w: number; h: number }[]>(`(()=>{const u=window.__game.ui; return u.touchControls.active ? u.touchLayout.reserved.map(r=>({...r})) : [];})()`);
      const small: string[] = [], outside: string[] = [], inset: string[] = [], under: string[] = [];
      const seen = new Set<string>();
      let minCss = 999;
      for (const h of hs) {
        if (seen.has(h.key) || h.w <= 0 || h.h <= 0) continue;
        seen.add(h.key);
        const name = `${h.key.replace(/^[sh]:/, '')} ${Math.round(h.w)}x${Math.round(h.h)}`;
        const big = h.w >= 120 && h.h >= 60;
        if (!big) {
          const m = Math.min(h.w, h.h);
          minCss = Math.min(minCss, m * g.k);
          if (m < 18) small.push(name);
        }
        if (h.x < -0.5 || h.y < -0.5 || h.x + h.w > g.uw + 0.5 || h.y + h.h > g.uh + 0.5) outside.push(name);
        if (!big && ((iu.l > 0 && h.x < iu.l) || (iu.r > 0 && h.x + h.w > g.uw - iu.r) || (iu.t > 0 && h.y < iu.t) || (iu.b > 0 && h.y + h.h > g.uh - iu.b))) inset.push(name);
        if (!top) for (const r of reserved) if (overlap(h, r)) { under.push(name); break; }
      }
      await page.evaluate(CLEAN);
      const file = `.scratch/qa-mobile/S-${id}-${view}.png`;
      await ctx.shot(file, page);
      rows.push({ device: id, view, top, hits: hs.length, small, outside, inset, underControls: under, minCss: Math.round(minCss), file });
      console.log(`[${id}] ${view} top=${top} hits=${hs.length} minCss=${Math.round(minCss)} small=${small.length} outside=${outside.length} inset=${inset.length} under=${under.length}`);
      if (small.length) console.log(`    small: ${small.slice(0, 14).join(' | ')}`);
      if (outside.length) console.log(`    OUTSIDE: ${outside.slice(0, 10).join(' | ')}`);
      if (inset.length) console.log(`    inset: ${inset.slice(0, 10).join(' | ')}`);
      if (under.length) console.log(`    under controls: ${under.slice(0, 10).join(' | ')}`);
    }
    console.log(`[${id}] errors ${JSON.stringify(await t.ev(ERRORS))}`);
    await c.close();
  }
  mkdirSync('.scratch/qa-mobile', { recursive: true });
  writeFileSync(`.scratch/qa-mobile/audit-${process.env.TAG ?? 'run'}.json`, JSON.stringify(rows, null, 1));
};

function overlap(a: Hit, b: { x: number; y: number; w: number; h: number }): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
