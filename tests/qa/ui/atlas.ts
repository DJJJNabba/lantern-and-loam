/**
 * QA-UI screen atlas driver (owner: qa-ui). Opens every screen/state and saves PNGs to .scratch/qa-ui/atlas/<WxH>/.
 *   bash tests/qa/ui/run.sh atlas                      # 1920x1080, every entry
 *   SIZE=1366x768 TOP=1 bash tests/qa/ui/run.sh atlas  # the top-15 screens at another size
 *   ONLY=bag,chest bash tests/qa/ui/run.sh atlas       # a subset
 * Entries either use an owner's scenario (tools/scenario/*.ts) or tools/scenario/qa-ui-atlas.ts (&view=...).
 * Writes index.json beside the PNGs (name, params, errors). Runs inside tools/shot.ts --script.
 */
import type { Page } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';

interface Ctx { page: Page; url(p?: string): string; sleep(ms: number): Promise<void>; waitReady(p?: Page): Promise<void> }
interface Entry {
  name: string; params: string; group: string; top?: boolean; wait?: number;
  /** JS run in the page after the scenario is done (title navigation, hovering, key presses are done via `keys`). */
  after?: string; keys?: string[]; hover?: string; title?: boolean;
}

const A = (view: string, extra = '') => `scenario=qa-ui-atlas&seed=1&view=${view}${extra}`;
const S = (id: string, extra = '') => `scenario=${id}&seed=1${extra}`;
const TITLE = 'titletime=dusk&titlefreeze=1';
const go = (screen: string, args = '') => `__title.ctx.go('${screen}'${args ? `, ${args}` : ''})`;

