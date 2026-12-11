/**
 * The trailer's master timeline: tempo grid, the edit decision list (which take plays when, with which transitions)
 * and the title cards. Shared by the Node driver and the in-page runtime. All times are frames at 60 fps.
 *
 * Music is 100 BPM in 4/4: one beat = 36 frames, one bar = 144 frames (2.4 s). The trailer is 62.5 bars = 9000 frames
 * = 2:30.0. Every cut lands on a beat.
 */
import type { Look } from './shot';

export const FPS = 60;
export const BPM = 100;
export const BEAT = 36;
export const BAR = 144;
export const TOTAL_FRAMES = 9000;
/** First frame of bar n (1-based), optionally plus beats (0-based within the bar). */
export const bar = (n: number, beat = 0): number => (n - 1) * BAR + beat * BEAT;

export interface Transition {
  /** cut = hard cut. fade/flash go through a colour; whip/zoom/defocus go through motion or blur. */
  type: 'cut' | 'fade' | 'flash' | 'whip' | 'zoom' | 'defocus';
  frames?: number;
  color?: [number, number, number];
  /** whip direction in frame fractions, e.g. [1, 0] = picture rushes left to right. */
  dir?: [number, number];
  amount?: number;
}

export interface Cut {
  /** Shot module id (tools/trailer/shots/<shot>.ts). */
  shot: string;
  /** Global start frame and length. */
  at: number;
  frames: number;
  in?: Transition;
  out?: Transition;
  /** Look overrides for this cut (e.g. letterbox). */
  look?: Partial<Look>;
}

export interface Title {
  from: number;
  to: number;
  /**
   * caption = small centred line (cold open); card = big centred title with optional sub line;
   * lower = lower-left third; logo = the game logo treatment; credit = tiny centred line near the bottom.
   */
  kind: 'caption' | 'card' | 'lower' | 'logo' | 'credit';
  text: string;
  sub?: string;
  /** Vertical position as a frame fraction (default depends on kind). */
  y?: number;
}

export const SECTIONS = [
  { id: 'A', name: 'Cold open', from: bar(1), to: bar(6) },
  { id: 'B', name: 'Arrival', from: bar(6), to: bar(16) },
  { id: 'C', name: 'The farm', from: bar(16), to: bar(28) },
  { id: 'D', name: 'Kettlewick', from: bar(28), to: bar(38) },
  { id: 'E', name: 'The Hollow Stair', from: bar(38), to: bar(48) },
  { id: 'F', name: 'The Wardens', from: bar(48), to: bar(58) },
  { id: 'G', name: 'Title', from: bar(58), to: TOTAL_FRAMES },
] as const;

const BARS: Partial<Look> = { bars: 1 };
const BLACK: [number, number, number] = [0, 0, 0];
const AMBER: [number, number, number] = [1, 0.86, 0.6];

