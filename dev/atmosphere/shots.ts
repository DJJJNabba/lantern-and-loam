/**
 * Render the atmosphere contact sheets in one go:
 *   MSYS_NO_PATHCONV=1 npm run shot -- --script dev/atmosphere/shots.ts --timeout 180000
 * Writes .scratch/atmosphere/<name>.png. Pick sheets with ATMO_SHEETS=times-summer,weather-spring (default: all).
 */
import type { ShotCtx } from '../../tools/shot';
import { mkdirSync } from 'node:fs';

const SHEETS: Record<string, string> = {
  'times-spring': 'sheet=times&season=spring&weather=clear',
  'times-summer': 'sheet=times&season=summer&weather=clear',
  'times-autumn': 'sheet=times&season=autumn&weather=clear',
  'times-winter': 'sheet=times&season=winter&weather=clear',
  'grid': 'sheet=grid&weather=clear',
  'weather-spring': 'sheet=weather&season=spring&time=1100',
  'weather-dusk': 'sheet=weather&season=summer&time=2015',
  'weather-night': 'sheet=weather&season=autumn&time=2230',
  'sweep-dusk': 'sheet=sweep&season=summer&from=1630&to=2230&step=15&cols=5',
  'sweep-dawn': 'sheet=sweep&season=spring&from=0000&to=0930&step=30&cols=5',
  'fade-autumn': 'sheet=fade&season=autumn&time=1200',
  'mist-zone': 'sheet=times&season=spring&weather=mist&mist=1',
};

export default async (ctx: ShotCtx): Promise<void> => {
  const pick = (process.env.ATMO_SHEETS ?? '').split(',').filter(Boolean);
  mkdirSync('.scratch/atmosphere', { recursive: true });
  for (const [name, params] of Object.entries(SHEETS)) {
    if (pick.length && !pick.includes(name)) continue;
    const page = await ctx.newPage({ params, page: '/dev/atmosphere/index.html', size: [2700, 1400] });
    const dims = await page.evaluate(() => (window as unknown as { __atmo: { w: number; h: number } }).__atmo);
    await page.screenshot({ path: `.scratch/atmosphere/${name}.png`, clip: { x: 0, y: 0, width: dims.w, height: dims.h } });
    console.log('wrote', name, dims);
    await page.close();
  }
};