export const ENTRIES: Entry[] = [
  // ------------------------------------------------------------------ title
  { group: 'title', name: 'title-main', params: TITLE, title: true, top: true, wait: 3500 },
  { group: 'title', name: 'title-create', params: TITLE, title: true, after: go('title.create'), top: true },
  { group: 'title', name: 'title-letter', params: TITLE, title: true, after: go('title.letter', `{ name: 'Ash', farm: 'Ninth Step', pronoun: 'they' }`), wait: 2500 },
  { group: 'title', name: 'title-load-empty', params: TITLE, title: true, after: go('title.load') },
  { group: 'title', name: 'title-together-host', params: TITLE, title: true, after: go('title.together', '{ tab: 0 }') },
  { group: 'title', name: 'title-together-join', params: TITLE, title: true, after: go('title.together', '{ tab: 1 }') },
  ...['sound', 'display', 'controls', 'touch', 'about'].map((s, i): Entry => ({ group: 'title', name: `title-settings-${s}`, params: TITLE, title: true, after: go('title.settings', `{ tab: ${i} }`), top: i === 2 })),
  // ------------------------------------------------------------------ HUD
  { group: 'hud', name: 'hud-day', params: A('hud'), top: true },
  { group: 'hud', name: 'hud-night', params: A('hud', '&time=2130') },
  { group: 'hud', name: 'hud-rain', params: A('hud', '&weather=rain&time=1500') },
  { group: 'hud', name: 'hud-late', params: A('hud', '&time=0040') },
  { group: 'hud', name: 'hud-low-hurt-buffs', params: A('hud-low'), top: true },
  { group: 'hud', name: 'hud-toasts', params: A('hud-toasts'), wait: 300, top: true },
  { group: 'hud', name: 'hud-arrival-feed', params: A('hud', '&settle=0.3') },
  { group: 'hud', name: 'hud-prompt', params: A('hud-prompt') },
  { group: 'hud', name: 'hud-area-title', params: A('hud-title'), wait: 200 },
  { group: 'hud', name: 'hud-quest-tracker', params: S('quest-ui', '&view=tracker') },
  { group: 'hud', name: 'hud-quest-fanfare', params: S('quest-ui', '&view=fanfare') },
  { group: 'hud', name: 'hud-morning-banner', params: S('day-summary', '&stage=morning'), wait: 1500 },
  { group: 'hud', name: 'hud-season-card', params: S('day-summary', '&stage=season'), wait: 1500 },
  { group: 'hud', name: 'hud-late-vignette', params: S('day-summary', '&stage=late') },
  { group: 'hud', name: 'hud-levelup-banner', params: S('skills-levelup', '&stage=banner') },
  // ------------------------------------------------------------------ menu tabs
  { group: 'menu', name: 'menu-bag', params: A('bag'), top: true },
  { group: 'menu', name: 'menu-bag-hover', params: A('bag'), hover: 'bag:14' },
  { group: 'menu', name: 'menu-bag-empty', params: A('bag', '&lite=1') },
  { group: 'menu', name: 'menu-craft', params: A('craft-tab'), top: true },
  { group: 'menu', name: 'menu-skills', params: A('skills-tab'), top: true },
  { group: 'menu', name: 'menu-social', params: A('social-tab') },
  { group: 'menu', name: 'menu-social-npc', params: S('npc-social') },
  { group: 'menu', name: 'menu-journal', params: A('journal-tab'), top: true },
  { group: 'menu', name: 'menu-letters', params: A('mail-tab') },
  { group: 'menu', name: 'menu-letters-empty', params: A('mail-tab', '&lite=1') },
  { group: 'menu', name: 'menu-almanac', params: A('almanac-tab') },
  { group: 'menu', name: 'menu-lanterns', params: A('lanterns-tab') },
  { group: 'menu', name: 'menu-together', params: A('together-tab') },
  { group: 'menu', name: 'menu-map', params: A('map-tab'), top: true },
  { group: 'menu', name: 'menu-guide', params: A('guide-tab') },
  { group: 'menu', name: 'menu-settings', params: A('settings-tab'), top: true },
  { group: 'menu', name: 'settings-full', params: A('settings-full') },
  { group: 'menu', name: 'emotes', params: A('emotes') },
  // ------------------------------------------------------------------ almanac pages
  ...['goods', 'villagers', 'bestiary', 'lore', 'calendar', 'records', 'archive'].map((p): Entry => ({ group: 'almanac', name: `almanac-${p}`, params: S('almanac-pages', `&page=${p}`), top: p === 'goods' })),
  { group: 'almanac', name: 'almanac-goods-fish', params: S('almanac-pages', '&page=goods&goods=fish') },
  { group: 'almanac', name: 'almanac-read', params: S('almanac-pages', '&page=lore&read=letter_grandmother_first') },
  { group: 'almanac', name: 'archive-donate', params: S('almanac-archive', '&view=donate') },
  { group: 'almanac', name: 'archive-case', params: S('almanac-archive', '&view=case') },
  // ------------------------------------------------------------------ quests
  { group: 'quests', name: 'journal', params: S('quest-ui', '&view=journal') },
  { group: 'quests', name: 'letter', params: S('quest-ui', '&view=letter') },
  { group: 'quests', name: 'parcel', params: S('quest-ui', '&view=parcel') },
  { group: 'quests', name: 'notice-board', params: S('quest-ui', '&view=board'), top: true },
  // ------------------------------------------------------------------ storage + crafting
  { group: 'craft', name: 'chest', params: A('chest'), top: true },
  { group: 'craft', name: 'crate', params: S('day-summary', '&stage=crate') },
  { group: 'craft', name: 'craft-workbench', params: A('craft-workbench'), top: true },
  { group: 'craft', name: 'craft-kitchen', params: A('craft-kitchen') },
  { group: 'craft', name: 'craft-tea-table', params: A('craft-tea') },
  { group: 'craft', name: 'craft-campfire', params: A('craft-campfire') },
  { group: 'craft', name: 'craft-hand', params: A('craft-hand') },
  { group: 'craft', name: 'machine-picker', params: A('machine-picker') },
  // ------------------------------------------------------------------ shops
  { group: 'shops', name: 'shop-buy', params: S('shop-buy'), top: true },
  { group: 'shops', name: 'shop-sell', params: S('shop-sell') },
  { group: 'shops', name: 'shop-forge', params: S('shop-upgrade') },
  { group: 'shops', name: 'shop-forge-eggs', params: S('shop-upgrade', '&tab=Eggs') },
  { group: 'shops', name: 'shop-catalogue', params: S('ranch-build', '&step=catalogue') },
  { group: 'shops', name: 'shop-livestock', params: S('ranch-buy') },
  // ------------------------------------------------------------------ dialogue, reading
  { group: 'talk', name: 'dialogue-choices', params: A('dialogue'), wait: 3500, top: true },
  { group: 'talk', name: 'dialogue-long', params: A('dialogue-long'), wait: 8000 },
  { group: 'talk', name: 'dialogue-npc', params: S('npc-talk'), wait: 2500 },
  { group: 'talk', name: 'gift-reaction', params: S('npc-gift'), wait: 2500 },
  { group: 'talk', name: 'ask-confirm', params: A('ask'), wait: 1500 },
  { group: 'talk', name: 'sign-reading', params: A('sign') },
  // ------------------------------------------------------------------ day
  { group: 'day', name: 'day-summary-tally', params: S('day-summary'), wait: 1200, top: true },
  { group: 'day', name: 'day-summary-final', params: S('day-summary'), wait: 9000 },
  // ------------------------------------------------------------------ skills
  { group: 'skills', name: 'perk-chooser', params: S('skills-levelup', '&stage=perk'), wait: 800 },
  // ------------------------------------------------------------------ rites
  { group: 'rites', name: 'offering', params: S('rite-offer'), top: true },
  { group: 'rites', name: 'offering-full', params: S('rite-offer', '&full=1') },
  { group: 'rites', name: 'lanterns-ring', params: S('rite-ring', '&n=5&page=1') },
  { group: 'rites', name: 'cutscene-letterbox', params: S('rite-scene', '&scene=dev.walk&at=4') },
  { group: 'rites', name: 'cutscene-choice', params: S('rite-scene', '&scene=dev.choice&at=6') },
  // ------------------------------------------------------------------ fishing
  ...['charge', 'wait', 'bite', 'fight', 'catch', 'snap'].map((a): Entry => ({ group: 'fishing', name: `fish-${a}`, params: S('fish-phase', `&at=${a}`), top: a === 'fight' })),
  { group: 'fishing', name: 'fish-rod-gear', params: A('rod') },
  // ------------------------------------------------------------------ depths + combat
  { group: 'depths', name: 'depths-hud', params: S('depths-floor', '&floor=7') },
  { group: 'depths', name: 'depths-picker', params: S('depths-picker', '&lit=5,10,15,20') },
  { group: 'depths', name: 'depths-defeat-fade', params: S('depths-defeat', '&at=fade') },
  { group: 'depths', name: 'depths-defeat-wake', params: S('depths-defeat', '&at=wake') },
  { group: 'depths', name: 'boss-bar', params: S('combat-boss', '&boss=brine_crock&hud=1') },
  { group: 'depths', name: 'boss-intro', params: S('combat-boss', '&boss=brine_crock&intro=1&hud=1') },
  // ------------------------------------------------------------------ festivals (owners' scenarios)
  { group: 'festival', name: 'festival-venue', params: S('festival-spring-summer', '&fest=first_flush'), wait: 1500 },
  { group: 'festival', name: 'festival-minigame', params: S('festival-spring-summer', '&fest=first_flush&act=flag_picking&secs=8'), wait: 500 },
  { group: 'festival', name: 'festival-harvest-table', params: S('festival-harvest-table', '&stage=table&secs=8'), wait: 500 },
  // ------------------------------------------------------------------ building, animals
  { group: 'build', name: 'build-place', params: S('ranch-build', '&step=place') },
  { group: 'build', name: 'animal-card', params: S('ranch-day', '&step=card') },
];

