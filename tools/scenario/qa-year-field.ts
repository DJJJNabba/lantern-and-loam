/**
 * QA year (owner: qa-year): the real `farm` with a farmer's working corner for the current season - a mixed field at
 * every growth stage (ripe rows in front), a flume line from the pond watering two rows, Posy's tea bushes, the four
 * tea machines in a row (idle / working / done / done), a chest, a scare-chime and a loaded shipping crate.
 *   npm run shot -- --params "scenario=qa-year-field&seed=1&season=summer&day=12&time=1200&weather=clear&hud=0" \
 *     --ready "window.__scenarioDone === true" --out .scratch/qa-year/summer-noon.png
 * Params: `dead=1` (the previous season's crops withered, as on the 1st), `view=field|tea|pond` (camera target).
 */
import type { Game } from '@/core/game';
import { defineScenario } from './_lib';

const CROPS: Record<string, string[]> = {
  spring: ['cabbage', 'radish', 'scallion', 'snow_pea', 'broad_bean', 'poppy', 'mustard_greens'],
  summer: ['corn', 'eggplant', 'chili', 'jasmine', 'cucumber', 'sesame', 'bottle_gourd'],
  autumn: ['squash', 'carrot', 'daikon', 'chrysanthemum', 'red_bean', 'sweet_potato', 'leek'],
  winter: ['kale', 'turnip', 'daikon', 'leek', 'moonpetal', 'kale', 'turnip'],
};
const PREV: Record<string, string> = { spring: 'winter', summer: 'spring', autumn: 'summer', winter: 'autumn' };
const param = (k: string): string | null => { try { return new URLSearchParams(location.search).get(k); } catch { return null; } };

function clear(map: ReturnType<Game['world']['map']>, x: number, y: number): void {
  const o = map.objectAt(x, y);
  if (o && /^(node\.|forage)/.test(o.type)) map.removeObject(o);
}

export default defineScenario({
  id: 'qa-year-field',
  description: 'farm: a season\'s working corner - mixed field (all stages), flume rows, tea bushes, tea machines, crate.',
  params: { map: 'farm', spot: 'start', time: '1200', freeze: '1', hud: '0' },
  async run(game, h) {
    if (game.world.current.id !== 'farm') await h.travel('farm', 'start');
    const map = game.world.map('farm');
    const season = game.clock.season;
    const farming = game.systems.get('farming');
    const dead = param('dead') === '1';
    // the field: 10x5 east of the house, rows by crop, columns by growth (ripe at the front)
    const X = 40, Y = 55, W = 10, H = 5;
    const list = dead ? CROPS[PREV[season]!]! : CROPS[season]!;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const x = X + i, y = Y + j;
      clear(map, x, y);
      farming.till('farm', x, y);
      const id = list[j % list.length]!;
      const def = game.content.crops.find(id);
      if (!def) continue;
      const total = def.stages.reduce((a, b) => a + b, 0);
      const k = j === H - 1 ? 1 : Math.min(1, (i + 1) / W);
      const days = Math.round(total * k);
      if (!map.objectAt(x, y)) map.placeObject('crop', x, y, { crop: id, days, planted: game.clock.dayIndex - days, ...(dead ? { dead: true } : {}) });
      if (!dead && (i + j) % 3 !== 0) farming.water('farm', x, y);
    }
    // tea bushes (Posy's cuttings) and the tea machines in a row in front of the house
    const s = map.spot('start')!;
    for (const [dx, dy] of [[17, 7], [17, 9], [19, 7], [19, 9]] as const) {
      const x = s.tx + dx, y = s.ty + dy;
      clear(map, x, y); farming.till('farm', x, y);
      if (!map.objectAt(x, y)) map.placeObject('crop', x, y, { crop: 'tea_kettlewick', days: 28 });
    }
    const now = game.clock.dayIndex * 1440 + game.clock.minutes;
    const machines: [string, Record<string, unknown>][] = [
      ['machine.withering_rack', { process: 'withered_leaf', input: { id: 'tea_leaf', qty: 3 }, startedAt: now - 60, doneAt: now + 300, output: { id: 'withered_leaf', qty: 1 }, by: game.player.id }],
      ['machine.rolling_table', { process: 'rolled_leaf', input: { id: 'withered_leaf', qty: 1 }, startedAt: now - 200, doneAt: now - 80, output: { id: 'rolled_leaf', qty: 1 }, ready: true, by: game.player.id }],
      ['machine.oxidation_basket', { process: 'oxidised_leaf_full', input: { id: 'rolled_leaf', qty: 1 }, startedAt: now - 120, doneAt: now + 780, output: { id: 'oxidised_leaf_full', qty: 1 }, by: game.player.id }],
      ['machine.firing_pan', { process: 'black_tea', input: { id: 'oxidised_leaf_full', qty: 1 }, startedAt: now - 300, doneAt: now - 180, output: { id: 'black_tea', qty: 1 }, ready: true, by: game.player.id }],
    ];
    machines.forEach(([type, st], i) => {
      const x = s.tx + 3 + i * 2, y = s.ty + 3;
      clear(map, x, y);
      const o = map.objectAt(x, y) ?? map.placeObject(type, x, y);
      if (o) map.patchObject(o, st as never);
    });
    for (const [type, dx, dy] of [['furn.chest', -2, 3], ['farm.scare_chime', 11, 6]] as const) {
      clear(map, s.tx + dx, s.ty + dy);
      if (!map.objectAt(s.tx + dx, s.ty + dy)) map.placeObject(type, s.tx + dx, s.ty + dy);
    }
    // flume line from the pond's east shore with tilled rows either side
    const pond = map.zones.find((z) => z.id === 'pond');
    if (pond) {
      let row = -1, wx = -1;
      for (let y = pond.area.y + 1; y < pond.area.y + pond.area.h - 1; y++) {
        let mx = -1; for (let x = pond.area.x; x < pond.area.x + pond.area.w + 3; x++) if (map.isWater(x, y)) mx = x;
        if (mx > wx) { wx = mx; row = y; }
      }
      for (let i = 1; i <= 10; i++) {
        clear(map, wx + i, row);
        if (!map.objectAt(wx + i, row)) map.placeObject('farm.flume', wx + i, row);
        for (const dy of [-1, 1]) {
          if (i < 3) continue;
          clear(map, wx + i, row + dy); farming.till('farm', wx + i, row + dy);
          const id = list[(i + dy + 3) % list.length]!;
          const def = game.content.crops.find(id);
          if (def && !map.objectAt(wx + i, row + dy)) map.placeObject('crop', wx + i, row + dy, { crop: id, days: Math.round(def.stages.reduce((a, b) => a + b, 0) * 0.6), ...(dead ? { dead: true } : {}) });
        }
      }
      farming.recompute('farm');
    }
    const day = game.systems.get('day');
    for (const [id, q] of [['cabbage', 6], ['tea_leaf', 9], ['corn', 4]] as const) if (game.content.items.has(id)) day.ship({ id, qty: q }, game.player);
    // camera
    const view = param('view') ?? 'field';
    const at = view === 'tea' ? { x: s.tx + 6, y: s.ty + 5 } : view === 'pond' ? { x: (pond?.area.x ?? 14) + 12, y: (pond?.area.y ?? 52) + 3 } : { x: X + W / 2, y: Y + H - 1 };
    game.world.teleport(game.player.entity, 'farm', at.x * 16 + 8, at.y * 16 + 14, 'down');
    await h.wait(1.2);
    h.log('qa-year-field', season, game.clock.format(), game.clock.weather, JSON.stringify(farming.cropAt('farm', X, Y + H - 1)));
  },
});
