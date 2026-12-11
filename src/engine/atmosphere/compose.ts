/**
 * Pure composition: time-of-day keyframes x season grade x weather blend (+ dawn mist, map mist zones, lightning)
 * -> one AtmosphereState. No game access here: the director gathers the inputs. Reuses its scratch objects.
 */
import type { AtmosphereState } from '@/core/render';
import type { RGB, Season } from '@/core/types';
import { dayHour, newTimeGrade, sampleTime, shadowDirection, swapFade, type TimeGrade } from './keyframes';
import { clamp, lerp, luma, noise1, type Rgb } from './math';
import { blendSeasonGrade, seasonBlend, seasonalHour, type SeasonGrade } from './season';
import { blendWeather, weightsOf, type WeatherGrade, type WeatherWeights } from './weather';

export interface ComposeInput {
  /** Clock hour 0..24 (fractional, wraps after midnight). */
  hour: number;
  season: Season;
  /** Days into the season, 0 .. 28 (fractional). */
  dayPos: number;
  /** Live weather blend weights. */
  weights: WeatherWeights;
  /** 0..1: how misty this particular morning is (dawn ground mist), chosen per day. */
  dawnMist: number;
  /** 0..1 extra mist from a map zone (`zone.props.mist`) around the viewer. */
  zoneMist: number;
  /** false for indoor/cave maps (MapDef.sky === false or kind indoor/cave). */
  sky: boolean;
  kind: 'outdoor' | 'indoor' | 'cave';
  /** MapDef.ambient for indoor/cave maps. */
  mapAmbient?: RGB;
  /** Real seconds (drives gust noise). */
  time: number;
  /** 0..1 lightning. */
  flash: number;
}

/** Never let the night (or a storm at night) go below this ambient: "indigo, never black". */
export const NIGHT_FLOOR: RGB = [0.24, 0.28, 0.5];
export const INDOOR_AMBIENT: RGB = [0.97, 0.9, 0.82];
export const CAVE_AMBIENT: RGB = [0.42, 0.44, 0.58];
/**
 * Indoors at night the room is lit by its lamps, not the windows: the map ambient is multiplied by this (a touch
 * warmer and dimmer) as the outdoor day fades, so lanterns become the hero and plaster stops glowing.
 */
export const INDOOR_NIGHT: RGB = [0.68, 0.62, 0.62];

export function newAtmosphere(): AtmosphereState {
  return {
    ambient: [1, 1, 1], sunDir: { x: 0.35, y: 0.6 }, shadowLength: 0.5, shadowAlpha: 0.4, tint: [1, 1, 1], saturation: 1, contrast: 1,
    fogDensity: 0, fogColor: [0.8, 0.85, 0.86], fogDrift: { x: 4, y: 1 }, cloudShadow: 0, cloudDrift: { x: 6, y: 2 }, wind: 0.2, gust: 0.2,
    bloom: 0.4, vignette: 0.15, flash: 0, seasonRow: 'season.spring', seasonRowNext: 'season.summer', seasonMix: 0,
    waterShallow: [0.3, 0.66, 0.68], waterDeep: [0.08, 0.24, 0.38], waterSparkle: 0.5, rain: 0, windowGlow: 0, indoor: false,
  };
}

/** How dark the scene is (0 bright day .. 1 night) from an ambient colour. Lights with `on: 'dark'` use > 0.5. */
export const darknessOf = (ambient: RGB): number => clamp((0.8 - luma(ambient)) / 0.4);

export class Composer {
  readonly out: AtmosphereState = newAtmosphere();
  readonly time: TimeGrade = newTimeGrade();
  readonly weather: WeatherGrade = blendWeather(weightsOf('clear'));
  season: SeasonGrade = blendSeasonGrade('spring', 'summer', 0);
  /** Darkness of the last composed state (0..1). */
  darkness = 0;
  /** Ground-mist density contribution of the last composed state (for particles). */
  groundMist = 0;