const errorsJs = `({ q: window.__qauiErrors ?? [], s: window.__scenarioError ?? null, top: window.__game?.ui?.top ?? null, k: (window.__errors ?? []).slice(-5).map(e => (e.path ?? '') + ': ' + (e.message ?? e)) })`;

async function settle(ctx: Ctx, p: Page, e: Entry): Promise<void> {
  if (e.title) {
    await p.waitForFunction('!!window.__title && window.__game?.ui?.top', null, { timeout: 30000 }).catch(() => {});
  } else {
    await p.waitForFunction('window.__scenarioDone === true || !!window.__scenarioError', null, { timeout: 60000 }).catch(() => {});
  }
  await p.addStyleTag({ content: 'vite-error-overlay, [data-kernel-overlay] { display: none !important; }' }).catch(() => {});
  if (e.after) { await p.evaluate(e.after).catch((err) => console.log(`after failed ${e.name}: ${err}`)); await ctx.sleep(700); }
  if (e.hover) {
    const box = await p.evaluate((id) => {
      const g = (window as any).__game; const hits = g?.ui?.debugHits ?? [];
      const c = document.querySelector('canvas')!.getBoundingClientRect();
      for (let k = hits.length - 1; k >= 0; k--) if (hits[k].key.endsWith('/' + id)) {
        const h = hits[k]; const sx = c.width / g.renderer.uiView.w, sy = c.height / g.renderer.uiView.h;
        return { x: c.left + (h.x + h.w / 2) * sx, y: c.top + (h.y + h.h / 2) * sy };
      }
      return null;
    }, e.hover);
    if (box) { await p.mouse.move(box.x, box.y); await ctx.sleep(900); } else console.log(`hover target ${e.hover} not found`);
  }
  for (const k of e.keys ?? []) { await p.keyboard.press(k); await ctx.sleep(180); }
  await ctx.sleep(e.wait ?? 700);
  // Debug sessions start with a burst of "New quest" / mail toasts; clear them for screen shots (not for HUD shots).
  if (e.group !== 'hud') await p.evaluate('(() => { const t = window.__game?.ui?.toasts; if (t?.list) t.list.length = 0; })()').catch(() => {});
}

