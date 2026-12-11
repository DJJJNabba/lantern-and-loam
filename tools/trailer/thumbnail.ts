/**
 * Video thumbnail from trailer frames, the game's logo and its title font (composited in thumbnail-page.ts).
 *
 *   ffmpeg -ss 1.6667 -i <work>/cuts/02_b2_door.mkv -frames:v 1 <work>/work/thumb/farmhouse.png     (and the other two)
 *   npm run shot -- --script tools/trailer/thumbnail.ts --page tools/trailer/thumbnail.html --ready true
 *
 * Reads frames from <work>/work/thumb/*.png and writes
 * <work>/youtube/thumbnail-2x.png (2560x1440). <work> is TRAILER_DIR, or .trailer/ in the repo. Scale it down to
 * 1280x720 for upload: ffmpeg -i thumbnail-2x.png -vf scale=1280:720:flags=lanczos thumbnail.png
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Page } from 'playwright-core';
import type { Panel, ThumbConfig } from './thumbnail-page';

const WORK = resolve(process.env.TRAILER_DIR ?? '.trailer');
const frame = (name: string): string => `data:image/png;base64,${readFileSync(`${WORK}/work/thumb/${name}.png`).toString('base64')}`;

/** Which frames, and what to look at in each. Override the whole list with THUMB_PANELS (JSON). */
const PANELS: (Omit<Panel, 'src'> & { frame: string })[] = process.env.THUMB_PANELS ? JSON.parse(process.env.THUMB_PANELS) : [
  { frame: 'farmhouse', cx: 0.52, cy: 0.4, zoom: 1.0 },                          // 02_b2_door, frame 100
  { frame: 'lanternfall', cx: 0.63, cy: 0.36, zoom: 1.1 },                       // 25_d6_lanternfall, frame 216
  { frame: 'warden', cx: 0.8, cy: 0.5, zoom: 0.85, bars: [0.127, 0.128] },       // 38_f2_brumble, frame 284 (letterboxed)
];

export default async (ctx: { page: Page; baseUrl: string }): Promise<void> => {
  const page = ctx.page;
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(`${ctx.baseUrl}/tools/trailer/thumbnail.html`, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof (window as unknown as { __thumbnail?: unknown }).__thumbnail === 'function', null, { timeout: 60000 });
  const cfg: ThumbConfig = {
    w: 2560, h: 1440,
    panels: PANELS.map(({ frame: f, ...p }) => ({ ...p, src: frame(f) })),
    line: [['Play ', '#fbf6e4'], ['free', '#fdd060'], [' in your browser', '#fbf6e4']],
    focusY: Number(process.env.THUMB_FOCUS_Y ?? 0.22),
    logoWidth: Number(process.env.THUMB_LOGO ?? 0.8),
  };
  const out = await page.evaluate((c) => (window as unknown as { __thumbnail(c: ThumbConfig): Promise<{ png: string; missing: string }> }).__thumbnail(c), cfg);
  if (out.missing) console.warn(`thumbnail: the title font has no glyph for: ${out.missing}`);
  mkdirSync(`${WORK}/youtube`, { recursive: true });
  const file = process.env.THUMB_OUT ?? `${WORK}/youtube/thumbnail-2x.png`;
  writeFileSync(file, Buffer.from(out.png.split(',')[1]!, 'base64'));
  console.log(`thumbnail: wrote ${file}`);
};
