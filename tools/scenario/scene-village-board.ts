/**
 * Storyboard a village scene in the real game: a `--script` for `npm run shot` (NOT a scenario: no defineScenario and
 * no node imports, so the lazy scenario glob can still see it harmlessly). Plays the scene via scene-village-play, taps
 * the dialogue box to page through like a reader (first tap finishes the line, the next advances), and saves a frame every
 * few seconds until the scene ends. Frames: .scratch/scenes-b/board/<scene>/NN.png (+ timing printed).
 *
 *   SCENE=village.posy.h2 npm run shot -- --script tools/scenario/scene-village-board.ts
 *   (optional) FRAMES=8 EVERY=4 READ=1.6 MOBILE=1
 */
import type { Page } from 'playwright-core';

interface Ctx { page: Page; url(params?: string): string; sleep(ms: number): Promise<void>; waitReady(page?: Page): Promise<void> }

export default async (ctx: Ctx): Promise<void> => {
  const id = process.env.SCENE ?? 'village.posy.h2';
  const frames = Number(process.env.FRAMES ?? 8);
  const every = Number(process.env.EVERY ?? 5);
  const read = Number(process.env.READ ?? 1.8);
  const dir = `.scratch/scenes-b/board/${id}`;
  const { page } = ctx;
  await page.goto(ctx.url(`scenario=scene-village-play&scene=${id}&at=0.5`));
  await page.waitForFunction('window.__scenarioDone === true || !!window.__scenarioError', null, { timeout: 90000 });
  const playing = (): Promise<boolean> => page.evaluate(() => {
    const g = (window as unknown as { __game?: { systems: { get(id: string): { playing: boolean } } } }).__game;
    return !!g?.systems.get('cutscenes').playing;
  });
  const t0 = Date.now();
  let n = 0, nextShot = 0.6;
  while (Date.now() - t0 < 200000) {
    const t = (Date.now() - t0) / 1000;
    if (t >= nextShot && n < frames) {
      await page.screenshot({ path: `${dir}/${String(n).padStart(2, '0')}.png` });
      n++; nextShot += every;
    }
    if (!(await playing())) break;
    // a reader: tap the dialogue box once to finish the line, wait, tap to advance (a short click never reaches
    // the 1 s hold-to-skip; held keys in headless runs sometimes do)
    const dlg = await page.evaluate(() => {
      const ui = (window as unknown as { __game?: { ui?: { dialogue?: { cur?: { choices?: string[] } } } } }).__game?.ui;
      return ui?.dialogue?.cur ? (ui.dialogue.cur.choices ? 'choose' : 'read') : 'none';
    });
    // only touch the screen when a box is up (a reader does not click at the scenery)
    if (dlg === 'choose') await page.keyboard.press('KeyE'); // confirm the focused (first) choice
    else if (dlg === 'read') {
      const vp = page.viewportSize() ?? { width: 1920, height: 1080 };
      await page.mouse.click(vp.width / 2, vp.height * 0.88, { delay: 30 });
    }
    await ctx.sleep(read * 1000);
  }
  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  const errs = await page.evaluate(() => ((window as unknown as { __errors?: unknown[] }).__errors ?? []).length);
  console.log(`[board] ${id}: ${n} frames, scene ran ${secs}s (reader ${read}s/tap), ${errs} kernel errors -> ${dir}`);
};
