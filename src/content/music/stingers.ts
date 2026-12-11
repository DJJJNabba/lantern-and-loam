import type { MusicDef } from '@/core/schema/audio';
import { HEAD, P, TURN } from './_lib';

/**
 * Musical stingers: short MusicDefs with `loop: false` (2-6 s), all built from the main theme. Play them with
 * `game.audio.music('sting.relit', { fade: 0.3 })` and then restore the area's music (see README: the engine has no
 * music-over-music stinger channel yet; short sfx stingers with ducking live in src/content/sfx: level.up, quest.done,
 * heart.up, day.sleep).
 */
const sting = (d: Omit<MusicDef, 'meter' | 'loop' | 'arrangement' | 'sections'> & { bars: number; meter?: number; play: Record<string, string> }): MusicDef => ({
  ...d,
  meter: d.meter ?? 4,
  sections: { S: { bars: d.bars, play: d.play } },
  arrangement: ['S'],
  loop: false,
});

/** "Lamps Out": end of day. The theme's last bar falling home on bells over a plagal IV -> I. Bb, 60 bpm, ~6 s. */
const dayend = sting({
  id: 'sting.dayend', title: 'Lamps Out', bpm: 60, key: 'Bb', scale: 'major', gain: 0.85, bars: 2,
  instruments: { bell: P.bell({ gain: 0.24, decay: 3.4 }), pad: P.pad({ gain: 0.09, attack: 0.6, release: 2.5 }), bass: P.bass({ gain: 0.14 }) },
  tracks: {
    bell: { inst: 'bell', octave: 5, grid: 2, reverb: 0.6, patterns: { s: '3:2 2 1 6,:2 2:2 | 1:8' } },
    pad: { inst: 'pad', octave: 3, grid: 1, reverb: 0.6, patterns: { s: '4+6+1:4 | 1+3+5:4' } },
    bass: { inst: 'bass', octave: 2, grid: 1, reverb: 0.2, patterns: { s: '4,:4 | 1:4' } },
  },
  play: { bell: 's', pad: 's', bass: 's' },
});

/** "Rise": a new morning. Flute and kalimba run up the theme's climb to a held top note. D, 92 bpm, ~4 s. */
const morning = sting({
  id: 'sting.morning', title: 'Rise', bpm: 92, key: 'D', scale: 'major', gain: 0.8, bars: 2,
  instruments: { flute: P.flute({ gain: 0.3 }), kal: P.kal({ gain: 0.28 }), pad: P.pad({ gain: 0.08, attack: 0.4 }), bass: P.bass({ gain: 0.14 }) },
  tracks: {
    flute: { inst: 'flute', octave: 4, grid: 2, reverb: 0.4, patterns: { s: "3:2 5 6 1':4 | 1':6 .:2" } },
    kal: { inst: 'kal', octave: 5, grid: 2, reverb: 0.4, pan: 0.25, patterns: { s: ".:4 5 6 1':2 | 3':2 2' 1':5" } },
    pad: { inst: 'pad', octave: 3, grid: 1, reverb: 0.5, patterns: { s: '1+3+5:8' } },
    bass: { inst: 'bass', octave: 2, grid: 1, patterns: { s: '1:8' } },
  },
  play: { flute: 's', kal: 's', pad: 's', bass: 's' },
});

