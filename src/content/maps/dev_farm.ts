/**
 * `dev.farm` - the farming test terrace (owner: farming). 44×56, three steps split by dry-stone walls:
 *   upper (y 0-13, misty zone): tea + berry bushes at several stages, mushroom logs, night jasmine by a lantern, a chime
 *   middle (y 16-33): pond, terrace spring, three flume networks (flowing + drip head; cut by a CLOSED gate; broken by
 *            a missing segment), two paddies (pond-fed, sluice-fed) with paddy crops at every stage
 *   lower (y 36-55): field + trellis crops of every stage (top half watered, bottom half dry), a fertilizer strip,
 *            withered crops and open ground for tilling.
 * Soil is pre-tilled by zones `farming.soil` (props { watered, fert }) applied by the farming system on first build.
 *   ?map=dev.farm&spot=field     npx vite-node tools/map-preview.ts -- dev.farm --spots --out .scratch/farming/map.png
 * Spots: default/start, field, trellis, flumes, gate, paddy, tea, till, well.
 */
import type { CropDef, MapDef } from '@/core/schema';
import type { Json } from '@/core/types';
import type { MapBuilder, MapBuildCtx } from '@/core/world';
import { daysForStage, frameLayout, sumStages } from '@/systems/farming/growth';

type CropLike = Pick<CropDef, 'id' | 'stages' | 'regrowDays' | 'kind'>;

/** Crop defs from content when available (the map builds headless too: falls back to a few known shapes). */
function crop(ctx: MapBuildCtx, id: string): CropLike | null {
  return ctx.game?.content?.crops?.find(id) ?? null;
}

/** States that show every frame of a crop: planted, growth stages, ripe, picked (if it regrows). */
function stagesOf(def: CropLike): Record<string, Json>[] {
  const out: Record<string, Json>[] = [];
  const L = frameLayout(def);
  for (let k = 0; k <= L.ripe; k++) out.push({ crop: def.id, days: daysForStage(def, k), qs: k * 31 + 7 });
  if (def.regrowDays) out.push({ crop: def.id, days: sumStages(def), picked: true, regrow: def.regrowDays, n: 1, qs: 3 });
  return out;
}

/** A row of one crop at every stage, starting at x. Returns the number of tiles used. */
function stageRow(m: MapBuilder, ctx: MapBuildCtx, id: string, x: number, y: number, max = 8): number {
  const def = crop(ctx, id);
  if (!def) return 0;
  const states = stagesOf(def).slice(0, max);
  states.forEach((s, i) => m.object('crop', x + i, y, s));
  return states.length;
}

function soil(m: MapBuilder, x: number, y: number, w: number, h: number, props: Record<string, Json> = {}): void {
  m.zone(`farming.soil.${x}.${y}`, { x, y, w, h }, props);
}