  compose(i: ComposeInput): AtmosphereState {
    const o = this.out as AtmosphereState & { ambient: Rgb; tint: Rgb; fogColor: Rgb; waterShallow: Rgb; waterDeep: Rgb };
    // Mutable aliases (AtmosphereState's RGB is readonly in the contract; we own these arrays).
    const sb = seasonBlend(i.season, i.dayPos);
    const sg = blendSeasonGrade(i.season, sb.next, sb.mix, this.season);
    o.seasonRow = sb.row; o.seasonRowNext = sb.nextRow; o.seasonMix = sb.mix;
    const h = seasonalHour(dayHour(i.hour), sg.eveningShift);
    const tg = sampleTime(h, undefined, this.time);
    const wg = blendWeather(i.weights, this.weather);
    o.flash = clamp(i.flash);

    if (!i.sky || i.kind !== 'outdoor') return this.composeIndoor(i, tg, wg);

    const dayness = clamp((luma(tg.ambient) - 0.42) / 0.5);
    const wAmb = 0.35 + 0.65 * dayness;
    const amb = o.ambient as Rgb, tint = o.tint as Rgb;
    for (let k = 0; k < 3; k++) {
      const a = tg.ambient[k] * sg.ambient[k] * lerp(1, wg.ambient[k], wAmb);
      amb[k] = Math.max(a, NIGHT_FLOOR[k]);
      tint[k] = tg.tint[k] * sg.tint[k] * wg.tint[k];
    }
    o.saturation = tg.saturation * sg.saturation * wg.saturation;
    o.contrast = tg.contrast * sg.contrast * wg.contrast;

    shadowDirection(h, o.sunDir as { x: number; y: number });
    o.shadowLength = tg.shadowLength;
    o.shadowAlpha = clamp(tg.shadowAlpha * wg.shadow * swapFade(h));

    // Fog: weather fog, dawn ground mist (most mornings), map mist zones (upper farm).
    const ground = clamp(i.dawnMist * tg.groundMist * sg.groundMist * wg.groundMist) * 0.36;
    this.groundMist = ground;
    const zone = clamp(i.zoneMist) * (0.3 + 0.7 * clamp(wg.fog / 0.64 + ground * 2));
    // Weather fog thins after dark: the renderer widens light halos with fog density, and a lantern-lined street in
    // full mist turned into one white glare. 70 % of the day density at night keeps the mood and the pools.
    const wfog = wg.fog * lerp(0.7, 1, dayness);
    o.fogDensity = clamp(1 - (1 - wfog) * (1 - ground) * (1 - zone * 0.6));
    const fl = luma(tg.fogColor), wl = Math.max(0.05, luma(wg.fogTint));
    const fc = o.fogColor as Rgb;
    for (let k = 0; k < 3; k++) fc[k] = lerp(tg.fogColor[k], wg.fogTint[k] * (fl / wl), wg.fogTintMix);

    const wind = clamp(wg.wind * (0.85 + 0.3 * noise1(i.time * 0.05, 7)));
    o.wind = wind;
    o.gust = clamp(wg.gust * (0.5 + 0.5 * noise1(i.time * 0.13, 3)));
    o.fogDrift.x = 3 + 12 * wind; o.fogDrift.y = 1 + 2 * wind;
    o.cloudShadow = clamp(wg.clouds * dayness);
    o.cloudDrift.x = 6 + 18 * wind; o.cloudDrift.y = 2 + 3 * wind;

    o.bloom = clamp(tg.bloom * (1 - 0.35 * clamp(wg.fog / 0.64)) + wg.bloom * (1 - 0.3 * dayness));
    o.vignette = clamp(tg.vignette + wg.vignette);
    o.windowGlow = clamp(tg.windowGlow + wg.gloom * (1 - tg.windowGlow) * 0.7);

    const ws = o.waterShallow as Rgb, wd = o.waterDeep as Rgb;
    for (let k = 0; k < 3; k++) {
      const dim = lerp(1, wg.ambient[k], 0.5 * wAmb);
      ws[k] = tg.waterShallow[k] * dim; wd[k] = tg.waterDeep[k] * dim;
    }
    o.waterSparkle = clamp((tg.waterSparkle + sg.sparkle) * wg.sparkle);
    o.rain = clamp(wg.rain);
    o.indoor = false;
    this.darkness = darknessOf(amb);
    return o;
  }

  private composeIndoor(i: ComposeInput, tg: TimeGrade, wg: WeatherGrade): AtmosphereState {
    const o = this.out;
    const cave = i.kind === 'cave';
    const base = i.mapAmbient ?? (cave ? CAVE_AMBIENT : INDOOR_AMBIENT);
    const amb = o.ambient as Rgb, tint = o.tint as Rgb;
    // How much daylight comes through the windows (1 by day .. 0 at night). Caves ignore the sky.
    const day = cave ? 1 : clamp((luma(tg.ambient) - 0.42) / 0.45);
    for (let k = 0; k < 3; k++) { amb[k] = base[k] * lerp(INDOOR_NIGHT[k], 1, day); tint[k] = 1; }
    o.saturation = cave ? 1 : 0.97; o.contrast = 1.02;
    o.sunDir.x = 0; o.sunDir.y = 1; o.shadowLength = 0.15; o.shadowAlpha = 0.3;
    o.fogDensity = 0; o.cloudShadow = 0; o.wind = 0; o.gust = 0; o.rain = 0;
    o.bloom = cave ? 0.85 : 0.55; o.vignette = cave ? 0.38 : 0.22;
    // Lightning shows faintly through windows; caves hear nothing of the sky.
    o.flash = cave ? 0 : o.flash * 0.25;
    o.windowGlow = cave ? 0 : clamp(tg.windowGlow + wg.gloom * 0.5);
    const ws = o.waterShallow as Rgb, wd = o.waterDeep as Rgb;
    for (let k = 0; k < 3; k++) { ws[k] = cave ? [0.16, 0.3, 0.42][k] : [0.3, 0.6, 0.64][k]; wd[k] = cave ? [0.03, 0.06, 0.14][k] : [0.08, 0.2, 0.32][k]; }
    o.waterSparkle = cave ? 0.25 : 0.4;
    o.indoor = true;
    this.groundMist = 0;
    this.darkness = Math.max(0.75, darknessOf(amb));
    return o;
  }
}