/** "Step Up": skill level-up. A quick climb with the lantern turn on top, bell and kalimba. C, 120 bpm, ~3 s. */
const levelup = sting({
  id: 'sting.levelup', title: 'Step Up', bpm: 120, key: 'C', scale: 'major', gain: 0.7, bars: 2,
  instruments: { kal: P.kal({ gain: 0.34, bright: 0.55 }), bell: P.bell({ gain: 0.2 }), pad: P.pad({ gain: 0.08, attack: 0.2 }), bass: P.bass({ gain: 0.15 }) },
  tracks: {
    kal: { inst: 'kal', octave: 4, grid: 4, reverb: 0.35, patterns: { s: "5, 1 3 5 6:2 #4 5 1':8 | .:16" } },
    bell: { inst: 'bell', octave: 5, grid: 2, reverb: 0.55, pan: 0.2, patterns: { s: '.:4 1+3+5:4 | 1\':8' } },
    pad: { inst: 'pad', octave: 3, grid: 1, reverb: 0.5, patterns: { s: '1+3+5:1 2+#4+6:1 1+3+5:6' } },
    bass: { inst: 'bass', octave: 2, grid: 1, patterns: { s: '1 2 1:6' } },
  },
  play: { kal: 's', bell: 's', pad: 's', bass: 's' },
});

/** "Errand Done": quest complete. The theme's head answered by a V -> I cadence on plucked string and bell. G, 108 bpm, ~4 s. */
const quest = sting({
  id: 'sting.quest', title: 'Errand Done', bpm: 108, key: 'G', scale: 'major', gain: 1.0, bars: 2,
  instruments: { gtr: P.gtr({ gain: 0.42, decay: 2 }), bell: P.bell({ gain: 0.2 }), pad: P.pad({ gain: 0.08, attack: 0.3 }), bass: P.bass({ gain: 0.15 }) },
  tracks: {
    gtr: { inst: 'gtr', octave: 4, grid: 2, reverb: 0.35, patterns: { s: `${HEAD} | 7,:2 2:2 1:4` } },
    bell: { inst: 'bell', octave: 5, grid: 2, reverb: 0.55, pan: 0.2, patterns: { s: '.:8 | .:4 1+3+5:4' } },
    pad: { inst: 'pad', octave: 3, grid: 1, reverb: 0.5, patterns: { s: '1+3+5:4 | 5+7+2:2 1+3+5:2' } },
    bass: { inst: 'bass', octave: 2, grid: 1, patterns: { s: '1:4 | 5,:2 1:2' } },
  },
  play: { gtr: 's', bell: 's', pad: 's', bass: 's' },
});

/** "Light Kept": a great lantern relit. A swelling pad, the lantern turn (6 #4 5) on bells, then home, chimes. F, 64 bpm, ~7 s. */
const relit = sting({
  id: 'sting.relit', title: 'Light Kept', bpm: 64, key: 'F', scale: 'major', gain: 0.85, bars: 3,
  instruments: { bell: P.bell({ gain: 0.24, decay: 3.6 }), chime: P.bell({ gain: 0.1, decay: 2.4, bright: 0.6 }), flute: P.flute({ gain: 0.26 }), pad: P.pad({ gain: 0.09, attack: 1, release: 3 }), bass: P.bass({ gain: 0.14 }) },
  tracks: {
    bell: { inst: 'bell', octave: 5, grid: 2, reverb: 0.65, patterns: { s: `${TURN} | 1':8 | .:8` } },
    flute: { inst: 'flute', octave: 4, grid: 2, reverb: 0.5, pan: -0.2, patterns: { s: ".:8 | 3:2 5 6 1':4 | 1':8" } },
    chime: { inst: 'chime', octave: 6, grid: 4, reverb: 0.7, pan: 0.35, patterns: { s: ".:16 | 1 . 5 . 3 . 6 . 2' . 5 . 1' . . . | 3 . . . 5 . . . 1' . . . . . . ." } },
    pad: { inst: 'pad', octave: 3, grid: 1, reverb: 0.6, patterns: { s: '2+#4+6:2 5+7+2:2 | 1+3+5:8' } },
    bass: { inst: 'bass', octave: 2, grid: 1, reverb: 0.2, patterns: { s: '2:2 5,:2 | 1:8' } },
  },
  play: { bell: 's', flute: 's', chime: 's', pad: 's', bass: 's' },
});

export default [dayend, morning, levelup, quest, relit] satisfies MusicDef[];