export default {
  id: 'dev.farm',
  name: 'Farming Test Terrace',
  kind: 'outdoor',
  region: 'farm',
  width: 44,
  height: 56,
  build(m, ctx) {
    m.fill('grass');
    // ------------------------------------------------------------ upper step: misty tea terrace
    m.rect('grass_lush', 0, 0, 44, 14);
    m.zone('mist.tea', { x: 0, y: 0, w: 44, h: 14 }, { mist: 0.6 });
    const bushes = ['tea_kettlewick', 'tea_cloud_needle', 'tea_red_terrace', 'tea_broadleaf', 'tea_silvertip', 'tea_shade_jade', 'thimbleberry', 'lantern_gooseberry', 'frost_currant'];
    bushes.forEach((id, i) => {
      const def = crop(ctx, id);
      if (!def) return;
      const x = 2 + i * 2;
      const total = sumStages(def);
      m.object('crop', x, 3, { crop: id, days: total, qs: i });
      m.object('crop', x, 5, { crop: id, days: daysForStage(def, 2), qs: i + 10 });
      m.object('crop', x, 7, { crop: id, days: total, picked: true, regrow: def.regrowDays ?? 3, n: 1, qs: i + 20 });
    });
    // mushroom logs: each log crop at every stage
    ['cedar_cap', 'wood_ear', 'enoki'].forEach((id, r) => {
      const def = crop(ctx, id);
      if (!def) return;
      stagesOf(def).forEach((s, i) => m.object('farm.mushroom_log', 24 + i * 2, 3 + r * 3, s));
      m.object('farm.mushroom_log', 24 + 12, 3 + r * 3); // empty log
    });
    // night jasmine by a lantern (needs_light), and a scare-chime guarding seedlings
    m.object('lantern.post', 9, 11);
    for (let i = 0; i < 4; i++) m.object('crop', 6 + i, 12, { crop: 'jasmine', days: i * 2, qs: i });
    soil(m, 5, 12, 6, 1, { watered: true });
    m.object('farm.scare_chime', 15, 11);
    for (let i = 0; i < 3; i++) m.object('crop', 16 + i, 12, { crop: 'radish', days: 0, qs: 40 + i });
    soil(m, 16, 12, 3, 1, {});
    m.rect('terrace_wall', 0, 14, 44, 2);
    m.rect('stairs_stone', 20, 14, 2, 2);

    // ------------------------------------------------------------ middle step: water
    m.rect('grass', 0, 16, 44, 18);
    m.rect('sand', 1, 18, 10, 8);
    m.rect('water_pond', 2, 19, 8, 6);
    m.ellipse('deep_water', 5, 21, 2, 1);
    // network 1: pond -> east along y=22 with a drip head at the end; branch south to a sluice feeding paddy B
    for (let x = 10; x <= 24; x++) m.object('farm.flume', x, 22);
    m.object('farm.drip_head', 25, 22);
    soil(m, 12, 21, 12, 1, {});
    soil(m, 12, 23, 1, 1, {});
    soil(m, 14, 23, 10, 1, {});
    soil(m, 24, 21, 3, 1, {}); soil(m, 26, 22, 1, 1, {}); soil(m, 24, 23, 3, 1, {});
    for (let y = 23; y <= 27; y++) m.object('farm.flume', 11, y);
    m.object('farm.paddy_sluice', 12, 27);
    // paddy A (pond-fed, directly south of the pond) and paddy B (sluice-fed)
    m.rect('paddy', 2, 25, 8, 6);
    m.rect('paddy', 13, 26, 7, 5);
    let y = 26;
    for (const id of ['rice', 'lotus', 'taro']) { stageRow(m, ctx, id, 2, y, 8); y += 2; }
    y = 26;
    for (const id of ['water_chestnut', 'sticky_rice', 'black_rice']) { stageRow(m, ctx, id, 13, y, 7); y += 2; }
    // the terrace spring feeds network 2 (cut by a closed gate) and network 3 (a missing segment)
    m.object('farm.spring', 30, 17);
    for (let yy = 18; yy <= 28; yy++) if (yy !== 23) m.object('farm.flume', 30, yy);
    m.object('farm.flume_gate', 30, 23, { open: false });
    soil(m, 29, 18, 1, 11, {}); soil(m, 31, 18, 1, 11, {});
    for (let x = 31; x <= 37; x++) m.object('farm.flume', x, 17);
    for (let yy = 18; yy <= 28; yy++) if (yy !== 23) m.object('farm.flume', 37, yy);
    soil(m, 36, 18, 1, 11, {}); soil(m, 38, 18, 1, 11, {});
    m.path('dirt', [[21, 16], [21, 33]], 2, 0);
    m.rect('terrace_wall', 0, 34, 44, 2);
    m.rect('stairs_stone', 20, 34, 2, 2);

    // ------------------------------------------------------------ lower step: the field
    const field = ['radish', 'cabbage', 'scallion', 'chili', 'eggplant', 'corn', 'squash', 'poppy'];
    field.forEach((id, i) => stageRow(m, ctx, id, 2, 38 + i * 2, 8));
    soil(m, 1, 37, 10, 8, { watered: true });
    soil(m, 1, 45, 10, 9, {});
    const trellis = ['snow_pea', 'cucumber', 'bottle_gourd', 'lantern_gourd'];
    trellis.forEach((id, i) => stageRow(m, ctx, id, 14, 38 + i * 3, 8));
    soil(m, 13, 37, 9, 11, { watered: true });
    // a fertilizer strip (empty tilled soil showing each speckle), withered crops, a well
    const ferts = ['loam_fertilizer', 'rich_loam', 'spirit_loam', 'quickroot_tonic', 'swiftroot_tonic', 'dew_moss', 'deep_dew_moss', 'mist_tonic'];
    ferts.forEach((f, i) => soil(m, 25 + i, 38, 1, 2, { fert: f, watered: i >= 4 }));
    for (let i = 0; i < 4; i++) m.object('crop', 25 + i, 42, { crop: field[i]!, days: 1, dead: true, qs: i });
    soil(m, 25, 42, 4, 1, {});
    m.object('build.well', 37, 40);
    m.rect('dirt', 24, 47, 18, 7);
    m.patches('grass_lush', { x: 0, y: 36, w: 44, h: 20 }, { scale: 5, threshold: 0.62, on: ['grass'] });

    m.spot('default', 21, 46, 'down');
    m.spot('start', 21, 46, 'down');
    m.spot('field', 6, 47, 'up');
    m.spot('trellis', 17, 49, 'up');
    m.spot('flumes', 30, 25, 'left');
    m.spot('gate', 31, 23, 'left');
    m.spot('paddy', 12, 31, 'up');
    m.spot('tea', 12, 9, 'up');
    m.spot('till', 32, 50, 'right');
    m.spot('well', 38, 44, 'up');
  },
} satisfies MapDef;
