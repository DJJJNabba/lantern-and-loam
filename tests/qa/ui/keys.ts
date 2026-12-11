/**
 * QA-UI keyboard / gamepad-action matrix (owner: qa-ui). For each screen: open it (atlas entries), drive it with real
 * Playwright key presses only, record focus movement, tab switching, cancel, and save a "focus ring" shot.
 *   bash tests/qa/ui/run.sh keys            ONLY=menu-bag,chest bash tests/qa/ui/run.sh keys
 * Prints one `KEY <json>` line per screen and writes .scratch/qa-ui/keys/matrix.json + shots.
 * Checks: (1) the first arrow press puts focus on a widget; (2) arrows move focus (unique ids visited);
 * (3) no trap: after Right×4 Down×4 Left×4 Up×4 focus still moves; (4) `]` (tab_next) changes the page when the screen
 * has tabs; (5) Esc (cancel) closes the screen (or backs out one level); plus extras (hotbar keys, rebinding).
 */
import type { Page } from 'playwright-core';
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { ENTRIES } from './atlas';

interface Ctx { page: Page; url(p?: string): string; sleep(ms: number): Promise<void>; waitReady(p?: Page): Promise<void> }

/** name -> has tabs that `]` should cycle */
const SCREENS: Record<string, { tabs?: boolean; root?: boolean }> = {
  'title-main': { root: true }, 'title-create': { tabs: true }, 'title-load-empty': {}, 'title-together-join': { tabs: true },
  'title-settings-sound': { tabs: true }, 'title-settings-controls': { tabs: true },
  'menu-bag': { tabs: true }, 'menu-craft': { tabs: true }, 'menu-skills': { tabs: true }, 'menu-social': { tabs: true },
  'menu-journal': { tabs: true }, 'menu-letters': { tabs: true }, 'menu-almanac': { tabs: true }, 'menu-lanterns': { tabs: true },
  'menu-settings': { tabs: true }, 'chest': {}, 'crate': {}, 'craft-workbench': { tabs: true }, 'machine-picker': {},
  'shop-buy': { tabs: true }, 'shop-sell': { tabs: true }, 'shop-forge': { tabs: true }, 'shop-catalogue': { tabs: true },
  'shop-livestock': { tabs: true }, 'notice-board': {}, 'letter': {}, 'journal': {}, 'offering': {}, 'perk-chooser': {},
  'dialogue-choices': {}, 'ask-confirm': {}, 'sign-reading': {}, 'depths-picker': {}, 'fish-rod-gear': {},
  'archive-donate': {}, 'almanac-read': {}, 'animal-card': {}, 'day-summary-final': {}, 'emotes': {}, 'build-place': {},
};

const FOCUS_JS = `(() => {
  const g = window.__game; const hits = g?.ui?.debugHits ?? [];
  for (let k = hits.length - 1; k >= 0; k--) { const L = hits[k].layer; if (L && L.focusId != null) return String(L.focusId); }
  return null; })()`;
const TOP_JS = '(() => { const u = window.__game?.ui; return u ? (u.top ?? (u.blocking ? "(dialogue)" : null)) : null; })()';

async function press(ctx: Ctx, p: Page, key: string, n = 1): Promise<void> {
  for (let i = 0; i < n; i++) { await p.keyboard.down(key); await ctx.sleep(40); await p.keyboard.up(key); await ctx.sleep(110); }
}
const hash = async (p: Page) => createHash('md5').update(await p.screenshot()).digest('hex');