export default async function run(ctx: Ctx): Promise<void> {
  const p = ctx.page;
  const size = process.env.SIZE ?? '1920x1080';
  const only = process.env.ONLY?.split(',');
  const top = process.env.TOP === '1';
  const dir = `.scratch/qa-ui/atlas/${size}`;
  mkdirSync(dir, { recursive: true });
  const list = ENTRIES.filter((e) => (!only || only.includes(e.name) || only.includes(e.group)) && (!top || e.top));
  const index: Record<string, unknown>[] = [];
  for (const e of list) {
    const t0 = Date.now();
    try {
      await p.goto(ctx.url(e.params));
      await ctx.waitReady(p);
      await settle(ctx, p, e);
      await p.screenshot({ path: `${dir}/${e.name}.png` });
      const errs = await p.evaluate(errorsJs).catch(() => null);
      index.push({ ...e, file: `${dir}/${e.name}.png`, errs, ms: Date.now() - t0 });
      console.log(`saved ${e.name} top=${(errs as any)?.top} ${JSON.stringify((errs as any)?.q ?? [])} ${(errs as any)?.s ?? ''}`);
    } catch (err) {
      index.push({ ...e, failed: String(err) });
      console.log(`FAIL ${e.name}: ${String(err).split('\n')[0]}`);
    }
  }
  writeFileSync(`${dir}/index-${only ? only.join('_').slice(0, 40) : top ? 'top' : 'all'}.json`, JSON.stringify(index, null, 1));
}