/** The edit. Kept in time order; `at` values must tile 0..TOTAL_FRAMES exactly (checked by the driver). */
export const CUTS: Cut[] = [
  // A - cold open (bars 1-5)
  { shot: 'a1_dark', at: bar(1), frames: 5 * BAR, in: { type: 'fade', frames: 150, color: BLACK }, look: BARS },
  // B - arrival (bars 6-15)
  { shot: 'b1_dawn', at: bar(6), frames: 2 * BAR, in: { type: 'flash', frames: 40, color: AMBER, amount: 0.55 }, look: { contrast: 1.1, saturation: 1.14 } },
  { shot: 'b2_door', at: bar(8), frames: BAR },
  { shot: 'b3_letter', at: bar(9), frames: BAR },
  { shot: 'b4_till', at: bar(10), frames: BAR },
  { shot: 'b5_water', at: bar(11), frames: BAR },
  { shot: 'b6_grow', at: bar(12), frames: 2 * BAR },
  { shot: 'b7_harvest', at: bar(14), frames: 2 * BAR, out: { type: 'whip', frames: 10, dir: [1, 0] } },
  // C - the farm (bars 16-27)
  { shot: 'c1_flume', at: bar(16), frames: BAR, in: { type: 'whip', frames: 10, dir: [1, 0] } },
  { shot: 'c2_paddy', at: bar(17), frames: BAR },
  { shot: 'c3_tea', at: bar(18), frames: BAR },
  { shot: 'c4_teacraft', at: bar(19), frames: BAR },
  { shot: 'c5_pasture', at: bar(20), frames: BAR },
  { shot: 'c6_seasons', at: bar(21), frames: 2 * BAR },
  { shot: 'c7_chop', at: bar(23), frames: BAR },
  { shot: 'c8_fish', at: bar(24), frames: BAR },
  { shot: 'c8_catch', at: bar(25), frames: BAR },
  { shot: 'c9_cook', at: bar(26), frames: BAR / 2 },
  { shot: 'c9_summary', at: bar(26, 2), frames: BAR / 2 },
  { shot: 'c10_storm', at: bar(27), frames: BAR, out: { type: 'flash', frames: 8, amount: 0.9 } },
  // D - Kettlewick (bars 28-37)
  { shot: 'd1_village', at: bar(28), frames: 2 * BAR, in: { type: 'flash', frames: 24, amount: 0.7 } },
  { shot: 'd2_teahouse', at: bar(30), frames: BAR },
  { shot: 'd3_talk', at: bar(31), frames: BAR },
  { shot: 'd4_gift', at: bar(32), frames: BAR },
  { shot: 'd5_dusk', at: bar(33), frames: 2 * BAR },
  { shot: 'd6_lanternfall', at: bar(35), frames: 3 * BAR, in: { type: 'defocus', frames: 30 }, out: { type: 'fade', frames: 30, color: BLACK } },
  // E - the Hollow Stair (bars 38-47)
  { shot: 'e0_mouth', at: bar(38), frames: BAR, in: { type: 'fade', frames: 18, color: BLACK } },
  { shot: 'e1_mine', at: bar(39), frames: BAR },
  { shot: 'e2_combat', at: bar(40), frames: BAR },
  { shot: 'e3_vault', at: bar(41), frames: BAR },
  { shot: 'e4_seams', at: bar(42), frames: BAR },
  { shot: 'e5_boss', at: bar(43), frames: 2 * BAR },
  { shot: 'e6_embers', at: bar(45), frames: BAR / 2 },
  { shot: 'e6_chest', at: bar(45, 2), frames: BAR / 2 },
  { shot: 'e6_waypoint', at: bar(46), frames: BAR / 2 },
  { shot: 'e6_firstflame', at: bar(46, 2), frames: BAR / 2, out: { type: 'fade', frames: 20, color: BLACK } },
  { shot: 'e7_breath', at: bar(47), frames: BAR, look: BARS },
  // F - the Wardens (bars 48-57)
  { shot: 'f1_relight', at: bar(48), frames: 2 * BAR, in: { type: 'fade', frames: 30, color: BLACK }, look: BARS },
  { shot: 'f2_brumble', at: bar(50), frames: 2 * BAR, look: BARS },
  { shot: 'f3_heron', at: bar(52), frames: BAR / 2, look: BARS },
  { shot: 'f3_fox', at: bar(52, 2), frames: BAR / 2, look: BARS },
  { shot: 'f3_moth', at: bar(53), frames: BAR / 2, look: BARS },
  { shot: 'f3_owl', at: bar(53, 2), frames: BAR / 2, look: BARS },
  { shot: 'f4_finale', at: bar(54), frames: 2 * BAR, look: BARS, out: { type: 'flash', frames: 20, color: AMBER, amount: 0.8 } },
  { shot: 'f5_coop', at: bar(56), frames: BAR, look: BARS, in: { type: 'flash', frames: 20, color: AMBER, amount: 0.6 } },
  { shot: 'f6_mobile', at: bar(57), frames: BAR, look: { bars: 1, deviceX: 0.665, deviceScale: 0.57 }, out: { type: 'fade', frames: 24, color: BLACK } },
  // G - title (bars 58-62.5)
  { shot: 'g1_title', at: bar(58), frames: TOTAL_FRAMES - bar(58), look: BARS, in: { type: 'fade', frames: 40, color: BLACK }, out: { type: 'fade', frames: 110, color: BLACK } },
];

export const TITLES: Title[] = [
  // cold open
  { kind: 'caption', from: 50, to: 290, text: 'Nine lanterns once burned on the mountain.' },
  { kind: 'caption', from: 320, to: 540, text: 'One by one, they went dark.' },
  { kind: 'caption', from: 570, to: 712, text: 'Then you came home.' },
  // arrival
  { kind: 'lower', from: bar(6, 1), to: bar(8) - 10, text: 'Ninth Step Farm', sub: 'your grandmother left you the lowest terrace' },
  { kind: 'card', from: bar(14, 1), to: bar(16) - 14, text: 'Make the old terraces bloom', y: 0.2 },
  // the farm
  { kind: 'lower', from: bar(16) + 12, to: bar(17) - 8, text: 'Run water down the mountain' },
  { kind: 'lower', from: bar(18) + 8, to: bar(20) - 8, text: 'Grow tea in the mist', sub: 'wither - roll - oxidise - fire' },
  { kind: 'lower', from: bar(21) + 8, to: bar(23) - 8, text: 'Four seasons', sub: 'every one changes the mountain' },
  // Kettlewick
  { kind: 'lower', from: bar(28) + 20, to: bar(30) - 10, text: 'Kettlewick', sub: '28 villagers, each with a story' },
  { kind: 'lower', from: bar(33) + 10, to: bar(35) - 12, text: 'Dusk is an event', sub: 'every single day' },
  // the Hollow Stair
  { kind: 'card', from: bar(38) + 16, to: bar(39) - 10, text: 'Descend the Hollow Stair', sub: 'sixty floors beneath the mountain', y: 0.42 },
  { kind: 'caption', from: bar(47) + 14, to: bar(48) - 12, text: 'And when the last lantern is lit...' },
  // the Wardens
  { kind: 'lower', from: bar(50) + 24, to: bar(52) - 12, text: 'Wake the nine Wardens' },
  { kind: 'lower', from: bar(56) + 10, to: bar(57) - 8, text: 'Play together', sub: 'co-op for up to four' },
  { kind: 'lower', from: bar(57) + 10, to: bar(58) - 26, text: 'Play anywhere', sub: 'desktop, tablet and phone', y: 0.43 },
  // title
  { kind: 'logo', from: bar(58) + 30, to: TOTAL_FRAMES - 80, text: 'Lantern & Loam', sub: 'a farming life on the Ninefold Terraces' },
  { kind: 'credit', from: bar(60) + 36, to: TOTAL_FRAMES - 96, text: 'designed and built by a team of AI agents orchestrated by Claude' },
];