export default async function run(ctx: Ctx): Promise<void> {
  const p = ctx.page;
  const only = process.env.ONLY?.split(',');
  const dir = '.scratch/qa-ui/keys';
  mkdirSync(dir, { recursive: true });
  const rows: Record<string, unknown>[] = [];
  for (const [name, spec] of Object.entries(SCREENS)) {
    if (only && !only.includes(name) && !only.includes('screens')) continue;
    const e = ENTRIES.find((x) => x.name === name);
    if (!e) { console.log(`KEY ${JSON.stringify({ name, error: 'no atlas entry' })}`); continue; }
    const row: Record<string, unknown> = { name };
    try {
      await p.goto(ctx.url(e.params));
      await ctx.waitReady(p);
      if (e.title) await p.waitForFunction('!!window.__title && window.__game?.ui?.top', null, { timeout: 30000 }).catch(() => {});
      else await p.waitForFunction('window.__scenarioDone === true || !!window.__scenarioError', null, { timeout: 60000 }).catch(() => {});
      if (e.after) { await p.evaluate(e.after).catch(() => {}); await ctx.sleep(600); }
      await ctx.sleep(Math.min(e.wait ?? 700, 3500));
      await p.evaluate('(() => { const t = window.__game?.ui?.toasts; if (t?.list) t.list.length = 0; })()').catch(() => {});
      // keep the mouse off the canvas so hover does not fight focus
      await p.mouse.move(2, 2);
      const top0 = await p.evaluate(TOP_JS);
      row.top = top0;
      const f0 = await p.evaluate(FOCUS_JS);
      await press(ctx, p, 'ArrowDown');
      const f1 = await p.evaluate(FOCUS_JS);
      row.initial = f0; row.afterFirst = f1;
      const seen = new Set<string>(); const path: (string | null)[] = [];
      for (const [k, n] of [['ArrowRight', 4], ['ArrowDown', 4], ['ArrowLeft', 4], ['ArrowUp', 4]] as const) {
        for (let i = 0; i < n; i++) { await press(ctx, p, k); const fid = await p.evaluate(FOCUS_JS) as string | null; path.push(fid); if (fid) seen.add(fid); }
      }
      row.unique = seen.size;
      row.stuckRun = path.reduce((m, v, i, a) => { let r = 1; while (i - r >= 0 && a[i - r] === v) r++; return Math.max(m, r); }, 0);
      await p.screenshot({ path: `${dir}/${name}.png` });
      if (spec.tabs) {
        const h0 = await hash(p);
        await press(ctx, p, 'BracketRight'); await ctx.sleep(400);
        row.tabNext = (await hash(p)) !== h0 && (await p.evaluate(TOP_JS)) === top0;
        await press(ctx, p, 'BracketLeft'); await ctx.sleep(300);
      }
      await press(ctx, p, 'Escape'); await ctx.sleep(500);
      const top1 = await p.evaluate(TOP_JS);
      row.escCloses = top1 !== top0;
      row.afterEsc = top1;
      row.pass = !!f1 && seen.size >= 2 && ((row.stuckRun as number) < 8 || seen.size <= 3) && (spec.tabs ? !!row.tabNext : true) && (spec.root ? true : !!row.escCloses);
    } catch (err) { row.error = String(err).split('\n')[0]; row.pass = false; }
    rows.push(row);
    console.log(`KEY ${JSON.stringify(row)}`);
  }
  // ---------------------------------------------------------------- extras: hotbar keys, tool key, prompt glyph per mode, rebinding
  if (!only || only.includes('extras')) {
    const x: Record<string, unknown> = { name: 'extras' };
    try {
      await p.goto(ctx.url('scenario=qa-ui-atlas&seed=1&view=hud&settle=0.5'));
      await ctx.waitReady(p);
      await p.waitForFunction('window.__scenarioDone === true', null, { timeout: 60000 }).catch(() => {});
      const sel = '(() => { const pl = window.__game.player; return pl.hotbarIndex ?? pl.selected ?? pl.store?.value?.hotbar ?? null; })()';
      const s0 = await p.evaluate(sel);
      await press(ctx, p, 'Digit3'); await ctx.sleep(200);
      const s1 = await p.evaluate(sel);
      x.hotbarKey = { before: s0, after: s1 };
      await press(ctx, p, 'KeyI'); await ctx.sleep(500);
      x.menuKey = await p.evaluate(TOP_JS);
      await press(ctx, p, 'Escape'); await ctx.sleep(400);
      await press(ctx, p, 'KeyJ'); await ctx.sleep(500);
      x.journalKey = await p.evaluate(TOP_JS);
      await press(ctx, p, 'Escape'); await ctx.sleep(400);
      // prompt glyph in each input mode (shot)
      for (const m of ['kbm', 'gamepad', 'touch']) {
        await p.evaluate(`(() => { const g = window.__game; g.input.forceMode?.('${m}'); const e = g.player.entity ?? g.player; g.ui.prompt('Talk', (e.x ?? 200) + 16, (e.y ?? 200) - 20); })()`);
        await ctx.sleep(250);
        await p.screenshot({ path: `${dir}/prompt-${m}.png` });
      }
      await p.evaluate('window.__game.input.forceMode?.(null)');
      // rebinding: journal -> K, persists over a reload
      await p.goto(ctx.url('titletime=dusk&titlefreeze=1'));
      await ctx.waitReady(p);
      await p.waitForFunction('!!window.__title && window.__game?.ui?.top', null, { timeout: 30000 }).catch(() => {});
      await p.evaluate("__title.ctx.go('title.settings', { tab: 2 })"); await ctx.sleep(700);
      const box = await p.evaluate(`(() => { const g = window.__game; const hits = g.ui.debugHits; const c = document.querySelector('canvas').getBoundingClientRect();
        for (let k = hits.length - 1; k >= 0; k--) if (hits[k].key.endsWith('/s.k.journal')) { const h = hits[k]; const sx = c.width / g.renderer.uiView.w, sy = c.height / g.renderer.uiView.h; return { x: c.left + (h.x + h.w / 2) * sx, y: c.top + (h.y + h.h / 2) * sy }; } return null; })()`) as { x: number; y: number } | null;
      if (box) {
        await p.mouse.click(box.x, box.y); await ctx.sleep(300);
        await press(ctx, p, 'KeyK'); await ctx.sleep(300);
        await p.screenshot({ path: `${dir}/rebind.png` });
        x.rebound = await p.evaluate('window.__game.input.bindings().journal');
        await p.reload(); await ctx.waitReady(p); await ctx.sleep(800);
        x.persisted = await p.evaluate('window.__game.input.bindings().journal');
        await p.evaluate("window.__game.input.rebind('journal', ['KeyJ', 'Pad8'])");
      } else x.rebound = 'binding button not found';
    } catch (err) { x.error = String(err).split('\n')[0]; }
    rows.push(x);
    console.log(`KEY ${JSON.stringify(x)}`);
  }
  writeFileSync(`${dir}/matrix${only ? '-' + only.join('_').slice(0, 30) : ''}.json`, JSON.stringify(rows, null, 1));
}
