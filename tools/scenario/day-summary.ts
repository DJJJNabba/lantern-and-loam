/**
 * Day system showcase: a crate beside the player filled with varied goods, then bed -> the end-of-day summary.
 *   npm run shot -- --params "scenario=day-summary&seed=1" --ready "window.__scenarioDone === true" --wait 2500 --out ...
 * Param `stage`: 'crate' (open the crate screen), 'summary' (default: end the day; resolves once the tally starts),
 * 'morning' (end the day, auto-dismiss, show the morning banner), 'season' (same on day 28 -> season card),
 * 'late' (01:40, the late-night vignette), 'collapse' (02:00 collapse -> next morning's note).
 */
import type { Game } from '@/core/game';
import { SHOWCASE_MAPS, defineScenario } from './_lib';

const GOODS: [string, number, number, Record<string, string>?][] = [
  ['radish', 15, 0], ['cabbage', 3, 1], ['snow_pea', 12, 0], ['pickles', 4, 2, { of: 'radish' }], ['hill_mead', 2, 0],
  ['pebble_loach', 3, 0], ['lanternfin_char', 1, 2], ['fiddlehead', 6, 0], ['dewcap', 2, 3], ['copper_ore', 20, 0],
  ['cellar_quartz', 2, 0], ['fruit_wine', 1, 1, { of: 'cloudmelon' }],
];

async function placeCrate(game: Game): Promise<number | undefined> {
  const e = game.player.entity;
  const map = game.world.map(e.mapId);
  const ptx = Math.floor(e.x / 16), pty = Math.floor(e.y / 16);
  for (const [dx, dy] of [[1, -2], [-2, -2], [1, 1], [-2, 1], [2, 0], [-3, 0]]) {
    const o = map.placeObject('yard.shipping_crate', ptx + dx, pty + dy);
    if (o) return o.uid;
  }
  return undefined;
}

function fill(game: Game): void {
  const day = game.systems.get('day');
  for (const [id, qty, quality, meta] of GOODS) {
    if (!game.content.items.has(id)) continue;
    day.ship({ id, qty, quality: quality as 0, ...(meta ? { meta } : {}) }, game.player);
  }
}

async function dismissWhenShown(game: Game, h: { wait(s: number): Promise<void> }): Promise<void> {
  const st = (game.state as unknown as { get(id: string): { value: { phase: string; report: { dayIndex: number } | null } } }).get('day.night');
  for (let i = 0; i < 200 && st.value.phase !== 'summary'; i++) await h.wait(0.05);
  await h.wait(0.4);
  await game.net.call('day.dismiss', { dayIndex: st.value.report?.dayIndex ?? -1 });
}

export default defineScenario({
  id: 'day-summary',
  description: 'Fill the shipping crate with varied goods and end the day (stage=crate|summary|morning|season|late|collapse).',
  params: { time: '2130', season: 'spring', day: '12' },
  async run(game, h) {
    const stage = game.debug.params.stage ?? 'summary';
    if (!game.debug.params.map) { const map = h.pickMap(SHOWCASE_MAPS); if (map) await h.travel(map); }
    await h.wait(0.2);
    const uid = await placeCrate(game);
    if (stage === 'crate') {
      fill(game);
      for (const [id, qty, q] of [['radish', 7, 1], ['cabbage', 2, 0], ['pebble_loach', 4, 0], ['dewcap', 3, 2], ['copper_ore', 12, 0]] as const) game.player.give(id, qty, { quality: q as 0, silent: true });
      await h.wait(0.3);
      if (uid !== undefined) void game.ui.open('day.crate', { uid });
      await h.wait(0.6);
      return;
    }
    if (stage === 'late') { game.clock.set({ minutes: 25 * 60 + 40 }); await h.wait(0.5); return; }
    fill(game);
    if (stage === 'season') game.clock.set({ day: 28 });
    if (stage === 'collapse') { game.clock.advance(Math.max(0, 1560 - game.clock.minutes)); }
    else void game.clock.endDay();
    if (stage === 'morning' || stage === 'season' || stage === 'collapse') {
      await dismissWhenShown(game, h);
      await h.wait(stage === 'season' ? 2.2 : stage === 'collapse' ? 2.8 : 1.8);
      return;
    }
    // summary: resolve once the screen is up; the shot's --wait picks the moment of the tally
    const st = (game.state as unknown as { get(id: string): { value: { phase: string } } }).get('day.night');
    for (let i = 0; i < 200 && st.value.phase !== 'summary'; i++) await h.wait(0.05);
  },
});
